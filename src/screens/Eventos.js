import React, { useCallback, useState } from "react";
import { View, Text, ScrollView, Alert } from "react-native";
import { Campo, FechaCampo } from "../campos";
import { supabase } from "../supabase";
import { useLive } from "../live";
import { C } from "../theme";
import { useApp } from "../ctx";
import { Card, Avatar, Btn, Appear, Titulo, Pantalla, SeccionBanner } from "../ui";
import { Nom, Chip, MemChip } from "../nom";
import { hoy, sumaDias, diasHasta, fechaValida } from "../util";
import { programar } from "../notificaciones";

const inp = { backgroundColor: C.card, borderWidth: 2, borderColor: C.ink, borderRadius: 10, padding: 10, fontSize: 16, marginBottom: 10 };
const fmtF = (f) => (f ? f.split("-").reverse().join("-") : "Sin fecha");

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

function Form({ ini, members, venues, onClose, onOk, saving }) {
  const [f, setF] = useState({
    nombre: ini?.nombre || "",
    fecha: ini?.fecha || "",
    lugar: ini?.lugar || "",
    participantes: ini?.participantes || [],
    detalle: ini?.detalle || "",
  });
  const s = (k) => (v) => setF({ ...f, [k]: v });
  const tog = (id) => s("participantes")(f.participantes.includes(id) ? f.participantes.filter((x) => x !== id) : [...f.participantes, id]);

  return (
    <Pantalla titulo={ini ? "EDITAR EVENTO" : "NUEVO EVENTO"} onClose={onClose}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
        <Campo placeholder="Nombre" value={f.nombre} onChangeText={s("nombre")} style={inp} />
        <FechaCampo label="Fecha" value={f.fecha} onChange={s("fecha")} mb={6} />
        <View style={{ flexDirection: "row", gap: 8, marginBottom: 12 }}>
          <Chip t="Hoy" onPress={() => s("fecha")(hoy())} />
          <Chip t="Mañana" onPress={() => s("fecha")(sumaDias(1))} />
        </View>
        <Campo placeholder="Lugar" value={f.lugar} onChangeText={s("lugar")} style={[inp, { marginBottom: 6 }]} />
        {venues.length > 0 && (
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
            {venues.map((v) => (
              <Chip key={v.id} t={"📍 " + v.nombre} on={f.lugar === v.nombre} onPress={() => s("lugar")(v.nombre)} />
            ))}
          </View>
        )}
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
          <Text style={{ fontWeight: "900", color: C.ink }}>Participantes ({f.participantes.length})</Text>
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
          placeholder="Descripción  "
          value={f.detalle}
          onChangeText={s("detalle")}
          multiline
          style={[inp, { minHeight: 100, textAlignVertical: "top" }]}
        />
        <Btn
          title="Guardar evento"
          loading={saving}
          onPress={() => {
            if (!f.nombre.trim()) return Alert.alert("Poné un nombre");
            if (!fechaValida(f.fecha)) return Alert.alert("Falta la fecha", "Elegí la fecha en el calendario.");
            onOk({ ...f, nombre: f.nombre.trim(), lugar: f.lugar.trim(), detalle: f.detalle.trim() });
          }}
        />
      </ScrollView>
    </Pantalla>
  );
}

function Detalle({ e, members, onClose, onEdit, onDel }) {
  return (
    <Pantalla titulo={e.nombre.toUpperCase()} onClose={onClose}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 50 }}>
        <Text style={{ fontSize: 18, fontWeight: "800", color: C.ink }}>📅 {fmtF(e.fecha)}</Text>
        <Text style={{ fontSize: 16, marginBottom: 14, color: C.ink }}>📍 {e.lugar || "Sin lugar"}</Text>
        <Text style={{ fontWeight: "900", color: C.or, marginBottom: 6 }}>PARTICIPANTES ({(e.participantes || []).length})</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10, marginBottom: 14 }}>
          {(e.participantes || []).map((id) => {
            const m = members.find((x) => x.id === id);
            return m ? <Nom key={id} n={m.apodo} members={members} size={30} /> : null;
          })}
        </View>
        <Text style={{ fontWeight: "900", color: C.or, marginBottom: 6 }}>¿QUÉ SE HIZO?</Text>
        <Text style={{ fontSize: 16, color: C.ink, marginBottom: 20 }}>{e.detalle || "Todavía no se cargó el detalle."}</Text>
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

export default function Eventos() {
  const { members } = useApp();
  const [rows, setRows] = useState([]);
  const [venues, setVenues] = useState([]);
  const [selId, setSelId] = useState(null);
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);

  const cargar = useCallback(async () => {
    const [a, b] = await Promise.all([
      supabase.from("events").select("*").order("fecha", { ascending: false }),
      supabase.from("venues").select("id,nombre").order("nombre"),
    ]);
    if (!a.error) setRows(a.data);
    if (!b.error) setVenues(b.data);
  }, []);
  useLive(["events", "venues"], cargar);

  const h = hoy();
  const prox = rows.filter((e) => e.fecha && e.fecha >= h).sort((a, b) => (a.fecha < b.fecha ? -1 : 1));
  const hist = rows.filter((e) => !e.fecha || e.fecha < h);
  const sel = rows.find((e) => e.id === selId);

  async function guardar(f) {
    setSaving(true);
    const q = form.ini ? supabase.from("events").update(f).eq("id", form.ini.id).select() : supabase.from("events").insert(f).select();
    const { data, error } = await q;
    setSaving(false);
    if (error) return Alert.alert("No se pudo guardar", error.message);
    if (!data || !data.length) return Alert.alert("No se guardó", "Ejecutá supabase/update_3.sql en Supabase y probá de nuevo.");
    setForm(null);
    await cargar();
    programar(members);
  }

  const Fila = ({ e, i, futuro }) => {
    const d = e.fecha ? diasHasta(e.fecha) : null;
    return (
      <Appear i={i}>
        <Card onPress={() => setSelId(e.id)}>
          <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 8 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: "900", fontSize: 17, color: C.ink }}>{e.nombre}</Text>
              <Text style={{ color: C.mut }}>{fmtF(e.fecha)} · 📍 {e.lugar || "Sin lugar"}</Text>
            </View>
            {futuro && d !== null && (
              <View style={{ backgroundColor: C.yl, borderWidth: 1.5, borderColor: C.ink, borderRadius: 20, paddingHorizontal: 9, paddingVertical: 2 }}>
                <Text style={{ fontWeight: "800", fontSize: 12, color: C.ink }}>
                  {d === 0 ? "¡Hoy!" : d === 1 ? "Mañana" : `En ${d} días`}
                </Text>
              </View>
            )}
          </View>
          <View style={{ marginTop: 8 }}>
            <Pilas ids={e.participantes} members={members} />
          </View>
        </Card>
      </Appear>
    );
  };

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        <SeccionBanner
          source={require("../../assets/banners/eventos.jpeg")}
        />
        <View style={{ marginBottom: 14 }}>
          <Btn title="+ Nuevo evento" onPress={() => setForm({ ini: null })} />
        </View>
        {prox.length > 0 && (
          <>
            <Titulo size={22}>PRÓXIMAS JUNTADAS</Titulo>
            {prox.map((e, i) => (
              <Fila key={e.id} e={e} i={i} futuro />
            ))}
          </>
        )}
        <Titulo size={22}>HISTORIAL</Titulo>
        {hist.length === 0 && <Text style={{ color: C.mut }}>Todavía no hay eventos pasados.</Text>}
        {hist.map((e, i) => (
          <Fila key={e.id} e={e} i={i} />
        ))}
      </ScrollView>
      {form && <Form ini={form.ini} members={members} venues={venues} saving={saving} onClose={() => !saving && setForm(null)} onOk={guardar} />}
      {sel && !form && (
        <Detalle
          e={sel}
          members={members}
          onClose={() => setSelId(null)}
          onEdit={() => setForm({ ini: sel })}
          onDel={() =>
            Alert.alert("¿Borrar evento?", sel.nombre, [
              { text: "Cancelar" },
              {
                text: "Borrar",
                style: "destructive",
                onPress: async () => {
                  await supabase.from("events").delete().eq("id", sel.id);
                  setSelId(null);
                  await cargar();
                  programar(members);
                },
              },
            ])
          }
        />
      )}
    </View>
  );
}