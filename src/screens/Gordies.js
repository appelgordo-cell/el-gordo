import React, { useCallback, useState } from "react";
import { View, Text, ScrollView, Alert, Modal } from "react-native";
import { Campo } from "../campos";
import { supabase } from "../supabase";
import { useLive } from "../live";
import { C } from "../theme";
import { useApp } from "../ctx";
import { Card, Btn, Appear, Titulo, Pantalla, SeccionBanner } from "../ui";
import { Nom, Chip, MemChip, sinInv } from "../nom";

const inp = { backgroundColor: C.card, borderWidth: 2, borderColor: C.ink, borderRadius: 10, padding: 10, fontSize: 16, marginBottom: 10 };

function Cat({ ini, members, onClose, onOk, saving }) {
  const apodos = members.map((m) => m.apodo.toLowerCase());
  const t0 = ini?.ternados || [];
  const [cat, setCat] = useState(ini?.categoria || "");
  const [sel, setSel] = useState(t0.filter((x) => apodos.includes(sinInv(x).toLowerCase())));
  const [otros, setOtros] = useState(t0.filter((x) => !apodos.includes(sinInv(x).toLowerCase())).join(", "));
  const [gan, setGan] = useState(ini?.ganador || "");
  const [desc, setDesc] = useState(ini?.descripcion || "");

  const nom = [...sel, ...otros.split(",").map((s) => s.trim()).filter(Boolean)];
  const tog = (a) => setSel(sel.includes(a) ? sel.filter((x) => x !== a) : [...sel, a]);

  return (
    <Pantalla titulo={ini ? "EDITAR CATEGORÍA" : "NUEVA CATEGORÍA"} onClose={onClose}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 50 }} keyboardShouldPersistTaps="handled">
        <Campo placeholder="Nombre del premio" value={cat} onChangeText={setCat} style={inp} />
        <Campo placeholder="Descripción" value={desc} onChangeText={setDesc} multiline style={[inp, { minHeight: 80, textAlignVertical: "top" }]} />
        <Text style={{ fontWeight: "900", marginBottom: 6, color: C.ink }}>Ternados (tocá para elegir)</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 10 }}>
          {members.map((m) => (
            <MemChip key={m.id} m={m} on={sel.includes(m.apodo)} onPress={() => tog(m.apodo)} />
          ))}
        </View>
        <Campo placeholder="Otros ternados (separados por coma)" value={otros} onChangeText={setOtros} style={inp} />
        <Text style={{ fontWeight: "900", marginBottom: 6, color: C.ink }}>Ganador (tocá para elegir)</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 16 }}>
          <Chip t="Sin definir" on={!gan} onPress={() => setGan("")} />
          {nom.map((n) => (
            <Chip key={n} t={"🏆 " + n} on={gan === n} onPress={() => setGan(n)} />
          ))}
        </View>
        <Btn
          title="Guardar"
          loading={saving}
          onPress={() => {
            if (!cat.trim()) return Alert.alert("Poné el nombre de la categoría");
            onOk({ categoria: cat.trim(), descripcion: desc.trim(), ternados: nom, ganador: nom.includes(gan) ? gan : "" });
          }}
        />
      </ScrollView>
    </Pantalla>
  );
}

function AnioDlg({ onClose, onOk }) {
  const [v, setV] = useState(String(new Date().getFullYear() + 1));
  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: "#000a", justifyContent: "center", padding: 24 }}>
        <Card>
          <Titulo size={22}>NUEVO AÑO</Titulo>
          <Campo placeholder="Año (ej: 2027)" value={v} onChangeText={setV} keyboardType="number-pad" style={inp} />
          <View style={{ flexDirection: "row", gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Btn secondary title="Cancelar" onPress={onClose} />
            </View>
            <View style={{ flex: 1 }}>
              <Btn
                title="Crear"
                onPress={() => {
                  if (/^\d{4}$/.test(v)) onOk(Number(v));
                  else Alert.alert("Poné un año de 4 cifras");
                }}
              />
            </View>
          </View>
        </Card>
      </View>
    </Modal>
  );
}

export default function Gordies() {
  const { members } = useApp();
  const [rows, setRows] = useState([]);
  const [anio, setAnio] = useState(null);
  const [extra, setExtra] = useState([]);
  const [abierto, setAbierto] = useState(null);
  const [form, setForm] = useState(null);
  const [dlg, setDlg] = useState(false);
  const [saving, setSaving] = useState(false);

  const cargar = useCallback(async () => {
    const { data } = await supabase.from("gordies").select("*").order("id");
    if (data) setRows(data);
  }, []);
  useLive(["gordies"], cargar);

  const anios = [...new Set([...rows.map((r) => r.anio), ...extra])].sort((a, b) => b - a);
  const a = anio ?? anios[0] ?? new Date().getFullYear();
  const cats = rows.filter((r) => r.anio === a);

  async function guardar(f) {
    setSaving(true);
    const q = form.ini ? supabase.from("gordies").update(f).eq("id", form.ini.id) : supabase.from("gordies").insert({ ...f, anio: a });
    const { error } = await q;
    setSaving(false);
    if (error) return Alert.alert("No se pudo guardar", error.message);
    setForm(null);
    cargar();
  }

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        <SeccionBanner source={require("../../assets/banners/gordies.jpeg")} />
        <Appear i={1}>
          <Titulo>LES GORDIES</Titulo>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 14 }}>
            {anios.map((y) => (
              <Chip key={y} t={String(y)} on={y === a} onPress={() => setAnio(y)} />
            ))}
            <Chip t="+ Año" onPress={() => setDlg(true)} />
          </View>
        </Appear>

        {cats.length === 0 && <Text style={{ color: C.mut, marginBottom: 12 }}>Todavía no hay categorías en {a}. Agregá la primera.</Text>}
        {cats.map((c, i) => {
          const open = abierto === c.id;
          return (
            <Appear key={c.id} i={i + 2}>
              <Card onPress={() => setAbierto(open ? null : c.id)}>
                <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 10 }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontWeight: "900", fontSize: 17, color: C.ink }}>{c.categoria}</Text>
                    {c.descripcion ? (
                      <Text numberOfLines={open ? undefined : 2} style={{ color: C.ink, marginTop: 2 }}>
                        {c.descripcion}
                      </Text>
                    ) : null}
                    <Text style={{ color: C.mut, fontSize: 12, marginTop: 2 }}>{open ? "ocultar ternados ▴" : "ver ternados ▾"}</Text>
                  </View>
                  {c.ganador ? (
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexShrink: 1 }}>
                      <Text style={{ fontSize: 20 }}>🏆</Text>
                      <Nom n={c.ganador} members={members} size={32} />
                    </View>
                  ) : (
                    <Text style={{ color: C.mut }}>Sin ganador</Text>
                  )}
                </View>
                {open && (
                  <View style={{ marginTop: 12, borderTopWidth: 1.5, borderStyle: "dashed", borderColor: C.ln, paddingTop: 10 }}>
                    <Text style={{ color: C.mut, marginBottom: 6 }}>Ternados</Text>
                    {(c.ternados || []).map((n) => (
                      <View
                        key={n}
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          marginBottom: 8,
                          backgroundColor: n === c.ganador ? C.yl : "transparent",
                          borderRadius: 10,
                          padding: n === c.ganador ? 6 : 0,
                        }}
                      >
                        <Nom n={n} members={members} size={32} style={{ flex: 1 }} />
                        {n === c.ganador && <Text style={{ fontWeight: "900", color: C.ink }}>🏆 Ganador</Text>}
                      </View>
                    ))}
                    {(c.ternados || []).length === 0 && <Text style={{ color: C.mut }}>Sin ternados cargados.</Text>}
                    <View style={{ flexDirection: "row", gap: 10, marginTop: 6 }}>
                      <View style={{ flex: 1 }}>
                        <Btn secondary title="Editar" onPress={() => setForm({ ini: c })} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Btn
                          secondary
                          danger
                          title="Borrar"
                          onPress={() =>
                            Alert.alert("¿Borrar categoría?", c.categoria, [
                              { text: "Cancelar" },
                              {
                                text: "Borrar",
                                style: "destructive",
                                onPress: async () => {
                                  await supabase.from("gordies").delete().eq("id", c.id);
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
        <Btn title="+ Nueva categoría" onPress={() => setForm({ ini: null })} />
      </ScrollView>

      {form && <Cat ini={form.ini} members={members} saving={saving} onClose={() => !saving && setForm(null)} onOk={guardar} />}
      {dlg && (
        <AnioDlg
          onClose={() => setDlg(false)}
          onOk={(y) => {
            setExtra([...extra, y]);
            setAnio(y);
            setDlg(false);
          }}
        />
      )}
    </View>
  );
}
