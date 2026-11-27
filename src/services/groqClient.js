import { normalizeQueryText } from "../engine/geo";
import searchIndex from "../data/puno_search_index.json";

const GROQ_SESSION_KEY = "punoruta_groq_key_session";

export const QUICK_PROMPTS = [
  "Estoy en la UNA Puno y quiero ir a la Plaza de Armas evitando tráfico",
  "Quiero ir de San José a Barrio La Rinconada como universitario",
  "Llévame del Terminal Terrestre al Mercado Central tarifa escolar",
  "Quiero ir de Salcedo al Puerto en la ruta más económica (1 pasaje)",
];

export function getSavedGroqKey() {
  const envKey = import.meta.env.VITE_GROQ_API_KEY || "";
  if (envKey) return envKey;
  try {
    return sessionStorage.getItem(GROQ_SESSION_KEY) || "";
  } catch {
    return "";
  }
}

export function saveSessionGroqKey(key) {
  try {
    if (key) sessionStorage.setItem(GROQ_SESSION_KEY, key.trim());
    else sessionStorage.removeItem(GROQ_SESSION_KEY);
  } catch {
    // ignore
  }
}

export function findPlaceInIndex(queryText) {
  const norm = normalizeQueryText(queryText);
  if (!norm) return null;

  // Priorizar coincidencias exactas o de hitos conocidos primero
  const tokens = norm.split(" ").filter((t) => t.length >= 2);
  let best = null;
  let bestScore = 0;

  for (const item of searchIndex) {
    let score = 0;
    const itemNorm = item.normalized_text || normalizeQueryText(item.label);
    const labelNorm = normalizeQueryText(item.label);

    if (labelNorm === norm) score += 100;
    else if (labelNorm.includes(norm)) score += 60;
    else if (itemNorm.includes(norm)) score += 45;

    for (const tk of tokens) {
      if (labelNorm.includes(tk)) score += 12;
      else if (itemNorm.includes(tk)) score += 6;
    }

    if (item.is_landmark && score > 0) score += 10;

    if (score > bestScore) {
      bestScore = score;
      best = item;
    }
  }

  return bestScore >= 12 ? best : null;
}

function localIntentFallback(query) {
  const norm = normalizeQueryText(query);
  let fareId = "adulto";
  if (norm.includes("universitari") || norm.includes("unap") || norm.includes("una ")) {
    fareId = "universitario";
  }
  if (norm.includes("escolar") || norm.includes("colegio") || norm.includes("0 50")) {
    fareId = "escolar";
  }

  const preference =
    norm.includes("economic") || norm.includes("barat") || norm.includes("1 pasaje") || norm.includes("sin trasbordo")
      ? "economica"
      : "rapida";

  const landmarks = searchIndex.filter((x) => x.is_landmark);
  const foundMatches = [];
  for (const item of landmarks) {
    const cleanLabel = normalizeQueryText(item.label.split("(")[0]);
    const words = cleanLabel.split(" ").filter((w) => w.length >= 3);
    const aliases = (item.normalized_text || "").split(" ");
    let pos = cleanLabel.length >= 4 ? norm.indexOf(cleanLabel) : -1;
    let specificity = pos !== -1 ? cleanLabel.length * 3 : 0;

    if (pos === -1 && words.length >= 2) {
      const twoWord = `${words[0]} ${words[1]}`;
      const twoPos = norm.indexOf(twoWord);
      if (twoPos !== -1) {
        pos = twoPos;
        specificity = twoWord.length * 2;
      }
    }
    if (pos === -1 && words[0]) {
      const wPos = norm.indexOf(words[0]);
      if (wPos !== -1) {
        pos = wPos;
        specificity = words[0].length;
      }
    }
    if (pos === -1) {
      for (const a of aliases) {
        if (a.length >= 4 && norm.includes(a)) {
          pos = norm.indexOf(a);
          specificity = a.length;
          break;
        }
      }
    }
    if (pos !== -1) {
      foundMatches.push({ pos, specificity, item });
    }
  }
  foundMatches.sort((a, b) => (a.pos !== b.pos ? a.pos - b.pos : b.specificity - a.specificity));

  // Deduplicar coincidencias que apuntan a la misma posición en la frase (quedarse con la más específica)
  const uniqueMatches = [];
  for (const m of foundMatches) {
    const overlaps = uniqueMatches.some((u) => Math.abs(u.pos - m.pos) <= 6);
    if (!overlaps) uniqueMatches.push(m);
  }

  const originPlace = uniqueMatches.length >= 2 ? uniqueMatches[0].item : null;
  const destPlace = uniqueMatches.length >= 2 ? uniqueMatches[uniqueMatches.length - 1].item : uniqueMatches[0]?.item || null;

  return {
    source: "local-fallback",
    intent: destPlace ? "route" : "unknown",
    originPlace,
    destinationPlace: destPlace,
    fareId,
    preference,
    avoidIncidents: !norm.includes("sin evitar"),
    reply: destPlace
      ? `Interpreté tu consulta localmente${originPlace ? ` desde ${originPlace.label}` : ""} hacia ${destPlace.label}.`
      : "No pude identificar el destino en tu mensaje. Prueba indicando un lugar de Puno como Plaza de Armas, UNA Puno o Mercado Central.",
  };
}

export async function askGroqAssistant({ query, activeIncidents = [] }) {
  const landmarksSummary = searchIndex
    .filter((i) => i.is_landmark)
    .map((i) => `${i.id}: ${i.label} (${i.zone})`)
    .join("\n");

  const incidentsSummary =
    activeIncidents.length > 0
      ? activeIncidents
          .map((inc) => `- [${inc.trust_level.toUpperCase()}] ${inc.title} en ${inc.target_label}${inc.blocked ? " (CERRADO)" : ""}`)
          .join("\n")
      : "Sin incidencias viales activas.";

  const systemPrompt = `Eres el asistente de movilidad urbana de PunoRuta Viva en la ciudad de Puno, Perú.
Reglas:
- Solo existen combis con tarifas fijas por abordaje: adulto S/ 1.50, universitario S/ 1.00, escolar S/ 0.50 (no hay costo por tramo).
- En Puno no hay paraderos fijos: cualquier esquina de una ruta sirve para subir o bajar.
- NO inventes líneas, calles ni tiempos: solo extrae intención estructurada en JSON válido para que Dijkstra calcule la ruta exacta.

Lugares principales conocidos en Puno:
${landmarksSummary}

Incidencias activas ahora:
${incidentsSummary}

Responde ÚNICAMENTE un objeto JSON con este formato exacto:
{
  "intent": "route" | "unknown",
  "originQuery": string | null,
  "destinationQuery": string | null,
  "fareId": "adulto" | "universitario" | "escolar",
  "preference": "rapida" | "economica",
  "avoidIncidents": boolean,
  "reply": string
}`;

  const messages = [
    { role: "system", content: systemPrompt },
    { role: "user", content: query },
  ];

  const apiKey = getSavedGroqKey();
  const model = import.meta.env.VITE_GROQ_MODEL || "llama-3.3-70b-versatile";

  let rawResponse = null;

  // 1) Si hay key en cliente (.env.local o sesión), llamar directo a Groq
  if (apiKey) {
    try {
      const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          temperature: 0.1,
          response_format: { type: "json_object" },
          messages,
        }),
      });
      if (res.ok) {
        rawResponse = await res.json();
      }
    } catch {
      // continuar hacia proxy o fallback
    }
  }

  // 2) En producción Vercel, usar el endpoint serverless /api/groq (si no respondió directo)
  if (!rawResponse && !apiKey) {
    try {
      const res = await fetch("/api/groq", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages, model }),
      });
      if (res.ok) {
        rawResponse = await res.json();
      }
    } catch {
      // caerá a respaldo local determinístico
    }
  }

  if (!rawResponse) {
    return localIntentFallback(query);
  }

  try {
    const content = rawResponse.choices?.[0]?.message?.content || "{}";
    const parsed = JSON.parse(content);
    const originPlace = parsed.originQuery ? findPlaceInIndex(parsed.originQuery) : null;
    const destinationPlace = parsed.destinationQuery ? findPlaceInIndex(parsed.destinationQuery) : null;

    return {
      source: "groq-api",
      intent: parsed.intent || (destinationPlace ? "route" : "unknown"),
      originPlace,
      destinationPlace,
      fareId: ["adulto", "universitario", "escolar"].includes(parsed.fareId) ? parsed.fareId : "adulto",
      preference: parsed.preference === "economica" ? "economica" : "rapida",
      avoidIncidents: parsed.avoidIncidents !== false,
      reply: parsed.reply || "Ruta procesada con Groq IA y calculada con Dijkstra sobre la red OSM de Puno.",
    };
  } catch {
    return localIntentFallback(query);
  }
}
