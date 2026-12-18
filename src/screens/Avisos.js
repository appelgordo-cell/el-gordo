import React, { useCallback, useState } from "react";
import { View, Text, ScrollView, Alert } from "react-native";
import { supabase } from "../supabase";
import { useLive } from "../live";
import { C } from "../theme";
import { useApp } from "../ctx";
import { Card, Avatar, Btn, Appear, Titulo, Pantalla, Campana, SeccionBanner } from "../ui";
import { Chip, MemChip } from "../nom";
import { Campo, FechaCampo, HoraCampo } from "../campos";
import { hoy } from "../util";

const inp = { backgroundColor: C.card, borderWidth: 2, borderColor: C.ink, borderRadius: 10, padding: 10, fontSize: 16, marginBottom: 10 };
const fmtTs = (iso) => {
  const d = new Date(iso);
  const p = (n) => String(n).padStart(2, "0");
  return `${p(d.getDate())}-${p(d.getMonth() + 1)}-${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
};

function Pilas({ ids, members, max = 6 }) {
  const l = (ids || []).map((i) => members.find((m) => m.id === i)).filter(Boolean);
  if (l.length === members.length && l.length > 1) return <Text style={{ fontWeight: "800", color: C.ink }}>👥 Todo el grupo ({l.length})</Text>;
  return (
    <View style={{ flexDirection: "row", alignItems: "center" }}>
      {l.slice(0, max).map((m, i) => (
        <View key={m.id} style={{ marginLeft: i ? -10 : 0 }}>
          <Avatar m={m} size={28} />
        </View>
      ))}
      {l.length > max && <Text style={{ marginLeft: 6, fontWeight: "800", color: C.ink }}>+{l.length - max}</Text>}
    </View>
  );
}

function Form({ members, onClose, onOk, saving }) {
  const [titulo, setTitulo] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [dest, setDest] = useState(members.map((m) => m.id));
  const [cuando, setCuando] = useState("ahora");
  const [fecha, setFecha] = useState(hoy());
  const [hora, setHora] = useState("");
  const tog = (id) => setDest(dest.includes(id) ? dest.filter((x) => x !== id) : [...dest, id]);

  function enviar() {
    if (!titulo.trim() || !mensaje.trim()) return Alert.alert("Completá el título y el mensaje");
    if (dest.length === 0) return Alert.alert("Elegí a quién va dirigido el aviso");
    let iso = null;
    if (cuando === "programar") {
      if (!fecha || !hora) return Alert.alert("Falta la fecha o la hora", "Elegí cuándo se tiene que enviar.");
      const [y, m, d] = fecha.split("-").map(Number);
      const [h, mi] = hora.split(":").map(Number);
      const dt = new Date(y, m - 1, d, h, mi, 0, 0);
      if (dt.getTime() < Date.now() + 60000) return Alert.alert("Esa hora ya pasó", "Elegí un momento en el futuro.");
      iso = dt.toISOString();
    }
    onOk({ titulo: titulo.trim(), mensaje: mensaje.trim(), destinatarios: dest, programado_para: iso });
  }

  return (
    <Pantalla titulo="NUEVO AVISO" onClose={onClose}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
        <Campo placeholder="Título (ej: ¡Hoy hay asado!)" value={titulo} onChangeText={setTitulo} style={inp} />
        <Campo
          placeholder="Mensaje"
          value={mensaje}
          onChangeText={setMensaje}
          multiline
          style={[inp, { minHeight: 90, textAlignVertical: "top" }]}
        />
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
          <Text style={{ fontWeight: "900", color: C.ink }}>¿A quiénes les llega? ({dest.length})</Text>
          <Chip t={dest.length === members.length ? "Ninguno" : "Todos"} onPress={() => setDest(dest.length === members.length ? [] : members.map((m) => m.id))} />
        </View>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 14 }}>
          {members.map((m) => (
            <MemChip key={m.id} m={m} on={dest.includes(m.id)} onPress={() => tog(m.id)} />
          ))}
        </View>
        <Text style={{ fontWeight: "900", marginBottom: 6, color: C.ink }}>¿Cuándo?</Text>
        <View style={{ flexDirection: "row", gap: 8, marginBottom: 12 }}>
          <Chip t="Enviar ahora" on={cuando === "ahora"} onPress={() => setCuando("ahora")} />
          <Chip t="Programar" on={cuando === "programar"} onPress={() => setCuando("programar")} />
        </View>
        {cuando === "programar" && (
          <>
            <FechaCampo label="Fecha de envío" value={fecha} onChange={setFecha} min={hoy()} />
            <HoraCampo label="Hora de envío" value={hora} onChange={setHora} />
          </>
        )}
        <Btn title={cuando === "ahora" ? "Enviar aviso" : "Programar aviso"} loading={saving} onPress={enviar} />
      </ScrollView>
    </Pantalla>
  );
}

export default function Avisos() {
  const { members, yo } = useApp();
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState(false);
  const [err, setErr] = useState("");
  const [saving, setSaving] = useState(false);

  const cargar = useCallback(async () => {
    supabase.rpc("limpiar_avisos").then(() => {}, () => {});
    const { data, error } = await supabase.from("avisos").select("*").order("id", { ascending: false }).limit(60);
    if (error) setErr(error.message + " (¿ejecutaste supabase/update_8.sql?)");
    else {
      setErr("");
      setRows(data);
    }
  }, []);
  useLive(["avisos"], cargar);

  const pend = rows.filter((a) => !a.enviado).sort((a, b) => String(a.programado_para || "").localeCompare(String(b.programado_para || "")));
  const env = rows.filter((a) => a.enviado && Date.now() - new Date(a.enviado_en).getTime() < 24 * 3600 * 1000);

  async function crear(f) {
    setSaving(true);
    const { data, error } = await supabase.from("avisos").insert({ ...f, creado_por: yo?.id }).select().single();
    if (error) {
      setSaving(false);
      return Alert.alert("No se pudo crear el aviso", error.message);
    }
    if (!f.programado_para) {
      const r = await supabase.rpc("enviar_avisos_pendientes");
      setSaving(false);
      setForm(false);
      if (r.error) {
        Alert.alert(
          "El aviso quedó guardado, pero no se pudo enviar",
          r.error.message + "\n\nRevisá que hayas ejecutado supabase/activar_envio_avisos.sql."
        );
      } else {
        const a = await supabase.from("avisos").select("cantidad").eq("id", data.id).single();
        Alert.alert("¡Aviso enviado!", `Llegó a ${a.data?.cantidad ?? 0} ${a.data?.cantidad === 1 ? "celular" : "celulares"}.`);
      }
    } else {
      setSaving(false);
      setForm(false);
      Alert.alert("Aviso programado", `Se va a enviar el ${fmtTs(f.programado_para)}.`);
    }
    cargar();
  }

  const Fila = ({ a, i }) => (
    <Appear i={i}>
      <Card>
        <Text style={{ fontWeight: "900", fontSize: 17, color: C.ink }}>{a.titulo}</Text>
        <Text numberOfLines={3} style={{ color: C.ink, marginVertical: 4 }}>{a.mensaje}</Text>
        <Pilas ids={a.destinatarios} members={members} />
        {a.enviado ? (
          <Text style={{ color: C.mut, marginTop: 8 }}>
            ✅ Enviado {fmtTs(a.enviado_en)} · llegó a {a.cantidad ?? 0} {a.cantidad === 1 ? "celular" : "celulares"}
          </Text>
        ) : (
          <Text style={{ color: C.or, fontWeight: "800", marginTop: 8 }}>
            ⏳ {a.programado_para ? `Se envía el ${fmtTs(a.programado_para)}` : "Enviando…"}
          </Text>
        )}
        {!a.enviado && (
          <View style={{ marginTop: 8 }}>
            <Btn
              small
              secondary
              title="Cancelar aviso"
              onPress={() =>
                Alert.alert("¿Cancelar este aviso?", a.titulo, [
                  { text: "No" },
                  {
                    text: "Cancelar aviso",
                    style: "destructive",
                    onPress: async () => {
                      await supabase.from("avisos").delete().eq("id", a.id);
                      cargar();
                    },
                  },
                ])
              }
            />
          </View>
        )}
      </Card>
    </Appear>
  );

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        <SeccionBanner source={require("../../assets/banners/avisos.jpeg")} />
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <Titulo>AVISOS</Titulo>
          <View style={{ marginBottom: 10 }}>
            <Campana />
          </View>
        </View>
        
        <View style={{ marginBottom: 14 }}>
          <Btn title="+ Nuevo aviso" onPress={() => setForm(true)} />
        </View>
        {err ? <Text style={{ color: C.err, marginBottom: 10 }}>{err}</Text> : null}
        {pend.length > 0 && (
          <>
            <Titulo size={22}>PENDIENTES</Titulo>
            {pend.map((a, i) => (
              <Fila key={a.id} a={a} i={i} />
            ))}
          </>
        )}
        <Titulo size={22}>ENVIADOS</Titulo>
        <Text style={{ color: C.mut, marginBottom: 8 }}></Text>
        {env.length === 0 && !err && <Text style={{ color: C.mut }}></Text>}
        {env.map((a, i) => (
          <Fila key={a.id} a={a} i={i} />
        ))}
      </ScrollView>
      {form && <Form members={members} saving={saving} onClose={() => !saving && setForm(false)} onOk={crear} />}
    </View>
  );
}