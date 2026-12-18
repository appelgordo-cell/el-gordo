import React, { useCallback, useState } from "react";
import { View, Text, ScrollView, Alert, Image, Pressable, Modal, Linking } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { Campo } from "../campos";
import { supabase } from "../supabase";
import { useLive } from "../live";
import { C } from "../theme";
import { Card, Btn, Appear, Titulo, Pantalla, SeccionBanner } from "../ui";
import { b64buf } from "../util";
import { MapaVer, MapaPick } from "../mapa";

const inp = { backgroundColor: C.card, borderWidth: 2, borderColor: C.ink, borderRadius: 10, padding: 10, fontSize: 16, marginBottom: 10 };

function Form({ ini, onClose, onOk, saving }) {
  const [nombre, setNombre] = useState(ini?.nombre || "");
  const [dir, setDir] = useState(ini?.direccion || "");
  const [notas, setNotas] = useState(ini?.notas || "");
  const [pos, setPos] = useState(ini && ini.lat != null ? { lat: ini.lat, lng: ini.lng } : null);

  return (
    <Pantalla titulo={ini ? "EDITAR PREDIO" : "NUEVO PREDIO"} onClose={onClose}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
        <Campo placeholder="Nombre del predio" value={nombre} onChangeText={setNombre} style={inp} />
        <Campo placeholder="Dirección" value={dir} onChangeText={setDir} style={inp} />
        <Campo placeholder="Descripción" value={notas} onChangeText={setNotas} multiline style={[inp, { minHeight: 70, textAlignVertical: "top" }]} />
        <Text style={{ fontWeight: "900", marginBottom: 6, color: C.ink }}>Ubicación en el mapa</Text>
        <MapaPick ini={pos} onPick={setPos} />
        <Text style={{ marginVertical: 10, color: pos ? C.ink : C.mut, fontWeight: "700" }}>
          {pos ? `📍 Ubicación marcada (${pos.lat.toFixed(4)}, ${pos.lng.toFixed(4)})` : "Todavía no marcaste el lugar en el mapa"}
        </Text>
        <Btn
          title="Guardar predio"
          loading={saving}
          onPress={() => {
            if (!nombre.trim()) return Alert.alert("Poné un nombre");
            onOk({ nombre: nombre.trim(), direccion: dir.trim(), notas: notas.trim(), lat: pos ? pos.lat : null, lng: pos ? pos.lng : null });
          }}
        />
      </ScrollView>
    </Pantalla>
  );
}

export default function Predios() {
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState(null);
  const [visor, setVisor] = useState(null);
  const [subiendo, setSubiendo] = useState(false);
  const [saving, setSaving] = useState(false);

  const cargar = useCallback(async () => {
    const { data } = await supabase.from("venues").select("*").order("id", { ascending: false });
    if (data) setRows(data);
  }, []);
  useLive(["venues"], cargar);

  const pins = rows.filter((v) => v.lat != null && v.lng != null).map((v) => ({ id: v.id, n: v.nombre, lat: v.lat, lng: v.lng }));

  async function guardar(f) {
    setSaving(true);
    const q = form.ini ? supabase.from("venues").update(f).eq("id", form.ini.id).select() : supabase.from("venues").insert(f).select();
    const { data, error } = await q;
    setSaving(false);
    if (error) return Alert.alert("No se pudo guardar", error.message);
    if (!data || !data.length) return Alert.alert("No se guardó", "Ejecutá supabase/update_3.sql en Supabase y probá de nuevo.");
    setForm(null);
    cargar();
  }

  async function agregarFotos(v) {
    if (subiendo) return;
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsMultipleSelection: true, selectionLimit: 5, quality: 0.5, base64: true });
    if (r.canceled) return;
    setSubiendo(true);
    try {
      const urls = [];
      for (const [i, a] of r.assets.entries()) {
        if (!a.base64) continue;
        const path = `predios/${v.id}-${Date.now()}-${i}.jpg`;
        const up = await supabase.storage.from("fotos").upload(path, b64buf(a.base64), { contentType: a.mimeType || "image/jpeg" });
        if (up.error) throw up.error;
        urls.push(supabase.storage.from("fotos").getPublicUrl(path).data.publicUrl);
      }
      const { data, error } = await supabase.from("venues").update({ fotos: [...(v.fotos || []), ...urls] }).eq("id", v.id).select();
      if (error) throw error;
      if (!data || !data.length) throw new Error("La base de datos no aceptó el cambio (ejecutá supabase/update_3.sql)");
      await cargar();
    } catch (e) {
      Alert.alert("No se pudo subir la foto", String(e.message || e));
    }
    setSubiendo(false);
  }

  async function borrarFoto() {
    const v = rows.find((x) => x.id === visor.id);
    if (!v) return;
    const fotos = (v.fotos || []).filter((_, i) => i !== visor.i);
    await supabase.from("venues").update({ fotos }).eq("id", v.id);
    setVisor(null);
    cargar();
  }

  const abrirMapa = (v) =>
    Linking.openURL(
      v.lat != null
        ? `https://www.google.com/maps/search/?api=1&query=${v.lat},${v.lng}`
        : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(v.nombre + " " + (v.direccion || ""))}`
    ).catch(() => Alert.alert("No se pudo abrir el mapa"));

  const vv = visor ? rows.find((x) => x.id === visor.id) : null;

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        <SeccionBanner source={require("../../assets/banners/predios.jpeg")}/>
        <Titulo>PREDIOS</Titulo>
        <View style={{ marginBottom: 14, zIndex: 10 }}>
          <Btn title="+ Nuevo predio" onPress={() => setForm({ ini: null })} />
        </View>
        {pins.length > 0 && (
          <View style={{ marginBottom: 16, overflow: "hidden", borderRadius: 12, zIndex: 1 }}>
            <MapaVer pins={pins} onOpen={(id) => setForm({ ini: rows.find((r) => r.id === id) })} />
            <Text style={{ color: C.mut, fontSize: 12, marginTop: 4 }}>Tocá un pin para editar ese predio.</Text>
          </View>
        )}
        {subiendo && <Text style={{ color: C.or, fontWeight: "800", marginBottom: 8 }}>Subiendo fotos…</Text>}
        {rows.length === 0 && <Text style={{ color: C.mut }}>Cargá los lugares donde suelen juntarse y marcalos en el mapa.</Text>}
        {rows.map((v, i) => (
          <Appear key={v.id} i={i}>
            <Card>
              <Text style={{ fontWeight: "900", fontSize: 18, color: C.ink }}>{v.nombre}</Text>
              <Text style={{ color: C.mut }}>
                📍 {v.direccion || "Sin dirección"}
                {v.lat == null ? "  ·  sin ubicación en el mapa" : ""}
              </Text>
              {(v.fotos || []).length > 0 && (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 8 }}>
                  {v.fotos.map((u, k) => (
                    <Pressable key={u} onPress={() => setVisor({ id: v.id, i: k })}>
                      <Image source={{ uri: u }} style={{ width: 120, height: 90, borderRadius: 10, borderWidth: 2, borderColor: C.ink, marginRight: 8 }} />
                    </Pressable>
                  ))}
                </ScrollView>
              )}
              {v.notas ? <Text style={{ color: C.ink, marginVertical: 4 }}>{v.notas}</Text> : null}
              <View style={{ flexDirection: "row", gap: 8, marginTop: 8, flexWrap: "wrap" }}>
                <View style={{ flexGrow: 1 }}>
                  <Btn small title="Cómo llegar" onPress={() => abrirMapa(v)} />
                </View>
                <View style={{ flexGrow: 1 }}>
                  <Btn small secondary title="+ Fotos" disabled={subiendo} onPress={() => agregarFotos(v)} />
                </View>
                <View style={{ flexGrow: 1 }}>
                  <Btn small secondary title="Editar" onPress={() => setForm({ ini: v })} />
                </View>
                <View style={{ flexGrow: 1 }}>
                  <Btn
                    small
                    secondary
                    danger
                    title="Borrar"
                    onPress={() =>
                      Alert.alert("¿Borrar predio?", v.nombre, [
                        { text: "Cancelar" },
                        {
                          text: "Borrar",
                          style: "destructive",
                          onPress: async () => {
                            await supabase.from("venues").delete().eq("id", v.id);
                            cargar();
                          },
                        },
                      ])
                    }
                  />
                </View>
              </View>
            </Card>
          </Appear>
        ))}
      </ScrollView>
      {form && <Form ini={form.ini} saving={saving} onClose={() => !saving && setForm(null)} onOk={guardar} />}
      {vv && (
        <Modal animationType="fade" onRequestClose={() => setVisor(null)}>
          <View style={{ flex: 1, backgroundColor: "#000", justifyContent: "center" }}>
            <Image source={{ uri: vv.fotos[visor.i] }} resizeMode="contain" style={{ width: "100%", height: "75%" }} />
            <View style={{ flexDirection: "row", gap: 10, padding: 16 }}>
              <View style={{ flex: 1 }}>
                <Btn secondary title="Cerrar" onPress={() => setVisor(null)} />
              </View>
              <View style={{ flex: 1 }}>
                <Btn
                  secondary
                  danger
                  title="Borrar foto"
                  onPress={() => Alert.alert("¿Borrar esta foto?", "", [{ text: "Cancelar" }, { text: "Borrar", style: "destructive", onPress: borrarFoto }])}
                />
              </View>
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
}