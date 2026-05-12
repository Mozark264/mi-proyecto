from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import math
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional, Literal
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
import jwt as pyjwt

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

JWT_SECRET = os.environ['JWT_SECRET']
JWT_ALG = "HS256"
PLATFORM_FEE_PCT = float(os.environ.get('PLATFORM_FEE_PCT', 0.20))
ENCOUNTER_BONUS_PCT = float(os.environ.get('ENCOUNTER_BONUS_PCT', 0.05))
EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY')

app = FastAPI()
api_router = APIRouter(prefix="/api")
security = HTTPBearer(auto_error=False)


# ============= Models =============
class UserPublic(BaseModel):
    id: str
    email: str
    display_name: str
    role: Literal["creator", "subscriber"]
    bio: str = ""
    avatar_b64: Optional[str] = None
    is_verified_18: bool = False
    is_creator: bool = False
    # Creator-only
    free_subscription: bool = True
    premium_price: float = 0.0
    encounter_min_price: float = 50.0
    encounter_max_price: float = 500.0
    rating: float = 0.0
    reviews_count: int = 0
    encounters_done: int = 0
    score_points: int = 0


class RegisterPayload(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)
    display_name: str = Field(min_length=2, max_length=40)
    role: Literal["creator", "subscriber"]
    age_confirmed_18: bool
    age: int = Field(ge=18, le=99)
    city: str = ""
    profession: str = ""
    education: str = ""
    language: str = ""
    hair_color: str = ""
    skin_tone: str = ""
    height_cm: Optional[int] = None
    body_type: str = ""
    has_place: bool = False
    place_types: List[str] = []
    available_now: bool = False
    photos_b64: List[str] = []
    avatar_b64: Optional[str] = None
    selfie_b64: Optional[str] = None
    dni_b64: Optional[str] = None


class LoginPayload(BaseModel):
    email: EmailStr
    password: str


class UpdateProfilePayload(BaseModel):
    display_name: Optional[str] = None
    bio: Optional[str] = None
    avatar_b64: Optional[str] = None
    premium_price: Optional[float] = None
    encounter_min_price: Optional[float] = None
    encounter_max_price: Optional[float] = None
    city: Optional[str] = None
    profession: Optional[str] = None
    education: Optional[str] = None
    language: Optional[str] = None
    hair_color: Optional[str] = None
    skin_tone: Optional[str] = None
    height_cm: Optional[int] = None
    body_type: Optional[str] = None
    has_place: Optional[bool] = None
    place_types: Optional[List[str]] = None
    available_now: Optional[bool] = None
    photos_b64: Optional[List[str]] = None


class PostCreate(BaseModel):
    caption: str = ""
    media_b64: str  # base64 image
    media_type: Literal["image", "video"] = "image"
    visibility: Literal["public", "premium"] = "public"


class PostPublic(BaseModel):
    id: str
    creator_id: str
    creator_name: str
    caption: str
    media_b64: Optional[str] = None
    media_type: str
    visibility: str
    is_locked: bool = False
    likes: int = 0
    created_at: datetime


class SubscribePayload(BaseModel):
    creator_id: str
    tier: Literal["free", "premium"]


class EncounterCreate(BaseModel):
    creator_id: str
    proposed_date: datetime
    location_label: str
    price: float
    notes: str = ""
    place_type: Literal["hotel", "motel", "casa", "coche", "lugar_libre"] = "hotel"
    place_provided_by: Literal["creator", "subscriber", "shared"] = "subscriber"


class CheckInPayload(BaseModel):
    lat: float
    lng: float


class ReviewPayload(BaseModel):
    rating: int = Field(ge=1, le=5)
    comment: str = ""


class MessageSend(BaseModel):
    to_user_id: str
    text: str


# ============= Helpers =============
def now_utc():
    return datetime.now(timezone.utc)


def hash_password(pw: str) -> str:
    return bcrypt.hashpw(pw.encode(), bcrypt.gensalt()).decode()


def verify_password(pw: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(pw.encode(), hashed.encode())
    except Exception:
        return False


def make_token(user_id: str) -> str:
    payload = {"sub": user_id, "exp": now_utc() + timedelta(days=30)}
    return pyjwt.encode(payload, JWT_SECRET, algorithm=JWT_ALG)


async def get_current_user(creds: Optional[HTTPAuthorizationCredentials] = Depends(security)):
    if not creds:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Falta token")
    try:
        decoded = pyjwt.decode(creds.credentials, JWT_SECRET, algorithms=[JWT_ALG])
        user_id = decoded["sub"]
    except Exception:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Token inválido")
    user = await db.users.find_one({"id": user_id}, {"_id": 0})
    if not user:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Usuario no existe")
    return user


def user_public(u: dict) -> dict:
    return {
        "id": u["id"],
        "email": u["email"],
        "display_name": u.get("display_name", ""),
        "role": u.get("role", "subscriber"),
        "bio": u.get("bio", ""),
        "avatar_b64": u.get("avatar_b64"),
        "is_verified_18": u.get("is_verified_18", False),
        "is_creator": u.get("role") == "creator",
        "free_subscription": u.get("free_subscription", True),
        "premium_price": u.get("premium_price", 0.0),
        "encounter_min_price": u.get("encounter_min_price", 50.0),
        "encounter_max_price": u.get("encounter_max_price", 500.0),
        "rating": u.get("rating", 0.0),
        "reviews_count": u.get("reviews_count", 0),
        "encounters_done": u.get("encounters_done", 0),
        "score_points": u.get("score_points", 0),
        "age": u.get("age"),
        "city": u.get("city", ""),
        "profession": u.get("profession", ""),
        "education": u.get("education", ""),
        "language": u.get("language", ""),
        "hair_color": u.get("hair_color", ""),
        "skin_tone": u.get("skin_tone", ""),
        "height_cm": u.get("height_cm"),
        "body_type": u.get("body_type", ""),
        "has_place": u.get("has_place", False),
        "place_types": u.get("place_types", []),
        "available_now": u.get("available_now", False),
        "photos_b64": u.get("photos_b64", []),
        "verification_status": u.get("verification_status", "pending"),
        "diversity_score": u.get("diversity_score", 0),
        "unique_partners": u.get("unique_partners", 0),
    }


async def moderate_text(text: str) -> dict:
    """Use Claude via emergentintegrations to flag illegal/minor/harmful content."""
    if not text or not text.strip() or not EMERGENT_LLM_KEY:
        return {"flagged": False, "reason": ""}
    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"mod-{uuid.uuid4()}",
            system_message=(
                "Eres un moderador de contenido para una plataforma adulta +18. "
                "Tu trabajo es detectar contenido ILEGAL: menores de edad, violencia no consensuada, "
                "tráfico humano, bestialidad, drogas, o cualquier actividad ilegal. "
                "Contenido adulto consensuado entre adultos NO es ilegal. "
                "Responde SOLO con JSON: {\"flagged\": true/false, \"reason\": \"motivo breve si flagged\"}"
            )
        ).with_model("anthropic", "claude-haiku-4-5-20251001")
        msg = UserMessage(text=f"Modera este texto:\n\n{text}")
        resp = await chat.send_message(msg)
        import json, re
        m = re.search(r'\{.*\}', resp, re.DOTALL)
        if m:
            return json.loads(m.group())
    except Exception as e:
        logging.warning(f"Moderation failed: {e}")
    return {"flagged": False, "reason": ""}


def haversine_m(lat1, lng1, lat2, lng2):
    R = 6371000
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lng2 - lng1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * R * math.asin(math.sqrt(a))


# ============= Auth =============
@api_router.post("/auth/register")
async def register(payload: RegisterPayload):
    if not payload.age_confirmed_18:
        raise HTTPException(400, "Debes confirmar que tienes 18+")
    existing = await db.users.find_one({"email": payload.email.lower()})
    if existing:
        raise HTTPException(400, "Email ya registrado")
    uid = str(uuid.uuid4())
    user = {
        "id": uid,
        "email": payload.email.lower(),
        "password_hash": hash_password(payload.password),
        "display_name": payload.display_name,
        "role": payload.role,
        "bio": "",
        "avatar_b64": payload.avatar_b64,
        "dni_b64": payload.dni_b64,
        "selfie_b64": payload.selfie_b64,
        "is_verified_18": True,
        "verification_status": "pending",
        "free_subscription": True,
        "premium_price": 9.99 if payload.role == "creator" else 0,
        "encounter_min_price": 50.0,
        "encounter_max_price": 500.0,
        "rating": 0.0,
        "reviews_count": 0,
        "encounters_done": 0,
        "score_points": 0,
        "wallet_balance": 0.0,
        "age": payload.age,
        "city": payload.city,
        "profession": payload.profession,
        "education": payload.education,
        "language": payload.language,
        "hair_color": payload.hair_color,
        "skin_tone": payload.skin_tone,
        "height_cm": payload.height_cm,
        "body_type": payload.body_type,
        "has_place": payload.has_place,
        "place_types": payload.place_types,
        "available_now": payload.available_now,
        "photos_b64": payload.photos_b64,
        "diversity_score": 0,
        "unique_partners": 0,
        "created_at": now_utc(),
    }
    await db.users.insert_one(user)
    user.pop("_id", None)
    return {"token": make_token(uid), "user": user_public(user)}


@api_router.post("/auth/login")
async def login(payload: LoginPayload):
    user = await db.users.find_one({"email": payload.email.lower()}, {"_id": 0})
    if not user or not verify_password(payload.password, user["password_hash"]):
        raise HTTPException(401, "Credenciales inválidas")
    return {"token": make_token(user["id"]), "user": user_public(user)}


@api_router.get("/auth/me")
async def me(user=Depends(get_current_user)):
    return user_public(user)


@api_router.put("/auth/me")
async def update_me(payload: UpdateProfilePayload, user=Depends(get_current_user)):
    update = {k: v for k, v in payload.model_dump().items() if v is not None}
    if "bio" in update:
        mod = await moderate_text(update["bio"])
        if mod.get("flagged"):
            raise HTTPException(400, f"Bio rechazada por moderación: {mod.get('reason','')}")
    if update:
        await db.users.update_one({"id": user["id"]}, {"$set": update})
    fresh = await db.users.find_one({"id": user["id"]}, {"_id": 0})
    return user_public(fresh)


# ============= Creators / Discovery =============
@api_router.get("/creators")
async def list_creators(
    city: Optional[str] = None,
    min_age: Optional[int] = None,
    max_age: Optional[int] = None,
    hair_color: Optional[str] = None,
    skin_tone: Optional[str] = None,
    body_type: Optional[str] = None,
    has_place: Optional[bool] = None,
    available_now: Optional[bool] = None,
    verified_only: Optional[bool] = None,
    sort_by: Optional[str] = None,  # rating | encounters | unique | subscribers
    user=Depends(get_current_user),
):
    q: dict = {"role": "creator"}
    if city:
        q["city"] = {"$regex": f"^{city}", "$options": "i"}
    if min_age is not None:
        q.setdefault("age", {})["$gte"] = min_age
    if max_age is not None:
        q.setdefault("age", {})["$lte"] = max_age
    if hair_color:
        q["hair_color"] = hair_color
    if skin_tone:
        q["skin_tone"] = skin_tone
    if body_type:
        q["body_type"] = body_type
    if has_place is not None:
        q["has_place"] = has_place
    if available_now is not None:
        q["available_now"] = available_now
    if verified_only:
        q["verification_status"] = "verified"
    sort_field = {
        "rating": ("rating", -1),
        "encounters": ("encounters_done", -1),
        "unique": ("unique_partners", -1),
    }.get(sort_by or "", ("score_points", -1))
    cursor = db.users.find(q, {"_id": 0, "password_hash": 0, "dni_b64": 0, "selfie_b64": 0}).sort(sort_field[0], sort_field[1])
    items = await cursor.to_list(200)
    # enrich with subscribers_count for each
    out = []
    for c in items:
        pub = user_public(c)
        pub["subscribers_count"] = await db.subscriptions.count_documents({"creator_id": c["id"], "active": True})
        # encounters this month
        from datetime import datetime as _dt
        first_of_month = _dt.now(timezone.utc).replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        pub["encounters_this_month"] = await db.encounters.count_documents({
            "creator_id": c["id"],
            "status": {"$in": ["verified", "reviewed"]},
            "verified_at": {"$gte": first_of_month}
        })
        out.append(pub)
    return out


@api_router.get("/creators/{creator_id}")
async def get_creator(creator_id: str, user=Depends(get_current_user)):
    c = await db.users.find_one({"id": creator_id, "role": "creator"}, {"_id": 0, "dni_b64": 0, "selfie_b64": 0})
    if not c:
        raise HTTPException(404, "Creador no encontrado")
    pub = user_public(c)
    pub["subscribers_count"] = await db.subscriptions.count_documents({"creator_id": creator_id, "active": True})
    return pub


@api_router.get("/creators/{creator_id}/reviews")
async def creator_reviews(creator_id: str, user=Depends(get_current_user)):
    """Public reviews from verified encounters with profanity censored via Claude."""
    encs = await db.encounters.find(
        {"creator_id": creator_id, "review_by_subscriber": {"$ne": None}},
        {"_id": 0, "id": 1, "subscriber_name": 1, "review_by_subscriber": 1, "verified_at": 1, "created_at": 1}
    ).sort("created_at", -1).to_list(50)
    out = []
    for e in encs:
        r = e.get("review_by_subscriber") or {}
        clean = await _censor_text(r.get("comment", ""))
        out.append({
            "encounter_id": e["id"],
            "subscriber_name": e.get("subscriber_name", "Anónimo"),
            "rating": r.get("rating", 0),
            "comment": clean,
            "at": r.get("at") or e.get("created_at"),
        })
    return out


async def _censor_text(text: str) -> str:
    if not text or not text.strip():
        return text
    # Local fallback: simple regex blocklist
    import re
    blocklist = [
        r'\b(puta|puto|cabron|cabrón|coño|cojones|joder|mierda|gilipollas|polla|pollas|chocho|capullo|hostia|hostias|hijo de puta|hdp)\b',
        r'\b(fuck|fucking|shit|bitch|bitches|cunt|asshole|whore|slut|bastard|dick|pussy)\b',
        r'\b(merde|putain|connard|salope|salaud)\b',
        r'\b(scheiße|fotze|hure|wichser|arschloch)\b',
    ]
    censored = text
    for pat in blocklist:
        censored = re.sub(pat, lambda m: '*' * len(m.group()), censored, flags=re.IGNORECASE)
    if not EMERGENT_LLM_KEY:
        return censored
    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"censor-{uuid.uuid4()}",
            system_message=(
                "Eres un censor de reseñas. Reemplaza palabras vulgares, ofensivas, abusivas, "
                "fuera de lugar o sexualmente explícitas con asteriscos del mismo número de letras. "
                "Mantén el resto del texto intacto. Devuelve SOLO el texto censurado, sin comillas ni explicación."
            )
        ).with_model("anthropic", "claude-haiku-4-5-20251001")
        resp = await chat.send_message(UserMessage(text=censored))
        return resp.strip()
    except Exception:
        return censored


@api_router.get("/users/{user_id}")
async def get_user(user_id: str, user=Depends(get_current_user)):
    u = await db.users.find_one({"id": user_id}, {"_id": 0, "dni_b64": 0, "selfie_b64": 0})
    if not u:
        raise HTTPException(404, "Usuario no encontrado")
    return user_public(u)


# ============= Posts =============
@api_router.post("/posts")
async def create_post(payload: PostCreate, user=Depends(get_current_user)):
    if user["role"] != "creator":
        raise HTTPException(403, "Solo creadores pueden publicar")
    mod = await moderate_text(payload.caption)
    if mod.get("flagged"):
        raise HTTPException(400, f"Publicación rechazada: {mod.get('reason','')}")
    pid = str(uuid.uuid4())
    post = {
        "id": pid,
        "creator_id": user["id"],
        "creator_name": user["display_name"],
        "caption": payload.caption,
        "media_b64": payload.media_b64,
        "media_type": payload.media_type,
        "visibility": payload.visibility,
        "likes": 0,
        "created_at": now_utc(),
    }
    await db.posts.insert_one(post.copy())
    post.pop("_id", None)
    post["is_locked"] = False
    return post


async def _is_premium_subscriber(viewer_id: str, creator_id: str) -> bool:
    s = await db.subscriptions.find_one({"subscriber_id": viewer_id, "creator_id": creator_id, "tier": "premium", "active": True})
    return bool(s)


@api_router.get("/posts/feed")
async def feed(user=Depends(get_current_user)):
    posts = await db.posts.find({}, {"_id": 0}).sort("created_at", -1).to_list(100)
    out = []
    for p in posts:
        is_own = p["creator_id"] == user["id"]
        if p["visibility"] == "premium" and not is_own:
            unlocked = await _is_premium_subscriber(user["id"], p["creator_id"])
            if not unlocked:
                p["media_b64"] = None
                p["is_locked"] = True
            else:
                p["is_locked"] = False
        else:
            p["is_locked"] = False
        out.append(p)
    return out


@api_router.get("/creators/{creator_id}/posts")
async def creator_posts(creator_id: str, user=Depends(get_current_user)):
    posts = await db.posts.find({"creator_id": creator_id}, {"_id": 0}).sort("created_at", -1).to_list(200)
    is_own = creator_id == user["id"]
    unlocked = is_own or await _is_premium_subscriber(user["id"], creator_id)
    for p in posts:
        if p["visibility"] == "premium" and not unlocked:
            p["media_b64"] = None
            p["is_locked"] = True
        else:
            p["is_locked"] = False
    return posts


# ============= Subscriptions =============
@api_router.post("/subscriptions")
async def subscribe(payload: SubscribePayload, user=Depends(get_current_user)):
    if user["role"] != "subscriber":
        raise HTTPException(403, "Solo suscriptores pueden suscribirse")
    creator = await db.users.find_one({"id": payload.creator_id, "role": "creator"})
    if not creator:
        raise HTTPException(404, "Creador no existe")
    existing = await db.subscriptions.find_one({"subscriber_id": user["id"], "creator_id": payload.creator_id})
    if existing:
        await db.subscriptions.update_one(
            {"id": existing["id"]},
            {"$set": {"tier": payload.tier, "active": True, "updated_at": now_utc()}}
        )
        sid = existing["id"]
    else:
        sid = str(uuid.uuid4())
        await db.subscriptions.insert_one({
            "id": sid,
            "subscriber_id": user["id"],
            "creator_id": payload.creator_id,
            "tier": payload.tier,
            "active": True,
            "created_at": now_utc(),
            "updated_at": now_utc(),
        })
    # MOCKED PAYMENT: if premium, simulate charge & split
    if payload.tier == "premium":
        amount = creator.get("premium_price", 9.99)
        platform_fee = amount * PLATFORM_FEE_PCT
        creator_earn = amount - platform_fee
        await db.users.update_one({"id": payload.creator_id}, {"$inc": {"wallet_balance": creator_earn}})
        await db.transactions.insert_one({
            "id": str(uuid.uuid4()),
            "type": "subscription",
            "amount": amount,
            "platform_fee": platform_fee,
            "creator_earn": creator_earn,
            "subscriber_id": user["id"],
            "creator_id": payload.creator_id,
            "created_at": now_utc(),
        })
    return {"subscription_id": sid, "tier": payload.tier, "active": True}


@api_router.get("/subscriptions/me")
async def my_subscriptions(user=Depends(get_current_user)):
    items = await db.subscriptions.find({"subscriber_id": user["id"], "active": True}, {"_id": 0}).to_list(200)
    return items


# ============= Encounters =============
@api_router.post("/encounters")
async def create_encounter(payload: EncounterCreate, user=Depends(get_current_user)):
    if user["role"] != "subscriber":
        raise HTTPException(403, "Solo suscriptores pueden reservar encuentros")
    creator = await db.users.find_one({"id": payload.creator_id, "role": "creator"})
    if not creator:
        raise HTTPException(404, "Creador no existe")
    pmin = creator.get("encounter_min_price", 50.0)
    pmax = creator.get("encounter_max_price", 500.0)
    if payload.price < pmin or payload.price > pmax:
        raise HTTPException(400, f"Precio fuera de rango ({pmin}€ - {pmax}€)")

    # Diversity vs Repeat surcharge (goes 100% to creator)
    prev_verified = await db.encounters.count_documents({
        "subscriber_id": user["id"],
        "creator_id": payload.creator_id,
        "status": {"$in": ["verified", "reviewed"]}
    })
    is_new_partner = prev_verified == 0
    diversity_pct = 0.20 if is_new_partner else 0.10  # 100% to creator
    # Site surcharge: creator provides site
    site_pct = 0.15 if payload.place_provided_by == "creator" else 0.0
    # Loyalty discount only on repeat
    loyalty_pct = 0.0 if is_new_partner else min(0.05 * prev_verified, 0.25)

    base = payload.price
    gross = base * (1 + diversity_pct + site_pct)
    discount = base * loyalty_pct
    final_price = round(gross - discount, 2)

    eid = str(uuid.uuid4())
    enc = {
        "id": eid,
        "subscriber_id": user["id"],
        "subscriber_name": user["display_name"],
        "creator_id": payload.creator_id,
        "creator_name": creator["display_name"],
        "proposed_date": payload.proposed_date,
        "location_label": payload.location_label,
        "place_type": payload.place_type,
        "place_provided_by": payload.place_provided_by,
        "base_price": base,
        "diversity_pct": diversity_pct,
        "site_pct": site_pct,
        "discount_pct": loyalty_pct,
        "is_new_partner": is_new_partner,
        "final_price": final_price,
        "notes": payload.notes,
        "status": "booked",
        "checkin_subscriber": None,
        "checkin_creator": None,
        "review_by_subscriber": None,
        "review_by_creator": None,
        "created_at": now_utc(),
    }
    await db.encounters.insert_one(enc.copy())
    enc.pop("_id", None)
    return enc


@api_router.get("/encounters/me")
async def my_encounters(user=Depends(get_current_user)):
    q = {"$or": [{"subscriber_id": user["id"]}, {"creator_id": user["id"]}]}
    items = await db.encounters.find(q, {"_id": 0}).sort("created_at", -1).to_list(200)
    return items


@api_router.get("/encounters/{eid}")
async def get_encounter(eid: str, user=Depends(get_current_user)):
    e = await db.encounters.find_one({"id": eid}, {"_id": 0})
    if not e:
        raise HTTPException(404, "No encontrado")
    if user["id"] not in (e["subscriber_id"], e["creator_id"]):
        raise HTTPException(403, "No autorizado")
    return e


@api_router.post("/encounters/{eid}/checkin")
async def checkin(eid: str, payload: CheckInPayload, user=Depends(get_current_user)):
    e = await db.encounters.find_one({"id": eid})
    if not e:
        raise HTTPException(404, "No existe")
    if user["id"] not in (e["subscriber_id"], e["creator_id"]):
        raise HTTPException(403, "No autorizado")
    role_field = "checkin_subscriber" if user["id"] == e["subscriber_id"] else "checkin_creator"
    update = {role_field: {"lat": payload.lat, "lng": payload.lng, "at": now_utc()}}
    await db.encounters.update_one({"id": eid}, {"$set": update})
    e.update(update)

    # If both checked in, verify proximity
    if e.get("checkin_subscriber") and e.get("checkin_creator") and e.get("status") != "verified":
        cs = e["checkin_subscriber"]
        cc = e["checkin_creator"]
        dist = haversine_m(cs["lat"], cs["lng"], cc["lat"], cc["lng"])
        if dist <= 100:  # within 100m
            await _verify_encounter(e)
            e["status"] = "verified"
            e["distance_m"] = dist
        else:
            e["distance_m"] = dist
    return {k: v for k, v in e.items() if k != "_id"}


async def _verify_encounter(e: dict):
    """Mark encounter verified, charge subscriber, pay creator (with bonus), bump score."""
    base = e.get("base_price", e.get("final_price", 0))
    final_price = e["final_price"]
    platform_fee = base * PLATFORM_FEE_PCT  # 20% of base
    creator_earn = final_price - platform_fee  # creator keeps everything else (incl. bonuses)

    update_set = {"status": "verified", "verified_at": now_utc()}
    await db.encounters.update_one({"id": e["id"]}, {"$set": update_set})

    # Track unique partners for diversity scoring
    inc = {"wallet_balance": creator_earn, "encounters_done": 1, "score_points": 10}
    if e.get("is_new_partner"):
        inc["unique_partners"] = 1
        inc["diversity_score"] = 20
        inc["score_points"] = 25  # extra points for diversity
    await db.users.update_one({"id": e["creator_id"]}, {"$inc": inc})

    await db.transactions.insert_one({
        "id": str(uuid.uuid4()),
        "type": "encounter",
        "encounter_id": e["id"],
        "amount": final_price,
        "base_price": base,
        "platform_fee": platform_fee,
        "creator_earn": creator_earn,
        "diversity_pct": e.get("diversity_pct", 0),
        "site_pct": e.get("site_pct", 0),
        "is_new_partner": e.get("is_new_partner", False),
        "subscriber_id": e["subscriber_id"],
        "creator_id": e["creator_id"],
        "created_at": now_utc(),
    })


@api_router.post("/encounters/{eid}/review")
async def review_encounter(eid: str, payload: ReviewPayload, user=Depends(get_current_user)):
    e = await db.encounters.find_one({"id": eid})
    if not e:
        raise HTTPException(404, "No existe")
    if user["id"] not in (e["subscriber_id"], e["creator_id"]):
        raise HTTPException(403, "No autorizado")
    if e.get("status") not in ("verified", "reviewed"):
        # Allow review if both reported encounter happened (fallback path: mutual reviews verify)
        pass
    is_sub = user["id"] == e["subscriber_id"]
    field = "review_by_subscriber" if is_sub else "review_by_creator"
    if e.get(field):
        raise HTTPException(400, "Ya has dejado tu reseña")

    if payload.comment:
        mod = await moderate_text(payload.comment)
        if mod.get("flagged"):
            raise HTTPException(400, f"Reseña rechazada: {mod.get('reason','')}")

    review = {"rating": payload.rating, "comment": payload.comment, "by": user["id"], "at": now_utc()}
    await db.encounters.update_one({"id": eid}, {"$set": {field: review}})
    e[field] = review

    # Update creator rating
    target_id = e["creator_id"] if is_sub else e["subscriber_id"]
    target = await db.users.find_one({"id": target_id})
    if target:
        n = target.get("reviews_count", 0)
        avg = target.get("rating", 0.0)
        new_avg = (avg * n + payload.rating) / (n + 1)
        await db.users.update_one({"id": target_id}, {
            "$set": {"rating": round(new_avg, 2)},
            "$inc": {"reviews_count": 1}
        })

    # Mutual reviews fallback verify (if not GPS-verified)
    fresh = await db.encounters.find_one({"id": eid})
    if fresh.get("review_by_subscriber") and fresh.get("review_by_creator") and fresh.get("status") != "verified":
        await _verify_encounter(fresh)
    if fresh.get("review_by_subscriber") and fresh.get("review_by_creator"):
        await db.encounters.update_one({"id": eid}, {"$set": {"status": "reviewed"}})

    return {"ok": True}


# ============= Wallet =============
@api_router.get("/wallet/me")
async def wallet(user=Depends(get_current_user)):
    u = await db.users.find_one({"id": user["id"]}, {"_id": 0})
    txs = await db.transactions.find(
        {"$or": [{"creator_id": user["id"]}, {"subscriber_id": user["id"]}]},
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    return {
        "balance": u.get("wallet_balance", 0.0),
        "encounters_done": u.get("encounters_done", 0),
        "score_points": u.get("score_points", 0),
        "rating": u.get("rating", 0.0),
        "transactions": txs,
    }


# ============= Chat =============
@api_router.post("/chat/send")
async def send_message(payload: MessageSend, user=Depends(get_current_user)):
    if not payload.text.strip():
        raise HTTPException(400, "Mensaje vacío")
    target = await db.users.find_one({"id": payload.to_user_id})
    if not target:
        raise HTTPException(404, "Usuario destino no existe")
    mod = await moderate_text(payload.text)
    if mod.get("flagged"):
        raise HTTPException(400, f"Mensaje rechazado: {mod.get('reason','')}")
    # If sender is subscriber and target is creator, require at least free subscription
    if user["role"] == "subscriber" and target.get("role") == "creator":
        sub = await db.subscriptions.find_one({"subscriber_id": user["id"], "creator_id": target["id"], "active": True})
        if not sub:
            raise HTTPException(403, "Debes suscribirte (al menos gratis) para chatear")
    msg = {
        "id": str(uuid.uuid4()),
        "from_id": user["id"],
        "from_name": user["display_name"],
        "to_id": payload.to_user_id,
        "text": payload.text,
        "created_at": now_utc(),
    }
    await db.messages.insert_one(msg.copy())
    msg.pop("_id", None)
    return msg


@api_router.get("/chat/threads")
async def list_threads(user=Depends(get_current_user)):
    msgs = await db.messages.find(
        {"$or": [{"from_id": user["id"]}, {"to_id": user["id"]}]},
        {"_id": 0}
    ).sort("created_at", -1).to_list(500)
    threads = {}
    for m in msgs:
        other = m["to_id"] if m["from_id"] == user["id"] else m["from_id"]
        if other not in threads:
            threads[other] = {"other_id": other, "last_message": m["text"], "last_at": m["created_at"]}
    out = []
    for tid, t in threads.items():
        u = await db.users.find_one({"id": tid}, {"_id": 0, "display_name": 1, "avatar_b64": 1, "id": 1})
        if u:
            t["other_name"] = u.get("display_name", "")
            t["other_avatar"] = u.get("avatar_b64")
            out.append(t)
    out.sort(key=lambda x: x["last_at"], reverse=True)
    return out


@api_router.get("/chat/with/{other_id}")
async def chat_with(other_id: str, user=Depends(get_current_user)):
    msgs = await db.messages.find(
        {"$or": [
            {"from_id": user["id"], "to_id": other_id},
            {"from_id": other_id, "to_id": user["id"]},
        ]},
        {"_id": 0}
    ).sort("created_at", 1).to_list(500)
    return msgs


# ============= Admin =============
@api_router.get("/admin/pending")
async def admin_pending(user=Depends(get_current_user)):
    items = await db.users.find(
        {"verification_status": "pending"},
        {"_id": 0, "password_hash": 0}
    ).to_list(200)
    return [{
        "id": u["id"], "email": u["email"], "display_name": u.get("display_name"),
        "role": u.get("role"), "age": u.get("age"), "city": u.get("city"),
        "selfie_b64": u.get("selfie_b64"), "dni_b64": u.get("dni_b64"),
        "created_at": u.get("created_at"),
    } for u in items]


@api_router.post("/admin/users/{uid}/approve")
async def admin_approve(uid: str, user=Depends(get_current_user)):
    r = await db.users.update_one({"id": uid}, {"$set": {"verification_status": "verified"}})
    if r.matched_count == 0:
        raise HTTPException(404, "Usuario no existe")
    return {"ok": True}


@api_router.post("/admin/users/{uid}/reject")
async def admin_reject(uid: str, user=Depends(get_current_user)):
    r = await db.users.update_one({"id": uid}, {"$set": {"verification_status": "rejected"}})
    if r.matched_count == 0:
        raise HTTPException(404, "Usuario no existe")
    return {"ok": True}


# ============= Health =============
@api_router.get("/")
async def root():
    return {"message": "Encuentros API", "ok": True}


# Include router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)


# ============= Seed Data =============
@app.on_event("startup")
async def seed():
    await db.users.create_index("email", unique=True)
    await db.users.create_index("id", unique=True)
    count = await db.users.count_documents({})
    if count > 0:
        # ensure existing users have new fields set
        await db.users.update_many(
            {"verification_status": {"$exists": False}},
            {"$set": {"verification_status": "verified", "diversity_score": 0, "unique_partners": 0,
                      "city": "Madrid", "available_now": True, "has_place": False, "place_types": [],
                      "photos_b64": [], "hair_color": "", "skin_tone": "", "body_type": "", "height_cm": None,
                      "age": 28, "profession": "", "education": "", "language": "Español"}}
        )
        return
    sample_creators = [
        {"email": "luna@demo.com", "name": "Luna Stellar", "bio": "Modelo y artista. Encuentros en Madrid.",
         "premium": 14.99, "min": 80, "max": 600, "city": "Madrid", "age": 26,
         "hair": "moreno", "skin": "mediterránea", "body": "atlética", "height": 170,
         "has_place": True, "places": ["casa", "hotel"], "available": True,
         "profession": "Modelo", "education": "Universitaria", "language": "Español, Inglés"},
        {"email": "aria@demo.com", "name": "Aria Velvet", "bio": "Aventuras sensuales para almas curiosas.",
         "premium": 9.99, "min": 60, "max": 400, "city": "Barcelona", "age": 29,
         "hair": "rubio", "skin": "clara", "body": "curvilínea", "height": 168,
         "has_place": False, "places": [], "available": False,
         "profession": "Artista", "education": "Bachillerato", "language": "Español, Catalán"},
        {"email": "marco@demo.com", "name": "Marco Onyx", "bio": "Acompañante exclusivo. Discreción total.",
         "premium": 19.99, "min": 100, "max": 800, "city": "Madrid", "age": 32,
         "hair": "moreno", "skin": "morena", "body": "atlética", "height": 184,
         "has_place": True, "places": ["hotel", "motel"], "available": True,
         "profession": "Personal trainer", "education": "Universitaria", "language": "Español, Inglés, Francés"},
    ]
    for s in sample_creators:
        await db.users.insert_one({
            "id": str(uuid.uuid4()),
            "email": s["email"],
            "password_hash": hash_password("demo1234"),
            "display_name": s["name"],
            "role": "creator",
            "bio": s["bio"],
            "avatar_b64": None,
            "is_verified_18": True,
            "verification_status": "verified",
            "free_subscription": True,
            "premium_price": s["premium"],
            "encounter_min_price": s["min"],
            "encounter_max_price": s["max"],
            "rating": 4.7,
            "reviews_count": 12,
            "encounters_done": 8,
            "score_points": 80,
            "wallet_balance": 0.0,
            "age": s["age"],
            "city": s["city"],
            "profession": s["profession"],
            "education": s["education"],
            "language": s["language"],
            "hair_color": s["hair"],
            "skin_tone": s["skin"],
            "height_cm": s["height"],
            "body_type": s["body"],
            "has_place": s["has_place"],
            "place_types": s["places"],
            "available_now": s["available"],
            "photos_b64": [],
            "diversity_score": 30,
            "unique_partners": 4,
            "created_at": now_utc(),
        })
    await db.users.insert_one({
        "id": str(uuid.uuid4()),
        "email": "user@demo.com",
        "password_hash": hash_password("demo1234"),
        "display_name": "Carlos Demo",
        "role": "subscriber",
        "bio": "Profesional buscando conexiones genuinas",
        "avatar_b64": None,
        "is_verified_18": True,
        "verification_status": "verified",
        "free_subscription": True,
        "premium_price": 0,
        "encounter_min_price": 0,
        "encounter_max_price": 0,
        "rating": 0,
        "reviews_count": 0,
        "encounters_done": 0,
        "score_points": 0,
        "wallet_balance": 0.0,
        "age": 34,
        "city": "Madrid",
        "profession": "Ingeniero",
        "education": "Universitaria",
        "language": "Español, Inglés",
        "hair_color": "",
        "skin_tone": "",
        "body_type": "",
        "height_cm": 178,
        "has_place": True,
        "place_types": ["casa"],
        "available_now": True,
        "photos_b64": [],
        "diversity_score": 0,
        "unique_partners": 0,
        "created_at": now_utc(),
    })
    logger.info("Seeded demo users")


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
