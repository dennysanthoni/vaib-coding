import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { calculateMultimodalRoute, estimateTimeSavedByDetour } from "../src/engine/dijkstraRouter.js";
import { computeUrbanKpis } from "../src/engine/kpiCalculator.js";
import { isInsidePunoBounds, normalizeQueryText } from "../src/engine/geo.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const network = JSON.parse(
  fs.readFileSync(path.join(__dirname, "../src/data/puno_network.json"), "utf8")
);

// 1. Verificar 20 entidades Combi -> 40 rutas (Ida/Vuelta) y coordenadas dentro de Puno
assert.equal(network.lines.length, 20, "Debe haber 20 combis simuladas");
for (const line of network.lines) {
  assert.ok(line.directions.ida?.route_id, `${line.id} debe tener ruta ida`);
  assert.ok(line.directions.vuelta?.route_id, `${line.id} debe tener ruta vuelta`);
}
for (const corner of network.corners) {
  assert.ok(isInsidePunoBounds(corner.lat, corner.lng, network.bounds), `Esquina fuera de Puno: ${corner.id}`);
}

// 1b. Verificar modelo San José <-> Barrio La Rinconada en L01 (Ida y Vuelta)
const sanJose = { lat: -15.860778, lng: -70.018154, label: "Barrio San José (Sur)" };
const rinconada = { lat: -15.8684, lng: -69.9973, label: "Barrio La Rinconada" };
const l01IdaRoute = calculateMultimodalRoute({
  network,
  origin: sanJose,
  destination: rinconada,
  fareId: "universitario",
  preference: "economica",
});
assert.ok(l01IdaRoute.found && l01IdaRoute.boardings === 1, "San José -> Rinconada directo en 1 combi");
const l01VueltaRoute = calculateMultimodalRoute({
  network,
  origin: rinconada,
  destination: sanJose,
  fareId: "universitario",
  preference: "economica",
});
assert.ok(l01VueltaRoute.found && l01VueltaRoute.boardings === 1, "Rinconada -> San José directo en 1 combi (vuelta)");

// 2. Ruta directa con tarifas fijas (sin costo por tramo)
const una = { lat: -15.8242768, lng: -70.0161264, label: "UNA Puno" };
const plaza = { lat: -15.8408816, lng: -70.0276772, label: "Plaza de Armas" };
const salcedo = { lat: -15.8687992, lng: -69.9986595, label: "Salcedo" };

const routeUniv = calculateMultimodalRoute({
  network,
  origin: una,
  destination: plaza,
  fareId: "universitario",
  preference: "economica",
});
assert.ok(routeUniv.found, "Debe encontrar ruta UNA -> Plaza");
assert.equal(routeUniv.boardings, 1, "Debe ser ruta directa de 1 sola combi");
assert.equal(routeUniv.totalFarePen, 1.0, "Tarifa universitaria fija S/ 1.00");

const routeAdult = calculateMultimodalRoute({
  network,
  origin: una,
  destination: plaza,
  fareId: "adulto",
  preference: "economica",
});
assert.equal(routeAdult.totalFarePen, 1.5, "Tarifa adulto fija S/ 1.50");

const routeSchool = calculateMultimodalRoute({
  network,
  origin: una,
  destination: plaza,
  fareId: "escolar",
  preference: "economica",
});
assert.equal(routeSchool.totalFarePen, 0.5, "Tarifa escolar fija S/ 0.50");

// 3. Fallback a esquina más cercana cuando no hay combi dentro de 350 m
const remotePoint = { lat: -15.8035, lng: -70.048, label: "Zona alta alejada" };
const remoteRoute = calculateMultimodalRoute({
  network,
  origin: remotePoint,
  destination: salcedo,
  fareId: "adulto",
  preference: "rapida",
});
assert.ok(remoteRoute.found, "Debe enlazar con la esquina más cercana sin fallar");
assert.equal(remoteRoute.usedNearestFallbackOrigin, true, "Debe activar indicador de fallback cercano");

// 4. Bloqueo oficial en una esquina usada por la ruta fuerza desvío o recálculo
const firstCombi = routeUniv.legs.find((l) => l.type === "combi");
const lineObj = network.lines.find((l) => l.id === firstCombi.lineId);
const midSeq = Math.floor(lineObj.directions[firstCombi.direction].corner_ids.length / 2);
const blockedCornerId = lineObj.directions[firstCombi.direction].corner_ids[midSeq];
const blockedCorner = network.corners.find((c) => c.id === blockedCornerId);

const incidents = [
  {
    id: "inc-test-1",
    title: "Cierre oficial de prueba",
    trust_level: "oficial",
    status: "activo",
    target_type: "corner",
    target_id: blockedCorner.id,
    target_label: blockedCorner.label,
    lat: blockedCorner.lat,
    lng: blockedCorner.lng,
    penalty_factor: 999,
    blocked: true,
  },
];

const rerouted = calculateMultimodalRoute({
  network,
  origin: una,
  destination: plaza,
  fareId: "universitario",
  preference: "rapida",
  incidents,
});
assert.ok(rerouted.found, "Debe encontrar ruta alterna cuando se bloquea un corredor");

const savedMin = estimateTimeSavedByDetour({
  network,
  origin: una,
  destination: plaza,
  fareId: "universitario",
  preference: "rapida",
  incidents,
});
const kpis = computeUrbanKpis(incidents, savedMin);
assert.equal(kpis.officialCount, 1);
assert.equal(kpis.citizenCount, 0);
assert.equal(kpis.statusLabel, "Moderado");

// 5. Normalización de texto para búsqueda de destino
assert.equal(normalizeQueryText("Jirón Simón Bolívar / Av. El Sol"), "jr simon bolivar av el sol");

console.log("ALL ENGINE TESTS PASSED:", {
  lines: network.lines.length,
  corners: network.corners.length,
  unaToPlazaMin: routeUniv.totalMinutes,
  unaToPlazaFareUniv: routeUniv.totalFarePen,
  remoteFallbackWalkM: remoteRoute.originNearestCornerDistM,
  savedMinWithDetour: savedMin,
});
