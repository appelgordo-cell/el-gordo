import React, { useEffect, useMemo, useRef, useState } from "react";
import { View, Text, TextInput, FlatList, Modal, ScrollView, Image, Alert, Pressable, KeyboardAvoidingView, Animated } from "react-native";
import * as ImagePicker from "expo-image-picker";
import * as Clipboard from "expo-clipboard";
import { supabase } from "../supabase";
import { useApp } from "../ctx";
import { useLive } from "../live";
import { C, F } from "../theme";
import { LinearGradient } from "expo-linear-gradient";
import { FechaCampo } from "../campos";
import { REDES, RedesIconos, tieneRedes } from "../redes";
import { hoy } from "../util";
import { sinInv } from "../nom";
import { InsigniasCard, contarInsignias, PISTA_TORO } from "../insignias";
import { Camiseta } from "../camisetas";
import { Card, Avatar, Btn, Appear, Titulo, daysTo } from "../ui";
import { tap, exito } from "../haptics";

const ESTADOS = ["Soltero", "De novio", "Casado", "Otro"];
const SECC = [["estudios", "🎓", "Estudios"], ["trabajo", "💼", "Trabajo"]];
const edadDe = (b) => {
  if (!b) return null;
  const [y, mo, d] = b.split("-").map(Number);
  if (!y) return null;
  const t = new Date();
  let a = t.getFullYear() - y;
  if (t.getMonth() + 1 < mo || (t.getMonth() + 1 === mo && t.getDate() < d)) a--;
  return a;
};

const b64buf = (s) => {
  const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  s = s.replace(/^data:[^,]*,/, "").replace(/[^A-Za-z0-9+/]/g, "");
  const out = new Uint8Array(Math.floor((s.length * 3) / 4));
  let o = 0;
  for (let i = 0; i < s.length; i += 4) {
    const a = A.indexOf(s[i]), b = A.indexOf(s[i + 1]), c = A.indexOf(s[i + 2]), d = A.indexOf(s[i + 3]);
    out[o++] = (a << 2) | (b >> 4);
    if (c >= 0) out[o++] = ((b & 15) << 4) | (c >> 2);
    if (d >= 0) out[o++] = ((c & 3) << 6) | d;
  }
  return out.buffer.slice(0, o);
};

export function Perfil({ m, onClose, onSaved, esMio, editarYa }) {
  const [edit, setEdit] = useState(!!editarYa);
  const [f, setF] = useState({ ...m, dorsal: m.dorsal != null ? String(m.dorsal) : "" });
  useEffect(() => setF({ ...m, dorsal: m.dorsal != null ? String(m.dorsal) : "" }), [m]);

  const inpS = {
    backgroundColor: C.soft,
    borderWidth: 1,
    borderColor: C.ln,
    borderRadius: 12,
    padding: 12,
    fontSize: 16,
    color: C.ink,
    marginTop: 4,
    marginBottom: 10,
    minHeight: 48,
  };

  async function guardar() {
    const { id, created_at, ...resto } = f;
    if (resto.estado_civil === "Soltero") resto.novia = "";
    resto.cumple = resto.cumple && String(resto.cumple).trim() ? String(resto.cumple).trim() : null;
    resto.alias = resto.alias ? String(resto.alias).trim() : "";
    const numDorsal = String(resto.dorsal || "").trim();
    resto.dorsal = numDorsal !== "" && !isNaN(Number(numDorsal)) ? Number(numDorsal) : null;

    const { data, error } = await supabase.from("members").update(resto).eq("id", m.id).select();
    if (error) return Alert.alert("No se pudo guardar", error.message);
    if (!data || !data.length) return Alert.alert("No se guardó", "Solo podés editar tu propio perfil. Si es el tuyo, cerrá sesión, volvé a entrar y probá de nuevo.");
    exito();
    onSaved(data[0]);
    setEdit(false);
  }

  async function foto() {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsEditing: true, aspect: [1, 1], quality: 0.5, base64: true });
    if (r.canceled) return;
    try {
      const a = r.assets[0];
      if (!a.base64) throw new Error("No se pudo leer la imagen");
      const up = await supabase.storage.from("fotos").upload(`miembros/${m.id}.jpg`, b64buf(a.base64), { contentType: a.mimeType || "image/jpeg", upsert: true });
      if (up.error) throw up.error;
      const url = supabase.storage.from("fotos").getPublicUrl(`miembros/${m.id}.jpg`).data.publicUrl + "?v=" + Date.now();
      const { data, error } = await supabase.from("members").update({ foto_url: url }).eq("id", m.id).select();
      if (error) throw error;
      if (!data || !data.length) throw new Error("Solo podés cambiar tu propia foto");
      exito();
      onSaved(data[0]);
    } catch (e) {
      Alert.alert("No se pudo subir la foto", String(e.message || e));
    }
  }

  const copiarAlias = async () => {
    if (!m.alias) return;
    await Clipboard.setStringAsync(m.alias);
    exito();
    Alert.alert("Alias copiado", `${m.alias} (${m.apodo})`);
  };

  const d = daysTo(m.cumple), ed = edadDe(m.cumple);
  const Chip = ({ t }) => (
    <View style={{ backgroundColor: "rgba(255,255,255,0.92)", borderRadius: 20, paddingHorizontal: 12, paddingVertical: 5 }}>
      <Text style={{ fontWeight: "800", color: "#0F172A", fontSize: 12.5 }}>{t}</Text>
    </View>
  );

  const llenos = SECC.filter(([k]) => m[k]);
  const set = (k) => (v) => setF({ ...f, [k]: v });

  const [premios, setPremios] = useState([]);
  const [insS, setInsS] = useState(null);
  const [futStats, setFutStats] = useState([]);
  const [fantasyWins, setFantasyWins] = useState(0);

  // Easter egg: 3 toques seguidos a la foto de BAUEBO hacen aparecer el huevo con la pista
  const [huevo, setHuevo] = useState(false);
  const toques = useRef([]);
  const pop = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (huevo) Animated.spring(pop, { toValue: 1, useNativeDriver: true, bounciness: 18 }).start();
  }, [huevo]);

  const tocarFoto = () => {
    if (String(m.apodo).trim().toUpperCase() === "BAUEBO") {
      const t = Date.now();
      toques.current = [...toques.current.filter((x) => t - x < 2000), t];
      if (toques.current.length >= 3) {
        toques.current = [];
        exito();
        setHuevo(true);
      }
      return;
    }
    if (esMio) foto();
  };

  useEffect(() => {
    supabase.from("insignias_stats").select("*").eq("member_id", m.id).maybeSingle().then(({ data }) => setInsS(data || null));
    supabase.from("futbol_stats").select("*").eq("member_id", m.id).then(({ data }) => setFutStats(data || []));
    supabase.from("fantasy_champions").select("campeon").then(({ data }) => {
      const target = sinInv(m.apodo || "").trim().toLowerCase();
      const count = (data || []).filter(
        (row) => sinInv(row.campeon || "").trim().toLowerCase() === target
      ).length;
      setFantasyWins(count);
    });
  }, [m.id, m.apodo]);

  useEffect(() => {
    supabase.from("gordies").select("anio,categoria,ganador").neq("ganador", "").then(({ data }) => {
      setPremios((data || []).filter((g) => sinInv(g.ganador).toLowerCase() === sinInv(m.apodo).toLowerCase()).sort((a, b) => b.anio - a.anio));
    });
  }, [m.apodo]);

  const statsConFantasy = useMemo(
    () => ({ ...(insS || {}), fantasy_campeon: fantasyWins }),
    [insS, fantasyWins]
  );
  const totalInsignias = contarInsignias(statsConFantasy);

  // Resumen deportivo para el Cromo
  const cromo = useMemo(() => {
    let pj = 0, pg = 0, goles = 0, asist = 0, eqTop = "Lechester", maxPj = -1;
    futStats.forEach((s) => {
      pj += s.pj || 0;
      pg += s.pg || 0;
      goles += s.goles || 0;
      asist += s.asistencias || 0;
      if ((s.pj || 0) > maxPj) {
        maxPj = s.pj || 0;
        eqTop = s.equipo || "Lechester";
      }
    });
    if (pj === 0 && m.dorsal == null) return null;
    const winRate = pj > 0 ? Math.round((pg / pj) * 100) : 0;
    return { pj, pg, goles, asist, eqTop, winRate };
  }, [futStats, m.dorsal]);

  const esLechester = cromo?.eqTop?.toLowerCase().includes("lechester");
  const eqColor = esLechester ? "#EA580C" : "#15803D";
  const eqBgSoft = C.dark ? C.soft : esLechester ? "#FFF7ED" : "#F0FDF4";

  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior="padding">
        <ScrollView contentContainerStyle={{ paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
          <LinearGradient colors={[C.yl, C.or]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ paddingTop: 64, paddingBottom: 24, alignItems: "center" }}>
            <Pressable
              onPress={() => {
                tap();
                onClose();
              }}
              hitSlop={14}
              style={{
                position: "absolute",
                top: 58,
                left: 16,
                width: 38,
                height: 38,
                borderRadius: 19,
                backgroundColor: "rgba(255,255,255,0.9)",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text style={{ fontSize: 18, fontWeight: "900", color: "#0F172A" }}>✕</Text>
            </Pressable>

            <Pressable onPress={tocarFoto}>
              <Avatar m={m} size={128} />
              {esMio && (
                <Pressable
                  onPress={foto}
                  hitSlop={8}
                  style={{
                    position: "absolute",
                    right: -2,
                    bottom: -2,
                    width: 38,
                    height: 38,
                    borderRadius: 19,
                    backgroundColor: "#FFFFFF",
                    borderWidth: 1.5,
                    borderColor: "#E2E8F0",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Text style={{ fontSize: 18 }}>📷</Text>
                </Pressable>
              )}
            </Pressable>

            <Text style={{ fontFamily: F.display, fontSize: 44, color: "#0F172A", marginTop: 8 }}>{m.apodo}</Text>
            {m.nombre ? <Text style={{ fontSize: 16, fontWeight: "700", color: "#0F172A" }}>{m.nombre}</Text> : null}

            {huevo && (
              <Animated.View style={{ marginTop: 10, opacity: pop, transform: [{ scale: pop }, { rotate: pop.interpolate({ inputRange: [0, 1], outputRange: ["-25deg", "0deg"] }) }] }}>
                <Text style={{ fontSize: 46 }}>🥚</Text>
              </Animated.View>
            )}

            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, justifyContent: "center", marginTop: 12, paddingHorizontal: 16 }}>
              {m.cumple ? <Chip t={`🎂 ${m.cumple.split("-").reverse().join("-")}${ed !== null ? ` · ${ed} años` : ""}`} /> : null}
              {d !== null ? <Chip t={d === 0 ? "🎉 ¡Cumple hoy!" : `⏳ Faltan ${d} días`} /> : null}
              <Chip
                t={
                  m.novia && m.estado_civil && m.estado_civil !== "Soltero"
                    ? `${m.estado_civil === "Casado" ? "💍" : m.estado_civil === "De novio" ? "💕" : "💞"} ${m.estado_civil} con ${m.novia}`
                    : `🔓 ${m.estado_civil || "Soltero"}`
                }
              />
              {premios.length > 0 ? <Chip t={`🏆 ${premios.length} ${premios.length === 1 ? "premio" : "premios"}`} /> : null}
              {totalInsignias > 0 ? <Chip t={`🏅 ${totalInsignias} ${totalInsignias === 1 ? "insignia" : "insignias"}`} /> : null}
            </View>
          </LinearGradient>

          <View style={{ padding: 16 }}>
            {edit ? (
              <>
                <Card>
                  <Text style={{ color: C.mut, fontWeight: "700" }}>Apodo</Text>
                  <TextInput value={f.apodo || ""} onChangeText={set("apodo")} style={inpS} />

                  <Text style={{ color: C.mut, fontWeight: "700" }}>Nombre</Text>
                  <TextInput value={f.nombre || ""} onChangeText={set("nombre")} style={inpS} />

                  <Text style={{ color: C.mut, fontWeight: "700" }}>Número de camiseta</Text>
                  <TextInput
                    value={f.dorsal || ""}
                    onChangeText={set("dorsal")}
                    placeholder="Ej: 10"
                    placeholderTextColor={C.mut}
                    keyboardType="number-pad"
                    maxLength={2}
                    style={inpS}
                  />

                  <Text style={{ color: C.mut, fontWeight: "700" }}>Alias / CBU</Text>
                  <TextInput
                    value={f.alias || ""}
                    onChangeText={set("alias")}
                    placeholder=""
                    placeholderTextColor={C.mut}
                    autoCapitalize="none"
                    autoCorrect={false}
                    style={inpS}
                  />

                  <Text style={{ color: C.mut, fontWeight: "700", marginBottom: 4 }}>Cumpleaños</Text>
                  <FechaCampo label="" value={f.cumple || ""} onChange={set("cumple")} opcional max={hoy()} ini="2000-01-01" />

                  <Text style={{ color: C.mut, fontWeight: "700", marginBottom: 6 }}>Estado civil</Text>
                  <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 10 }}>
                    {ESTADOS.map((e) => (
                      <Pressable
                        key={e}
                        onPress={() => {
                          tap();
                          set("estado_civil")(e);
                        }}
                        style={{
                          paddingHorizontal: 14,
                          paddingVertical: 7,
                          borderRadius: 20,
                          borderWidth: 1.5,
                          borderColor: f.estado_civil === e ? C.or : C.ln,
                          backgroundColor: f.estado_civil === e ? C.accentSoft : C.soft,
                        }}
                      >
                        <Text style={{ fontWeight: "800", color: f.estado_civil === e ? C.or : C.ink }}>{e}</Text>
                      </Pressable>
                    ))}
                  </View>
                  {f.estado_civil && f.estado_civil !== "Soltero" && (
                    <>
                      <Text style={{ color: C.mut, fontWeight: "700" }}>Nombre de la pareja</Text>
                      <TextInput value={f.novia || ""} onChangeText={set("novia")} placeholder="Nombre" placeholderTextColor={C.mut} style={inpS} />
                    </>
                  )}
                </Card>

                {SECC.map(([k, ic, l]) => (
                  <Card key={k}>
                    <Text style={{ fontWeight: "900", color: C.ink }}>
                      {ic} {l}
                    </Text>
                    <TextInput value={f[k] || ""} onChangeText={set(k)} multiline style={inpS} />
                  </Card>
                ))}

                <Card>
                  <Text style={{ fontWeight: "900", color: C.ink }}>🌐 Redes sociales</Text>
                  <Text style={{ color: C.mut, marginBottom: 8 }}>Usuario o link. Las que dejes vacías no aparecen en el perfil.</Text>
                  {REDES.map((r) => (
                    <View key={r.k}>
                      <Text style={{ color: C.mut, fontWeight: "700" }}>{r.n}</Text>
                      <TextInput
                        value={f[r.k] || ""}
                        onChangeText={set(r.k)}
                        autoCapitalize="none"
                        autoCorrect={false}
                        placeholder={r.k === "linkedin" ? "usuario o link" : "@usuario"}
                        placeholderTextColor={C.mut}
                        style={inpS}
                      />
                    </View>
                  ))}
                </Card>
              </>
            ) : (
              <>
                {/* Alias / CBU copiable */}
                {m.alias ? (
                  <Card onPress={copiarAlias} style={{ borderColor: C.or, backgroundColor: C.accentSoft }}>
                    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 11, fontWeight: "900", color: C.or, letterSpacing: 0.8 }}>ALIAS</Text>
                        <Text style={{ fontSize: 16, fontWeight: "800", color: C.ink, marginTop: 2 }}>{m.alias}</Text>
                      </View>
                      <View style={{ backgroundColor: C.card, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10, borderWidth: 1, borderColor: C.ln }}>
                        <Text style={{ fontSize: 12, fontWeight: "800", color: C.ink }}>📋 Copiar</Text>
                      </View>
                    </View>
                  </Card>
                ) : null}

                {/* Cromo Deportivo sin borde rectangular exterior */}
                {cromo && (
                  <Card style={{ padding: 0, overflow: "hidden", borderWidth: 0 }}>
                    <View
                      style={{
                        backgroundColor: eqBgSoft,
                        paddingHorizontal: 16,
                        paddingVertical: 14,
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 12,
                        borderBottomWidth: 1,
                        borderBottomColor: C.ln,
                      }}
                    >
                      <Camiseta equipo={cromo.eqTop} size={50} />
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 10.5, fontWeight: "900", color: eqColor, letterSpacing: 1 }}>
                          {cromo.eqTop.toUpperCase()} · {cromo.winRate}% VICTORIAS
                        </Text>
                        <Text style={{ fontFamily: F.display, fontSize: 26, color: C.ink, marginTop: 1 }}>
                          {m.apodo.toUpperCase()}
                        </Text>
                      </View>
                      {m.dorsal != null && (
                        <View
                          style={{
                            minWidth: 50,
                            height: 50,
                            borderRadius: 14,
                            backgroundColor: C.card,
                            borderWidth: 1.5,
                            borderColor: eqColor,
                            alignItems: "center",
                            justifyContent: "center",
                            paddingHorizontal: 8,
                          }}
                        >
                          <Text style={{ fontFamily: F.display, fontSize: 26, color: eqColor }}>#{m.dorsal}</Text>
                        </View>
                      )}
                    </View>

                    <View style={{ flexDirection: "row", paddingVertical: 12, backgroundColor: C.card }}>
                      {[
                        ["PJ", cromo.pj],
                        ["PG", cromo.pg],
                        ["GOLES", cromo.goles],
                        ["ASIST.", cromo.asist],
                      ].map(([lbl, val], idx) => (
                        <View
                          key={lbl}
                          style={{
                            flex: 1,
                            alignItems: "center",
                            borderLeftWidth: idx > 0 ? 1 : 0,
                            borderLeftColor: C.ln,
                          }}
                        >
                          <Text style={{ fontFamily: F.display, fontSize: 22, color: C.ink }}>{val}</Text>
                          <Text style={{ fontSize: 10, fontWeight: "800", color: C.mut }}>{lbl}</Text>
                        </View>
                      ))}
                    </View>
                  </Card>
                )}

                {llenos.length > 0 &&
                  llenos.map(([k, ic, l]) => (
                    <Card key={k}>
                      <Text style={{ fontWeight: "900", color: C.or, marginBottom: 4, fontSize: 12 }}>
                        {ic} {l.toUpperCase()}
                      </Text>
                      <Text style={{ fontSize: 15.5, color: C.ink }}>{m[k]}</Text>
                    </Card>
                  ))}

                {!llenos.length && !cromo && !m.alias && (
                  <Card>
                    <Text style={{ color: C.mut, textAlign: "center" }}>Todavía no completó su perfil.</Text>
                  </Card>
                )}
              </>
            )}

            {!edit && huevo && (
              <Card>
                <Text style={{ fontWeight: "900", color: C.or, marginBottom: 6 }}>🥚 ALGO SE ESCONDE ACÁ</Text>
                <Text style={{ color: C.ink }}>{PISTA_TORO}</Text>
              </Card>
            )}

            {!edit && totalInsignias > 0 && <InsigniasCard stats={statsConFantasy} />}

            {!edit && premios.length > 0 && (
              <Card>
                <Text style={{ fontWeight: "900", color: C.or, marginBottom: 8 }}>🏆 PALMARÉS · LES GORDIES ({premios.length})</Text>
                {premios.map((g, i) => (
                  <View
                    key={i}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 10,
                      paddingVertical: 6,
                      borderTopWidth: i ? 1 : 0,
                      borderColor: C.ln,
                    }}
                  >
                    <Text style={{ width: 48, fontFamily: F.display, fontSize: 19, color: C.or }}>{g.anio}</Text>
                    <Text style={{ flex: 1, fontWeight: "800", color: C.ink }}>{g.categoria}</Text>
                    <Text style={{ fontSize: 18 }}>🥇</Text>
                  </View>
                ))}
              </Card>
            )}

            {!edit && tieneRedes(m) && (
              <Card>
                <Text style={{ fontWeight: "900", color: C.or, marginBottom: 10 }}>🌐 REDES</Text>
                <RedesIconos m={m} />
              </Card>
            )}

            <View style={{ flexDirection: "row", gap: 10, marginTop: 8 }}>
              <View style={{ flex: 1 }}>
                <Btn
                  secondary
                  title={edit ? "Cancelar" : "Cerrar"}
                  onPress={
                    edit
                      ? () => {
                          setF({ ...m, dorsal: m.dorsal != null ? String(m.dorsal) : "" });
                          setEdit(false);
                        }
                      : onClose
                  }
                />
              </View>
              <View style={{ flex: 1, justifyContent: "center" }}>
                {!esMio ? (
                  <Text style={{ color: C.mut, fontSize: 12, textAlign: "center" }}></Text>
                ) : edit ? (
                  <Btn title="Guardar" onPress={guardar} />
                ) : (
                  <Btn title="Editar perfil" onPress={() => setEdit(true)} />
                )}
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function Hero({ rows }) {
  const prox = rows.map((m) => ({ m, d: daysTo(m.cumple) })).filter((x) => x.d !== null).sort((a, b) => a.d - b.d)[0];
  return (
    <LinearGradient
      colors={[C.yl, C.or]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{ borderRadius: 18, padding: 16, flexDirection: "row", alignItems: "center", gap: 14, marginBottom: 18 }}
    >
      <Image source={require("../../assets/logo.png")} style={{ width: 84, height: 84, borderRadius: 16 }} />
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: F.display, fontSize: 28, color: "#0F172A" }}>EL GORDO</Text>
        <Text style={{ fontWeight: "800", color: "#0F172A" }}>{rows.length} integrantes</Text>
        {prox && (
          <Text style={{ color: "#0F172A", fontWeight: "600", marginTop: 2 }}>
            🎂 {prox.m.apodo} {prox.d === 0 ? "¡hoy!" : prox.d === 1 ? "mañana" : `en ${prox.d} días`}
          </Text>
        )}
      </View>
    </LinearGradient>
  );
}

export default function Grupo() {
  const { recargar, yo } = useApp();
  const [rows, setRows] = useState([]);
  const [q, setQ] = useState("");
  const [selId, setSelId] = useState(null);
  const [err, setErr] = useState("");

  const cargar = async () => {
    const { data, error } = await supabase.from("members").select("*").order("apodo");
    if (error) setErr(error.message);
    else {
      setErr("");
      setRows(data);
    }
  };
  useLive(["members", "fantasy_champions"], cargar);

  const lista = useMemo(() => rows.filter((m) => (m.apodo + " " + m.nombre).toLowerCase().includes(q.toLowerCase())), [rows, q]);
  const sel = rows.find((m) => m.id === selId);

  return (
    <View style={{ flex: 1 }}>
      <FlatList
        data={lista}
        keyExtractor={(m) => String(m.id)}
        initialNumToRender={50}
        maxToRenderPerBatch={50}
        windowSize={21}
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        ListHeaderComponent={

          <View>
            <Hero rows={rows} />
            <Titulo>EL GRUPO</Titulo>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                backgroundColor: C.card,
                borderWidth: 1,
                borderColor: C.ln,
                borderRadius: 12,
                paddingHorizontal: 12,
                marginBottom: 14,
                minHeight: 48,
              }}
            >
              <Text style={{ fontSize: 18, marginRight: 8 }}>🔍</Text>
              <TextInput
                placeholder="Buscar integrante…"
                placeholderTextColor={C.mut}
                value={q}
                onChangeText={setQ}
                autoCorrect={false}
                style={{ flex: 1, fontSize: 16, paddingVertical: 10, color: C.ink }}
              />
            </View>
            {err ? <Text style={{ color: C.err, marginBottom: 10 }}>No se pudo conectar: {err}</Text> : null}
          </View>
        }
        renderItem={({ item, index }) => {
          const d = daysTo(item.cumple);
          return (
            <Appear i={index}>
              <Card
                onPress={() => {
                  tap();
                  setSelId(item.id);
                }}
              >
                <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                  <Avatar m={item} size={52} />
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                      <Text style={{ fontWeight: "800", fontSize: 17, color: C.ink }}>{item.apodo}</Text>
                      {item.dorsal != null && (
                        <View style={{ backgroundColor: C.soft, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 1 }}>
                          <Text style={{ fontSize: 11, fontWeight: "900", color: C.or }}>#{item.dorsal}</Text>
                        </View>
                      )}
                    </View>
                    <Text style={{ color: C.mut, fontSize: 13 }}>{item.nombre || "Sin nombre cargado"}</Text>
                  </View>
                  {d !== null && (
                    <View style={{ backgroundColor: C.accentSoft, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4 }}>
                      <Text style={{ fontSize: 12, fontWeight: "800", color: C.or }}>
                        {d === 0 ? "¡Hoy! 🎂" : `🎂 ${d} ${d === 1 ? "día" : "días"}`}
                      </Text>
                    </View>
                  )}
                </View>
              </Card>
            </Appear>
          );
        }}
      />
      {sel && (
        <Perfil
          m={sel}
          esMio={!!yo && yo.id === sel.id}
          onClose={() => setSelId(null)}
          onSaved={(x) => {
            setRows((rs) => rs.map((r) => (r.id === x.id ? x : r)));
            recargar();
          }}
        />
      )}
    </View>
  );
}
