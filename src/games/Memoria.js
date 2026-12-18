import React, { useEffect, useMemo, useRef, useState } from "react";
import { View, Text, Pressable, Dimensions } from "react-native";
import { C, F } from "../theme";
import { rng, mmss } from "../util";
import { Confetti } from "../ui";

const EM = ["🍺", "⚽", "🥩", "🐂", "🔥", "🏆", "🎲", "🎯"];
const CS = Math.floor((Math.min(Dimensions.get("window").width, 420) - 56) / 4);

export default function Memoria({ seed, onFin }) {
  const cards = useMemo(() => {
    const R = rng(seed);
    const a = [...EM, ...EM];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(R() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }, [seed]);

  const [ab, setAb] = useState([]);
  const [ok, setOk] = useState([]);
  const [mov, setMov] = useState(0);
  const [seg, setSeg] = useState(0);
  const [fin, setFin] = useState(null);
  const [conf, setConf] = useState(false);
  const t0 = useRef(Date.now());
  const lock = useRef(false);

  useEffect(() => {
    if (fin) return;
    const id = setInterval(() => setSeg(Math.floor((Date.now() - t0.current) / 1000)), 1000);
    return () => clearInterval(id);
  }, [fin]);

  function tocar(i) {
    if (lock.current || fin || ab.includes(i) || ok.includes(i)) return;
    const n = [...ab, i];
    setAb(n);
    if (n.length === 2) {
      setMov(mov + 1);
      lock.current = true;
      if (cards[n[0]] === cards[n[1]]) {
        const o = [...ok, n[0], n[1]];
        setOk(o);
        setAb([]);
        lock.current = false;
        if (o.length === 16) {
          const s = Math.floor((Date.now() - t0.current) / 1000);
          const r = {
            puntos: Math.max(10, 200 - (mov + 1) * 5 - Math.floor(s / 3)),
            tiempo_seg: s,
            intentos: mov + 1,
            detalle: { moves: mov + 1 },
          };
          setFin(r);
          setConf(true);
          onFin(r);
        }
      } else {
        setTimeout(() => {
          setAb([]);
          lock.current = false;
        }, 750);
      }
    }
  }

  return (
    <View style={{ flex: 1, alignItems: "center", padding: 16 }}>
      <Text style={{ fontFamily: F.display, fontSize: 26, color: C.ink, marginBottom: 12 }}>
        {fin ? `¡Listo! +${fin.puntos} pts` : `⏱ ${mmss(seg)}   ·   ${mov} movimientos`}
      </Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", width: (CS + 8) * 4, gap: 8 }}>
        {cards.map((c, i) => {
          const v = ab.includes(i) || ok.includes(i);
          return (
            <Pressable
              key={i}
              onPress={() => tocar(i)}
              style={{
                width: CS,
                height: CS,
                borderRadius: 12,
                borderWidth: 2.5,
                borderColor: C.ink,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: ok.includes(i) ? C.yl : v ? C.card : C.or,
              }}
            >
              <Text style={{ fontSize: CS * 0.5 }}>{v ? c : "❓"}</Text>
            </Pressable>
          );
        })}
      </View>
      <Confetti show={conf} onEnd={() => setConf(false)} />
    </View>
  );
}
