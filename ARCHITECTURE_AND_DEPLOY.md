# ShipFlow MCP — Architecture, Ports & Deployment Guide

## 1. Live Production URLs & Local Ports

| Service | Environment | URL / Port | Platform |
| :--- | :--- | :--- | :--- |
| **Frontend (Next.js)** | Production | https://shipflow-mcp.vercel.app | Vercel (`shipflow-mcp`) |
| **Backend + MCP (FastAPI)** | Production | https://shipflow-backend-silk.vercel.app | Vercel (`shipflow-backend`) |
| **Cloud MCP Endpoint** | Production | https://shipflow-backend-silk.vercel.app/mcp | Vercel (`shipflow-backend`) |
| **Database (PostgreSQL)** | Production | `ep-withered-smoke-bispvkvj-pooler.c-5.ap-southeast-1.aws.neon.tech` | Neon (`shipflow`) |
| **Frontend (Dev)** | Local | `http://localhost:3000` | Next.js (`npm run dev`) |
| **Backend + MCP (Dev)** | Local | `http://127.0.0.1:8005` | Uvicorn (`--port 8005`) |

---

## 2. System Architecture & Flow

```mermaid
flowchart LR
    User["Merchant (Browser)"] -->|"HTTPS (Port 443 / 3000)"| FE["Next.js Frontend<br/>shipflow-mcp.vercel.app"]
    FE -->|"REST API + JWT"| BE["FastAPI Backend<br/>shipflow-backend-silk.vercel.app"]
    BE -->|"SQLAlchemy + psycopg"| DB[("Neon PostgreSQL<br/>(shipflow)")]

    Agent["AI Agent<br/>(OpenCode / Cursor / VS Code)"] -->|"Streamable HTTP (/mcp)<br/>OAuth 2.1 or sf_live_... Token"| BE
    BE -->|"Api-Key + Secret-Key"| SF["Steadfast API<br/>portal.packzy.com/api/v1"]
```

### How It Works Step-by-Step
1. **Merchant Sign Up / Login:**
   - Supports **Email/Password** (`/auth/register`, `/auth/login`) and **Google SSO** (`/auth/google`).
   - Returns **JWT `access_token`** (15 mins) and **`refresh_token`** (7 days).
2. **Multi-Courier Key Vault:**
   - Merchant saves their **Steadfast / Pathao / RedX / Paperfly / eCourier** `Api-Key` and `Secret-Key` in the **Courier Keys** tab (`POST /keys`).
   - Keys are stored per-user in **Neon PostgreSQL** (`courier_keys` table) and are **never exposed** to AI models.
3. **Connecting AI Agents (2 Ways):**
   - **Way 1 — Personal Token (`sf_live_...`):** Generated in **API & MCP Setup** (`POST /tokens/{user_id}`). Never expires until rotated.
   - **Way 2 — OAuth 2.1 (Auto Browser Login):** `/.well-known/oauth-authorization-server`, `/register`, `/authorize`, `/token`. Client opens `shipflow-mcp.vercel.app` automatically if no token is provided.
4. **Order Booking via MCP (`POST /mcp`):**
   - AI agent sends JSON-RPC 2.0 (`tools/call` for `check_cod_balance` or `create_courier_order`).
   - Backend authenticates the `sf_live_...` or OAuth JWT token, fetches that user's saved courier keys from Neon PostgreSQL, and calls Steadfast's live API.

---

## 3. Local Development Commands

```powershell
# 1. Start FastAPI Backend + MCP (Port 8005)
Set-Location D:\shipflow-mcp\backend
D:\taskflow-system\venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8005

# 2. Start Next.js Frontend (Port 3000)
Set-Location D:\shipflow-mcp
npm run dev
```

---

## 4. Redeploy Commands (Vercel)

```powershell
# Redeploy Backend + MCP
Set-Location D:\shipflow-mcp\backend; npx vercel --prod --yes

# Redeploy Frontend
Set-Location D:\shipflow-mcp; npx vercel --prod --yes
```
