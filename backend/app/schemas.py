"""Pydantic request and response schemas for PunoRuta Viva API."""

from datetime import datetime
from typing import List, Literal, Optional
from pydantic import BaseModel, Field


class FareProfileOut(BaseModel):
    id: str
    label: str
    amount_pen: float

    model_config = {"from_attributes": True}


class IncidentCreate(BaseModel):
    title: str = Field(..., min_length=3, max_length=160)
    description: str = Field(default="", max_length=500)
    category: Literal["congestion", "obra", "lluvia", "pasacalle", "accidente"] = "congestion"
    target_type: Literal["corner", "corridor"] = "corner"
    target_id: str
    target_label: str
    lat: float
    lng: float
    trust_level: Literal["ciudadano", "oficial"] = "ciudadano"
    blocked: bool = False


class IncidentOut(BaseModel):
    id: str
    title: str
    description: str
    category: str
    trust_level: str
    status: str
    target_type: str
    target_id: str
    target_label: str
    lat: float
    lng: float
    penalty_factor: float
    blocked: bool
    created_by: str
    created_at: datetime

    model_config = {"from_attributes": True}


class AdminLoginRequest(BaseModel):
    username: str
    password: str


class AdminLoginResponse(BaseModel):
    token: str
    role: str
    username: str
