from pydantic import BaseModel, Field, EmailStr, ConfigDict
from typing import Optional, Literal
from datetime import datetime, timezone
import uuid


def new_id() -> str:
    return str(uuid.uuid4())


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


# ---------- Auth ----------
class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class SignupRequest(BaseModel):
    email: EmailStr
    password: str
    business_name: str
    owner_name: str
    phone: str
    city: str
    default_price_per_jar: float = 40.0
    upi_id: Optional[str] = None


class UserPublic(BaseModel):
    id: str
    email: str
    name: str
    role: str
    business_id: Optional[str] = None


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserPublic


# ---------- Business Account (tenant) ----------
PlanType = Literal["free", "basic", "pro"]

PLAN_LIMITS = {
    "free": {"customers": 50, "label": "Free"},
    "basic": {"customers": 200, "label": "Basic"},
    "pro": {"customers": 10**9, "label": "Pro"},
}


class BusinessAccount(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=new_id)
    name: str
    owner_user_id: str
    plan: PlanType = "free"
    active: bool = True
    created_at: str = Field(default_factory=now_iso)


# ---------- Customer ----------
class CustomerBase(BaseModel):
    name: str
    phone: str
    address: str
    area: str
    jar_quantity: int = 1
    price_per_jar: float = 40.0
    delivery_schedule: Literal["daily", "alternate", "weekly", "on_demand"] = "daily"


class CustomerCreate(CustomerBase):
    pass


class CustomerUpdate(BaseModel):
    name: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    area: Optional[str] = None
    jar_quantity: Optional[int] = None
    price_per_jar: Optional[float] = None
    delivery_schedule: Optional[Literal["daily", "alternate", "weekly", "on_demand"]] = None


class Customer(CustomerBase):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=new_id)
    balance_due: float = 0.0
    created_at: str = Field(default_factory=now_iso)


# ---------- Delivery Boy ----------
class DeliveryBoyBase(BaseModel):
    name: str
    phone: str
    area: str
    active: bool = True


class DeliveryBoyCreate(DeliveryBoyBase):
    pass


class DeliveryBoyUpdate(BaseModel):
    name: Optional[str] = None
    phone: Optional[str] = None
    area: Optional[str] = None
    active: Optional[bool] = None


class DeliveryBoy(DeliveryBoyBase):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=new_id)
    created_at: str = Field(default_factory=now_iso)


# ---------- Order ----------
OrderStatus = Literal["pending", "dispatched", "delivered", "cancelled"]
PaymentStatus = Literal["paid", "unpaid", "partial"]


class OrderCreate(BaseModel):
    customer_id: str
    jar_quantity: int = 1
    price_per_jar: Optional[float] = None
    scheduled_date: Optional[str] = None
    delivery_boy_id: Optional[str] = None
    notes: Optional[str] = ""


class OrderUpdate(BaseModel):
    status: Optional[OrderStatus] = None
    delivery_boy_id: Optional[str] = None
    jar_quantity: Optional[int] = None
    notes: Optional[str] = None


class Order(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=new_id)
    customer_id: str
    customer_name: str
    customer_phone: str
    customer_address: str
    customer_area: str = ""
    jar_quantity: int
    price_per_jar: float
    total_amount: float
    status: OrderStatus = "pending"
    payment_status: PaymentStatus = "unpaid"
    delivery_boy_id: Optional[str] = None
    delivery_boy_name: Optional[str] = None
    scheduled_date: Optional[str] = None
    delivered_at: Optional[str] = None
    notes: str = ""
    created_at: str = Field(default_factory=now_iso)


# ---------- Payment ----------
class PaymentCreate(BaseModel):
    customer_id: str
    amount: float
    mode: Literal["cash", "online"] = "cash"
    note: Optional[str] = ""
    order_id: Optional[str] = None


class Payment(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=new_id)
    customer_id: str
    customer_name: str
    order_id: Optional[str] = None
    amount: float
    mode: str
    note: str = ""
    created_at: str = Field(default_factory=now_iso)


# ---------- Inventory ----------
class InventoryUpdate(BaseModel):
    full_jars: Optional[int] = None
    empty_jars: Optional[int] = None
    low_stock_threshold: Optional[int] = None


class Inventory(BaseModel):
    model_config = ConfigDict(extra="ignore")
    full_jars: int = 0
    empty_jars: int = 0
    low_stock_threshold: int = 20
    updated_at: str = Field(default_factory=now_iso)



# ---------- Khata ----------
class KhataEntryUpsert(BaseModel):
    year: int
    month: int
    day: int
    jars_delivered: int = 0
    jars_returned: int = 0
    notes: str = ""


class KhataEntry(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=new_id)
    customer_id: str
    year: int
    month: int
    day: int
    jars_delivered: int = 0
    jars_returned: int = 0
    notes: str = ""
    updated_at: str = Field(default_factory=now_iso)



# ---------- Business Profile ----------
class BusinessProfileUpsert(BaseModel):
    business_name: str
    owner_name: str
    phone: str
    city: str
    default_price_per_jar: float = 40.0
    logo_data_url: Optional[str] = None  # data:image/...;base64,...
    upi_id: Optional[str] = None
    language: Optional[str] = None  # ISO-ish code: en, hi, gu, bn, ur, ar, es, fr


class BusinessProfile(BaseModel):
    model_config = ConfigDict(extra="ignore")
    business_name: str
    owner_name: str
    phone: str
    city: str
    default_price_per_jar: float = 40.0
    logo_data_url: Optional[str] = None
    upi_id: Optional[str] = None
    language: str = "en"
    updated_at: str = Field(default_factory=now_iso)
