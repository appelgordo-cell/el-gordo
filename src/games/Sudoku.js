import React, { useEffect, useMemo, useRef, useState } from "react";
import { View, Text, Pressable, Dimensions } from "react-native";
import { C, F } from "../theme";
import { rng, mmss } from "../util";
import { Confetti } from "../ui";

const S = Math.floor(Math.min(Dimensions.get("window").width - 28, 420) / 9);

function crear(seed) {
  const R = rng(seed);
  const sh = (a) => {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(R() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const dg = sh([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  const perm = () => sh([0, 1, 2]).flatMap((b) => sh([0, 1, 2]).map((x) => b * 3 + x));
  const rows = perm();
  const cols = perm();
  const g = rows.map((r) => cols.map((c) => dg[(r * 3 + Math.floor(r / 3) + c) % 9]));
  sh([...Array(81).keys()]).slice(0, 42).forEach((i) => {
    g[Math.floor(i / 9)][i % 9] = 0;
  });
  return g;
}

function conflictos(b) {
  const s = new Set();
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const v = b[r][c];
      if (!v) continue;
      for (let r2 = 0; r2 < 9; r2++) {
        for (let c2 = 0; c2 < 9; c2++) {
          if (
            (r2 !== r || c2 !== c) &&
            b[r2][c2] === v &&
            (r2 === r || c2 === c || (Math.floor(r2 / 3) === Math.floor(r / 3) && Math.floor(c2 / 3) === Math.floor(c / 3)))
          ) {
            s.add(r + "," + c);
          }
        }
      }
    }
  }
  return s;
}

export default function Sudoku({ seed, onFin }) {
  const g0 = useMemo(() => crear(seed), [seed]);
  const [b, setB] = useState(() => g0.map((r) => r.slice()));
  const [sel, setSel] = useState(null);
  const [seg, setSeg] = useState(0);
  const [fin, setFin] = useState(null);
  const [conf, setConf] = useState(false);
  const t0 = useRef(Date.now());

  useEffect(() => {
    setB(g0.map((r) => r.slice()));
    setSel(null);
    setSeg(0);
    setFin(null);
    setConf(false);
    t0.current = Date.now();
  }, [g0]);

  useEffect(() => {
    if (fin) return;
    const id = setInterval(() => setSeg(Math.floor((Date.now() - t0.current) / 1000)), 1000);
    return () => clearInterval(id);
  }, [fin]);

  const malos = useMemo(() => conflictos(b), [b]);

  function poner(v) {
    if (!sel || fin) return;
    const [r, c] = sel;
    if (g0[r][c]) return;
    const n = b.map((x) => x.slice());
    n[r][c] = v;
    setB(n);
    if (n.every((x) => x.every((y) => y)) && conflictos(n).size === 0) {
      const s = Math.floor((Date.now() - t0.current) / 1000);
      const res = { puntos: Math.max(20, 300 - Math.floor(s / 5)), tiempo_seg: s, intentos: 1, detalle: {} };
      setFin(res);
      setConf(true);
      onFin(res);
    }
  }

  return (
    <View style={{ flex: 1, alignItems: "center", padding: 12 }}>
      <Text style={{ fontFamily: F.display, fontSize: 30, color: C.ink, marginBottom: 8 }}>
        {fin ? `¡Listo! ${mmss(fin.tiempo_seg)} · +${fin.puntos} pts` : "⏱ " + mmss(seg)}
      </Text>
      <View style={{ borderWidth: 3, borderColor: C.ink, backgroundColor: C.card }}>
        {b.map((fila, r) => (
          <View key={r} style={{ flexDirection: "row" }}>
            {fila.map((v, c) => {
              const fijo = g0[r][c] !== 0;
              const s = sel && sel[0] === r && sel[1] === c;
              const mal = malos.has(r + "," + c);
              return (
                <Pressable
                  key={c}
                  onPress={() => setSel([r, c])}
                  style={{
                    width: S,
                    height: S,
                    alignItems: "center",
                    justifyContent: "center",
                    borderRightWidth: c % 3 === 2 && c < 8 ? 2.5 : 0.5,
                    borderBottomWidth: r % 3 === 2 && r < 8 ? 2.5 : 0.5,
                    borderColor: C.ink,
                    backgroundColor: s ? C.yl : mal ? "#ffd2d2" : fijo ? "#ebe3c2" : C.card,
                  }}
                >
                  <Text style={{ fontSize: S * 0.55, fontWeight: fijo ? "900" : "600", color: fijo ? C.ink : "#d4501a" }}>
                    {v || ""}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "center", marginTop: 16, gap: 8 }}>
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((n) => (
          <Pressable
            key={n}
            onPress={() => poner(n)}
            style={{
              width: 52,
              height: 48,
              borderRadius: 9,
              borderWidth: 2.5,
              borderColor: C.ink,
              backgroundColor: n ? C.card : C.yl,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text style={{ fontSize: 20, fontWeight: "900" }}>{n || "⌫"}</Text>
          </Pressable>
        ))}
      </View>
      <Confetti show={conf} onEnd={() => setConf(false)} />
    </View>
  );
}
