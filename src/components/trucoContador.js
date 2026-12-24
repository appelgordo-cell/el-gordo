import React, { useMemo } from "react";
import { View, Text, Pressable } from "react-native";
import { construirBloquesTruco } from "../trucoPalitos";
import { C, F } from "../theme";
import { tap } from "../haptics";

function CuadradoCinco({ bloque, size = 50, color = "#f8fafc" }) {
  const g = 4;
  const diagLen = Math.hypot(size - g * 2, size - g * 2);

  return (
    <View style={{ width: size, height: size, position: "relative", margin: 5 }}>
      {bloque.top && (
        <View style={{ position: "absolute", top: 0, left: 0, right: 0, height: g, borderRadius: g, backgroundColor: color }} />
      )}
      {bloque.right && (
        <View style={{ position: "absolute", top: 0, bottom: 0, right: 0, width: g, borderRadius: g, backgroundColor: color }} />
      )}
      {bloque.bottom && (
        <View style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: g, borderRadius: g, backgroundColor: color }} />
      )}
      {bloque.left && (
        <View style={{ position: "absolute", top: 0, bottom: 0, left: 0, width: g, borderRadius: g, backgroundColor: color }} />
      )}
      {bloque.diagonal && (
        <View
          style={{
            position: "absolute",
            top: size / 2 - g / 2,
            left: (size - diagLen) / 2,
            width: diagLen,
            height: g,
            borderRadius: g,
            backgroundColor: C.yl || "#facc15",
            transform: [{ rotate: "-45deg" }],
          }}
        />
      )}
    </View>
  );
}

export default function TrucoContador({
  titulo = "NOSOTROS",
  puntos = 0,
  onChange,
  maxPuntos = 30,
  colorPalito = "#f8fafc",
}) {
  const bloques = useMemo(() => construirBloquesTruco(puntos, maxPuntos), [puntos, maxPuntos]);
  const mitad = Math.ceil(bloques.length / 2);
  const bloquesActivos = bloques.filter((b) => b.count > 0 || b.index === 0);

  const restar = () => {
    tap();
    onChange?.(Math.max(0, puntos - 1));
  };

  const sumar = () => {
    tap();
    onChange?.(Math.min(maxPuntos, puntos + 1));
  };

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: "#0f172a",
        borderRadius: 18,
        padding: 12,
        borderWidth: 1.5,
        borderColor: "#334155",
      }}
    >
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
        <Text style={{ fontFamily: F?.display, fontSize: 20, color: "#fff" }}>{titulo}</Text>
        <Text style={{ fontSize: 24, fontWeight: "900", color: C.yl || "#facc15" }}>{puntos}</Text>
      </View>

      <View style={{ flexDirection: "row", alignItems: "stretch", gap: 8 }}>
        <Pressable
          onPress={restar}
          disabled={puntos <= 0}
          style={{
            width: 44,
            borderRadius: 14,
            backgroundColor: puntos <= 0 ? "#1e293b" : "#334155",
            alignItems: "center",
            justifyContent: "center",
            opacity: puntos <= 0 ? 0.45 : 1,
          }}
        >
          <Text style={{ color: "#fff", fontSize: 24, fontWeight: "900" }}>−</Text>
        </Pressable>

        <View
          style={{
            flex: 1,
            minHeight: 120,
            backgroundColor: "#0b1220",
            borderRadius: 14,
            padding: 8,
            flexDirection: "row",
            flexWrap: "wrap",
            alignContent: "flex-start",
          }}
        >
          {bloquesActivos.map((b, i) => (
            <React.Fragment key={b.index}>
              {i === mitad && maxPuntos === 30 && (
                <View style={{ width: "100%", height: 1, backgroundColor: "#1e293b", marginVertical: 4 }} />
              )}
              <CuadradoCinco bloque={b} size={46} color={colorPalito} />
            </React.Fragment>
          ))}
        </View>

        <Pressable
          onPress={sumar}
          disabled={puntos >= maxPuntos}
          style={{
            width: 44,
            borderRadius: 14,
            backgroundColor: puntos >= maxPuntos ? "#1e293b" : C.or || "#ea580c",
            alignItems: "center",
            justifyContent: "center",
            opacity: puntos >= maxPuntos ? 0.45 : 1,
          }}
        >
          <Text style={{ color: "#fff", fontSize: 24, fontWeight: "900" }}>+</Text>
        </Pressable>
      </View>
    </View>
  );
}
    