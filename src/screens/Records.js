import React, { useCallback, useState } from "react";
import { View, Text, ScrollView, Alert } from "react-native";
import { Campo } from "../campos";
import { supabase } from "../supabase";
import { useLive } from "../live";
import { C, F } from "../theme";
import { useApp } from "../ctx";
import { Card, Btn, Appear, Confetti, Pantalla, SeccionBanner } from "../ui";
import { Nom, Chip, MemChip } from "../nom";

const inp = { backgroundColor: C.card, borderWidth: 2, borderColor: C.ink, borderRadius: 10, padding: 10, fontSize: 16, marginBottom: 10 };

function Nuevo({ onClose, onOk, saving }) {
  const [nombre, setNombre] = useState("");
  const [unidad, setUnidad] = useState("");
  const [bajo, setBajo] = useState(false);

  return (
    <Pantalla titulo="NUEVO RECORD" onClose={onClose}>
      <ScrollView contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled">
        <Campo placeholder="Nombre" value={nombre} onChangeText={setNombre} style={inp} />
        <Campo placeholder="Unidad" value={unidad} onChangeText={setUnidad} style={inp} />
        <Text style={{ color: C.mut, marginBottom: 6 }}>¿Qué marca gana?</Text>
        <View style={{ flexDirection: "row", gap: 8, marginBottom: 16 }}>
          <Chip t="La más alta" on={!bajo} onPress={() => setBajo(false)} />
          <Chip t="La más baja" on={bajo} onPress={() => setBajo(true)} />
        </View>
        <Btn
          title="Crear record"
          loading={saving}
          onPress={() => {
            if (!nombre.trim()) return Alert.alert("Poné un nombre");
            onOk({ nombre: nombre.trim(), unidad: unidad.trim(), menor_mejor: bajo });
          }}
        />
      </ScrollView>
    </Pantalla>
  );
}

function Marca({ r, yo, members, onClose, onOk, saving }) {
  const [mid, setMid] = useState(yo ? yo.id : null);
  const [v, setV] = useState("");

  return (
    <Pantalla titulo={"MARCA: " + r.nombre.toUpperCase()} onClose={onClose}>
      <ScrollView contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled">
        <Text style={{ fontWeight: "900", marginBottom: 6, color: C.ink }}>¿De quién es la marca?</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 14 }}>
          {members.map((m) => (
            <MemChip key={m.id} m={m} on={mid === m.id} onPress={() => setMid(m.id)} />
          ))}
        </View>
        <Campo value={v} onChangeText={setV} keyboardType="decimal-pad" placeholder={"Valor" + (r.unidad ? " (" + r.unidad + ")" : "")} style={inp} />
        <Btn
          title="Guardar marca"
          loading={saving}
          onPress={() => {
            const n = Number(v.replace(",", "."));
            if (!mid || !v.trim() || isNaN(n)) return Alert.alert("Elegí un integrante y poné un valor");
            onOk(mid, n);
          }}
        />
      </ScrollView>
    </Pantalla>
  );
}

export default function Records() {
  const { yo, members } = useApp();
  const [recs, setRecs] = useState([]);
  const [marks, setMarks] = useState([]);
  const [abierto, setAbierto] = useState(null);
  const [nuevo, setNuevo] = useState(false);
  const [marcar, setMarcar] = useState(null);
  const [conf, setConf] = useState(false);
  const [saving, setSaving] = useState(false);

  const cargar = useCallback(async () => {
    const [a, b] = await Promise.all([supabase.from("records").select("*").order("id"), supabase.from("record_marks").select("*")]);
    if (!a.error) setRecs(a.data);
    if (!b.error) setMarks(b.data);
  }, []);
  useLive(["records", "record_marks"], cargar);

  const rank = (r) => marks.filter((x) => x.record_id === r.id).sort((a, b) => (r.menor_mejor ? Number(a.valor) - Number(b.valor) : Number(b.valor) - Number(a.valor)));
  const nomDe = (id) => members.find((m) => m.id === id)?.apodo || "?";

  async function guardarMarca(r, mid, v) {
    setSaving(true);
    const rk = rank(r);
    const best = rk[0] ? Number(rk[0].valor) : null;
    const { error } = await supabase.from("record_marks").upsert({ record_id: r.id, member_id: mid, valor: v }, { onConflict: "record_id,member_id" });
    setSaving(false);
    if (error) return Alert.alert("No se pudo guardar", error.message);
    if (best === null || (r.menor_mejor ? v < best : v > best)) setConf(true);
    setMarcar(null);
    cargar();
  }

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        <SeccionBanner
          source={require("../../assets/banners/records.jpeg")}
        />
        <View style={{ marginBottom: 14 }}>
          <Btn title="+ Nuevo record" onPress={() => setNuevo(true)} />
        </View>
        {recs.length === 0 && <Text style={{ color: C.mut }}></Text>}
        {recs.map((r, i) => {
          const rk = rank(r);
          const w = rk[0];
          const open = abierto === r.id;
          return (
            <Appear key={r.id} i={i}>
              <Card onPress={() => setAbierto(open ? null : r.id)}>
                <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 10 }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontWeight: "900", fontSize: 18, color: C.ink }}>{r.nombre}</Text>
                    <Text style={{ color: C.mut, fontSize: 12 }}>
                      {r.menor_mejor ? "gana la más baja" : "gana la más alta"} {open ? "▴" : "▾"}
                    </Text>
                  </View>
                  {w ? (
                    <View style={{ alignItems: "flex-end", flexShrink: 1 }}>
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                        <Text>🥇</Text>
                        <Nom n={nomDe(w.member_id)} members={members} size={28} />
                      </View>
                      <Text style={{ fontFamily: F.display, fontSize: 20, color: C.or }}>
                        {Number(w.valor)} {r.unidad}
                      </Text>
                    </View>
                  ) : (
                    <Text style={{ color: C.mut }}>Sin marcas</Text>
                  )}
                </View>
                {open && (
                  <View style={{ marginTop: 12, borderTopWidth: 1.5, borderStyle: "dashed", borderColor: C.ln, paddingTop: 10 }}>
                    {rk.map((x, k) => (
                      <View key={x.member_id} style={{ flexDirection: "row", alignItems: "center", marginBottom: 8 }}>
                        <Text style={{ width: 30, fontSize: 18 }}>{["🥇", "🥈", "🥉"][k] || k + 1 + "."}</Text>
                        <Nom n={nomDe(x.member_id)} members={members} size={30} style={{ flex: 1 }} />
                        <Text style={{ fontWeight: "900", fontSize: 16, color: C.ink }}>
                          {Number(x.valor)} {r.unidad}
                        </Text>
                      </View>
                    ))}
                    <View style={{ flexDirection: "row", gap: 10, marginTop: 6 }}>
                      <View style={{ flex: 1 }}>
                        <Btn title="+ Cargar marca" onPress={() => setMarcar(r)} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Btn
                          secondary
                          danger
                          title="Borrar"
                          onPress={() =>
                            Alert.alert("¿Borrar este record?", "Se pierden todas las marcas.", [
                              { text: "Cancelar" },
                              {
                                text: "Borrar",
                                style: "destructive",
                                onPress: async () => {
                                  await supabase.from("records").delete().eq("id", r.id);
                                  cargar();
                                },
                              },
                            ])
                          }
                        />
                      </View>
                    </View>
                  </View>
                )}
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
            const { error } = await supabase.from("records").insert(f);
            setSaving(false);
            if (error) Alert.alert("Error", error.message);
            else {
              setNuevo(false);
              cargar();
            }
          }}
        />
      )}
      {marcar && <Marca r={marcar} yo={yo} members={members} saving={saving} onClose={() => !saving && setMarcar(null)} onOk={(mid, v) => guardarMarca(marcar, mid, v)} />}
      <Confetti show={conf} onEnd={() => setConf(false)} />
    </View>
  );
}