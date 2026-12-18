import React, { useCallback, useEffect, useRef, useState } from "react";
import { View, Text, ScrollView, Pressable, Modal, Alert, Animated } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Campo } from "../campos";
import { supabase } from "../supabase";
import { useLive } from "../live";
import { C, F } from "../theme";
import { useApp } from "../ctx";
import { Card, Avatar, Btn, Appear, Titulo, Confetti, Pantalla, SeccionBanner } from "../ui";
import { mezcla, FN, crearT, champ, tabla, win, isDone, genKO, sigRonda, nombreRonda, sinInv, nombreEq } from "../torneoLogic";

const inp = { backgroundColor: C.card, borderWidth: 2, borderColor: C.ink, borderRadius: 10, padding: 10, fontSize: 16, marginBottom: 10 };

function Nom({ n, eq, members, size = 24, right, style }) {
  const mp = (a) => members.find((m) => m.apodo.toLowerCase() === sinInv(a).toLowerCase());
  const lista = eq && eq[n] ? eq[n].slice(0, 3) : [n];
  return (
    <View style={[{ flexDirection: right ? "row-reverse" : "row", alignItems: "center", gap: 6, flex: 1 }, style]}>
      <View style={{ flexDirection: "row" }}>
        {lista.map((a, i) => (
          <View key={i} style={{ marginLeft: i ? -size * 0.35 : 0 }}>
            <Avatar m={mp(a) || { apodo: sinInv(a)[0] || "?" }} size={size} />
          </View>
        ))}
      </View>
      <Text numberOfLines={1} style={{ flexShrink: 1, fontWeight: "700", color: C.ink, textAlign: right ? "right" : "left", fontSize: size > 30 ? 20 : 14 }}>
        {n}
      </Text>
    </View>
  );
}

function Tabla({ rows, eq, members }) {
  const col = (t, b) => <Text style={{ width: 28, textAlign: "center", fontWeight: b ? "900" : "500", color: C.ink }}>{t}</Text>;
  return (
    <View style={{ marginTop: 6 }}>
      <View style={{ flexDirection: "row", borderBottomWidth: 2, borderColor: C.ink, paddingBottom: 4 }}>
        <Text style={{ width: 22, fontWeight: "800", color: C.ink }}>#</Text>
        <Text style={{ flex: 1, fontWeight: "800", color: C.ink }}>Jugador</Text>
        {["PJ", "G", "E", "P", "DG", "Pts"].map((h) => (
          <Text key={h} style={{ width: 28, textAlign: "center", fontWeight: "800", color: C.ink }}>
            {h}
          </Text>
        ))}
      </View>
      {rows.map((r, i) => (
        <View key={r.n} style={{ flexDirection: "row", alignItems: "center", paddingVertical: 5, borderBottomWidth: 1.5, borderStyle: "dashed", borderColor: C.ln }}>
          <Text style={{ width: 22, fontWeight: "800", color: C.ink }}>{i + 1}</Text>
          <Nom n={r.n} eq={eq} members={members} size={22} />
          {col(r.pj)}
          {col(r.g)}
          {col(r.e)}
          {col(r.p)}
          {col(r.gf - r.gc)}
          {col(r.pts, true)}
        </View>
      ))}
    </View>
  );
}

function Partido({ m, i, eq, members, onPress }) {
  if (m.b == null) return <Text style={{ color: C.mut, paddingVertical: 8 }}>{m.a} pasa directo</Text>;
  const p = m.sa !== "" && m.sb !== "";
  return (
    <Pressable onPress={() => onPress(i)} style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 9, borderBottomWidth: 1.5, borderStyle: "dashed", borderColor: C.ln }}>
      <Nom n={m.a} eq={eq} members={members} size={26} />
      <View style={{ backgroundColor: p ? C.yl : C.bg, borderWidth: 2, borderColor: C.ink, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 3, minWidth: 64, alignItems: "center" }}>
        <Text style={{ fontWeight: "900", color: C.ink }}>{p ? `${m.sa} - ${m.sb}` : "vs"}</Text>
      </View>
      <Nom n={m.b} eq={eq} members={members} size={26} right />
    </Pressable>
  );
}

function Resultado({ m, onClose, onOk }) {
  const [a, setA] = useState(String(m.sa));
  const [b, setB] = useState(String(m.sb));
  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: "#000a", justifyContent: "center", padding: 24 }}>
        <Card>
          <Titulo size={22}>CARGAR RESULTADO</Titulo>
          <Text style={{ fontWeight: "800", color: C.ink }}>{m.a}</Text>
          <Campo value={a} onChangeText={setA} keyboardType="number-pad" style={inp} />
          <Text style={{ fontWeight: "800", color: C.ink }}>{m.b}</Text>
          <Campo value={b} onChangeText={setB} keyboardType="number-pad" style={inp} />
          <View style={{ flexDirection: "row", gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Btn secondary title="Cancelar" onPress={onClose} />
            </View>
            <View style={{ flex: 1 }}>
              <Btn title="Guardar" onPress={() => onOk(a.trim(), b.trim())} />
            </View>
          </View>
        </Card>
      </View>
    </Modal>
  );
}

function Campeon({ n, eq, members, onTap }) {
  const s = useRef(new Animated.Value(0)).current;
  const b = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(s, { toValue: 1, useNativeDriver: true, bounciness: 16 }).start();
    Animated.loop(
      Animated.sequence([Animated.timing(b, { toValue: 1, duration: 500, useNativeDriver: true }), Animated.timing(b, { toValue: 0, duration: 500, useNativeDriver: true })]),
      { iterations: 5 }
    ).start();
  }, []);
  return (
    <Animated.View style={{ transform: [{ scale: s }], marginBottom: 16 }}>
      <LinearGradient colors={[C.yl, C.or]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderWidth: 3, borderColor: C.ink, borderRadius: 18, padding: 16, alignItems: "center" }}>
        <Pressable onPress={onTap}>
          <Animated.Text
            style={{
              fontSize: 68,
              textAlign: "center",
              transform: [{ translateY: b.interpolate({ inputRange: [0, 1], outputRange: [0, -16] }) }, { rotate: b.interpolate({ inputRange: [0, 1], outputRange: ["-6deg", "6deg"] }) }],
            }}
          >
            🏆
          </Animated.Text>
        </Pressable>
        <Text style={{ fontFamily: F.display, fontSize: 36, color: C.ink, textShadowColor: "#fffaf0", textShadowOffset: { width: 2, height: 2 }, textShadowRadius: 0 }}>¡CAMPEÓN!</Text>
        <Nom n={n} eq={eq} members={members} size={44} style={{ flex: 0, marginTop: 8 }} />
      </LinearGradient>
    </Animated.View>
  );
}

function Detalle({ row, members, guardar, borrar, onClose }) {
  const d = row.data;
  const eq = d.eq;
  const [res, setRes] = useState(null);
  const [conf, setConf] = useState(false);
  const c = champ(d);

  useEffect(() => {
    if (c && !d.cel) setConf(true);
    if (c && (!d.cel || d.campeon !== c)) guardar(row.id, { ...d, cel: true, campeon: c });
    else if (!c && d.campeon) guardar(row.id, { ...d, campeon: null });
  }, [c]);

  const gs = d.fmt === "liga" ? [d.pl] : d.fmt === "grupos" ? d.gr : null;
  const P = (i) => <Partido key={i} m={d.ms[i]} i={i} eq={eq} members={members} onPress={setRes} />;

  function aplicar(sa, sb) {
    if (sa === "" || sb === "") return Alert.alert("Completá los dos resultados");
    const nd = JSON.parse(JSON.stringify(d));
    const m = nd.ms[res];
    if (m.s === "K" && sa === sb) return Alert.alert("En eliminación no hay empate", "Cargá el resultado final, con penales.");
    m.sa = sa;
    m.sb = sb;
    guardar(row.id, nd);
    setRes(null);
  }

  const idx = (f) => d.ms.map((m, i) => (f(m) ? i : -1)).filter((i) => i >= 0);
  let mx = 0;
  d.ms.forEach((m) => {
    if (m.s !== "K" && m.r > mx) mx = m.r;
  });
  const hayKO = d.ms.some((m) => m.s === "K");
  const rondas = [];
  for (let r = 1; r <= d.ko; r++) rondas.push(r);
  const ultima = d.ms.filter((m) => m.s === "K" && m.r === d.ko).map(win);

  return (
    <Pantalla titulo={row.nombre.toUpperCase()} onClose={onClose}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 50 }}>
        <Text style={{ color: C.mut, marginBottom: 10 }}>
          {FN[d.fmt]} · {d.pl.length} {eq ? "equipos" : "participantes"}
        </Text>
        {c && <Campeon n={c} eq={eq} members={members} onTap={() => setConf(true)} />}
        {d.fmt === "sorteo" ? (
          <Card>
            <Titulo size={22}>ORDEN SORTEADO</Titulo>
            {d.order.map((x, i) => (
              <View key={x} style={{ flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 8 }}>
                <Text style={{ width: 26, fontFamily: F.display, fontSize: 20, color: C.ink }}>{i + 1}</Text>
                <Nom n={x} eq={eq} members={members} size={30} />
              </View>
            ))}
            <Btn title="Volver a sortear" onPress={() => guardar(row.id, { ...d, order: mezcla(d.pl) })} />
          </Card>
        ) : (
          <>
            {gs &&
              gs.map((g, gi) => (
                <Card key={gi}>
                  <Text style={{ fontWeight: "900", color: C.or }}>{d.fmt === "grupos" ? "GRUPO " + String.fromCharCode(65 + gi) : "TABLA DE POSICIONES"}</Text>
                  <Tabla rows={tabla(g, d.ms.filter((m) => m.s !== "K" && m.g === gi))} eq={eq} members={members} />
                </Card>
              ))}
            {gs && (
              <Card>
                <Text style={{ fontWeight: "900", color: C.or }}>PARTIDOS</Text>
                <Text style={{ color: C.mut, marginBottom: 4 }}>Tocá un partido para cargar el resultado.</Text>
                {gs.map((_, gi) =>
                  Array.from({ length: mx + 1 }, (_, r) => {
                    const ix = idx((m) => m.s !== "K" && m.g === gi && m.r === r);
                    return ix.length ? (
                      <View key={gi + "-" + r}>
                        <Text style={{ fontWeight: "800", marginTop: 10, color: C.ink }}>
                          {d.fmt === "grupos" ? `Grupo ${String.fromCharCode(65 + gi)} · ` : ""}Fecha {r + 1}
                        </Text>
                        {ix.map(P)}
                      </View>
                    ) : null;
                  })
                )}
              </Card>
            )}
            {d.fmt === "grupos" && !hayKO && d.ms.every(isDone) && (
              <View style={{ marginBottom: 14 }}>
                <Btn title="Pasar a eliminatoria" onPress={() => guardar(row.id, genKO(d))} />
              </View>
            )}
            {rondas.map((r) => {
              const ix = idx((m) => m.s === "K" && m.r === r);
              return (
                <Card key={r}>
                  <Text style={{ fontWeight: "900", color: C.or }}>{nombreRonda(ix.length, r).toUpperCase()}</Text>
                  {ix.map(P)}
                </Card>
              );
            })}
            {d.ko > 0 && ultima.length > 1 && ultima.every(Boolean) && (
              <View style={{ marginBottom: 14 }}>
                <Btn title="Generar siguiente ronda" onPress={() => guardar(row.id, sigRonda(d))} />
              </View>
            )}
          </>
        )}
        <View style={{ marginTop: 10 }}>
          <Btn secondary danger title="Borrar torneo" onPress={borrar} />
        </View>
      </ScrollView>
      {res !== null && <Resultado m={d.ms[res]} onClose={() => setRes(null)} onOk={aplicar} />}
      <Confetti show={conf} onEnd={() => setConf(false)} />
    </Pantalla>
  );
}

function Nuevo({ onClose, onCreado }) {
  const { members } = useApp();
  const [nombre, setNombre] = useState("");
  const [sel, setSel] = useState([]);
  const [inv, setInv] = useState("");
  const [modo, setModo] = useState("ind");
  const [tam, setTam] = useState(2);
  const [eqs, setEqs] = useState(null);
  const [sw, setSw] = useState(null);
  const [fmt, setFmt] = useState("liga");
  const [busy, setBusy] = useState(false);

  const nombres = [...sel, ...inv.split(",").map((s) => s.trim()).filter(Boolean).map((s) => s + " (inv.)")];
  const toggle = (a) => {
    setSel(sel.includes(a) ? sel.filter((x) => x !== a) : [...sel, a]);
    setEqs(null);
  };

  function sortear() {
    if (nombres.length < tam * 2) return Alert.alert("Faltan participantes", `Con equipos de ${tam} hacen falta al menos ${tam * 2} personas.`);
    const m = mezcla(nombres);
    const e = [];
    for (let i = 0; i < m.length; i += tam) e.push(m.slice(i, i + tam));
    setEqs(e);
    setSw(null);
  }

  function tocar(ei, pi) {
    if (!sw) return setSw([ei, pi]);
    const n = eqs.map((e) => e.slice());
    const t = n[sw[0]][sw[1]];
    n[sw[0]][sw[1]] = n[ei][pi];
    n[ei][pi] = t;
    setEqs(n);
    setSw(null);
  }

  async function crear() {
    let pl = nombres;
    let eq = null;
    if (modo === "eq") {
      if (!eqs) return Alert.alert("Primero sorteá los equipos");
      pl = [];
      eq = {};
      eqs.forEach((e, i) => {
        const n = nombreEq(e, i);
        pl.push(n);
        eq[n] = e;
      });
    } else if (pl.length < 2) return Alert.alert("Elegí al menos 2 participantes");

    const d = crearT(fmt, pl);
    if (eq) d.eq = eq;
    setBusy(true);
    const { data, error } = await supabase.from("tournaments").insert({ nombre: nombre.trim() || "Torneo", data: d }).select().single();
    setBusy(false);
    if (error) return Alert.alert("No se pudo crear el torneo", error.message);
    onCreado(data.id);
  }

  const Chip = ({ t, on, onPress }) => (
    <Pressable onPress={onPress} style={{ paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20, borderWidth: 2, borderColor: C.ink, backgroundColor: on ? C.yl : C.card }}>
      <Text style={{ fontWeight: "800", color: C.ink }}>{t}</Text>
    </Pressable>
  );

  return (
    <Pantalla titulo="NUEVO TORNEO" onClose={() => !busy && onClose()}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 50 }} keyboardShouldPersistTaps="handled">
        <Campo placeholder="Nombre" value={nombre} onChangeText={setNombre} style={inp} />
        <Text style={{ fontWeight: "900", marginBottom: 6, color: C.ink }}>¿Quiénes están? ({nombres.length})</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 10 }}>
          {members.map((m) => {
            const on = sel.includes(m.apodo);
            return (
              <Pressable
                key={m.id}
                onPress={() => toggle(m.apodo)}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 6,
                  paddingRight: 10,
                  paddingLeft: 4,
                  paddingVertical: 4,
                  borderRadius: 24,
                  borderWidth: 2,
                  borderColor: C.ink,
                  backgroundColor: on ? C.yl : C.card,
                }}
              >
                <Avatar m={m} size={26} />
                <Text style={{ fontWeight: "800", color: C.ink }}>{m.apodo}</Text>
              </Pressable>
            );
          })}
        </View>
        <Campo
          placeholder="Invitados"
          value={inv}
          onChangeText={(t) => {
            setInv(t);
            setEqs(null);
          }}
          style={inp}
        />
        <Text style={{ fontWeight: "900", marginBottom: 6, color: C.ink }}>¿Cómo juegan?</Text>
        <View style={{ flexDirection: "row", gap: 8, marginBottom: 10 }}>
          <Chip t="Individual" on={modo === "ind"} onPress={() => setModo("ind")} />
          <Chip t="En equipos" on={modo === "eq"} onPress={() => setModo("eq")} />
        </View>
        {modo === "eq" && (
          <Card>
            <Text style={{ fontWeight: "900", marginBottom: 6, color: C.ink }}>Integrantes por equipo</Text>
            <View style={{ flexDirection: "row", gap: 8, marginBottom: 10 }}>
              {[2, 3, 4, 5].map((n) => (
                <Chip
                  key={n}
                  t={String(n)}
                  on={tam === n}
                  onPress={() => {
                    setTam(n);
                    setEqs(null);
                  }}
                />
              ))}
            </View>
            <Btn title={eqs ? "Volver a sortear equipos" : "Sortear equipos"} onPress={sortear} />
            {eqs && (
              <>
                <Text style={{ color: C.mut, marginVertical: 8 }}>Tocá un jugador y después otro para intercambiarlos de equipo.</Text>
                {eqs.map((e, ei) => (
                  <View key={ei} style={{ marginBottom: 8 }}>
                    <Text style={{ fontWeight: "900", color: C.or }}>{nombreEq(e, ei)}</Text>
                    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 4 }}>
                      {e.map((p, pi) => (
                        <Chip key={p} t={p} on={sw && sw[0] === ei && sw[1] === pi} onPress={() => tocar(ei, pi)} />
                      ))}
                    </View>
                  </View>
                ))}
              </>
            )}
          </Card>
        )}
        <Text style={{ fontWeight: "900", marginBottom: 6, color: C.ink }}>Formato</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 18 }}>
          {Object.keys(FN).map((k) => (
            <Chip key={k} t={FN[k]} on={fmt === k} onPress={() => setFmt(k)} />
          ))}
        </View>
        <Btn title="Armar torneo" loading={busy} onPress={crear} />
      </ScrollView>
    </Pantalla>
  );
}

export default function Torneos() {
  const { members } = useApp();
  const [rows, setRows] = useState([]);
  const [selId, setSelId] = useState(null);
  const [nuevo, setNuevo] = useState(false);
  const [err, setErr] = useState("");

  const cargar = useCallback(async () => {
    const { data, error } = await supabase.from("tournaments").select("*").order("id", { ascending: false });
    if (error) setErr(error.message);
    else {
      setErr("");
      setRows(data);
      data.forEach((r) => {
        const c = champ(r.data);
        if (c && r.data.campeon !== c) supabase.from("tournaments").update({ data: { ...r.data, campeon: c } }).eq("id", r.id).then(() => {});
      });
    }
  }, []);
  useLive(["tournaments"], cargar);

  async function guardar(id, d) {
    setRows((rs) => rs.map((r) => (r.id === id ? { ...r, data: d } : r)));
    const { error } = await supabase.from("tournaments").update({ data: d }).eq("id", id);
    if (error) Alert.alert("No se pudo guardar", error.message);
  }

  const sel = rows.find((r) => r.id === selId);

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        <SeccionBanner source={require("../../assets/banners/torneos.jpeg")} />
        <Titulo>TORNEOS</Titulo>
        <View style={{ marginBottom: 14 }}>
          <Btn title="+ Nuevo torneo" onPress={() => setNuevo(true)} />
        </View>
        {err ? <Text style={{ color: C.err, marginBottom: 10 }}>No se pudo cargar: {err}</Text> : null}
        {rows.length === 0 && !err && <Text style={{ color: C.mut }}>Todavía no hay torneos.</Text>}
        {rows.map((r, i) => {
          const c = champ(r.data);
          const d = r.data;
          return (
            <Appear key={r.id} i={i}>
              <Card onPress={() => setSelId(r.id)}>
                <Text style={{ fontWeight: "900", fontSize: 18, color: C.ink }}>{r.nombre}</Text>
                <Text style={{ color: C.mut, marginBottom: 6 }}>
                  {FN[d.fmt]} · {d.pl.length} {d.eq ? "equipos" : "participantes"}
                </Text>
                {d.fmt === "sorteo" ? null : c ? (
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                    <Text style={{ fontSize: 20 }}>🏆</Text>
                    <Nom n={c} eq={d.eq} members={members} size={28} />
                  </View>
                ) : (
                  <Text style={{ color: C.or, fontWeight: "800" }}>En juego</Text>
                )}
              </Card>
            </Appear>
          );
        })}
      </ScrollView>
      {nuevo && (
        <Nuevo
          onClose={() => setNuevo(false)}
          onCreado={async (id) => {
            await cargar();
            setNuevo(false);
            setSelId(id);
          }}
        />
      )}
      {sel && (
        <Detalle
          row={sel}
          members={members}
          guardar={guardar}
          onClose={() => setSelId(null)}
          borrar={() =>
            Alert.alert("¿Borrar torneo?", "No se puede deshacer.", [
              { text: "Cancelar" },
              {
                text: "Borrar",
                style: "destructive",
                onPress: async () => {
                  await supabase.from("tournaments").delete().eq("id", sel.id);
                  setSelId(null);
                  cargar();
                },
              },
            ])
          }
        />
      )}
    </View>
  );
}