import hashlib
import json
import os
import secrets
import time
from datetime import datetime, timedelta, timezone
from typing import Optional
import httpx
from fastapi.responses import JSONResponse, RedirectResponse
import urllib.parse
from fastapi import Depends, FastAPI, HTTPException, Request, status
from fastapi.middleware.cors import CORSMiddleware
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token as google_id_token
from jose import JWTError, jwt
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.database import Base, engine, get_db
from app.models import ApiToken, CourierKey, User

GOOGLE_CLIENT_ID = os.getenv(
    "GOOGLE_CLIENT_ID",
    "127665582751-lk7j77n99f704er02shtisvfr5viv76q.apps.googleusercontent.com",
)
JWT_SECRET = os.getenv("JWT_SECRET_KEY", "shipflow-dev-secret-change-in-prod")
JWT_ALGO = "HS256"


def create_jwt(user_id: int, minutes: int = 15) -> str:
    exp = datetime.now(timezone.utc) + timedelta(minutes=minutes)
    return jwt.encode({"sub": str(user_id), "exp": exp}, JWT_SECRET, algorithm=JWT_ALGO)


def create_refresh_jwt(user_id: int, days: int = 7) -> str:
    exp = datetime.now(timezone.utc) + timedelta(days=days)
    return jwt.encode({"sub": str(user_id), "type": "refresh", "exp": exp}, JWT_SECRET, algorithm=JWT_ALGO)

Base.metadata.create_all(bind=engine)

app = FastAPI(title="ShipFlow MCP API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000", "https://shipflow-mcp.vercel.app"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class AuthRequest(BaseModel):
    email: str
    password: Optional[str] = None
    name: Optional[str] = None
    shop_name: Optional[str] = None


class GoogleAuthRequest(BaseModel):
    id_token: str


class RefreshRequest(BaseModel):
    refresh_token: str


class ProfileUpdateRequest(BaseModel):
    user_id: int
    name: str
    shop_name: str


class CourierKeyRequest(BaseModel):
    user_id: int
    courier: str
    label: str
    api_key: str
    secret_key: str


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/auth/register", status_code=status.HTTP_201_CREATED)
def register(body: AuthRequest, db: Session = Depends(get_db)):
    existing = db.query(User).filter(User.email == body.email.strip().lower()).first()
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="An account with this email already exists.")
    if not body.password or len(body.password) < 6:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Password must be at least 6 characters.")
    pw_hash = hashlib.sha256(body.password.encode("utf-8")).hexdigest()
    user = User(
        email=body.email.strip().lower(),
        name=(body.name or body.email.split("@")[0]).strip(),
        shop_name=(body.shop_name or "My E-Commerce Shop").strip(),
        hashed_password=pw_hash,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return {
        "id": user.id,
        "email": user.email,
        "name": user.name,
        "shop_name": user.shop_name,
        "access_token": create_jwt(user.id),
        "refresh_token": create_refresh_jwt(user.id),
    }


@app.post("/auth/login")
def login(body: AuthRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == body.email.strip().lower()).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="No account found with this email.")
    if body.password and user.hashed_password:
        pw_hash = hashlib.sha256(body.password.encode("utf-8")).hexdigest()
        if pw_hash != user.hashed_password:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Incorrect password.")
    return {
        "id": user.id,
        "email": user.email,
        "name": user.name,
        "shop_name": user.shop_name,
        "access_token": create_jwt(user.id),
        "refresh_token": create_refresh_jwt(user.id),
    }


@app.post("/auth/google")
def google_login(body: GoogleAuthRequest, db: Session = Depends(get_db)):
    try:
        info = google_id_token.verify_oauth2_token(
            body.id_token, google_requests.Request(), GOOGLE_CLIENT_ID
        )
    except Exception as exc:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=f"Invalid Google token: {exc}")

    email = info.get("email")
    if not email:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Google account has no email")

    user = db.query(User).filter(User.email == email).first()
    if not user:
        user = User(
            email=email,
            name=info.get("name") or email.split("@")[0],
            shop_name="My E-Commerce Shop",
        )
        db.add(user)
        db.commit()
        db.refresh(user)

    return {
        "id": user.id,
        "email": user.email,
        "name": user.name,
        "shop_name": user.shop_name,
        "access_token": create_jwt(user.id),
        "refresh_token": create_refresh_jwt(user.id),
    }


@app.post("/auth/refresh")
def refresh_token(body: RefreshRequest, db: Session = Depends(get_db)):
    try:
        payload = jwt.decode(body.refresh_token, JWT_SECRET, algorithms=[JWT_ALGO])
        if payload.get("type") != "refresh":
            raise HTTPException(status_code=401, detail="Invalid refresh token")
        user_id = int(payload["sub"])
    except JWTError:
        raise HTTPException(status_code=401, detail="Expired or invalid refresh token")

    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return {
        "access_token": create_jwt(user.id),
        "refresh_token": create_refresh_jwt(user.id),
    }


@app.patch("/profile")
def update_profile(body: ProfileUpdateRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.id == body.user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    user.name = body.name
    user.shop_name = body.shop_name
    db.commit()
    db.refresh(user)
    return {
        "id": user.id,
        "email": user.email,
        "name": user.name,
        "shop_name": user.shop_name,
        "access_token": create_jwt(user.id),
        "refresh_token": create_refresh_jwt(user.id),
    }


@app.post("/auth/google")
def google_login(body: GoogleAuthRequest, db: Session = Depends(get_db)):
    try:
        info = google_id_token.verify_oauth2_token(
            body.id_token, google_requests.Request(), GOOGLE_CLIENT_ID
        )
    except Exception as exc:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=f"Invalid Google token: {exc}")

    email = info.get("email")
    if not email:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Google account has no email")

    user = db.query(User).filter(User.email == email).first()
    if not user:
        user = User(
            email=email,
            name=info.get("name") or email.split("@")[0],
            shop_name="My E-Commerce Shop",
        )
        db.add(user)
        db.commit()
        db.refresh(user)

    return {
        "id": user.id,
        "email": user.email,
        "name": user.name,
        "shop_name": user.shop_name,
        "access_token": create_jwt(user.id),
        "refresh_token": create_refresh_jwt(user.id),
    }


@app.post("/auth/refresh")
def refresh_token(body: RefreshRequest, db: Session = Depends(get_db)):
    try:
        payload = jwt.decode(body.refresh_token, JWT_SECRET, algorithms=[JWT_ALGO])
        if payload.get("type") != "refresh":
            raise HTTPException(status_code=401, detail="Invalid refresh token")
        user_id = int(payload["sub"])
    except JWTError:
        raise HTTPException(status_code=401, detail="Expired or invalid refresh token")

    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return {
        "access_token": create_jwt(user.id),
        "refresh_token": create_refresh_jwt(user.id),
    }


@app.delete("/profile/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_profile(user_id: int, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    db.delete(user)
    db.commit()


@app.get("/keys/{user_id}")
def list_keys(user_id: int, db: Session = Depends(get_db)):
    rows = db.query(CourierKey).filter(CourierKey.user_id == user_id).order_by(CourierKey.id.desc()).all()
    return [
        {
            "id": str(r.id),
            "courier": r.courier,
            "label": r.label,
            "apiKey": r.api_key,
            "secretKey": r.secret_key,
        }
        for r in rows
    ]


@app.post("/keys", status_code=status.HTTP_201_CREATED)
def create_key(body: CourierKeyRequest, db: Session = Depends(get_db)):
    row = CourierKey(
        user_id=body.user_id,
        courier=body.courier,
        label=body.label,
        api_key=body.api_key,
        secret_key=body.secret_key,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return {
        "id": str(row.id),
        "courier": row.courier,
        "label": row.label,
        "apiKey": row.api_key,
        "secretKey": row.secret_key,
    }


@app.patch("/keys/{key_id}")
def update_key(key_id: int, body: CourierKeyRequest, db: Session = Depends(get_db)):
    row = db.query(CourierKey).filter(CourierKey.id == key_id, CourierKey.user_id == body.user_id).first()
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Key not found")
    row.courier = body.courier
    row.label = body.label
    row.api_key = body.api_key
    row.secret_key = body.secret_key
    db.commit()
    return {"updated": True}


@app.delete("/keys/{key_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_key(key_id: int, db: Session = Depends(get_db)):
    row = db.query(CourierKey).filter(CourierKey.id == key_id).first()
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Key not found")
    db.delete(row)
    db.commit()


@app.post("/tokens/{user_id}")
def rotate_token(user_id: int, db: Session = Depends(get_db)):
    db.query(ApiToken).filter(ApiToken.user_id == user_id, ApiToken.revoked.is_(False)).update({"revoked": True})
    raw = f"sf_live_{secrets.token_urlsafe(24)}"
    token_hash = hashlib.sha256(raw.encode("utf-8")).hexdigest()
    tok = ApiToken(user_id=user_id, token_hash=token_hash, token_prefix=raw[:12] + "...")
    db.add(tok)
    db.commit()
    return {"token": raw}


def _base_url(request: Request) -> str:
    scheme = request.headers.get("x-forwarded-proto", request.url.scheme)
    host = request.headers.get("x-forwarded-host", request.url.netloc)
    return f"{scheme}://{host}"


@app.get("/.well-known/oauth-protected-resource")
def oauth_protected_resource(request: Request):
    base = _base_url(request)
    return {"resource": f"{base}/mcp", "authorization_servers": [base], "bearer_methods_supported": ["header"]}


@app.get("/.well-known/oauth-authorization-server")
def oauth_authorization_server(request: Request):
    base = _base_url(request)
    return {
        "issuer": base,
        "authorization_endpoint": f"{base}/authorize",
        "token_endpoint": f"{base}/token",
        "registration_endpoint": f"{base}/register",
        "response_types_supported": ["code"],
        "grant_types_supported": ["authorization_code", "refresh_token"],
        "code_challenge_methods_supported": ["S256"],
        "token_endpoint_auth_methods_supported": ["none"],
    }


@app.post("/register", status_code=201)
async def register_oauth_client(request: Request):
    body = await request.json()
    return {
        "client_id": "shipflow-mcp-client",
        "client_name": body.get("client_name", "MCP Client"),
        "redirect_uris": body.get("redirect_uris", []),
        "grant_types": ["authorization_code", "refresh_token"],
        "response_types": ["code"],
        "token_endpoint_auth_method": "none",
    }


@app.get("/authorize")
def authorize_oauth(request: Request):
    redirect_uri = request.query_params.get("redirect_uri", "")
    state = request.query_params.get("state", "")
    frontend_url = os.getenv("FRONTEND_URL", "http://localhost:3000").rstrip("/")
    query = urllib.parse.urlencode({"oauth_redirect": redirect_uri, "oauth_state": state})
    return RedirectResponse(url=f"{frontend_url}/?{query}", status_code=302)


@app.post("/token")
async def oauth_token(request: Request, db: Session = Depends(get_db)):
    ct = request.headers.get("content-type", "")
    data = await request.json() if "application/json" in ct else dict(await request.form())
    grant_type = data.get("grant_type")
    if grant_type == "authorization_code":
        import base64
        try:
            code = str(data.get("code", ""))
            padded = code + "=" * (-len(code) % 4)
            decoded = json.loads(base64.urlsafe_b64decode(padded).decode("utf-8"))
            return {
                "access_token": decoded["access_token"],
                "refresh_token": decoded.get("refresh_token", ""),
                "token_type": "Bearer",
                "expires_in": 900,
            }
        except Exception:
            raise HTTPException(status_code=400, detail="invalid_grant")
    if grant_type == "refresh_token":
        rt = str(data.get("refresh_token", ""))
        try:
            payload = jwt.decode(rt, JWT_SECRET, algorithms=[JWT_ALGO])
            uid = int(payload["sub"])
            return {"access_token": create_jwt(uid), "refresh_token": create_refresh_jwt(uid), "token_type": "Bearer", "expires_in": 900}
        except JWTError:
            raise HTTPException(status_code=400, detail="invalid_grant")
    raise HTTPException(status_code=400, detail="unsupported_grant_type")


@app.post("/mcp")
async def mcp_endpoint(request: Request, db: Session = Depends(get_db)):
    auth = request.headers.get("authorization", "")
    base = _base_url(request)
    unauth_headers = {"WWW-Authenticate": f'Bearer resource_metadata="{base}/.well-known/oauth-protected-resource"'}
    if not auth.lower().startswith("bearer "):
        raise HTTPException(status_code=401, detail="Authentication required", headers=unauth_headers)
    raw_token = auth.split(" ", 1)[1].strip()
    user_id: Optional[int] = None
    if raw_token.startswith("sf_"):
        token_hash = hashlib.sha256(raw_token.encode("utf-8")).hexdigest()
        tok = db.query(ApiToken).filter(ApiToken.token_hash == token_hash, ApiToken.revoked.is_(False)).first()
        if tok:
            user_id = tok.user_id
    else:
        try:
            payload = jwt.decode(raw_token, JWT_SECRET, algorithms=[JWT_ALGO])
            user_id = int(payload["sub"])
        except JWTError:
            user_id = None
    if not user_id:
        raise HTTPException(status_code=401, detail="Invalid or expired token", headers=unauth_headers)

    body = await request.json()
    req_id = body.get("id")
    method = body.get("method")
    params = body.get("params") or {}

    if method == "initialize":
        return {
            "jsonrpc": "2.0",
            "id": req_id,
            "result": {
                "protocolVersion": "2024-11-05",
                "capabilities": {"tools": {}},
                "serverInfo": {"name": "shipflow-mcp", "version": "1.0.0"},
            },
        }

    if method == "tools/list":
        return {
            "jsonrpc": "2.0",
            "id": req_id,
            "result": {
                "tools": [
                    {"name": "create_courier_order", "description": "Book a parcel on Steadfast using user's saved key"},
                    {"name": "check_cod_balance", "description": "Check Steadfast COD balance using user's saved key"},
                ]
            },
        }

    if method == "tools/call":
        key_row = (
            db.query(CourierKey)
            .filter(CourierKey.user_id == user_id, CourierKey.courier == "steadfast")
            .order_by(CourierKey.id.desc())
            .first()
        )
        if not key_row:
            return {
                "jsonrpc": "2.0",
                "id": req_id,
                "result": {"content": [{"type": "text", "text": json.dumps({"error": "No Steadfast key saved in dashboard"})}]},
            }

        headers = {
            "Api-Key": key_row.api_key,
            "Secret-Key": key_row.secret_key,
            "Content-Type": "application/json",
        }
        tool_name = params.get("name")
        args = params.get("arguments") or {}

        async with httpx.AsyncClient(timeout=15.0) as client:
            if tool_name == "check_cod_balance":
                r = await client.get("https://portal.packzy.com/api/v1/get_balance", headers=headers)
                return {"jsonrpc": "2.0", "id": req_id, "result": {"content": [{"type": "text", "text": r.text}]}}

            if tool_name == "create_courier_order":
                r = await client.post(
                    "https://portal.packzy.com/api/v1/create_order",
                    headers=headers,
                    json={
                        "invoice": args.get("invoice") or f"SF-{int(time.time())}",
                        "recipient_name": args.get("recipient_name"),
                        "recipient_phone": args.get("recipient_phone"),
                        "recipient_address": args.get("recipient_address"),
                        "cod_amount": args.get("cod_amount"),
                        "note": args.get("note", ""),
                    },
                )
                return {"jsonrpc": "2.0", "id": req_id, "result": {"content": [{"type": "text", "text": r.text}]}}

    return {"jsonrpc": "2.0", "id": req_id, "error": {"code": -32601, "message": "Method not found"}}
