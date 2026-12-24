import "./src/compat";
import React, { useEffect, useRef, useState } from "react";
import { View, Text, Pressable, Animated, StatusBar, Dimensions, Image, Modal, ScrollView, Alert, AppState, BackHandler, Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useFonts, Anton_400Regular } from "@expo-google-fonts/anton";
import { supabase } from "./src/supabase";
import { Ctx } from "./src/ctx";
import { useLive } from "./src/live";
import Intro from "./src/screens/Intro";
import Inicio from "./src/screens/Inicio";
import Grupo, { Perfil } from "./src/screens/Grupo";
import Objetivos from "./src/screens/Objetivos";
import Juegos from "./src/screens/Juegos";
import Torneos from "./src/screens/Torneos";
import Records from "./src/screens/Records";
import Bazas from "./src/screens/Bazas";
import Gordies from "./src/screens/Gordies";
import Links from "./src/screens/Links";
import Eventos from "./src/screens/Eventos";
import Viajes from "./src/screens/Viajes";
import Futbol from "./src/screens/Futbol";
import Gastos from "./src/screens/Gastos";
import Avisos from "./src/screens/Avisos";
import Predios from "./src/screens/Predios";
import Truco from "./src/screens/Truco";
import Fantasy from "./src/screens/Fantasy";
import Acceso from "./src/screens/Acceso";
import Festivo, { AmbienteFestivo, FranjaFestiva } from "./src/festivos";
import { useAvisos, quitarPush } from "./src/notificaciones";
import { C, F, aplicarTema } from "./src/theme";
import { Avatar, Titulo, Btn, Card, Confetti } from "./src/ui";
import { INSIGNIAS, SECRETA, METAL, Medalla, nivelesDe } from "./src/insignias";
import { tap, exito } from "./src/haptics";

const SECCIONES = [
  { k: "inicio", t: "Inicio", i: "🏠", C: Inicio },
  { k: "grupo", t: "Grupo", i: "👥", C: Grupo },
  { k: "gastos", t: "Gastos", i: "💸", C: Gastos },
  { k: "objetivos", t: "Objetivos", i: "🎯", C: Objetivos },
  { k: "juegos", t: "Juegos", i: "🎮", C: Juegos },
  { k: "torneos", t: "Torneos", i: "🏟️", C: Torneos },
  { k: "futbol", t: "Fútbol", i: "⚽", C: Futbol },
  { k: "fantasy", t: "Fantasy", i: "🏴󠁧󠁢󠁥󠁮󠁧󠁿", C: Fantasy },
  { k: "avisos", t: "Avisos", i: "🔔", C: Avisos },
  { k: "eventos", t: "Eventos", i: "📅", C: Eventos },
  { k: "viajes", t: "Viajes", i: "✈️", C: Viajes },
  { k: "records", t: "Records", i: "🏆", C: Records },
  { k: "predios", t: "Predios", i: "📍", C: Predios },

  { k: "gordies", t: "Les Gordies", i: "🥇", C: Gordies },
  { k: "bazas", t: "Bazas", i: "🎴", C: Bazas },
  { k: "truco", t: "Anotador Truco", i: "🃏", C: Truco },
  { k: "links", t: "Links útiles", i: "🔗", C: Links },
];


const PANEL = Math.min(Dimensions.get("window").width * 0.78, 300);

const Cargando = () => (
  <View style={{ flex: 1, backgroundColor: C.bg, alignItems: "center", justifyContent: "center" }}>
    <Text style={{ fontFamily: F.display, fontSize: 28, color: C.or }}>EL GORDO…</Text>
  </View>
);

function esUrlRecovery(url) {
  if (!url) return false;
  return url.includes("type=recovery") || url.includes("reset-password");
}

function parseAuthUrl(url) {
  if (!url) return {};
  const out = {};
  const q = (url.split("?")[1] || "").split("#")[0];
  const h = url.split("#")[1] || "";
  [q, h].forEach((part) => {
    if (!part) return;
    part.split("&").forEach((kv) => {
      const [k, v] = kv.split("=");
      if (k) out[decodeURIComponent(k)] = decodeURIComponent((v || "").replace(/\+/g, " "));
    });
  });
  return out;
}

function MainApp() {
  const insets = useSafeAreaInsets();
  const [session, setSession] = useState(undefined);
  const [recuperando, setRecuperando] = useState(false);
  const [members, setMembers] = useState([]);
  const [cargado, setCargado] = useState(false);
  const [splash, setSplash] = useState(true);
  const [sec, setSec] = useState("inicio");
  const [abierto, setAbierto] = useState(false);
  const [cuenta, setCuenta] = useState(false);
  const [menu, setMenu] = useState(false);
  const [nuevas, setNuevas] = useState(null);
  const [oscuro, setOscuro] = useState(false);
  const toques = useRef([]);

  const x = useRef(new Animated.Value(0)).current;
  const trans = useRef(new Animated.Value(1)).current;
  const logoSpin = useRef(new Animated.Value(0)).current;
  const uid = session?.user?.id;
  const uidRef = useRef();
  uidRef.current = uid;
  const yoId = members.find((m) => m.user_id === uid)?.id;

  useEffect(() => {
    AsyncStorage.getItem("tema_oscuro").then((v) => {
      const isDark = v === "1";
      aplicarTema(isDark);
      setOscuro(isDark);
    });
  }, []);

  useEffect(() => {
    if (Platform.OS === "web" && typeof window !== "undefined") {
      const href = window.location.href || "";
      if (esUrlRecovery(href)) setRecuperando(true);
    }

    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      if (event === "PASSWORD_RECOVERY") {
        setRecuperando(true);
      } else if (event === "SIGNED_OUT") {
        setRecuperando(false);
      }
    });
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (Platform.OS === "web") return;
    let active = true;
    let sub;

    async function manejarUrl(url) {
      if (!active || !url) return;
      const p = parseAuthUrl(url);
      const esRecovery = esUrlRecovery(url) || p.type === "recovery";

      try {
        if (p.access_token && p.refresh_token) {
          const { error } = await supabase.auth.setSession({
            access_token: p.access_token,
            refresh_token: p.refresh_token,
          });
          if (!error && esRecovery && active) setRecuperando(true);
        } else if (p.code) {
          const { error } = await supabase.auth.exchangeCodeForSession(p.code);
          if (!error && esRecovery && active) setRecuperando(true);
        } else if (esRecovery && active) {
          setRecuperando(true);
        }
      } catch (_) {}
    }

    (async () => {
      try {
        const LK = require("expo-linking");
        const initialUrl = await LK.getInitialURL();
        await manejarUrl(initialUrl);
        sub = LK.addEventListener("url", ({ url }) => manejarUrl(url));
      } catch (_) {}
    })();

    return () => {
      active = false;
      sub?.remove?.();
    };
  }, []);

  const cargarM = async () => {
    if (!uidRef.current) return;
    const { data, error } = await supabase.from("members").select("*").order("apodo");
    if (!error) {
      setMembers(data || []);
      setCargado(true);
    }
  };

  useEffect(() => {
    if (uid) cargarM();
    else {
      setMembers([]);
      setCargado(false);
      setSec("inicio");
    }
  }, [uid]);

  useLive(["members"], cargarM);
  useAvisos(session ? members : [], yoId);

  const revisar = async () => {
    if (!yoId) return;
    const { data } = await supabase.from("insignias_stats").select("*").eq("member_id", yoId).maybeSingle();
    if (!data) return;
    const niv = nivelesDe(data);
    const key = "insignias_" + yoId;
    let prev = null;
    try {
      prev = JSON.parse((await AsyncStorage.getItem(key)) || "null");
    } catch (e) {}
    await AsyncStorage.setItem(key, JSON.stringify(niv));
    if (!prev) return;
    const n = INSIGNIAS.filter((b) => (niv[b.k] || 0) > (prev[b.k] || 0)).map((b) => ({
      k: b.k,
      nombre: b.nombre,
      icono: b.icono,
      nivel: niv[b.k],
    }));
    if (n.length) {
      exito();
      setNuevas(n);
    }
  };

  useEffect(() => {
    if (!yoId) return;
    revisar();
    const sub = AppState.addEventListener("change", (st) => {
      if (st === "active") revisar();
    });
    return () => sub.remove();
  }, [yoId]);

  const mover = (to) => {
    tap();
    setAbierto(to === 1);
    Animated.spring(x, { toValue: to, useNativeDriver: true, friction: 9, tension: 65 }).start();
  };

  useEffect(() => {
    const onBack = () => {
      if (abierto) {
        mover(0);
        return true;
      }
      if (sec !== "inicio") {
        setSec("inicio");
        return true;
      }
      return false;
    };
    const sub = BackHandler.addEventListener("hardwareBackPress", onBack);
    return () => sub.remove();
  }, [abierto, sec]);

  useEffect(() => {
    trans.setValue(0);
    Animated.spring(trans, { toValue: 1, useNativeDriver: true, friction: 9, tension: 75 }).start();
  }, [sec]);

  const toggleOscuro = async () => {
    tap();
    const next = !oscuro;
    aplicarTema(next);
    setOscuro(next);
    await AsyncStorage.setItem("tema_oscuro", next ? "1" : "0");
  };

  if (splash) {
    return (
      <>
        <StatusBar barStyle="light-content" backgroundColor="#0F172A" />
        <Intro onTerminado={() => setSplash(false)} />
      </>
    );
  }

  if (session === undefined) return null;

  const cerrar = () =>
    Alert.alert("¿Cerrar sesión?", "Vas a tener que volver a entrar con tu email y contraseña.", [
      { text: "Cancelar" },
      {
        text: "Cerrar sesión",
        style: "destructive",
        onPress: async () => {
          setCuenta(false);
          setRecuperando(false);
          mover(0);
          await quitarPush();
          await supabase.auth.signOut();
        },
      },
    ]);

  if (!session) {
    return (
      <>
        <StatusBar barStyle={oscuro ? "light-content" : "dark-content"} />
        <Acceso paso={recuperando ? "recuperar" : "login"} onListo={() => setRecuperando(false)} onSalir={() => setRecuperando(false)} />
      </>
    );
  }

  if (recuperando) {
    return (
      <>
        <StatusBar barStyle={oscuro ? "light-content" : "dark-content"} />
        <Acceso
          paso="recuperar"
          onListo={() => {
            setRecuperando(false);
            cargarM();
          }}
          onSalir={async () => {
            setRecuperando(false);
            await supabase.auth.signOut();
          }}
        />
      </>
    );
  }

  const yo = members.find((m) => m.user_id === uid) || null;
  if (!yo) {
    return cargado ? (
      <>
        <StatusBar barStyle={oscuro ? "light-content" : "dark-content"} />
        <Acceso paso="miembro" onListo={cargarM} onSalir={async () => await supabase.auth.signOut()} />
      </>
    ) : (
      <Cargando />
    );
  }

  const soltar = () =>
    Alert.alert(`¿No sos ${yo.apodo}?`, "Se desvincula tu cuenta de este integrante y vas a elegir otro.", [
      { text: "Cancelar" },
      {
        text: "Sí, cambiar",
        onPress: async () => {
          const { error } = await supabase.rpc("soltar_miembro");
          if (error) Alert.alert("No se pudo", error.message);
          else {
            setCuenta(false);
            cargarM();
          }
        },
      },
    ]);

  const toque = (w) => {
    tap();
    if (w === "L") {
      Animated.sequence([
        Animated.timing(logoSpin, { toValue: 1, duration: 110, useNativeDriver: true }),
        Animated.spring(logoSpin, { toValue: 0, friction: 5, tension: 80, useNativeDriver: true }),
      ]).start();
    }
    const t = Date.now();
    toques.current = [...toques.current.filter((item) => t - item.t < 15000), { w, t }].slice(-9);
    if (toques.current.map((item) => item.w).join("") === "LLLTTTLLL") {
      toques.current = [];
      supabase.rpc("obtener_secreta", { p_clave: "toro" }).then(({ data }) => {
        if (data === true) {
          exito();
          setNuevas([{ ...SECRETA }]);
        }
      });
    }
  };

  const actual = SECCIONES.find((s) => s.k === sec) || SECCIONES[0];
  const PantallaActiva = actual.C;

  return (
    <Ctx.Provider value={{ yo, members, session, oscuro, toggleOscuro, recargar: cargarM, cerrarSesion: cerrar, soltarMiembro: soltar }}>
      <SafeAreaView style={{ flex: 1, backgroundColor: C.card }} edges={["top"]}>
        <StatusBar barStyle={oscuro ? "light-content" : "dark-content"} backgroundColor={C.card} />

        <Animated.View
          style={{
            flex: 1,
            transform: [
              { scale: x.interpolate({ inputRange: [0, 1], outputRange: [1, 0.96] }) },
              { translateX: x.interpolate({ inputRange: [0, 1], outputRange: [0, 14] }) },
            ],
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              paddingHorizontal: 14,
              paddingVertical: 10,
              gap: 12,
              backgroundColor: C.card,
              borderBottomWidth: 1,
              borderBottomColor: C.ln,
            }}
          >
            <Pressable
              onPress={() => mover(1)}
              hitSlop={12}
              style={{
                width: 38,
                height: 38,
                borderRadius: 11,
                backgroundColor: C.soft,
                borderWidth: 1,
                borderColor: C.ln,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text style={{ color: C.ink, fontSize: 19, fontWeight: "700" }}>☰</Text>
            </Pressable>

            <Pressable onPress={() => toque("L")}>
              <Animated.Image
                source={require("./assets/logo.png")}
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 10,
                  transform: [
                    { rotate: logoSpin.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "-12deg"] }) },
                    { scale: logoSpin.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] }) },
                  ],
                }}
              />
            </Pressable>

            <View style={{ flex: 1 }}>
              <Pressable onPress={() => toque("T")}>
                <Text style={{ fontFamily: F.display, fontSize: 21, color: C.ink, letterSpacing: 0.3 }}>EL GORDO</Text>
              </Pressable>
              <Animated.Text
                style={{
                  color: C.mut,
                  fontSize: 12,
                  fontWeight: "600",
                  marginTop: -2,
                  opacity: trans,
                  transform: [{ translateY: trans.interpolate({ inputRange: [0, 1], outputRange: [4, 0] }) }],
                }}
              >
                {actual.t}
              </Animated.Text>
            </View>

            {sec !== "inicio" && (
              <Pressable
                onPress={() => {
                  tap();
                  setSec("inicio");
                }}
                hitSlop={8}
                style={{
                  paddingHorizontal: 10,
                  paddingVertical: 6,
                  borderRadius: 10,
                  backgroundColor: C.soft,
                  borderWidth: 1,
                  borderColor: C.ln,
                }}
              >
                <Text style={{ fontSize: 12, fontWeight: "700", color: C.ink }}>Inicio</Text>
              </Pressable>
            )}

            <Pressable
              onPress={() => {
                tap();
                setMenu(true);
              }}
              hitSlop={8}
            >
              <Avatar m={yo} size={38} />
            </Pressable>
          </View>

          <FranjaFestiva />

          <Animated.View
            style={{
              flex: 1,
              backgroundColor: C.bg,
              opacity: trans,
              transform: [{ translateY: trans.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }],
            }}
          >
            <PantallaActiva onNav={setSec} />
          </Animated.View>
        </Animated.View>

        <Animated.View
          pointerEvents={abierto ? "auto" : "none"}
          style={{
            position: "absolute",
            top: 0,
            bottom: 0,
            left: 0,
            right: 0,
            backgroundColor: "#0F172A",
            opacity: x.interpolate({ inputRange: [0, 1], outputRange: [0, 0.45] }),
          }}
        >
          <Pressable style={{ flex: 1 }} onPress={() => mover(0)} />
        </Animated.View>

        <Animated.View
          style={{
            position: "absolute",
            top: 0,
            bottom: 0,
            left: 0,
            width: PANEL,
            backgroundColor: C.card,
            borderRightWidth: 1,
            borderRightColor: C.ln,
            paddingTop: Math.max(insets.top + 12, 36),
            transform: [{ translateX: x.interpolate({ inputRange: [0, 1], outputRange: [-PANEL - 6, 0] }) }],
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 18, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: C.ln, marginBottom: 6 }}>
            <Image source={require("./assets/logo.png")} style={{ width: 36, height: 36, borderRadius: 10 }} />
            <View>
              <Text style={{ fontFamily: F.display, fontSize: 20, color: C.ink }}>EL GORDO</Text>
              <Text style={{ fontSize: 12, color: C.mut }}>Menú principal</Text>
            </View>
          </View>

          <ScrollView contentContainerStyle={{ paddingHorizontal: 10, paddingBottom: Math.max(insets.bottom + 24, 32) }}>
            {SECCIONES.map((s, idx) => {
              const active = s.k === sec;
              return (
                <Animated.View
                  key={s.k}
                  style={{
                    opacity: x.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 0.4, 1] }),
                    transform: [
                      {
                        translateX: x.interpolate({
                          inputRange: [0, 1],
                          outputRange: [-12 - Math.min(idx, 6) * 4, 0],
                        }),
                      },
                    ],
                  }}
                >
                  <Pressable
                    onPress={() => {
                      setSec(s.k);
                      mover(0);
                    }}
                    style={{
                      flexDirection: "row",
                      gap: 12,
                      alignItems: "center",
                      paddingVertical: 11,
                      paddingHorizontal: 14,
                      borderRadius: 12,
                      marginBottom: 2,
                      backgroundColor: active ? C.accentSoft : "transparent",
                    }}
                  >
                    <Text style={{ fontSize: 19 }}>{s.i}</Text>
                    <Text style={{ fontSize: 15, fontWeight: active ? "800" : "600", color: active ? C.or : C.ink }}>{s.t}</Text>
                  </Pressable>
                </Animated.View>
              );
            })}
          </ScrollView>
        </Animated.View>
      </SafeAreaView>

      {cuenta && <Perfil m={yo} esMio editarYa onClose={() => setCuenta(false)} onSaved={() => cargarM()} />}

      <Modal transparent animationType="fade" visible={menu} onRequestClose={() => setMenu(false)}>
        <Pressable
          onPress={() => setMenu(false)}
          style={{
            flex: 1,
            backgroundColor: "#0F172A66",
            alignItems: "flex-end",
            paddingTop: Math.max(insets.top, 24) + 58,
            paddingRight: 14,
          }}
        >
          <View style={{ width: 256 }}>
            <Card>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 14 }}>
                <Avatar m={yo} size={42} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: "800", fontSize: 16, color: C.ink }}>{yo.apodo}</Text>
                  <Text numberOfLines={1} style={{ color: C.mut, fontSize: 12 }}>
                    {session.user.email}
                  </Text>
                </View>
              </View>
              <Btn
                title="Editar perfil"
                onPress={() => {
                  setMenu(false);
                  setCuenta(true);
                }}
              />
              <View style={{ height: 8 }} />
              <Btn
                secondary
                title={oscuro ? "☀️ Modo claro" : "🌙 Modo oscuro"}
                onPress={toggleOscuro}
              />
              <View style={{ height: 8 }} />
              <Btn
                secondary
                title="Cerrar sesión"
                onPress={() => {
                  setMenu(false);
                  setTimeout(cerrar, 250);
                }}
              />
              <View style={{ height: 8 }} />
              <Btn
                secondary
                title="No soy este integrante"
                onPress={() => {
                  setMenu(false);
                  setTimeout(soltar, 250);
                }}
              />
            </Card>
          </View>
        </Pressable>
      </Modal>

      <Modal transparent animationType="fade" visible={!!nuevas} onRequestClose={() => setNuevas(null)}>
        <View style={{ flex: 1, backgroundColor: "#0F172A99", justifyContent: "center", padding: 24 }}>
          <Card>
            <View style={{ alignItems: "center" }}>
              <Titulo size={24}>{nuevas && nuevas.length > 1 ? "¡Nuevas insignias!" : "¡Nueva insignia!"}</Titulo>
              {(nuevas || []).map((b) => (
                <View key={b.k} style={{ alignItems: "center", marginVertical: 10 }}>
                  <Medalla icono={b.icono} nivel={b.nivel} size={100} />
                  <Text style={{ fontWeight: "800", fontSize: 18, marginTop: 10, color: C.ink }}>{b.nombre}</Text>
                  <Text style={{ color: C.or, fontWeight: "700" }}>
                    {METAL[b.nivel].e} {METAL[b.nivel].n}
                  </Text>
                </View>
              ))}
              <View style={{ alignSelf: "stretch", marginTop: 8 }}>
                <Btn title="¡Genial!" onPress={() => setNuevas(null)} />
              </View>
            </View>
          </Card>
          <Confetti show={!!nuevas} onEnd={() => {}} />
        </View>
      </Modal>

      <AmbienteFestivo />
      <Festivo listo={!splash} />
    </Ctx.Provider>
  );
}

export default function App() {
  const [fuenteOk, fuenteError] = useFonts({ Anton_400Regular });
  if (!fuenteOk && !fuenteError) return null;
  return (
    <SafeAreaProvider>
      <MainApp />
    </SafeAreaProvider>
  );
}
