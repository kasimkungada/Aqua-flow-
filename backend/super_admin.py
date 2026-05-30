"""Super-admin endpoints — platform-level controls (manage tenant businesses)."""
from fastapi import APIRouter, Request, Depends, HTTPException, Body
from motor.motor_asyncio import AsyncIOMotorDatabase
from typing import Optional
from datetime import datetime, timezone, timedelta

from auth import require_super_admin
from models import PLAN_LIMITS, now_iso


router = APIRouter(prefix="/api/super", tags=["super_admin"])


def db_of(request: Request) -> AsyncIOMotorDatabase:
    return request.app.state.db


@router.get("/businesses")
async def list_businesses(request: Request, _=Depends(require_super_admin)):
    """All registered tenant businesses with usage stats."""
    db = db_of(request)
    biz_list = await db.business_accounts.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    result = []
    for biz in biz_list:
        bid = biz["id"]
        owner = await db.users.find_one({"id": biz.get("owner_user_id")}, {"_id": 0, "password_hash": 0})
        profile = await db.business_profile.find_one({"business_id": bid}, {"_id": 0})
        customer_count = await db.customers.count_documents({"business_id": bid})
        order_count = await db.orders.count_documents({"business_id": bid})
        rev_docs = await db.payments.aggregate([
            {"$match": {"business_id": bid}},
            {"$group": {"_id": None, "total": {"$sum": "$amount"}}},
        ]).to_list(1)
        total_revenue = rev_docs[0]["total"] if rev_docs else 0
        plan = biz.get("plan", "free")
        limits = PLAN_LIMITS.get(plan, PLAN_LIMITS["free"])
        result.append({
            **biz,
            "owner_email": owner.get("email") if owner else None,
            "owner_name": owner.get("name") if owner else None,
            "phone": (profile or {}).get("phone", ""),
            "city": (profile or {}).get("city", ""),
            "plan_label": limits["label"],
            "customer_limit": limits["customers"],
            "customer_count": customer_count,
            "order_count": order_count,
            "total_revenue": round(total_revenue, 2),
        })
    return result


@router.get("/stats")
async def platform_stats(request: Request, _=Depends(require_super_admin)):
    db = db_of(request)
    biz_total = await db.business_accounts.count_documents({})
    biz_active = await db.business_accounts.count_documents({"active": True})
    by_plan = {"free": 0, "basic": 0, "pro": 0}
    async for doc in db.business_accounts.aggregate([
        {"$group": {"_id": "$plan", "count": {"$sum": 1}}},
    ]):
        if doc["_id"] in by_plan:
            by_plan[doc["_id"]] = doc["count"]
    total_customers = await db.customers.count_documents({})
    total_orders = await db.orders.count_documents({})
    rev_docs = await db.payments.aggregate([
        {"$group": {"_id": None, "total": {"$sum": "$amount"}}},
    ]).to_list(1)
    total_revenue = rev_docs[0]["total"] if rev_docs else 0

    # New signups last 30 days
    thirty_ago = (datetime.now(timezone.utc) - timedelta(days=30)).isoformat()
    new_30 = await db.business_accounts.count_documents({"created_at": {"$gte": thirty_ago}})

    return {
        "businesses_total": biz_total,
        "businesses_active": biz_active,
        "by_plan": by_plan,
        "total_customers": total_customers,
        "total_orders": total_orders,
        "total_revenue": round(total_revenue, 2),
        "new_signups_30d": new_30,
    }


@router.patch("/businesses/{business_id}/plan")
async def update_plan(
    business_id: str,
    payload: dict = Body(...),
    request: Request = None,
    _=Depends(require_super_admin),
):
    plan = (payload or {}).get("plan")
    if plan not in PLAN_LIMITS:
        raise HTTPException(400, f"Invalid plan. Choose one of: {list(PLAN_LIMITS.keys())}")
    db = db_of(request)
    res = await db.business_accounts.update_one(
        {"id": business_id},
        {"$set": {"plan": plan, "plan_updated_at": now_iso()}},
    )
    if res.matched_count == 0:
        raise HTTPException(404, "Business not found")
    biz = await db.business_accounts.find_one({"id": business_id}, {"_id": 0})
    return biz


@router.patch("/businesses/{business_id}/active")
async def update_active(
    business_id: str,
    payload: dict = Body(...),
    request: Request = None,
    _=Depends(require_super_admin),
):
    active = bool((payload or {}).get("active", True))
    db = db_of(request)
    res = await db.business_accounts.update_one(
        {"id": business_id}, {"$set": {"active": active}}
    )
    if res.matched_count == 0:
        raise HTTPException(404, "Business not found")
    return {"id": business_id, "active": active}


@router.delete("/businesses/{business_id}")
async def delete_business(business_id: str, request: Request, _=Depends(require_super_admin)):
    """Hard-delete a tenant + all of its data. Irreversible."""
    db = db_of(request)
    biz = await db.business_accounts.find_one({"id": business_id})
    if not biz:
        raise HTTPException(404, "Business not found")
    # Delete all data
    for coll in ("customers", "orders", "payments", "delivery_boys", "khata_entries", "business_profile", "inventory"):
        await db[coll].delete_many({"business_id": business_id})
    # Delete owner user
    if biz.get("owner_user_id"):
        await db.users.delete_one({"id": biz["owner_user_id"]})
    await db.business_accounts.delete_one({"id": business_id})
    return {"ok": True}
