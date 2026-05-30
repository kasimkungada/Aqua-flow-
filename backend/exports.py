"""Export helpers — Excel & PDF generation for monthly reports."""
import base64
import calendar
import io
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response
from motor.motor_asyncio import AsyncIOMotorDatabase

from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, Image,
)

from auth import get_current_user, require_business

router = APIRouter(prefix="/api/reports/export", tags=["exports"])


def db_of(request: Request) -> AsyncIOMotorDatabase:
    return request.app.state.db


def _month_range(year: int, month: int):
    start = datetime(year, month, 1, tzinfo=timezone.utc)
    if month == 12:
        end = datetime(year + 1, 1, 1, tzinfo=timezone.utc)
    else:
        end = datetime(year, month + 1, 1, tzinfo=timezone.utc)
    return start.isoformat(), end.isoformat()


async def _gather_customer_month(db, customer: dict, year: int, month: int, business_id: str):
    cid = customer["id"]
    cursor = db.khata_entries.find(
        {"customer_id": cid, "business_id": business_id, "year": year, "month": month}, {"_id": 0}
    )
    days = {}
    async for e in cursor:
        days[e["day"]] = e
    days_in_month = calendar.monthrange(year, month)[1]
    rows = []
    total_jars = 0
    for d in range(1, days_in_month + 1):
        e = days.get(d, {})
        jd = int(e.get("jars_delivered", 0) or 0)
        if jd == 0:
            continue
        total_jars += jd
        rows.append({
            "day": d,
            "jars_delivered": jd,
            "jars_returned": int(e.get("jars_returned", 0) or 0),
            "amount": round(jd * customer.get("price_per_jar", 40), 2),
            "notes": e.get("notes", ""),
        })
    # Previous due
    prev_pipe = [
        {"$match": {
            "customer_id": cid,
            "business_id": business_id,
            "$or": [
                {"year": {"$lt": year}},
                {"$and": [{"year": year}, {"month": {"$lt": month}}]},
            ],
        }},
        {"$group": {"_id": None, "delivered": {"$sum": "$jars_delivered"}}},
    ]
    pdocs = await db.khata_entries.aggregate(prev_pipe).to_list(1)
    prev_jars = pdocs[0]["delivered"] if pdocs else 0
    price = customer.get("price_per_jar", 40)
    prev_amount = round(prev_jars * price, 2)
    month_start, month_end = _month_range(year, month)
    prev_pay = await db.payments.aggregate([
        {"$match": {"customer_id": cid, "business_id": business_id, "created_at": {"$lt": month_start}}},
        {"$group": {"_id": None, "total": {"$sum": "$amount"}}},
    ]).to_list(1)
    prev_payments = prev_pay[0]["total"] if prev_pay else 0
    month_pay = await db.payments.aggregate([
        {"$match": {"customer_id": cid, "business_id": business_id, "created_at": {"$gte": month_start, "$lt": month_end}}},
        {"$group": {"_id": None, "total": {"$sum": "$amount"}}},
    ]).to_list(1)
    month_payments = month_pay[0]["total"] if month_pay else 0
    month_amount = round(total_jars * price, 2)
    prev_due = round(prev_amount - prev_payments, 2)
    grand_total = round(prev_due + month_amount - month_payments, 2)
    return {
        "customer": customer,
        "rows": rows,
        "total_jars": total_jars,
        "month_amount": month_amount,
        "previous_due": prev_due,
        "month_payments": round(month_payments, 2),
        "grand_total_due": grand_total,
        "price": price,
    }


@router.get("/excel")
async def export_excel(
    year: int = Query(...),
    month: int = Query(...),
    request: Request = None,
    _=Depends(require_business),
):
    if month < 1 or month > 12:
        raise HTTPException(400, "Invalid month")
    db = db_of(request)
    customers = await db.customers.find({"business_id": _}, {"_id": 0}).sort("area", 1).to_list(2000)
    biz = await db.business_profile.find_one({"business_id": _}) or {}
    biz_name = biz.get("business_name", "AquaFlow")
    month_label = datetime(year, month, 1).strftime("%B %Y")

    wb = Workbook()
    # Sheet 1 — per customer rows
    ws = wb.active
    ws.title = "Customer Data"
    ws.append([f"{biz_name} — Monthly Report — {month_label}"])
    ws.merge_cells(start_row=1, start_column=1, end_row=1, end_column=8)
    ws.cell(row=1, column=1).font = Font(bold=True, size=14)
    ws.cell(row=1, column=1).alignment = Alignment(horizontal="center")

    headers = ["Customer", "Area", "Phone", "Date", "Jars", "Amount (₹)", "Notes", "Status"]
    ws.append(headers)
    for col in range(1, len(headers) + 1):
        c = ws.cell(row=2, column=col)
        c.font = Font(bold=True, color="FFFFFF")
        c.fill = PatternFill("solid", fgColor="0284C7")
        c.alignment = Alignment(horizontal="center")

    # Area summary aggregations
    area_summary = {}
    for cust in customers:
        data = await _gather_customer_month(db, cust, year, month, _)
        a = cust.get("area") or "Unassigned"
        s = area_summary.setdefault(a, {"customers": 0, "jars": 0, "amount": 0, "due": 0})
        s["customers"] += 1
        s["jars"] += data["total_jars"]
        s["amount"] += data["month_amount"]
        s["due"] += data["grand_total_due"]
        for row in data["rows"]:
            ws.append([
                cust["name"], cust.get("area", ""), cust["phone"],
                f"{year}-{month:02d}-{row['day']:02d}",
                row["jars_delivered"],
                row["amount"],
                row["notes"],
                "Delivered",
            ])
    # Auto width
    for col_idx, header in enumerate(headers, start=1):
        col_letter = ws.cell(row=2, column=col_idx).column_letter
        ws.column_dimensions[col_letter].width = max(12, len(header) + 4)

    # Sheet 2 — Area summary
    ws2 = wb.create_sheet("Area Summary")
    ws2.append([f"{biz_name} — Area Summary — {month_label}"])
    ws2.merge_cells(start_row=1, start_column=1, end_row=1, end_column=5)
    ws2.cell(row=1, column=1).font = Font(bold=True, size=14)
    ws2.cell(row=1, column=1).alignment = Alignment(horizontal="center")
    head2 = ["Area", "Customers", "Total Jars", "Amount (₹)", "Outstanding (₹)"]
    ws2.append(head2)
    for col in range(1, len(head2) + 1):
        c = ws2.cell(row=2, column=col)
        c.font = Font(bold=True, color="FFFFFF")
        c.fill = PatternFill("solid", fgColor="0284C7")
        c.alignment = Alignment(horizontal="center")
    for area, s in sorted(area_summary.items()):
        ws2.append([area, s["customers"], s["jars"], round(s["amount"], 2), round(s["due"], 2)])
    for col_idx, header in enumerate(head2, start=1):
        ws2.column_dimensions[ws2.cell(row=2, column=col_idx).column_letter].width = max(14, len(header) + 4)

    buf = io.BytesIO()
    wb.save(buf)
    buf.seek(0)
    filename = f"{biz_name.replace(' ', '_')}_{year}_{month:02d}.xlsx"
    return Response(
        content=buf.read(),
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.get("/pdf")
async def export_pdf(
    year: int = Query(...),
    month: int = Query(...),
    customer_id: str = Query(...),
    request: Request = None,
    _=Depends(require_business),
):
    db = db_of(request)
    customer = await db.customers.find_one({"id": customer_id, "business_id": _}, {"_id": 0})
    if not customer:
        raise HTTPException(404, "Customer not found")
    biz = await db.business_profile.find_one({"business_id": _}) or {}
    biz_name = biz.get("business_name", "AquaFlow")
    month_label = datetime(year, month, 1).strftime("%B %Y")

    data = await _gather_customer_month(db, customer, year, month, _)

    buf = io.BytesIO()
    doc = SimpleDocTemplate(
        buf, pagesize=A4,
        leftMargin=18 * mm, rightMargin=18 * mm,
        topMargin=15 * mm, bottomMargin=15 * mm,
    )
    styles = getSampleStyleSheet()
    h_style = ParagraphStyle("h", parent=styles["Heading1"], fontSize=20, textColor=colors.HexColor("#0F172A"), spaceAfter=2)
    sub_style = ParagraphStyle("sub", parent=styles["Normal"], fontSize=10, textColor=colors.HexColor("#64748B"))
    normal = styles["Normal"]

    story = []
    # Logo + header
    logo_flowable = None
    logo_url = biz.get("logo_data_url") or ""
    if logo_url.startswith("data:image"):
        try:
            b64 = logo_url.split(",", 1)[1]
            logo_bytes = base64.b64decode(b64)
            logo_flowable = Image(io.BytesIO(logo_bytes), width=18 * mm, height=18 * mm)
        except Exception:
            logo_flowable = None

    header_left = [
        Paragraph(biz_name, h_style),
        Paragraph(f"Water Delivery Bill — {month_label}", sub_style),
    ]
    header_right = [
        Paragraph(f"<b>{customer['name']}</b>", normal),
        Paragraph(customer.get("phone", ""), sub_style),
        Paragraph(customer.get("area", "") or "—", sub_style),
        Paragraph(customer.get("address", ""), sub_style),
    ]
    if logo_flowable is not None:
        head_tbl = Table([[logo_flowable, header_left, header_right]],
                        colWidths=[22 * mm, 90 * mm, None])
    else:
        head_tbl = Table([[header_left, header_right]], colWidths=[110 * mm, None])
    head_tbl.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LINEBELOW", (0, 0), (-1, 0), 0.75, colors.HexColor("#CBD5E1")),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
    ]))
    story.append(head_tbl)
    story.append(Spacer(1, 10))

    # Daily detail table
    detail_data = [["Date", "Jars", "Notes", "Amount (₹)"]]
    for r in data["rows"]:
        detail_data.append([
            f"{year}-{month:02d}-{r['day']:02d}",
            str(r["jars_delivered"]),
            r["notes"] or "—",
            f"{r['amount']:.2f}",
        ])
    if len(detail_data) == 1:
        detail_data.append(["—", "—", "No deliveries this month", "—"])

    t = Table(detail_data, colWidths=[30 * mm, 18 * mm, 80 * mm, 30 * mm], repeatRows=1)
    t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0284C7")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("ALIGN", (1, 1), (1, -1), "CENTER"),
        ("ALIGN", (3, 1), (3, -1), "RIGHT"),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F8FAFC")]),
        ("BOX", (0, 0), (-1, -1), 0.4, colors.HexColor("#CBD5E1")),
        ("INNERGRID", (0, 0), (-1, -1), 0.25, colors.HexColor("#E2E8F0")),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
    ]))
    story.append(t)
    story.append(Spacer(1, 12))

    # Summary table
    summary = [
        ["Total Jars Delivered", f"{data['total_jars']}"],
        ["Rate per Jar", f"₹{data['price']:.2f}"],
        ["This Month Amount", f"₹{data['month_amount']:.2f}"],
        ["Previous Due", f"₹{data['previous_due']:.2f}"],
        ["Paid This Month", f"₹{data['month_payments']:.2f}"],
        ["GRAND TOTAL DUE", f"₹{data['grand_total_due']:.2f}"],
    ]
    st = Table(summary, colWidths=[None, 40 * mm], hAlign="RIGHT")
    st.setStyle(TableStyle([
        ("ALIGN", (1, 0), (1, -1), "RIGHT"),
        ("FONTNAME", (0, -1), (-1, -1), "Helvetica-Bold"),
        ("BACKGROUND", (0, -1), (-1, -1), colors.HexColor("#0EA5E9")),
        ("TEXTCOLOR", (0, -1), (-1, -1), colors.white),
        ("BOX", (0, 0), (-1, -1), 0.4, colors.HexColor("#CBD5E1")),
        ("INNERGRID", (0, 0), (-1, -1), 0.25, colors.HexColor("#E2E8F0")),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
    ]))
    story.append(st)
    story.append(Spacer(1, 14))

    # Footer
    upi = biz.get("upi_id") or ""
    foot_lines = [
        Paragraph(f"Please pay by 5th of next month. UPI: <b>{upi or 'N/A'}</b>", sub_style),
        Paragraph(f"— {biz_name}", sub_style),
    ]
    story.extend(foot_lines)

    doc.build(story)
    buf.seek(0)
    safe_name = "".join(ch for ch in customer["name"] if ch.isalnum() or ch in (" ", "_")).strip().replace(" ", "_")
    filename = f"{safe_name}_{year}_{month:02d}.pdf"
    return Response(
        content=buf.read(),
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
