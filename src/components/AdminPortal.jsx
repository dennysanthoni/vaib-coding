import { useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Lock,
  LogOut,
  MapPin,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import PunoMap from "./PunoMap";
import { loginAdmin, clearAdminSession } from "../services/dataAdapter";

const OFFICIAL_CATEGORIES = [
  { id: "obra", label: "Obra vial / Cierre municipal" },
  { id: "pasacalle", label: "Pasacalle / Desfile / Evento" },
  { id: "lluvia", label: "Emergencia por lluvia / Drenaje" },
  { id: "congestion", label: "Congestión severa verificada" },
];

export default function AdminPortal({
  network,
  incidents,
  adminSession,
  onAuthenticated,
  onLogout,
  onCreateOfficialAlert,
  onValidateIncident,
  onDiscardIncident,
  onResetIncidents,
  onGoPublic,
}) {
  const [username, setUsername] = useState("autoridad_puno");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  const landmarks = Array.from(
    new Map((network?.corners || []).filter((c) => c.is_landmark).map((c) => [c.label, c])).values()
  );
  const [targetCornerId, setTargetCornerId] = useState(landmarks[0]?.id || "");
  const [category, setCategory] = useState("obra");
  const [title, setTitle] = useState("");
  const [blocked, setBlocked] = useState(true);
  const [pickMode, setPickMode] = useState(null);
  const [pickedLoc, setPickedLoc] = useState(null);

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError("");
    const res = await loginAdmin(username, password);
    setAuthLoading(false);
    if (res.ok) {
      onAuthenticated(res.session);
    } else {
      setAuthError(res.error);
    }
  };

  if (!adminSession) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 p-4">
        <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
          <div className="mb-4 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600/20 text-blue-400">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-white">Acceso Autoridad Municipal</h1>
              <p className="text-xs text-slate-400">PunoRuta Viva · Gestión Oficial de Tránsito (/admin)</p>
            </div>
          </div>

          <form onSubmit={handleLogin} className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Usuario institucional</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Clave de acceso</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
              />
            </div>

            {authError && (
              <div className="rounded-lg border border-rose-700/60 bg-rose-950/40 px-3 py-2 text-xs text-rose-200">
                {authError}
              </div>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full rounded-lg bg-blue-600 py-2.5 text-sm font-bold text-white transition hover:bg-blue-500 disabled:opacity-60"
            >
              {authLoading ? "Verificando..." : "Ingresar al Panel Municipal"}
            </button>
          </form>

          <div className="mt-4 rounded-lg border border-slate-800 bg-slate-950/80 p-2.5 text-[11px] text-slate-400">
            Credenciales demo jurado: <code className="text-cyan-300">autoridad_puno</code> /{" "}
            <code className="text-cyan-300">puno2026</code>
          </div>

          <button
            type="button"
            onClick={onGoPublic}
            className="mt-4 flex w-full items-center justify-center gap-1.5 text-xs font-medium text-slate-400 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Volver al mapa ciudadano (/)
          </button>
        </div>
      </div>
    );
  }

  const citizenPending = incidents.filter((i) => i.trust_level === "ciudadano");
  const officialActive = incidents.filter((i) => i.trust_level === "oficial");

  const handleEmitOfficial = async (e) => {
    e.preventDefault();
    const corner = network.corners.find((c) => c.id === targetCornerId);
    const lat = pickedLoc?.lat ?? corner?.lat;
    const lng = pickedLoc?.lng ?? corner?.lng;
    const label = pickedLoc ? "Punto oficial marcado en mapa" : corner?.label || "Vía de Puno";
    if (!lat || !lng) return;

    await onCreateOfficialAlert({
      title: title.trim() || `${OFFICIAL_CATEGORIES.find((c) => c.id === category)?.label} — ${label}`,
      description: blocked ? "Vía cerrada por autoridad municipal" : "Desvío recomendado por autoridad municipal",
      category,
      target_type: "corner",
      target_id: pickedLoc ? "map_point" : corner?.id || "corner",
      target_label: label,
      lat,
      lng,
      trust_level: "oficial",
      blocked,
    });
    setTitle("");
    setPickedLoc(null);
    setPickMode(null);
  };

  return (
    <div className="flex h-screen flex-col bg-slate-950 text-slate-100">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900 px-4 py-2.5">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-600/20 px-3 py-1 text-xs font-bold text-blue-300">
            <ShieldCheck className="h-4 w-4" /> Modo Autoridad Municipal (/admin)
          </span>
          <span className="text-xs text-slate-400">Sesión: {adminSession.username}</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onResetIncidents}
            className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Restablecer tráfico
          </button>
          <button
            type="button"
            onClick={onGoPublic}
            className="flex items-center gap-1 rounded-lg bg-cyan-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-cyan-500"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Ver mapa ciudadano
          </button>
          <button
            type="button"
            onClick={() => {
              clearAdminSession();
              onLogout();
            }}
            className="flex items-center gap-1 rounded-lg border border-rose-800/70 bg-rose-950/50 px-2.5 py-1.5 text-xs font-medium text-rose-200 hover:bg-rose-900/60"
          >
            <LogOut className="h-3.5 w-3.5" /> Salir
          </button>
        </div>
      </header>

      <div className="grid flex-1 grid-cols-1 gap-3 overflow-hidden p-3 lg:grid-cols-12">
        <aside className="space-y-3 overflow-y-auto pr-1 lg:col-span-4">
          {/* Emitir Alerta Oficial */}
          <form onSubmit={handleEmitOfficial} className="space-y-2.5 rounded-xl border border-blue-800/60 bg-slate-900 p-3.5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-300">
              <ShieldAlert className="h-4 w-4" /> Emitir Alerta Oficial
            </div>

            <div className="flex gap-1.5">
              <select
                value={targetCornerId}
                onChange={(e) => {
                  setTargetCornerId(e.target.value);
                  setPickedLoc(null);
                }}
                className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
              >
                {landmarks.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setPickMode(pickMode === "incident" ? null : "incident")}
                className={`flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs ${
                  pickMode === "incident"
                    ? "border-cyan-400 bg-cyan-500/20 text-cyan-300"
                    : "border-slate-700 bg-slate-800 text-slate-300"
                }`}
              >
                <MapPin className="h-3.5 w-3.5" /> Mapa
              </button>
            </div>

            {pickedLoc && (
              <div className="text-[11px] text-cyan-300">
                Ubicación marcada en mapa: {pickedLoc.lat.toFixed(4)}, {pickedLoc.lng.toFixed(4)}
              </div>
            )}

            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
            >
              {OFFICIAL_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>

            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Descripción oficial (ej. Obra en Av. El Sol)"
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500"
            />

            <label className="flex items-center gap-2 text-xs text-slate-300">
              <input
                type="checkbox"
                checked={blocked}
                onChange={(e) => setBlocked(e.target.checked)}
                className="rounded border-slate-700"
              />
              Cierre total de vía (forzar desvío obligatorio)
            </label>

            <button
              type="submit"
              className="w-full rounded-lg bg-blue-600 py-2 text-xs font-bold text-white hover:bg-blue-500"
            >
              Publicar Alerta Oficial Municipal
            </button>
          </form>

          {/* Cola de validación de Reportes Ciudadanos */}
          <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-900 p-3.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400">
              Reportes Ciudadanos por Validar ({citizenPending.length})
            </h3>
            {citizenPending.length === 0 ? (
              <p className="text-xs text-slate-500">No hay reportes ciudadanos pendientes.</p>
            ) : (
              citizenPending.map((inc) => (
                <div key={inc.id} className="rounded-lg border border-amber-700/50 bg-amber-950/20 p-2.5 text-xs">
                  <div className="font-semibold text-white">{inc.title}</div>
                  <div className="text-[11px] text-slate-400">{inc.target_label}</div>
                  <div className="mt-2 flex gap-2">
                    <button
                      type="button"
                      onClick={() => onValidateIncident(inc.id, true)}
                      className="flex flex-1 items-center justify-center gap-1 rounded bg-emerald-600 px-2 py-1 text-[11px] font-bold text-white hover:bg-emerald-500"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Validar Oficial
                    </button>
                    <button
                      type="button"
                      onClick={() => onDiscardIncident(inc.id)}
                      className="flex items-center justify-center gap-1 rounded bg-rose-700/80 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Descartar
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Alertas Oficiales activas */}
          <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-900 p-3.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-blue-400">
              Alertas Oficiales Activas ({officialActive.length})
            </h3>
            {officialActive.length === 0 ? (
              <p className="text-xs text-slate-500">Sin cierres oficiales activos.</p>
            ) : (
              officialActive.map((inc) => (
                <div key={inc.id} className="flex items-center justify-between gap-2 rounded-lg border border-blue-700/50 bg-blue-950/25 p-2.5 text-xs">
                  <div>
                    <div className="font-semibold text-white">{inc.title}</div>
                    <div className="text-[11px] text-slate-400">{inc.target_label}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDiscardIncident(inc.id)}
                    title="Levantar alerta"
                    className="rounded bg-slate-800 p-1.5 text-slate-300 hover:bg-rose-700 hover:text-white"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </aside>

        <main className="h-[460px] lg:col-span-8 lg:h-full">
          <PunoMap
            network={network}
            selectedLineIds={[]}
            directionFilter="ambos"
            incidents={incidents}
            pickMode={pickMode}
            onMapPick={(_, coords) => {
              setPickedLoc(coords);
              setPickMode(null);
            }}
          />
        </main>
      </div>
    </div>
  );
}
