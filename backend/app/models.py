"""Portable SQLAlchemy models compatible with SQLite (local) and PostgreSQL (Supabase).

Entidades principales:
- CombiLine (1) -> (2) CombiRoute (Ida y Vuelta entre 2 puntos extremos) -> (N) RouteCorner
"""

from datetime import datetime, timezone
from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship
from .database import Base


def utc_now():
    return datetime.now(timezone.utc)


class FareProfile(Base):
    __tablename__ = "fare_profiles"

    id = Column(String(32), primary_key=True)
    label = Column(String(64), nullable=False)
    amount_pen = Column(Float, nullable=False)


class CombiLine(Base):
    __tablename__ = "combi_lines"

    id = Column(String(16), primary_key=True)
    code = Column(String(16), nullable=False)
    name = Column(String(140), nullable=False)
    color = Column(String(16), nullable=False)
    endpoint_a = Column(String(120), nullable=False)
    endpoint_b = Column(String(120), nullable=False)
    corridor_summary = Column(String(255), nullable=False)

    routes = relationship(
        "CombiRoute",
        back_populates="combi_line",
        cascade="all, delete-orphan",
    )


class CombiRoute(Base):
    __tablename__ = "routes"

    id = Column(String(32), primary_key=True)  # ej. "L01-ida", "L01-vuelta"
    combi_line_id = Column(String(16), ForeignKey("combi_lines.id", ondelete="CASCADE"), nullable=False, index=True)
    direction = Column(String(10), nullable=False, index=True)  # "ida" | "vuelta"
    name = Column(String(180), nullable=False)
    start_label = Column(String(120), nullable=False)
    end_label = Column(String(120), nullable=False)
    total_distance_m = Column(Float, nullable=False, default=0.0)
    total_time_min = Column(Float, nullable=False, default=0.0)
    full_geometry_json = Column(Text, nullable=False, default="[]")

    combi_line = relationship("CombiLine", back_populates="routes")
    corners = relationship(
        "RouteCorner",
        back_populates="route",
        cascade="all, delete-orphan",
    )


class OsmCorner(Base):
    __tablename__ = "osm_corners"

    id = Column(String(64), primary_key=True)
    osm_node_id = Column(String(64), nullable=False, index=True)
    label = Column(String(200), nullable=False)
    normalized_text = Column(String(255), nullable=False, index=True)
    zone = Column(String(80), nullable=False, default="Puno Urbano")
    lat = Column(Float, nullable=False)
    lng = Column(Float, nullable=False)
    is_landmark = Column(Boolean, nullable=False, default=False)


class RouteCorner(Base):
    __tablename__ = "route_corners"

    id = Column(Integer, primary_key=True, autoincrement=True)
    route_id = Column(String(32), ForeignKey("routes.id", ondelete="CASCADE"), nullable=False, index=True)
    seq = Column(Integer, nullable=False)
    corner_id = Column(String(64), ForeignKey("osm_corners.id", ondelete="CASCADE"), nullable=False, index=True)
    next_corner_id = Column(String(64), nullable=True)
    distance_m = Column(Float, nullable=False, default=0.0)
    time_min = Column(Float, nullable=False, default=0.0)
    geometry_json = Column(Text, nullable=False, default="[]")  # JSON [[lat, lng], ...]

    route = relationship("CombiRoute", back_populates="corners")


class Incident(Base):
    __tablename__ = "incidents"

    id = Column(String(64), primary_key=True)
    title = Column(String(160), nullable=False)
    description = Column(Text, nullable=False, default="")
    category = Column(String(48), nullable=False, default="congestion")
    trust_level = Column(String(24), nullable=False, default="ciudadano")  # "ciudadano" | "oficial"
    status = Column(String(24), nullable=False, default="activo")  # "activo" | "descartado"
    target_type = Column(String(24), nullable=False, default="corner")  # "corner" | "corridor"
    target_id = Column(String(64), nullable=False)
    target_label = Column(String(200), nullable=False)
    lat = Column(Float, nullable=False)
    lng = Column(Float, nullable=False)
    penalty_factor = Column(Float, nullable=False, default=1.65)
    blocked = Column(Boolean, nullable=False, default=False)
    created_by = Column(String(64), nullable=False, default="ciudadano")
    created_at = Column(DateTime(timezone=True), nullable=False, default=utc_now)
