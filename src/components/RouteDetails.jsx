import { AlertTriangle, Bus, Clock, Footprints, Wallet } from "lucide-react";

export default function RouteDetails({ routeResult }) {
  if (!routeResult) {
    return (
      <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3.5 text-xs text-slate-400">
        Fija tu <b className="text-slate-200">Origen</b> (GPS o mapa) y tu <b className="text-slate-200">Destino</b> para calcular qué combi tomar y en qué esquina subir o bajar.
      </div>
    );
  }

  if (!routeResult.found) {
    return (
      <div className="rounded-xl border border-rose-800/70 bg-rose-950/40 p-3.5 text-xs text-rose-200">
        <div className="flex items-center gap-2 font-bold">
          <AlertTriangle className="h-4 w-4 text-rose-400" />
          No se pudo trazar ruta
        </div>
        <p className="mt-1">{routeResult.reason}</p>
      </div>
    );
  }

  return (
    <div className="space-y-2.5 rounded-xl border border-slate-800 bg-slate-900/90 p-3.5">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400">
          Ruta Calculada (Dijkstra OSM)
        </h3>
        <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] text-slate-300">
          {(routeResult.totalDistanceM / 1000).toFixed(2)} km
        </span>
      </div>

      {/* KPIs del viaje */}
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-lg bg-slate-950 p-2 text-center">
          <div className="flex items-center justify-center gap-1 text-[10px] text-slate-400">
            <Clock className="h-3 w-3 text-cyan-400" /> Tiempo
          </div>
          <div className="mt-0.5 text-sm font-bold text-white">{routeResult.totalMinutes} min</div>
        </div>
        <div className="rounded-lg bg-slate-950 p-2 text-center">
          <div className="flex items-center justify-center gap-1 text-[10px] text-slate-400">
            <Bus className="h-3 w-3 text-amber-400" /> Combis
          </div>
          <div className="mt-0.5 text-sm font-bold text-white">
            {routeResult.boardings === 0 ? "A pie" : `${routeResult.boardings} ${routeResult.boardings === 1 ? "combi" : "combis"}`}
          </div>
        </div>
        <div className="rounded-lg bg-slate-950 p-2 text-center">
          <div className="flex items-center justify-center gap-1 text-[10px] text-slate-400">
            <Wallet className="h-3 w-3 text-emerald-400" /> Pasaje
          </div>
          <div className="mt-0.5 text-sm font-bold text-emerald-400">
            S/ {routeResult.totalFarePen.toFixed(2)}
          </div>
        </div>
      </div>

      {/* Aviso de esquina más cercana cuando no hay combi dentro de 350 m */}
      {(routeResult.usedNearestFallbackOrigin || routeResult.usedNearestFallbackDest) && (
        <div className="rounded-lg border border-amber-700/60 bg-amber-950/40 px-2.5 py-2 text-[11px] text-amber-200">
          No pasa una combi a menos de 350 m de tu{" "}
          {routeResult.usedNearestFallbackOrigin && routeResult.usedNearestFallbackDest
            ? "origen y destino"
            : routeResult.usedNearestFallbackOrigin
            ? "origen"
            : "destino"}
          ; te conectamos con la <b>esquina de ruta más cercana</b>.
        </div>
      )}

      {/* Paso a paso */}
      <div className="space-y-2 pt-1">
        {routeResult.legs.map((leg, idx) =>
          leg.type === "walk" ? (
            <div key={idx} className="flex gap-2.5 rounded-lg border border-dashed border-sky-700/60 bg-sky-950/20 p-2 text-xs">
              <Footprints className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
              <div className="min-w-0">
                <div className="font-semibold text-sky-200">
                  Camina {leg.distanceM} m ({leg.minutes} min)
                </div>
                <div className="truncate text-[11px] text-slate-400">
                  Hasta: {leg.toLabel}
                </div>
              </div>
            </div>
          ) : (
            <div
              key={idx}
              className="rounded-lg border border-slate-800 bg-slate-950/90 p-2.5 text-xs"
              style={{ borderLeftWidth: 4, borderLeftColor: leg.color }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-white">{leg.lineName}</span>
                <span className="shrink-0 rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-bold uppercase text-cyan-300">
                  {leg.direction}
                </span>
              </div>
              {leg.routeName && (
                <div className="mt-0.5 text-[10px] font-medium text-cyan-300">{leg.routeName}</div>
              )}
              <div className="mt-1 space-y-0.5 text-[11px] text-slate-300">
                <div>
                  <b className="text-emerald-400">Sube en esquina:</b> {leg.boardCorner?.label}
                </div>
                <div>
                  <b className="text-rose-400">Baja en esquina:</b> {leg.alightCorner?.label}
                </div>
                <div className="flex justify-between pt-1 text-[10px] text-slate-400">
                  <span>{leg.cornersCount} esquinas · {(leg.distanceM / 1000).toFixed(2)} km · {leg.minutes} min</span>
                  <span className="font-semibold text-emerald-400">Pasaje fijo S/ {leg.farePen.toFixed(2)}</span>
                </div>
              </div>
            </div>
          )
        )}
      </div>
    </div>
  );
}
