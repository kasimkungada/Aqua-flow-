import os
import bcrypt
import jwt
from datetime import datetime, timezone, timedelta
from fastapi import APIRouter, HTTPException, Request, Response, Depends
from motor.motor_asyncio import AsyncIOMotorDatabase

from models import (
    LoginRequest, SignupRequest, TokenResponse, UserPublic,
    BusinessAccount, PLAN_LIMITS, new_id, now_iso,
)

JWT_ALGORITHM = "HS256"
ACCESS_TOKEN_MINUTES = 60 * 24
COOKIE_NAME = "access_token"
# `secure=True` requires HTTPS; the Emergent preview / production are HTTPS.
# `samesite=lax` keeps cookies on same-site top-level requests but blocks 3rd-party.
COOKIE_KWARGS = {
    "httponly": True,
    "secure": True,
    "samesite": "lax",
    "max_age": ACCESS_TOKEN_MINUTES * 60,
    "path": "/",
}


def _secret() -> str:
    return os.environ["JWT_SECRET"]


def _set_auth_cookie(response: Response, token: str) -> None:
    response.set_cookie(COOKIE_NAME, token, **COOKIE_KWARGS)


def _clear_auth_cookie(response: Response) -> None:
    response.delete_cookie(COOKIE_NAME, path="/")


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(plain: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))
    except Exception:
        return False


def create_access_token(user_id: str, email: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "exp": datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_MINUTES),
        "type": "access",
    }
    return jwt.encode(payload, _secret(), algorithm=JWT_ALGORITHM)


def _get_db(request: Request) -> AsyncIOMotorDatabase:
    return request.app.state.db


async def get_current_user(request: Request) -> dict:
    token = None
    auth_header = request.headers.get("Authorization", "")
    if auth_header.startswith("Bearer "):
        token = auth_header[7:]
    if not token:
        token = request.cookies.get("access_token")
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(token, _secret(), algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "access":
            raise HTTPException(status_code=401, detail="Invalid token type")
        db = _get_db(request)
        user = await db.users.find_one({"id": payload["sub"]}, {"_id": 0, "password_hash": 0})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")


async def require_super_admin(current: dict = Depends(get_current_user)) -> dict:
    if current.get("role") != "super_admin":
        raise HTTPException(status_code=403, detail="Super-admin access required")
    return current


async def require_business(current: dict = Depends(get_current_user)) -> str:
    """Dependency: returns the business_id of the current user, or 403 if super-admin/none."""
    bid = current.get("business_id")
    if not bid:
        raise HTTPException(status_code=403, detail="Account is not linked to a business")
    return bid


async def seed_admin(db: AsyncIOMotorDatabase):
    """Idempotent seed for the dev admin (now a business owner) and super-admin."""
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@aquaflow.in").lower()
    admin_password = os.environ.get("ADMIN_PASSWORD", "admin123")
    existing = await db.users.find_one({"email": admin_email})
    if existing is None:
        # Create admin user
        user_id = new_id()
        biz_id = new_id()
        await db.users.insert_one({
            "id": user_id,
            "email": admin_email,
            "password_hash": hash_password(admin_password),
            "name": "Admin",
            "role": "owner",
            "business_id": biz_id,
            "created_at": now_iso(),
        })
        # Create their business account
        await db.business_accounts.insert_one({
            "id": biz_id,
            "name": "AquaFlow Demo",
            "owner_user_id": user_id,
            "plan": "pro",
            "active": True,
            "created_at": now_iso(),
        })
    elif not existing.get("business_id"):
        # Migrate legacy admin (pre-multitenant) into a business
        biz_id = new_id()
        await db.users.update_one(
            {"id": existing["id"]},
            {"$set": {"role": "owner", "business_id": biz_id}}
        )
        await db.business_accounts.insert_one({
            "id": biz_id,
            "name": "AquaFlow Demo",
            "owner_user_id": existing["id"],
            "plan": "pro",
            "active": True,
            "created_at": now_iso(),
        })
        # Backfill business_id on all existing data
        for coll in ("customers", "orders", "payments", "delivery_boys", "khata_entries"):
            await db[coll].update_many(
                {"business_id": {"$exists": False}},
                {"$set": {"business_id": biz_id}}
            )
        # Move singleton business_profile to a per-business doc
        bp = await db.business_profile.find_one({"_id": "singleton"})
        if bp:
            bp.pop("_id", None)
            bp["business_id"] = biz_id
            await db.business_profile.update_one(
                {"business_id": biz_id}, {"$set": bp}, upsert=True
            )
            await db.business_profile.delete_one({"_id": "singleton"})
        # Inventory: keep singleton but tagged
        inv = await db.inventory.find_one({"_id": "singleton"})
        if inv:
            inv.pop("_id", None)
            inv["business_id"] = biz_id
            await db.inventory.update_one(
                {"business_id": biz_id}, {"$set": inv}, upsert=True
            )
            await db.inventory.delete_one({"_id": "singleton"})

    # Super admin (separate user)
    super_email = os.environ.get("SUPER_ADMIN_EMAIL", "super@aquaflow.in").lower()
    super_password = os.environ.get("SUPER_ADMIN_PASSWORD", "super123")
    super_user = await db.users.find_one({"email": super_email})
    if super_user is None:
        await db.users.insert_one({
            "id": new_id(),
            "email": super_email,
            "password_hash": hash_password(super_password),
            "name": "Super Admin",
            "role": "super_admin",
            "business_id": None,
            "created_at": now_iso(),
        })


auth_router = APIRouter(prefix="/api/auth", tags=["auth"])


@auth_router.post("/login", response_model=TokenResponse)
async def login(payload: LoginRequest, request: Request, response: Response):
    db = _get_db(request)
    email = payload.email.lower()
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(payload.password, user.get("password_hash", "")):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    token = create_access_token(user["id"], user["email"])
    _set_auth_cookie(response, token)
    return TokenResponse(
        access_token=token,
        user=UserPublic(
            id=user["id"],
            email=user["email"],
            name=user.get("name", ""),
            role=user.get("role", "owner"),
            business_id=user.get("business_id"),
        ),
    )


@auth_router.post("/signup", response_model=TokenResponse)
async def signup(payload: SignupRequest, request: Request, response: Response):
    db = _get_db(request)
    email = payload.email.lower()
    existing = await db.users.find_one({"email": email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    user_id = new_id()
    biz_id = new_id()
    await db.users.insert_one({
        "id": user_id,
        "email": email,
        "password_hash": hash_password(payload.password),
        "name": payload.owner_name,
        "role": "owner",
        "business_id": biz_id,
        "created_at": now_iso(),
    })
    await db.business_accounts.insert_one({
        "id": biz_id,
        "name": payload.business_name,
        "owner_user_id": user_id,
        "plan": "free",
        "active": True,
        "created_at": now_iso(),
    })
    # Initial business profile
    await db.business_profile.update_one(
        {"business_id": biz_id},
        {"$set": {
            "business_id": biz_id,
            "business_name": payload.business_name,
            "owner_name": payload.owner_name,
            "phone": payload.phone,
            "city": payload.city,
            "default_price_per_jar": payload.default_price_per_jar,
            "upi_id": payload.upi_id or "",
            "logo_data_url": "",
            "updated_at": now_iso(),
        }},
        upsert=True,
    )
    token = create_access_token(user_id, email)
    _set_auth_cookie(response, token)
    return TokenResponse(
        access_token=token,
        user=UserPublic(
            id=user_id, email=email, name=payload.owner_name, role="owner", business_id=biz_id,
        ),
    )


@auth_router.get("/me", response_model=UserPublic)
async def me(current=Depends(get_current_user)):
    return UserPublic(
        id=current["id"],
        email=current["email"],
        name=current.get("name", ""),
        role=current.get("role", "owner"),
        business_id=current.get("business_id"),
    )


@auth_router.post("/logout")
async def logout(response: Response, current=Depends(get_current_user)):
    _clear_auth_cookie(response)
    return {"ok": True}


@auth_router.get("/my-business")
async def my_business(request: Request, current=Depends(get_current_user)):
    """Return the current user's business account + plan info."""
    bid = current.get("business_id")
    if not bid:
        return None
    db = _get_db(request)
    biz = await db.business_accounts.find_one({"id": bid}, {"_id": 0})
    if not biz:
        return None
    plan = biz.get("plan", "free")
    limits = PLAN_LIMITS.get(plan, PLAN_LIMITS["free"])
    customer_count = await db.customers.count_documents({"business_id": bid})
    biz["plan_label"] = limits["label"]
    biz["customer_limit"] = limits["customers"]
    biz["customer_count"] = customer_count
    biz["near_limit"] = customer_count >= max(1, int(limits["customers"] * 0.8))
    biz["over_limit"] = customer_count >= limits["customers"]
    return biz
