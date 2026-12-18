export const mezcla = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const FN = { liga: "Liga", elim: "Eliminación directa", grupos: "Grupos + eliminación", sorteo: "Sorteo de orden" };

export function rr2(p) {
  const a = p.slice(); if (a.length % 2) a.push(null);
  const n = a.length, o = [];
  for (let r = 0; r < n - 1; r++) { const m = []; for (let i = 0; i < n / 2; i++) { const x = a[i], y = a[n - 1 - i]; if (x && y) m.push([x, y]); } o.push(m); a.splice(1, 0, a.pop()); }
  return o;
}
export function koRound(l, r) {
  let sz = 1; while (sz < l.length) sz *= 2;
  let by = sz - l.length, i = 0; const o = [];
  while (i < l.length) {
    if (by > 0) { o.push({ s: "K", g: 0, r, a: l[i], b: null, sa: 1, sb: 0 }); by--; i++; }
    else { o.push({ s: "K", g: 0, r, a: l[i], b: l[i + 1], sa: "", sb: "" }); i += 2; }
  }
  return o;
}
export const win = (m) => { if (m.b == null) return m.a; if (m.sa === "" || m.sb === "") return null; return +m.sa > +m.sb ? m.a : +m.sa < +m.sb ? m.b : null; };
export const isDone = (m) => m.b == null || (m.sa !== "" && m.sb !== "");
export function tabla(pl, ms) {
  const s = {}; pl.forEach((p) => { s[p] = { n: p, pj: 0, g: 0, e: 0, p: 0, gf: 0, gc: 0, pts: 0 }; });
  ms.forEach((m) => {
    if (m.sa === "" || m.sb === "" || !s[m.a] || !s[m.b]) return;
    const a = s[m.a], b = s[m.b], x = +m.sa, y = +m.sb;
    a.pj++; b.pj++; a.gf += x; a.gc += y; b.gf += y; b.gc += x;
    if (x > y) { a.g++; b.p++; a.pts += 3; } else if (x < y) { b.g++; a.p++; b.pts += 3; } else { a.e++; b.e++; a.pts++; b.pts++; }
  });
  return Object.values(s).sort((a, b) => b.pts - a.pts || (b.gf - b.gc) - (a.gf - a.gc) || b.gf - a.gf || a.n.localeCompare(b.n));
}
export function champ(d) {
  if (!d || d.fmt === "sorteo") return null;
  if (d.ko) { const l = d.ms.filter((m) => m.s === "K" && m.r === d.ko); return l.length === 1 ? win(l[0]) : null; }
  if (d.fmt === "liga" && d.ms.length && d.ms.every(isDone)) return tabla(d.pl, d.ms)[0].n;
  return null;
}
export function crearT(fmt, pl) {
  const d = { fmt, pl, ms: [], ko: 0 };
  const gr = (l, gi) => rr2(l).forEach((r, i) => r.forEach((m) => d.ms.push({ s: fmt === "liga" ? "L" : "G", g: gi, r: i, a: m[0], b: m[1], sa: "", sb: "" })));
  if (fmt === "sorteo") d.order = mezcla(pl);
  else if (fmt === "liga") gr(mezcla(pl), 0);
  else if (fmt === "grupos") { const s = mezcla(pl), ng = Math.max(1, Math.round(s.length / 4)); d.gr = Array.from({ length: ng }, () => []); s.forEach((x, i) => d.gr[i % ng].push(x)); d.gr.forEach((g, gi) => gr(g, gi)); }
  else { d.ms = koRound(mezcla(pl), 1); d.ko = 1; }
  return d;
}
export function genKO(d) {
  const t = JSON.parse(JSON.stringify(d)), F = [], Sd = [];
  t.gr.forEach((g, gi) => { const r = tabla(g, t.ms.filter((m) => m.s !== "K" && m.g === gi)); F.push(r[0].n); if (r[1]) Sd.push(r[1].n); });
  let l = []; if (Sd.length === F.length) F.forEach((x, i) => l.push(x, Sd[(i + 1) % Sd.length])); else l = F.concat(Sd);
  t.ms = t.ms.concat(koRound(l, 1)); t.ko = 1; return t;
}
export function sigRonda(d) {
  const t = JSON.parse(JSON.stringify(d)), w = t.ms.filter((m) => m.s === "K" && m.r === t.ko).map(win);
  t.ko++; t.ms = t.ms.concat(koRound(w, t.ko)); return t;
}
export const nombreRonda = (n, r) => (n === 1 ? "Final" : n === 2 ? "Semifinales" : n === 4 ? "Cuartos de final" : "Ronda " + r);
export const sinInv = (s) => String(s).replace(/\s*\(inv\.\)$/i, "").trim();
export const nombreEq = (e, i) => (e.length <= 3 ? e.map(sinInv).join(" + ") : "Equipo " + (i + 1));
