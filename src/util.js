export const hoy = () => {
  const d = new Date();
  const p = (n) => String(n).padStart(2, "0");
  return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
};

export const mesIni = () => hoy().slice(0, 8) + "01";
export const diaNum = () => Math.floor(new Date(hoy() + "T00:00:00Z") / 864e5);

export const mmss = (s) => {
  s = Math.max(0, Math.round(s || 0));
  return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
};

export const normalizar = (s) =>
  String(s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

export function rng(seed) {
  let a = 0;
  for (const c of String(seed)) a = (a * 31 + c.charCodeAt(0)) >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const fmtD = (d) => {
  const p = (n) => String(n).padStart(2, "0");
  return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
};

export const sumaDias = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return fmtD(d);
};

export const diasHasta = (f) => {
  if (!f || typeof f !== "string") return null;
  const [y, m, d] = f.split("-").map(Number);
  if (!y || !m || !d) return null;
  const t = new Date();
  t.setHours(0, 0, 0, 0);
  return Math.round((new Date(y, m - 1, d) - t) / 864e5);
};

export const fechaValida = (s) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split("-").map(Number);
  const x = new Date(y, m - 1, d);
  return x.getFullYear() === y && x.getMonth() === m - 1 && x.getDate() === d;
};

export function plazoTxt(o, total) {
  if (!o.fecha_limite) return "";
  const d = diasHasta(o.fecha_limite);
  if (d === null) return "";
  if (total >= o.meta) return "✅ Cumplido a tiempo";
  if (d < 0) return `⌛ Venció hace ${-d} ${-d === 1 ? "día" : "días"}`;
  if (d === 0) return "⏳ ¡Vence hoy!";
  const x = Math.max(0, o.meta - total) / d;
  return `⏳ Quedan ${d} ${d === 1 ? "día" : "días"} · hay que sumar ${(Math.round(x * 10) / 10).toString()} por día`;
}

export const b64buf = (s) => {
  const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  s = s.replace(/^data:[^,]*,/, "").replace(/[^A-Za-z0-9+/]/g, "");
  const out = new Uint8Array(Math.floor((s.length * 3) / 4));
  let o = 0;
  for (let i = 0; i < s.length; i += 4) {
    const a = A.indexOf(s[i]);
    const b = A.indexOf(s[i + 1]);
    const c = A.indexOf(s[i + 2]);
    const d = A.indexOf(s[i + 3]);
    out[o++] = (a << 2) | (b >> 4);
    if (c >= 0) out[o++] = ((b & 15) << 4) | (c >> 2);
    if (d >= 0) out[o++] = ((c & 3) << 6) | d;
  }
  return out.buffer.slice(0, o);
};