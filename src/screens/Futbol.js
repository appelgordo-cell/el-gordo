import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { View, Text, ScrollView, Pressable, Alert, Animated } from "react-native";
import { supabase } from "../supabase";
import { useLive } from "../live";
import { C, F } from "../theme";
import { useApp } from "../ctx";
import { Card, Btn, Appear, Pantalla, Confetti, Contador, SeccionBanner } from "../ui";
import { Nom, Chip, MemChip } from "../nom";
import { Campo, FechaCampo, verFecha } from "../campos";
import { Camiseta } from "../camisetas";
import { hoy } from "../util";
import { EQUIPOS } from "../config";

const inp = { backgroundColor: C.card, borderWidth: 1.5, borderColor: C.ln, borderRadius: 12, padding: 12, fontSize: 16, marginBottom: 10 };
const colorEq = (n) => {
  const s = String(n).trim().toLowerCase();
  if (s.includes("lechester")) return "#EA580C";
  if (s.includes("borboton")) return "#15803D";
  return EQUIPOS.find((e) => e.n.toLowerCase() === s)?.c || C.ink;
};
const mini = { width: 34, height: 34, borderRadius: 10, borderWidth: 1, borderColor: C.ln, alignItems: "center", justifyContent: "center" };
const resultado = (gf, gc) =>
  gf > gc ? { t: "GANÓ", c: "#DCFCE7", f: C.ok } : gf < gc ? { t: "PERDIÓ", c: "#FEE2E2", f: C.err } : { t: "EMPATÓ", c: "#FEF3C7", f: "#B45309" };

const Badge = ({ gf, gc }) => {
  const r = resultado(gf, gc);
  return (
    <View style={{ backgroundColor: r.c, borderRadius: 8, paddingHorizontal: 9, paddingVertical: 3 }}>
      <Text style={{ fontWeight: "800", fontSize: 11, color: r.f }}>{r.t}</Text>
    </View>
  );
};

function Paso({ icon, valor, onChange }) {
  const s = useRef(new Animated.Value(1)).current;
  const prev = useRef(valor);
  useEffect(() => {
    if (valor !== prev.current) {
      prev.current = valor;
      Animated.sequence([
        Animated.timing(s, { toValue: 1.4, duration: 90, useNativeDriver: true }),
        Animated.spring(s, { toValue: 1, useNativeDriver: true, bounciness: 14 }),
      ]).start();
    }
  }, [valor]);

  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
      <Pressable onPress={() => onChange(Math.max(0, valor - 1))} style={[mini, { backgroundColor: C.soft }]}>
        <Text style={{ fontSize: 20, fontWeight: "900", color: C.ink }}>−</Text>
      </Pressable>
      <Animated.Text style={{ minWidth: 54, textAlign: "center", fontWeight: "900", fontSize: 17, color: C.ink, transform: [{ scale: s }] }}>
        {icon} {valor}
      </Animated.Text>
      <Pressable onPress={() => onChange(valor + 1)} style={[mini, { backgroundColor: C.accentSoft, borderColor: C.or }]}>
        <Text style={{ fontSize: 20, fontWeight: "900", color: C.or }}>+</Text>
      </Pressable>
    </View>
  );
}

const Marcador = ({ eq, rival, gf, gc, big }) => (
  <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
    <View style={{ flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "flex-end", gap: 6 }}>
      <Text numberOfLines={1} style={{ flexShrink: 1, textAlign: "right", fontWeight: "900", color: colorEq(eq), fontSize: big ? 18 : 15 }}>
        {eq}
      </Text>
      <Camiseta equipo={eq} size={big ? 34 : 26} />
    </View>
    <View style={{ backgroundColor: C.soft, borderWidth: 1, borderColor: C.ln, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 4, minWidth: 72, alignItems: "center" }}>
      <Text style={{ fontFamily: F.display, fontSize: big ? 28 : 22, color: C.ink }}>
        {gf} - {gc}
      </Text>
    </View>
    <Text numberOfLines={1} style={{ flex: 1, fontWeight: "800", color: C.ink, fontSize: big ? 18 : 15 }}>
      {rival}
    </Text>
  </View>
);

function Form({ ini, jugIni, members, onClose, onOk, saving }) {
  const [f, setF] = useState({
    fecha: ini?.fecha || hoy(),
    lugar: ini?.lugar || "",
    equipo: ini?.equipo || EQUIPOS[0].n,
    rival: ini?.rival || "",
    gf: ini ? String(ini.gf) : "",
    gc: ini ? String(ini.gc) : "",
  });
  const [jug, setJug] = useState(jugIni || {});
  const s = (k) => (v) => setF({ ...f, [k]: v });
  const ids = Object.keys(jug).map(Number);
  const sumaG = ids.reduce((t, i) => t + jug[i].goles, 0);
  const tog = (id) => {
    const n = { ...jug };
    if (n[id]) delete n[id];
    else n[id] = { goles: 0, asistencias: 0 };
    setJug(n);
  };
  const cambia = (id, k, v) => setJug({ ...jug, [id]: { ...jug[id], [k]: v } });

  return (
    <Pantalla titulo={ini ? "EDITAR PARTIDO" : "NUEVO PARTIDO"} onClose={onClose}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 70 }} keyboardShouldPersistTaps="handled">
        <FechaCampo label="Fecha del partido" value={f.fecha} onChange={s("fecha")} />
        <Text style={{ fontSize: 13, fontWeight: "800", marginBottom: 8, color: C.ink }}>¿Con qué camiseta jugaron?</Text>
        <View style={{ flexDirection: "row", gap: 10, marginBottom: 14 }}>
          {EQUIPOS.map((e) => {
            const activo = f.equipo === e.n;
            const c = colorEq(e.n);
            return (
              <Pressable
                key={e.n}
                onPress={() => s("equipo")(e.n)}
                style={{
                  flex: 1,
                  paddingVertical: 12,
                  paddingHorizontal: 10,
                  borderRadius: 14,
                  borderWidth: activo ? 2 : 1,
                  borderColor: activo ? c : C.ln,
                  backgroundColor: activo ? (e.n.toLowerCase().includes("lechester") ? "#FFF7ED" : "#F0FDF4") : C.card,
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <Camiseta equipo={e.n} size={46} />
                <Text style={{ textAlign: "center", fontWeight: "900", color: activo ? c : C.ink, fontSize: 14 }}>{e.n}</Text>
              </Pressable>
            );
          })}
        </View>
        <Campo label="Rival" value={f.rival} onChangeText={s("rival")} style={inp} />
        <Campo label="Lugar" value={f.lugar} onChangeText={s("lugar")} style={inp} />
        <View style={{ flexDirection: "row", gap: 10 }}>
          <Campo label={"Goles de " + f.equipo} value={f.gf} onChangeText={s("gf")} keyboardType="number-pad" style={[inp, { flex: 1 }]} />
          <Campo label={"Goles de " + (f.rival.trim() || "el rival")} value={f.gc} onChangeText={s("gc")} keyboardType="number-pad" style={[inp, { flex: 1 }]} />
        </View>
        <Text style={{ fontWeight: "900", marginBottom: 6, color: C.ink }}>¿Quiénes jugaron? ({ids.length})</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 14 }}>
          {members.map((m) => (
            <MemChip key={m.id} m={m} on={!!jug[m.id]} onPress={() => tog(m.id)} />
          ))}
        </View>
        {ids.length > 0 && <Text style={{ fontWeight: "900", color: C.or, marginBottom: 6 }}>GOLES Y ASISTENCIAS</Text>}
        {members
          .filter((m) => jug[m.id])
          .map((m) => (
            <Card key={m.id}>
              <Nom n={m.apodo} members={members} size={34} />
              <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 10 }}>
                <Paso icon="⚽" valor={jug[m.id].goles} onChange={(v) => cambia(m.id, "goles", v)} />
                <Paso icon="🅰️" valor={jug[m.id].asistencias} onChange={(v) => cambia(m.id, "asistencias", v)} />
              </View>
            </Card>
          ))}
        {ids.length > 0 && (
          <Text style={{ color: sumaG > Number(f.gf || 0) ? C.err : C.mut, marginBottom: 10 }}>
            Goles cargados a jugadores: {sumaG} de {f.gf || 0}
          </Text>
        )}
        <Btn
          title="Guardar partido"
          loading={saving}
          onPress={() => {
            if (!f.fecha) return Alert.alert("Falta la fecha");
            if (!f.rival.trim()) return Alert.alert("Falta el rival");
            if (f.gf === "" || f.gc === "") return Alert.alert("Falta el resultado", "Poné los goles de los dos equipos.");
            if (ids.length === 0) return Alert.alert("Marcá quiénes jugaron");
            if (sumaG > Number(f.gf)) return Alert.alert("Los goles no cierran", `A los jugadores les cargaste ${sumaG} goles, pero el equipo hizo ${f.gf}.`);
            onOk(f, jug);
          }}
        />
      </ScrollView>
    </Pantalla>
  );
}

function Detalle({ p, jugs, members, onClose, onEdit, onDel }) {
  const lista = [...jugs].sort((a, b) => b.goles - a.goles || b.asistencias - a.asistencias);
  return (
    <Pantalla titulo="PARTIDO" onClose={onClose}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 50 }}>
        <Marcador eq={p.equipo} rival={p.rival} gf={p.gf} gc={p.gc} big />
        <View style={{ alignItems: "center", marginVertical: 10 }}>
          <Badge gf={p.gf} gc={p.gc} />
        </View>
        <Text style={{ textAlign: "center", color: C.mut, marginBottom: 14 }}>
          📅 {verFecha(p.fecha)}
          {p.lugar ? `  ·  📍 ${p.lugar}` : ""}
        </Text>
        <Text style={{ fontWeight: "900", color: colorEq(p.equipo), marginBottom: 8 }}>JUGARON ({lista.length})</Text>
        {lista.map((j) => {
          const m = members.find((x) => x.id === j.member_id);
          return m ? (
            <View key={j.id} style={{ flexDirection: "row", alignItems: "center", marginBottom: 8 }}>
              <Nom n={m.apodo} members={members} size={32} style={{ flex: 1 }} />
              <Text style={{ fontWeight: "800", fontSize: 16, color: C.ink }}>
                {j.goles > 0 ? `⚽ ${j.goles}  ` : ""}
                {j.asistencias > 0 ? `🅰️ ${j.asistencias}` : ""}
                {j.goles === 0 && j.asistencias === 0 ? "—" : ""}
              </Text>
            </View>
          ) : null;
        })}
        <View style={{ flexDirection: "row", gap: 10, marginTop: 16 }}>
          <View style={{ flex: 1 }}>
            <Btn secondary title="Editar" onPress={onEdit} />
          </View>
          <View style={{ flex: 1 }}>
            <Btn secondary danger title="Borrar" onPress={onDel} />
          </View>
        </View>
      </ScrollView>
    </Pantalla>
  );
}

const COLS = [
  ["pj", "PJ", 44],
  ["pg", "PG", 44],
  ["pe", "PE", 44],
  ["pp", "PP", 44],
  ["g", "⚽", 44],
  ["a", "🅰️", 44],
  ["gp", "G/P", 52],
  ["ap", "A/P", 52],
];

export default function Futbol() {
  const { members } = useApp();
  const [tab, setTab] = useState("partidos");
  const [filtro, setFiltro] = useState("todos");
  const [orden, setOrden] = useState("g");
  const [partidos, setPartidos] = useState([]);
  const [jugs, setJugs] = useState([]);
  const [stats, setStats] = useState([]);
  const [equipos, setEquipos] = useState([]);
  const [listo, setListo] = useState(false);
  const [selId, setSelId] = useState(null);
  const [form, setForm] = useState(null);
  const [err, setErr] = useState("");
  const [conf, setConf] = useState(false);
  const [saving, setSaving] = useState(false);

  const cargar = useCallback(async () => {
    const a = await supabase.from("futbol_partidos").select("*").order("fecha", { ascending: false }).order("id", { ascending: false }).limit(60);
    if (a.error) {
      setErr(a.error.message);
      setListo(true);
      return;
    }
    setErr("");
    setPartidos(a.data);

    const ids = a.data.map((p) => p.id);
    const [b, c, d] = await Promise.all([
      supabase.from("futbol_stats").select("*"),
      supabase.from("futbol_equipos").select("*"),
      ids.length ? supabase.from("futbol_jugadores").select("*").in("partido_id", ids) : Promise.resolve({ data: [] }),
    ]);

    if (b.error) setErr(b.error.message + " (¿ejecutaste supabase/update_8.sql?)");
    else setStats(b.data);
    if (!c.error) setEquipos(c.data);
    if (!d.error) setJugs(d.data || []);
    setListo(true);
  }, []);
  useLive(["futbol_partidos", "futbol_jugadores"], cargar);

  const mp = (id) => members.find((m) => m.id === id);
  const jDe = (pid) => jugs.filter((j) => j.partido_id === pid);

  const filas = useMemo(() => {
    const a = {};
    stats
      .filter((s) => filtro === "todos" || String(s.equipo).trim().toLowerCase() === filtro.toLowerCase())
      .forEach((s) => {
        const x = a[s.member_id] || (a[s.member_id] = { id: s.member_id, pj: 0, pg: 0, pe: 0, pp: 0, g: 0, a: 0 });
        x.pj += s.pj;
        x.pg += s.pg;
        x.pe += s.pe;
        x.pp += s.pp;
        x.g += s.goles;
        x.a += s.asistencias;
      });
    return Object.values(a)
      .map((x) => ({ ...x, gp: x.pj ? x.g / x.pj : 0, ap: x.pj ? x.a / x.pj : 0 }))
      .sort((x, y) => y[orden] - x[orden] || y.g - x.g || y.a - x.a);
  }, [stats, filtro, orden]);

  const top = (k) => {
    const x = [...filas].sort((p, q) => q[k] - p[k])[0];
    return x && x[k] > 0 ? x : null;
  };

  async function guardar(f, jug) {
    setSaving(true);
    const fila = { fecha: f.fecha, lugar: f.lugar.trim(), equipo: f.equipo, rival: f.rival.trim(), gf: Number(f.gf), gc: Number(f.gc) };
    let id = form.ini?.id;
    if (id) {
      const r = await supabase.from("futbol_partidos").update(fila).eq("id", id).select();
      if (r.error) {
        setSaving(false);
        return Alert.alert("No se pudo guardar", r.error.message);
      }
      if (!r.data || !r.data.length) {
        setSaving(false);
        return Alert.alert("No se guardó", "Ejecutá supabase/update_8.sql en Supabase y probá de nuevo.");
      }
      await supabase.from("futbol_jugadores").delete().eq("partido_id", id);
    } else {
      const r = await supabase.from("futbol_partidos").insert(fila).select().single();
      if (r.error) {
        setSaving(false);
        return Alert.alert("No se pudo guardar", r.error.message + "\n\n¿Ejecutaste supabase/update_8.sql?");
      }
      id = r.data.id;
    }
    const rows = Object.entries(jug).map(([mid, j]) => ({ partido_id: id, member_id: Number(mid), lado: "a", goles: j.goles, asistencias: j.asistencias }));
    const r2 = await supabase.from("futbol_jugadores").insert(rows);
    setSaving(false);
    if (r2.error) {
      if (!form.ini) await supabase.from("futbol_partidos").delete().eq("id", id);
      return Alert.alert("No se pudieron guardar los jugadores", r2.error.message);
    }
    if (fila.gf > fila.gc) setConf(true);
    setForm(null);
    cargar();
  }

  const sel = partidos.find((p) => p.id === selId);
  const abrirEdicion = (p) => {
    const o = {};
    jDe(p.id).forEach((j) => {
      o[j.member_id] = { goles: j.goles, asistencias: j.asistencias };
    });
    setForm({ ini: p, jug: o });
  };

  const Th = ({ k, t, w }) => (
    <Pressable onPress={() => setOrden(k)} style={{ width: w, alignItems: "center" }}>
      <Text style={{ fontWeight: "900", color: orden === k ? C.or : C.ink }}>
        {t}
        {orden === k ? "▾" : ""}
      </Text>
    </Pressable>
  );

  const Tope = ({ titulo, x, k, icon }) =>
    x ? (
      <Card style={{ flex: 1 }}>
        <Text style={{ fontWeight: "900", color: C.or, fontSize: 12 }}>{titulo}</Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 4 }}>
          <Nom n={mp(x.id)?.apodo || "?"} members={members} size={30} style={{ flex: 1 }} />
          <Text style={{ fontFamily: F.display, fontSize: 22 }}>{icon}</Text>
          <Contador valor={x[k]} style={{ fontFamily: F.display, fontSize: 22, color: C.ink }} />
        </View>
      </Card>
    ) : null;

  const EqCard = ({ e }) => {
    const d = equipos.find((x) => String(x.equipo).trim().toLowerCase() === e.n.toLowerCase()) || { pj: 0, pg: 0, pe: 0, pp: 0, gf: 0, gc: 0 };
    const c = colorEq(e.n);
    return (
      <Card>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 8 }}>
          <Camiseta equipo={e.n} size={50} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontWeight: "900", color: c, fontSize: 18 }}>{e.n.toUpperCase()}</Text>
            <Text style={{ color: C.mut, fontSize: 13 }}>
              {d.pj} {d.pj === 1 ? "partido jugado" : "partidos jugados"}
            </Text>
          </View>
        </View>
        <View style={{ flexDirection: "row", marginTop: 4 }}>
          {[
            ["Ganados", d.pg, C.ok],
            ["Empatados", d.pe, "#B45309"],
            ["Perdidos", d.pp, C.err],
          ].map(([t, v, col]) => (
            <View key={t} style={{ flex: 1, alignItems: "center" }}>
              <Contador valor={v} style={{ fontFamily: F.display, fontSize: 36, color: col }} />
              <Text style={{ fontWeight: "700", color: C.ink, fontSize: 13 }}>{t}</Text>
            </View>
          ))}
        </View>
        <Text style={{ textAlign: "center", color: C.mut, marginTop: 8, fontSize: 12.5 }}>
          Goles a favor {d.gf} · en contra {d.gc}
        </Text>
      </Card>
    );
  };

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        <SeccionBanner
          source={require("../../assets/banners/futbol.jpeg")}
        />
        <View style={{ flexDirection: "row", gap: 8, marginBottom: 14 }}>
          <Chip t="Partidos" on={tab === "partidos"} onPress={() => setTab("partidos")} />
          <Chip t="Estadísticas" on={tab === "stats"} onPress={() => setTab("stats")} />
        </View>
        {err ? <Text style={{ color: C.err, marginBottom: 10 }}>No se pudo cargar: {err}</Text> : null}
        {tab === "partidos" ? (
          <>
            <View style={{ marginBottom: 14 }}>
              <Btn title="+ Nuevo partido" onPress={() => setForm({ ini: null, jug: {} })} />
            </View>
            {partidos.length === 0 && !err && (
              <Text style={{ color: C.mut }}>Todavía no hay partidos.</Text>
            )}
            {partidos.map((p, i) => {
              const js = jDe(p.id);
              const lista = (k) =>
                js
                  .filter((j) => j[k] > 0)
                  .sort((a, b) => b[k] - a[k])
                  .map((j) => `${mp(j.member_id)?.apodo || "?"}${j[k] > 1 ? " " + j[k] : ""}`)
                  .join(" · ");
              return (
                <Appear key={p.id} i={i}>
                  <Card onPress={() => setSelId(p.id)}>
                    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                      <Text style={{ color: C.mut, flexShrink: 1 }}>
                        📅 {verFecha(p.fecha)}
                        {p.lugar ? `  ·  📍 ${p.lugar}` : ""}
                      </Text>
                      <Badge gf={p.gf} gc={p.gc} />
                    </View>
                    <Marcador eq={p.equipo} rival={p.rival} gf={p.gf} gc={p.gc} />
                    {lista("goles") ? <Text numberOfLines={2} style={{ marginTop: 8, color: C.ink }}>⚽ {lista("goles")}</Text> : null}
                    {lista("asistencias") ? <Text numberOfLines={2} style={{ marginTop: 2, color: C.mut }}>🅰️ {lista("asistencias")}</Text> : null}
                    <Text style={{ marginTop: 6, color: C.mut, fontSize: 12 }}>
                      {js.length} {js.length === 1 ? "jugador del grupo" : "jugadores del grupo"}
                    </Text>
                  </Card>
                </Appear>
              );
            })}
          </>
        ) : (
          <>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 14 }}>
              <Chip t="Todos" on={filtro === "todos"} onPress={() => setFiltro("todos")} />
              {EQUIPOS.map((e) => (
                <Chip key={e.n} t={e.n} on={filtro === e.n} onPress={() => setFiltro(e.n)} />
              ))}
            </View>
            {!listo ? (
              <Text style={{ color: C.mut, marginBottom: 10 }}>Cargando estadísticas…</Text>
            ) : (
              EQUIPOS.filter((e) => filtro === "todos" || filtro === e.n).map((e) => <EqCard key={e.n} e={e} />)
            )}
            {!listo ? null : filas.length === 0 ? (
              <Text style={{ color: C.mut }}>Todavía no hay estadísticas de jugadores.</Text>
            ) : (
              <>
                <View style={{ flexDirection: "row", gap: 8 }}>
                  <Tope titulo="GOLEADOR" x={top("g")} k="g" icon="⚽" />
                  <Tope titulo="ASISTIDOR" x={top("a")} k="a" icon="🅰️" />
                </View>
                <Card>
                  <ScrollView horizontal showsHorizontalScrollIndicator>
                    <View>
                      <View style={{ flexDirection: "row", alignItems: "center", borderBottomWidth: 1.5, borderColor: C.ln, paddingBottom: 6 }}>
                        <Text style={{ width: 28, fontWeight: "900", color: C.ink }}>#</Text>
                        <Text style={{ width: 130, fontWeight: "900", color: C.ink }}>Jugador</Text>
                        {COLS.map(([k, t, w]) => (
                          <Th key={k} k={k} t={t} w={w} />
                        ))}
                      </View>
                      {filas.map((r, i) => (
                        <View key={r.id} style={{ flexDirection: "row", alignItems: "center", paddingVertical: 7, borderBottomWidth: 1, borderColor: C.ln }}>
                          <Text style={{ width: 28, fontWeight: "800", color: C.ink }}>{i + 1}</Text>
                          <Nom n={mp(r.id)?.apodo || "?"} members={members} size={26} style={{ width: 130 }} />
                          {COLS.map(([k, , w]) => (
                            <Text
                              key={k}
                              style={{
                                width: w,
                                textAlign: "center",
                                fontWeight: k === "g" || k === "a" ? "900" : "500",
                                color: k === "pg" ? C.ok : k === "pp" ? C.err : C.ink,
                              }}
                            >
                              {k === "gp" || k === "ap" ? r[k].toFixed(2) : r[k]}
                            </Text>
                          ))}
                        </View>
                      ))}
                    </View>
                  </ScrollView>
                  <Text style={{ color: C.mut, fontSize: 12, marginTop: 8 }}>
                    PJ jugados · PG ganados · PE empatados · PP perdidos · G/P y A/P: goles y asistencias por partido. Deslizá para ver todo y tocá una columna para ordenar.
                  </Text>
                </Card>
              </>
            )}
          </>
        )}
      </ScrollView>
      {form && <Form ini={form.ini} jugIni={form.jug} members={members} saving={saving} onClose={() => !saving && setForm(null)} onOk={guardar} />}
      {sel && !form && (
        <Detalle
          p={sel}
          jugs={jDe(sel.id)}
          members={members}
          onClose={() => setSelId(null)}
          onEdit={() => abrirEdicion(sel)}
          onDel={() =>
            Alert.alert("¿Borrar partido?", `${sel.equipo} vs ${sel.rival}`, [
              { text: "Cancelar" },
              {
                text: "Borrar",
                style: "destructive",
                onPress: async () => {
                  await supabase.from("futbol_partidos").delete().eq("id", sel.id);
                  setSelId(null);
                  cargar();
                },
              },
            ])
          }
        />
      )}
      <Confetti show={conf} onEnd={() => setConf(false)} />
    </View>
  );
}