from datetime import datetime, timezone, timedelta
from motor.motor_asyncio import AsyncIOMotorDatabase
from models import Customer, DeliveryBoy, Order, Payment, Inventory, new_id, now_iso


DEMO_CUSTOMERS = [
    {"name": "Rahul Sharma", "phone": "9876543210", "address": "A-12, Lajpat Nagar, Delhi", "jar_quantity": 2, "price_per_jar": 40.0, "delivery_schedule": "daily"},
    {"name": "Priya Verma", "phone": "9823456710", "address": "B-45, Koramangala, Bengaluru", "jar_quantity": 1, "price_per_jar": 45.0, "delivery_schedule": "alternate"},
    {"name": "Amit Patel", "phone": "9812345678", "address": "C-301, Satellite, Ahmedabad", "jar_quantity": 3, "price_per_jar": 35.0, "delivery_schedule": "daily"},
    {"name": "Neha Singh", "phone": "9887654321", "address": "D-22, Andheri West, Mumbai", "jar_quantity": 2, "price_per_jar": 50.0, "delivery_schedule": "weekly"},
    {"name": "Suresh Kumar", "phone": "9765432189", "address": "E-7, Sector 15, Noida", "jar_quantity": 1, "price_per_jar": 40.0, "delivery_schedule": "daily"},
    {"name": "Kavita Iyer", "phone": "9898123456", "address": "F-102, Adyar, Chennai", "jar_quantity": 2, "price_per_jar": 45.0, "delivery_schedule": "alternate"},
    {"name": "Manish Gupta", "phone": "9900112233", "address": "G-88, Hazratganj, Lucknow", "jar_quantity": 4, "price_per_jar": 30.0, "delivery_schedule": "daily"},
    {"name": "Ritu Agarwal", "phone": "9811223344", "address": "H-56, Salt Lake, Kolkata", "jar_quantity": 1, "price_per_jar": 40.0, "delivery_schedule": "on_demand"},
]

DEMO_BOYS = [
    {"name": "Ramesh Yadav", "phone": "9998887771", "area": "South Delhi", "active": True},
    {"name": "Vijay Kumar", "phone": "9998887772", "area": "North Mumbai", "active": True},
    {"name": "Suresh Das", "phone": "9998887773", "area": "East Bengaluru", "active": True},
    {"name": "Mukesh Raj", "phone": "9998887774", "area": "West Chennai", "active": False},
]


async def seed_demo(db: AsyncIOMotorDatabase):
    """Seed demo data once (idempotent). Skips if customers already exist."""
    existing = await db.customers.count_documents({})
    if existing > 0:
        return

    # Customers
    cust_docs = []
    for c in DEMO_CUSTOMERS:
        cust = Customer(**c)
        cust_docs.append(cust.model_dump())
    await db.customers.insert_many(cust_docs)

    # Delivery boys
    boy_docs = []
    for b in DEMO_BOYS:
        boy = DeliveryBoy(**b)
        boy_docs.append(boy.model_dump())
    await db.delivery_boys.insert_many(boy_docs)

    # Orders — sample across statuses and past days
    statuses = ["delivered", "delivered", "delivered", "dispatched", "pending", "pending"]
    now = datetime.now(timezone.utc)
    order_docs = []
    payment_docs = []
    for i, c in enumerate(cust_docs):
        for j in range(3):
            status = statuses[(i + j) % len(statuses)]
            boy = boy_docs[(i + j) % len(boy_docs)]
            day_offset = j
            scheduled = (now - timedelta(days=day_offset)).isoformat()
            total = round(c["price_per_jar"] * c["jar_quantity"], 2)
            order = Order(
                customer_id=c["id"],
                customer_name=c["name"],
                customer_phone=c["phone"],
                customer_address=c["address"],
                jar_quantity=c["jar_quantity"],
                price_per_jar=c["price_per_jar"],
                total_amount=total,
                status=status,
                delivery_boy_id=boy["id"] if status != "pending" else None,
                delivery_boy_name=boy["name"] if status != "pending" else None,
                scheduled_date=scheduled,
                delivered_at=scheduled if status == "delivered" else None,
                payment_status="paid" if (status == "delivered" and j == 0) else "unpaid",
                created_at=scheduled,
            )
            order_docs.append(order.model_dump())
            if order.payment_status == "paid":
                pay = Payment(
                    customer_id=c["id"],
                    customer_name=c["name"],
                    order_id=order.id,
                    amount=total,
                    mode="cash" if i % 2 == 0 else "online",
                    note="Auto payment on delivery",
                    created_at=scheduled,
                )
                payment_docs.append(pay.model_dump())

    if order_docs:
        await db.orders.insert_many(order_docs)
    if payment_docs:
        await db.payments.insert_many(payment_docs)

    # Update customer balances based on unpaid orders
    for c in cust_docs:
        unpaid_total = sum(
            o["total_amount"] for o in order_docs
            if o["customer_id"] == c["id"] and o["payment_status"] != "paid"
        )
        if unpaid_total > 0:
            await db.customers.update_one(
                {"id": c["id"]}, {"$set": {"balance_due": round(unpaid_total, 2)}}
            )

    # Inventory
    inv = Inventory(full_jars=85, empty_jars=40, low_stock_threshold=20).model_dump()
    await db.inventory.update_one(
        {"_id": "singleton"}, {"$set": inv}, upsert=True
    )
