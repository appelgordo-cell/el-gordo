import React, { useMemo } from "react";
import { Text, View } from "react-native";
import { C, F } from "../theme";
import { rng } from "../util";
import Pregunta from "./Pregunta";

function generar(seed) {
  const R = rng(seed);
  const ri = (a, b) => a + Math.floor(R() * (b - a + 1));
  const t = ri(0, 5);
  const idx = [0, 1, 2, 3, 4, 5];
  let s = [];
  let pista = "";
  if (t === 0) {
    const a = ri(1, 20);
    const d = ri(2, 9);
    s = idx.map((i) => a + d * i);
    pista = "Mirá cuánto aumenta de un número al siguiente.";
  } else if (t === 1) {
    const a = ri(1, 5);
    const r = ri(2, 4);
    s = idx.map((i) => a * r ** i);
    pista = "Cada número sale de multiplicar el anterior por lo mismo.";
  } else if (t === 2) {
    const o = ri(0, 6);
    s = idx.map((i) => (i + 1 + o) ** 2);
    pista = "Son números multiplicados por sí mismos (n × n).";
  } else if (t === 3) {
    s = [ri(1, 5), ri(1, 5)];
    while (s.length < 6) s.push(s[s.length - 1] + s[s.length - 2]);
    pista = "Cada número es la suma de los dos anteriores.";
  } else if (t === 4) {
    const x = ri(2, 5);
    const y = ri(6, 9);
    s = [ri(1, 10)];
    for (let i = 1; i < 6; i++) s.push(s[i - 1] + (i % 2 ? x : y));
    pista = "Se suman dos números distintos, uno después del otro.";
  } else {
    const a = ri(30, 60);
    const d = ri(3, 8);
    s = idx.map((i) => a - d * i);
    pista = "Va bajando: mirá cuánto resta cada vez.";
  }
  return { vista: s.slice(0, 5), resp: s[5], pista };
}

export default function Secuencia({ seed, onFin }) {
  const q = useMemo(() => generar(seed), [seed]);
  const cuerpo = (
    <View>
      <Text style={{ color: C.mut, marginBottom: 8 }}>¿Qué número sigue?</Text>
      <Text style={{ fontFamily: F.display, fontSize: 34, color: C.ink }}>
        {q.vista.join("  ·  ")}  ·  <Text style={{ color: C.or }}>?</Text>
      </Text>
    </View>
  );
  return (
    <Pregunta
      cuerpo={cuerpo}
      check={(r) => Number(String(r).trim().replace(",", ".")) === q.resp}
      pista={q.pista}
      solucion={String(q.resp)}
      teclado="numbers-and-punctuation"
      onFin={onFin}
    />
  );
}
