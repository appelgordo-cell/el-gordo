import React, { useCallback, useState } from "react";
import { View, Text, ScrollView, Alert } from "react-native";
import { supabase } from "../supabase";
import { useLive } from "../live";
import { C, F } from "../theme";
import { useApp } from "../ctx";
import { hoy, mesIni, mmss } from "../util";
import { Card, Avatar, Btn, Appear, Titulo, Pantalla, SeccionBanner } from "../ui";
import { PALABRAS } from "../games/palabras";
import Wordle from "../games/Wordle";
import Sudoku from "../games/Sudoku";
import Calculo from "../games/Calculo";
import Reflejos from "../games/Reflejos";
import Memoria from "../games/Memoria";
import Numero from "../games/Numero";
import Mayor from "../games/Mayor";
import Taps from "../games/Taps";
import Acertijo from "../games/Acertijo";
import Secuencia from "../games/Secuencia";
import Buscaminas from "../games/Buscaminas";
import { ACERTIJOS } from "../games/acertijos";

const hash32 = (s) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};

const seedDia = (k) => `${k}-${hoy()}`;
const pickDia = (k, len) => hash32(seedDia(k)) % len;

const PALABRAS_5 = PALABRAS.filter((p) => typeof p === "string" && p.trim().length === 5);
const POOL_PALABRAS = PALABRAS_5.length ? PALABRAS_5 : PALABRAS;

const JUEGOS = [
  {
    k: "wordle",
    t: "Wordle",
    i: "🔤",
    d: "Adiviná la palabra de 5 letras en 6 intentos. Menos intentos, más puntos.",
    props: () => ({ palabra: POOL_PALABRAS[pickDia("wordle", POOL_PALABRAS.length)], seed: seedDia("wordle") }),
    G: Wordle,
  },
  { k: "sudoku", t: "Sudoku", i: "🧩", d: "Completá la grilla. Mientras más rápido, más puntos.", props: () => ({ seed: seedDia("sudoku") }), G: Sudoku },
  { k: "calculo", t: "Cálculo mental", i: "🧮", d: "60 segundos de cuentas. +10 por acierto, −5 por error.", props: () => ({ seed: seedDia("calc") }), G: Calculo },
  { k: "reflejos", t: "Reflejos", i: "⚡", d: "Tocá apenas se ponga naranja. 3 rondas, promedio.", props: () => ({}), G: Reflejos },
  { k: "memoria", t: "Memoria", i: "🃏", d: "Encontrá los 8 pares con la menor cantidad de movimientos.", props: () => ({ seed: seedDia("mem") }), G: Memoria },
  { k: "numero", t: "Número secreto", i: "🔢", d: "Adiviná el número del 1 al 100. Menos intentos, más puntos.", props: () => ({ seed: seedDia("num") }), G: Numero },
  { k: "mayor", t: "Mayor o menor", i: "🎴", d: "Adiviná si la próxima carta es mayor o menor. Cada acierto suma 10.", props: () => ({ seed: seedDia("may") }), G: Mayor },
  { k: "taps", t: "Tap rápido", i: "👆", d: "Tocá el botón todas las veces que puedas en 10 segundos.", props: () => ({}), G: Taps },
  {
    k: "acertijo",
    t: "Acertijo del día",
    i: "🤔",
    d: "Un acertijo nuevo por día. Tenés 3 intentos y una pista.",
    props: () => ({ idx: pickDia("acertijo", ACERTIJOS.length), seed: seedDia("acertijo") }),
    G: Acertijo,
  },
  { k: "secuencia", t: "Secuencia numérica", i: "📈", d: "¿Qué número sigue? Descubrí la regla en 3 intentos.", props: () => ({ seed: seedDia("sec") }), G: Secuencia },
  { k: "minas", t: "Buscaminas", i: "💣", d: "Despejá el tablero de 8×8 sin pisar las 10 minas.", props: () => ({ seed: seedDia("minas") }), G: Buscaminas },
];

const det = (r) => {
  const d = r.detalle || {};
  switch (r.juego) {
    case "wordle":
      return `${r.intentos}/6${r.puntos ? "" : " ✗"} · ${mmss(r.tiempo_seg || 0)}`;
    case "sudoku":
      return mmss(r.tiempo_seg || 0);
    case "calculo":
      return `${d.ok ?? 0} ✓ · ${d.mal ?? 0} ✗`;
    case "reflejos":
      return `${d.avg ?? "-"} ms`;
    case "memoria":
      return `${d.moves ?? "-"} mov. · ${mmss(r.tiempo_seg || 0)}`;
    case "numero":
      return `${r.intentos} intentos`;
    case "mayor":
      return `racha ${d.racha ?? 0}`;
    case "taps":
      return `${d.taps ?? 0} toques`;
    case "acertijo":
    case "secuencia":
      return `${r.intentos} ${r.intentos === 1 ? "intento" : "intentos"}${r.puntos ? "" : " ✗"}`;
    case "minas":
      return `${d.gano ? "✓" : "💥"} · ${mmss(r.tiempo_seg || 0)}`;
    default:
      return "";
  }
};

export default function Juegos() {
  const { yo, members } = useApp();
  const [rows, setRows] = useState([]);
  const [jug, setJug] = useState(null);
  const [pend, setPend] = useState(null);

  const cargar = useCallback(async () => {
    const { data } = await supabase.from("juegos_resultados").select("*").gte("dia", mesIni());
    if (data) setRows(data);
  }, []);
  useLive(["juegos_resultados"], cargar);

  const mp = (id) => members.find((m) => m.id === id);
  const hoyR = rows.filter((r) => r.dia === hoy());
  const mio = (k) => yo && hoyR.find((r) => r.juego === k && r.member_id === yo.id);

  async function guardar(k, r) {
    if (!yo) return;
    const { error } = await supabase
      .from("juegos_resultados")
      .upsert({ member_id: yo.id, juego: k, dia: hoy(), ...r }, { onConflict: "member_id,juego,dia", ignoreDuplicates: true });
    if (error) setPend({ k, r, msg: error.message });
    else {
      setPend(null);
      cargar();
    }
  }

  const mes = Object.values(
    rows.reduce((a, r) => {
      const x = a[r.member_id] || (a[r.member_id] = { id: r.member_id, pts: 0, dias: new Set() });
      x.pts += r.puntos;
      x.dias.add(r.dia);
      return a;
    }, {})
  ).sort((a, b) => b.pts - a.pts);

  const J = JUEGOS.find((j) => j.k === jug);

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        <SeccionBanner source={require("../../assets/banners/juegos.jpeg")} />
        <Titulo>JUEGOS DIARIOS</Titulo>
        {pend && (
          <Card>
            <Text style={{ color: C.err, fontWeight: "800" }}>No se pudo guardar tu resultado: {pend.msg}</Text>
            <View style={{ marginTop: 8 }}>
              <Btn title="Reintentar" onPress={() => guardar(pend.k, pend.r)} />
            </View>
          </Card>
        )}
        <Text style={{ color: C.mut, marginBottom: 12 }}>Un intento por día en cada juego. Todos juegan lo mismo y los puntos se suman en el ranking del mes.</Text>
        {JUEGOS.map((j, n) => {
          const m = mio(j.k);
          const top = hoyR
            .filter((r) => r.juego === j.k)
            .sort((a, b) => b.puntos - a.puntos)
            .slice(0, 3);
          return (
            <Appear key={j.k} i={n}>
              <Card>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                  <Text style={{ fontSize: 32 }}>{j.i}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontWeight: "900", fontSize: 18, color: C.ink }}>{j.t}</Text>
                    <Text style={{ color: C.mut, fontSize: 13 }}>{j.d}</Text>
                  </View>
                </View>
                <View style={{ marginTop: 10 }}>
                  {m ? (
                    <Text style={{ fontWeight: "900", color: C.or }}>✅ Ya jugaste hoy: {m.puntos} pts</Text>
                  ) : (
                    <Btn title={yo ? "Jugar hoy" : "Elegí quién sos"} onPress={() => (yo ? setJug(j.k) : Alert.alert("Primero elegí quién sos"))} />
                  )}
                </View>
                {top.length > 0 && (
                  <View style={{ marginTop: 10, borderTopWidth: 1.5, borderStyle: "dashed", borderColor: C.ln, paddingTop: 8 }}>
                    {top.map((r, i) => (
                      <View key={r.id} style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 4 }}>
                        <Text style={{ width: 24 }}>{["🥇", "🥈", "🥉"][i]}</Text>
                        <Avatar m={mp(r.member_id)} size={26} />
                        <Text style={{ flex: 1, fontWeight: "700", color: C.ink }}>
                          {mp(r.member_id)?.apodo} <Text style={{ color: C.mut, fontWeight: "400" }}>{det(r)}</Text>
                        </Text>
                        <Text style={{ fontWeight: "900", color: C.ink }}>{r.puntos}</Text>
                      </View>
                    ))}
                  </View>
                )}
              </Card>
            </Appear>
          );
        })}
        <Titulo size={24}>RANKING DEL MES</Titulo>
        {mes.length === 0 && <Text style={{ color: C.mut }}>Todavía nadie jugó este mes.</Text>}
        {mes.map((x, i) => (
          <Appear key={x.id} i={i}>
            <Card>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                <Text style={{ width: 30, fontSize: 20 }}>{["🥇", "🥈", "🥉"][i] || i + 1 + "."}</Text>
                <Avatar m={mp(x.id)} size={38} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: "900", color: C.ink }}>{mp(x.id)?.apodo}</Text>
                  <Text style={{ color: C.mut, fontSize: 12 }}>
                    {x.dias.size} {x.dias.size === 1 ? "día jugado" : "días jugados"}
                  </Text>
                </View>
                <Text style={{ fontFamily: F.display, fontSize: 24, color: C.or }}>{x.pts}</Text>
              </View>
            </Card>
          </Appear>
        ))}
      </ScrollView>
      {J && (
        <Pantalla titulo={J.t.toUpperCase()} onClose={() => setJug(null)}>
          <J.G {...J.props()} onFin={(r) => guardar(J.k, r)} />
        </Pantalla>
      )}
    </View>
  );
}
