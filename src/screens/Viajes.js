import React, { useCallback, useState } from "react";
import { View, Text, ScrollView, Alert } from "react-native";
import { supabase } from "../supabase";
import { useLive } from "../live";
import { C } from "../theme";
import { useApp } from "../ctx";
import { Card, Avatar, Btn, Appear, Titulo, Pantalla, SeccionBanner } from "../ui";
import { Nom, MemChip, Chip } from "../nom";
import { Campo, FechaCampo, verFecha } from "../campos";
import { hoy } from "../util";

const inp = { backgroundColor: C.card, borderWidth: 2, borderColor: C.ink, borderRadius: 10, padding: 10, fontSize: 16, marginBottom: 10 };

const dur = (a, b) => {
  if (!a || !b) return null;
  const [y1, m1, d1] = a.split("-").map(Number);
  const [y2, m2, d2] = b.split("-").map(Number);
  return Math.round((new Date(y2, m2 - 1, d2) - new Date(y1, m1 - 1, d1)) / 864e5) + 1;
};

const rango = (v) => `${verFecha(v.desde)} → ${verFecha(v.hasta)}`;
const dias = (v) => {
  const n = dur(v.desde, v.hasta);
  return n ? ` · ${n} ${n === 1 ? "día" : "días"}` : "";
};

function Pilas({ ids, members, max = 6 }) {
  const l = (ids || []).map((i) => members.find((m) => m.id === i)).filter(Boolean);
  return (
    <View style={{ flexDirection: "row", alignItems: "center" }}>
      {l.slice(0, max).map((m, i) => (
        <View key={m.id} style={{ marginLeft: i ? -10 : 0 }}>
          <Avatar m={m} size={30} />
        </View>
      ))}
      {l.length > max && <Text style={{ marginLeft: 6, fontWeight: "800", color: C.ink }}>+{l.length - max}</Text>}
      {l.length === 0 && <Text style={{ color: C.mut }}>Sin participantes cargados</Text>}
    </View>
  );
}

function Form({ ini, members, onClose, onOk, saving }) {
  const [f, setF] = useState({
    lugar: ini?.lugar || "",
    desde: ini?.desde || "",
    hasta: ini?.hasta || "",
    participantes: ini?.participantes || [],
    descripcion: ini?.descripcion || "",
  });
  const s = (k) => (v) => setF({ ...f, [k]: v });
  const tog = (id) => s("participantes")(f.participantes.includes(id) ? f.participantes.filter((x) => x !== id) : [...f.participantes, id]);

  return (
    <Pantalla titulo={ini ? "EDITAR VIAJE" : "NUEVO VIAJE"} onClose={onClose}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
        <Campo placeholder="Lugar" value={f.lugar} onChangeText={s("lugar")} style={inp} />
        <FechaCampo label="Desde" value={f.desde} onChange={(v) => setF({ ...f, desde: v, hasta: f.hasta && f.hasta < v ? v : f.hasta })} />
        <FechaCampo label="Hasta" value={f.hasta} onChange={s("hasta")} min={f.desde || undefined} />
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
          <Text style={{ fontWeight: "900", color: C.ink }}>¿Quiénes fueron? ({f.participantes.length})</Text>
          <Chip
            t={f.participantes.length === members.length ? "Ninguno" : "Todos"}
            onPress={() => s("participantes")(f.participantes.length === members.length ? [] : members.map((m) => m.id))}
          />
        </View>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
          {members.map((m) => (
            <MemChip key={m.id} m={m} on={f.participantes.includes(m.id)} onPress={() => tog(m.id)} />
          ))}
        </View>
        <Campo
          placeholder="Descripción del viaje"
          value={f.descripcion}
          onChangeText={s("descripcion")}
          multiline
          style={[inp, { minHeight: 110, textAlignVertical: "top" }]}
        />
        <Btn
          title="Guardar viaje"
          loading={saving}
          onPress={() => {
            if (!f.lugar.trim()) return Alert.alert("Falta el lugar");
            if (!f.desde || !f.hasta) return Alert.alert("Faltan las fechas", "Elegí desde qué día y hasta qué día fue el viaje.");
            if (f.hasta < f.desde) return Alert.alert("Fechas al revés", "La fecha de vuelta no puede ser anterior a la de ida.");
            onOk({ ...f, lugar: f.lugar.trim(), descripcion: f.descripcion.trim() });
          }}
        />
      </ScrollView>
    </Pantalla>
  );
}

function Detalle({ v, members, onClose, onEdit, onDel }) {
  return (
    <Pantalla titulo={("✈️ " + v.lugar).toUpperCase()} onClose={onClose}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 50 }}>
        <Text style={{ fontSize: 18, fontWeight: "800", marginBottom: 14, color: C.ink }}>
          📅 {rango(v)}
          {dias(v)}
        </Text>
        <Text style={{ fontWeight: "900", color: C.or, marginBottom: 6 }}>QUIÉNES FUERON ({(v.participantes || []).length})</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10, marginBottom: 14 }}>
          {(v.participantes || []).map((id) => {
            const m = members.find((x) => x.id === id);
            return m ? <Nom key={id} n={m.apodo} members={members} size={30} /> : null;
          })}
        </View>
        <Text style={{ fontWeight: "900", color: C.or, marginBottom: 6 }}>DESCRIPCIÓN</Text>
        <Text style={{ fontSize: 16, color: C.ink, marginBottom: 20 }}>{v.descripcion || "Todavía no se cargó la descripción."}</Text>
        <View style={{ flexDirection: "row", gap: 10 }}>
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

export default function Viajes() {
  const { members } = useApp();
  const [rows, setRows] = useState([]);
  const [selId, setSelId] = useState(null);
  const [form, setForm] = useState(null);
  const [err, setErr] = useState("");
  const [saving, setSaving] = useState(false);

  const cargar = useCallback(async () => {
    const { data, error } = await supabase.from("viajes").select("*").order("desde", { ascending: false });
    if (error) setErr(error.message);
    else {
      setErr("");
      setRows(data);
    }
  }, []);
  useLive(["viajes"], cargar);

  const h = hoy();
  const prox = rows.filter((v) => v.hasta && v.hasta >= h).sort((a, b) => (a.desde < b.desde ? -1 : 1));
  const pas = rows.filter((v) => !v.hasta || v.hasta < h);
  const sel = rows.find((v) => v.id === selId);

  async function guardar(f) {
    setSaving(true);
    const q = form.ini ? supabase.from("viajes").update(f).eq("id", form.ini.id).select() : supabase.from("viajes").insert(f).select();
    const { data, error } = await q;
    setSaving(false);
    if (error) return Alert.alert("No se pudo guardar", error.message);
    if (!data || !data.length) return Alert.alert("No se guardó", "Ejecutá supabase/update_5.sql en Supabase y probá de nuevo.");
    setForm(null);
    cargar();
  }

  const Fila = ({ v, i }) => (
    <Appear i={i}>
      <Card onPress={() => setSelId(v.id)}>
        <Text style={{ fontWeight: "900", fontSize: 18, color: C.ink }}>✈️ {v.lugar}</Text>
        <Text style={{ color: C.mut, marginBottom: 6 }}>
          {rango(v)}
          {dias(v)}
        </Text>
        <Pilas ids={v.participantes} members={members} />
        {v.descripcion ? <Text numberOfLines={2} style={{ color: C.ink, marginTop: 8 }}>{v.descripcion}</Text> : null}
      </Card>
    </Appear>
  );

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        <SeccionBanner
          source={require("../../assets/banners/viajes.jpeg")}
        />
        <View style={{ marginBottom: 14 }}>
          <Btn title="+ Nuevo viaje" onPress={() => setForm({ ini: null })} />
        </View>
        {err ? <Text style={{ color: C.err, marginBottom: 10 }}>No se pudo cargar: {err}</Text> : null}
        {prox.length > 0 && (
          <>
            <Titulo size={22}>PRÓXIMOS</Titulo>
            {prox.map((v, i) => (
              <Fila key={v.id} v={v} i={i} />
            ))}
          </>
        )}
        <Titulo size={22}>VIAJES ANTERIORES</Titulo>
        {pas.length === 0 && !err && <Text style={{ color: C.mut }}>Todavía no hay viajes cargados.</Text>}
        {pas.map((v, i) => (
          <Fila key={v.id} v={v} i={i} />
        ))}
      </ScrollView>
      {form && <Form ini={form.ini} members={members} saving={saving} onClose={() => !saving && setForm(null)} onOk={guardar} />}
      {sel && !form && (
        <Detalle
          v={sel}
          members={members}
          onClose={() => setSelId(null)}
          onEdit={() => setForm({ ini: sel })}
          onDel={() =>
            Alert.alert("¿Borrar viaje?", sel.lugar, [
              { text: "Cancelar" },
              {
                text: "Borrar",
                style: "destructive",
                onPress: async () => {
                  await supabase.from("viajes").delete().eq("id", sel.id);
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