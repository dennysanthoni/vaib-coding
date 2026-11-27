import { createClient } from "@supabase/supabase-js";
import punoNetwork from "../data/puno_network.json";

const INCIDENTS_STORAGE_KEY = "punoruta_incidents_v1";
const ADMIN_TOKEN_KEY = "punoruta_admin_token_v1";
const API_BASE = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || "";
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || "";

const supabase =
  SUPABASE_URL && SUPABASE_ANON_KEY ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

export function getPersistenceMode() {
  if (supabase) return "supabase";
  if (API_BASE || window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1") {
    return "local-sqlite-or-cache";
  }
  return "vercel-demo-cache";
}

function readLocalIncidents() {
  try {
    const raw = localStorage.getItem(INCIDENTS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function writeLocalIncidents(items) {
  try {
    localStorage.setItem(INCIDENTS_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore storage quota errors
  }
}

export function getStoredAdminSession() {
  try {
    const raw = sessionStorage.getItem(ADMIN_TOKEN_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearAdminSession() {
  try {
    sessionStorage.removeItem(ADMIN_TOKEN_KEY);
  } catch {
    // ignore
  }
}

export async function loginAdmin(username, password) {
  // Intentar validar contra FastAPI (SQLite local) si está activo
  const apiUrl = `${API_BASE}/api/admin/login`;
  try {
    const res = await fetch(apiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    if (res.ok) {
      const data = await res.json();
      sessionStorage.setItem(ADMIN_TOKEN_KEY, JSON.stringify(data));
      return { ok: true, session: data };
    }
    if (res.status === 401) {
      return { ok: false, error: "Usuario o contraseña de autoridad incorrectos." };
    }
  } catch {
    // Si estamos en Vercel sin backend FastAPI corriendo, validar credencial demo local
  }

  const expectedUser = import.meta.env.VITE_DEMO_ADMIN_USER || "autoridad_puno";
  const expectedPass = import.meta.env.VITE_DEMO_ADMIN_PASS || "puno2026";
  if (username.trim() === expectedUser && password === expectedPass) {
    const demoSession = {
      token: "demo-local-autoridad-puno",
      role: "autoridad",
      username: expectedUser,
    };
    sessionStorage.setItem(ADMIN_TOKEN_KEY, JSON.stringify(demoSession));
    return { ok: true, session: demoSession };
  }
  return { ok: false, error: "Credenciales de autoridad municipal inválidas." };
}

export function getNetworkData() {
  return punoNetwork;
}

export async function fetchActiveIncidents() {
  if (supabase) {
    const { data, error } = await supabase
      .from("incidents")
      .select("*")
      .eq("status", "activo")
      .order("created_at", { ascending: false });
    if (!error && Array.isArray(data)) {
      writeLocalIncidents(data);
      return data;
    }
  }

  try {
    const res = await fetch(`${API_BASE}/api/incidents`);
    if (res.ok) {
      const data = await res.json();
      writeLocalIncidents(data);
      return data;
    }
  } catch {
    // Fallback automático a caché local en Vercel/offline
  }

  return readLocalIncidents().filter((i) => i.status === "activo");
}

export async function createIncident(payload, adminSession = null) {
  const isOfficial = payload.trust_level === "oficial";
  const localItem = {
    id: `inc-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    title: payload.title,
    description: payload.description || "",
    category: payload.category || "congestion",
    trust_level: isOfficial ? "oficial" : "ciudadano",
    status: "activo",
    target_type: payload.target_type || "corner",
    target_id: payload.target_id,
    target_label: payload.target_label,
    lat: payload.lat,
    lng: payload.lng,
    penalty_factor: isOfficial ? (payload.blocked ? 999 : 3.5) : 1.65,
    blocked: isOfficial ? Boolean(payload.blocked) : false,
    created_by: isOfficial ? adminSession?.username || "autoridad_puno" : "ciudadano",
    created_at: new Date().toISOString(),
  };

  if (supabase) {
    const { data, error } = await supabase.from("incidents").insert([localItem]).select().single();
    if (!error && data) {
      const updated = [data, ...readLocalIncidents().filter((x) => x.id !== data.id)];
      writeLocalIncidents(updated);
      return data;
    }
  }

  try {
    const headers = { "Content-Type": "application/json" };
    if (isOfficial && adminSession?.token) {
      headers.Authorization = `Bearer ${adminSession.token}`;
    }
    const res = await fetch(`${API_BASE}/api/incidents`, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      const saved = await res.json();
      const updated = [saved, ...readLocalIncidents().filter((x) => x.id !== saved.id)];
      writeLocalIncidents(updated);
      return saved;
    }
  } catch {
    // Fallback a almacenamiento local
  }

  const updated = [localItem, ...readLocalIncidents()];
  writeLocalIncidents(updated);
  return localItem;
}

export async function validateIncidentAsOfficial(incidentId, adminSession, blocked = true) {
  if (supabase) {
    const { data, error } = await supabase
      .from("incidents")
      .update({
        trust_level: "oficial",
        blocked,
        penalty_factor: blocked ? 999 : 3.5,
      })
      .eq("id", incidentId)
      .select()
      .single();
    if (!error && data) {
      const updated = readLocalIncidents().map((i) => (i.id === incidentId ? data : i));
      writeLocalIncidents(updated);
      return data;
    }
  }

  try {
    const res = await fetch(`${API_BASE}/api/incidents/${incidentId}/validate?blocked=${blocked}`, {
      method: "POST",
      headers: adminSession?.token ? { Authorization: `Bearer ${adminSession.token}` } : {},
    });
    if (res.ok) {
      const saved = await res.json();
      const updated = readLocalIncidents().map((i) => (i.id === incidentId ? saved : i));
      writeLocalIncidents(updated);
      return saved;
    }
  } catch {
    // Fallback local
  }

  const updated = readLocalIncidents().map((i) =>
    i.id === incidentId
      ? {
          ...i,
          trust_level: "oficial",
          blocked,
          penalty_factor: blocked ? 999 : 3.5,
        }
      : i
  );
  writeLocalIncidents(updated);
  return updated.find((i) => i.id === incidentId);
}

export async function discardIncidentByAdmin(incidentId, adminSession) {
  if (supabase) {
    const { error } = await supabase
      .from("incidents")
      .update({ status: "descartado" })
      .eq("id", incidentId);
    if (!error) {
      const updated = readLocalIncidents().filter((i) => i.id !== incidentId);
      writeLocalIncidents(updated);
      return true;
    }
  }

  try {
    const res = await fetch(`${API_BASE}/api/incidents/${incidentId}/discard`, {
      method: "POST",
      headers: adminSession?.token ? { Authorization: `Bearer ${adminSession.token}` } : {},
    });
    if (res.ok) {
      const updated = readLocalIncidents().filter((i) => i.id !== incidentId);
      writeLocalIncidents(updated);
      return true;
    }
  } catch {
    // Fallback local
  }

  const updated = readLocalIncidents().filter((i) => i.id !== incidentId);
  writeLocalIncidents(updated);
  return true;
}

export async function resetAllIncidents() {
  if (supabase) {
    await supabase.from("incidents").delete().neq("id", "");
  }
  try {
    await fetch(`${API_BASE}/api/incidents/reset`, { method: "DELETE" });
  } catch {
    // ignore if serverless mode
  }
  writeLocalIncidents([]);
  return [];
}
