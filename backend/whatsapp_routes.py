"""Bulk WhatsApp queues — used by the dashboard 'Send all bills/reminders/confirms' actions.

All queries are scoped by the caller's `business_id` via the `require_business` dependency.
"""
import urllib.parse
from datetime import datetime, timedelta, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from motor.motor_asyncio import AsyncIOMotorDatabase

from auth import require_business

router = APIRouter(prefix="/api/whatsapp", tags=["whatsapp"])


def db_of(request: Request) -> AsyncIOMotorDatabase:
    return request.app.state.db


def normalise_phone(raw: str) -> str:
    digits = "".join(ch for ch in (raw or "") if ch.isdigit())
    if len(digits) == 10:
        return "91" + digits
    if len(digits) == 12 and digits.startswith("91"):
        return digits
    return digits


def upi_link(upi_id: str, business: str, amount: float, note: str = "") -> Optional[str]:
    if not upi_id:
        return None
    params = {
        "pa": upi_id,
        "pn": business,
        "am": f"{max(0, amount):.2f}",
        "cu": "INR",
    }
    if note:
        params["tn"] = note
    return "upi://pay?" + urllib.parse.urlencode(params, quote_via=urllib.parse.quote)


def wa_link(phone: str, text: str) -> str:
    return f"https://wa.me/{phone}?text={urllib.parse.quote(text)}"


async def _get_biz_profile(db: AsyncIOMotorDatabase, business_id: str) -> dict:
    return await db.business_profile.find_one({"business_id": business_id}, {"_id": 0}) or {}


def _bill_message(biz_name: str, customer_name: str, month_label: str,
                  total_jars: int, month_amount: float, prev_due: float,
                  grand_total: float, upi: Optional[str]) -> str:
    lines = [
        f"Namaskar {customer_name} ji! 🙏",
        f"{biz_name} - Water Delivery Bill",
        "",
        f"📅 Month: {month_label}",
        f"🫙 Total Jars: {total_jars}",
        f"💰 Amount: ₹{month_amount:.2f}",
        f"⏳ Previous Due: ₹{prev_due:.2f}",
        f"📊 Total Payable: ₹{grand_total:.2f}",
        "",
        "Please pay by 5 tarikh.",
    ]
    if upi:
        lines.append(f"UPI: {upi}")
    lines += [
        "Thank you! 🙏",
        f"- {biz_name}",
    ]
    return "\n".join(lines)


@router.get("/queue/bills")
async def queue_bills(
    request: Request,
    year: int = Query(...),
    month: int = Query(...),
    bid: str = Depends(require_business),
):
    if month < 1 or month > 12:
        raise HTTPException(400, "Invalid month")
    db = db_of(request)
    biz = await _get_biz_profile(db, bid)
    biz_name = biz.get("business_name", "AquaFlow")
    upi = biz.get("upi_id") or ""
    month_label = datetime(year, month, 1).strftime("%B %Y")

    customers = await db.customers.find(
        {"business_id": bid}, {"_id": 0}
    ).sort("name", 1).to_list(2000)
    queue = []
    for c in customers:
        cid = c["id"]
        # Jars delivered in this month (scoped to tenant)
        pipe = [
            {"$match": {"customer_id": cid, "business_id": bid, "year": year, "month": month}},
            {"$group": {"_id": None, "total": {"$sum": "$jars_delivered"}}},
        ]
        docs = await db.khata_entries.aggregate(pipe).to_list(1)
        total_jars = docs[0]["total"] if docs else 0
        # Previous due (jars) — scoped
        prev_p = [
            {"$match": {
                "customer_id": cid,
                "business_id": bid,
                "$or": [
                    {"year": {"$lt": year}},
                    {"$and": [{"year": year}, {"month": {"$lt": month}}]},
                ],
            }},
            {"$group": {"_id": None, "total": {"$sum": "$jars_delivered"}}},
        ]
        prev_docs = await db.khata_entries.aggregate(prev_p).to_list(1)
        prev_jars = prev_docs[0]["total"] if prev_docs else 0
        price = c.get("price_per_jar", 40)
        month_amount = round(total_jars * price, 2)
        prev_amount = round(prev_jars * price, 2)
        # Payments — scoped
        if month == 12:
            month_end = datetime(year + 1, 1, 1, tzinfo=timezone.utc).isoformat()
        else:
            month_end = datetime(year, month + 1, 1, tzinfo=timezone.utc).isoformat()
        month_start = datetime(year, month, 1, tzinfo=timezone.utc).isoformat()
        prev_pay_docs = await db.payments.aggregate([
            {"$match": {"customer_id": cid, "business_id": bid, "created_at": {"$lt": month_start}}},
            {"$group": {"_id": None, "total": {"$sum": "$amount"}}},
        ]).to_list(1)
        prev_pay = prev_pay_docs[0]["total"] if prev_pay_docs else 0
        m_pay_docs = await db.payments.aggregate([
            {"$match": {"customer_id": cid, "business_id": bid,
                        "created_at": {"$gte": month_start, "$lt": month_end}}},
            {"$group": {"_id": None, "total": {"$sum": "$amount"}}},
        ]).to_list(1)
        m_pay = m_pay_docs[0]["total"] if m_pay_docs else 0
        prev_due = round(prev_amount - prev_pay, 2)
        grand_total = round(prev_due + month_amount - m_pay, 2)
        if total_jars == 0 and grand_total <= 0:
            continue  # nothing to send
        upi_l = upi_link(upi, biz_name, grand_total, f"{biz_name} - {month_label}") if upi else None
        msg = _bill_message(biz_name, c["name"], month_label, total_jars, month_amount, prev_due, grand_total, upi_l)
        phone = normalise_phone(c["phone"])
        queue.append({
            "customer_id": cid,
            "customer_name": c["name"],
            "phone": c["phone"],
            "area": c.get("area", ""),
            "total_jars": total_jars,
            "grand_total_due": grand_total,
            "wa_link": wa_link(phone, msg) if phone else None,
            "message": msg,
        })
    return {
        "month_label": month_label,
        "count": len(queue),
        "queue": queue,
    }


@router.get("/queue/reminders")
async def queue_reminders(request: Request, bid: str = Depends(require_business)):
    db = db_of(request)
    biz = await _get_biz_profile(db, bid)
    biz_name = biz.get("business_name", "AquaFlow")
    upi = biz.get("upi_id") or ""
    customers = await db.customers.find(
        {"business_id": bid, "balance_due": {"$gt": 0}}, {"_id": 0}
    ).sort("balance_due", -1).to_list(2000)
    queue = []
    for c in customers:
        due = c.get("balance_due", 0)
        upi_l = upi_link(upi, biz_name, due, f"{biz_name} Reminder") if upi else None
        lines = [
            f"Namaskar {c['name']} ji 🙏",
            f"{biz_name} ki taraf se reminder.",
            "",
            f"Aapke account par ₹{due:.2f} ka payment baki hai.",
            "Kripaya jaldi se chukta karein.",
        ]
        if upi_l:
            lines.append(f"UPI: {upi}")
        lines += ["", "Dhanyavaad! 🙏", f"- {biz_name}"]
        msg = "\n".join(lines)
        phone = normalise_phone(c["phone"])
        queue.append({
            "customer_id": c["id"],
            "customer_name": c["name"],
            "phone": c["phone"],
            "area": c.get("area", ""),
            "balance_due": due,
            "wa_link": wa_link(phone, msg) if phone else None,
            "message": msg,
        })
    return {"count": len(queue), "queue": queue}


@router.get("/queue/delivery-confirms")
async def queue_delivery_confirms(
    request: Request,
    date: Optional[str] = Query(None, description="YYYY-MM-DD (defaults to today UTC)"),
    bid: str = Depends(require_business),
):
    db = db_of(request)
    biz = await _get_biz_profile(db, bid)
    biz_name = biz.get("business_name", "AquaFlow")

    if date:
        try:
            day = datetime.strptime(date, "%Y-%m-%d").replace(tzinfo=timezone.utc)
        except ValueError:
            raise HTTPException(400, "Invalid date (use YYYY-MM-DD)")
    else:
        day = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
    start = day.isoformat()
    end = (day + timedelta(days=1)).isoformat()

    orders = await db.orders.find({
        "business_id": bid,
        "status": "delivered",
        "delivered_at": {"$gte": start, "$lt": end},
    }, {"_id": 0}).sort("delivered_at", -1).to_list(1000)

    queue = []
    for o in orders:
        lines = [
            f"✅ {biz_name} - Jar Delivered!",
            "",
            f"Namaskar {o['customer_name']} ji 🙏",
            f"Aapke {o['jar_quantity']} jar safely deliver ho gaye hain.",
            f"Aaj ki rashi: ₹{o['total_amount']:.2f}",
            "",
            "Dhanyavaad! 🙏",
            f"- {biz_name}",
        ]
        msg = "\n".join(lines)
        phone = normalise_phone(o["customer_phone"])
        queue.append({
            "order_id": o["id"],
            "customer_name": o["customer_name"],
            "phone": o["customer_phone"],
            "area": o.get("customer_area", ""),
            "jars": o["jar_quantity"],
            "amount": o["total_amount"],
            "wa_link": wa_link(phone, msg) if phone else None,
            "message": msg,
        })
    return {"date": start[:10], "count": len(queue), "queue": queue}


@router.get("/banners")
async def dashboard_banners(request: Request, bid: str = Depends(require_business)):
    """Counts for dashboard auto-WhatsApp banners — scoped per tenant."""
    db = db_of(request)
    now = datetime.now(timezone.utc)

    customers_total = await db.customers.count_documents({"business_id": bid})
    customers_with_due = await db.customers.count_documents({
        "business_id": bid, "balance_due": {"$gt": 0}
    })

    # Today delivered (tenant-scoped)
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0).isoformat()
    today_end = (now.replace(hour=0, minute=0, second=0, microsecond=0) + timedelta(days=1)).isoformat()
    delivered_today = await db.orders.count_documents({
        "business_id": bid,
        "status": "delivered",
        "delivered_at": {"$gte": today_start, "$lt": today_end},
    })

    return {
        "today": now.strftime("%Y-%m-%d"),
        "weekday": now.strftime("%A"),
        "day_of_month": now.day,
        "customers_total": customers_total,
        "customers_with_due": customers_with_due,
        "delivered_today": delivered_today,
    }
