import { useState } from "react";
import { KeyRound, Send, Sparkles } from "lucide-react";
import {
  askGroqAssistant,
  getSavedGroqKey,
  QUICK_PROMPTS,
  saveSessionGroqKey,
} from "../services/groqClient";

export default function GroqAssistant({ incidents, routeResult, onApplyAssistantRoute }) {
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [responseInfo, setResponseInfo] = useState(null);
  const [showKeyBox, setShowKeyBox] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState(getSavedGroqKey());

  const runQuery = async (text) => {
    const clean = (text || "").trim();
    if (!clean) return;
    setLoading(true);
    try {
      const result = await askGroqAssistant({
        query: clean,
        activeIncidents: incidents,
      });
      setResponseInfo(result);
      if (result.intent === "route" && (result.originPlace || result.destinationPlace)) {
        onApplyAssistantRoute(result);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    runQuery(prompt);
  };

  const handleSaveKey = (e) => {
    e.preventDefault();
    saveSessionGroqKey(apiKeyInput);
    setShowKeyBox(false);
  };

  return (
    <div className="space-y-2.5 rounded-xl border border-indigo-800/60 bg-slate-900/95 p-3.5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-300">
          <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
          Asistente Groq IA
        </div>
        <button
          type="button"
          onClick={() => setShowKeyBox((v) => !v)}
          className="flex items-center gap-1 rounded border border-slate-700 px-2 py-0.5 text-[10px] text-slate-300 hover:border-indigo-400"
        >
          <KeyRound className="h-3 w-3" />
          {getSavedGroqKey() ? "Key Groq lista" : "Configurar Groq Key"}
        </button>
      </div>

      {showKeyBox && (
        <form onSubmit={handleSaveKey} className="flex gap-1.5 rounded-lg bg-slate-950 p-2">
          <input
            type="password"
            value={apiKeyInput}
            onChange={(e) => setApiKeyInput(e.target.value)}
            placeholder="gsk_... (solo en sesión)"
            className="flex-1 rounded border border-slate-700 bg-slate-900 px-2 py-1 text-xs text-slate-100"
          />
          <button
            type="submit"
            className="rounded bg-indigo-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-indigo-500"
          >
            Guardar
          </button>
        </form>
      )}

      <form onSubmit={handleSubmit} className="flex gap-1.5">
        <input
          type="text"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Ej. De la UNA al Terminal evitando tráfico..."
          className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading}
          className="flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-60"
        >
          <Send className="h-3.5 w-3.5" />
        </button>
      </form>

      <div className="flex flex-wrap gap-1">
        {QUICK_PROMPTS.map((q, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => {
              setPrompt(q);
              runQuery(q);
            }}
            className="rounded-full border border-slate-700 bg-slate-950 px-2.5 py-1 text-[10px] text-slate-300 transition hover:border-indigo-400 hover:text-indigo-200"
          >
            {q.length > 42 ? `${q.slice(0, 42)}...` : q}
          </button>
        ))}
      </div>

      {responseInfo && (
        <div className="rounded-lg border border-indigo-800/50 bg-indigo-950/30 p-2.5 text-xs text-slate-200">
          <div className="mb-1 flex items-center justify-between text-[10px] text-indigo-300">
            <span>{responseInfo.source === "groq-api" ? "Groq Llama API" : "Intérprete local (respaldo)"}</span>
            <span>Tarifa: {responseInfo.fareId} · {responseInfo.preference}</span>
          </div>
          <p>{responseInfo.reply}</p>
          {routeResult?.found && (
            <div className="mt-1.5 rounded bg-slate-950/80 px-2 py-1 text-[11px] font-semibold text-emerald-300">
              Dijkstra en mapa: {routeResult.totalMinutes} min · {routeResult.boardings}{" "}
              {routeResult.boardings === 1 ? "combi" : "combis"} · S/ {routeResult.totalFarePen.toFixed(2)}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
