import React, { useEffect, useRef, useState } from "react";
import { View, Text, Pressable } from "react-native";
import { C, F } from "../theme";

export default function Taps({ onFin }) {
  const [n, setN] = useState(0); const [go, setGo] = useState(false); const [resto, setResto] = useState(10); const [fin, setFin] = useState(null);
  const cnt = useRef(0), t0 = useRef(0);
  useEffect(() => {
    if (!go) return;
    t0.current = Date.now();
    const id = setInterval(() => {
      const left = 10 - (Date.now() - t0.current) / 1000; setResto(Math.max(0, Math.ceil(left)));
      if (left <= 0) { clearInterval(id); const r = { puntos: cnt.current, tiempo_seg: 10, intentos: cnt.current, detalle: { taps: cnt.current } }; setFin(r); onFin(r); }
    }, 100);
    return () => clearInterval(id);
  }, [go]);
  function tap() { if (fin) return; if (!go) setGo(true); cnt.current++; setN(cnt.current); }
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 20 }}>
      <Text style={{ fontFamily: F.display, fontSize: 30, color: C.ink }}>{fin ? `¡${fin.detalle.taps} toques! +${fin.puntos} pts` : go ? `⏱ ${resto}` : "Tocá el botón: 10 segundos"}</Text>
      <Pressable onPress={tap} style={({ pressed }) => ({ width: 220, height: 220, borderRadius: 110, borderWidth: 4, borderColor: C.ink, backgroundColor: fin ? C.card : C.or, alignItems: "center", justifyContent: "center", transform: [{ scale: pressed ? 0.92 : 1 }] })}>
        <Text style={{ fontFamily: F.display, fontSize: 80, color: C.ink }}>{n}</Text></Pressable>
    </View>
  );
}
