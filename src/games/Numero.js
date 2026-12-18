import { Campo } from "../campos";
import React, { useMemo, useState } from "react";
import { View, Text, ScrollView, Alert } from "react-native";
import { C, F } from "../theme";
import { rng } from "../util";
import { Btn, Confetti } from "../ui";

export default function Numero({ seed, onFin }) {
  const sec = useMemo(() => 1 + Math.floor(rng(seed)() * 100), [seed]);
  const [v, setV] = useState("");
  const [h, setH] = useState([]);
  const [fin, setFin] = useState(null);
  const [conf, setConf] = useState(false);

  function probar() {
    const n = Number(v);
    if (!(n >= 1 && n <= 100)) return Alert.alert("Poné un número del 1 al 100");
    setV("");
    const hh = [...h, { n, t: n === sec ? "¡Ese es!" : n < sec ? "⬆ Más alto" : "⬇ Más bajo" }];
    setH(hh);
    if (n === sec) {
      const r = { puntos: Math.max(10, 120 - hh.length * 10), tiempo_seg: null, intentos: hh.length, detalle: {} };
      setFin(r);
      setConf(true);
      onFin(r);
    }
  }

  return (
    <View style={{ flex: 1, padding: 16 }}>
      <Text style={{ fontFamily: F.display, fontSize: 28, color: C.ink, textAlign: "center" }}>
        {fin ? `¡Lo lograste en ${fin.intentos}! +${fin.puntos} pts` : "Adiviná el número del 1 al 100"}
      </Text>
      {!fin && (
        <View style={{ flexDirection: "row", gap: 10, marginVertical: 14 }}>
          <Campo
            value={v}
            onChangeText={setV}
            keyboardType="number-pad"
            placeholder="Tu número"
            style={{ flex: 1, backgroundColor: C.card, borderWidth: 2.5, borderColor: C.ink, borderRadius: 10, padding: 12, fontSize: 20 }}
          />
          <Btn title="Probar" onPress={probar} />
        </View>
      )}
      <ScrollView>
        {[...h].reverse().map((x, i) => (
          <Text key={i} style={{ fontSize: 18, marginBottom: 6, color: C.ink }}>
            <Text style={{ fontWeight: "900" }}>{x.n}</Text>  {x.t}
          </Text>
        ))}
      </ScrollView>
      <Confetti show={conf} onEnd={() => setConf(false)} />
    </View>
  );
}
