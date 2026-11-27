// Utilidades geográficas y acotamiento estricto al área urbana de Puno

export const PUNO_DEFAULT_BOUNDS = {
  south: -15.882,
  west: -70.056,
  north: -15.802,
  east: -69.984,
  center: [-15.8402, -70.0219],
  default_zoom: 14,
  min_zoom: 13,
  max_zoom: 18,
};

const EARTH_RADIUS_M = 6371000;

export function haversineMeters(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const p1 = toRad(lat1);
  const p2 = toRad(lat2);
  const dp = toRad(lat2 - lat1);
  const dl = toRad(lng2 - lng1);
  const a =
    Math.sin(dp / 2) ** 2 +
    Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function isInsidePunoBounds(lat, lng, bounds = PUNO_DEFAULT_BOUNDS) {
  return (
    lat >= bounds.south &&
    lat <= bounds.north &&
    lng >= bounds.west &&
    lng <= bounds.east
  );
}

export function normalizeQueryText(text) {
  return (text || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\bjiron\b|\bjr\.?\b/g, "jr")
    .replace(/\bavenida\b|\bav\.?\b/g, "av")
    .replace(/\bpasaje\b|\bpsj\.?\b/g, "psj")
    .replace(/\besquina\b|\besq\.?\b/g, "esq")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Construye un polígono inverso (mundo menos el rectángulo urbano de Puno)
 * para recortar visualmente el mapa en Leaflet a la ciudad de Puno.
 */
export function buildPunoInvertedMask(bounds = PUNO_DEFAULT_BOUNDS) {
  const outer = [
    [-85, -180],
    [-85, 180],
    [85, 180],
    [85, -180],
  ];
  const hole = [
    [bounds.south, bounds.west],
    [bounds.north, bounds.west],
    [bounds.north, bounds.east],
    [bounds.south, bounds.east],
  ];
  return [outer, hole];
}

export function findNearestCorners(lat, lng, corners, radiusM = 350, maxNearest = 12, fallbackK = 4) {
  const withDist = corners.map((corner) => ({
    corner,
    distanceM: haversineMeters(lat, lng, corner.lat, corner.lng),
  }));
  withDist.sort((a, b) => a.distanceM - b.distanceM);

  const withinRadius = withDist.filter((item) => item.distanceM <= radiusM).slice(0, maxNearest);
  if (withinRadius.length > 0) {
    return {
      candidates: withinRadius,
      usedNearestFallback: false,
      nearestDistanceM: withinRadius[0].distanceM,
    };
  }

  const fallback = withDist.slice(0, fallbackK);
  return {
    candidates: fallback,
    usedNearestFallback: true,
    nearestDistanceM: fallback[0]?.distanceM ?? 0,
  };
}
