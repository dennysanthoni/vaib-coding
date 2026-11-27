// Cálculo reproducible de KPIs urbanos de fluidez vial en Puno

export function computeUrbanKpis(incidents = [], timeSavedMin = 0) {
  const active = incidents.filter((i) => i.status === "activo");
  const officialCount = active.filter((i) => i.trust_level === "oficial").length;
  const citizenCount = active.filter((i) => i.trust_level === "ciudadano").length;

  // Cada alerta oficial pesa 3 puntos y cada reporte ciudadano pesa 1 punto sobre la capacidad de corredores
  const weightedLoad = officialCount * 3 + citizenCount * 1;
  const fluidityPct = Math.max(15, Math.min(100, Math.round(100 - weightedLoad * 7)));

  let statusLabel = "Fluido";
  let statusTone = "emerald";
  if (fluidityPct < 50) {
    statusLabel = "Crítico";
    statusTone = "rose";
  } else if (fluidityPct < 80) {
    statusLabel = "Moderado";
    statusTone = "amber";
  }

  return {
    fluidityPct,
    statusLabel,
    statusTone,
    officialCount,
    citizenCount,
    totalActive: active.length,
    timeSavedMin: Math.max(0, Math.round(timeSavedMin)),
  };
}
