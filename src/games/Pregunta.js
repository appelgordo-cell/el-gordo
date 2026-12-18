import React, { useRef, useState } from "react";
import { View, Text, ScrollView, Animated } from "react-native";
import { C, F } from "../theme";
import { Btn, Card, Confetti } from "../ui";
import { Campo } from "../campos";

const PUNTOS = [100, 60, 30];
// Pregunta con 3 intentos: 100, 60 o 30 puntos según en qué intento se acierte. Después del primer error aparece una pista.
export default function Pregunta({ cuerpo, check, pista, solucion, teclado, onFin }) {
  const [v, setV] = useState(""); const [intentos, setIntentos] = useState(0); const [fin, setFin] = useState(null);
  const [msg, setMsg] = useState(""); const [conf, setConf] = useState(false);
  const t0 = useRef(Date.now()); const sh = useRef(new Animated.Value(0)).current;
  const sacudir = () => Animated.sequence([-1, 1, -1, 1, 0].map((to) => Animated.timing(sh, { toValue: to, duration: 70, useNativeDriver: true }))).start();
  function responder() {
    if (fin || !v.trim()) return;
    const n = intentos + 1, seg = Math.round((Date.now() - t0.current) / 1000); setIntentos(n);
    if (check(v)) { const r = { puntos: PUNTOS[n - 1], tiempo_seg: seg, intentos: n, detalle: { ok: true } }; setFin({ ...r, ok: true }); setConf(true); onFin(r); }
    else if (n >= 3) { const r = { puntos: 0, tiempo_seg: seg, intentos: 3, detalle: { ok: false } }; setFin({ ...r, ok: false }); sacudir(); onFin(r); }
    else { setMsg(n === 1 ? "No es esa. Mirá la pista 👇" : "Casi… te queda un intento."); sacudir(); setV(""); }
  }
  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
      <Animated.View style={{ transform: [{ translateX: sh.interpolate({ inputRange: [-1, 1], outputRange: [-12, 12] }) }] }}>
        <Card>{cuerpo}</Card>
      </Animated.View>
      {(intentos >= 1 || fin) && <Text style={{ color: C.ink, marginBottom: 10 }}>💡 Pista: {pista}</Text>}
      {msg && !fin ? <Text style={{ color: C.or, fontWeight: "800", marginBottom: 8 }}>{msg}</Text> : null}
      {!fin ? (<>
        <Campo label={`Tu respuesta · intento ${Math.min(intentos + 1, 3)} de 3`} placeholder="Escribila acá" value={v} onChangeText={setV} keyboardType={teclado || "default"} autoCapitalize="none" autoCorrect={false} onSubmitEditing={responder}
          style={{ backgroundColor: C.card, borderWidth: 2, borderColor: C.ink, borderRadius: 10, padding: 10, fontSize: 18, marginBottom: 12 }} />
        <Btn title="Responder" onPress={responder} />
      </>) : (
        <Card>
          <Text style={{ fontFamily: F.display, fontSize: 28, color: fin.ok ? "#3a9d5d" : "#d4503a" }}>{fin.ok ? `¡Correcto! +${fin.puntos} pts` : "No salió esta vez"}</Text>
          <Text style={{ marginTop: 6, fontSize: 16, color: C.ink }}>La respuesta era: <Text style={{ fontWeight: "900" }}>{solucion}</Text></Text>
        </Card>
      )}
      <Confetti show={conf} onEnd={() => setConf(false)} />
    </ScrollView>
  );
}
