import React, { useEffect, useRef, useState } from "react";
import { View, Text, Image, Modal, Pressable, Animated, Dimensions } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { LinearGradient } from "expo-linear-gradient";
import { C, F } from "./theme";
import { Avatar, Card, daysTo } from "./ui";
import { useApp } from "./ctx";
import { hoy } from "./util";

// Para probar una época en toda la app: "navidad", "anio", "amigo", "patria", "aniversario" o "cumple".
// Dejar en null para detección automática por fecha real.
const PRUEBA = null;
const FUNDACION = 2014; // 29/08/2014

export function getFestivoActivo(members = []) {
  if (PRUEBA) {
    if (PRUEBA === "cumple" && members[0]) return { tipo: "cumple", lista: [members[0]] };
    return { tipo: PRUEBA };
  }
  const d = new Date();
  const m = d.getMonth() + 1;
  const n = d.getDate();

  if (m === 12 && n >= 24 && n <= 25) return { tipo: "navidad" };
  if ((m === 12 && n >= 30) || (m === 1 && n <= 3)) return { tipo: "anio" };
  if (m === 8 && n === 29) return { tipo: "aniversario" };
  if (m === 7 && n === 20) return { tipo: "amigo" };
  if ((m === 5 && n === 25) || (m === 7 && n === 9)) return { tipo: "patria" };

  const cumples = members.filter((x) => daysTo(x.cumple) === 0);
  if (cumples.length > 0) return { tipo: "cumple", lista: cumples };

  return null;
}

const anioFestejo = () => {
  const d = new Date();
  return d.getMonth() === 11 ? d.getFullYear() + 1 : d.getFullYear();
};

// Partículas suaves en segundo plano (nieve, chispas, globos, banderas)
function Lluvia({ emojis, n = 18, sube = false, size = [14, 24], dur = [6000, 11000], opacity = 0.65 }) {
  const { width: W, height: H } = Dimensions.get("window");
  const ps = useRef(
    [...Array(n)].map((_, i) => ({
      v: new Animated.Value(0),
      x: Math.random() * (W - 24),
      s: size[0] + Math.random() * (size[1] - size[0]),
      d: Math.random() * 4500,
      t: dur[0] + Math.random() * (dur[1] - dur[0]),
      e: emojis[i % emojis.length],
      sw: 12 + Math.random() * 24,
    }))
  ).current;

  useEffect(() => {
    const as = ps.map((p) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(p.d),
          Animated.timing(p.v, { toValue: 1, duration: p.t, useNativeDriver: true }),
          Animated.timing(p.v, { toValue: 0, duration: 0, useNativeDriver: true }),
        ])
      )
    );
    as.forEach((a) => a.start());
    return () => as.forEach((a) => a.stop());
  }, []);

  return (
    <View pointerEvents="none" style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, overflow: "hidden", zIndex: 40 }}>
      {ps.map((p, i) => (
        <Animated.Text
          key={i}
          style={{
            position: "absolute",
            left: p.x,
            top: 0,
            fontSize: p.s,
            opacity,
            transform: [
              { translateY: p.v.interpolate({ inputRange: [0, 1], outputRange: sube ? [H + 40, -50] : [-50, H + 40] }) },
              { translateX: p.v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, p.sw, 0] }) },
            ],
          }}
        >
          {p.e}
        </Animated.Text>
      ))}
    </View>
  );
}

// Capa persistente que decora toda la app mientras dura la fiesta (no bloquea toques)
export function AmbienteFestivo() {
  const { members } = useApp();
  const f = getFestivoActivo(members);
  if (!f) return null;

  switch (f.tipo) {
    case "navidad":
      return <Lluvia emojis={["❄️", "❅", "🎅"]} n={22} size={[13, 22]} opacity={0.75} />;
    case "anio":
      return <Lluvia emojis={["✨", "🎆", "🥂"]} n={16} size={[14, 22]} dur={[5500, 9500]} opacity={0.7} />;
    case "aniversario":
      return <Lluvia emojis={["🎈", "🎉", "✨"]} sube n={14} size={[16, 26]} dur={[6500, 11000]} opacity={0.6} />;
    case "amigo":
      return <Lluvia emojis={["🍻", "🔥", "✨"]} sube n={12} size={[15, 22]} dur={[7000, 11500]} opacity={0.55} />;
    case "patria":
      return <Lluvia emojis={["🇦🇷", "☀️"]} n={12} size={[14, 20]} dur={[7000, 11500]} opacity={0.6} />;
    default:
      return null;
  }
}

// Tira decorativa debajo del header principal
export function FranjaFestiva() {
  const { members } = useApp();
  const f = getFestivoActivo(members);
  const blink = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    if (!f) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(blink, { toValue: 1, duration: 750, useNativeDriver: true }),
        Animated.timing(blink, { toValue: 0.45, duration: 750, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [f?.tipo]);

  if (!f) return null;

  const cfg = {
    navidad: { colors: ["#991B1B", "#166534"], txt: "🎄  FELICES FIESTAS  🎅  FELIZ NAVIDAD  🎁" },
    anio: { colors: ["#111827", "#312E81"], txt: `🎆  BIENVENIDO ${anioFestejo()}  🥂  FELIZ AÑO NUEVO  ✨` },
    aniversario: { colors: ["#EA580C", "#D97706"], txt: `🎂  ANIVERSARIO EL GORDO · ${new Date().getFullYear() - FUNDACION} AÑOS  🐂` },
    cumple: { colors: ["#4F46E5", "#7C3AED"], txt: `🎂  HOY CUMPLE ${f.lista?.map((m) => m.apodo.toUpperCase()).join(" & ")}  🎉` },
    amigo: { colors: ["#0284C7", "#EA580C"], txt: "🍻  FELIZ DÍA DEL AMIGO · EL GORDO  🔥" },
    patria: { colors: ["#0284C7", "#38BDF8"], txt: "🇦🇷  VIVA LA PATRIA · DÍA DE ASADO  ☀️" },
  }[f.tipo];

  if (!cfg) return null;

  return (
    <LinearGradient colors={cfg.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ paddingVertical: 5, paddingHorizontal: 12, alignItems: "center" }}>
      <Animated.Text numberOfLines={1} style={{ fontSize: 11, fontWeight: "900", color: "#FFFFFF", letterSpacing: 1.1, opacity: blink }}>
        {cfg.txt}
      </Animated.Text>
    </LinearGradient>
  );
}

// Tarjeta destacada en la pantalla Inicio mientras dura la festividad
export function TarjetaFestivaInicio({ onPressCumple }) {
  const { members } = useApp();
  const f = getFestivoActivo(members);
  if (!f) return null;

  if (f.tipo === "navidad") {
    return (
      <Card bg="#14532D" style={{ borderColor: "#DC2626", borderWidth: 1.5 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <Text style={{ fontSize: 38 }}>🎄</Text>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 11, fontWeight: "900", color: "#FCA5A5", letterSpacing: 1.2 }}>ESPECIAL NAVIDAD 🎅</Text>
            <Text style={{ fontSize: 17, fontWeight: "900", color: "#FFFFFF", marginTop: 1 }}>¡Feliz Navidad, Gordos!</Text>
            <Text style={{ fontSize: 12.5, color: "#DCFCE7", marginTop: 2 }}>Que no falte el vitel toné, el brindis y la buena compañía.</Text>
          </View>
        </View>
      </Card>
    );
  }

  if (f.tipo === "anio") {
    const y = anioFestejo();
    return (
      <Card bg="#111827" style={{ borderColor: "#F59E0B", borderWidth: 1.5 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <Text style={{ fontSize: 38 }}>🎆</Text>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 11, fontWeight: "900", color: "#FBBF24", letterSpacing: 1.2 }}>AÑO NUEVO 🥂</Text>
            <Text style={{ fontSize: 18, fontWeight: "900", color: "#FFFFFF", marginTop: 1 }}>¡Por un gran {y} juntos!</Text>
            <Text style={{ fontSize: 12.5, color: "#CBD5E1", marginTop: 2 }}>Más fútbol, más viajes, más objetivos cumplidos y cero lesiones.</Text>
          </View>
        </View>
      </Card>
    );
  }

  if (f.tipo === "cumple" && f.lista?.length) {
    return (
      <Card bg="#1E1B4B" onPress={onPressCumple} style={{ borderColor: "#818CF8", borderWidth: 1.5 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <Avatar m={f.lista[0]} size={46} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 11, fontWeight: "900", color: "#FBBF24", letterSpacing: 1.2 }}>CUMPLEAÑOS DEL GRUPO 🎂</Text>
            <Text style={{ fontSize: 17, fontWeight: "900", color: "#FFFFFF", marginTop: 1 }}>
              ¡Feliz cumple, {f.lista.map((m) => m.apodo).join(" & ")}!
            </Text>
            <Text style={{ fontSize: 12.5, color: "#C7D2FE", marginTop: 2 }}>Hoy se festeja. Tocá para ver su perfil.</Text>
          </View>
        </View>
      </Card>
    );
  }

  if (f.tipo === "aniversario") {
    const anios = new Date().getFullYear() - FUNDACION;
    return (
      <Card bg="#7C2D12" style={{ borderColor: "#FBBF24", borderWidth: 1.5 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <Text style={{ fontSize: 38 }}>🐂</Text>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 11, fontWeight: "900", color: "#FDE68A", letterSpacing: 1.2 }}>29/08/2014 · ANIVERSARIO</Text>
            <Text style={{ fontSize: 17, fontWeight: "900", color: "#FFFFFF", marginTop: 1 }}>¡El Gordo cumple {anios} años!</Text>
            <Text style={{ fontSize: 12.5, color: "#FED7AA", marginTop: 2 }}>Gracias por tantos años de amistad, asados y anécdotas.</Text>
          </View>
        </View>
      </Card>
    );
  }

  if (f.tipo === "amigo") {
    return (
      <Card bg="#0C4A6E" style={{ borderColor: "#38BDF8", borderWidth: 1.5 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <Text style={{ fontSize: 38 }}>🍻</Text>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 11, fontWeight: "900", color: "#7DD3FC", letterSpacing: 1.2 }}>20 DE JULIO</Text>
            <Text style={{ fontSize: 17, fontWeight: "900", color: "#FFFFFF", marginTop: 1 }}>¡Feliz Día del Amigo!</Text>
            <Text style={{ fontSize: 12.5, color: "#E0F2FE", marginTop: 2 }}>Por la banda de siempre. Vayan organizando la juntada.</Text>
          </View>
        </View>
      </Card>
    );
  }

  if (f.tipo === "patria") {
    return (
      <Card bg="#0369A1" style={{ borderColor: "#FBBF24", borderWidth: 1.5 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <Text style={{ fontSize: 38 }}>🇦🇷</Text>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 11, fontWeight: "900", color: "#FDE047", letterSpacing: 1.2 }}>FECHA PATRIA</Text>
            <Text style={{ fontSize: 17, fontWeight: "900", color: "#FFFFFF", marginTop: 1 }}>¡Viva la Patria!</Text>
            <Text style={{ fontSize: 12.5, color: "#E0F2FE", marginTop: 2 }}>Día ideal para prender el fuego y comer algo criollo.</Text>
          </View>
        </View>
      </Card>
    );
  }

  return null;
}

// --- Modal de pantalla completa la primera vez que se abre en el día ---

function Fuego({ x, y, color, delay }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const a = Animated.loop(Animated.sequence([Animated.delay(delay), Animated.timing(v, { toValue: 1, duration: 1500, useNativeDriver: true }), Animated.delay(500)]));
    a.start();
    return () => a.stop();
  }, []);
  const N = 16, R = 85;
  return (
    <View pointerEvents="none" style={{ position: "absolute", left: x, top: y }}>
      {[...Array(N)].map((_, i) => {
        const a = (i / N) * Math.PI * 2;
        return (
          <Animated.View
            key={i}
            style={{
              position: "absolute",
              width: 7,
              height: 7,
              borderRadius: 4,
              backgroundColor: i % 3 === 0 ? "#fff" : color,
              opacity: v.interpolate({ inputRange: [0, 0.08, 0.75, 1], outputRange: [0, 1, 0.7, 0] }),
              transform: [
                { translateX: v.interpolate({ inputRange: [0, 1], outputRange: [0, Math.cos(a) * R] }) },
                { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, Math.sin(a) * R + 28] }) },
              ],
            }}
          />
        );
      })}
    </View>
  );
}

function Luz({ c, x, y, d }) {
  const v = useRef(new Animated.Value(0.15)).current;
  useEffect(() => {
    const a = Animated.loop(Animated.sequence([Animated.delay(d), Animated.timing(v, { toValue: 1, duration: 450, useNativeDriver: true }), Animated.timing(v, { toValue: 0.15, duration: 450, useNativeDriver: true })]));
    a.start();
    return () => a.stop();
  }, []);
  return <Animated.View style={{ position: "absolute", left: 80 + x, top: 80 + y, width: 11, height: 11, borderRadius: 6, backgroundColor: c, opacity: v }} />;
}

function Rebota({ children }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const a = Animated.loop(Animated.sequence([Animated.timing(v, { toValue: 1, duration: 700, useNativeDriver: true }), Animated.timing(v, { toValue: 0, duration: 700, useNativeDriver: true })]));
    a.start();
    return () => a.stop();
  }, []);
  return <Animated.View style={{ transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -14] }) }, { scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.06] }) }] }}>{children}</Animated.View>;
}

function Entrada({ children }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(v, { toValue: 1, useNativeDriver: true, bounciness: 12 }).start();
  }, []);
  return <Animated.View style={{ alignItems: "center", opacity: v, transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.65, 1] }) }] }}>{children}</Animated.View>;
}

const Fondo = ({ colores, children }) => (
  <LinearGradient colors={colores} style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 24 }}>
    {children}
    <Text style={{ position: "absolute", bottom: 44, color: "#ffffffaa", fontSize: 13, fontWeight: "600" }}>Tocá para continuar</Text>
  </LinearGradient>
);

export default function Festivo({ listo = true }) {
  const { members } = useApp();
  const [estado, setEstado] = useState(null);
  const { width: W, height: H } = Dimensions.get("window");

  useEffect(() => {
    if (!listo) return;
    (async () => {
      const f = getFestivoActivo(members);
      if (!f) return;
      const key = "festivo_" + f.tipo + "_" + hoy();
      if (!PRUEBA && (await AsyncStorage.getItem(key))) return;
      await AsyncStorage.setItem(key, "1");
      setEstado(f);
    })();
  }, [listo, members.length]);

  if (!estado) return null;

  const luces = [["#ff3b3b", -30, -6], ["#ffd84a", 26, -30], ["#4aa3ff", -18, 22], ["#6bff8a", 28, 18], ["#ff7ad9", 0, -46], ["#ffd84a", -38, 40], ["#ff3b3b", 40, 46]];
  const bursts = [[0.2, 0.2, "#ffd84a", 0], [0.78, 0.16, "#ff5c7a", 500], [0.5, 0.3, "#6bd0ff", 1000], [0.25, 0.64, "#9dff7a", 1500], [0.8, 0.56, "#ff9a3d", 300], [0.52, 0.74, "#d98cff", 1100]];

  return (
    <Modal animationType="fade" onRequestClose={() => setEstado(null)}>
      <Pressable style={{ flex: 1 }} onPress={() => setEstado(null)}>
        {estado.tipo === "navidad" ? (
          <Fondo colores={["#06142e", "#0d3a63", "#17563f"]}>
            <Lluvia emojis={["❄️", "❅", "❆"]} n={36} size={[14, 30]} opacity={0.9} />
            <Entrada>
              <Rebota>
                <View style={{ width: 170, height: 170, alignItems: "center", justifyContent: "center" }}>
                  <Text style={{ fontSize: 124 }}>🎄</Text>
                  {luces.map(([c, x, y], i) => <Luz key={i} c={c} x={x} y={y} d={i * 160} />)}
                </View>
              </Rebota>
              <Text style={{ fontFamily: F.display, fontSize: 42, color: "#fff", textAlign: "center", textShadowColor: "#c0182c", textShadowOffset: { width: 3, height: 3 }, textShadowRadius: 0 }}>¡FELIZ NAVIDAD!</Text>
              <Text style={{ color: "#ffffffdd", fontSize: 16, textAlign: "center", marginTop: 10, maxWidth: 300 }}>El Gordo les desea unas lindas fiestas, con familia y amigos.</Text>
              <Text style={{ fontSize: 36, marginTop: 14 }}>🎅  🎁  🥂</Text>
            </Entrada>
          </Fondo>
        ) : estado.tipo === "anio" ? (
          <Fondo colores={["#03030f", "#14103a", "#2d1650"]}>
            {bursts.map(([x, y, c, d], i) => <Fuego key={i} x={W * x} y={H * y} color={c} delay={d} />)}
            <Entrada>
              <Rebota><Text style={{ fontSize: 64 }}>🥂</Text></Rebota>
              <Text style={{ fontFamily: F.display, fontSize: 34, color: "#fff", textAlign: "center" }}>¡FELIZ AÑO NUEVO!</Text>
              <Text style={{ fontFamily: F.display, fontSize: 84, color: "#ffd84a", textShadowColor: "#c97a00", textShadowOffset: { width: 3, height: 3 }, textShadowRadius: 0 }}>{anioFestejo()}</Text>
              <Text style={{ color: "#ffffffdd", fontSize: 16, textAlign: "center", marginTop: 8, maxWidth: 300 }}>Que este año tengamos más asados, goles, viajes y juntadas. 🥩⚽✈️</Text>
            </Entrada>
          </Fondo>
        ) : estado.tipo === "aniversario" ? (
          <Fondo colores={["#ff8a3d", "#ffb84a", "#ffe27a"]}>
            <Lluvia emojis={["🎈", "🎈", "🎉", "🎊"]} sube n={28} size={[26, 50]} dur={[5000, 9000]} opacity={0.9} />
            <Entrada>
              <Rebota><Image source={require("../assets/logo.png")} style={{ width: 130, height: 130, borderRadius: 28, borderWidth: 2, borderColor: "#ffffffaa" }} /></Rebota>
              <Text style={{ fontSize: 52, marginTop: 8 }}>🎂</Text>
              <Text style={{ fontFamily: F.display, fontSize: 30, color: C.ink, textAlign: "center" }}>¡EL GORDO CUMPLE</Text>
              <Text style={{ fontFamily: F.display, fontSize: 92, color: "#c0182c", textShadowColor: "#fff", textShadowOffset: { width: 3, height: 3 }, textShadowRadius: 0 }}>{new Date().getFullYear() - FUNDACION}</Text>
              <Text style={{ fontFamily: F.display, fontSize: 30, color: C.ink }}>AÑOS!</Text>
              <Text style={{ color: C.ink, fontSize: 15, textAlign: "center", marginTop: 8, maxWidth: 300 }}>29/08/2014 · Gracias por tantos asados, goles y viajes.</Text>
            </Entrada>
          </Fondo>
        ) : estado.tipo === "cumple" ? (
          <Fondo colores={["#0F172A", "#1E293B", "#312E81"]}>
            <Entrada>
              <Rebota>
                <View style={{ flexDirection: "row", gap: 12, marginBottom: 14 }}>
                  {(estado.lista || []).map((m) => (
                    <View key={m.id} style={{ borderRadius: 64, borderWidth: 3, borderColor: "#FBBF24", padding: 3 }}>
                      <Avatar m={m} size={110} />
                    </View>
                  ))}
                </View>
              </Rebota>
              <Text style={{ fontSize: 14, fontWeight: "900", color: "#FBBF24", letterSpacing: 2 }}>¡FELIZ CUMPLEAÑOS!</Text>
              <Text style={{ fontFamily: F.display, fontSize: 44, color: "#FFFFFF", textAlign: "center", marginTop: 4 }}>
                {(estado.lista || []).map((m) => m.apodo.toUpperCase()).join(" & ")}
              </Text>
              <Text style={{ color: "#CBD5E1", fontSize: 15, textAlign: "center", marginTop: 10, maxWidth: 300 }}>
                Todo el grupo te desea un muy feliz cumple. ¡Hoy se festeja! 🍻
              </Text>
            </Entrada>
          </Fondo>
        ) : (
          <Fondo colores={estado.tipo === "amigo" ? ["#0C4A6E", "#1E3A8A"] : ["#0284C7", "#38BDF8"]}>
            <Lluvia emojis={estado.tipo === "amigo" ? ["🍻", "🔥", "🎉"] : ["🇦🇷", "☀️", "🥩"]} sube n={22} size={[24, 42]} opacity={0.9} />
            <Entrada>
              <Rebota><Text style={{ fontSize: 84 }}>{estado.tipo === "amigo" ? "🍻" : "🇦🇷"}</Text></Rebota>
              <Text style={{ fontFamily: F.display, fontSize: 40, color: "#FFFFFF", textAlign: "center", marginTop: 8 }}>
                {estado.tipo === "amigo" ? "¡FELIZ DÍA DEL AMIGO!" : "¡VIVA LA PATRIA!"}
              </Text>
              <Text style={{ color: "#E0F2FE", fontSize: 16, textAlign: "center", marginTop: 10, maxWidth: 300 }}>
                {estado.tipo === "amigo" ? "Por todas las juntadas, partidos y viajes de El Gordo." : "Que nunca falte el asado ni la buena compañía."}
              </Text>
            </Entrada>
          </Fondo>
        )}
      </Pressable>
    </Modal>
  );
}
