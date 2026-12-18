import React, { useEffect, useMemo, useRef, useState } from "react";
import { View, Text, Pressable } from "react-native";
import { C, F } from "../theme";
import { rng } from "../util";
import { Btn } from "../ui";

export default function Calculo({ seed, onFin }) {
  const qs = useMemo(() => {
    const R = rng(seed);
    return Array.from({ length: 90 }, (_, i) => {
      const t = i % 3;
      const k = Math.min(i, 30);
      let a, b, o, r;
      if (t === 0) {
        a = 2 + Math.floor(R() * (20 + k));
        b = 2 + Math.floor(R() * (20 + k));
        o = "+";
        r = a + b;
      } else if (t === 1) {
        a = 10 + Math.floor(R() * (40 + k));
        b = 2 + Math.floor(R() * (a - 2));
        o = "−";
        r = a - b;
      } else {
        a = 2 + Math.floor(R() * 11);
        b = 2 + Math.floor(R() * 11);
        o = "×";
        r = a * b;
      }
      return { q: `${a} ${o} ${b}`, r };
    });
  }, [seed]);

  const [go, setGo] = useState(false);
  const [i, setI] = useState(0);
  const [inp, setInp] = useState("");
  const [ok, setOk] = useState(0);
  const [mal, setMal] = useState(0);
  const [resto, setResto] = useState(60);
  const [fin, setFin] = useState(null);
  const st = useRef({ ok: 0, mal: 0 });
  const t0 = useRef(0);

  useEffect(() => {
    if (!go) return;
    t0.current = Date.now();
    const id = setInterval(() => {
      const left = 60 - (Date.now() - t0.current) / 1000;
      setResto(Math.max(0, Math.ceil(left)));
      if (left <= 0) {
        clearInterval(id);
        const { ok: a, mal: b } = st.current;
        const r = {
          puntos: Math.max(0, a * 10 - b * 5),
          tiempo_seg: 60,
          intentos: a + b,
          detalle: { ok: a, mal: b },
        };
        setFin(r);
        onFin(r);
      }
    }, 250);
    return () => clearInterval(id);
  }, [go]);

  function tecla(d) {
    if (fin) return;
    if (d === "⌫") return setInp(inp.slice(0, -1));
    const n = inp + d;
    setInp(n);
    const actual = qs[i % qs.length];
    if (n.length >= String(actual.r).length) {
      if (Number(n) === actual.r) {
        st.current.ok++;
        setOk((v) => v + 1);
      } else {
        st.current.mal++;
        setMal((v) => v + 1);
      }
      setI((v) => v + 1);
      setInp("");
    }
  }

  if (!go) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 16, padding: 30 }}>
        <Text style={{ textAlign: "center", color: C.ink, fontSize: 16 }}>
          60 segundos. Cada acierto suma 10 puntos y cada error resta 5.
        </Text>
        <Btn title="¡Empezar!" onPress={() => setGo(true)} />
      </View>
    );
  }

  const actual = qs[i % qs.length];

  return (
    <View style={{ flex: 1, alignItems: "center", padding: 16 }}>
      <Text style={{ fontFamily: F.display, fontSize: 36, color: resto <= 10 ? C.or : C.ink }}>⏱ {resto}</Text>
      <Text style={{ color: C.mut, marginBottom: 14 }}>✓ {ok}   ✗ {mal}</Text>
      {fin ? (
        <Text style={{ fontFamily: F.display, fontSize: 34, color: C.ink, marginTop: 30, textAlign: "center" }}>
          ¡Tiempo!{"\n"}+{fin.puntos} pts
        </Text>
      ) : (
        <>
          <Text style={{ fontFamily: F.display, fontSize: 54, color: C.ink }}>{actual.q}</Text>
          <Text style={{ fontFamily: F.display, fontSize: 44, color: C.or, height: 60, borderBottomWidth: 3, borderColor: C.ink, minWidth: 120, textAlign: "center" }}>
            {inp}
          </Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "center", marginTop: 20, gap: 10, width: 260 }}>
            {["1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "⌫"].map((d) => (
              <Pressable
                key={d}
                onPress={() => tecla(d)}
                style={{
                  width: 76,
                  height: 56,
                  borderRadius: 10,
                  borderWidth: 2.5,
                  borderColor: C.ink,
                  backgroundColor: d === "⌫" ? C.yl : C.card,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Text style={{ fontSize: 24, fontWeight: "900" }}>{d}</Text>
              </Pressable>
            ))}
          </View>
        </>
      )}
    </View>
  );
}
