import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  Bus,
  Layers,
  RotateCcw,
  Shield,
  ShieldCheck,
  AlertTriangle,
  Clock,
} from "lucide-react";
import PunoMap from "./components/PunoMap";
import SearchInputs from "./components/SearchInputs";
import RouteDetails from "./components/RouteDetails";
import IncidentPanel from "./components/IncidentPanel";
import GroqAssistant from "./components/GroqAssistant";
import AdminPortal from "./components/AdminPortal";
import { calculateMultimodalRoute, estimateTimeSavedByDetour } from "./engine/dijkstraRouter";
import { isInsidePunoBounds } from "./engine/geo";
import { computeUrbanKpis } from "./engine/kpiCalculator";
import {
  createIncident,
  discardIncidentByAdmin,
  fetchActiveIncidents,
  getNetworkData,
  getPersistenceMode,
  getStoredAdminSession,
  resetAllIncidents,
  validateIncidentAsOfficial,
} from "./services/dataAdapter";

function useRoutePath() {
  const [pathname, setPathname] = useState(() => window.location.pathname);

  useEffect(() => {
    const onPop = () => setPathname(window.location.pathname);
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const navigate = useCallback((to) => {
    if (window.location.pathname === to) return;
    window.history.pushState({}, "", to);
    setPathname(to);
  }, []);

  return { pathname, navigate };
}

export default function App() {
  const { pathname, navigate } = useRoutePath();
  const network = useMemo(() => getNetworkData(), []);

  const [origin, setOrigin] = useState({
    lat: -15.8242768,
    lng: -70.0161264,
    label: "UNA Puno (Ciudad Universitaria)",
  });
  const [destination, setDestination] = useState({
    lat: -15.8408816,
    lng: -70.0276772,
    label: "Plaza de Armas de Puno",
  });
  const [fareId, setFareId] = useState("universitario");
  const [preference, setPreference] = useState("rapida");
  const [avoidCitizenReports, setAvoidCitizenReports] = useState(true);

  const [selectedLineIds, setSelectedLineIds] = useState([]);
  const [directionFilter, setDirectionFilter] = useState("ida");
  const [showNetworkRoutes, setShowNetworkRoutes] = useState(true);
  const [showLinesDrawer, setShowLinesDrawer] = useState(false);

  const [gpsConnected, setGpsConnected] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsStatus, setGpsStatus] = useState(null);
  const [focusLocationTrigger, setFocusLocationTrigger] = useState(0);

  const [pickMode, setPickMode] = useState(null);
  const [pickedIncidentLoc, setPickedIncidentLoc] = useState(null);
  const [incidents, setIncidents] = useState([]);
  const [adminSession, setAdminSession] = useState(() => getStoredAdminSession());
  const [activeTab, setActiveTab] = useState("ruta"); // "ruta" | "ia" | "alertas"

  const refreshIncidents = useCallback(async () => {
    const list = await fetchActiveIncidents();
    setIncidents(list);
  }, []);

  useEffect(() => {
    refreshIncidents();
    const onStorage = () => refreshIncidents();
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [refreshIncidents]);

  const routeResult = useMemo(() => {
    if (!origin || !destination) return null;
    return calculateMultimodalRoute({
      network,
      origin,
      destination,
      fareId,
      preference,
      incidents,
      avoidCitizenReports,
    });
  }, [network, origin, destination, fareId, preference, incidents, avoidCitizenReports]);

  const timeSavedMin = useMemo(() => {
    if (!origin || !destination) return 0;
    return estimateTimeSavedByDetour({
      network,
      origin,
      destination,
      fareId,
      preference,
      incidents,
    });
  }, [network, origin, destination, fareId, preference, incidents]);

  const kpis = useMemo(() => computeUrbanKpis(incidents, timeSavedMin), [incidents, timeSavedMin]);

  const handleCenterOrigin = useCallback(() => {
    setFocusLocationTrigger((n) => n + 1);
  }, []);

  const handleSelectOrigin = useCallback((pt, centerMap = false) => {
    setOrigin(pt);
    setGpsStatus(null);
    if (centerMap) {
      setGpsConnected(true);
      setFocusLocationTrigger((n) => n + 1);
    } else {
      setGpsConnected(false);
    }
  }, []);

  const handleConnectGps = useCallback(() => {
    if (!navigator.geolocation) {
      setGpsStatus({ type: "warn", text: "Tu navegador no soporta GPS. Usa el mapa o simula un punto en Puno:" });
      setFocusLocationTrigger((n) => n + 1);
      return;
    }
    setGpsLoading(true);
    setGpsStatus(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsLoading(false);
        const { latitude, longitude } = pos.coords;
        if (isInsidePunoBounds(latitude, longitude, network.bounds)) {
          setOrigin({ lat: latitude, lng: longitude, label: "Mi ubicación GPS (Puno)" });
          setGpsConnected(true);
          setGpsStatus({ type: "ok", text: "GPS conectado: vista centrada en tu ubicación dentro de Puno." });
          setFocusLocationTrigger((n) => n + 1);
        } else {
          setGpsStatus({
            type: "warn",
            text: "Tu GPS real está fuera de Puno urbano. Centramos en el origen actual o elige un punto simulado:",
          });
          setFocusLocationTrigger((n) => n + 1);
        }
      },
      () => {
        setGpsLoading(false);
        setGpsStatus({
          type: "warn",
          text: "No se obtuvo permiso GPS del navegador. Centramos en el origen actual o simula GPS en Puno:",
        });
        setFocusLocationTrigger((n) => n + 1);
      },
      { enableHighAccuracy: true, timeout: 6000 }
    );
  }, [network.bounds]);

  const handleMapPick = (mode, coords) => {
    if (mode === "origin") {
      setOrigin({ ...coords, label: "Origen marcado en mapa" });
      setGpsConnected(false);
      setFocusLocationTrigger((n) => n + 1);
    } else if (mode === "destination") {
      setDestination({ ...coords, label: "Destino marcado en mapa" });
    } else if (mode === "incident") {
      setPickedIncidentLoc(coords);
    }
    setPickMode(null);
  };

  const handleSubmitCitizenReport = async (payload) => {
    await createIncident(payload);
    setPickedIncidentLoc(null);
    await refreshIncidents();
  };

  const handleCreateOfficialAlert = async (payload) => {
    await createIncident(payload, adminSession);
    await refreshIncidents();
  };

  const handleValidateIncident = async (id, blocked = true) => {
    await validateIncidentAsOfficial(id, adminSession, blocked);
    await refreshIncidents();
  };

  const handleDiscardIncident = async (id) => {
    await discardIncidentByAdmin(id, adminSession);
    await refreshIncidents();
  };

  const handleResetTraffic = async () => {
    await resetAllIncidents();
    await refreshIncidents();
  };

  const handleApplyAssistantRoute = (aiResult) => {
    if (aiResult.originPlace) {
      setOrigin({
        lat: aiResult.originPlace.lat,
        lng: aiResult.originPlace.lng,
        label: aiResult.originPlace.label,
      });
      setGpsConnected(false);
      setGpsStatus(null);
    }
    if (aiResult.destinationPlace) {
      setDestination({
        lat: aiResult.destinationPlace.lat,
        lng: aiResult.destinationPlace.lng,
        label: aiResult.destinationPlace.label,
      });
    }
    if (aiResult.fareId) setFareId(aiResult.fareId);
    if (aiResult.preference) setPreference(aiResult.preference);
    setAvoidCitizenReports(aiResult.avoidIncidents !== false);
  };

  const toggleLineSelection = (lineId) => {
    setSelectedLineIds((prev) =>
      prev.includes(lineId) ? prev.filter((id) => id !== lineId) : [...prev, lineId]
    );
  };

  // Ruta dedicada exclusiva para Autoridad Municipal (/admin)
  if (pathname.startsWith("/admin")) {
    return (
      <AdminPortal
        network={network}
        incidents={incidents}
        adminSession={adminSession}
        onAuthenticated={(sess) => setAdminSession(sess)}
        onLogout={() => setAdminSession(null)}
        onCreateOfficialAlert={handleCreateOfficialAlert}
        onValidateIncident={handleValidateIncident}
        onDiscardIncident={handleDiscardIncident}
        onResetIncidents={handleResetTraffic}
        onGoPublic={() => navigate("/")}
      />
    );
  }

  const badgeTone =
    kpis.statusTone === "rose"
      ? "border-rose-600/60 bg-rose-950/60 text-rose-200"
      : kpis.statusTone === "amber"
      ? "border-amber-600/60 bg-amber-950/60 text-amber-200"
      : "border-emerald-600/60 bg-emerald-950/60 text-emerald-200";

  return (
    <div className="flex min-h-screen flex-col bg-slate-950 text-slate-100 lg:h-screen lg:overflow-hidden">
      {/* Barra superior con branding, KPIs de fluidez (M5) y enlace a /admin */}
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/95 px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-500/20 text-cyan-400">
            <Bus className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-extrabold tracking-tight text-white sm:text-base">
                PunoRuta Viva
              </h1>
              <span className="rounded bg-cyan-950 px-1.5 py-0.5 text-[10px] font-semibold text-cyan-300">
                20 líneas OSM · Puno
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              Combis Ida/Vuelta · Esquinas como paraderos · {getPersistenceMode()}
            </p>
          </div>
        </div>

        {/* Panel de Estado Urbano y KPIs (Módulo 5) */}
        <div className="flex flex-wrap items-center gap-2">
          <div className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${badgeTone}`}>
            <Activity className="h-3.5 w-3.5" />
            <span>Tráfico: {kpis.statusLabel} ({kpis.fluidityPct}%)</span>
          </div>

          <div className="flex items-center gap-1 rounded-full border border-blue-800/60 bg-blue-950/40 px-2.5 py-1 text-[11px] text-blue-200">
            <ShieldCheck className="h-3.5 w-3.5 text-blue-400" />
            <b>{kpis.officialCount}</b> Oficiales
          </div>

          <div className="flex items-center gap-1 rounded-full border border-amber-800/60 bg-amber-950/40 px-2.5 py-1 text-[11px] text-amber-200">
            <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
            <b>{kpis.citizenCount}</b> Ciudadanos
          </div>

          {kpis.timeSavedMin > 0 && (
            <div className="flex items-center gap-1 rounded-full border border-emerald-700/60 bg-emerald-950/40 px-2.5 py-1 text-[11px] font-semibold text-emerald-300">
              <Clock className="h-3.5 w-3.5" />+{kpis.timeSavedMin} min ahorrados
            </div>
          )}

          {kpis.totalActive > 0 && (
            <button
              type="button"
              onClick={handleResetTraffic}
              className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:bg-slate-700"
            >
              <RotateCcw className="h-3 w-3" /> Restablecer tráfico
            </button>
          )}

          <button
            type="button"
            onClick={() => navigate("/admin")}
            className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-[11px] font-semibold text-slate-300 hover:border-blue-500 hover:text-blue-300"
          >
            <Shield className="h-3.5 w-3.5" /> Autoridad (/admin)
          </button>
        </div>
      </header>

      {/* Vista principal: Panel lateral + Mapa Leaflet recortado a Puno */}
      <div className="grid flex-1 grid-cols-1 gap-3 p-3 lg:grid-cols-12 lg:overflow-hidden">
        <aside className="flex flex-col gap-3 lg:col-span-4 lg:overflow-y-auto lg:pr-1">
          {/* Tabs compactos para móvil y orden visual claro */}
          <div className="grid grid-cols-3 gap-1 rounded-xl border border-slate-800 bg-slate-900 p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setActiveTab("ruta")}
              className={`rounded-lg py-1.5 ${
                activeTab === "ruta" ? "bg-cyan-600 text-white" : "text-slate-400 hover:text-white"
              }`}
            >
              Rutas y Viaje
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("ia")}
              className={`rounded-lg py-1.5 ${
                activeTab === "ia" ? "bg-indigo-600 text-white" : "text-slate-400 hover:text-white"
              }`}
            >
              Asistente Groq
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("alertas")}
              className={`rounded-lg py-1.5 ${
                activeTab === "alertas" ? "bg-amber-600 text-white" : "text-slate-400 hover:text-white"
              }`}
            >
              Alertas ({kpis.totalActive})
            </button>
          </div>

          {activeTab === "ruta" && (
            <>
              <SearchInputs
                origin={origin}
                destination={destination}
                onSelectOrigin={handleSelectOrigin}
                onSelectDestination={setDestination}
                onConnectGps={handleConnectGps}
                onDisconnectGps={() => setGpsConnected(false)}
                onCenterOrigin={handleCenterOrigin}
                gpsConnected={gpsConnected}
                gpsLoading={gpsLoading}
                gpsStatus={gpsStatus}
                pickMode={pickMode}
                onTogglePickMode={setPickMode}
                fareId={fareId}
                onChangeFare={setFareId}
                preference={preference}
                onChangePreference={setPreference}
                fares={network.fares}
              />
              <RouteDetails routeResult={routeResult} />
            </>
          )}

          {activeTab === "ia" && (
            <>
              <GroqAssistant
                incidents={incidents}
                routeResult={routeResult}
                onApplyAssistantRoute={(res) => {
                  handleApplyAssistantRoute(res);
                }}
              />
              <RouteDetails routeResult={routeResult} />
            </>
          )}

          {activeTab === "alertas" && (
            <IncidentPanel
              corners={network.corners}
              incidents={incidents}
              onSubmitCitizenReport={handleSubmitCitizenReport}
              pickedLocation={pickedIncidentLoc}
              pickMode={pickMode}
              onTogglePickMode={setPickMode}
            />
          )}
        </aside>

        {/* Columna Mapa Leaflet + Controles de capas Ida/Vuelta de las 20 líneas */}
        <main className="flex min-h-[470px] flex-col gap-2 lg:col-span-8 lg:h-full">
          {/* Barra compacta de capas de las 20 combis (Ida / Vuelta / Ambos) */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/90 px-3 py-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowLinesDrawer((v) => !v)}
                className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-xs font-semibold text-cyan-300 hover:border-cyan-500"
              >
                <Layers className="h-3.5 w-3.5" />
                {selectedLineIds.length === 0
                  ? "20 Líneas visibles (Filtrar)"
                  : `${selectedLineIds.length} líneas seleccionadas`}
              </button>
              {selectedLineIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedLineIds([])}
                  className="text-[11px] text-slate-400 underline hover:text-white"
                >
                  Ver las 20
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowNetworkRoutes((v) => !v)}
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                  showNetworkRoutes
                    ? "border-emerald-500/60 bg-emerald-950/50 text-emerald-300"
                    : "border-slate-700 bg-slate-950 text-slate-400"
                }`}
              >
                {showNetworkRoutes ? "Red de rutas: Visible" : "Red de rutas: Oculta"}
              </button>
            </div>

            <div className="flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-950 p-0.5 text-[11px] font-semibold">
              {["ida", "vuelta", "ambos"].map((dir) => (
                <button
                  key={dir}
                  type="button"
                  onClick={() => setDirectionFilter(dir)}
                  className={`rounded-md px-2.5 py-1 uppercase transition ${
                    directionFilter === dir
                      ? "bg-cyan-600 text-white"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {dir}
                </button>
              ))}
            </div>
          </div>

          {showLinesDrawer && (
            <div className="grid max-h-36 grid-cols-2 gap-1.5 overflow-y-auto rounded-xl border border-slate-800 bg-slate-900/95 p-2.5 sm:grid-cols-4">
              {network.lines.map((line) => {
                const active = selectedLineIds.includes(line.id);
                return (
                  <button
                    key={line.id}
                    type="button"
                    onClick={() => toggleLineSelection(line.id)}
                    className={`flex items-center gap-1.5 rounded-lg border px-2 py-1 text-left text-[11px] transition ${
                      active
                        ? "border-cyan-400 bg-slate-800 text-white"
                        : "border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-700"
                    }`}
                  >
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: line.color }}
                    />
                    <span className="truncate">{line.code} · {line.corridor_summary}</span>
                  </button>
                );
              })}
            </div>
          )}

          <div className="flex-1 min-h-[400px]">
            <PunoMap
              network={network}
              selectedLineIds={selectedLineIds}
              directionFilter={directionFilter}
              showNetworkRoutes={showNetworkRoutes}
              origin={origin}
              destination={destination}
              routeResult={routeResult}
              incidents={incidents}
              pickMode={pickMode}
              onMapPick={handleMapPick}
              focusLocationTrigger={focusLocationTrigger}
              gpsConnected={gpsConnected}
              onCenterGps={handleConnectGps}
            />
          </div>
        </main>
      </div>
    </div>
  );
}
