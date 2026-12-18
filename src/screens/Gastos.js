import React, { useCallback, useMemo, useState } from "react";
import { View, Text, ScrollView, Pressable, Alert } from "react-native";
import * as Clipboard from "expo-clipboard";
import { supabase } from "../supabase";
import { useLive } from "../live";
import { useApp } from "../ctx";
import { C, F } from "../theme";
import { Card, Btn, Appear, Titulo, Pantalla, Avatar, SeccionBanner } from "../ui";
import { Campo, FechaCampo, verFecha } from "../campos";
import { MemChip, Nom } from "../nom";
import { hoy } from "../util";
import { tap, exito } from "../haptics";

const inp = { backgroundColor: C.card, borderWidth: 1.5, borderColor: C.ln, borderRadius: 12, padding: 12, fontSize: 16, color: C.ink, marginBottom: 10 };
const fmt = (n) => "$" + Math.round(Number(n || 0)).toLocaleString("es-AR");

// Algoritmo greedy: minimiza cantidad de transferencias entre los participantes de ESA juntada
function calcularTransferencias(items, members) {
  const bal = {};
  items.forEach((it) => {
    const monto = Number(it.monto || 0);
    const parts = (it.participantes || []).length ? it.participantes : members.map((m) => m.id);
    if (!parts.length || monto <= 0) return;

    bal[it.pagador_id] = (bal[it.pagador_id] || 0) + monto;
    const cuota = monto / parts.length;
    parts.forEach((pid) => {
      bal[pid] = (bal[pid] || 0) - cuota;
    });
  });

  const deudores = [];
  const acreedores = [];
  Object.entries(bal).forEach(([id, v]) => {
    if (v < -1) deudores.push({ id: Number(id), monto: -v });
    else if (v > 1) acreedores.push({ id: Number(id), monto: v });
  });

  deudores.sort((a, b) => b.monto - a.monto);
  acreedores.sort((a, b) => b.monto - a.monto);

  const tx = [];
  let i = 0;
  let j = 0;
  while (i < deudores.length && j < acreedores.length) {
    const d = deudores[i];
    const a = acreedores[j];
    const pago = Math.min(d.monto, a.monto);
    if (pago >= 1) {
      tx.push({ de: d.id, para: a.id, monto: Math.round(pago) });
    }
    d.monto -= pago;
    a.monto -= pago;
    if (d.monto < 1) i++;
    if (a.monto < 1) j++;
  }
  return tx;
}

export default function Gastos() {
  const { yo, members } = useApp();
  const [eventos, setEventos] = useState([]);
  const [items, setItems] = useState([]);
  const [pagos, setPagos] = useState([]);
  const [selId, setSelId] = useState(null);

  // Modales
  const [nuevoEv, setNuevoEv] = useState(false);
  const [tituloEv, setTituloEv] = useState("");
  const [fechaEv, setFechaEv] = useState(hoy());

  const [nuevoItem, setNuevoItem] = useState(false);
  const [desc, setDesc] = useState("");
  const [monto, setMonto] = useState("");
  const [pagador, setPagador] = useState(yo?.id || null);
  const [parts, setParts] = useState([]);
  const [saving, setSaving] = useState(false);

  const cargar = useCallback(async () => {
    const [eR, iR, pR] = await Promise.all([
      supabase.from("gastos_eventos").select("*").order("fecha", { ascending: false }).order("id", { ascending: false }).limit(40),
      supabase.from("gastos_items").select("*").order("id"),
      supabase.from("gastos_pagos").select("*"),
    ]);
    if (!eR.error) setEventos(eR.data || []);
    if (!iR.error) setItems(iR.data || []);
    if (!pR.error) setPagos(pR.data || []);
  }, []);

  useLive(["gastos_eventos", "gastos_items", "gastos_pagos"], cargar);

  const mp = (id) => members.find((m) => m.id === id);

  const crearEvento = async () => {
    if (!tituloEv.trim()) return Alert.alert("Falta el nombre");
    setSaving(true);
    try {
      const { data, error } = await supabase
        .from("gastos_eventos")
        .insert({ titulo: tituloEv.trim(), fecha: fechaEv || hoy(), creado_por: yo?.id })
        .select()
        .single();
      if (error) return Alert.alert("Error", error.message);
      exito();
      setTituloEv("");
      setNuevoEv(false);
      setSelId(data.id);
      cargar();
    } finally {
      setSaving(false);
    }
  };

  const abrirNuevoGasto = () => {
    setDesc("");
    setMonto("");
    setPagador(yo?.id || members[0]?.id || null);
    setParts(members.map((m) => m.id));
    setNuevoItem(true);
  };

  const guardarGasto = async () => {
    const val = Number(String(monto).replace(",", "."));
    if (!val || val <= 0) return Alert.alert("Monto inválido");
    if (!pagador) return Alert.alert("Elegí quién pagó");
    if (!parts.length) return Alert.alert("Elegí al menos 1 participante");
    setSaving(true);
    try {
      const { error } = await supabase.from("gastos_items").insert({
        evento_id: selId,
        pagador_id: pagador,
        descripcion: desc.trim() || "Gasto general",
        monto: val,
        participantes: parts,
      });
      if (error) return Alert.alert("Error", error.message);
      exito();
      setNuevoItem(false);
      cargar();
    } finally {
      setSaving(false);
    }
  };

  const togglePago = async (evId, deId, paraId, yaPagado) => {
    tap();
    if (yaPagado) {
      await supabase.from("gastos_pagos").delete().match({ evento_id: evId, de_id: deId, para_id: paraId });
    } else {
      await supabase.from("gastos_pagos").upsert({ evento_id: evId, de_id: deId, para_id: paraId, pagado: true });
      exito();
    }
    cargar();
  };

  const copiarAlias = async (m) => {
    if (!m?.alias) return Alert.alert("Sin alias", `${m.apodo} todavía no cargó su alias en su perfil.`);
    await Clipboard.setStringAsync(m.alias);
    exito();
    Alert.alert("Alias copiado", `${m.alias} (${m.apodo})`);
  };

  const sel = eventos.find((e) => e.id === selId);
  const itemsSel = useMemo(() => items.filter((i) => i.evento_id === selId), [items, selId]);
  const transferencias = useMemo(() => calcularTransferencias(itemsSel, members), [itemsSel, members]);
  const totalSel = itemsSel.reduce((s, i) => s + Number(i.monto || 0), 0);

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 44 }}>
        <SeccionBanner source={require("../../assets/banners/gastos.jpeg")} />
        <Titulo>GASTOS 💸</Titulo>

        <View style={{ marginBottom: 14 }}>
          <Btn
            title="+ Nueva juntada"
            onPress={() => {
              tap();
              setFechaEv(hoy());
              setNuevoEv(true);
            }}
          />
        </View>

        {eventos.length === 0 && (
          <Card>
            <Text style={{ color: C.mut, textAlign: "center" }}>
              Todavía no cargaron gastos
            </Text>
          </Card>
        )}

        {eventos.map((ev, i) => {
          const its = items.filter((x) => x.evento_id === ev.id);
          const tot = its.reduce((s, x) => s + Number(x.monto || 0), 0);
          const txs = calcularTransferencias(its, members);
          const pagados = txs.filter((t) => pagos.some((p) => p.evento_id === ev.id && p.de_id === t.de && p.para_id === t.para && p.pagado)).length;
          const todoSaldado = txs.length > 0 && pagados === txs.length;

          return (
            <Appear key={ev.id} i={i}>
              <Card
                onPress={() => {
                  tap();
                  setSelId(ev.id);
                }}
              >
                <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 4 }}>
                  <Text style={{ fontSize: 12, color: C.mut }}>📅 {verFecha(ev.fecha)}</Text>
                  <View
                    style={{
                      backgroundColor: todoSaldado ? "#DCFCE7" : C.accentSoft,
                      paddingHorizontal: 8,
                      paddingVertical: 2,
                      borderRadius: 8,
                    }}
                  >
                    <Text style={{ fontSize: 11, fontWeight: "800", color: todoSaldado ? C.ok : C.or }}>
                      {txs.length === 0 ? "SIN DIVISIONES" : todoSaldado ? "SALDADO ✅" : `${pagados}/${txs.length} PAGOS`}
                    </Text>
                  </View>
                </View>

                <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                  <Text style={{ fontSize: 17, fontWeight: "900", color: C.ink, flex: 1 }}>{ev.titulo}</Text>
                  <Text style={{ fontFamily: F.display, fontSize: 22, color: C.or }}>{fmt(tot)}</Text>
                </View>
                <Text style={{ fontSize: 12, color: C.mut, marginTop: 4 }}>
                  {its.length} {its.length === 1 ? "ticket cargado" : "tickets cargados"}
                </Text>
              </Card>
            </Appear>
          );
        })}
      </ScrollView>

      {/* Modal crear juntada */}
      {nuevoEv && (
        <Pantalla titulo="NUEVA JUNTADA" onClose={() => setNuevoEv(false)}>
          <ScrollView contentContainerStyle={{ padding: 16 }}>
            <Campo label="¿Qué salida es?" placeholder="" value={tituloEv} onChangeText={setTituloEv} style={inp} />
            <FechaCampo label="Fecha" value={fechaEv} onChange={setFechaEv} />
            <Btn title="Crear y cargar tickets" loading={saving} onPress={crearEvento} />
          </ScrollView>
        </Pantalla>
      )}

      {/* Detalle de la comida / división */}
      {sel && (
        <Pantalla titulo={sel.titulo.toUpperCase()} onClose={() => setSelId(null)}>
          <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 60 }}>
            <Card bg={C.soft}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                <View>
                  <Text style={{ fontSize: 12, fontWeight: "800", color: C.mut }}>TOTAL DE LA COMIDA</Text>
                  <Text style={{ fontFamily: F.display, fontSize: 32, color: C.ink }}>{fmt(totalSel)}</Text>
                </View>
                <Btn title="+ Agregar ticket" onPress={abrirNuevoGasto} />
              </View>
            </Card>

            {/* Quién le transfiere a quién */}
            <Text style={{ fontWeight: "900", color: C.or, fontSize: 13, marginTop: 10, marginBottom: 8 }}>
              CÓMO SE DIVIDE ({transferencias.length})
            </Text>

            {transferencias.length === 0 ? (
              <Card>
                <Text style={{ color: C.mut, fontSize: 13 }}>Cargá al menos un ticket para calcular las transferencias.</Text>
              </Card>
            ) : (
              transferencias.map((t, idx) => {
                const de = mp(t.de);
                const para = mp(t.para);
                const yaPago = pagos.some((p) => p.evento_id === sel.id && p.de_id === t.de && p.para_id === t.para && p.pagado);
                return (
                  <Card key={idx} style={{ opacity: yaPago ? 0.65 : 1, borderColor: yaPago ? C.ok : C.ln }}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                      <Avatar m={de} size={32} />
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 14, fontWeight: "800", color: C.ink }}>
                          {de?.apodo} → {para?.apodo}
                        </Text>
                        <Text style={{ fontSize: 12, color: C.mut }}>
                          {para?.alias ? `Alias: ${para.alias}` : "Sin alias cargado"}
                        </Text>
                      </View>
                      <Text style={{ fontFamily: F.display, fontSize: 20, color: yaPago ? C.ok : C.ink }}>{fmt(t.monto)}</Text>
                    </View>

                    <View style={{ flexDirection: "row", gap: 8, marginTop: 10 }}>
                      {para?.alias ? (
                        <Pressable
                          onPress={() => copiarAlias(para)}
                          style={{
                            flex: 1,
                            paddingVertical: 8,
                            borderRadius: 10,
                            backgroundColor: C.soft,
                            borderWidth: 1,
                            borderColor: C.ln,
                            alignItems: "center",
                          }}
                        >
                          <Text style={{ fontSize: 12, fontWeight: "800", color: C.ink }}>📋 Copiar alias</Text>
                        </Pressable>
                      ) : null}

                      <Pressable
                        onPress={() => togglePago(sel.id, t.de, t.para, yaPago)}
                        style={{
                          flex: 1,
                          paddingVertical: 8,
                          borderRadius: 10,
                          backgroundColor: yaPago ? "#DCFCE7" : C.accentSoft,
                          borderWidth: 1,
                          borderColor: yaPago ? C.ok : C.or,
                          alignItems: "center",
                        }}
                      >
                        <Text style={{ fontSize: 12, fontWeight: "800", color: yaPago ? C.ok : C.or }}>
                          {yaPago ? "✅ Pagado" : "Marcar pagado"}
                        </Text>
                      </Pressable>
                    </View>
                  </Card>
                );
              })
            )}

            {/* Lista de tickets cargados */}
            <Text style={{ fontWeight: "900", color: C.ink, fontSize: 13, marginTop: 14, marginBottom: 8 }}>
              TICKETS CARGADOS ({itemsSel.length})
            </Text>
            {itemsSel.map((it) => {
              const pag = mp(it.pagador_id);
              return (
                <Card key={it.id}>
                  <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontWeight: "800", fontSize: 15, color: C.ink }}>{it.descripcion}</Text>
                      <Text style={{ fontSize: 12, color: C.mut, marginTop: 2 }}>
                        Pagó {pag?.apodo || "?"} · Entre {(it.participantes || []).length} personas
                      </Text>
                    </View>
                    <Text style={{ fontWeight: "900", fontSize: 16, color: C.ink, marginRight: 10 }}>{fmt(it.monto)}</Text>
                    <Pressable
                      onPress={() =>
                        Alert.alert("¿Borrar ticket?", it.descripcion, [
                          { text: "Cancelar" },
                          {
                            text: "Borrar",
                            style: "destructive",
                            onPress: async () => {
                              await supabase.from("gastos_items").delete().eq("id", it.id);
                              cargar();
                            },
                          },
                        ])
                      }
                      hitSlop={8}
                    >
                      <Text style={{ color: C.err, fontWeight: "900", fontSize: 16 }}>✕</Text>
                    </Pressable>
                  </View>
                </Card>
              );
            })}

            <View style={{ marginTop: 16 }}>
              <Btn
                secondary
                danger
                title="Borrar toda esta comida"
                onPress={() =>
                  Alert.alert("¿Borrar comida?", `Se eliminará "${sel.titulo}" y todos sus tickets.`, [
                    { text: "Cancelar" },
                    {
                      text: "Borrar",
                      style: "destructive",
                      onPress: async () => {
                        await supabase.from("gastos_eventos").delete().eq("id", sel.id);
                        setSelId(null);
                        cargar();
                      },
                    },
                  ])
                }
              />
            </View>
          </ScrollView>
        </Pantalla>
      )}

      {/* Modal agregar ticket */}
      {nuevoItem && (
        <Pantalla titulo="CARGAR TICKET" onClose={() => setNuevoItem(false)}>
          <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
            <Campo label="¿Qué compró?" placeholder="Ej: Carne, bebidas, carbón, hielo..." value={desc} onChangeText={setDesc} style={inp} />
            <Campo label="Monto ($)" placeholder="0" value={monto} onChangeText={setMonto} keyboardType="numeric" style={inp} />

            <Text style={{ fontWeight: "800", color: C.ink, marginBottom: 6 }}>¿Quién puso la plata?</Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 14 }}>
              {members.map((m) => (
                <MemChip key={m.id} m={m} on={pagador === m.id} onPress={() => setPagador(m.id)} />
              ))}
            </View>

            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
              <Text style={{ fontWeight: "800", color: C.ink }}>¿Entre quiénes se divide? ({parts.length})</Text>
              <Pressable
                onPress={() => setParts(parts.length === members.length ? [] : members.map((m) => m.id))}
                hitSlop={8}
              >
                <Text style={{ color: C.or, fontWeight: "800", fontSize: 12 }}>
                  {parts.length === members.length ? "Ninguno" : "Todos"}
                </Text>
              </Pressable>
            </View>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 18 }}>
              {members.map((m) => {
                const on = parts.includes(m.id);
                return (
                  <MemChip
                    key={m.id}
                    m={m}
                    on={on}
                    onPress={() => setParts(on ? parts.filter((id) => id !== m.id) : [...parts, m.id])}
                  />
                );
              })}
            </View>

            <Btn title="Guardar ticket" loading={saving} onPress={guardarGasto} />
          </ScrollView>
        </Pantalla>
      )}
    </View>
  );
}