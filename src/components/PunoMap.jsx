import { useEffect, useRef } from "react";
import L from "leaflet";
import { buildPunoInvertedMask, PUNO_DEFAULT_BOUNDS } from "../engine/geo";

function makePinIcon(color, label) {
  return L.divIcon({
    className: "custom-puno-pin",
    html: `<div style="display:flex;align-items:center;gap:4px;background:${color};color:#fff;padding:4px 8px;border-radius:9999px;font-size:11px;font-weight:700;border:2px solid #fff;box-shadow:0 4px 12px rgba(0,0,0,0.35);white-space:nowrap;">${label}</div>`,
    iconSize: [0, 0],
    iconAnchor: [14, 14],
  });
}

function makeCornerIcon(color) {
  return L.divIcon({
    className: "custom-corner-dot",
    html: `<div style="width:10px;height:10px;border-radius:9999px;background:${color};border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,0.45);"></div>`,
    iconSize: [10, 10],
    iconAnchor: [5, 5],
  });
}

export default function PunoMap({
  network,
  selectedLineIds,
  directionFilter, // "ida" | "vuelta" | "ambos"
  origin,
  destination,
  routeResult,
  incidents,
  pickMode, // null | "origin" | "destination" | "incident"
  onMapPick,
  showLandmarks = true,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layersRef = useRef({
    mask: null,
    lines: null,
    route: null,
    markers: null,
    incidents: null,
  });

  // Inicializar Leaflet acotado y recortado exclusivamente a la ciudad de Puno
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const b = network?.bounds || PUNO_DEFAULT_BOUNDS;
    const maxBounds = L.latLngBounds([b.south, b.west], [b.north, b.east]);

    const map = L.map(containerRef.current, {
      center: b.center,
      zoom: b.default_zoom || 14,
      minZoom: b.min_zoom || 13,
      maxZoom: b.max_zoom || 18,
      maxBounds,
      maxBoundsViscosity: 1.0,
      zoomControl: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors · Ciudad de Puno",
      maxZoom: 19,
      bounds: maxBounds,
    }).addTo(map);

    // Máscara poligonal invertida + borde urbano para recortar visualmente solo Puno
    const maskGroup = L.layerGroup().addTo(map);
    L.polygon(buildPunoInvertedMask(b), {
      color: "#0ea5e9",
      weight: 2,
      dashArray: "6, 6",
      fillColor: "#020617",
      fillOpacity: 0.72,
      interactive: false,
    }).addTo(maskGroup);

    layersRef.current = {
      mask: maskGroup,
      lines: L.layerGroup().addTo(map),
      route: L.layerGroup().addTo(map),
      markers: L.layerGroup().addTo(map),
      incidents: L.layerGroup().addTo(map),
    };

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [network]);

  // Manejar clic en el mapa para fijar Origen, Destino o Incidencia
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const container = map.getContainer();
    container.style.cursor = pickMode ? "crosshair" : "grab";

    const handleClick = (e) => {
      if (!pickMode || !onMapPick) return;
      const b = network?.bounds || PUNO_DEFAULT_BOUNDS;
      const lat = Number(e.latlng.lat.toFixed(6));
      const lng = Number(e.latlng.lng.toFixed(6));
      if (lat < b.south || lat > b.north || lng < b.west || lng > b.east) return;
      onMapPick(pickMode, { lat, lng });
    };

    map.on("click", handleClick);
    return () => {
      map.off("click", handleClick);
    };
  }, [pickMode, onMapPick, network]);

  // Renderizar las 20 rutas simuladas alineadas a OSM (Ida / Vuelta)
  useEffect(() => {
    const group = layersRef.current.lines;
    if (!group || !network) return;
    group.clearLayers();

    const activeIds = new Set(selectedLineIds || []);
    const hasFilter = activeIds.size > 0;
    const dirs = directionFilter === "ambos" ? ["ida", "vuelta"] : [directionFilter || "ida"];

    // Mapear líneas que cruzan cada esquina para popups informativos
    const cornerLinesMap = new Map();
    for (const line of network.lines) {
      for (const dir of ["ida", "vuelta"]) {
        for (const cid of line.directions[dir]?.corner_ids || []) {
          if (!cornerLinesMap.has(cid)) cornerLinesMap.set(cid, []);
          cornerLinesMap.get(cid).push(`${line.code} (${dir.toUpperCase()})`);
        }
      }
    }

    for (const line of network.lines) {
      const isSelected = !hasFilter || activeIds.has(line.id);
      if (!isSelected && routeResult?.found) continue;

      for (const dir of dirs) {
        const dirObj = line.directions[dir];
        if (!dirObj?.full_geometry?.length) continue;

        const poly = L.polyline(dirObj.full_geometry, {
          color: line.color,
          weight: hasFilter && isSelected ? 4 : 2.2,
          opacity: routeResult?.found ? 0.25 : isSelected ? 0.78 : 0.16,
          dashArray: dir === "vuelta" ? "7, 5" : undefined,
        });

        poly.bindTooltip(
          `<strong>${line.name}</strong><br/>${dirObj.route_name || `Sentido: ${dir.toUpperCase()}`} · ${dirObj.corner_ids.length} esquinas`,
          { sticky: true }
        );
        poly.addTo(group);

        // Si el usuario filtró combis específicas, mostrar extremos (inicio y fin de ruta)
        if (hasFilter && isSelected && dirObj.full_geometry.length >= 2) {
          const startPt = dirObj.full_geometry[0];
          const endPt = dirObj.full_geometry[dirObj.full_geometry.length - 1];
          L.circleMarker(startPt, {
            radius: 6,
            color: "#ffffff",
            weight: 2,
            fillColor: line.color,
            fillOpacity: 1,
          })
            .bindTooltip(`Inicio ${dir.toUpperCase()} (${line.code}): ${dirObj.start_label}`)
            .addTo(group);
          L.circleMarker(endPt, {
            radius: 6,
            color: "#0f172a",
            weight: 2,
            fillColor: "#facc15",
            fillOpacity: 1,
          })
            .bindTooltip(`Fin ${dir.toUpperCase()} (${line.code}): ${dirObj.end_label}`)
            .addTo(group);
        }
      }
    }

    // Mostrar puntos de referencia clave + esquinas relevantes para inspección
    if (showLandmarks) {
      for (const corner of network.corners) {
        if (!corner.is_landmark) continue;
        const linesHere = cornerLinesMap.get(corner.id) || [];
        const marker = L.circleMarker([corner.lat, corner.lng], {
          radius: 5,
          color: "#ffffff",
          weight: 1.5,
          fillColor: "#0ea5e9",
          fillOpacity: 0.9,
        });
        marker.bindPopup(
          `<div style="min-width:190px;color:#0f172a">
            <div style="font-weight:700;font-size:13px">${corner.label}</div>
            <div style="font-size:11px;color:#475569;margin-bottom:4px">Zona: ${corner.zone} · Cualquier esquina aquí es paradero</div>
            <div style="font-size:11px"><b>Pasan:</b> ${linesHere.slice(0, 8).join(", ")}${linesHere.length > 8 ? ` (+${linesHere.length - 8})` : ""}</div>
          </div>`
        );
        marker.addTo(group);
      }
    }
  }, [network, selectedLineIds, directionFilter, routeResult, showLandmarks]);

  // Renderizar ruta multimodal calculada por Dijkstra
  useEffect(() => {
    const group = layersRef.current.route;
    const map = mapRef.current;
    if (!group || !map) return;
    group.clearLayers();

    if (!routeResult?.found) return;

    const allCoords = [];
    for (const leg of routeResult.legs) {
      if (!leg.geometry || leg.geometry.length < 2) continue;
      allCoords.push(...leg.geometry);

      if (leg.type === "walk") {
        L.polyline(leg.geometry, {
          color: "#38bdf8",
          weight: 4,
          opacity: 0.95,
          dashArray: "6, 8",
        })
          .bindTooltip(`Caminata: ${leg.distanceM} m (${leg.minutes} min)`)
          .addTo(group);
      } else if (leg.type === "combi") {
        // Halo blanco debajo para destacar sobre las calles OSM
        L.polyline(leg.geometry, {
          color: "#ffffff",
          weight: 9,
          opacity: 0.85,
        }).addTo(group);

        L.polyline(leg.geometry, {
          color: leg.color,
          weight: 6,
          opacity: 1,
        })
          .bindTooltip(
            `<b>${leg.lineName}</b> (${leg.direction.toUpperCase()})<br/>Sube: ${leg.boardCorner?.label}<br/>Baja: ${leg.alightCorner?.label}`
          )
          .addTo(group);

        if (leg.boardCorner) {
          L.marker([leg.boardCorner.lat, leg.boardCorner.lng], {
            icon: makeCornerIcon(leg.color),
          })
            .bindPopup(`<b>Subir aquí (${leg.lineCode} · ${leg.direction.toUpperCase()})</b><br/>${leg.boardCorner.label}`)
            .addTo(group);
        }
        if (leg.alightCorner) {
          L.marker([leg.alightCorner.lat, leg.alightCorner.lng], {
            icon: makeCornerIcon("#0f172a"),
          })
            .bindPopup(`<b>Bajar en esta esquina</b><br/>${leg.alightCorner.label}`)
            .addTo(group);
        }
      }
    }

    if (allCoords.length >= 2) {
      map.fitBounds(L.latLngBounds(allCoords), { padding: [42, 42], maxZoom: 16 });
    }
  }, [routeResult]);

  // Renderizar pines Origen / Destino
  useEffect(() => {
    const group = layersRef.current.markers;
    if (!group) return;
    group.clearLayers();

    if (origin) {
      L.marker([origin.lat, origin.lng], {
        icon: makePinIcon("#10b981", "A · Origen"),
        zIndexOffset: 900,
      })
        .bindPopup(`<b>Origen</b><br/>${origin.label || "Ubicación seleccionada"}`)
        .addTo(group);
    }

    if (destination) {
      L.marker([destination.lat, destination.lng], {
        icon: makePinIcon("#ef4444", "B · Destino"),
        zIndexOffset: 900,
      })
        .bindPopup(`<b>Destino</b><br/>${destination.label || "Destino seleccionado"}`)
        .addTo(group);
    }
  }, [origin, destination]);

  // Renderizar incidencias activas (Ciudadano ámbar vs Oficial azul/rojo)
  useEffect(() => {
    const group = layersRef.current.incidents;
    if (!group) return;
    group.clearLayers();

    for (const inc of incidents || []) {
      if (inc.status !== "activo") continue;
      const isOfficial = inc.trust_level === "oficial";
      const color = isOfficial ? (inc.blocked ? "#dc2626" : "#2563eb") : "#d97706";
      const badge = isOfficial
        ? inc.blocked
          ? "Oficial · Vía Cerrada"
          : "Oficial · Desvío"
        : "Ciudadano · En revisión";

      L.circleMarker([inc.lat, inc.lng], {
        radius: isOfficial ? 10 : 8,
        color: "#ffffff",
        weight: 2,
        fillColor: color,
        fillOpacity: 0.92,
      })
        .bindPopup(
          `<div style="min-width:200px;color:#0f172a">
            <div style="font-size:11px;font-weight:700;color:${color}">${badge}</div>
            <div style="font-weight:700;font-size:13px;margin-top:2px">${inc.title}</div>
            <div style="font-size:11px;color:#475569">${inc.target_label}</div>
            ${inc.description ? `<div style="font-size:11px;margin-top:4px">${inc.description}</div>` : ""}
          </div>`
        )
        .addTo(group);
    }
  }, [incidents]);

  return (
    <div className="relative h-full w-full overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
      <div ref={containerRef} className="h-full w-full z-0" />
      {pickMode && (
        <div className="pointer-events-none absolute left-1/2 top-3 z-[500] -translate-x-1/2 rounded-full bg-cyan-500 px-4 py-1.5 text-xs font-bold text-slate-950 shadow-lg">
          {pickMode === "origin" && "Haz clic dentro de Puno para fijar tu ORIGEN"}
          {pickMode === "destination" && "Haz clic dentro de Puno para fijar tu DESTINO"}
          {pickMode === "incident" && "Haz clic en una esquina/calle de Puno para marcar la INCIDENCIA"}
        </div>
      )}
    </div>
  );
}
