"""FastAPI backend for PunoRuta Viva (SQLite local -> PostgreSQL Supabase ready)."""

import base64
import hashlib
import hmac
import json
import os
import uuid
from pathlib import Path
from typing import List, Optional

import requests as http_requests
from fastapi import Depends, FastAPI, Header, HTTPException, Request, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

from .database import Base, DATABASE_URL, engine, get_db
from .models import CombiLine, CombiRoute, FareProfile, Incident, OsmCorner, RouteCorner
from .schemas import AdminLoginRequest, AdminLoginResponse, FareProfileOut, IncidentCreate, IncidentOut

Base.metadata.create_all(bind=engine)

app = FastAPI(title="PunoRuta Viva API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

ADMIN_USERNAME = os.getenv("ADMIN_USERNAME", "autoridad_puno")
ADMIN_PASSWORD = os.getenv("ADMIN_PASSWORD", "puno2026")
ADMIN_SECRET = os.getenv("ADMIN_TOKEN_SECRET", "punoruta-viva-unap-2026-secret")


def _sign_token(username: str) -> str:
    payload = base64.urlsafe_b64encode(json.dumps({"sub": username, "role": "autoridad"}).encode()).decode()
    sig = hmac.new(ADMIN_SECRET.encode(), payload.encode(), hashlib.sha256).hexdigest()
    return f"{payload}.{sig}"


def _verify_admin_token(authorization: Optional[str] = Header(default=None)) -> str:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Autenticación de autoridad requerida")
    token = authorization.removeprefix("Bearer ").strip()
    try:
        payload, sig = token.split(".", 1)
        expected = hmac.new(ADMIN_SECRET.encode(), payload.encode(), hashlib.sha256).hexdigest()
        if not hmac.compare_digest(sig, expected):
            raise ValueError("Firma inválida")
        data = json.loads(base64.urlsafe_b64decode(payload.encode()).decode())
        if data.get("role") != "autoridad":
            raise ValueError("Rol inválido")
        return str(data.get("sub", ADMIN_USERNAME))
    except Exception as exc:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token de autoridad inválido") from exc


@app.get("/api/health")
def health():
    dialect = "postgresql" if DATABASE_URL.startswith("postgresql") else "sqlite"
    return {"status": "ok", "database_dialect": dialect}


@app.post("/api/admin/login", response_model=AdminLoginResponse)
def admin_login(body: AdminLoginRequest):
    if body.username != ADMIN_USERNAME or body.password != ADMIN_PASSWORD:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Credenciales de autoridad incorrectas")
    return AdminLoginResponse(token=_sign_token(body.username), role="autoridad", username=body.username)


@app.get("/api/fares", response_model=List[FareProfileOut])
def list_fares(db: Session = Depends(get_db)):
    return db.query(FareProfile).all()


@app.get("/api/network")
def get_network(db: Session = Depends(get_db)):
    """Return combis, their 2 directed routes (ida/vuelta), corners, and fares from SQLite/PostgreSQL."""
    lines = db.query(CombiLine).all()
    routes = db.query(CombiRoute).all()
    corners = db.query(OsmCorner).all()
    segments_count = db.query(RouteCorner).count()
    return {
        "fares": [{"id": f.id, "label": f.label, "amount_pen": f.amount_pen} for f in db.query(FareProfile).all()],
        "corners": [
            {
                "id": c.id,
                "osm_node_id": c.osm_node_id,
                "label": c.label,
                "normalized_text": c.normalized_text,
                "zone": c.zone,
                "lat": c.lat,
                "lng": c.lng,
                "is_landmark": c.is_landmark,
            }
            for c in corners
        ],
        "lines": [
            {
                "id": l.id,
                "code": l.code,
                "name": l.name,
                "color": l.color,
                "endpoint_a": l.endpoint_a,
                "endpoint_b": l.endpoint_b,
                "corridor_summary": l.corridor_summary,
                "routes": [
                    {
                        "id": r.id,
                        "direction": r.direction,
                        "name": r.name,
                        "start_label": r.start_label,
                        "end_label": r.end_label,
                        "total_distance_m": r.total_distance_m,
                        "total_time_min": r.total_time_min,
                    }
                    for r in routes
                    if r.combi_line_id == l.id
                ],
            }
            for l in lines
        ],
        "routes_count": len(routes),
        "segments_count": segments_count,
    }


@app.get("/api/incidents", response_model=List[IncidentOut])
def list_incidents(include_discarded: bool = False, db: Session = Depends(get_db)):
    q = db.query(Incident)
    if not include_discarded:
        q = q.filter(Incident.status == "activo")
    return q.order_by(Incident.created_at.desc()).all()


@app.post("/api/incidents", response_model=IncidentOut, status_code=status.HTTP_201_CREATED)
def create_incident(
    body: IncidentCreate,
    authorization: Optional[str] = Header(default=None),
    db: Session = Depends(get_db),
):
    trust_level = "ciudadano"
    created_by = "ciudadano"
    penalty_factor = 1.65
    blocked = False

    if body.trust_level == "oficial":
        created_by = _verify_admin_token(authorization)
        trust_level = "oficial"
        blocked = bool(body.blocked)
        penalty_factor = 999.0 if blocked else 3.5

    inc = Incident(
        id=f"inc-{uuid.uuid4().hex[:10]}",
        title=body.title,
        description=body.description,
        category=body.category,
        trust_level=trust_level,
        status="activo",
        target_type=body.target_type,
        target_id=body.target_id,
        target_label=body.target_label,
        lat=body.lat,
        lng=body.lng,
        penalty_factor=penalty_factor,
        blocked=blocked,
        created_by=created_by,
    )
    db.add(inc)
    db.commit()
    db.refresh(inc)
    return inc


@app.post("/api/incidents/{incident_id}/validate", response_model=IncidentOut)
def validate_incident(
    incident_id: str,
    blocked: bool = True,
    admin_user: str = Depends(_verify_admin_token),
    db: Session = Depends(get_db),
):
    inc = db.query(Incident).filter(Incident.id == incident_id).first()
    if not inc:
        raise HTTPException(status_code=404, detail="Incidencia no encontrada")
    inc.trust_level = "oficial"
    inc.blocked = blocked
    inc.penalty_factor = 999.0 if blocked else 3.5
    inc.created_by = f"{inc.created_by} -> validado:{admin_user}"
    db.commit()
    db.refresh(inc)
    return inc


@app.post("/api/incidents/{incident_id}/discard", response_model=IncidentOut)
def discard_incident(
    incident_id: str,
    _: str = Depends(_verify_admin_token),
    db: Session = Depends(get_db),
):
    inc = db.query(Incident).filter(Incident.id == incident_id).first()
    if not inc:
        raise HTTPException(status_code=404, detail="Incidencia no encontrada")
    inc.status = "descartado"
    db.commit()
    db.refresh(inc)
    return inc


@app.delete("/api/incidents/reset")
def reset_incidents(db: Session = Depends(get_db)):
    """Demo helper: clear simulated incidents to restore normal traffic."""
    count = db.query(Incident).delete()
    db.commit()
    return {"cleared": count}


@app.post("/api/groq")
async def groq_proxy(request: Request):
    """Local dev proxy matching Vercel /api/groq endpoint."""
    api_key = os.getenv("GROQ_API_KEY") or os.getenv("VITE_GROQ_API_KEY")
    if not api_key:
        raise HTTPException(status_code=503, detail="GROQ_API_KEY no configurada")
    body = await request.json()
    res = http_requests.post(
        "https://api.groq.com/openai/v1/chat/completions",
        headers={"Content-Type": "application/json", "Authorization": f"Bearer {api_key}"},
        json={
            "model": body.get("model") or os.getenv("VITE_GROQ_MODEL", "llama-3.3-70b-versatile"),
            "temperature": 0.1,
            "response_format": {"type": "json_object"},
            "messages": body.get("messages", []),
        },
        timeout=15,
    )
    if not res.ok:
        raise HTTPException(status_code=res.status_code, detail=res.text)
    return res.json()
