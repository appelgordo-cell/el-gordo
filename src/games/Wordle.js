import React, { useRef, useState } from "react";
import { View, Text, Pressable } from "react-native";
import { C, F } from "../theme";
import { Btn, Confetti } from "../ui";

const FILAS = ["QWERTYUIOP", "ASDFGHJKL", "OZXCVBNM⌫"];
const COL = { 2: "#3a9d5d", 1: C.yl, 0: "#8c93a3" };
function evalua(g, p) {
  const r = Array(5).fill(0), u = p.split("");
  for (let i = 0; i < 5; i++) if (g[i] === p[i]) { r[i] = 2; u[i] = null; }
  for (let i = 0; i < 5; i++) if (r[i] === 0) { const k = u.indexOf(g[i]); if (k > -1) { r[i] = 1; u[k] = null; } }
  return r;
}
export default function Wordle({ palabra, onFin }) {
  const [gs, setGs] = useState([]); const [cur, setCur] = useState(""); const [fin, setFin] = useState(null);
  const [msg, setMsg] = useState(""); const [conf, setConf] = useState(false); const t0 = useRef(Date.now());
  const est = {}; gs.forEach((g) => evalua(g, palabra).forEach((s, i) => { est[g[i]] = Math.max(est[g[i]] ?? -1, s); }));
  function tecla(k) {
    if (fin) return;
    if (k === "⌫") return setCur(cur.slice(0, -1));
    if (k === "OK") {
      if (cur.length < 5) { setMsg("Faltan letras"); setTimeout(() => setMsg(""), 1200); return; }
      const n = [...gs, cur]; setGs(n); setCur("");
      const ok = cur === palabra;
      if (ok || n.length === 6) {
        const r = { puntos: ok ? 100 - (n.length - 1) * 15 : 0, tiempo_seg: Math.round((Date.now() - t0.current) / 1000), intentos: n.length, detalle: { ok } };
        setFin(r); if (ok) setConf(true); onFin(r);
      }
      return;
    }
    if (cur.length < 5) setCur(cur + k);
  }
  return (
    <View style={{ flex: 1, alignItems: "center", padding: 12 }}>
      <Text style={{ height: 22, color: C.or, fontWeight: "800" }}>{msg}</Text>
      {[...Array(6)].map((_, i) => {
        const g = i < gs.length ? gs[i] : i === gs.length ? cur : ""; const ev = i < gs.length ? evalua(gs[i], palabra) : null;
        return (<View key={i} style={{ flexDirection: "row", gap: 6, marginBottom: 6 }}>
          {[...Array(5)].map((_, j) => (<View key={j} style={{ width: 54, height: 54, borderWidth: 2.5, borderColor: C.ink, borderRadius: 8, alignItems: "center", justifyContent: "center", backgroundColor: ev ? COL[ev[j]] : C.card }}>
            <Text style={{ fontFamily: F.display, fontSize: 28, color: ev && ev[j] === 0 ? "#fff" : C.ink }}>{g[j] || ""}</Text></View>))}
        </View>);
      })}
      <View style={{ marginTop: 14, width: "100%" }}>
        {FILAS.map((f, r) => (<View key={r} style={{ flexDirection: "row", justifyContent: "center", marginBottom: 6 }}>
          {f.split("").map((k) => { const key = k === "O" && r === 2 ? "OK" : k; const e = est[k]; return (
            <Pressable key={key} onPress={() => tecla(key)} style={{ flex: key.length > 1 || k === "⌫" ? 1.5 : 1, maxWidth: 52, height: 48, marginHorizontal: 2, borderRadius: 7, borderWidth: 2, borderColor: C.ink, alignItems: "center", justifyContent: "center", backgroundColor: key === "OK" ? C.yl : e !== undefined && key.length === 1 ? COL[e] : C.card }}>
              <Text style={{ fontWeight: "900", color: e === 0 ? "#fff" : C.ink }}>{key}</Text></Pressable>); })}
        </View>))}
      </View>
      {fin && <View style={{ marginTop: 10, alignItems: "center", gap: 8 }}>
        <Text style={{ fontFamily: F.display, fontSize: 24, color: C.ink }}>{fin.detalle.ok ? `¡Bien! +${fin.puntos} pts` : `Era ${palabra}`}</Text>
      </View>}
      <Confetti show={conf} onEnd={() => setConf(false)} />
    </View>
  );
}
