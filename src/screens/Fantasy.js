import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Image,
  Modal,
  TextInput,
  Alert,
} from "react-native";
import { supabase } from "../supabase";
import { useLive } from "../live";
import { C, F } from "../theme";
import { Card, Btn, Titulo, SeccionBanner } from "../ui";
import { Chip } from "../nom";
import { tap, exito } from "../haptics";

const FPL_LEAGUE_ID = 122671;

const CHIP_LABEL = {
  wildcard: "WC",
  freehit: "FH",
  bboost: "BB",
  "3xc": "TC",
};

const ALL_CHIPS = ["wildcard", "bboost", "freehit", "3xc"];

// Opcional: completá/ajustá con los apodos reales de tu grupo si algún fila de `members` viene vacía
const APODOS_POR_NOMBRE = {
  "manuel lo coco": "manu",
  "thiago tedesco": "titi",
  "facundo medina": "fas",
};

function resolverApodo(u) {
  const directo = (u?.apodo || u?.nickname || u?.alias || "").trim();
  if (directo) return directo;

  const base = (u?.nombre || u?.name || u?.manager || "").trim();
  const key = base.toLowerCase();
  if (APODOS_POR_NOMBRE[key]) return APODOS_POR_NOMBRE[key];

  return base ? base.split(/\s+/)[0].toLowerCase() : "";
}

// Opcional: conectá PNGs locales en assets/kits/<team_code>.png si los agregás.
const KIT_IMAGES = {};

function KitMini({ teamCode, isCaptain, isBench }) {
  const localKit = KIT_IMAGES[teamCode];
  return (
    <View style={{ width: 42, height: 42, alignItems: "center", justifyContent: "center", position: "relative" }}>
      {localKit ? (
        <Image
          source={localKit}
          style={{ width: 38, height: 38, resizeMode: "contain", opacity: isBench ? 0.65 : 1 }}
        />
      ) : (
        <View
          style={{
            width: 34,
            height: 30,
            borderRadius: 7,
            backgroundColor: isBench ? "#cbd5e1" : "#1e293b",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text style={{ color: "#fff", fontSize: 10, fontWeight: "900" }}>{teamCode || "PL"}</Text>
        </View>
      )}
      {isCaptain ? (
        <View
          style={{
            position: "absolute",
            bottom: 0,
            left: 2,
            width: 16,
            height: 16,
            borderRadius: 8,
            backgroundColor: "#0f172a",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text style={{ color: "#fff", fontSize: 9, fontWeight: "900" }}>C</Text>
        </View>
      ) : null}
    </View>
  );
}

const inpStyle = {
  backgroundColor: "#f1f5f9",
  borderWidth: 1,
  borderColor: "#cbd5e1",
  borderRadius: 12,
  paddingHorizontal: 12,
  paddingVertical: 10,
  color: "#0f172a",
  fontWeight: "700",
  marginBottom: 12,
};

export default function Fantasy() {
  const [tab, setTab] = useState("tabla");
  const [standings, setStandings] = useState([]);
  const [champions, setChampions] = useState([]);
  const [participantes, setParticipantes] = useState([]);
  const [expandedId, setExpandedId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Modal campeón (solo temporada + apodo del campeón)
  const [modalCampeon, setModalCampeon] = useState(false);
  const [temporada, setTemporada] = useState("25/26");
  const [campeonSel, setCampeonSel] = useState("");
  const [guardandoCampeon, setGuardandoCampeon] = useState(false);

  const cargar = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const [a, b, m] = await Promise.all([
        supabase.from("fantasy_standings").select("*").eq("league_id", FPL_LEAGUE_ID),
        supabase.from("fantasy_champions").select("*").order("temporada", { ascending: false }),
        supabase.from("members").select("*"),
      ]);

      if (a.error) {
        setErrorMsg(a.error.message || "Error leyendo fantasy_standings");
      } else {
        const rows = (a.data || []).slice().sort((x, y) => {
          const px = Number(x.puntos_live ?? x.puntos_totales) || 0;
          const py = Number(y.puntos_live ?? y.puntos_totales) || 0;
          return py - px;
        });
        setStandings(rows);
      }

      if (!b.error) setChampions(b.data || []);

      const fuente =
        !m.error && Array.isArray(m.data) && m.data.length
          ? m.data.map((u) => resolverApodo(u))
          : (a.data || []).map((r) => resolverApodo({ manager: r.manager }));

      const limpios = Array.from(new Set(fuente.map((x) => String(x || "").trim()).filter(Boolean)));
      setParticipantes(limpios);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  useLive(["fantasy_standings", "fantasy_champions", "members"], cargar);

  const gwActivo = useMemo(() => standings.find((r) => r.gameweek)?.gameweek || null, [standings]);

  function abrirModalCampeon() {
    tap();
    setTemporada("25/26");
    setCampeonSel((prev) => prev || participantes[0] || "");
    setModalCampeon(true);
  }

  async function guardarCampeon() {
    const tempTrim = temporada.trim();
    const campTrim = campeonSel.trim();
    if (!tempTrim || !campTrim) {
      Alert.alert("Faltan datos", "Completá la temporada (ej. 25/26) y elegí un campeón.");
      return;
    }

    setGuardandoCampeon(true);
    try {
      const { error } = await supabase
        .from("fantasy_champions")
        .insert({ temporada: tempTrim, campeon: campTrim });
      if (error) {
        Alert.alert("Error al guardar", error.message);
        return;
      }
      exito();
      setModalCampeon(false);
      await cargar();
    } finally {
      setGuardandoCampeon(false);
    }
  }

  return (
    <ScrollView
      contentContainerStyle={{ padding: 12, paddingBottom: 48, backgroundColor: "#0b1220" }}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={cargar} />}
    >
      <View style={{ maxHeight: 150, overflow: "hidden", borderRadius: 16, marginBottom: 12 }}>
        <SeccionBanner source={require("../../assets/banners/fantasy.jpeg")} />
      </View>

      <Titulo style={{ color: "#fff" }}>LIVE FPL · EL GORDO</Titulo>
      <Text style={{ color: "#94a3b8", marginBottom: 12, fontSize: 12 }}>
        Liga #{FPL_LEAGUE_ID}
        {gwActivo ? ` · GW ${gwActivo}` : ""} · Actualización automática diaria
      </Text>

      <View style={{ flexDirection: "row", gap: 8, marginBottom: 12 }}>
        <Chip t="En vivo" on={tab === "tabla"} onPress={() => { tap(); setTab("tabla"); }} />
        <Chip t="Campeones" on={tab === "campeones"} onPress={() => { tap(); setTab("campeones"); }} />
      </View>

      {errorMsg ? (
        <Card>
          <Text style={{ color: C.or, fontWeight: "800" }}>Error: {errorMsg}</Text>
        </Card>
      ) : null}

      {tab === "tabla" ? (
        <View
          style={{
            backgroundColor: "#0f172a",
            borderRadius: 14,
            overflow: "hidden",
            borderWidth: 1,
            borderColor: "#1e293b",
          }}
        >
          {/* Header fijo estilo LiveFPL */}
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              paddingHorizontal: 12,
              paddingVertical: 10,
              backgroundColor: "#111827",
              borderBottomWidth: 1,
              borderBottomColor: "#1e293b",
            }}
          >
            <Text style={{ color: "#94a3b8", fontWeight: "800", fontSize: 12, width: 54 }}>Pos</Text>
            <Text style={{ color: "#94a3b8", fontWeight: "800", fontSize: 12, flex: 1 }}>Manager</Text>
            <Text style={{ color: "#94a3b8", fontWeight: "800", fontSize: 12, width: 34, textAlign: "center" }}>Yet</Text>
            <Text style={{ color: "#94a3b8", fontWeight: "800", fontSize: 12, width: 76, textAlign: "center" }}>(C)</Text>
            <Text style={{ color: "#94a3b8", fontWeight: "800", fontSize: 12, width: 38, textAlign: "right" }}>GW</Text>
            <Text style={{ color: "#e2e8f0", fontWeight: "900", fontSize: 12, width: 54, textAlign: "right" }}>Total</Text>
          </View>

          {standings.length === 0 && !loading ? (
            <View style={{ padding: 16 }}>
              <Text style={{ color: "#94a3b8", textAlign: "center" }}>
                Todavía no hay posiciones cargadas en fantasy_standings.
              </Text>
            </View>
          ) : (
            standings.map((row, idx) => {
              const key = row.id ?? row.fpl_entry_id ?? idx;
              const isOpen = expandedId === key;
              const ptsLive = Number(row.puntos_live ?? row.puntos_totales) || 0;
              const ptsGw = Number(row.puntos_jornada) || 0;
              const delta =
                row.rank_anterior && row.rank_actual
                  ? Number(row.rank_anterior) - Number(row.rank_actual)
                  : 0;
              const usedChips = Array.isArray(row.chips_usados) ? row.chips_usados : [];
              const picks = Array.isArray(row.picks_json) ? row.picks_json : [];

              return (
                <View
                  key={key}
                  style={{
                    backgroundColor: "#f8fafc",
                    margin: 8,
                    borderRadius: 16,
                    borderWidth: isOpen ? 2 : 1,
                    borderColor: isOpen ? "#0f172a" : "#e2e8f0",
                    overflow: "hidden",
                  }}
                >
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={() => {
                      tap();
                      setExpandedId(isOpen ? null : key);
                    }}
                    style={{ padding: 12 }}
                  >
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                      {/* Pos + delta */}
                      <View style={{ width: 46, alignItems: "center", flexShrink: 0 }}>
                        <View
                          style={{
                            width: 24,
                            height: 24,
                            borderRadius: 12,
                            backgroundColor: delta > 0 ? "#dcfce7" : delta < 0 ? "#ffe4e6" : "#e2e8f0",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 11,
                              fontWeight: "900",
                              color: delta > 0 ? "#15803d" : delta < 0 ? "#be123c" : "#475569",
                            }}
                          >
                            {delta > 0 ? "▲" : delta < 0 ? "▼" : "•"}
                          </Text>
                        </View>
                        <Text style={{ fontWeight: "900", fontSize: 15, color: "#0f766e", marginTop: 2 }}>
                          {idx + 1}
                        </Text>
                        {delta !== 0 ? (
                          <Text style={{ fontSize: 10, fontWeight: "700", color: "#64748b" }}>
                            {delta > 0 ? `+${delta}` : delta}
                          </Text>
                        ) : null}
                      </View>

                      {/* Equipo + manager + OR + chips */}
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <Text numberOfLines={1} style={{ fontWeight: "900", fontSize: 15, color: "#0f172a" }}>
                          {row.equipo || row.manager}
                        </Text>
                        <Text numberOfLines={1} style={{ fontSize: 12, color: "#475569", marginTop: 1 }}>
                          {row.manager}
                        </Text>

                        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 4, marginTop: 6 }}>
                          {row.overall_rank ? (
                            <View
                              style={{
                                borderWidth: 1,
                                borderColor: "#cbd5e1",
                                borderRadius: 999,
                                paddingHorizontal: 7,
                                paddingVertical: 2,
                                backgroundColor: "#fff",
                              }}
                            >
                              <Text style={{ fontSize: 10, fontWeight: "800", color: "#0f172a" }}>
                                OR {Number(row.overall_rank).toLocaleString()}
                              </Text>
                            </View>
                          ) : null}
                          {ALL_CHIPS.map((ch) => {
                            const activeNow = row.chip_activo === ch;
                            const used = usedChips.includes(ch);
                            return (
                              <View
                                key={ch}
                                style={{
                                  borderWidth: 1,
                                  borderColor: activeNow ? "#0f172a" : "#cbd5e1",
                                  backgroundColor: activeNow ? "#fef08a" : used ? "#e2e8f0" : "transparent",
                                  borderRadius: 999,
                                  paddingHorizontal: 6,
                                  paddingVertical: 2,
                                }}
                              >
                                <Text
                                  style={{
                                    fontSize: 10,
                                    fontWeight: "800",
                                    color: used || activeNow ? "#0f172a" : "#94a3b8",
                                  }}
                                >
                                  {CHIP_LABEL[ch]}
                                </Text>
                              </View>
                            );
                          })}
                        </View>
                      </View>

                      {/* Columnas derechas */}
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flexShrink: 0 }}>
                        <Text style={{ width: 22, textAlign: "center", fontWeight: "800", fontSize: 13, color: "#334155" }}>
                          {Number(row.yet_count) || 0}
                        </Text>
                        <View style={{ width: 68, alignItems: "center" }}>
                          <Text numberOfLines={1} style={{ fontWeight: "900", fontSize: 12, color: "#0f172a" }}>
                            {row.capitan || "-"}
                          </Text>
                          <Text numberOfLines={1} style={{ fontSize: 10, color: "#64748b" }}>
                            {row.vice_capitan || ""}
                          </Text>
                        </View>
                        <Text style={{ width: 32, textAlign: "right", fontWeight: "900", fontSize: 14, color: "#0f172a" }}>
                          {ptsGw}
                        </Text>
                        <Text style={{ width: 46, textAlign: "right", fontWeight: "900", fontSize: 16, color: "#0f172a" }}>
                          {ptsLive}
                        </Text>
                        <Text style={{ color: "#64748b", fontSize: 14 }}>{isOpen ? "⌃" : "⌄"}</Text>
                      </View>
                    </View>
                  </TouchableOpacity>

                  {/* Detalle expandible */}
                  {isOpen ? (
                    <View style={{ paddingHorizontal: 12, paddingBottom: 14, borderTopWidth: 1, borderTopColor: "#e2e8f0" }}>
                      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 10, marginBottom: 8 }}>
                        <View
                          style={{
                            backgroundColor: "#fff",
                            borderWidth: 1,
                            borderColor: "#cbd5e1",
                            borderRadius: 999,
                            paddingHorizontal: 10,
                            paddingVertical: 4,
                          }}
                        >
                          <Text style={{ fontSize: 11, fontWeight: "800", color: "#0f172a" }}>
                            FT {row.transfers_made ?? 0}
                          </Text>
                        </View>
                        {row.team_value ? (
                          <View
                            style={{
                              backgroundColor: "#fff",
                              borderWidth: 1,
                              borderColor: "#cbd5e1",
                              borderRadius: 999,
                              paddingHorizontal: 10,
                              paddingVertical: 4,
                            }}
                          >
                            <Text style={{ fontSize: 11, fontWeight: "800", color: "#0f172a" }}>
                              TV £{row.team_value}
                            </Text>
                          </View>
                        ) : null}
                        <View
                          style={{
                            backgroundColor: "#fff",
                            borderWidth: 1,
                            borderColor: "#cbd5e1",
                            borderRadius: 999,
                            paddingHorizontal: 10,
                            paddingVertical: 4,
                          }}
                        >
                          <Text style={{ fontSize: 11, fontWeight: "800", color: "#0f172a" }}>
                            PLAYED {row.played_label || "-"}
                          </Text>
                        </View>
                      </View>

                      {row.transfers_summary ? (
                        <Text style={{ fontSize: 12, fontWeight: "700", color: "#334155", marginBottom: 4 }}>
                          {row.transfers_summary}
                        </Text>
                      ) : null}
                      {Number(row.hit_fecha) > 0 ? (
                        <Text style={{ fontSize: 12, fontWeight: "900", color: "#dc2626", marginBottom: 8 }}>
                          (-{row.hit_fecha} = -{row.hit_fecha})
                        </Text>
                      ) : null}

                      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 4 }}>
                        {picks.map((p) => (
                          <View
                            key={`${key}-${p.id}`}
                            style={{
                              width: 78,
                              backgroundColor: "#fff",
                              borderRadius: 8,
                              borderWidth: 1,
                              borderColor: "#cbd5e1",
                              overflow: "hidden",
                              alignItems: "center",
                            }}
                          >
                            <View style={{ paddingTop: 6, paddingBottom: 4 }}>
                              <KitMini teamCode={p.team_code} isCaptain={p.is_captain} isBench={p.is_bench} />
                            </View>
                            <View style={{ width: "100%", backgroundColor: "#1f2937", paddingVertical: 3, paddingHorizontal: 3 }}>
                              <Text numberOfLines={1} style={{ color: "#fff", fontSize: 10, fontWeight: "800", textAlign: "center" }}>
                                {p.name}
                                {p.is_captain ? " (C)" : ""}
                              </Text>
                            </View>
                            <View style={{ width: "100%", backgroundColor: p.eo_pct > 0 ? "#22c55e" : "#94a3b8", paddingVertical: 2 }}>
                              <Text style={{ color: "#052e16", fontSize: 10, fontWeight: "900", textAlign: "center" }}>
                                {Number(p.eo_pct || 0).toFixed(1)}%
                              </Text>
                            </View>
                            <View style={{ width: "100%", backgroundColor: p.is_bench ? "#111827" : "#f1f5f9", paddingVertical: 3 }}>
                              <Text style={{ color: p.is_bench ? "#fff" : "#0f172a", fontSize: 11, fontWeight: "900", textAlign: "center" }}>
                                {p.pts ?? 0}
                              </Text>
                            </View>
                          </View>
                        ))}
                      </View>
                    </View>
                  ) : null}
                </View>
              );
            })
          )}
        </View>
      ) : (
        <>
          <View style={{ marginBottom: 12 }}>
            <Btn title="+ Agregar campeón" onPress={abrirModalCampeon} />
          </View>

          {champions.length === 0 ? (
            <Card>
              <Text style={{ color: C.mut }}>Todavía no hay campeones cargados.</Text>
            </Card>
          ) : (
            champions.map((c) => (
              <Card key={c.id}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                  <Text style={{ fontSize: 13, fontWeight: "900", color: C.or }}>{c.temporada}</Text>
                  <Text style={{ fontWeight: "900", fontSize: 18, color: C.ink }}>🏆 {c.campeon}</Text>
                </View>
              </Card>
            ))
          )}
        </>
      )}

      {/* Modal minimalista: temporada (ej. 25/26) + apodo del campeón */}
      <Modal visible={modalCampeon} transparent animationType="fade" onRequestClose={() => setModalCampeon(false)}>
        <View
          style={{
            flex: 1,
            backgroundColor: "rgba(2, 6, 23, 0.72)",
            justifyContent: "center",
            padding: 16,
          }}
        >
          <View style={{ backgroundColor: "#fff", borderRadius: 18, padding: 16, maxHeight: "85%" }}>
            <ScrollView keyboardShouldPersistTaps="handled">
              <Text style={{ fontFamily: F.display, fontSize: 22, color: "#0f172a", marginBottom: 10 }}>
                AGREGAR CAMPEÓN
              </Text>

              <Text style={{ fontSize: 12, fontWeight: "800", color: "#334155", marginBottom: 4 }}>Temporada</Text>
              <TextInput
                value={temporada}
                onChangeText={setTemporada}
                placeholder="25/26"
                placeholderTextColor="#94a3b8"
                style={inpStyle}
              />

              <Text style={{ fontSize: 12, fontWeight: "800", color: "#334155", marginBottom: 6 }}>Campeón</Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: 14 }}>
                {participantes.map((apodo) => {
                  const selected = campeonSel === apodo;
                  return (
                    <TouchableOpacity
                      key={apodo}
                      onPress={() => {
                        tap();
                        setCampeonSel(apodo);
                      }}
                      style={{
                        paddingHorizontal: 10,
                        paddingVertical: 7,
                        borderRadius: 999,
                        borderWidth: 1,
                        borderColor: selected ? "#0f172a" : "#cbd5e1",
                        backgroundColor: selected ? "#0f172a" : "#f8fafc",
                      }}
                    >
                      <Text style={{ fontSize: 12, fontWeight: "800", color: selected ? "#fff" : "#0f172a" }}>
                        {apodo}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={{ flexDirection: "row", gap: 8 }}>
                <View style={{ flex: 1 }}>
                  <Btn title="Cancelar" onPress={() => setModalCampeon(false)} />
                </View>
                <View style={{ flex: 1 }}>
                  <Btn title="Guardar" loading={guardandoCampeon} onPress={guardarCampeon} />
                </View>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}
