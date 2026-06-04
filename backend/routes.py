from fastapi import APIRouter, HTTPException, Request, Depends, Query
from motor.motor_asyncio import AsyncIOMotorDatabase
from datetime import datetime, timezone
from typing import Optional, List

from models import (
    Customer, CustomerCreate, CustomerUpdate,
    DeliveryBoy, DeliveryBoyCreate, DeliveryBoyUpdate,
    Order, OrderCreate, OrderUpdate,
    Payment, PaymentCreate,
    Inventory, InventoryUpdate,
    KhataEntry, KhataEntryUpsert,
    BusinessProfile, BusinessProfileUpsert,
    new_id, now_iso,
)
from auth import get_current_user, require_business
from models import PLAN_LIMITS

router = APIRouter(prefix="/api", tags=["api"])


def db_of(request: Request) -> AsyncIOMotorDatabase:
    return request.app.state.db


# ---------------- Customers ----------------
@router.get("/customers", response_model=List[Customer])
async def list_customers(
    request: Request,
    q: Optional[str] = None,
    area: Optional[str] = None,
    _=Depends(require_business),
):
    db = db_of(request)
    query = {"business_id": _}
    if q:
        query["$or"] = [
            {"name": {"$regex": q, "$options": "i"}},
            {"phone": {"$regex": q, "$options": "i"}},
            {"address": {"$regex": q, "$options": "i"}},
            {"area": {"$regex": q, "$options": "i"}},
        ]
    if area:
        query["area"] = area
    rows = await db.customers.find(query, {"_id": 0}).sort("created_at", -1).to_list(2000)
    for r in rows:
        r.setdefault("area", "")
    return rows


@router.get("/customers/areas", response_model=List[str])
async def list_customer_areas(request: Request, _=Depends(require_business)):
    db = db_of(request)
    areas = await db.customers.distinct("area", {"business_id": _})
    cleaned = sorted({a for a in areas if a})
    return cleaned


@router.post("/customers", response_model=Customer)
async def create_customer(payload: CustomerCreate, request: Request, _=Depends(require_business)):
    db = db_of(request)
    # Plan limit (soft enforcement: hard block at limit)
    biz = await db.business_accounts.find_one({"id": _}, {"_id": 0})
    plan = (biz or {}).get("plan", "free")
    limit = PLAN_LIMITS.get(plan, PLAN_LIMITS["free"])["customers"]
    count = await db.customers.count_documents({"business_id": _})
    if count >= limit:
        raise HTTPException(403, f"Customer limit reached for {plan} plan ({limit}). Please upgrade.")
    cust = Customer(**payload.model_dump())
    doc = {**cust.model_dump(), "business_id": _}
    await db.customers.insert_one(doc)
    return cust


@router.get("/customers/{customer_id}", response_model=Customer)
async def get_customer(customer_id: str, request: Request, _=Depends(require_business)):
    db = db_of(request)
    row = await db.customers.find_one({"id": customer_id, "business_id": _}, {"_id": 0})
    if not row:
        raise HTTPException(404, "Customer not found")
    return row


@router.patch("/customers/{customer_id}", response_model=Customer)
async def update_customer(customer_id: str, payload: CustomerUpdate, request: Request, _=Depends(require_business)):
    db = db_of(request)
    updates = {k: v for k, v in payload.model_dump().items() if v is not None}
    if updates:
        await db.customers.update_one({"id": customer_id, "business_id": _}, {"$set": updates})
    row = await db.customers.find_one({"id": customer_id, "business_id": _}, {"_id": 0})
    if not row:
        raise HTTPException(404, "Customer not found")
    return row


@router.delete("/customers/{customer_id}")
async def delete_customer(customer_id: str, request: Request, _=Depends(require_business)):
    db = db_of(request)
    res = await db.customers.delete_one({"id": customer_id, "business_id": _})
    if res.deleted_count == 0:
        raise HTTPException(404, "Customer not found")
    return {"ok": True}


@router.get("/customers/{customer_id}/orders", response_model=List[Order])
async def customer_orders(customer_id: str, request: Request, _=Depends(require_business)):
    db = db_of(request)
    rows = await db.orders.find({"customer_id": customer_id, "business_id": _}, {"_id": 0}).sort("created_at", -1).to_list(500)
    return rows


@router.get("/customers/{customer_id}/payments", response_model=List[Payment])
async def customer_payments(customer_id: str, request: Request, _=Depends(require_business)):
    db = db_of(request)
    rows = await db.payments.find({"customer_id": customer_id, "business_id": _}, {"_id": 0}).sort("created_at", -1).to_list(500)
    return rows


# ---------------- Delivery Boys ----------------
@router.get("/delivery-boys", response_model=List[DeliveryBoy])
async def list_delivery_boys(request: Request, _=Depends(require_business)):
    db = db_of(request)
    rows = await db.delivery_boys.find({"business_id": _}, {"_id": 0}).sort("created_at", -1).to_list(500)
    return rows


@router.post("/delivery-boys", response_model=DeliveryBoy)
async def create_delivery_boy(payload: DeliveryBoyCreate, request: Request, _=Depends(require_business)):
    db = db_of(request)
    boy = DeliveryBoy(**payload.model_dump())
    doc = {**boy.model_dump(), "business_id": _}
    await db.delivery_boys.insert_one(doc)
    return boy


@router.patch("/delivery-boys/{boy_id}", response_model=DeliveryBoy)
async def update_delivery_boy(boy_id: str, payload: DeliveryBoyUpdate, request: Request, _=Depends(require_business)):
    db = db_of(request)
    updates = {k: v for k, v in payload.model_dump().items() if v is not None}
    if updates:
        await db.delivery_boys.update_one({"id": boy_id, "business_id": _}, {"$set": updates})
    row = await db.delivery_boys.find_one({"id": boy_id, "business_id": _}, {"_id": 0})
    if not row:
        raise HTTPException(404, "Delivery boy not found")
    return row


@router.delete("/delivery-boys/{boy_id}")
async def delete_delivery_boy(boy_id: str, request: Request, _=Depends(require_business)):
    db = db_of(request)
    res = await db.delivery_boys.delete_one({"id": boy_id, "business_id": _})
    if res.deleted_count == 0:
        raise HTTPException(404, "Delivery boy not found")
    return {"ok": True}


@router.get("/area-staff")
async def area_staff(request: Request, _=Depends(require_business)):
    db = db_of(request)
    customer_areas = await db.customers.distinct("area", {"business_id": _})
    customer_areas = [a for a in customer_areas if a]
    result = {}
    for area in customer_areas:
        boy = await db.delivery_boys.find_one(
            {"area": area, "active": True, "business_id": _}, {"_id": 0, "id": 1, "name": 1}
        )
        if boy:
            result[area] = {"boy_id": boy["id"], "boy_name": boy["name"]}
        else:
            result[area] = None
    return result


# ---------------- Orders ----------------
@router.get("/orders", response_model=List[Order])
async def list_orders(
    request: Request,
    status: Optional[str] = None,
    customer_id: Optional[str] = None,
    delivery_boy_id: Optional[str] = None,
    area: Optional[str] = None,
    limit: int = Query(default=500, le=2000),
    _=Depends(require_business),
):
    db = db_of(request)
    query = {"business_id": _}
    if status and status != "all":
        query["status"] = status
    if customer_id:
        query["customer_id"] = customer_id
    if delivery_boy_id:
        query["delivery_boy_id"] = delivery_boy_id
    if area:
        query["customer_area"] = area
    rows = await db.orders.find(query, {"_id": 0}).sort("created_at", -1).to_list(limit)
    for r in rows:
        r.setdefault("customer_area", "")
    return rows


@router.post("/orders", response_model=Order)
async def create_order(payload: OrderCreate, request: Request, _=Depends(require_business)):
    db = db_of(request)
    customer = await db.customers.find_one({"id": payload.customer_id, "business_id": _}, {"_id": 0})
    if not customer:
        raise HTTPException(404, "Customer not found")
    price = payload.price_per_jar if payload.price_per_jar is not None else customer.get("price_per_jar", 40.0)
    delivery_boy_id = payload.delivery_boy_id
    delivery_boy_name = None
    if not delivery_boy_id and customer.get("area"):
        auto = await db.delivery_boys.find_one(
            {"area": customer["area"], "active": True, "business_id": _}, {"_id": 0}
        )
        if auto:
            delivery_boy_id = auto["id"]
            delivery_boy_name = auto["name"]
    if delivery_boy_id and not delivery_boy_name:
        boy = await db.delivery_boys.find_one({"id": delivery_boy_id, "business_id": _}, {"_id": 0})
        if boy:
            delivery_boy_name = boy["name"]
    order = Order(
        customer_id=customer["id"],
        customer_name=customer["name"],
        customer_phone=customer["phone"],
        customer_address=customer["address"],
        customer_area=customer.get("area", ""),
        jar_quantity=payload.jar_quantity,
        price_per_jar=price,
        total_amount=round(price * payload.jar_quantity, 2),
        delivery_boy_id=delivery_boy_id,
        delivery_boy_name=delivery_boy_name,
        scheduled_date=payload.scheduled_date or now_iso(),
        notes=payload.notes or "",
    )
    doc = {**order.model_dump(), "business_id": _}
    await db.orders.insert_one(doc)
    await db.customers.update_one(
        {"id": customer["id"], "business_id": _},
        {"$inc": {"balance_due": order.total_amount}}
    )
    return order


@router.patch("/orders/{order_id}", response_model=Order)
async def update_order(order_id: str, payload: OrderUpdate, request: Request, _=Depends(require_business)):
    db = db_of(request)
    order = await db.orders.find_one({"id": order_id, "business_id": _}, {"_id": 0})
    if not order:
        raise HTTPException(404, "Order not found")
    updates = {}
    if payload.status is not None:
        updates["status"] = payload.status
        if payload.status == "delivered" and not order.get("delivered_at"):
            updates["delivered_at"] = now_iso()
            inv = await db.inventory.find_one({"business_id": _})
            if inv:
                await db.inventory.update_one(
                    {"business_id": _},
                    {"$inc": {"full_jars": -order["jar_quantity"], "empty_jars": order["jar_quantity"]},
                     "$set": {"updated_at": now_iso()}}
                )
    if payload.delivery_boy_id is not None:
        updates["delivery_boy_id"] = payload.delivery_boy_id
        boy = await db.delivery_boys.find_one({"id": payload.delivery_boy_id, "business_id": _}, {"_id": 0})
        updates["delivery_boy_name"] = boy["name"] if boy else None
    if payload.jar_quantity is not None:
        price = order["price_per_jar"]
        new_total = round(price * payload.jar_quantity, 2)
        diff = new_total - order["total_amount"]
        updates["jar_quantity"] = payload.jar_quantity
        updates["total_amount"] = new_total
        await db.customers.update_one(
            {"id": order["customer_id"], "business_id": _},
            {"$inc": {"balance_due": diff}}
        )
    if payload.notes is not None:
        updates["notes"] = payload.notes
    if updates:
        await db.orders.update_one({"id": order_id, "business_id": _}, {"$set": updates})
    row = await db.orders.find_one({"id": order_id, "business_id": _}, {"_id": 0})
    return row


@router.delete("/orders/{order_id}")
async def delete_order(order_id: str, request: Request, _=Depends(require_business)):
    db = db_of(request)
    order = await db.orders.find_one({"id": order_id, "business_id": _}, {"_id": 0})
    if not order:
        raise HTTPException(404, "Order not found")
    if order.get("payment_status") != "paid":
        await db.customers.update_one(
            {"id": order["customer_id"], "business_id": _},
            {"$inc": {"balance_due": -order["total_amount"]}}
        )
    await db.orders.delete_one({"id": order_id, "business_id": _})
    return {"ok": True}


# ---------------- Payments ----------------
@router.get("/payments", response_model=List[Payment])
async def list_payments(request: Request, _=Depends(require_business)):
    db = db_of(request)
    rows = await db.payments.find({"business_id": _}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return rows


@router.post("/payments", response_model=Payment)
async def create_payment(payload: PaymentCreate, request: Request, _=Depends(require_business)):
    db = db_of(request)
    customer = await db.customers.find_one({"id": payload.customer_id, "business_id": _}, {"_id": 0})
    if not customer:
        raise HTTPException(404, "Customer not found")
    pay = Payment(
        customer_id=customer["id"],
        customer_name=customer["name"],
        order_id=payload.order_id,
        amount=payload.amount,
        mode=payload.mode,
        note=payload.note or "",
    )
    doc = {**pay.model_dump(), "business_id": _}
    await db.payments.insert_one(doc)
    await db.customers.update_one(
        {"id": customer["id"], "business_id": _},
        {"$inc": {"balance_due": -payload.amount}}
    )
    if payload.order_id:
        order = await db.orders.find_one({"id": payload.order_id, "business_id": _}, {"_id": 0})
        if order:
            agg = db.payments.aggregate([
                {"$match": {"order_id": payload.order_id, "business_id": _}},
                {"$group": {"_id": None, "total": {"$sum": "$amount"}}},
            ])
            agg_docs = await agg.to_list(1)
            paid_total = agg_docs[0]["total"] if agg_docs else 0
            new_status = "paid" if paid_total >= order["total_amount"] else "partial"
            await db.orders.update_one(
                {"id": payload.order_id, "business_id": _}, {"$set": {"payment_status": new_status}}
            )
    return pay


# ---------------- Inventory ----------------
@router.get("/inventory", response_model=Inventory)
async def get_inventory(request: Request, _=Depends(require_business)):
    db = db_of(request)
    inv = await db.inventory.find_one({"business_id": _})
    if not inv:
        data = Inventory().model_dump()
        await db.inventory.insert_one({"business_id": _, **data})
        return data
    inv.pop("_id", None)
    inv.pop("business_id", None)
    return inv


@router.patch("/inventory", response_model=Inventory)
async def update_inventory(payload: InventoryUpdate, request: Request, _=Depends(require_business)):
    db = db_of(request)
    updates = {k: v for k, v in payload.model_dump().items() if v is not None}
    updates["updated_at"] = now_iso()
    await db.inventory.update_one(
        {"business_id": _}, {"$set": {**updates, "business_id": _}}, upsert=True
    )
    inv = await db.inventory.find_one({"business_id": _})
    inv.pop("_id", None)
    inv.pop("business_id", None)
    return inv


# ---------------- Dashboard ----------------
@router.get("/dashboard/stats")
async def dashboard_stats(request: Request, _=Depends(require_business)):
    db = db_of(request)
    now = datetime.now(timezone.utc)
    month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0).isoformat()

    total_orders = await db.orders.count_documents({"business_id": _})
    pending_deliveries = await db.orders.count_documents({"business_id": _, "status": {"$in": ["pending", "dispatched"]}})
    active_customers = await db.customers.count_documents({"business_id": _})
    delivery_boys = await db.delivery_boys.count_documents({"business_id": _, "active": True})

    # Revenue from payments this month
    revenue_pipeline = [
        {"$match": {"business_id": _, "created_at": {"$gte": month_start}}},
        {"$group": {"_id": None, "total": {"$sum": "$amount"}}},
    ]
    rev_cur = db.payments.aggregate(revenue_pipeline)
    rev_docs = await rev_cur.to_list(1)
    monthly_revenue = rev_docs[0]["total"] if rev_docs else 0

    # Outstanding dues
    dues_pipeline = [
        {"$match": {"business_id": _}},
        {"$group": {"_id": None, "total": {"$sum": "$balance_due"}}},
    ]
    dues_cur = db.customers.aggregate(dues_pipeline)
    dues_docs = await dues_cur.to_list(1)
    outstanding_dues = dues_docs[0]["total"] if dues_docs else 0

    # Inventory
    inv = await db.inventory.find_one({"business_id": _}) or {}
    full_jars = inv.get("full_jars", 0)
    low_stock = full_jars <= inv.get("low_stock_threshold", 20)

    # Recent orders
    recent = await db.orders.find({"business_id": _}, {"_id": 0}).sort("created_at", -1).to_list(10)

    # Status counts
    status_counts = {"pending": 0, "dispatched": 0, "delivered": 0, "cancelled": 0}
    async for doc in db.orders.aggregate([
        {"$match": {"business_id": _}},
        {"$group": {"_id": "$status", "count": {"$sum": 1}}},
    ]):
        if doc["_id"] in status_counts:
            status_counts[doc["_id"]] = doc["count"]

    # Last 7 days delivered trend
    trend = []
    for i in range(6, -1, -1):
        day = (now.replace(hour=0, minute=0, second=0, microsecond=0))
        from datetime import timedelta
        start = (day - timedelta(days=i)).isoformat()
        end = (day - timedelta(days=i - 1)).isoformat()
        count = await db.orders.count_documents({
            "business_id": _,
            "status": "delivered",
            "delivered_at": {"$gte": start, "$lt": end},
        })
        trend.append({"date": start[:10], "delivered": count})

    # Area-wise pending deliveries with assigned staff
    area_pipeline = [
        {"$match": {"business_id": _, "status": {"$in": ["pending", "dispatched"]}}},
        {"$group": {"_id": "$customer_area", "count": {"$sum": 1}}},
    ]
    raw_areas = []
    async for doc in db.orders.aggregate(area_pipeline):
        raw_areas.append({"area": doc["_id"] or "Unassigned", "count": doc["count"]})
    area_pending = []
    for a in raw_areas:
        staff_name = None
        if a["area"] and a["area"] != "Unassigned":
            boy = await db.delivery_boys.find_one(
                {"area": a["area"], "active": True, "business_id": _}, {"_id": 0, "name": 1}
            )
            if boy:
                staff_name = boy["name"]
        area_pending.append({**a, "staff_name": staff_name})
    area_pending.sort(
        key=lambda x: (0 if x["staff_name"] else 1, -x["count"], x["area"])
    )

    return {
        "total_orders": total_orders,
        "pending_deliveries": pending_deliveries,
        "active_customers": active_customers,
        "delivery_boys": delivery_boys,
        "monthly_revenue": round(monthly_revenue, 2),
        "outstanding_dues": round(outstanding_dues, 2),
        "full_jars": full_jars,
        "empty_jars": inv.get("empty_jars", 0),
        "low_stock": low_stock,
        "status_counts": status_counts,
        "recent_orders": recent,
        "trend": trend,
        "area_pending": area_pending,
    }


# ---------------- Khata (Monthly Ledger) ----------------
import calendar


def _month_bounds(year: int, month: int):
    start = datetime(year, month, 1, tzinfo=timezone.utc).isoformat()
    if month == 12:
        end = datetime(year + 1, 1, 1, tzinfo=timezone.utc).isoformat()
    else:
        end = datetime(year, month + 1, 1, tzinfo=timezone.utc).isoformat()
    return start, end


@router.get("/customers/{customer_id}/khata")
async def get_khata(
    customer_id: str,
    year: int,
    month: int,
    request: Request,
    _=Depends(require_business),
):
    if month < 1 or month > 12:
        raise HTTPException(400, "Invalid month")
    db = db_of(request)
    customer = await db.customers.find_one({"id": customer_id, "business_id": _}, {"_id": 0})
    if not customer:
        raise HTTPException(404, "Customer not found")

    days_in_month = calendar.monthrange(year, month)[1]
    price = customer.get("price_per_jar", 40.0)

    cursor = db.khata_entries.find(
        {"customer_id": customer_id, "business_id": _, "year": year, "month": month}, {"_id": 0}
    )
    by_day = {}
    async for e in cursor:
        by_day[e["day"]] = e

    entries = []
    total_delivered = 0
    total_returned = 0
    running_balance = 0  # in jars (delivered - returned cumulative within month)
    for d in range(1, days_in_month + 1):
        e = by_day.get(d, {})
        jd = int(e.get("jars_delivered", 0) or 0)
        jr = int(e.get("jars_returned", 0) or 0)
        running_balance += (jd - jr)
        total_delivered += jd
        total_returned += jr
        entries.append({
            "day": d,
            "jars_delivered": jd,
            "jars_returned": jr,
            "balance_jars": running_balance,
            "notes": e.get("notes", ""),
        })

    month_amount = round(total_delivered * price, 2)

    # Previous due: sum of all prior khata months × current price minus payments made before month_start
    month_start, month_end = _month_bounds(year, month)
    prev_pipeline = [
        {"$match": {
            "customer_id": customer_id,
            "business_id": _,
            "$or": [
                {"year": {"$lt": year}},
                {"$and": [{"year": year}, {"month": {"$lt": month}}]},
            ],
        }},
        {"$group": {"_id": None, "delivered": {"$sum": "$jars_delivered"}}},
    ]
    pdocs = await db.khata_entries.aggregate(prev_pipeline).to_list(1)
    prev_jars = pdocs[0]["delivered"] if pdocs else 0
    prev_amount = round(prev_jars * price, 2)

    prev_payments_pipeline = [
        {"$match": {"customer_id": customer_id, "business_id": _, "created_at": {"$lt": month_start}}},
        {"$group": {"_id": None, "total": {"$sum": "$amount"}}},
    ]
    prev_pay_docs = await db.payments.aggregate(prev_payments_pipeline).to_list(1)
    prev_payments = prev_pay_docs[0]["total"] if prev_pay_docs else 0
    prev_due = round(prev_amount - prev_payments, 2)

    mp_pipeline = [
        {"$match": {"customer_id": customer_id, "business_id": _, "created_at": {"$gte": month_start, "$lt": month_end}}},
        {"$group": {"_id": None, "total": {"$sum": "$amount"}}},
    ]
    mp_docs = await db.payments.aggregate(mp_pipeline).to_list(1)
    month_payments = mp_docs[0]["total"] if mp_docs else 0

    grand_total = round(prev_due + month_amount - month_payments, 2)

    return {
        "customer": customer,
        "year": year,
        "month": month,
        "days_in_month": days_in_month,
        "price_per_jar": price,
        "entries": entries,
        "total_jars_delivered": total_delivered,
        "total_jars_returned": total_returned,
        "month_amount": month_amount,
        "month_payments": round(month_payments, 2),
        "previous_due": prev_due,
        "grand_total_due": grand_total,
    }


@router.put("/customers/{customer_id}/khata")
async def upsert_khata(
    customer_id: str,
    payload: KhataEntryUpsert,
    request: Request,
    _=Depends(require_business),
):
    db = db_of(request)
    customer = await db.customers.find_one({"id": customer_id, "business_id": _}, {"_id": 0})
    if not customer:
        raise HTTPException(404, "Customer not found")
    if payload.month < 1 or payload.month > 12:
        raise HTTPException(400, "Invalid month")
    days_in_month = calendar.monthrange(payload.year, payload.month)[1]
    if payload.day < 1 or payload.day > days_in_month:
        raise HTTPException(400, "Invalid day for given month")

    key = {
        "customer_id": customer_id,
        "business_id": _,
        "year": payload.year,
        "month": payload.month,
        "day": payload.day,
    }
    update = {
        **key,
        "jars_delivered": max(0, payload.jars_delivered),
        "jars_returned": max(0, payload.jars_returned),
        "notes": payload.notes or "",
        "updated_at": now_iso(),
    }
    existing = await db.khata_entries.find_one(key, {"_id": 0})
    if existing:
        await db.khata_entries.update_one(key, {"$set": update})
    else:
        update["id"] = new_id()
        await db.khata_entries.insert_one(update)
    saved = await db.khata_entries.find_one(key, {"_id": 0})
    return saved



# ---------------- Business Profile ----------------
LOGO_MAX_BYTES = 1_500_000  # ~1.5 MB after base64 encoding


@router.get("/business")
async def get_business(request: Request, _=Depends(require_business)):
    db = db_of(request)
    doc = await db.business_profile.find_one({"business_id": _})
    if not doc:
        return None
    doc.pop("_id", None)
    return doc


@router.put("/business")
async def upsert_business(
    payload: BusinessProfileUpsert,
    request: Request,
    _=Depends(require_business),
):
    if payload.logo_data_url and len(payload.logo_data_url) > LOGO_MAX_BYTES:
        raise HTTPException(400, "Logo too large (max ~1MB)")
    db = db_of(request)
    # Drop None values so optional fields fall back to BusinessProfile defaults
    # (e.g. omitting `language` should keep the stored one, not crash on str=None).
    incoming = {k: v for k, v in payload.model_dump().items() if v is not None}
    existing = await db.business_profile.find_one({"business_id": _}, {"_id": 0}) or {}
    merged = {**existing, **incoming}
    merged.pop("business_id", None)
    profile = BusinessProfile(**merged)
    doc = {**profile.model_dump(), "business_id": _}
    await db.business_profile.update_one(
        {"business_id": _}, {"$set": doc}, upsert=True
    )
    return doc
