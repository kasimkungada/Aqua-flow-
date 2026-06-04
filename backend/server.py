from dotenv import load_dotenv
from pathlib import Path
load_dotenv(Path(__file__).parent / ".env")

import os
import logging
from fastapi import FastAPI
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient

from auth import auth_router, seed_admin
from routes import router as api_router
from reports import router as reports_router
from exports import router as exports_router
from whatsapp_routes import router as whatsapp_router
from super_admin import router as super_router

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(name)s - %(levelname)s - %(message)s")
logger = logging.getLogger("aquaflow")

app = FastAPI(title="AquaFlow API")

mongo_url = os.environ["MONGO_URL"]
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ["DB_NAME"]]
app.state.db = db

_raw_origins = os.environ.get("CORS_ORIGINS", "*").strip()
_origins = [o.strip() for o in _raw_origins.split(",") if o.strip()] or ["*"]
_use_wildcard = _origins == ["*"]

app.add_middleware(
    CORSMiddleware,
    # When wildcard, browsers reject credentialled responses, so we disable creds.
    # When specific origins are configured, we enable credentials so the
    # httpOnly auth cookie can be sent cross-origin (e.g. localhost dev).
    allow_origins=_origins,
    allow_credentials=not _use_wildcard,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(api_router)
app.include_router(reports_router)
app.include_router(exports_router)
app.include_router(whatsapp_router)
app.include_router(super_router)


@app.get("/api/")
async def root():
    return {"name": "AquaFlow API", "ok": True}


@app.on_event("startup")
async def on_startup():
    # Indexes
    await db.users.create_index("email", unique=True)
    await db.customers.create_index("phone")
    await db.orders.create_index("customer_id")
    await db.orders.create_index("status")
    await db.payments.create_index("customer_id")
    # Seed
    await seed_admin(db)
    logger.info("AquaFlow startup complete")


@app.on_event("shutdown")
async def on_shutdown():
    client.close()
