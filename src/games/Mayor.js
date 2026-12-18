import React, { useMemo, useState } from "react";
import { View, Text } from "react-native";
import { C, F } from "../theme";
import { rng } from "../util";
import { Btn, Confetti } from "../ui";

const NM = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
const Carta = ({ v, rojo }) => (
  <View
    style={{
      width: 130,
      height: 180,
      borderRadius: 16,
      borderWidth: 3,
      borderColor: C.ink,
      backgroundColor: rojo ? C.or : C.card,
      alignItems: "center",
      justifyContent: "center",
    }}
  >
    <Text style={{ fontFamily: F.display, fontSize: 80, color: C.ink }}>{NM[v - 1]}</Text>
  </View>
);

export default function Mayor({ seed, onFin }) {
  const sq = useMemo(() => {
    const R = rng(seed);
    return Array.from({ length: 60 }, () => 1 + Math.floor(R() * 13));
  }, [seed]);

  const [i, setI] = useState(0);
  const [fin, setFin] = useState(null);
  const [conf, setConf] = useState(false);

  function elegir(mayor) {
    if (fin) return;
    const a = sq[i];
    const b = sq[i + 1];
    const ok = b === a || (mayor ? b > a : b < a);
    if (ok && i + 1 < 59) {
      setI(i + 1);
      return;
    }
    const racha = ok ? i + 1 : i;
    const r = { puntos: racha * 10, tiempo_seg: null, intentos: racha + 1, detalle: { racha } };
    setFin({ ...r, b, ok });
    setConf(racha >= 5);
    onFin(r);
  }

  return (
    <View style={{ flex: 1, alignItems: "center", padding: 16 }}>
      <Text style={{ fontFamily: F.display, fontSize: 26, color: C.ink, textAlign: "center" }}>
        {fin ? `Racha de ${fin.detalle.racha} · +${fin.puntos} pts` : `Racha: ${i}`}
      </Text>
      <Text style={{ color: C.mut, marginBottom: 16 }}>La siguiente carta, ¿es mayor o menor? (igual cuenta como acierto)</Text>
      <View style={{ flexDirection: "row", gap: 16, alignItems: "center" }}>
        <Carta v={sq[i]} />
        <Text style={{ fontSize: 30 }}>➡</Text>
        {fin ? (
          <Carta v={fin.b} rojo />
        ) : (
          <View
            style={{
              width: 130,
              height: 180,
              borderRadius: 16,
              borderWidth: 3,
              borderColor: C.ink,
              borderStyle: "dashed",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text style={{ fontSize: 50 }}>❓</Text>
          </View>
        )}
      </View>
      {!fin && (
        <View style={{ flexDirection: "row", gap: 14, marginTop: 28 }}>
          <Btn title="⬆ Mayor" onPress={() => elegir(true)} />
          <Btn title="⬇ Menor" onPress={() => elegir(false)} />
        </View>
      )}
      <Confetti show={conf} onEnd={() => setConf(false)} />
    </View>
  );
}
