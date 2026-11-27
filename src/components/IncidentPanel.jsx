import { useState } from "react";
import { AlertTriangle, MapPin, ShieldCheck } from "lucide-react";

const CATEGORIES = [
  { id: "congestion", label: "Congestión vehicular" },
  { id: "obra", label: "Obra vial / Zanja" },
  { id: "lluvia", label: "Lluvia intensa / Inundación" },
  { id: "pasacalle", label: "Pasacalle / Manifestación" },
  { id: "accidente", label: "Accidente de tránsito" },
];

export default function IncidentPanel({
  corners = [],
  incidents = [],
  onSubmitCitizenReport,
  pickedLocation,
  pickMode,
  onTogglePickMode,
}) {
  const landmarks = Array.from(
    new Map(corners.filter((c) => c.is_landmark).map((c) => [c.label, c])).values()
  );
  const [selectedCornerId, setSelectedCornerId] = useState(landmarks[0]?.id || corners[0]?.id || "");
  const [category, setCategory] = useState("congestion");
  const [title, setTitle] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const corner = corners.find((c) => c.id === selectedCornerId);
    const targetLat = pickedLocation?.lat ?? corner?.lat;
    const targetLng = pickedLocation?.lng ?? corner?.lng;
    const targetLabel = pickedLocation ? "Punto marcado en mapa" : corner?.label || "Vía de Puno";
    if (!targetLat || !targetLng) return;

    setSubmitting(true);
    try {
      await onSubmitCitizenReport({
        title: title.trim() || `${CATEGORIES.find((c) => c.id === category)?.label} en ${targetLabel}`,
        description: "Reporte enviado desde vista ciudadana",
        category,
        target_type: "corner",
        target_id: pickedLocation ? "map_point" : corner?.id || "corner",
        target_label: targetLabel,
        lat: targetLat,
        lng: targetLng,
        trust_level: "ciudadano",
        blocked: false,
      });
      setTitle("");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/90 p-3.5">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400">
          Alertas e Incidencias Viales
        </h3>
        <span className="text-[11px] text-slate-400">{incidents.length} activas</span>
      </div>

      {/* Formulario ciudadano */}
      <form onSubmit={handleSubmit} className="space-y-2 rounded-lg border border-slate-800 bg-slate-950/70 p-2.5">
        <div className="text-[11px] font-semibold text-amber-300">Reportar incidente ciudadano</div>
        <div className="flex gap-1.5">
          <select
            value={selectedCornerId}
            onChange={(e) => setSelectedCornerId(e.target.value)}
            className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-100"
          >
            {landmarks.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => onTogglePickMode(pickMode === "incident" ? null : "incident")}
            className={`flex items-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-medium ${
              pickMode === "incident"
                ? "border-amber-400 bg-amber-500/20 text-amber-300"
                : "border-slate-700 bg-slate-800 text-slate-300"
            }`}
          >
            <MapPin className="h-3 w-3" />
            Mapa
          </button>
        </div>

        {pickedLocation && (
          <div className="text-[10px] text-amber-300">
            Ubicación marcada: {pickedLocation.lat.toFixed(4)}, {pickedLocation.lng.toFixed(4)}
          </div>
        )}

        <div className="grid grid-cols-2 gap-1.5">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-100"
          >
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Detalle corto (opcional)"
            className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-100 placeholder:text-slate-500"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-amber-500 disabled:opacity-60"
        >
          {submitting ? "Enviando reporte..." : "Enviar Reporte Ciudadano"}
        </button>
      </form>

      {/* Lista de alertas activas */}
      <div className="max-h-48 space-y-1.5 overflow-y-auto pr-1">
        {incidents.length === 0 ? (
          <p className="text-center text-[11px] text-slate-500 py-2">
            Tránsito normal en Puno. Sin bloqueos reportados.
          </p>
        ) : (
          incidents.map((inc) => {
            const isOfficial = inc.trust_level === "oficial";
            return (
              <div
                key={inc.id}
                className={`rounded-lg border p-2 text-xs ${
                  isOfficial
                    ? "border-blue-700/60 bg-blue-950/30"
                    : "border-amber-700/60 bg-amber-950/25"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      isOfficial
                        ? inc.blocked
                          ? "bg-rose-600/30 text-rose-200"
                          : "bg-blue-600/30 text-blue-200"
                        : "bg-amber-600/30 text-amber-200"
                    }`}
                  >
                    {isOfficial ? <ShieldCheck className="h-3 w-3" /> : <AlertTriangle className="h-3 w-3" />}
                    {isOfficial
                      ? inc.blocked
                        ? "Oficial · Vía Cerrada"
                        : "Oficial · Municipalidad"
                      : "Reporte Ciudadano · En revisión"}
                  </span>
                </div>
                <div className="mt-1 font-semibold text-slate-100">{inc.title}</div>
                <div className="text-[11px] text-slate-400">{inc.target_label}</div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
