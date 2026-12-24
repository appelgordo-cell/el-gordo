import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  Image,
  Pressable,
  Animated,
  Modal,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Easing,
  StyleSheet,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { C } from "./theme";

const IS_WEB = Platform.OS === "web";
const USE_NATIVE_DRIVER = !IS_WEB;

export function daysTo(b) {
  if (!b || typeof b !== "string") return null;
  const parts = b.split("-").map(Number);
  if (parts.length < 3 || isNaN(parts[1]) || isNaN(parts[2])) return null;
  const t = new Date();
  t.setHours(0, 0, 0, 0);
  let x = new Date(t.getFullYear(), parts[1] - 1, parts[2]);
  if (x < t) x = new Date(t.getFullYear() + 1, parts[1] - 1, parts[2]);
  return Math.round((x - t) / 864e5);
}

export const Titulo = ({ children, size = 24, mb = 12, color }) => (
  <Text
    style={{
      fontSize: size,
      fontWeight: "900",
      color: color || C.ink,
      letterSpacing: -0.5,
      marginBottom: mb,
    }}
  >
    {children}
  </Text>
);

export function Avatar({ m, size = 48 }) {
  if (!m) return null;
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: 1.5,
        borderColor: C.ln,
        overflow: "hidden",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: C.accentSoft,
      }}
    >
      {m.foto_url ? (
        <Image source={{ uri: m.foto_url }} style={{ width: "100%", height: "100%" }} />
      ) : (
        <LinearGradient
          colors={["#FBBF24", C.or]}
          style={{ width: "100%", height: "100%", alignItems: "center", justifyContent: "center" }}
        >
          <Text style={{ fontWeight: "900", fontSize: size * 0.42, color: "#FFFFFF" }}>
            {(m.apodo || "?")[0].toUpperCase()}
          </Text>
        </LinearGradient>
      )}
    </View>
  );
}

export function Card({ children, onPress, style, bg, noPad = false }) {
  const s = useRef(new Animated.Value(1)).current;
  const to = (v) =>
    Animated.spring(s, {
      toValue: v,
      useNativeDriver: USE_NATIVE_DRIVER,
      speed: 45,
      bounciness: 5,
    }).start();
  const flat = StyleSheet.flatten(style) || {};
  const { marginBottom = 12, marginTop, marginHorizontal, flex, ...innerStyle } = flat;

  return (
    <Animated.View style={{ marginBottom, marginTop, marginHorizontal, flex, transform: [{ scale: s }] }}>
      <Pressable
        disabled={!onPress}
        onPress={onPress}
        onPressIn={() => to(0.975)}
        onPressOut={() => to(1)}
        style={[
          {
            backgroundColor: bg || C.card,
            borderWidth: 1,
            borderColor: C.ln,
            borderRadius: 16,
            padding: noPad ? 0 : 14,
            shadowColor: "#0F172A",
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: C.dark ? 0.25 : 0.05,
            shadowRadius: 8,
            elevation: 2,
          },
          innerStyle,
        ]}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
}

export function Btn({ title, onPress, secondary, small, disabled, loading, danger }) {
  const s = useRef(new Animated.Value(1)).current;
  const isOff = disabled || loading;
  const to = (v) => {
    if (!isOff) {
      Animated.spring(s, {
        toValue: v,
        useNativeDriver: USE_NATIVE_DRIVER,
        speed: 50,
        bounciness: 6,
      }).start();
    }
  };

  const pad = {
    paddingVertical: small ? 8 : 13,
    paddingHorizontal: small ? 14 : 18,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
  };

  const bg = secondary ? (danger ? (C.dark ? "#2A1215" : "#FEF2F2") : C.card) : danger ? C.err : C.or;
  const txtColor = secondary ? (danger ? C.err : C.ink) : "#FFFFFF";

  const content = loading ? (
    <ActivityIndicator size="small" color={txtColor} />
  ) : (
    <Text style={{ fontWeight: "700", color: txtColor, fontSize: small ? 13 : 15 }}>{title}</Text>
  );

  return (
    <Animated.View style={{ transform: [{ scale: s }], opacity: isOff ? 0.55 : 1 }}>
      <Pressable
        disabled={isOff}
        onPress={onPress}
        onPressIn={() => to(0.95)}
        onPressOut={() => to(1)}
        style={{
          backgroundColor: bg,
          borderWidth: secondary ? 1 : 0,
          borderColor: danger ? (C.dark ? "#7F1D1D" : "#FECACA") : C.ln,
          borderRadius: 12,
          overflow: "hidden",
        }}
      >
        <View style={pad}>{content}</View>
      </Pressable>
    </Animated.View>
  );
}

export function Barra({ pct, h = 10 }) {
  const v = useRef(new Animated.Value(0)).current;
  const shine = useRef(new Animated.Value(0)).current;
  const clamped = Math.max(0, Math.min(1, pct || 0));

  useEffect(() => {
    Animated.spring(v, { toValue: clamped, friction: 9, tension: 45, useNativeDriver: false }).start();
  }, [clamped]);

  useEffect(() => {
    if (clamped <= 0) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(1800),
        Animated.timing(shine, {
          toValue: 1,
          duration: 950,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(shine, { toValue: 0, duration: 0, useNativeDriver: USE_NATIVE_DRIVER }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [clamped]);

  return (
    <View style={{ height: h, borderRadius: h / 2, backgroundColor: C.soft, overflow: "hidden" }}>
      <Animated.View
        style={{
          height: "100%",
          borderRadius: h / 2,
          width: v.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] }),
          overflow: "hidden",
        }}
      >
        <LinearGradient colors={["#F59E0B", C.or]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1 }} />
        <Animated.View
          pointerEvents="none"
          style={{
            position: "absolute",
            top: 0,
            bottom: 0,
            width: 50,
            backgroundColor: "rgba(255,255,255,0.35)",
            transform: [
              { skewX: "-20deg" },
              { translateX: shine.interpolate({ inputRange: [0, 1], outputRange: [-60, 260] }) },
            ],
          }}
        />
      </Animated.View>
    </View>
  );
}

export function Appear({ i = 0, children }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(v, {
      toValue: 1,
      delay: Math.min(i, 7) * 45,
      friction: 8,
      tension: 65,
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
  }, []);

  return (
    <Animated.View
      style={{
        opacity: v,
        transform: [
          { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) },
          { scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.97, 1] }) },
        ],
      }}
    >
      {children}
    </Animated.View>
  );
}

export function Pulso({ children, active = true }) {
  const s = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!active) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(s, { toValue: 1.09, duration: 850, easing: Easing.inOut(Easing.ease), useNativeDriver: USE_NATIVE_DRIVER }),
        Animated.timing(s, { toValue: 1, duration: 850, easing: Easing.inOut(Easing.ease), useNativeDriver: USE_NATIVE_DRIVER }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [active]);

  return <Animated.View style={{ transform: [{ scale: s }] }}>{children}</Animated.View>;
}

export function Confetti({ show, onEnd }) {
  const { width: W, height: H } = Dimensions.get("window");
  const ps = useRef(
    [...Array(44)].map(() => ({
      v: new Animated.Value(0),
      x: Math.random() * W,
      dx: Math.random() * 140 - 70,
      d: Math.random() * 600,
      t: 1700 + Math.random() * 1400,
      c: [C.yl, C.or, "#10B981", "#3B82F6", "#F43F5E"][Math.floor(Math.random() * 5)],
    }))
  ).current;

  useEffect(() => {
    if (!show) return;
    ps.forEach((p) => {
      p.v.setValue(0);
      Animated.timing(p.v, {
        toValue: 1,
        duration: p.t,
        delay: p.d,
        useNativeDriver: USE_NATIVE_DRIVER,
      }).start();
    });
    const id = setTimeout(() => onEnd && onEnd(), 3500);
    return () => clearTimeout(id);
  }, [show]);

  if (!show) return null;
  return (
    <View pointerEvents="none" style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, zIndex: 50 }}>
      {ps.map((p, i) => (
        <Animated.View
          key={i}
          style={{
            position: "absolute",
            left: p.x,
            top: -20,
            width: 8,
            height: 14,
            borderRadius: 2,
            backgroundColor: p.c,
            transform: [
              { translateY: p.v.interpolate({ inputRange: [0, 1], outputRange: [0, H + 40] }) },
              { translateX: p.v.interpolate({ inputRange: [0, 1], outputRange: [0, p.dx] }) },
              { rotate: p.v.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "720deg"] }) },
            ],
          }}
        />
      ))}
    </View>
  );
}

export function Pantalla({ titulo, onClose, onBack, onCerrar, children }) {
  const cerrar = onClose || onBack || onCerrar;

  const handleClose = (e) => {
    if (e && typeof e.stopPropagation === "function") {
      e.stopPropagation();
    }
    if (typeof cerrar === "function") {
      cerrar();
    }
  };

  const header = (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 16,
        paddingVertical: 12,
        gap: 12,
        backgroundColor: C.card,
        borderBottomWidth: 1,
        borderBottomColor: C.ln,
        position: "relative",
        zIndex: 100,
      }}
    >
      <Pressable
        onPress={handleClose}
        accessibilityRole="button"
        style={({ pressed }) => ({
          paddingVertical: 8,
          paddingHorizontal: 14,
          backgroundColor: pressed ? C.ln : C.soft,
          borderRadius: 10,
          borderWidth: 1,
          borderColor: C.ln,
          cursor: IS_WEB ? "pointer" : undefined,
        })}
      >
        <Text style={{ fontSize: 14, fontWeight: "700", color: C.ink }}>‹ Volver</Text>
      </Pressable>
      <View style={{ flex: 1 }}>
        <Text numberOfLines={1} style={{ fontSize: 18, fontWeight: "800", color: C.ink }}>
          {titulo}
        </Text>
      </View>
    </View>
  );

  const contenido = (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={["top", "bottom"]}>
      {header}
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        {children}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );

  if (IS_WEB) {
    return (
      <View
        onClick={(e) => {
          const target = e?.target;
          if (target && typeof target.closest === "function" && target.closest('[data-volver-pantalla="true"]')) {
            handleClose(e);
          }
        }}
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: 9999,
          backgroundColor: C.bg,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            paddingHorizontal: 16,
            paddingVertical: 12,
            gap: 12,
            backgroundColor: C.card,
            borderBottomWidth: 1,
            borderBottomColor: C.ln,
            position: "relative",
            zIndex: 100,
          }}
        >
          <button
            type="button"
            data-volver-pantalla="true"
            onClick={handleClose}
            style={{
              padding: "8px 14px",
              backgroundColor: C.soft,
              color: C.ink,
              borderRadius: 10,
              border: `1px solid ${C.ln}`,
              fontSize: 14,
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            ‹ Volver
          </button>
          <View style={{ flex: 1 }}>
            <Text numberOfLines={1} style={{ fontSize: 18, fontWeight: "800", color: C.ink }}>
              {titulo}
            </Text>
          </View>
        </View>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
          {children}
        </KeyboardAvoidingView>
      </View>
    );
  }

  return (
    <Modal visible animationType="slide" transparent={false} onRequestClose={handleClose}>
      {contenido}
    </Modal>
  );
}


export function Contador({ valor, decimales = 0, style }) {
  const target = Number(valor) || 0;
  const v = useRef(new Animated.Value(target)).current;
  const prevRef = useRef(target);
  const [n, setN] = useState(target);

  useEffect(() => {
    if (prevRef.current === target) return;
    prevRef.current = target;
    const id = v.addListener(({ value }) => setN(value));
    Animated.timing(v, { toValue: target, duration: 600, useNativeDriver: false }).start(() => {
      v.removeListener(id);
      setN(target);
    });
    return () => v.removeListener(id);
  }, [target]);

  return <Text style={style}>{n.toFixed(decimales)}</Text>;
}

export function Campana({ size = 26 }) {
  const r = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const t = (to, d) => Animated.timing(r, { toValue: to, duration: d, useNativeDriver: USE_NATIVE_DRIVER });
    const loop = Animated.loop(
      Animated.sequence([t(1, 120), t(-1, 240), t(1, 240), t(0, 120), Animated.delay(2400)])
    );
    loop.start();
    return () => loop.stop();
  }, []);
  return (
    <Animated.Text
      style={{
        fontSize: size,
        transform: [{ rotate: r.interpolate({ inputRange: [-1, 1], outputRange: ["-16deg", "16deg"] }) }],
      }}
    >
      🔔
    </Animated.Text>
  );
}

export function SeccionBanner({ source, badge, subtitulo, right }) {
  return (
    <View
      style={{
        width: "100%",
        maxWidth: 560,
        alignSelf: "center",
        aspectRatio: 16 / 9,
        borderRadius: 18,
        overflow: "hidden",
        marginBottom: 14,
        borderWidth: 2,
        borderColor: C.ink,
        backgroundColor: "#0F172A",
        position: "relative",
      }}
    >
      <Image source={source} resizeMode="cover" style={{ width: "100%", height: "100%" }} />

      {badge ? (
        <View
          style={{
            position: "absolute",
            top: 10,
            left: 10,
            backgroundColor: "rgba(15, 23, 42, 0.85)",
            paddingHorizontal: 10,
            paddingVertical: 4,
            borderRadius: 8,
            borderWidth: 1,
            borderColor: "#FACC15",
          }}
        >
          <Text style={{ color: "#FDE68A", fontWeight: "900", fontSize: 11 }}>{badge}</Text>
        </View>
      ) : null}

      {right ? <View style={{ position: "absolute", top: 10, right: 10 }}>{right}</View> : null}

      {subtitulo ? (
        <View
          style={{
            position: "absolute",
            bottom: 0,
            left: 0,
            right: 0,
            backgroundColor: "rgba(15, 23, 42, 0.78)",
            paddingHorizontal: 12,
            paddingVertical: 6,
          }}
        >
          <Text style={{ color: "#F8FAFC", fontSize: 12, fontWeight: "700" }} numberOfLines={1}>
            {subtitulo}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
