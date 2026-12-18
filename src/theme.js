export const CLARO = {
  bg: "#F6F7F9",
  card: "#FFFFFF",
  soft: "#EEF1F5",
  ink: "#0F172A",
  mut: "#64748B",
  ln: "#E2E8F0",
  or: "#F2672A",
  accentSoft: "#FFF3ED",
  yl: "#EAB308",
  ok: "#16A34A",
  err: "#DC2626",
  dark: false,
};

export const OSCURO = {
  bg: "#0B1120",
  card: "#111827",
  soft: "#1E293B",
  ink: "#F8FAFC",
  mut: "#94A3B8",
  ln: "#1F2937",
  or: "#F97316",
  accentSoft: "#2A1810",
  yl: "#FACC15",
  ok: "#22C55E",
  err: "#EF4444",
  dark: true,
};

export const C = { ...CLARO };

export function aplicarTema(oscuro) {
  Object.assign(C, oscuro ? OSCURO : CLARO);
}

export const F = {
  display: "Anton_400Regular",
};