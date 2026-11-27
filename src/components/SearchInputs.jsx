import { useEffect, useMemo, useState } from "react";
import { Crosshair, MapPin, Navigation, Search, X } from "lucide-react";
import searchIndex from "../data/puno_search_index.json";
import { isInsidePunoBounds, normalizeQueryText, PUNO_DEFAULT_BOUNDS } from "../engine/geo";

const QUICK_ORIGIN_FALLBACKS = [
  { label: "UNA Puno", lat: -15.8242768, lng: -70.0161264 },
  { label: "Plaza de Armas", lat: -15.8408816, lng: -70.0276772 },
  { label: "Terminal Terrestre", lat: -15.8436117, lng: -70.0170575 },
  { label: "Salcedo", lat: -15.8687992, lng: -69.9986595 },
];

export default function SearchInputs({
  origin,
  destination,
  onSelectOrigin,
  onSelectDestination,
  pickMode,
  onTogglePickMode,
  fareId,
  onChangeFare,
  preference,
  onChangePreference,
  fares = [],
  bounds = PUNO_DEFAULT_BOUNDS,
}) {
  const [gpsStatus, setGpsStatus] = useState(null);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [destQuery, setDestQuery] = useState(destination?.label || "");
  const [destFocused, setDestFocused] = useState(false);

  useEffect(() => {
    if (destination?.label) {
      setDestQuery(destination.label);
    }
  }, [destination]);

  const suggestions = useMemo(() => {
    const q = normalizeQueryText(destQuery);
    if (!q) {
      return searchIndex.filter((item) => item.is_landmark).slice(0, 8);
    }
    const tokens = q.split(" ").filter(Boolean);
    const scored = [];
    for (const item of searchIndex) {
      const hay = item.normalized_text || normalizeQueryText(item.label);
      if (tokens.every((t) => hay.includes(t))) {
        const starts = normalizeQueryText(item.label).startsWith(q) ? 20 : 0;
        const landmarkBonus = item.is_landmark ? 10 : 0;
        scored.push({ item, score: starts + landmarkBonus });
      }
    }
    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, 8).map((s) => s.item);
  }, [destQuery]);

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setGpsStatus({ type: "warn", text: "Tu navegador no soporta GPS. Usa el mapa o un punto rápido." });
      return;
    }
    setGpsLoading(true);
    setGpsStatus(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsLoading(false);
        const { latitude, longitude } = pos.coords;
        if (isInsidePunoBounds(latitude, longitude, bounds)) {
          onSelectOrigin({ lat: latitude, lng: longitude, label: "Mi ubicación GPS (Puno)" });
          setGpsStatus({ type: "ok", text: "Ubicación detectada dentro de Puno." });
        } else {
          setGpsStatus({
            type: "warn",
            text: "Tu GPS está fuera de Puno urbano. Fija tu origen en el mapa o elige un punto de inicio:",
          });
        }
      },
      () => {
        setGpsLoading(false);
        setGpsStatus({
          type: "warn",
          text: "No se pudo leer tu GPS. Marca tu origen en el mapa o elige un punto de prueba:",
        });
      },
      { enableHighAccuracy: true, timeout: 6000 }
    );
  };

  return (
    <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/90 p-3.5">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-bold uppercase tracking-wider text-cyan-400">
          1. Origen y Destino (Puno)
        </h2>
        <span className="text-[11px] text-slate-400">Cualquier esquina es paradero</span>
      </div>

      {/* Entrada 1: Origen (Botón de Geolocalización GPS + respaldo mapa) */}
      <div className="space-y-1.5">
        <label className="block text-xs font-medium text-slate-300">Origen (Mi ubicación)</label>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={handleUseGps}
            disabled={gpsLoading}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-60"
          >
            <Crosshair className="h-3.5 w-3.5" />
            {gpsLoading ? "Buscando GPS..." : origin?.label || "Usar mi ubicación GPS"}
          </button>
          <button
            type="button"
            onClick={() => onTogglePickMode(pickMode === "origin" ? null : "origin")}
            title="Elegir origen haciendo clic en el mapa"
            className={`flex items-center gap-1 rounded-lg border px-2.5 py-2 text-xs font-medium transition ${
              pickMode === "origin"
                ? "border-cyan-400 bg-cyan-500/20 text-cyan-300"
                : "border-slate-700 bg-slate-800 text-slate-300 hover:border-slate-600"
            }`}
          >
            <MapPin className="h-3.5 w-3.5" />
            Mapa
          </button>
        </div>

        {origin && (
          <div className="flex items-center justify-between rounded-md bg-emerald-950/50 px-2.5 py-1 text-[11px] text-emerald-300">
            <span className="truncate">
              <b>A:</b> {origin.label} ({origin.lat.toFixed(4)}, {origin.lng.toFixed(4)})
            </span>
          </div>
        )}

        {gpsStatus && (
          <div
            className={`rounded-lg px-2.5 py-1.5 text-[11px] ${
              gpsStatus.type === "ok"
                ? "bg-emerald-950/70 text-emerald-300"
                : "bg-amber-950/70 text-amber-200"
            }`}
          >
            <p>{gpsStatus.text}</p>
            {gpsStatus.type === "warn" && (
              <div className="mt-1.5 flex flex-wrap gap-1">
                {QUICK_ORIGIN_FALLBACKS.map((pt) => (
                  <button
                    key={pt.label}
                    type="button"
                    onClick={() => {
                      onSelectOrigin(pt);
                      setGpsStatus(null);
                    }}
                    className="rounded bg-amber-800/60 px-2 py-0.5 text-[10px] font-semibold text-amber-100 hover:bg-amber-700"
                  >
                    {pt.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Entrada 2: Destino (Autocompletado OSM normalizado + clic en mapa) */}
      <div className="relative space-y-1.5">
        <label className="block text-xs font-medium text-slate-300">
          Destino (Calles, esquinas o lugares de Puno)
        </label>
        <div className="flex gap-1.5">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={destQuery}
              onFocus={() => setDestFocused(true)}
              onBlur={() => setTimeout(() => setDestFocused(false), 180)}
              onChange={(e) => setDestQuery(e.target.value)}
              placeholder="Ej. Plaza de Armas, Av El Sol, UNA..."
              className="w-full rounded-lg border border-slate-700 bg-slate-950 py-1.5 pl-8 pr-7 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
            />
            {destQuery && (
              <button
                type="button"
                onClick={() => {
                  setDestQuery("");
                  onSelectDestination(null);
                }}
                className="absolute right-2 top-2 text-slate-400 hover:text-slate-200"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => onTogglePickMode(pickMode === "destination" ? null : "destination")}
            title="Elegir destino haciendo clic en el mapa"
            className={`flex items-center gap-1 rounded-lg border px-2.5 py-2 text-xs font-medium transition ${
              pickMode === "destination"
                ? "border-cyan-400 bg-cyan-500/20 text-cyan-300"
                : "border-slate-700 bg-slate-800 text-slate-300 hover:border-slate-600"
            }`}
          >
            <Navigation className="h-3.5 w-3.5" />
            Mapa
          </button>
        </div>

        {destFocused && suggestions.length > 0 && (
          <div className="absolute left-0 right-0 top-[62px] z-30 max-h-56 overflow-y-auto rounded-lg border border-slate-700 bg-slate-950 shadow-2xl">
            {suggestions.map((item) => (
              <button
                key={item.id}
                type="button"
                onMouseDown={() => {
                  setDestQuery(item.label);
                  onSelectDestination({ lat: item.lat, lng: item.lng, label: item.label });
                  setDestFocused(false);
                }}
                className="flex w-full items-start justify-between border-b border-slate-800/80 px-3 py-2 text-left text-xs hover:bg-slate-800"
              >
                <span className="font-medium text-slate-100">{item.label}</span>
                <span className="ml-2 shrink-0 rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-cyan-300">
                  {item.zone}
                </span>
              </button>
            ))}
          </div>
        )}

        {destination && (
          <div className="truncate rounded-md bg-rose-950/50 px-2.5 py-1 text-[11px] text-rose-200">
            <b>B:</b> {destination.label}
          </div>
        )}
      </div>

      {/* Tarifas fijas de combis + modo de optimización */}
      <div className="grid grid-cols-1 gap-2 pt-1">
        <div>
          <span className="mb-1 block text-[11px] font-medium text-slate-400">
            Tarifa fija por combi abordada (sin costo por tramo)
          </span>
          <div className="grid grid-cols-3 gap-1.5">
            {fares.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => onChangeFare(f.id)}
                className={`rounded-lg border px-2 py-1.5 text-center text-[11px] font-semibold transition ${
                  fareId === f.id
                    ? "border-cyan-400 bg-cyan-500/20 text-cyan-200"
                    : "border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-600"
                }`}
              >
                <div>{f.label}</div>
                <div className="text-[10px] font-bold text-emerald-400">S/ {f.amount_pen.toFixed(2)}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => onChangePreference("rapida")}
            className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition ${
              preference === "rapida"
                ? "border-emerald-400 bg-emerald-500/20 text-emerald-200"
                : "border-slate-700 bg-slate-950 text-slate-400"
            }`}
          >
            Más rápida
          </button>
          <button
            type="button"
            onClick={() => onChangePreference("economica")}
            className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition ${
              preference === "economica"
                ? "border-emerald-400 bg-emerald-500/20 text-emerald-200"
                : "border-slate-700 bg-slate-950 text-slate-400"
            }`}
          >
            Menos trasbordos
          </button>
        </div>
      </div>
    </div>
  );
}
