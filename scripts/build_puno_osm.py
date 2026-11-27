"""Fase 0: Extracción, limpieza, normalización OSM y generación de 20 líneas simuladas
de combis (Ida y Vuelta) para PunoRuta Viva, alineadas exactamente a OpenStreetMap / Leaflet.

Regla clave de Puno:
- No existen paraderos fijos: cualquier esquina / intersección de una ruta se modela como
  punto válido de abordaje, descenso y trasbordo.
"""

from __future__ import annotations

import json
import math
import re
import time
import unicodedata
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import requests

ROOT_DIR = Path(__file__).resolve().parents[1]
CACHE_PATH = Path(__file__).resolve().parent / ".osrm_cache.json"
OUT_NETWORK_PATH = ROOT_DIR / "src" / "data" / "puno_network.json"
OUT_SEARCH_PATH = ROOT_DIR / "src" / "data" / "puno_search_index.json"

# Área urbana acotada exclusivamente a la ciudad de Puno (WGS84)
PUNO_BOUNDS = {
    "south": -15.8820,
    "west": -70.0560,
    "north": -15.8020,
    "east": -69.9840,
    "center": [-15.8402, -70.0219],
    "default_zoom": 14,
    "min_zoom": 13,
    "max_zoom": 18,
}

# Coordenadas verificadas con Nominatim OSM dentro de la ciudad de Puno
ANCHORS: Dict[str, Dict[str, Any]] = {
    "una": {
        "label": "UNA Puno (Ciudad Universitaria)",
        "zone": "Vallecito / Norte",
        "lat": -15.8242768,
        "lng": -70.0161264,
        "aliases": ["unap", "universidad nacional del altiplano", "ciudad universitaria", "puerta una"],
    },
    "alto_puno": {
        "label": "Alto Puno",
        "zone": "Alto Puno",
        "lat": -15.8115351,
        "lng": -70.0322977,
        "aliases": ["sector alto puno", "panamericana norte"],
    },
    "vallecito": {
        "label": "Barrio Vallecito",
        "zone": "Vallecito",
        "lat": -15.828732,
        "lng": -70.020044,
        "aliases": ["vallecito", "av sesquicentenario vallecito"],
    },
    "bellavista": {
        "label": "Barrio Bellavista",
        "zone": "Bellavista",
        "lat": -15.8316452,
        "lng": -70.0244747,
        "aliases": ["bellavista", "av floral bellavista"],
    },
    "mercado_bellavista": {
        "label": "Mercado Bellavista",
        "zone": "Bellavista",
        "lat": -15.833533,
        "lng": -70.023338,
        "aliases": ["mercado bellavista", "av floral"],
    },
    "estadio": {
        "label": "Estadio Enrique Torres Belón",
        "zone": "Centro / Costanera",
        "lat": -15.837021,
        "lng": -70.021997,
        "aliases": ["estadio puno", "torres belon", "av costanera estadio"],
    },
    "puerto": {
        "label": "Puerto / Muelle de Puno",
        "zone": "Lago / Costanera",
        "lat": -15.8352276,
        "lng": -70.0146787,
        "aliases": ["muelle puno", "muelle de los turistas", "puerto lacustre"],
    },
    "av_latorre": {
        "label": "Av. La Torre (Estación)",
        "zone": "Centro / San Juan",
        "lat": -15.8357195,
        "lng": -70.0263794,
        "aliases": ["estacion de tren", "av la torre", "avenida la torre"],
    },
    "mercado_central": {
        "label": "Mercado Central de Puno",
        "zone": "Centro",
        "lat": -15.8374864,
        "lng": -70.0265406,
        "aliases": ["mercado central", "jiron tacna", "jr tacna"],
    },
    "parque_pino": {
        "label": "Parque Pino",
        "zone": "Centro Histórico",
        "lat": -15.8377634,
        "lng": -70.0280229,
        "aliases": ["parque pino", "jr lima", "jiron lima", "san juan"],
    },
    "plaza_armas": {
        "label": "Plaza de Armas de Puno",
        "zone": "Centro Histórico",
        "lat": -15.8408816,
        "lng": -70.0276772,
        "aliases": ["plaza mayor", "plaza de armas", "catedral de puno", "jiron puno"],
    },
    "huajsapata": {
        "label": "Cerrito de Huajsapata",
        "zone": "Huajsapata",
        "lat": -15.8409551,
        "lng": -70.0313946,
        "aliases": ["huajsapata", "mirador huajsapata", "manazo"],
    },
    "mercado_union": {
        "label": "Mercado Unión y Dignidad",
        "zone": "Laykakota / Centro Sur",
        "lat": -15.840089,
        "lng": -70.019367,
        "aliases": ["mercado union y dignidad", "union y dignidad", "av el sol mercado"],
    },
    "hospital": {
        "label": "Hospital Regional Manuel Núñez Butrón",
        "zone": "Av. El Sol",
        "lat": -15.8431526,
        "lng": -70.0220051,
        "aliases": ["hospital regional", "manuel nunez butron", "av el sol 120"],
    },
    "terminal": {
        "label": "Terminal Terrestre de Puno",
        "zone": "Barrio Magisterial / Costanera",
        "lat": -15.8436117,
        "lng": -70.0170575,
        "aliases": ["terminal terrestre", "terminal de buses", "jiron 1ro de mayo"],
    },
    "av_costanera_sur": {
        "label": "Av. Costanera Sur",
        "zone": "Costanera",
        "lat": -15.847665,
        "lng": -70.014529,
        "aliases": ["costanera sur", "avenida costanera"],
    },
    "laykakota": {
        "label": "Sector Laykakota (Av. El Sol)",
        "zone": "Laykakota",
        "lat": -15.850632,
        "lng": -70.018602,
        "aliases": ["laykakota", "av el sol laykakota", "los pinos"],
    },
    "av_bolivar_sur": {
        "label": "Av. Simón Bolívar Sur",
        "zone": "Laykakota / Santa Rosa",
        "lat": -15.850652,
        "lng": -70.01648,
        "aliases": ["av simon bolivar", "avenida simon bolivar"],
    },
    "santa_rosa": {
        "label": "Barrio Santa Rosa",
        "zone": "Santa Rosa",
        "lat": -15.853565,
        "lng": -70.018131,
        "aliases": ["santa rosa", "av el sol sur"],
    },
    "chanu_chanu": {
        "label": "Chanu Chanu",
        "zone": "Sur / Chanu Chanu",
        "lat": -15.85541,
        "lng": -70.007171,
        "aliases": ["chanu chanu", "etapa chanu chanu"],
    },
    "chejona": {
        "label": "Chejoña (Parque San Santiago)",
        "zone": "Chejoña",
        "lat": -15.859794,
        "lng": -70.002211,
        "aliases": ["chejona", "san santiago de chejona"],
    },
    "salcedo": {
        "label": "Salcedo",
        "zone": "Salcedo / Sur",
        "lat": -15.8687992,
        "lng": -69.9986595,
        "aliases": ["salcedo", "centro poblado salcedo", "panamericana sur"],
    },
    "senati": {
        "label": "SENATI Puno (Salcedo)",
        "zone": "Salcedo",
        "lat": -15.869921,
        "lng": -69.998769,
        "aliases": ["senati", "senati salcedo", "av estudiante"],
    },
    "jayllihuaya": {
        "label": "Jayllihuaya",
        "zone": "Jayllihuaya",
        "lat": -15.8646608,
        "lng": -69.9943667,
        "aliases": ["jayllihuaya", "aziruni", "rio jayllihuaya"],
    },
    "av_latorre_norte": {
        "label": "Av. La Torre Norte",
        "zone": "Norte / San Juan",
        "lat": -15.829967,
        "lng": -70.029122,
        "aliases": ["av la torre norte", "salida cusco", "machallata"],
    },
    "av_floral": {
        "label": "Av. Floral",
        "zone": "Bellavista / Vallecito",
        "lat": -15.830302,
        "lng": -70.019462,
        "aliases": ["av floral", "avenida floral"],
    },
    "san_jose": {
        "label": "Barrio San José (Sur)",
        "zone": "San José / Laykakota",
        "lat": -15.860778,
        "lng": -70.018154,
        "aliases": ["san jose", "pasaje san jose", "barrio san jose"],
    },
    "san_jose_norte": {
        "label": "San José de Huaraya (Norte)",
        "zone": "San José / UNA",
        "lat": -15.823595,
        "lng": -70.009654,
        "aliases": ["san jose huaraya", "san jose norte", "barrio san jose"],
    },
    "rinconada": {
        "label": "Barrio La Rinconada (Salcedo)",
        "zone": "La Rinconada / Salcedo",
        "lat": -15.8684,
        "lng": -69.9973,
        "aliases": ["rinconada", "barrio rinconada", "la rinconada", "rinconada salcedo"],
    },
    "azoguini": {
        "label": "Av. Azoguini",
        "zone": "Azoguini",
        "lat": -15.829306,
        "lng": -70.037855,
        "aliases": ["azoguini", "barrio azoguini"],
    },
    "alto_huascar": {
        "label": "Barrio Alto Huáscar",
        "zone": "Huáscar / Norte",
        "lat": -15.824694,
        "lng": -70.033955,
        "aliases": ["alto huascar", "huascar"],
    },
    "miraflores": {
        "label": "Barrio Miraflores (Alto Puno)",
        "zone": "Miraflores / Alto Puno",
        "lat": -15.813009,
        "lng": -70.033145,
        "aliases": ["miraflores", "jiron miraflores"],
    },
    "cancharani": {
        "label": "Av. Santuario de Cancharani",
        "zone": "Cancharani / Sur",
        "lat": -15.859858,
        "lng": -70.024426,
        "aliases": ["cancharani", "av cancharani"],
    },
    "villa_del_lago": {
        "label": "Villa del Lago",
        "zone": "Villa del Lago / Sur",
        "lat": -15.861692,
        "lng": -70.014402,
        "aliases": ["villa del lago"],
    },
}

FARES = [
    {"id": "adulto", "label": "Adulto", "amount_pen": 1.50},
    {"id": "universitario", "label": "Universitario", "amount_pen": 1.00},
    {"id": "escolar", "label": "Escolar", "amount_pen": 0.50},
]

# 20 entidades Combi simuladas; cada Combi tiene 2 rutas (Ida y Vuelta) entre 2 extremos
LINE_SPECS: List[Dict[str, Any]] = [
    {"id": "L01", "code": "L01", "name": "Combi 01 · San José ↔ Barrio Rinconada", "color": "#2563EB",
     "ida": ["san_jose", "laykakota", "hospital", "plaza_armas", "mercado_central", "terminal", "chanu_chanu", "salcedo", "rinconada"],
     "vuelta": ["rinconada", "salcedo", "chanu_chanu", "av_costanera_sur", "mercado_union", "parque_pino", "hospital", "laykakota", "san_jose"]},
    {"id": "L02", "code": "L02", "name": "Combi 02 · Alto Puno ↔ Centro ↔ UNA Puno", "color": "#059669",
     "ida": ["alto_puno", "av_latorre_norte", "av_latorre", "parque_pino", "estadio", "vallecito", "una"],
     "vuelta": ["una", "vallecito", "mercado_bellavista", "mercado_central", "av_latorre_norte", "alto_puno"]},
    {"id": "L03", "code": "L03", "name": "Combi 03 · Salcedo ↔ Costanera ↔ UNA Puno", "color": "#D97706",
     "ida": ["salcedo", "chanu_chanu", "av_costanera_sur", "terminal", "puerto", "una"],
     "vuelta": ["una", "puerto", "estadio", "terminal", "av_costanera_sur", "chanu_chanu", "salcedo"]},
    {"id": "L04", "code": "L04", "name": "Combi 04 · Plaza de Armas ↔ Av. Floral ↔ San José Norte", "color": "#7C3AED",
     "ida": ["plaza_armas", "parque_pino", "mercado_bellavista", "av_floral", "una", "san_jose_norte"],
     "vuelta": ["san_jose_norte", "una", "vallecito", "bellavista", "mercado_central", "plaza_armas"]},
    {"id": "L05", "code": "L05", "name": "Combi 05 · SENATI ↔ Bolívar ↔ Parque Pino", "color": "#E11D48",
     "ida": ["senati", "salcedo", "av_bolivar_sur", "terminal", "mercado_union", "mercado_central", "parque_pino"],
     "vuelta": ["parque_pino", "plaza_armas", "hospital", "terminal", "av_bolivar_sur", "salcedo", "senati"]},
    {"id": "L06", "code": "L06", "name": "Combi 06 · Miraflores ↔ Huajsapata ↔ Villa del Lago", "color": "#0891B2",
     "ida": ["miraflores", "alto_puno", "av_latorre_norte", "huajsapata", "plaza_armas", "hospital", "laykakota", "villa_del_lago"],
     "vuelta": ["villa_del_lago", "laykakota", "mercado_union", "parque_pino", "huajsapata", "av_latorre_norte", "alto_puno", "miraflores"]},
    {"id": "L07", "code": "L07", "name": "Combi 07 · Chejoña ↔ Terminal ↔ UNA Puno", "color": "#16A34A",
     "ida": ["chejona", "chanu_chanu", "av_costanera_sur", "terminal", "puerto", "vallecito", "una"],
     "vuelta": ["una", "puerto", "terminal", "av_bolivar_sur", "chanu_chanu", "chejona"]},
    {"id": "L08", "code": "L08", "name": "Combi 08 · Jayllihuaya ↔ Hospital ↔ Mercado Central", "color": "#9333EA",
     "ida": ["jayllihuaya", "chejona", "santa_rosa", "laykakota", "hospital", "mercado_union", "mercado_central"],
     "vuelta": ["mercado_central", "plaza_armas", "hospital", "laykakota", "chanu_chanu", "jayllihuaya"]},
    {"id": "L09", "code": "L09", "name": "Combi 09 · Azoguini ↔ Centro ↔ Puerto", "color": "#0284C7",
     "ida": ["azoguini", "huajsapata", "plaza_armas", "mercado_union", "estadio", "puerto"],
     "vuelta": ["puerto", "mercado_bellavista", "parque_pino", "huajsapata", "azoguini"]},
    {"id": "L10", "code": "L10", "name": "Combi 10 · Alto Puno ↔ Bellavista ↔ Puerto", "color": "#EA580C",
     "ida": ["alto_puno", "av_latorre_norte", "bellavista", "mercado_bellavista", "estadio", "puerto"],
     "vuelta": ["puerto", "vallecito", "bellavista", "av_latorre", "av_latorre_norte", "alto_puno"]},
    {"id": "L11", "code": "L11", "name": "Combi 11 · UNA Puno ↔ Av. El Sol ↔ Cancharani", "color": "#4F46E5",
     "ida": ["una", "vallecito", "estadio", "mercado_union", "hospital", "laykakota", "cancharani"],
     "vuelta": ["cancharani", "laykakota", "hospital", "plaza_armas", "mercado_bellavista", "una"]},
    {"id": "L12", "code": "L12", "name": "Combi 12 · Alto Huáscar ↔ Terminal ↔ Chanu Chanu", "color": "#BE123C",
     "ida": ["alto_huascar", "huajsapata", "parque_pino", "mercado_central", "terminal", "av_costanera_sur", "chanu_chanu"],
     "vuelta": ["chanu_chanu", "av_bolivar_sur", "terminal", "hospital", "plaza_armas", "huajsapata", "alto_huascar"]},
    {"id": "L13", "code": "L13", "name": "Combi 13 · Jayllihuaya ↔ Costanera ↔ San José Norte", "color": "#0D9488",
     "ida": ["jayllihuaya", "rinconada", "salcedo", "chanu_chanu", "av_costanera_sur", "puerto", "una", "san_jose_norte"],
     "vuelta": ["san_jose_norte", "una", "puerto", "av_costanera_sur", "chanu_chanu", "salcedo", "rinconada", "jayllihuaya"]},
    {"id": "L14", "code": "L14", "name": "Combi 14 · Alto Puno ↔ Plaza ↔ Chejoña", "color": "#CA8A04",
     "ida": ["alto_puno", "av_latorre_norte", "parque_pino", "plaza_armas", "hospital", "chanu_chanu", "chejona"],
     "vuelta": ["chejona", "chanu_chanu", "laykakota", "mercado_union", "mercado_central", "av_latorre_norte", "alto_puno"]},
    {"id": "L15", "code": "L15", "name": "Combi 15 · SENATI ↔ Av. El Sol ↔ UNA Puno", "color": "#1D4ED8",
     "ida": ["senati", "salcedo", "santa_rosa", "laykakota", "hospital", "estadio", "vallecito", "una"],
     "vuelta": ["una", "puerto", "terminal", "hospital", "laykakota", "salcedo", "senati"]},
    {"id": "L16", "code": "L16", "name": "Combi 16 · Av. Floral ↔ Huajsapata ↔ San José Sur", "color": "#65A30D",
     "ida": ["av_floral", "bellavista", "av_latorre", "parque_pino", "huajsapata", "plaza_armas", "hospital", "san_jose"],
     "vuelta": ["san_jose", "laykakota", "mercado_union", "estadio", "mercado_bellavista", "av_floral"]},
    {"id": "L17", "code": "L17", "name": "Combi 17 · Terminal Terrestre ↔ Av. La Torre ↔ Miraflores", "color": "#C026D3",
     "ida": ["terminal", "mercado_union", "mercado_central", "av_latorre", "av_latorre_norte", "alto_puno", "miraflores"],
     "vuelta": ["miraflores", "alto_puno", "av_latorre_norte", "parque_pino", "plaza_armas", "hospital", "terminal"]},
    {"id": "L18", "code": "L18", "name": "Combi 18 · Villa del Lago ↔ Bolívar ↔ Bellavista", "color": "#DC2626",
     "ida": ["villa_del_lago", "chanu_chanu", "av_bolivar_sur", "hospital", "plaza_armas", "parque_pino", "bellavista"],
     "vuelta": ["bellavista", "estadio", "terminal", "av_bolivar_sur", "chanu_chanu", "villa_del_lago"]},
    {"id": "L19", "code": "L19", "name": "Combi 19 · Barrio Rinconada ↔ Terminal ↔ Alto Puno", "color": "#0EA5E9",
     "ida": ["rinconada", "salcedo", "av_costanera_sur", "terminal", "estadio", "mercado_bellavista", "av_latorre_norte", "alto_puno"],
     "vuelta": ["alto_puno", "av_latorre_norte", "mercado_central", "mercado_union", "terminal", "av_costanera_sur", "salcedo", "rinconada"]},
    {"id": "L20", "code": "L20", "name": "Combi 20 · Cancharani ↔ Centro Histórico ↔ UNA Puno", "color": "#0F766E",
     "ida": ["cancharani", "san_jose", "laykakota", "plaza_armas", "parque_pino", "bellavista", "una"],
     "vuelta": ["una", "vallecito", "estadio", "mercado_union", "laykakota", "san_jose", "cancharani"]},
]


def normalize_text(text: str) -> str:
    """Limpia tildes, puntuación y normaliza prefijos viales de Puno."""
    text = unicodedata.normalize("NFKD", text or "")
    text = "".join(ch for ch in text if not unicodedata.combining(ch)).lower()
    text = re.sub(r"\bjiron\b|\bjr\.?\b", "jr", text)
    text = re.sub(r"\bavenida\b|\bav\.?\b", "av", text)
    text = re.sub(r"\bpasaje\b|\bpsj\.?\b", "psj", text)
    text = re.sub(r"\besquina\b|\besq\.?\b", "esq", text)
    text = re.sub(r"[^a-z0-9\s]", " ", text)
    return re.sub(r"\s+", " ", text).strip()


def haversine_m(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    r = 6371000.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lng2 - lng1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def polyline_distance_m(coords: List[List[float]]) -> float:
    total = 0.0
    for i in range(len(coords) - 1):
        total += haversine_m(coords[i][0], coords[i][1], coords[i + 1][0], coords[i + 1][1])
    return total


def load_cache() -> Dict[str, Any]:
    if CACHE_PATH.exists():
        return json.loads(CACHE_PATH.read_text(encoding="utf-8"))
    return {}


def save_cache(cache: Dict[str, Any]) -> None:
    CACHE_PATH.write_text(json.dumps(cache, ensure_ascii=False), encoding="utf-8")


def fetch_osrm_route(waypoints: List[str], cache: Dict[str, Any]) -> Dict[str, Any]:
    key = "->".join(waypoints)
    if key in cache:
        return cache[key]

    coord_str = ";".join(f"{ANCHORS[w]['lng']},{ANCHORS[w]['lat']}" for w in waypoints)
    url = (
        f"https://router.project-osrm.org/route/v1/driving/{coord_str}"
        "?overview=full&geometries=geojson&steps=true&annotations=nodes"
    )
    for attempt in range(4):
        try:
            resp = requests.get(url, timeout=15, headers={"User-Agent": "PunoRutaViva-UNAP/1.0"})
            if resp.status_code == 200:
                data = resp.json()
                if data.get("code") == "Ok" and data.get("routes"):
                    cache[key] = data["routes"][0]
                    save_cache(cache)
                    return cache[key]
        except Exception:
            pass
        time.sleep(0.8 * (attempt + 1))
    raise RuntimeError(f"No se pudo obtener ruta OSRM para {key}")


def nearest_anchor_info(lat: float, lng: float) -> Tuple[Optional[str], float]:
    best_id, best_dist = None, 1e9
    for aid, info in ANCHORS.items():
        d = haversine_m(lat, lng, info["lat"], info["lng"])
        if d < best_dist:
            best_id, best_dist = aid, d
    return best_id, best_dist


def extract_route_corners_and_geometry(route: Dict[str, Any]) -> Tuple[List[Dict[str, Any]], List[List[float]]]:
    """Convierte OSRM GeoJSON [lng, lat] a Leaflet [lat, lng] y extrae cada esquina real."""
    raw_coords_lnglat = route["geometry"]["coordinates"]
    # Conversión explícita GeoJSON [lng, lat] -> Leaflet [lat, lng]
    full_coords: List[List[float]] = [[round(c[1], 6), round(c[0], 6)] for c in raw_coords_lnglat]

    # Extraer nodos OSM aproximados de las anotaciones
    all_osm_nodes: List[int] = []
    raw_corners: List[Dict[str, Any]] = []
    prev_street = ""

    for leg in route["legs"]:
        leg_nodes = leg.get("annotation", {}).get("nodes", [])
        all_osm_nodes.extend(leg_nodes)
        for step in leg["steps"]:
            street = (step.get("name") or "").strip() or "Vía urbana Puno"
            intersections = step.get("intersections", [])
            for idx, inter in enumerate(intersections):
                loc = inter["location"]  # [lng, lat]
                lat, lng = round(loc[1], 6), round(loc[0], 6)
                if not (
                    PUNO_BOUNDS["south"] <= lat <= PUNO_BOUNDS["north"]
                    and PUNO_BOUNDS["west"] <= lng <= PUNO_BOUNDS["east"]
                ):
                    continue
                if idx == 0 and prev_street and prev_street != street and "Vía urbana" not in prev_street and "Vía urbana" not in street:
                    corner_name = f"Esq. {prev_street} con {street}"
                else:
                    corner_name = f"{street} (esquina)"
                raw_corners.append({
                    "lat": lat,
                    "lng": lng,
                    "street": street,
                    "prev_street": prev_street,
                    "label_hint": corner_name,
                })
            if street:
                prev_street = street

    # Alinear cada esquina de forma monótona a un índice de full_coords para cortar sub-polilíneas exactas
    aligned: List[Dict[str, Any]] = []
    search_start = 0
    n_pts = len(full_coords)
    for rc in raw_corners:
        best_idx = search_start
        best_d = 1e9
        # Buscar hacia adelante en ventana para preservar orden secuencial exacto
        limit = min(n_pts, search_start + 45)
        for i in range(search_start, limit):
            d = haversine_m(rc["lat"], rc["lng"], full_coords[i][0], full_coords[i][1])
            if d < best_d:
                best_d = d
                best_idx = i
        if best_d > 40 and search_start < n_pts:
            # Búsqueda global hacia adelante si hubo un salto grande
            for i in range(search_start, n_pts):
                d = haversine_m(rc["lat"], rc["lng"], full_coords[i][0], full_coords[i][1])
                if d < best_d:
                    best_d = d
                    best_idx = i

        if aligned and best_idx <= aligned[-1]["pt_idx"]:
            continue
        if aligned and haversine_m(aligned[-1]["lat"], aligned[-1]["lng"], rc["lat"], rc["lng"]) < 45:
            continue

        osm_id = all_osm_nodes[min(best_idx, len(all_osm_nodes) - 1)] if all_osm_nodes else (900000000 + best_idx)
        aligned.append({
            **rc,
            "pt_idx": best_idx,
            "lat": full_coords[best_idx][0],
            "lng": full_coords[best_idx][1],
            "osm_node_id": str(osm_id),
        })
        search_start = best_idx

    # Asegurar que inicio y fin estén incluidos
    if aligned and aligned[0]["pt_idx"] > 0:
        first = full_coords[0]
        aligned.insert(0, {
            "lat": first[0],
            "lng": first[1],
            "street": aligned[0]["street"],
            "prev_street": "",
            "label_hint": f"Inicio {aligned[0]['street']}",
            "pt_idx": 0,
            "osm_node_id": str(all_osm_nodes[0] if all_osm_nodes else 900000000),
        })
    if aligned and aligned[-1]["pt_idx"] < n_pts - 1:
        last = full_coords[-1]
        aligned.append({
            "lat": last[0],
            "lng": last[1],
            "street": aligned[-1]["street"],
            "prev_street": aligned[-1]["street"],
            "label_hint": f"Fin {aligned[-1]['street']}",
            "pt_idx": n_pts - 1,
            "osm_node_id": str(all_osm_nodes[-1] if all_osm_nodes else 900999999),
        })

    return aligned, full_coords


def build():
    cache = load_cache()
    corners_registry: List[Dict[str, Any]] = []

    def register_corner(raw: Dict[str, Any]) -> str:
        # Clúster espacial <= 26 m: esquinas compartidas entre líneas habilitan trasbordos reales
        for existing in corners_registry:
            if haversine_m(existing["lat"], existing["lng"], raw["lat"], raw["lng"]) <= 26.0:
                if raw["street"] and raw["street"] not in existing["streets"]:
                    existing["streets"].append(raw["street"])
                    if not existing["is_landmark"] and len(existing["streets"]) >= 2:
                        existing["label"] = f"Esq. {existing['streets'][0]} con {existing['streets'][1]}"
                return existing["id"]

        anchor_id, anchor_dist = nearest_anchor_info(raw["lat"], raw["lng"])
        is_landmark = anchor_id is not None and anchor_dist <= 85.0
        zone = ANCHORS[anchor_id]["zone"] if anchor_id and anchor_dist <= 450.0 else "Puno Urbano"
        if is_landmark:
            label = ANCHORS[anchor_id]["label"]
            aliases = list(ANCHORS[anchor_id]["aliases"])
        else:
            label = raw["label_hint"]
            if zone != "Puno Urbano" and zone.split("/")[0].strip() not in label:
                label = f"{label} · {zone.split('/')[0].strip()}"
            aliases = []

        cid = f"c{len(corners_registry) + 1:04d}"
        corners_registry.append({
            "id": cid,
            "osm_node_id": raw["osm_node_id"],
            "label": label,
            "zone": zone,
            "lat": raw["lat"],
            "lng": raw["lng"],
            "is_landmark": is_landmark,
            "streets": [raw["street"]] if raw["street"] else [],
            "aliases": aliases,
        })
        return cid

    built_lines: List[Dict[str, Any]] = []

    for spec in LINE_SPECS:
        directions_obj: Dict[str, Any] = {}
        for direction_key, wp_key in (("ida", "ida"), ("vuelta", "vuelta")):
            route = fetch_osrm_route(spec[wp_key], cache)
            raw_corners, full_coords = extract_route_corners_and_geometry(route)

            corner_ids: List[str] = []
            pt_indices: List[int] = []
            for rc in raw_corners:
                cid = register_corner(rc)
                if corner_ids and corner_ids[-1] == cid:
                    continue
                corner_ids.append(cid)
                pt_indices.append(rc["pt_idx"])

            segments: List[Dict[str, Any]] = []
            for idx in range(len(corner_ids) - 1):
                c_from = corner_ids[idx]
                c_to = corner_ids[idx + 1]
                p0, p1 = pt_indices[idx], pt_indices[idx + 1]
                seg_geom = full_coords[p0 : p1 + 1]
                if len(seg_geom) < 2:
                    c_from_obj = next(x for x in corners_registry if x["id"] == c_from)
                    c_to_obj = next(x for x in corners_registry if x["id"] == c_to)
                    seg_geom = [[c_from_obj["lat"], c_from_obj["lng"]], [c_to_obj["lat"], c_to_obj["lng"]]]
                dist_m = round(polyline_distance_m(seg_geom), 1)
                # Velocidad urbana promedio combi Puno ~20 km/h (333 m/min) + 0.15 min por cruce
                time_min = round(max(0.35, dist_m / 333.0 + 0.15), 2)
                segments.append({
                    "from_corner_id": c_from,
                    "to_corner_id": c_to,
                    "distance_m": dist_m,
                    "time_min": time_min,
                    "geometry": seg_geom,
                })

            total_dist = round(sum(s["distance_m"] for s in segments), 1)
            total_time = round(sum(s["time_min"] for s in segments), 1)
            start_lbl = ANCHORS[spec[wp_key][0]]["label"].split("(")[0].strip()
            end_lbl = ANCHORS[spec[wp_key][-1]]["label"].split("(")[0].strip()
            directions_obj[direction_key] = {
                "route_id": f"{spec['id']}-{direction_key}",
                "route_name": f"{'Ida' if direction_key == 'ida' else 'Vuelta'}: {start_lbl} → {end_lbl}",
                "start_label": start_lbl,
                "end_label": end_lbl,
                "corner_ids": corner_ids,
                "segments": segments,
                "total_distance_m": total_dist,
                "total_time_min": total_time,
                "full_geometry": full_coords,
            }

        start_label = ANCHORS[spec["ida"][0]]["label"].split("(")[0].strip()
        end_label = ANCHORS[spec["ida"][-1]]["label"].split("(")[0].strip()
        built_lines.append({
            "id": spec["id"],
            "code": spec["code"],
            "name": spec["name"],
            "color": spec["color"],
            "endpoint_a": start_label,
            "endpoint_b": end_label,
            "corridor_summary": f"{start_label} ↔ {end_label}",
            "directions": directions_obj,
        })
        print(
            f"[OK] {spec['code']} -> Ida: {len(directions_obj['ida']['corner_ids'])} esquinas "
            f"({directions_obj['ida']['total_distance_m']} m) | "
            f"Vuelta: {len(directions_obj['vuelta']['corner_ids'])} esquinas "
            f"({directions_obj['vuelta']['total_distance_m']} m)"
        )

    # Normalizar catálogo final de esquinas e índice de búsqueda limpio
    corners_out: List[Dict[str, Any]] = []
    search_items: List[Dict[str, Any]] = []
    seen_labels: set[str] = set()

    # Primero agregar anclas principales garantizando que siempre aparezcan en el buscador
    for aid, info in ANCHORS.items():
        norm = normalize_text(" ".join([info["label"], info["zone"], *info["aliases"]]))
        search_items.append({
            "id": f"anchor_{aid}",
            "label": info["label"],
            "zone": info["zone"],
            "lat": info["lat"],
            "lng": info["lng"],
            "normalized_text": norm,
            "is_landmark": True,
        })
        seen_labels.add(normalize_text(info["label"]))

    for c in corners_registry:
        extra_text = " ".join([c["label"], c["zone"], *c["streets"], *c["aliases"]])
        norm = normalize_text(extra_text)
        corners_out.append({
            "id": c["id"],
            "osm_node_id": c["osm_node_id"],
            "label": c["label"],
            "normalized_text": norm,
            "zone": c["zone"],
            "lat": c["lat"],
            "lng": c["lng"],
            "is_landmark": c["is_landmark"],
        })
        key_lbl = normalize_text(c["label"])
        if key_lbl and key_lbl not in seen_labels:
            seen_labels.add(key_lbl)
            search_items.append({
                "id": c["id"],
                "label": c["label"],
                "zone": c["zone"],
                "lat": c["lat"],
                "lng": c["lng"],
                "normalized_text": norm,
                "is_landmark": c["is_landmark"],
            })

    OUT_NETWORK_PATH.parent.mkdir(parents=True, exist_ok=True)
    network_payload = {
        "bounds": PUNO_BOUNDS,
        "fares": FARES,
        "corners": corners_out,
        "lines": built_lines,
    }
    OUT_NETWORK_PATH.write_text(json.dumps(network_payload, ensure_ascii=False), encoding="utf-8")
    OUT_SEARCH_PATH.write_text(json.dumps(search_items, ensure_ascii=False), encoding="utf-8")
    print(
        f"\nFase 0 completa: {len(built_lines)} líneas (Ida/Vuelta), "
        f"{len(corners_out)} esquinas únicas OSM, {len(search_items)} destinos normalizados."
    )


if __name__ == "__main__":
    build()
