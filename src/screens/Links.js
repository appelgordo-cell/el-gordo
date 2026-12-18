import React, { useCallback, useState } from "react";
import { View, Text, ScrollView, Alert, Linking } from "react-native";
import { Campo } from "../campos";
import { supabase } from "../supabase";
import { useLive } from "../live";
import { C } from "../theme";
import { Card, Btn, Appear, Titulo, Pantalla } from "../ui";

const inp = { backgroundColor: C.card, borderWidth: 2, borderColor: C.ink, borderRadius: 10, padding: 10, fontSize: 16, marginBottom: 10 };

export default function Links() {
  const [rows, setRows] = useState([]);
  const [nuevo, setNuevo] = useState(false);
  const [nombre, setNombre] = useState("");
  const [url, setUrl] = useState("");
  const [desc, setDesc] = useState("");
  const [saving, setSaving] = useState(false);

  const cargar = useCallback(async () => {
    const { data } = await supabase.from("links").select("*").order("id");
    if (data) setRows(data);
  }, []);
  useLive(["links"], cargar);

  const host = (u) => u.replace(/^https?:\/\//i, "").split("/")[0];

  async function crear() {
    if (!nombre.trim() || !url.trim()) return Alert.alert("Poné un nombre y una dirección");
    const u = /^https?:\/\//i.test(url.trim()) ? url.trim() : "https://" + url.trim();
    setSaving(true);
    const { error } = await supabase.from("links").insert({ nombre: nombre.trim(), url: u, descripcion: desc.trim() });
    setSaving(false);
    if (error) return Alert.alert("No se pudo guardar", error.message);
    setNuevo(false);
    setNombre("");
    setUrl("");
    setDesc("");
    cargar();
  }

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        <Titulo>LINKS ÚTILES</Titulo>
        <View style={{ marginBottom: 14 }}>
          <Btn title="+ Nuevo link" onPress={() => setNuevo(true)} />
        </View>
        {rows.length === 0 && (
          <Text style={{ color: C.mut }}>Guardá acá los links que usan seguido: grupo de WhatsApp, canchas, fotos del grupo, planillas…</Text>
        )}
        {rows.map((l, i) => (
          <Appear key={l.id} i={i}>
            <Card>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                <Text style={{ fontSize: 26 }}>🔗</Text>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: "900", fontSize: 17, color: C.ink }}>{l.nombre}</Text>
                  <Text numberOfLines={1} style={{ color: C.mut }}>{l.descripcion || host(l.url)}</Text>
                </View>
              </View>
              <View style={{ flexDirection: "row", gap: 10, marginTop: 10 }}>
                <View style={{ flex: 2 }}>
                  <Btn title="Abrir" onPress={() => Linking.openURL(l.url).catch(() => Alert.alert("No se pudo abrir el link"))} />
                </View>
                <View style={{ flex: 1 }}>
                  <Btn
                    secondary
                    title="Borrar"
                    onPress={() =>
                      Alert.alert("¿Borrar link?", l.nombre, [
                        { text: "Cancelar" },
                        {
                          text: "Borrar",
                          style: "destructive",
                          onPress: async () => {
                            await supabase.from("links").delete().eq("id", l.id);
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

      {nuevo && (
        <Pantalla titulo="NUEVO LINK" onClose={() => !saving && setNuevo(false)}>
          <ScrollView contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled">
            <Campo placeholder="Nombre (ej: Grupo de WhatsApp)" value={nombre} onChangeText={setNombre} style={inp} />
            <Campo placeholder="Dirección (https://…)" value={url} onChangeText={setUrl} autoCapitalize="none" autoCorrect={false} keyboardType="url" style={inp} />
            <Campo placeholder="Descripción (opcional)" value={desc} onChangeText={setDesc} style={inp} />
            <Btn title="Guardar link" loading={saving} onPress={crear} />
          </ScrollView>
        </Pantalla>
      )}
    </View>
  );
}