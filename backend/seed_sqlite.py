"""Seed local SQLite database (punoruta.db) with CombiLine -> 2 Routes (Ida/Vuelta) -> RouteCorners."""

import json
import sys
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT_DIR))

from backend.app.database import Base, SessionLocal, engine
from backend.app.models import CombiLine, CombiRoute, FareProfile, OsmCorner, RouteCorner


def seed():
    network_path = ROOT_DIR / "src" / "data" / "puno_network.json"
    if not network_path.exists():
        raise FileNotFoundError(f"Ejecuta primero scripts/build_puno_osm.py; falta {network_path}")

    data = json.loads(network_path.read_text(encoding="utf-8"))
    # Recrear tablas estructurales de red manteniendo esquema limpio
    Base.metadata.drop_all(
        bind=engine,
        tables=[RouteCorner.__table__, CombiRoute.__table__, CombiLine.__table__, OsmCorner.__table__, FareProfile.__table__],
    )
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    try:
        for fare in data["fares"]:
            db.add(FareProfile(id=fare["id"], label=fare["label"], amount_pen=float(fare["amount_pen"])))

        for corner in data["corners"]:
            db.add(
                OsmCorner(
                    id=corner["id"],
                    osm_node_id=str(corner["osm_node_id"]),
                    label=corner["label"],
                    normalized_text=corner["normalized_text"],
                    zone=corner["zone"],
                    lat=float(corner["lat"]),
                    lng=float(corner["lng"]),
                    is_landmark=bool(corner.get("is_landmark", False)),
                )
            )

        routes_count = 0
        seg_count = 0

        for line in data["lines"]:
            db.add(
                CombiLine(
                    id=line["id"],
                    code=line["code"],
                    name=line["name"],
                    color=line["color"],
                    endpoint_a=line["endpoint_a"],
                    endpoint_b=line["endpoint_b"],
                    corridor_summary=line["corridor_summary"],
                )
            )
            db.flush()

            for direction in ("ida", "vuelta"):
                dir_data = line["directions"][direction]
                route_id = dir_data["route_id"]
                db.add(
                    CombiRoute(
                        id=route_id,
                        combi_line_id=line["id"],
                        direction=direction,
                        name=dir_data["route_name"],
                        start_label=dir_data["start_label"],
                        end_label=dir_data["end_label"],
                        total_distance_m=float(dir_data["total_distance_m"]),
                        total_time_min=float(dir_data["total_time_min"]),
                        full_geometry_json=json.dumps(dir_data["full_geometry"]),
                    )
                )
                routes_count += 1
                db.flush()

                segments = dir_data["segments"]
                for idx, seg in enumerate(segments):
                    db.add(
                        RouteCorner(
                            route_id=route_id,
                            seq=idx,
                            corner_id=seg["from_corner_id"],
                            next_corner_id=seg["to_corner_id"],
                            distance_m=float(seg["distance_m"]),
                            time_min=float(seg["time_min"]),
                            geometry_json=json.dumps(seg["geometry"]),
                        )
                    )
                    seg_count += 1

                if dir_data["corner_ids"]:
                    db.add(
                        RouteCorner(
                            route_id=route_id,
                            seq=len(segments),
                            corner_id=dir_data["corner_ids"][-1],
                            next_corner_id=None,
                            distance_m=0.0,
                            time_min=0.0,
                            geometry_json="[]",
                        )
                    )

        db.commit()
        print(
            f"SQLite seed completado: {len(data['fares'])} tarifas, "
            f"{len(data['corners'])} esquinas OSM, {len(data['lines'])} combis, "
            f"{routes_count} rutas (Ida/Vuelta), {seg_count} tramos."
        )
    finally:
        db.close()


if __name__ == "__main__":
    seed()
