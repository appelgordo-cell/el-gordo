import React, { useMemo, useState } from "react";
import { View, Text, ScrollView, Alert, Pressable, Platform } from "react-native";
import { C, F } from "../theme";
import { Pantalla, SeccionBanner } from "../ui";
import { tap, exito } from "../haptics";

const META = 30;
const BUENAS = 15;
const IS_WEB = Platform.OS === "web";

function Fosforo({
  length,
  angle = 0,
  style,
  thickness = 4.5,
  headColor = "#dc2626",
  stickColor = "#f59e0b",
}) {
  return (
    <View
      pointerEvents="none"
      style={[
        {
          position: "absolute",
          width: length,
          height: thickness + 8,
          justifyContent: "center",
          transform: [{ rotate: `${angle}deg` }],
        },
        style,
      ]}
    >
      <View
        style={{
          width: "100%",
          height: thickness,
          borderRadius: thickness,
          backgroundColor: stickColor,
        }}
      />
      <View
        style={{
          position: "absolute",
          right: -2,
          width: 9,
          height: 9,
          borderRadius: 9,
          backgroundColor: headColor,
        }}
      />
    </View>
  );
}

function CajaFosforos({ count, size = 62 }) {
  const n = Math.max(0, Math.min(5, Number(count) || 0));
  const pad = 5;
  const g = 4.5;
  const sideLen = size - pad * 2;
  const diagLen = Math.hypot(sideLen - g, sideLen - g);

  if (n === 0) return null;

  return (
    <View style={{ width: size, height: size, position: "relative" }}>
      {n >= 1 && (
        <Fosforo
          length={sideLen}
          angle={0}
          thickness={g}
          style={{ top: pad - 4, left: pad }}
        />
      )}
      {n >= 2 && (
        <Fosforo
          length={sideLen}
          angle={90}
          thickness={g}
          style={{
            top: size / 2 - 4,
            left: size - pad - sideLen / 2 - g / 2,
          }}
        />
      )}
      {n >= 3 && (
        <Fosforo
          length={sideLen}
          angle={180}
          thickness={g}
          style={{
            top: size - pad - 4,
            left: pad,
          }}
        />
      )}
      {n >= 4 && (
        <Fosforo
          length={sideLen}
          angle={-90}
          thickness={g}
          style={{
            top: size / 2 - 4,
            left: pad - sideLen / 2 + g / 2,
          }}
        />
      )}
      {n >= 5 && (
        <Fosforo
          length={diagLen}
          angle={-45}
          thickness={g}
          style={{
            top: size / 2 - 4,
            left: size / 2 - diagLen / 2,
          }}
        />
      )}
    </View>
  );
}

function MitadTablero({ label, puntosMitad, size = 58 }) {
  const safe = Math.max(0, Math.min(15, Number(puntosMitad) || 0));
  const cajas = useMemo(() => {
    const out = [];
    let rest = safe;
    for (let i = 0; i < 3; i++) {
      const n = Math.max(0, Math.min(5, rest));
      out.push(n);
      rest -= n;
    }
    return out;
  }, [safe]);

  return (
    <View
      style={{
        flex: 1,
        minHeight: 228,
        alignItems: "center",
        justifyContent: "flex-start",
        paddingTop: 8,
        paddingBottom: 12,
        paddingHorizontal: 6,
        gap: 10,
      }}
    >
      <Text
        style={{
          fontSize: 10,
          fontWeight: "900",
          letterSpacing: 1.2,
          color: C.mut,
        }}
      >
        {label}
      </Text>

      {safe === 0 ? (
        <Text style={{ color: C.mut, fontSize: 12, opacity: 0.65, marginTop: 6 }}>
          —
        </Text>
      ) : (
        cajas.map((n, idx) => <CajaFosforos key={idx} count={n} size={size} />)
      )}
    </View>
  );
}

function ColumnaEquipo({ titulo, puntos, onSumar, onRestar }) {
  const safe = Math.max(0, Math.min(META, Number(puntos) || 0));
  const malas = Math.min(BUENAS, safe);
  const buenas = Math.max(0, safe - BUENAS);

  return (
    <View style={{ flex: 1 }}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "baseline",
          justifyContent: "space-between",
          paddingHorizontal: 14,
          paddingVertical: 10,
          backgroundColor: C.soft,
          borderBottomWidth: 1,
          borderBottomColor: C.ln,
        }}
      >
        <Text
          style={{
            fontWeight: "900",
            fontSize: 15,
            color: C.or,
            letterSpacing: 0.8,
          }}
        >
          {titulo}
        </Text>
        <Text
          style={{
            fontFamily: F.display,
            fontSize: 28,
            color: C.ink,
            lineHeight: 30,
          }}
        >
          {safe}
        </Text>
      </View>

      <MitadTablero label="MALAS" puntosMitad={malas} size={58} />

      <View
        style={{
          height: 1.5,
          backgroundColor: C.ln,
          marginHorizontal: 10,
        }}
      />

      <MitadTablero label="BUENAS" puntosMitad={buenas} size={58} />

      <View
        style={{
          flexDirection: "row",
          borderTopWidth: 1.5,
          borderTopColor: C.ln,
        }}
      >
        <Pressable
          onPress={onRestar}
          disabled={safe <= 0}
          style={({ pressed }) => ({
            flex: 1,
            height: 50,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: pressed ? C.soft : "#fff",
            borderRightWidth: 1,
            borderRightColor: C.ln,
            opacity: safe <= 0 ? 0.35 : 1,
            cursor: IS_WEB ? "pointer" : undefined,
          })}
        >
          <Text style={{ fontSize: 26, fontWeight: "900", color: C.ink }}>−</Text>
        </Pressable>

        <Pressable
          onPress={onSumar}
          disabled={safe >= META}
          style={({ pressed }) => ({
            flex: 1,
            height: 50,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: pressed ? C.or : C.yl,
            opacity: safe >= META ? 0.35 : 1,
            cursor: IS_WEB ? "pointer" : undefined,
          })}
        >
          <Text style={{ fontSize: 26, fontWeight: "900", color: C.ink }}>+</Text>
        </Pressable>
      </View>
    </View>
  );
}

export default function Truco({ onClose }) {
  const [puntos, setPuntos] = useState({ nosotros: 0, ellos: 0 });

  const sumar = (equipo, delta) => {
    tap();
    setPuntos((prev) => {
      const nextVal = Math.max(0, Math.min(META, prev[equipo] + delta));
      const next = { ...prev, [equipo]: nextVal };
      if (nextVal >= META && delta > 0) {
        exito();
        Alert.alert(
          "¡Partido terminado!",
          `Ganaron ${equipo === "nosotros" ? "NOS" : "ELLOS"} (${next.nosotros} - ${next.ellos}).`
        );
      }
      return next;
    });
  };

  const nuevaPartida = () => {
    Alert.alert("¿Nueva partida?", "Se reinicia el marcador de ambos equipos.", [
      { text: "Cancelar" },
      {
        text: "Aceptar",
        style: "destructive",
        onPress: () => {
          tap();
          setPuntos({ nosotros: 0, ellos: 0 });
        },
      },
    ]);
  };

  return (
    <Pantalla
      titulo="CONTADOR DE TRUCO"
      onClose={onClose}
      onBack={onClose}
      onCerrar={onClose}
    >
      <ScrollView
        contentContainerStyle={{
          padding: 16,
          paddingBottom: 48,
          maxWidth: 680,
          width: "100%",
          alignSelf: "center",
        }}
      >
        <View style={{ borderRadius: 16, overflow: "hidden", marginBottom: 14 }}>
          <SeccionBanner source={require("../../assets/banners/truco.jpeg")} />
        </View>

        <View
          style={{
            flexDirection: "row",
            borderWidth: 1.5,
            borderColor: C.ink,
            borderRadius: 20,
            overflow: "hidden",
            backgroundColor: "#fff",
            shadowColor: "#000",
            shadowOffset: { width: 0, height: 6 },
            shadowOpacity: 0.08,
            shadowRadius: 14,
            elevation: 4,
          }}
        >
          <ColumnaEquipo
            titulo="NOS"
            puntos={puntos.nosotros}
            onRestar={() => sumar("nosotros", -1)}
            onSumar={() => sumar("nosotros", 1)}
          />

          <View style={{ width: 1.5, backgroundColor: C.ln }} />

          <ColumnaEquipo
            titulo="ELLOS"
            puntos={puntos.ellos}
            onRestar={() => sumar("ellos", -1)}
            onSumar={() => sumar("ellos", 1)}
          />
        </View>

        <Pressable
          onPress={nuevaPartida}
          style={({ pressed }) => ({
            marginTop: 16,
            height: 50,
            borderRadius: 16,
            backgroundColor: pressed ? "#9a3412" : C.or,
            alignItems: "center",
            justifyContent: "center",
            shadowColor: C.or,
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.22,
            shadowRadius: 10,
            elevation: 3,
            cursor: IS_WEB ? "pointer" : undefined,
          })}
        >
          <Text
            style={{
              color: "#fff",
              fontWeight: "900",
              fontSize: 15,
              letterSpacing: 0.5,
            }}
          >
            +Nueva partida
          </Text>
        </Pressable>
      </ScrollView>
    </Pantalla>
  );
}
