import React, { useCallback, useEffect, useState } from "react";
import { View, Text, ScrollView, TextInput, Alert } from "react-native";
import { Campo, FechaCampo } from "../campos";
import { supabase } from "../supabase";
import { useLive } from "../live";
import { C, F } from "../theme";
import { useApp } from "../ctx";
import { Card, Avatar, Btn, Appear, Titulo, Barra, Confetti, Pantalla, SeccionBanner } from "../ui";
import { Chip } from "../nom";
import { sumaDias, diasHasta, fechaValida, plazoTxt, hoy } from "../util";
import { tap, exito } from "../haptics";

function Detalle({ o, total, res, members, yo, sumar, saving, borrar, onClose, onRefresh }) {
  const [hist, setHist] = useState([]);
  const [cant, setCant] = useState("");
  const [nota, setNota] = useState("");
  const ind = o.tipo === "individual";

  const cargarH = useCallback(async () => {
    const { data } = await supabase
      .from("aportes")
      .select("*")
      .eq("objetivo_id", o.id)
      .order("creado", { ascending: false })
      .limit(12);
    setHist(data || []);
  }, [o.id]);

  useEffect(() => {
    cargarH();
  }, [total, cargarH]);

  const mp = (id) => members.find((m) => m.id === id);
  const rank = res
    .filter((r) => r.objetivo_id === o.id && Number(r.total) > 0)
    .sort((a, b) => Number(b.total) - Number(a.total));
  const max = rank.length ? Number(rank[0].total) : 1;

  const deshacer = async () => {
    if (!yo) return;
    const { data } = await supabase
      .from("aportes")
      .select("id,cantidad")
      .eq("objetivo_id", o.id)
      .eq("member_id", yo.id)
      .order("creado", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!data) return Alert.alert("No tenés aportes para deshacer en este objetivo");
    Alert.alert("¿Deshacer último aporte?", `Se va a restar tu último aporte de +${Number(data.cantidad)}.`, [
      { text: "Cancelar" },
      {
        text: "Deshacer",
        style: "destructive",
        onPress: async () => {
          await supabase.from("aportes").delete().eq("id", data.id);
          await cargarH();
          onRefresh();
        },
      },
    ]);
  };

  return (
    <Pantalla titulo={o.emoji + " " + o.nombre.toUpperCase()} onClose={onClose}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        <Text style={{ fontFamily: F.display, fontSize: 54, color: C.ink, textAlign: "center" }}>
          {total}
          <Text style={{ fontSize: 22, color: C.mut }}> / {o.meta} {o.unidad}</Text>
        </Text>
        <Barra pct={total / o.meta} h={22} />
        <Text style={{ textAlign: "center", marginVertical: 8, fontWeight: "800", color: total >= o.meta ? C.or : C.mut }}>
          {total >= o.meta ? "🎉 ¡Meta cumplida!" : `Faltan ${Math.max(0, o.meta - total)} ${o.unidad}`}
        </Text>
        {o.fecha_limite ? <Text style={{ textAlign: "center", color: C.ink, fontWeight: "700", marginBottom: 8 }}>{plazoTxt(o, total)}</Text> : null}

        {ind ? (
          <View style={{ gap: 10, marginVertical: 10 }}>
            <Btn title={`+1 ${o.unidad || ""} (${yo ? yo.apodo : "elegí quién sos"})`} loading={saving} onPress={() => sumar(o, 1)} />
            <View style={{ flexDirection: "row", gap: 10, alignItems: "center" }}>
              <TextInput
                value={cant}
                onChangeText={setCant}
                keyboardType="numeric"
                placeholder="Otra cantidad"
                placeholderTextColor={C.mut}
                style={{
                  flex: 1,
                  height: 50,
                  backgroundColor: C.soft,
                  borderWidth: 1,
                  borderColor: C.ln,
                  borderRadius: 12,
                  paddingHorizontal: 14,
                  fontSize: 16,
                  color: C.ink,
                }}
              />
              <Btn
                secondary
                title="Sumar"
                disabled={saving}
                onPress={() => {
                  const n = Number(cant.replace(",", "."));
                  if (n > 0) {
                    sumar(o, n);
                    setCant("");
                  }
                }}
              />
            </View>
          </View>
        ) : (
          <View style={{ gap: 10, marginVertical: 10 }}>
            <TextInput
              value={nota}
              onChangeText={setNota}
              placeholder="Nota (opcional)"
              placeholderTextColor={C.mut}
              style={{
                height: 50,
                backgroundColor: C.soft,
                borderWidth: 1,
                borderColor: C.ln,
                borderRadius: 12,
                paddingHorizontal: 14,
                fontSize: 16,
                color: C.ink,
              }}
            />
            <Btn
              title={`Registrar uno del grupo (${yo ? yo.apodo : "elegí quién sos"})`}
              loading={saving}
              onPress={() => {
                sumar(o, 1, nota);
                setNota("");
              }}
            />
          </View>
        )}

        <Titulo size={22}>APORTES</Titulo>
        {rank.length === 0 && <Text style={{ color: C.mut, marginBottom: 10 }}>Todavía nadie sumó.</Text>}
        {rank.map((r, i) => (
          <View key={r.member_id} style={{ flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 10 }}>
            <Text style={{ width: 26, fontSize: 18 }}>{["🥇", "🥈", "🥉"][i] || i + 1 + "."}</Text>
            <Avatar m={mp(r.member_id)} size={36} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: "800", color: C.ink }}>{mp(r.member_id)?.apodo || "—"}</Text>
              <Barra pct={Number(r.total) / max} h={10} />
            </View>
            <Text style={{ fontWeight: "900", fontSize: 16, color: C.ink }}>
              {Number(r.total)} {o.unidad}
            </Text>
          </View>
        ))}

        <Titulo size={22}>ÚLTIMOS</Titulo>
        {hist.length === 0 && <Text style={{ color: C.mut }}>Sin movimientos recientes.</Text>}
        {hist.map((h) => (
          <Text key={h.id} style={{ color: C.ink, marginBottom: 5 }}>
            - <Text style={{ fontWeight: "800" }}>{mp(h.member_id)?.apodo || "?"}</Text> +{Number(h.cantidad)}{" "}
            {o.unidad ? o.unidad + " " : ""}
            {h.nota ? "· " + h.nota : ""}{" "}
            <Text style={{ color: C.mut }}>({new Date(h.creado).toLocaleDateString()})</Text>
          </Text>
        ))}

        <View style={{ flexDirection: "row", gap: 10, marginTop: 18 }}>
          <View style={{ flex: 1 }}>
            <Btn secondary title="Deshacer último" onPress={deshacer} />
          </View>
          <View style={{ flex: 1 }}>
            <Btn secondary danger title="Borrar objetivo" onPress={borrar} />
          </View>
        </View>
      </ScrollView>
    </Pantalla>
  );
}

function Nuevo({ onClose, onOk, saving }) {
  const [f, setF] = useState({ nombre: "", emoji: "", unidad: "", meta: "", tipo: "individual" });
  const [pl, setPl] = useState("ninguno");
  const [dias, setDias] = useState("");
  const [fecha, setFecha] = useState("");
  const s = (k) => (v) => setF((prev) => ({ ...prev, [k]: v }));

  function crear() {
    if (!f.nombre.trim() || !(Number(f.meta) > 0)) return Alert.alert("Completá el nombre y una meta mayor a 0");
    let fl = null;
    if (pl === "dias") {
      const n = parseInt(dias, 10);
      if (!(n > 0)) return Alert.alert("Poné cuántos días");
      fl = sumaDias(n);
    }
    if (pl === "fecha") {
      if (!fechaValida(fecha)) return Alert.alert("Falta la fecha", "Elegí la fecha límite en el calendario.");
      if (diasHasta(fecha) < 0) return Alert.alert("Esa fecha ya pasó");
      fl = fecha;
    }
    onOk({
      ...f,
      nombre: f.nombre.trim(),
      emoji: f.emoji.trim() || "🎯",
      unidad: f.unidad.trim(),
      meta: Number(f.meta),
      fecha_limite: fl,
    });
  }

  return (
    <Pantalla titulo="NUEVO OBJETIVO" onClose={onClose}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 50 }} keyboardShouldPersistTaps="handled">
        <Text style={{ fontSize: 13, fontWeight: "800", color: C.mut, marginBottom: 4 }}>Objetivo</Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 10 }}>
          <TextInput
            value={f.emoji}
            onChangeText={(t) => {
              const clean = t.trim();
              if (!clean) return s("emoji")("");
              const segs =
                typeof Intl !== "undefined" && Intl.Segmenter
                  ? [...new Intl.Segmenter().segment(clean)].map((x) => x.segment)
                  : [...clean];
              s("emoji")(segs[segs.length - 1] || "");
            }}
            placeholder="🎯"
            placeholderTextColor={C.mut}
            style={{
              width: 52,
              height: 50,
              borderRadius: 12,
              backgroundColor: C.soft,
              borderWidth: 1,
              borderColor: C.ln,
              textAlign: "center",
              fontSize: 24,
              color: C.ink,
            }}
          />
          <TextInput
            placeholderTextColor={C.mut}
            value={f.nombre}
            onChangeText={s("nombre")}
            style={{
              flex: 1,
              height: 50,
              borderRadius: 12,
              backgroundColor: C.soft,
              borderWidth: 1,
              borderColor: C.ln,
              paddingHorizontal: 14,
              fontSize: 16,
              color: C.ink,
            }}
          />
        </View>

        <Campo label="Unidad" value={f.unidad} onChangeText={s("unidad")} />
        <Campo label="Meta" value={f.meta} onChangeText={s("meta")} keyboardType="numeric" />

        <Text style={{ fontSize: 13, fontWeight: "800", color: C.mut, marginTop: 4, marginBottom: 6 }}>¿Cómo se suma?</Text>
        <View style={{ flexDirection: "row", gap: 10, marginBottom: 16 }}>
          <View style={{ flex: 1 }}>
            <Btn secondary={f.tipo !== "individual"} title="Individual" onPress={() => s("tipo")("individual")} />
          </View>
          <View style={{ flex: 1 }}>
            <Btn secondary={f.tipo !== "grupal"} title="Grupal" onPress={() => s("tipo")("grupal")} />
          </View>
        </View>

        <Text style={{ fontSize: 13, fontWeight: "800", color: C.mut, marginBottom: 6 }}>Fecha límite</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 10 }}>
          <Chip t="Sin fecha" on={pl === "ninguno"} onPress={() => setPl("ninguno")} />
          <Chip t="En X días" on={pl === "dias"} onPress={() => setPl("dias")} />
          <Chip t="Fecha exacta" on={pl === "fecha"} onPress={() => setPl("fecha")} />
        </View>
        {pl === "dias" && <Campo label="Cantidad de días desde hoy" value={dias} onChangeText={setDias} keyboardType="number-pad" />}
        {pl === "fecha" && <FechaCampo label="Fecha límite" value={fecha} onChange={setFecha} min={hoy()} />}

        <View style={{ marginTop: 6 }}>
          <Btn title="Crear objetivo" loading={saving} onPress={crear} />
        </View>
      </ScrollView>
    </Pantalla>
  );
}

export default function Objetivos() {
  const { yo, members } = useApp();
  const [obs, setObs] = useState([]);
  const [res, setRes] = useState([]);
  const [selId, setSelId] = useState(null);
  const [nuevo, setNuevo] = useState(false);
  const [conf, setConf] = useState(false);
  const [saving, setSaving] = useState(false);

  const cargar = useCallback(async () => {
    const [a, b] = await Promise.all([
      supabase.from("objetivos").select("*").order("id"),
      supabase.from("aportes_resumen").select("*"),
    ]);
    if (!a.error) setObs(a.data || []);
    if (!b.error) setRes(b.data || []);
  }, []);
  useLive(["aportes", "objetivos"], cargar);

  const mp = (id) => members.find((m) => m.id === id);
  const aportesDe = (o) =>
    res
      .filter((r) => r.objetivo_id === o.id && Number(r.total) > 0)
      .sort((a, b) => Number(b.total) - Number(a.total));
  const total = (o) => aportesDe(o).reduce((acc, r) => acc + Number(r.total), 0);
  const sel = obs.find((o) => o.id === selId);

  async function sumar(o, n, nota) {
    if (!yo) return Alert.alert("Primero elegí quién sos");
    if (saving) return;
    setSaving(true);
    try {
      const antes = total(o);
      const { error } = await supabase.from("aportes").insert({
        objetivo_id: o.id,
        member_id: yo.id,
        cantidad: n,
        nota: nota || "",
      });
      if (error) return Alert.alert("Error", error.message);
      exito();
      if (antes < o.meta && antes + n >= o.meta) setConf(true);
      cargar();
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        <SeccionBanner source={require("../../assets/banners/objetivos.jpeg")} />
        <Titulo>OBJETIVOS</Titulo>
        <View style={{ marginBottom: 14 }}>
          <Btn
            title="+ Nuevo objetivo"
            onPress={() => {
              tap();
              setNuevo(true);
            }}
          />
        </View>
        {obs.length === 0 && <Text style={{ color: C.mut }}>Creá el primero</Text>}
        {obs.map((o, i) => {
          const porPersona = aportesDe(o);
          const t = porPersona.reduce((acc, r) => acc + Number(r.total), 0);
          const pct = o.meta > 0 ? Math.round((t / o.meta) * 100) : 0;
          return (
            <Appear key={o.id} i={i}>
              <Card
                onPress={() => {
                  tap();
                  setSelId(o.id);
                }}
              >
                <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 8 }}>
                  <Text style={{ fontSize: 30 }}>{o.emoji}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontWeight: "900", fontSize: 17, color: C.ink }}>{o.nombre}</Text>
                    <Text style={{ color: C.mut }}>{o.tipo === "individual" ? "Cada uno suma" : "Suma el grupo"}</Text>
                  </View>
                  <Text style={{ fontFamily: F.display, fontSize: 22, color: t >= o.meta ? C.or : C.ink }}>{pct}%</Text>
                </View>
                <Barra pct={t / o.meta} />
                <Text style={{ marginTop: 6, fontWeight: "700", color: C.ink }}>
                  {t} / {o.meta} {o.unidad}
                </Text>

                {porPersona.length > 0 && (
                  <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
                    {porPersona.map((r) => {
                      const apodo = mp(r.member_id)?.apodo || "—";
                      return (
                        <View
                          key={r.member_id}
                          style={{
                            backgroundColor: C.soft,
                            borderWidth: 1,
                            borderColor: C.ln,
                            borderRadius: 999,
                            paddingHorizontal: 10,
                            paddingVertical: 4,
                          }}
                        >
                          <Text style={{ fontSize: 12, fontWeight: "700", color: C.ink }}>
                            {apodo}: {Number(r.total)} {o.unidad}
                          </Text>
                        </View>
                      );
                    })}
                  </View>
                )}

                {o.fecha_limite ? <Text style={{ color: C.mut, marginTop: 6 }}>{plazoTxt(o, t)}</Text> : null}
              </Card>
            </Appear>
          );
        })}
      </ScrollView>

      {nuevo && (
        <Nuevo
          saving={saving}
          onClose={() => !saving && setNuevo(false)}
          onOk={async (f) => {
            setSaving(true);
            try {
              const { error } = await supabase.from("objetivos").insert(f);
              if (error) Alert.alert("Error", error.message);
              else {
                exito();
                setNuevo(false);
                cargar();
              }
            } finally {
              setSaving(false);
            }
          }}
        />
      )}

      {sel && (
        <Detalle
          o={sel}
          total={total(sel)}
          res={res}
          members={members}
          yo={yo}
          sumar={sumar}
          saving={saving}
          onRefresh={cargar}
          onClose={() => setSelId(null)}
          borrar={() =>
            Alert.alert("¿Borrar objetivo?", "Se pierden todos los aportes.", [
              { text: "Cancelar" },
              {
                text: "Borrar",
                style: "destructive",
                onPress: async () => {
                  await supabase.from("objetivos").delete().eq("id", sel.id);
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
