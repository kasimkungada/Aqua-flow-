from datetime import datetime, timezone, timedelta
from fastapi import APIRouter, Depends, Request
from motor.motor_asyncio import AsyncIOMotorDatabase

from auth import get_current_user, require_business

router = APIRouter(prefix="/api/reports", tags=["reports"])


def db_of(request: Request) -> AsyncIOMotorDatabase:
    return request.app.state.db


def _day_bounds(now: datetime, days_ago: int = 0):
    day = now.replace(hour=0, minute=0, second=0, microsecond=0) - timedelta(days=days_ago)
    return day.isoformat(), (day + timedelta(days=1)).isoformat()


async def _sum(db, coll: str, match: dict, field: str) -> float:
    pipeline = [{"$match": match}, {"$group": {"_id": None, "total": {"$sum": f"${field}"}}}]
    docs = await db[coll].aggregate(pipeline).to_list(1)
    return docs[0]["total"] if docs else 0


@router.get("/daily")
async def daily(request: Request, _=Depends(require_business)):
    db = db_of(request)
    now = datetime.now(timezone.utc)
    start, end = _day_bounds(now)

    delivered_today = await db.orders.count_documents({
        "status": "delivered",
        "delivered_at": {"$gte": start, "$lt": end},
    })
    pending_today = await db.orders.count_documents({"status": {"$in": ["pending", "dispatched"]}})
    revenue_today = await _sum(db, "payments", {"created_at": {"$gte": start, "$lt": end}}, "amount")

    jars_delivered = await _sum(db, "orders", {
        "status": "delivered",
        "delivered_at": {"$gte": start, "$lt": end},
    }, "jar_quantity")
    # "empties returned" proxy: equal to jars delivered today (jars swap); exposed separately for future refinement
    jars_returned = jars_delivered

    # Delivery boy performance today
    pipeline = [
        {"$match": {"status": "delivered", "delivered_at": {"$gte": start, "$lt": end}}},
        {"$group": {
            "_id": "$delivery_boy_id",
            "name": {"$first": "$delivery_boy_name"},
            "deliveries": {"$sum": 1},
            "jars": {"$sum": "$jar_quantity"},
            "revenue": {"$sum": "$total_amount"},
        }},
        {"$sort": {"deliveries": -1}},
    ]
    staff = []
    async for row in db.orders.aggregate(pipeline):
        staff.append({
            "id": row.get("_id"),
            "name": row.get("name") or "Unassigned",
            "deliveries": row["deliveries"],
            "jars": row["jars"],
            "revenue": round(row["revenue"], 2),
        })

    return {
        "delivered_today": delivered_today,
        "pending_today": pending_today,
        "revenue_today": round(revenue_today, 2),
        "jars_delivered": jars_delivered,
        "jars_returned": jars_returned,
        "staff_performance": staff,
        "date": start[:10],
    }


@router.get("/weekly")
async def weekly(request: Request, _=Depends(require_business)):
    db = db_of(request)
    now = datetime.now(timezone.utc)
    week_start = (now.replace(hour=0, minute=0, second=0, microsecond=0) - timedelta(days=6)).isoformat()
    end = (now.replace(hour=0, minute=0, second=0, microsecond=0) + timedelta(days=1)).isoformat()

    total_orders = await db.orders.count_documents({"created_at": {"$gte": week_start, "$lt": end}})
    week_revenue = await _sum(db, "payments", {"created_at": {"$gte": week_start, "$lt": end}}, "amount")

    delivered = await db.orders.count_documents({
        "status": "delivered",
        "created_at": {"$gte": week_start, "$lt": end},
    })
    success_rate = round((delivered / total_orders) * 100, 1) if total_orders else 0

    # Per-day revenue chart
    chart = []
    for i in range(6, -1, -1):
        s, e = _day_bounds(now, i)
        amt = await _sum(db, "payments", {"created_at": {"$gte": s, "$lt": e}}, "amount")
        chart.append({"date": s[:10], "revenue": round(amt, 2)})

    # Top 5 customers
    top_pipeline = [
        {"$match": {"created_at": {"$gte": week_start, "$lt": end}}},
        {"$group": {
            "_id": "$customer_id",
            "name": {"$first": "$customer_name"},
            "orders": {"$sum": 1},
            "jars": {"$sum": "$jar_quantity"},
            "amount": {"$sum": "$total_amount"},
        }},
        {"$sort": {"orders": -1}},
        {"$limit": 5},
    ]
    top_customers = []
    async for r in db.orders.aggregate(top_pipeline):
        top_customers.append({
            "id": r["_id"],
            "name": r.get("name") or "—",
            "orders": r["orders"],
            "jars": r["jars"],
            "amount": round(r["amount"], 2),
        })

    outstanding = await _sum(db, "customers", {}, "balance_due")

    return {
        "range_start": week_start[:10],
        "range_end": end[:10],
        "total_orders": total_orders,
        "week_revenue": round(week_revenue, 2),
        "success_rate": success_rate,
        "delivered": delivered,
        "outstanding_dues": round(outstanding, 2),
        "chart": chart,
        "top_customers": top_customers,
    }


@router.get("/monthly")
async def monthly(request: Request, _=Depends(require_business)):
    db = db_of(request)
    now = datetime.now(timezone.utc)
    month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    month_start_iso = month_start.isoformat()
    next_month = (month_start + timedelta(days=32)).replace(day=1)
    next_month_iso = next_month.isoformat()

    month_revenue = await _sum(db, "payments", {"created_at": {"$gte": month_start_iso, "$lt": next_month_iso}}, "amount")

    jars_delivered = await _sum(db, "orders", {
        "status": "delivered",
        "delivered_at": {"$gte": month_start_iso, "$lt": next_month_iso},
    }, "jar_quantity")

    new_customers = await db.customers.count_documents({
        "created_at": {"$gte": month_start_iso, "$lt": next_month_iso}
    })

    # Last 6 months revenue chart
    chart = []
    cursor = month_start
    ranges = []
    for _ in range(6):
        end = cursor
        start = (end - timedelta(days=1)).replace(day=1)
        ranges.append((start, end))
        cursor = start
    ranges.reverse()
    ranges.append((month_start, next_month))
    ranges = ranges[-6:]
    for s, e in ranges:
        amt = await _sum(db, "payments", {"created_at": {"$gte": s.isoformat(), "$lt": e.isoformat()}}, "amount")
        chart.append({
            "month": s.strftime("%b %Y"),
            "revenue": round(amt, 2),
        })

    # Best performing delivery staff (by deliveries this month)
    pipeline = [
        {"$match": {"status": "delivered", "delivered_at": {"$gte": month_start_iso, "$lt": next_month_iso}}},
        {"$group": {
            "_id": "$delivery_boy_id",
            "name": {"$first": "$delivery_boy_name"},
            "deliveries": {"$sum": 1},
            "jars": {"$sum": "$jar_quantity"},
            "revenue": {"$sum": "$total_amount"},
        }},
        {"$sort": {"deliveries": -1}},
        {"$limit": 5},
    ]
    best_staff = []
    async for r in db.orders.aggregate(pipeline):
        best_staff.append({
            "id": r.get("_id"),
            "name": r.get("name") or "Unassigned",
            "deliveries": r["deliveries"],
            "jars": r["jars"],
            "revenue": round(r["revenue"], 2),
        })

    total_orders = await db.orders.count_documents({
        "created_at": {"$gte": month_start_iso, "$lt": next_month_iso}
    })

    return {
        "month_label": month_start.strftime("%B %Y"),
        "month_revenue": round(month_revenue, 2),
        "jars_delivered": jars_delivered,
        "new_customers": new_customers,
        "total_orders": total_orders,
        "chart": chart,
        "best_staff": best_staff,
    }
