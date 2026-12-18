import React, { useEffect, useRef, useState } from "react";
import { View, Text, Pressable } from "react-native";
import { C, F } from "../theme";

export default function Reflejos({ onFin }) {
  const [fase, setFase] = useState("idle"); const [ms, setMs] = useState([]); const [msg, setMsg] = useState(""); const [fin, setFin] = useState(null);
  const t = useRef(0), to = useRef(null);
  useEffect(() => () => clearTimeout(to.current), []);
  const empezar = () => { setFase("espera"); setMsg(""); to.current = setTimeout(() => { t.current = Date.now(); setFase("ya"); }, 1000 + Math.random() * 3000); };
  function reg(d, m) {
    const n = [...ms, d]; setMs(n); setMsg(m);
    if (n.length === 3) { const avg = Math.round(n.reduce((a, b) => a + b, 0) / 3), r = { puntos: Math.max(0, Math.round((600 - avg) / 3)), tiempo_seg: avg / 1000, intentos: 3, detalle: { avg } }; setFin(r); setFase("fin"); onFin(r); }
    else setFase("idle");
  }
  function tocar() {
    if (fase === "espera") { clearTimeout(to.current); reg(600, "¡Muy pronto! (600 ms de castigo)"); }
    else if (fase === "ya") { const d = Date.now() - t.current; reg(d, d + " ms"); }
  }
  const bg = fase === "ya" ? C.or : fase === "espera" ? "#2b2f3a" : C.card;
  const txt = fase === "ya" ? "¡YA!" : fase === "espera" ? "Esperá el naranja…" : fase === "fin" ? `Promedio ${fin.detalle.avg} ms\n+${fin.puntos} pts` : ms.length ? msg + "\nTocá para la ronda " + (ms.length + 1) : "Tocá para empezar la ronda 1 de 3";
  return (
    <Pressable onPress={fase === "idle" ? empezar : fase === "fin" ? undefined : tocar} style={{ flex: 1, margin: 16, borderWidth: 3, borderColor: C.ink, borderRadius: 20, backgroundColor: bg, alignItems: "center", justifyContent: "center", padding: 20 }}>
      <Text style={{ fontFamily: F.display, fontSize: 36, textAlign: "center", color: fase === "espera" ? "#fff" : C.ink }}>{txt}</Text>
      <Text style={{ marginTop: 16, color: fase === "espera" ? "#ccc" : C.mut }}>{ms.map((m) => m + " ms").join("  ·  ")}</Text>
    </Pressable>
  );
}
