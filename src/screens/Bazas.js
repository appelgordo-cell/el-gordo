import React, { useContext, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  Dimensions,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { supabase } from "../supabase";
import { Ctx } from "../ctx";
import { C, F } from "../theme";
import { Avatar, Btn, Card, SeccionBanner, Titulo } from "../ui";
import { tap, exito } from "../haptics";

const PALOS_ROJOS = new Set(["♥", "♦"]);
const ANCHO_PANTALLA = Dimensions.get("window").width;

function labelValor(v) {
  if (v === 14) return "A";
  if (v === 13) return "K";
  if (v === 12) return "Q";
  if (v === 11) return "J";
  return String(v);
}

function nombrePalo(p) {
  if (p === "♠") return "ESPADAS";
  if (p === "♥") return "CORAZONES";
  if (p === "♦") return "DIAMANTES";
  if (p === "♣") return "TRÉBOLES";
  return "";
}

function calcularGanadorParcial(manoActual, conTriunfo, paloTriunfo) {
  if (!manoActual || manoActual.length === 0) return null;
  const paloSalida = manoActual[0]?.carta?.p;
  let ganadora = manoActual[0];

  for (let i = 1; i < manoActual.length; i++) {
    const actual = manoActual[i];
    const cG = ganadora.carta;
    const cA = actual.carta;

    const gEsTriunfo = conTriunfo && cG.p === paloTriunfo;
    const aEsTriunfo = conTriunfo && cA.p === paloTriunfo;

    if (aEsTriunfo && !gEsTriunfo) {
      ganadora = actual;
    } else if (aEsTriunfo && gEsTriunfo) {
      if (cA.v > cG.v) ganadora = actual;
    } else if (!aEsTriunfo && !gEsTriunfo) {
      if (cA.p === paloSalida && (cG.p !== paloSalida || cA.v > cG.v)) {
        ganadora = actual;
      }
    }
  }
  return ganadora?.seat ?? null;
}

// ============================================================================
// COMPONENTE DE NAIPE REALISTA
// ============================================================================
function Naipe({
  carta,
  dorso = false,
  habilitada = true,
  atenuada = false,
  esGanadora = false,
  onPress,
  size = "md",
  style,
}) {
  const dims = {
    xs: { w: 26, h: 38, r: 5, fs: 10, ps: 13 },
    sm: { w: 48, h: 68, r: 8, fs: 13, ps: 20 },
    md: { w: 64, h: 92, r: 10, fs: 16, ps: 26 },
    lg: { w: 76, h: 112, r: 12, fs: 19, ps: 32 },
  }[size];

  if (dorso) {
    return (
      <View
        style={[
          styles.naipeDorso,
          { width: dims.w, height: dims.h, borderRadius: dims.r },
          style,
        ]}
      >
        <View style={styles.naipeDorsoTrama}>
          <Text style={{ fontSize: dims.fs, color: "#FDE68A", fontWeight: "900" }}>
            🐂
          </Text>
        </View>
      </View>
    );
  }

  if (!carta) return null;
  const esRoja = PALOS_ROJOS.has(carta.p);
  const color = esRoja ? "#DC2626" : "#0F172A";
  const valTxt = labelValor(carta.v);

  return (
    <Pressable
      onPress={
        habilitada && onPress
          ? () => {
              tap();
              onPress(carta);
            }
          : undefined
      }
      disabled={!habilitada || !onPress}
      style={({ pressed }) => [
        styles.naipeFrente,
        { width: dims.w, height: dims.h, borderRadius: dims.r },
        esGanadora && styles.naipeGanador,
        atenuada && styles.naipeAtenuado,
        pressed && habilitada && { transform: [{ translateY: -14 }, { scale: 1.04 }] },
        style,
      ]}
    >
      <View style={styles.esquinaSup}>
        <Text style={[styles.esquinaVal, { fontSize: dims.fs, color }]}>{valTxt}</Text>
        <Text style={[styles.esquinaPalo, { fontSize: dims.fs - 3, color }]}>{carta.p}</Text>
      </View>

      <Text style={{ fontSize: dims.ps, color, lineHeight: dims.ps + 4 }}>{carta.p}</Text>

      {size !== "xs" && (
        <View style={styles.esquinaInf}>
          <Text style={[styles.esquinaVal, { fontSize: dims.fs - 1, color }]}>{valTxt}</Text>
          <Text style={[styles.esquinaPalo, { fontSize: dims.fs - 4, color }]}>{carta.p}</Text>
        </View>
      )}
    </Pressable>
  );
}

// ============================================================================
// PUESTO DE UN RIVAL EN LA MESA
// ============================================================================
function RivalBox({ jugador, cartasEnMano, esTurno, esDealer, miembrosMap }) {
  const miembroInfo = miembrosMap[jugador.user_id];
  const cantCartas = Math.max(0, cartasEnMano);

  return (
    <View style={[styles.rivalCard, esTurno && styles.rivalCardTurno]}>
      {esTurno && (
        <View style={styles.rivalTurnoDot}>
          <Text style={styles.rivalTurnoDotTxt}>PENSANDO...</Text>
        </View>
      )}
      <View style={styles.rivalTop}>
        {miembroInfo ? (
          <Avatar m={miembroInfo} size={30} />
        ) : (
          <View style={styles.avatarFallback}>
            <Text style={{ color: "#FFF", fontWeight: "900", fontSize: 12 }}>
              {jugador.nombre?.[0]?.toUpperCase() || "?"}
            </Text>
          </View>
        )}
        <View style={{ flex: 1 }}>
          <Text style={styles.rivalNombre} numberOfLines={1}>
            {jugador.nombre} {esDealer ? "🃏" : ""}
          </Text>
          <Text style={styles.rivalPuntos}>{jugador.puntos} pts</Text>
        </View>
      </View>

      <View style={styles.rivalCartasRow}>
        {cantCartas === 0 ? (
          <Text style={{ color: "#94A3B8", fontSize: 10 }}>Sin cartas</Text>
        ) : (
          Array.from({ length: Math.min(cantCartas, 6) }).map((_, i) => (
            <Naipe
              key={i}
              dorso
              size="xs"
              style={{ marginLeft: i === 0 ? 0 : -14 }}
            />
          ))
        )}
        {cantCartas > 6 && (
          <Text style={styles.extraCartasTxt}>+{cantCartas - 6}</Text>
        )}
      </View>

      <View style={styles.rivalBadges}>
        <Text style={styles.rivalBadge}>
          Pidió: <Text style={{ fontWeight: "900", color: "#FFF" }}>{jugador.apuesta ?? "-"}</Text>
        </Text>
        <Text
          style={[
            styles.rivalBadge,
            jugador.apuesta !== null &&
              jugador.ganadas === jugador.apuesta && {
                backgroundColor: "#14532D",
                borderColor: "#22C55E",
                borderWidth: 1,
              },
          ]}
        >
          Ganó: <Text style={{ fontWeight: "900", color: "#FDE68A" }}>{jugador.ganadas}</Text>
        </Text>
      </View>
    </View>
  );
}

export default function Bazas({ onNav }) {
  const { yo: miembro, members = [], session } = useContext(Ctx);
  const userId = session?.user?.id;
  const nombreJugador = miembro?.apodo || "Jugador";
  const avatarJugador = miembro?.avatar || null;

  const miembrosMap = useMemo(() => {
    const map = {};
    members.forEach((m) => {
      if (m.user_id) map[m.user_id] = m;
    });
    return map;
  }, [members]);

  // Estado del Lobby
  const [salasAbiertas, setSalasAbiertas] = useState([]);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [codigoInput, setCodigoInput] = useState("");
  const [cargando, setCargando] = useState(false);

  // Estado de la Partida Activa
  const [partidaId, setPartidaId] = useState(null);
  const [partida, setPartida] = useState(null);
  const [jugadores, setJugadores] = useState([]);
  const [miMano, setMiMano] = useState([]);

  // Modal de Tabla y Cartel de Resultado de Ronda
  const [verTabla, setVerTabla] = useState(false);
  const [bannerRonda, setBannerRonda] = useState(null);
  const ultimaRondaMostradaRef = useRef(null);

  // Animación de reparto y pulso de turno
  const repartoAnim = useRef(new Animated.Value(1)).current;
  const pulsoTurno = useRef(new Animated.Value(1)).current;
  const [repartiendo, setRepartiendo] = useState(false);
  const rondaAnimadaRef = useRef(null);

  const limpiarEstadoLocal = () => {
    setPartidaId(null);
    setPartida(null);
    setJugadores([]);
    setMiMano([]);
    setBannerRonda(null);
    rondaAnimadaRef.current = null;
    ultimaRondaMostradaRef.current = null;
  };

  // 0. Reconexión automática si el usuario ya estaba en una partida sin terminar
  useEffect(() => {
    if (!userId || partidaId) return;
    let cancelado = false;

    (async () => {
      const { data } = await supabase
        .from("bazas_jugadores")
        .select("partida_id, bazas_partidas!inner(id, estado)")
        .eq("user_id", userId)
        .neq("bazas_partidas.estado", "terminada")
        .order("id", { ascending: false })
        .limit(1);

      if (!cancelado && data?.[0]?.partida_id) {
        setPartidaId(data[0].partida_id);
      }
    })();

    return () => {
      cancelado = true;
    };
  }, [userId]);

  // 1. Presence + Salas abiertas (incluye esperando y en curso para poder eliminar colgadas)
  useEffect(() => {
    if (!userId || partidaId) return;

    const cargarSalas = async () => {
      const { data } = await supabase
        .from("bazas_partidas")
        .select("id, codigo, estado, created_at, bazas_jugadores(nombre)")
        .neq("estado", "terminada")
        .order("created_at", { ascending: false });
      if (data) setSalasAbiertas(data);
    };

    cargarSalas();

    const lobbyChannel = supabase
      .channel("bazas-lobby", { config: { presence: { key: userId } } })
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "bazas_partidas" },
        cargarSalas
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "bazas_jugadores" },
        cargarSalas
      )
      .on("presence", { event: "sync" }, () => {
        const state = lobbyChannel.presenceState();
        const lista = Object.values(state).map((arr) => arr[0]);
        setOnlineUsers(lista);
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          await lobbyChannel.track({ user_id: userId, nombre: nombreJugador });
        }
      });

    return () => {
      supabase.removeChannel(lobbyChannel);
    };
  }, [userId, partidaId, nombreJugador]);

  // 2. Suscripción en tiempo real a la partida activa
  useEffect(() => {
    if (!partidaId || !userId) return;

    const cargarEstadoCompleto = async () => {
      const [{ data: p, error: errP }, { data: j }, { data: m }] = await Promise.all([
        supabase.from("bazas_partidas").select("*").eq("id", partidaId).maybeSingle(),
        supabase
          .from("bazas_jugadores")
          .select("*")
          .eq("partida_id", partidaId)
          .order("seat", { ascending: true }),
        supabase
          .from("bazas_manos")
          .select("cartas")
          .eq("partida_id", partidaId)
          .eq("user_id", userId)
          .maybeSingle(),
      ]);

      // Si la partida fue eliminada por otro jugador o al cerrar, volver al lobby
      if (!p && !errP) {
        limpiarEstadoLocal();
        return;
      }

      if (p) {
        if (p.estado === "terminada" && partida?.estado !== "terminada") {
          exito();
        }
        setPartida(p);
      }
      if (j) setJugadores(j);
      if (m?.cartas) {
        const ordenPalo = { "♠": 1, "♥": 2, "♣": 3, "♦": 4 };
        const ordenadas = [...m.cartas].sort((a, b) => {
          if (ordenPalo[a.p] !== ordenPalo[b.p]) return ordenPalo[a.p] - ordenPalo[b.p];
          return a.v - b.v;
        });
        setMiMano(ordenadas);
      } else {
        setMiMano([]);
      }
    };

    cargarEstadoCompleto();

    const mesaChannel = supabase
      .channel(`bazas-mesa-${partidaId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "bazas_partidas", filter: `id=eq.${partidaId}` },
        (payload) => {
          if (payload.eventType === "DELETE") {
            limpiarEstadoLocal();
            return;
          }
          cargarEstadoCompleto();
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "bazas_jugadores", filter: `partida_id=eq.${partidaId}` },
        cargarEstadoCompleto
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "bazas_manos", filter: `partida_id=eq.${partidaId}` },
        cargarEstadoCompleto
      )
      .subscribe();

    return () => {
      supabase.removeChannel(mesaChannel);
    };
  }, [partidaId, userId]);

  // 3. Disparar animación de reparto cada vez que arranca una ronda nueva
  useEffect(() => {
    if (!partida || (partida.estado !== "apostando" && partida.estado !== "jugando")) {
      return;
    }
    const claveRonda = `${partida.id}-${partida.ronda_idx}`;
    if (rondaAnimadaRef.current === claveRonda) return;
    rondaAnimadaRef.current = claveRonda;

    setRepartiendo(true);
    repartoAnim.setValue(0);
    Animated.timing(repartoAnim, {
      toValue: 1,
      duration: 650,
      useNativeDriver: true,
    }).start(() => {
      setRepartiendo(false);
    });
  }, [partida?.id, partida?.ronda_idx, partida?.estado]);

  // 4. Mostrar mensajito flotante al terminar cada ronda
  useEffect(() => {
    if (!partida?.ultima_ronda || !userId) return;
    const rNum = partida.ultima_ronda.ronda_num;
    const clave = `${partida.id}-res-${rNum}`;
    if (ultimaRondaMostradaRef.current === clave) return;
    ultimaRondaMostradaRef.current = clave;

    const miRes = partida.ultima_ronda.resultados?.find((r) => r.user_id === userId);
    if (!miRes) return;

    const gano = miRes.delta > 0;
    if (gano) exito();

    setBannerRonda({
      gano,
      rondaNum: rNum,
      apuesta: miRes.apuesta,
      ganadas: miRes.ganadas,
      delta: miRes.delta,
      total: miRes.total,
    });

    const timer = setTimeout(() => {
      setBannerRonda(null);
    }, 5500);

    return () => clearTimeout(timer);
  }, [partida?.ultima_ronda, userId]);

  const yo = useMemo(
    () => jugadores.find((j) => j.user_id === userId),
    [jugadores, userId]
  );

  const esMiTurno = Boolean(partida && yo && partida.turno_seat === yo.seat);

  // 5. Pulso animado cuando es tu turno
  useEffect(() => {
    if (!esMiTurno || repartiendo) {
      pulsoTurno.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulsoTurno, {
          toValue: 1.05,
          duration: 650,
          useNativeDriver: true,
        }),
        Animated.timing(pulsoTurno, {
          toValue: 1,
          duration: 650,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [esMiTurno, repartiendo]);

  const ejecutarAccion = async (params) => {
    try {
      setCargando(true);
      const { data, error } = await supabase.rpc("bazas_accion", params);
      if (error) throw error;
      return data;
    } catch (err) {
      Alert.alert("Bazas", err.message || "Ocurrió un error en la jugada");
      return null;
    } finally {
      setCargando(false);
    }
  };

  const crearSala = async () => {
    tap();
    const res = await ejecutarAccion({
      p_accion: "crear",
      p_nombre: nombreJugador,
      p_avatar: avatarJugador,
    });
    if (res?.partida_id) {
      rondaAnimadaRef.current = null;
      ultimaRondaMostradaRef.current = null;
      setPartidaId(res.partida_id);
    }
  };

  const unirseASala = async (codigo) => {
    if (!codigo?.trim()) return;
    tap();
    const res = await ejecutarAccion({
      p_accion: "unirse",
      p_codigo: codigo.trim(),
      p_nombre: nombreJugador,
      p_avatar: avatarJugador,
    });
    if (res?.partida_id) {
      rondaAnimadaRef.current = null;
      ultimaRondaMostradaRef.current = null;
      setPartidaId(res.partida_id);
    }
  };

  const confirmarEliminarPartida = (idObjetivo, codigoObjetivo, desdeMesa = false) => {
    tap();
    Alert.alert(
      "Eliminar partida",
      `¿Seguro que querés eliminar la Mesa #${codigoObjetivo}? Se borrará por completo de la base de datos.`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Eliminar",
          style: "destructive",
          onPress: async () => {
            const res = await ejecutarAccion({
              p_accion: "eliminar",
              p_partida_id: idObjetivo,
            });
            if (res?.ok) {
              if (desdeMesa || idObjetivo === partidaId) {
                limpiarEstadoLocal();
              } else {
                setSalasAbiertas((prev) => prev.filter((s) => s.id !== idObjetivo));
              }
            }
          },
        },
      ]
    );
  };

  const finalizarYCerrarPartida = async (idObjetivo) => {
    tap();
    await ejecutarAccion({
      p_accion: "eliminar",
      p_partida_id: idObjetivo,
    });
    limpiarEstadoLocal();
  };

  const rivalesOrdenados = useMemo(() => {
    if (!yo || jugadores.length <= 1) return [];
    const n = jugadores.length;
    const ordenados = [...jugadores].sort((a, b) => a.seat - b.seat);
    const miIdx = ordenados.findIndex((j) => j.seat === yo.seat);
    const res = [];
    for (let i = 1; i < n; i++) {
      res.push(ordenados[(miIdx + i) % n]);
    }
    return res;
  }, [jugadores, yo]);

  const apuestaProhibida = useMemo(() => {
    if (!partida || partida.estado !== "apostando" || !esMiTurno) return null;
    const faltan = jugadores.filter((j) => j.apuesta === null).length;
    if (faltan !== 1) return null;
    const sumaActual = jugadores.reduce((acc, j) => acc + (j.apuesta || 0), 0);
    const prohibido = partida.cartas_ronda - sumaActual;
    return prohibido >= 0 && prohibido <= partida.cartas_ronda ? prohibido : null;
  }, [partida, jugadores, esMiTurno]);

  const paloSalida = useMemo(() => {
    if (!partida?.mano_actual?.length) return null;
    return partida.mano_actual[0]?.carta?.p || null;
  }, [partida]);

  const tengoPaloSalida = useMemo(() => {
    if (!paloSalida) return false;
    return miMano.some((c) => c.p === paloSalida);
  }, [miMano, paloSalida]);

  const seatGanandoBaza = useMemo(() => {
    if (!partida?.mano_actual?.length) return null;
    return calcularGanadorParcial(
      partida.mano_actual,
      partida.con_triunfo,
      partida.palo_triunfo
    );
  }, [partida?.mano_actual, partida?.con_triunfo, partida?.palo_triunfo]);

  const cartasRestantesRival = (seatRival) => {
    if (!partida) return 0;
    const yaTiroEnEstaMano = partida.mano_actual?.some((m) => m.seat === seatRival);
    if (partida.estado === "apostando") return partida.cartas_ronda;
    const yoYaTire = partida.mano_actual?.some((m) => m.seat === yo?.seat);
    if (yaTiroEnEstaMano && !yoYaTire) return Math.max(0, miMano.length - 1);
    if (!yaTiroEnEstaMano && yoYaTire) return miMano.length + 1;
    return miMano.length;
  };

  // ============================================================================
  // VISTA 1: LOBBY
  // ============================================================================
  if (!partidaId || !partida) {
    return (
      <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={styles.scroll}>
        <SeccionBanner
          source={require("../../assets/banners/bazas.jpeg")}
          badge={`EN SALA: ${onlineUsers.length}`}
          subtitulo={`Conectados: ${onlineUsers.map((u) => u.nombre).join(", ") || nombreJugador}`}
          right={onNav && <Btn secondary title="Juegos" onPress={() => onNav("juegos")} />}
        />

        <View style={{ marginBottom: 14 }}>
          <Btn title="+ Crear nueva mesa" onPress={crearSala} disabled={cargando} />
        </View>

        <Card>
          <Text style={[styles.cardTitulo, { color: C.ink }]}>Unirse con código</Text>
          <View style={styles.rowGap}>
            <TextInput
              value={codigoInput}
              onChangeText={setCodigoInput}
              placeholder="Ej: A4F9"
              placeholderTextColor={C.mut}
              autoCapitalize="characters"
              maxLength={4}
              style={[
                styles.input,
                { borderColor: C.ln, color: C.ink, backgroundColor: C.soft },
              ]}
            />
            <Btn
              title="Entrar"
              onPress={() => unirseASala(codigoInput)}
              disabled={cargando || codigoInput.length < 4}
            />
          </View>
        </Card>

        <View style={{ height: 12 }} />

        <Card>
          <Text style={[styles.cardTitulo, { color: C.ink }]}>Mesas abiertas</Text>
          {salasAbiertas.length === 0 ? (
            <Text style={{ color: C.mut, fontSize: 13 }}>
              No hay mesas abiertas todavía. Creá una y pasales el código.
            </Text>
          ) : (
            salasAbiertas.map((sala) => {
              const esperando = sala.estado === "esperando";
              return (
                <View key={sala.id} style={[styles.salaItem, { borderTopColor: C.ln }]}>
                  <View style={{ flex: 1, paddingRight: 8 }}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                      <Text style={{ fontWeight: "900", fontSize: 15, color: C.ink }}>
                        Mesa #{sala.codigo}
                      </Text>
                      {!esperando && (
                        <Text
                          style={{
                            fontSize: 10,
                            fontWeight: "800",
                            color: C.or,
                            backgroundColor: C.accentSoft,
                            paddingHorizontal: 6,
                            paddingVertical: 1,
                            borderRadius: 5,
                          }}
                        >
                          En curso
                        </Text>
                      )}
                    </View>
                    <Text style={{ color: C.mut, fontSize: 13 }} numberOfLines={1}>
                      {sala.bazas_jugadores?.map((j) => j.nombre).join(", ") || "Vacía"} (
                      {sala.bazas_jugadores?.length || 0}/8)
                    </Text>
                  </View>

                  <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                    {esperando && (
                      <Btn secondary title="Unirme" onPress={() => unirseASala(sala.codigo)} />
                    )}
                    <Pressable
                      onPress={() => confirmarEliminarPartida(sala.id, sala.codigo, false)}
                      disabled={cargando}
                      style={styles.btnEliminarSala}
                    >
                      <Text style={{ fontSize: 15 }}>🗑️</Text>
                    </Pressable>
                  </View>
                </View>
              );
            })
          )}
        </Card>
      </ScrollView>
    );
  }

  // ============================================================================
  // VISTA 2: SALA DE ESPERA
  // ============================================================================
  if (partida.estado === "esperando") {
    const soyCreador = partida.creador_id === userId;
    return (
      <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={styles.scroll}>
        <View style={styles.headerRow}>
          <Titulo size={26}>MESA #{partida.codigo}</Titulo>
          <View style={{ flexDirection: "row", gap: 8 }}>
            <Btn
              secondary
              title="🗑️ Eliminar"
              onPress={() => confirmarEliminarPartida(partida.id, partida.codigo, true)}
            />
            <Btn
              secondary
              title="Salir"
              onPress={limpiarEstadoLocal}
            />
          </View>
        </View>

        <Text style={[styles.subtitulo, { color: C.mut }]}>
          Pasales el código{" "}
          <Text style={{ fontWeight: "900", color: C.or }}>{partida.codigo}</Text> a los
          pibes para que se sumen.
        </Text>

        <Card>
          <Text style={[styles.cardTitulo, { color: C.ink }]}>
            Sentados en la mesa ({jugadores.length}/8) — Giro antihorario ↺
          </Text>
          {jugadores.map((j) => (
            <View key={j.id} style={[styles.jugadorRow, { borderBottomColor: C.ln }]}>
              <Text style={{ fontWeight: "700", fontSize: 14, color: C.ink }}>
                #{j.seat + 1} · {j.nombre} {j.user_id === userId ? "(Vos)" : ""}
              </Text>
              {j.user_id === partida.creador_id && (
                <Text style={[styles.badge, { backgroundColor: C.accentSoft, color: C.or }]}>
                  Host
                </Text>
              )}
            </View>
          ))}
        </Card>

        <View style={{ height: 14 }} />

        {soyCreador ? (
          <Btn
            title={`Repartir y empezar (${jugadores.length} jugadores)`}
            onPress={() => ejecutarAccion({ p_accion: "iniciar", p_partida_id: partida.id })}
            disabled={cargando || jugadores.length < 2}
          />
        ) : (
          <Text style={{ color: C.mut, textAlign: "center", fontSize: 14 }}>
            Esperando a que el creador reparta las cartas...
          </Text>
        )}
      </ScrollView>
    );
  }

  // ============================================================================
  // VISTA 3: PODIO FINAL (al cerrar elimina la partida de la DB)
  // ============================================================================
  if (partida.estado === "terminada") {
    const ranking = [...jugadores].sort((a, b) => b.puntos - a.puntos);
    return (
      <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={styles.scroll}>
        <View style={styles.headerRow}>
          <Titulo size={26}>🏆 FIN DE PARTIDA</Titulo>
          <Btn
            title="Cerrar y salir"
            onPress={() => finalizarYCerrarPartida(partida.id)}
            disabled={cargando}
          />
        </View>
        <Card>
          {ranking.map((j, idx) => (
            <View key={j.id} style={[styles.jugadorRow, { borderBottomColor: C.ln }]}>
              <Text style={{ fontWeight: "900", fontSize: 16, color: C.ink }}>
                {idx === 0 ? "👑 " : `#${idx + 1} `}
                {j.nombre}
              </Text>
              <Text style={{ fontWeight: "900", fontSize: 17, color: C.or }}>
                {j.puntos} pts
              </Text>
            </View>
          ))}
        </Card>
      </ScrollView>
    );
  }

  // ============================================================================
  // VISTA 4: MESA DE JUEGO VISUAL PREMIUM
  // ============================================================================
  const totalRondas = partida.secuencia_rondas?.length || 1;
  const turnoJugador = jugadores.find((j) => j.seat === partida.turno_seat);

  const totalCartasMano = miMano.length;
  const maxAnchoMano = Math.min(ANCHO_PANTALLA - 28, 440);
  const anchoCarta = 76;
  const pasoSolapado =
    totalCartasMano <= 1
      ? 0
      : Math.min(48, Math.max(24, (maxAnchoMano - anchoCarta) / (totalCartasMano - 1)));

  return (
    <View style={styles.mesaRoot}>
      {/* 1. HUD SUPERIOR ESTILO CASINO */}
      <View style={styles.hudTop}>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Text style={styles.hudMesaTag}>MESA #{partida.codigo}</Text>
            <Text style={styles.hudRonda}>
              RONDA {partida.ronda_idx + 1}/{totalRondas} · {partida.cartas_ronda}{" "}
              {partida.cartas_ronda === 1 ? "CARTA" : "CARTAS"}
            </Text>
          </View>
          <Text style={styles.hudTurno} numberOfLines={1}>
            {repartiendo
              ? "🃏 Repartiendo cartas..."
              : esMiTurno
              ? partida.estado === "apostando"
                ? "⚡ Elegí cuántas bazas vas a ganar"
                : "⚡ Tocá una carta de tu mano para tirarla"
              : `⏳ Turno de ${turnoJugador?.nombre || "..."} (${
                  partida.estado === "apostando" ? "pidiendo" : "tirando"
                })`}
          </Text>
        </View>

        <View style={{ flexDirection: "row", gap: 6 }}>
          <Pressable
            onPress={() => {
              tap();
              setVerTabla(true);
            }}
            style={styles.btnTablaMini}
          >
            <Text style={{ color: "#FDE68A", fontWeight: "900", fontSize: 12 }}>
              📊 Tabla
            </Text>
          </Pressable>

          <Pressable
            onPress={() => confirmarEliminarPartida(partida.id, partida.codigo, true)}
            style={styles.btnEliminarMini}
          >
            <Text style={{ color: "#FCA5A5", fontWeight: "800", fontSize: 12 }}>🗑️</Text>
          </Pressable>

          <Pressable
            onPress={limpiarEstadoLocal}
            style={styles.btnSalirMini}
          >
            <Text style={{ color: "#CBD5E1", fontWeight: "800", fontSize: 12 }}>Salir</Text>
          </Pressable>
        </View>
      </View>

      {/* CARTEL EMERGENTE DE RESULTADO POST-RONDA */}
      {bannerRonda && (
        <Pressable
          onPress={() => setBannerRonda(null)}
          style={[
            styles.bannerResultado,
            {
              backgroundColor: bannerRonda.gano ? "#15803D" : "#B91C1C",
              borderColor: bannerRonda.gano ? "#86EFAC" : "#FCA5A5",
            },
          ]}
        >
          <Text style={styles.bannerResultadoTitulo}>
            {bannerRonda.gano
              ? `🎉 ¡GANASTE +${bannerRonda.delta} PTS!`
              : `💀 ¡PERDISTE ${bannerRonda.delta} PTS!`}
          </Text>
          <Text style={styles.bannerResultadoSub}>
            Ronda {bannerRonda.rondaNum}: Pediste {bannerRonda.apuesta} y ganaste{" "}
            {bannerRonda.ganadas} · Total: {bannerRonda.total} pts
          </Text>
        </Pressable>
      )}

      {/* 2. RIVALES ALREDEDOR DE LA MESA */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.rivalesRow}
        style={{ maxHeight: 118 }}
      >
        {rivalesOrdenados.map((rival) => (
          <RivalBox
            key={rival.id}
            jugador={rival}
            cartasEnMano={cartasRestantesRival(rival.seat)}
            esTurno={partida.turno_seat === rival.seat}
            esDealer={partida.dealer_seat === rival.seat}
            miembrosMap={miembrosMap}
          />
        ))}
      </ScrollView>

      {/* 3. TAPETE CENTRAL DE PAÑO CON BORDE DORADO */}
      <View style={styles.tapeteCentral}>
        {/* Columna izquierda: Mazo + Carta de Triunfo */}
        <View style={styles.zonaTriunfo}>
          {partida.con_triunfo && partida.carta_triunfo ? (
            <>
              <View style={styles.triunfoPill}>
                <Text style={styles.triunfoPillLabel}>TRIUNFO</Text>
                <Text style={styles.triunfoPillVal}>
                  {partida.palo_triunfo} {nombrePalo(partida.palo_triunfo)}
                </Text>
              </View>
              <View style={styles.mazoStack}>
                <Naipe dorso size="sm" />
                <Naipe
                  carta={partida.carta_triunfo}
                  habilitada={false}
                  size="sm"
                  style={{
                    marginLeft: -22,
                    transform: [{ rotate: "16deg" }, { translateY: 4 }],
                  }}
                />
              </View>
            </>
          ) : (
            <View style={styles.sinTriunfoBox}>
              <Text style={styles.sinTriunfoTitulo}>SIN TRIUNFO</Text>
              <Text style={styles.sinTriunfoSub}>Gana palo de salida</Text>
            </View>
          )}
        </View>

        {/* Columna derecha: Baza en juego + Quién va ganando */}
        <View style={styles.zonaJugadas}>
          <View style={styles.paloSalidaPill}>
            <Text style={styles.paloSalidaLabel}>
              {paloSalida
                ? `SALIDA: ${paloSalida} ${nombrePalo(paloSalida)}`
                : "ESPERANDO PRIMERA CARTA"}
            </Text>
          </View>

          <View style={styles.cartasMesaRow}>
            {partida.mano_actual?.map((item, idx) => {
              const vaGanando = item.seat === seatGanandoBaza;
              return (
                <View key={idx} style={styles.jugadaItem}>
                  {vaGanando && (
                    <View style={styles.coronaBadge}>
                      <Text style={styles.coronaTxt}>👑 GANA</Text>
                    </View>
                  )}
                  <Naipe
                    carta={item.carta}
                    habilitada={false}
                    esGanadora={vaGanando}
                    size={jugadores.length > 4 ? "sm" : "md"}
                  />
                  <View
                    style={[
                      styles.jugadaAutorPill,
                      vaGanando && { backgroundColor: "#FACC15" },
                    ]}
                  >
                    <Text
                      style={[
                        styles.jugadaAutor,
                        vaGanando && { color: "#0F172A" },
                      ]}
                      numberOfLines={1}
                    >
                      {item.nombre}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>

          {partida.ultima_baza && (
            <View style={styles.ultimaBazaPill}>
              <Text style={styles.ultimaBazaTxt}>
                👁️ Última mano:{" "}
                <Text style={{ fontWeight: "900", color: "#FDE68A" }}>
                  {
                    jugadores.find((j) => j.seat === partida.ultima_baza.ganador_seat)
                      ?.nombre
                  }
                </Text>{" "}
                ({labelValor(partida.ultima_baza.carta?.v)}
                {partida.ultima_baza.carta?.p})
              </Text>
            </View>
          )}
        </View>
      </View>

      {/* 4. PANEL DE APUESTAS */}
      {partida.estado === "apostando" && esMiTurno && !repartiendo && (
        <View style={styles.panelApuestas}>
          <Text style={styles.panelApuestasTitulo}>
            ⚡ ¿CUÁNTAS BAZAS GANÁS EN ESTA RONDA?
          </Text>
          {apuestaProhibida !== null && (
            <Text style={styles.panelApuestasWarn}>
              Sos el último: tenés prohibido pedir {apuestaProhibida}
            </Text>
          )}
          <View style={styles.apuestasBtnsRow}>
            {Array.from({ length: partida.cartas_ronda + 1 }, (_, n) => {
              const bloqueado = n === apuestaProhibida;
              return (
                <Pressable
                  key={n}
                  disabled={bloqueado || cargando}
                  onPress={() => {
                    tap();
                    ejecutarAccion({
                      p_accion: "apostar",
                      p_partida_id: partida.id,
                      p_apuesta: n,
                    });
                  }}
                  style={[
                    styles.apuestaChip,
                    bloqueado && styles.apuestaChipBloqueado,
                  ]}
                >
                  <Text
                    style={[
                      styles.apuestaChipTxt,
                      bloqueado && {
                        color: "#94A3B8",
                        textDecorationLine: "line-through",
                      },
                    ]}
                  >
                    {n}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      )}

      {/* 5. MI ZONA INFERIOR: ALERTA DE TURNO + MI ESTADO + ABANICO */}
      <View style={[styles.miZona, esMiTurno && styles.miZonaActiva]}>
        {esMiTurno && !repartiendo && (
          <Animated.View
            style={[styles.cartelTurnoFlotante, { transform: [{ scale: pulsoTurno }] }]}
          >
            <Text style={styles.cartelTurnoTxt}>
              {partida.estado === "apostando"
                ? "⚡ ¡TU TURNO DE CANTAR! ⚡"
                : "⚡ ¡TU TURNO DE TIRAR! ⚡"}
            </Text>
          </Animated.View>
        )}

        <View style={styles.miBarraInfo}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            {miembro && <Avatar m={miembro} size={24} />}
            <Text style={styles.miNombreTxt}>
              {yo?.nombre} {partida.dealer_seat === yo?.seat ? "🃏" : ""}
            </Text>
          </View>

          <View style={{ flexDirection: "row", gap: 6 }}>
            <Text style={styles.miStatBadge}>
              Pediste: <Text style={{ fontWeight: "900", color: "#FFF" }}>{yo?.apuesta ?? "-"}</Text>
            </Text>
            <Text style={styles.miStatBadge}>
              Ganaste: <Text style={{ fontWeight: "900", color: "#FDE68A" }}>{yo?.ganadas ?? 0}</Text>
            </Text>
            <Text style={[styles.miStatBadge, { backgroundColor: C.or, color: "#FFF" }]}>
              {yo?.puntos ?? 0} pts
            </Text>
          </View>
        </View>

        <View style={styles.abanicoContainer}>
          {miMano.map((carta, idx) => {
            const esFaseJugar = partida.estado === "jugando" && esMiTurno && !repartiendo;
            const habilitada =
              esFaseJugar &&
              (!paloSalida || !tengoPaloSalida || carta.p === paloSalida);
            const atenuada = esFaseJugar && !habilitada;

            const centro = (totalCartasMano - 1) / 2;
            const offset = idx - centro;
            const rotacion = `${offset * 2.5}deg`;
            const elevacionY = Math.abs(offset) * 1.8 - (habilitada ? 10 : 0);

            const inicio = Math.min(0.6, idx * 0.08);
            const fin = Math.min(1, inicio + 0.4);

            const animTranslateY = repartoAnim.interpolate({
              inputRange: [0, inicio, fin, 1],
              outputRange: [-160, -160, elevacionY, elevacionY],
            });
            const animTranslateX = repartoAnim.interpolate({
              inputRange: [0, inicio, fin, 1],
              outputRange: [-110, -110, 0, 0],
            });
            const animScale = repartoAnim.interpolate({
              inputRange: [0, inicio, fin, 1],
              outputRange: [0.45, 0.45, 1, 1],
            });
            const animOpacity = repartoAnim.interpolate({
              inputRange: [0, inicio, Math.min(1, inicio + 0.15), 1],
              outputRange: [0, 0, 1, 1],
            });

            return (
              <Animated.View
                key={`${partida.ronda_idx}-${carta.p}-${carta.v}-${idx}`}
                style={{
                  marginLeft: idx === 0 ? 0 : -(anchoCarta - pasoSolapado),
                  zIndex: idx + 1,
                  opacity: animOpacity,
                  transform: [
                    { translateX: animTranslateX },
                    { translateY: animTranslateY },
                    { scale: animScale },
                    { rotate: rotacion },
                  ],
                }}
              >
                <Naipe
                  carta={carta}
                  habilitada={habilitada}
                  atenuada={atenuada}
                  size="lg"
                  onPress={(c) =>
                    ejecutarAccion({
                      p_accion: "jugar_carta",
                      p_partida_id: partida.id,
                      p_carta: c,
                    })
                  }
                />
              </Animated.View>
            );
          })}
        </View>
      </View>

      {/* 6. MODAL DE TABLA DE POSICIONES Y APUESTAS POR RONDA */}
      <Modal
        transparent
        animationType="fade"
        visible={verTabla}
        onRequestClose={() => setVerTabla(false)}
      >
        <Pressable
          onPress={() => setVerTabla(false)}
          style={styles.modalBackdrop}
        >
          <Pressable onPress={(e) => e.stopPropagation()} style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>📊 TABLA DE LA PARTIDA</Text>
              <Pressable onPress={() => setVerTabla(false)} style={styles.modalCloseBtn}>
                <Text style={{ color: "#FFF", fontWeight: "900", fontSize: 13 }}>✕</Text>
              </Pressable>
            </View>

            <ScrollView style={{ maxHeight: 420 }}>
              <Text style={styles.tablaSubtitulo}>
                Ronda actual (#{partida.ronda_idx + 1} · {partida.cartas_ronda}{" "}
                {partida.cartas_ronda === 1 ? "carta" : "cartas"})
              </Text>

              <View style={styles.tablaHeaderRow}>
                <Text style={[styles.thCell, { flex: 2, textAlign: "left" }]}>Jugador</Text>
                <Text style={styles.thCell}>Pidió</Text>
                <Text style={styles.thCell}>Ganó</Text>
                <Text style={styles.thCell}>Total</Text>
              </View>

              {[...jugadores]
                .sort((a, b) => b.puntos - a.puntos)
                .map((j) => (
                  <View key={j.id} style={styles.tablaDataRow}>
                    <Text style={[styles.tdCell, { flex: 2, textAlign: "left", fontWeight: "800" }]}>
                      {j.nombre} {j.seat === partida.dealer_seat ? "🃏" : ""}
                    </Text>
                    <Text style={styles.tdCell}>{j.apuesta ?? "-"}</Text>
                    <Text style={styles.tdCell}>{j.ganadas}</Text>
                    <Text style={[styles.tdCell, { color: "#FDE68A", fontWeight: "900" }]}>
                      {j.puntos}
                    </Text>
                  </View>
                ))}

              {partida.ultima_ronda && (
                <View style={{ marginTop: 18 }}>
                  <Text style={styles.tablaSubtitulo}>
                    Ronda anterior (#{partida.ultima_ronda.ronda_num} ·{" "}
                    {partida.ultima_ronda.cartas}{" "}
                    {partida.ultima_ronda.cartas === 1 ? "carta" : "cartas"})
                  </Text>

                  <View style={styles.tablaHeaderRow}>
                    <Text style={[styles.thCell, { flex: 2, textAlign: "left" }]}>Jugador</Text>
                    <Text style={styles.thCell}>Pidió</Text>
                    <Text style={styles.thCell}>Ganó</Text>
                    <Text style={styles.thCell}>Pts</Text>
                  </View>

                  {partida.ultima_ronda.resultados?.map((r, i) => (
                    <View key={i} style={styles.tablaDataRow}>
                      <Text style={[styles.tdCell, { flex: 2, textAlign: "left" }]}>
                        {r.nombre}
                      </Text>
                      <Text style={styles.tdCell}>{r.apuesta}</Text>
                      <Text style={styles.tdCell}>{r.ganadas}</Text>
                      <Text
                        style={[
                          styles.tdCell,
                          {
                            fontWeight: "900",
                            color: r.delta > 0 ? "#4ADE80" : "#F87171",
                          },
                        ]}
                      >
                        {r.delta > 0 ? `+${r.delta}` : r.delta}
                      </Text>
                    </View>
                  ))}
                </View>
              )}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>

      {cargando && (
        <View style={styles.loaderOverlay}>
          <ActivityIndicator size="small" color="#FFF" />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 40 },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  subtitulo: { fontSize: 13, marginBottom: 14 },
  cardTitulo: { fontSize: 15, fontWeight: "800", marginBottom: 8 },
  rowGap: { flexDirection: "row", gap: 10, alignItems: "center" },
  input: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    fontWeight: "800",
  },
  salaItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
    borderTopWidth: 1,
  },
  btnEliminarSala: {
    backgroundColor: "#FEE2E2",
    borderWidth: 1,
    borderColor: "#FCA5A5",
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  jugadorRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    fontWeight: "800",
    fontSize: 11,
  },

  // --- MESA DE JUEGO ---
  mesaRoot: {
    flex: 1,
    backgroundColor: "#072A19",
    justifyContent: "space-between",
  },
  hudTop: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#041B10",
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderBottomWidth: 1.5,
    borderBottomColor: "#164E32",
  },
  hudMesaTag: {
    backgroundColor: "#14532D",
    color: "#86EFAC",
    fontSize: 10,
    fontWeight: "900",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
    overflow: "hidden",
  },
  hudRonda: {
    fontFamily: F.display,
    fontSize: 16,
    color: "#FDE68A",
    letterSpacing: 0.4,
  },
  hudTurno: {
    fontSize: 12,
    fontWeight: "700",
    color: "#E2E8F0",
    marginTop: 2,
  },
  btnTablaMini: {
    backgroundColor: "#14532D",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#FACC15",
  },
  btnEliminarMini: {
    backgroundColor: "#450A0A",
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#DC2626",
  },
  btnSalirMini: {
    backgroundColor: "#0F172A",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#334155",
  },

  // --- CARTEL POST-RONDA ---
  bannerResultado: {
    marginHorizontal: 12,
    marginTop: 8,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.35,
    shadowRadius: 6,
    elevation: 6,
  },
  bannerResultadoTitulo: {
    color: "#FFF",
    fontFamily: F.display,
    fontSize: 18,
    letterSpacing: 0.5,
  },
  bannerResultadoSub: {
    color: "#F8FAFC",
    fontSize: 12,
    fontWeight: "700",
    marginTop: 2,
  },

  // --- RIVALES ---
  rivalesRow: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 10,
    alignItems: "center",
  },
  rivalCard: {
    width: 148,
    backgroundColor: "#0B2418",
    borderRadius: 14,
    padding: 8,
    borderWidth: 1.5,
    borderColor: "#1E4634",
    position: "relative",
  },
  rivalCardTurno: {
    borderColor: "#FACC15",
    backgroundColor: "#133A27",
    shadowColor: "#FACC15",
    shadowOpacity: 0.35,
    shadowRadius: 6,
    elevation: 4,
  },
  rivalTurnoDot: {
    position: "absolute",
    top: -8,
    right: 8,
    backgroundColor: "#FACC15",
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 6,
    zIndex: 5,
  },
  rivalTurnoDotTxt: {
    color: "#0F172A",
    fontSize: 8,
    fontWeight: "900",
  },
  rivalTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 6,
  },
  avatarFallback: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "#334155",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#FACC15",
  },
  rivalNombre: {
    color: "#FFF",
    fontWeight: "800",
    fontSize: 12,
  },
  rivalPuntos: {
    color: "#FDE68A",
    fontWeight: "800",
    fontSize: 11,
  },
  rivalCartasRow: {
    flexDirection: "row",
    alignItems: "center",
    height: 40,
    marginBottom: 4,
  },
  extraCartasTxt: {
    color: "#CBD5E1",
    fontSize: 11,
    fontWeight: "800",
    marginLeft: 4,
  },
  rivalBadges: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  rivalBadge: {
    color: "#CBD5E1",
    fontSize: 10,
    backgroundColor: "#041B10",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
    overflow: "hidden",
  },

  // --- TAPETE CENTRAL ---
  tapeteCentral: {
    flex: 1,
    flexDirection: "row",
    marginHorizontal: 10,
    marginVertical: 4,
    backgroundColor: "#0F462A",
    borderRadius: 26,
    borderWidth: 3,
    borderColor: "#C59B27",
    padding: 12,
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.45,
    shadowRadius: 8,
    elevation: 6,
  },
  zonaTriunfo: {
    alignItems: "center",
    justifyContent: "center",
    paddingRight: 10,
    borderRightWidth: 1,
    borderRightColor: "rgba(250, 204, 21, 0.25)",
    minWidth: 96,
  },
  triunfoPill: {
    backgroundColor: "#041B10",
    borderWidth: 1,
    borderColor: "#FACC15",
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
    alignItems: "center",
    marginBottom: 8,
  },
  triunfoPillLabel: {
    color: "#FDE68A",
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 0.8,
  },
  triunfoPillVal: {
    color: "#FFF",
    fontSize: 10,
    fontWeight: "900",
  },
  mazoStack: {
    flexDirection: "row",
    alignItems: "center",
  },
  sinTriunfoBox: {
    backgroundColor: "#041B10",
    padding: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#F87171",
    alignItems: "center",
  },
  sinTriunfoTitulo: {
    color: "#FCA5A5",
    fontWeight: "900",
    fontSize: 10,
    textAlign: "center",
  },
  sinTriunfoSub: {
    color: "#CBD5E1",
    fontSize: 9,
    textAlign: "center",
    marginTop: 2,
  },
  zonaJugadas: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingLeft: 8,
  },
  paloSalidaPill: {
    backgroundColor: "rgba(4, 27, 16, 0.7)",
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 99,
    marginBottom: 8,
  },
  paloSalidaLabel: {
    color: "#BBF7D0",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 0.4,
  },
  cartasMesaRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    justifyContent: "center",
    alignItems: "center",
    minHeight: 112,
  },
  jugadaItem: {
    alignItems: "center",
    position: "relative",
  },
  coronaBadge: {
    backgroundColor: "#FACC15",
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 6,
    marginBottom: 3,
  },
  coronaTxt: {
    color: "#0F172A",
    fontSize: 8,
    fontWeight: "900",
  },
  jugadaAutorPill: {
    backgroundColor: "rgba(4, 27, 16, 0.85)",
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    marginTop: 4,
  },
  jugadaAutor: {
    color: "#FFF",
    fontSize: 10,
    fontWeight: "900",
    maxWidth: 66,
  },
  ultimaBazaPill: {
    marginTop: 8,
    backgroundColor: "#041B10",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 99,
    borderWidth: 1,
    borderColor: "rgba(167, 243, 208, 0.25)",
  },
  ultimaBazaTxt: {
    color: "#A7F3D0",
    fontSize: 11,
    fontWeight: "700",
  },

  // --- PANEL DE APUESTAS ---
  panelApuestas: {
    backgroundColor: "#0F172A",
    marginHorizontal: 12,
    marginBottom: 6,
    padding: 12,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: "#FACC15",
    shadowColor: "#000",
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 6,
  },
  panelApuestasTitulo: {
    color: "#FDE68A",
    fontWeight: "900",
    fontSize: 13,
    marginBottom: 4,
    textAlign: "center",
  },
  panelApuestasWarn: {
    color: "#FCA5A5",
    fontSize: 11,
    fontWeight: "700",
    textAlign: "center",
    marginBottom: 8,
  },
  apuestasBtnsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    justifyContent: "center",
  },
  apuestaChip: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: "#FACC15",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: "#FEF08A",
  },
  apuestaChipBloqueado: {
    backgroundColor: "#1E293B",
    borderWidth: 1,
    borderColor: "#475569",
  },
  apuestaChipTxt: {
    color: "#0F172A",
    fontSize: 18,
    fontWeight: "900",
  },

  // --- MI ZONA Y ABANICO ---
  miZona: {
    backgroundColor: "#041B10",
    borderTopWidth: 2,
    borderTopColor: "#164E32",
    paddingTop: 10,
    paddingBottom: 16,
    paddingHorizontal: 12,
    position: "relative",
  },
  miZonaActiva: {
    borderTopColor: "#FACC15",
    backgroundColor: "#062315",
  },
  cartelTurnoFlotante: {
    alignSelf: "center",
    backgroundColor: "#FACC15",
    paddingHorizontal: 16,
    paddingVertical: 5,
    borderRadius: 99,
    borderWidth: 2,
    borderColor: "#FFFFFF",
    marginBottom: 8,
    shadowColor: "#FACC15",
    shadowOpacity: 0.5,
    shadowRadius: 6,
    elevation: 5,
  },
  cartelTurnoTxt: {
    color: "#0F172A",
    fontWeight: "900",
    fontSize: 12,
    letterSpacing: 0.4,
  },
  miBarraInfo: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  miNombreTxt: {
    color: "#FFF",
    fontWeight: "900",
    fontSize: 13,
  },
  miStatBadge: {
    color: "#CBD5E1",
    backgroundColor: "#0B2418",
    fontSize: 11,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    overflow: "hidden",
  },
  abanicoContainer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "flex-end",
    height: 124,
    paddingBottom: 4,
  },

  // --- MODAL TABLA ---
  modalBackdrop: {
    flex: 1,
    backgroundColor: "#00000099",
    justifyContent: "center",
    padding: 18,
  },
  modalCard: {
    backgroundColor: "#0F172A",
    borderRadius: 18,
    borderWidth: 2,
    borderColor: "#FACC15",
    padding: 16,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  modalTitle: {
    fontFamily: F.display,
    fontSize: 20,
    color: "#FDE68A",
    letterSpacing: 0.5,
  },
  modalCloseBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "#1E293B",
    alignItems: "center",
    justifyContent: "center",
  },
  tablaSubtitulo: {
    color: "#94A3B8",
    fontSize: 12,
    fontWeight: "800",
    marginBottom: 6,
    textTransform: "uppercase",
  },
  tablaHeaderRow: {
    flexDirection: "row",
    backgroundColor: "#1E293B",
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: 8,
    marginBottom: 4,
  },
  thCell: {
    flex: 1,
    color: "#CBD5E1",
    fontSize: 12,
    fontWeight: "800",
    textAlign: "center",
  },
  tablaDataRow: {
    flexDirection: "row",
    paddingVertical: 7,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#1E293B",
  },
  tdCell: {
    flex: 1,
    color: "#FFF",
    fontSize: 13,
    fontWeight: "600",
    textAlign: "center",
  },

  // --- NAIPES ---
  naipeFrente: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1.5,
    borderColor: "#CBD5E1",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.35,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  naipeGanador: {
    borderColor: "#FACC15",
    borderWidth: 2.5,
    shadowColor: "#FACC15",
    shadowOpacity: 0.75,
    shadowRadius: 8,
    elevation: 8,
  },
  naipeAtenuado: {
    backgroundColor: "#CBD5E1",
    borderColor: "#64748B",
    opacity: 0.72,
  },
  esquinaSup: {
    position: "absolute",
    top: 4,
    left: 5,
    alignItems: "center",
  },
  esquinaInf: {
    position: "absolute",
    bottom: 4,
    right: 5,
    alignItems: "center",
    transform: [{ rotate: "180deg" }],
  },
  esquinaVal: {
    fontWeight: "900",
    lineHeight: 17,
  },
  esquinaPalo: {
    lineHeight: 13,
  },
  naipeDorso: {
    backgroundColor: "#991B1B",
    borderWidth: 1.5,
    borderColor: "#FFF",
    padding: 3,
    shadowColor: "#000",
    shadowOpacity: 0.3,
    shadowRadius: 2,
    elevation: 2,
  },
  naipeDorsoTrama: {
    flex: 1,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: "#FDE68A",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#7F1D1D",
  },
  loaderOverlay: {
    position: "absolute",
    top: 52,
    right: 14,
    backgroundColor: "#0F172A",
    padding: 6,
    borderRadius: 99,
  },
});
