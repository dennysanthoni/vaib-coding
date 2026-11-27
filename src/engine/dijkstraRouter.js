import { findNearestCorners, haversineMeters } from "./geo.js";

const WALK_SPEED_M_PER_MIN = 68; // Ritmo caminable realista en altura (Puno 3827 m s. n. m.)
const BOARDING_WAIT_MIN = 2.5;
const TRANSFER_WAIT_MIN = 3.5;
const WALK_ACCESS_RADIUS_M = 350;
const WALK_TRANSFER_MAX_M = 115;

class MinHeap {
  constructor() {
    this.items = [];
  }
  push(node) {
    this.items.push(node);
    this._bubbleUp(this.items.length - 1);
  }
  pop() {
    if (this.items.length === 0) return null;
    const top = this.items[0];
    const last = this.items.pop();
    if (this.items.length > 0) {
      this.items[0] = last;
      this._sinkDown(0);
    }
    return top;
  }
  get size() {
    return this.items.length;
  }
  _bubbleUp(idx) {
    while (idx > 0) {
      const parent = (idx - 1) >> 1;
      if (this.items[idx].cost >= this.items[parent].cost) break;
      [this.items[idx], this.items[parent]] = [this.items[parent], this.items[idx]];
      idx = parent;
    }
  }
  _sinkDown(idx) {
    const n = this.items.length;
    while (true) {
      let smallest = idx;
      const left = idx * 2 + 1;
      const right = left + 1;
      if (left < n && this.items[left].cost < this.items[smallest].cost) smallest = left;
      if (right < n && this.items[right].cost < this.items[smallest].cost) smallest = right;
      if (smallest === idx) break;
      [this.items[idx], this.items[smallest]] = [this.items[smallest], this.items[idx]];
      idx = smallest;
    }
  }
}

function getFareAmount(network, fareId) {
  const found = network.fares.find((f) => f.id === fareId);
  return found ? found.amount_pen : 1.0;
}

function evaluateSegmentPenalty(seg, cornerMap, activeIncidents, ignoreCitizen = false) {
  if (!activeIncidents || activeIncidents.length === 0) {
    return { blocked: false, factor: 1, incidents: [] };
  }
  const fromC = cornerMap.get(seg.from_corner_id);
  const toC = cornerMap.get(seg.to_corner_id);
  const midLat = fromC && toC ? (fromC.lat + toC.lat) / 2 : 0;
  const midLng = fromC && toC ? (fromC.lng + toC.lng) / 2 : 0;

  let factor = 1;
  let blocked = false;
  const matched = [];

  for (const inc of activeIncidents) {
    if (inc.status !== "activo") continue;
    if (ignoreCitizen && inc.trust_level !== "oficial") continue;

    const hitId = inc.target_id === seg.from_corner_id || inc.target_id === seg.to_corner_id;
    const hitFrom = fromC && haversineMeters(inc.lat, inc.lng, fromC.lat, fromC.lng) <= 70;
    const hitTo = toC && haversineMeters(inc.lat, inc.lng, toC.lat, toC.lng) <= 70;
    const hitMid = fromC && toC && haversineMeters(inc.lat, inc.lng, midLat, midLng) <= 75;

    if (hitId || hitFrom || hitTo || hitMid) {
      matched.push(inc);
      if (inc.blocked) {
        blocked = true;
      } else {
        factor = Math.max(factor, Number(inc.penalty_factor) || 1.65);
      }
    }
  }

  return { blocked, factor, incidents: matched };
}

/**
 * Ejecuta Dijkstra sobre el grafo dirigido de esquinas (Ida y Vuelta) de las 20 líneas.
 * Cualquier esquina donde pasa una ruta sirve como punto de abordaje, bajada y trasbordo.
 */
export function calculateMultimodalRoute({
  network,
  origin,
  destination,
  fareId = "universitario",
  preference = "rapida", // "rapida" | "economica"
  incidents = [],
  avoidCitizenReports = true,
}) {
  if (!network || !origin || !destination) return null;

  const cornerMap = new Map(network.corners.map((c) => [c.id, c]));
  const lineMap = new Map(network.lines.map((l) => [l.id, l]));
  const fareUnit = getFareAmount(network, fareId);
  const activeIncidents = (incidents || []).filter((i) => i.status === "activo");

  const directWalkDistM = haversineMeters(origin.lat, origin.lng, destination.lat, destination.lng);
  const directWalkMin = directWalkDistM / WALK_SPEED_M_PER_MIN;

  const originAccess = findNearestCorners(origin.lat, origin.lng, network.corners, WALK_ACCESS_RADIUS_M, 14, 4);
  const destAccess = findNearestCorners(destination.lat, destination.lng, network.corners, WALK_ACCESS_RADIUS_M, 14, 4);

  // Grafo dirigido de estados con nodos concentradores por esquina (hub:<cornerId>)
  const adj = new Map();
  const addEdge = (from, to, edge) => {
    if (!adj.has(from)) adj.set(from, []);
    adj.get(from).push({ to, ...edge });
  };

  const transferPenaltyWeight = preference === "economica" ? 1000 : 1.5;
  const boardingPenaltyWeight = preference === "economica" ? 1000 : 0;

  // 1) Caminata Origen -> esquina(s) de acceso
  for (const item of originAccess.candidates) {
    const walkMin = item.distanceM / WALK_SPEED_M_PER_MIN;
    addEdge("START", `hub:${item.corner.id}`, {
      kind: "walk_access",
      minutes: walkMin,
      weight: walkMin,
      distanceM: item.distanceM,
      fromCorner: null,
      toCorner: item.corner,
      geometry: [
        [origin.lat, origin.lng],
        [item.corner.lat, item.corner.lng],
      ],
    });
  }

  // 2) Caminata esquina(s) de salida -> Destino
  for (const item of destAccess.candidates) {
    const walkMin = item.distanceM / WALK_SPEED_M_PER_MIN;
    addEdge(`hub:${item.corner.id}`, "END", {
      kind: "walk_egress",
      minutes: walkMin,
      weight: walkMin,
      distanceM: item.distanceM,
      fromCorner: item.corner,
      toCorner: null,
      geometry: [
        [item.corner.lat, item.corner.lng],
        [destination.lat, destination.lng],
      ],
    });
  }

  // 3) Caminata directa pura si están muy cerca (< 550 m)
  if (directWalkDistM <= 550) {
    addEdge("START", "END", {
      kind: "walk_direct",
      minutes: directWalkMin,
      weight: directWalkMin,
      distanceM: directWalkDistM,
      geometry: [
        [origin.lat, origin.lng],
        [destination.lat, destination.lng],
      ],
    });
  }

  // 4) Tramos en combi (Ida y Vuelta) + abordaje/bajada en cada esquina
  const activeHubs = new Set();
  for (const line of network.lines) {
    for (const direction of ["ida", "vuelta"]) {
      const dirData = line.directions[direction];
      if (!dirData || !dirData.corner_ids.length) continue;

      for (const cid of dirData.corner_ids) {
        activeHubs.add(cid);
        const rideNode = `ride:${cid}:${line.id}:${direction}`;
        const hubNode = `hub:${cid}`;

        // Subir a esta combi en esta esquina (si viene de START solo espera inicial; trasbordo suma espera)
        addEdge(hubNode, rideNode, {
          kind: "board",
          lineId: line.id,
          direction,
          cornerId: cid,
          minutes: BOARDING_WAIT_MIN,
          weight: BOARDING_WAIT_MIN + boardingPenaltyWeight,
          distanceM: 0,
        });

        // Bajar de esta combi en esta esquina (permite llegar a END o trasbordar en hub)
        addEdge(rideNode, hubNode, {
          kind: "alight",
          lineId: line.id,
          direction,
          cornerId: cid,
          minutes: 0.4,
          weight: 0.4 + transferPenaltyWeight * 0.01,
          distanceM: 0,
        });
      }

      for (const seg of dirData.segments) {
        const fromRide = `ride:${seg.from_corner_id}:${line.id}:${direction}`;
        const toRide = `ride:${seg.to_corner_id}:${line.id}:${direction}`;
        const evalInc = evaluateSegmentPenalty(seg, cornerMap, activeIncidents, !avoidCitizenReports);
        if (evalInc.blocked) continue;

        const effectiveMin = seg.time_min * evalInc.factor;
        addEdge(fromRide, toRide, {
          kind: "ride",
          lineId: line.id,
          direction,
          fromCornerId: seg.from_corner_id,
          toCornerId: seg.to_corner_id,
          minutes: effectiveMin,
          baseMinutes: seg.time_min,
          weight: effectiveMin,
          distanceM: seg.distance_m,
          geometry: seg.geometry,
          affectedBy: evalInc.incidents,
        });
      }
    }
  }

  // 5) Trasbordo a pie entre esquinas cercanas (ej. calles paralelas de un solo sentido en centro)
  const hubCorners = Array.from(activeHubs).map((id) => cornerMap.get(id)).filter(Boolean);
  for (let i = 0; i < hubCorners.length; i++) {
    for (let j = i + 1; j < hubCorners.length; j++) {
      const a = hubCorners[i];
      const b = hubCorners[j];
      if (Math.abs(a.lat - b.lat) > 0.0012 || Math.abs(a.lng - b.lng) > 0.0012) continue;
      const dist = haversineMeters(a.lat, a.lng, b.lat, b.lng);
      if (dist <= WALK_TRANSFER_MAX_M) {
        const walkMin = dist / WALK_SPEED_M_PER_MIN + (TRANSFER_WAIT_MIN - BOARDING_WAIT_MIN);
        const geomAB = [[a.lat, a.lng], [b.lat, b.lng]];
        const geomBA = [[b.lat, b.lng], [a.lat, a.lng]];
        addEdge(`hub:${a.id}`, `hub:${b.id}`, {
          kind: "walk_transfer",
          minutes: walkMin,
          weight: walkMin,
          distanceM: dist,
          fromCorner: a,
          toCorner: b,
          geometry: geomAB,
        });
        addEdge(`hub:${b.id}`, `hub:${a.id}`, {
          kind: "walk_transfer",
          minutes: walkMin,
          weight: walkMin,
          distanceM: dist,
          fromCorner: b,
          toCorner: a,
          geometry: geomBA,
        });
      }
    }
  }

  // Ejecutar Dijkstra
  const distCost = new Map([["START", 0]]);
  const prevEdge = new Map();
  const visited = new Set();
  const heap = new MinHeap();
  heap.push({ node: "START", cost: 0 });

  while (heap.size > 0) {
    const curr = heap.pop();
    if (!curr || visited.has(curr.node)) continue;
    visited.add(curr.node);
    if (curr.node === "END") break;

    const neighbors = adj.get(curr.node) || [];
    for (const edge of neighbors) {
      if (visited.has(edge.to)) continue;
      const nextCost = curr.cost + edge.weight;
      if (nextCost < (distCost.get(edge.to) ?? Infinity)) {
        distCost.set(edge.to, nextCost);
        prevEdge.set(edge.to, { from: curr.node, edge });
        heap.push({ node: edge.to, cost: nextCost });
      }
    }
  }

  if (!prevEdge.has("END")) {
    return {
      found: false,
      origin,
      destination,
      reason: "Las alertas viales activas bloquean temporalmente todas las salidas hacia este destino.",
      usedNearestFallbackOrigin: originAccess.usedNearestFallback,
      usedNearestFallbackDest: destAccess.usedNearestFallback,
    };
  }

  // Reconstruir camino
  const rawEdges = [];
  let cursor = "END";
  while (cursor !== "START") {
    const step = prevEdge.get(cursor);
    if (!step) break;
    rawEdges.push(step.edge);
    cursor = step.from;
  }
  rawEdges.reverse();

  // Agrupar tramos continuos de cada combi en pasos legibles
  const legs = [];
  let currentRide = null;
  let totalMinutes = 0;
  let totalDistanceM = 0;
  let boardings = 0;
  const affectedIncidentIds = new Set();

  for (const edge of rawEdges) {
    totalMinutes += edge.minutes;
    totalDistanceM += edge.distanceM || 0;

    if (edge.kind === "walk_access" || edge.kind === "walk_egress" || edge.kind === "walk_transfer" || edge.kind === "walk_direct") {
      if (currentRide) {
        legs.push(currentRide);
        currentRide = null;
      }
      if (edge.distanceM >= 15 || edge.kind === "walk_direct") {
        legs.push({
          type: "walk",
          walkKind: edge.kind,
          distanceM: Math.round(edge.distanceM),
          minutes: Number(edge.minutes.toFixed(1)),
          fromLabel: edge.fromCorner ? edge.fromCorner.label : origin.label || "Tu ubicación",
          toLabel: edge.toCorner ? edge.toCorner.label : destination.label || "Destino",
          geometry: edge.geometry,
        });
      }
    } else if (edge.kind === "board") {
      // Nuevo abordaje
      if (currentRide) {
        legs.push(currentRide);
      }
      boardings += 1;
      const lineObj = lineMap.get(edge.lineId);
      const dirObj = lineObj?.directions?.[edge.direction];
      const startCorner = cornerMap.get(edge.cornerId);
      currentRide = {
        type: "combi",
        lineId: edge.lineId,
        routeId: dirObj?.route_id || `${edge.lineId}-${edge.direction}`,
        routeName: dirObj?.route_name || `${edge.direction.toUpperCase()}`,
        lineCode: lineObj?.code || edge.lineId,
        lineName: lineObj?.name || edge.lineId,
        color: lineObj?.color || "#2563EB",
        direction: edge.direction,
        boardCorner: startCorner,
        alightCorner: startCorner,
        cornersCount: 1,
        distanceM: 0,
        minutes: edge.minutes,
        farePen: fareUnit,
        geometry: [],
      };
    } else if (edge.kind === "ride" && currentRide) {
      currentRide.alightCorner = cornerMap.get(edge.toCornerId) || currentRide.alightCorner;
      currentRide.cornersCount += 1;
      currentRide.distanceM += edge.distanceM;
      currentRide.minutes += edge.minutes;
      for (const inc of edge.affectedBy || []) {
        affectedIncidentIds.add(inc.id);
      }
      if (edge.geometry && edge.geometry.length) {
        if (currentRide.geometry.length === 0) {
          currentRide.geometry.push(...edge.geometry);
        } else {
          currentRide.geometry.push(...edge.geometry.slice(1));
        }
      }
    } else if (edge.kind === "alight" && currentRide) {
      currentRide.minutes += edge.minutes;
      legs.push(currentRide);
      currentRide = null;
    }
  }
  if (currentRide) legs.push(currentRide);

  const validCombiLegs = legs.filter((l) => l.type === "combi" && l.geometry.length >= 2);
  const normalizedLegs = legs.filter((l) => l.type === "walk" || (l.type === "combi" && l.geometry.length >= 2));

  // Recalcular pasajes según tramos reales de combi recorridos
  const actualBoardings = validCombiLegs.length;
  const totalFarePen = Number((actualBoardings * fareUnit).toFixed(2));

  return {
    found: true,
    origin,
    destination,
    fareId,
    fareUnit,
    boardings: actualBoardings,
    transfers: Math.max(0, actualBoardings - 1),
    totalFarePen,
    totalMinutes: Math.max(1, Math.round(totalMinutes)),
    totalDistanceM: Math.round(totalDistanceM),
    legs: normalizedLegs.map((leg) =>
      leg.type === "combi"
        ? {
            ...leg,
            distanceM: Math.round(leg.distanceM),
            minutes: Math.max(1, Math.round(leg.minutes)),
          }
        : leg
    ),
    usedNearestFallbackOrigin: originAccess.usedNearestFallback,
    usedNearestFallbackDest: destAccess.usedNearestFallback,
    originNearestCornerDistM: Math.round(originAccess.nearestDistanceM),
    destNearestCornerDistM: Math.round(destAccess.nearestDistanceM),
    affectedIncidentCount: affectedIncidentIds.size,
  };
}

/**
 * Evalúa cuánto demoraría la ruta original (sin incidencias) bajo las incidencias actuales
 * para calcular minutos ahorrados reales por desvío.
 */
export function estimateTimeSavedByDetour({ network, origin, destination, fareId, preference, incidents }) {
  const activeIncidents = (incidents || []).filter((i) => i.status === "activo");
  if (!network || !origin || !destination || activeIncidents.length === 0) {
    return 0;
  }

  const baselineRoute = calculateMultimodalRoute({
    network,
    origin,
    destination,
    fareId,
    preference,
    incidents: [],
  });
  const currentRoute = calculateMultimodalRoute({
    network,
    origin,
    destination,
    fareId,
    preference,
    incidents: activeIncidents,
    avoidCitizenReports: true,
  });

  if (!baselineRoute?.found || !currentRoute?.found) return 0;

  // Medir cuánto tiempo extra sufriría la ruta base si atravesara las incidencias actuales
  const cornerMap = new Map(network.corners.map((c) => [c.id, c]));
  let delayedBaselineMin = 0;
  let baselineHitBlocked = false;

  for (const leg of baselineRoute.legs) {
    if (leg.type === "walk") {
      delayedBaselineMin += leg.minutes;
      continue;
    }
    const lineObj = network.lines.find((l) => l.id === leg.lineId);
    const dirObj = lineObj?.directions?.[leg.direction];
    if (!dirObj) {
      delayedBaselineMin += leg.minutes;
      continue;
    }
    const startIdx = dirObj.corner_ids.indexOf(leg.boardCorner?.id);
    const endIdx = dirObj.corner_ids.indexOf(leg.alightCorner?.id);
    if (startIdx === -1 || endIdx === -1 || endIdx <= startIdx) {
      delayedBaselineMin += leg.minutes;
      continue;
    }
    let legTime = 2.9; // espera + bajada
    for (let idx = startIdx; idx < endIdx; idx++) {
      const seg = dirObj.segments[idx];
      const evalInc = evaluateSegmentPenalty(seg, cornerMap, activeIncidents, false);
      if (evalInc.blocked) {
        baselineHitBlocked = true;
        legTime += seg.time_min * 5.0; // penalización equivalente por vuelta/espera ante bloqueo
      } else {
        legTime += seg.time_min * evalInc.factor;
      }
    }
    delayedBaselineMin += legTime;
  }

  if (!baselineHitBlocked && Math.abs(delayedBaselineMin - baselineRoute.totalMinutes) < 1) {
    return 0;
  }
  return Math.max(0, Math.round(delayedBaselineMin - currentRoute.totalMinutes));
}
