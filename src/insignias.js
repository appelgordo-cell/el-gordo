import React, { useState } from "react";
import { View, Text, Pressable, Modal } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { C } from "./theme";
import { Card, Btn, Titulo } from "./ui";

export const METAL = {
  1: { n: "BRONCE", a: "#f0b883", b: "#a8642b", c: "#7a4515", e: "🥉" },
  2: { n: "PLATA", a: "#fafbfc", b: "#a3acb8", c: "#6b7380", e: "🥈" },
  3: { n: "ORO", a: "#fff0a0", b: "#e3a400", c: "#a87000", e: "🥇" },
  4: { n: "SECRETA", a: "#dcc4ff", b: "#7a45d6", c: "#4b258f", e: "🔮" },
};

// Para cambiar los requisitos, editá "niveles" (bronce, plata, oro).
export const INSIGNIAS = [
  { k: "gordo_oro", nombre: "Gordo de Oro", icono: "🐂", campo: "gordo_oro", unico: true, texto: "Ganá la categoría GORDIE GORDO DE ORO en Les Gordies." },
  { k: "goles", nombre: "Goleador", icono: "⚽", campo: "goles", niveles: [10, 25, 50], etiqueta: "goles en partidos" },
  { k: "asistencias", nombre: "Asistidor", icono: "👟", campo: "asistencias", niveles: [10, 25, 50], etiqueta: "asistencias en partidos" },
  { k: "viajes", nombre: "Viajero", icono: "✈️", campo: "viajes", niveles: [1, 5, 10], etiqueta: "viajes", et1: "viaje" },
  { k: "unidades", nombre: "Aportador", icono: "🎯", campo: "unidades", niveles: [100, 500, 1000], etiqueta: "unidades aportadas en objetivos" },
  { k: "eventos", nombre: "Presente", icono: "🎉", campo: "eventos", niveles: [10, 25, 50], etiqueta: "eventos en los que participaste" },
  { k: "premios", nombre: "Premiado", icono: "🏆", campo: "premios", niveles: [15, 50, 100], etiqueta: "premios de Les Gordies" },
  { k: "torneos", nombre: "Competidor", icono: "🏟️", campo: "torneos_jugados", niveles: [10, 25, 50], etiqueta: "torneos jugados" },
  { k: "campeon", nombre: "Campeón", icono: "👑", campo: "torneos_ganados", niveles: [1, 5, 10], etiqueta: "torneos ganados", et1: "torneo ganado" },
  { k: "fantasy_campeon", nombre: "Campeón Fantasy", icono: "🏴󠁧󠁢󠁥󠁮󠁧󠁿", campo: "fantasy_campeon", niveles: [1, 3, 5], etiqueta: "títulos de Fantasy", et1: "título de Fantasy" },
];

export const SECRETA = { k: "secreta", nombre: "El Toro Secreto", icono: "🐂", nivel: 4 };
export const PISTA_TORO = "El toro duerme arriba y despierta con tres llamados: su cara, su nombre y otra vez su cara. Tres veces cada uno, rápido.";

const nivelDe = (b, v) => (b.unico ? (v >= 1 ? 3 : 0) : b.niveles.filter((n) => v >= n).length);

export function nivelesDe(s = {}) {
  const o = {};
  INSIGNIAS.forEach((b) => {
    o[b.k] = nivelDe(b, Number(s[b.campo]) || 0);
  });
  o.secreta = (Number(s.secretas) || 0) > 0 ? 4 : 0;
  return o;
}

export const contarInsignias = (s) => Object.values(nivelesDe(s)).filter((n) => n > 0).length;

// Medalla con metal, brillo y el dibujo característico de cada insignia
export function Medalla({ icono, nivel = 1, size = 64, bloqueada }) {
  const m = METAL[nivel] || METAL[1];
  return (
    <View style={{ width: size, height: size, opacity: bloqueada ? 0.35 : 1 }}>
      <LinearGradient
        colors={bloqueada ? ["#dcd9c8", "#a9a692"] : [m.a, m.b]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          borderWidth: Math.max(2.5, size * 0.05),
          borderColor: bloqueada ? "#8c8a7a" : m.c,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <View
          style={{
            width: size * 0.72,
            height: size * 0.72,
            borderRadius: size * 0.36,
            backgroundColor: "#ffffff55",
            borderWidth: 2,
            borderColor: "#ffffffaa",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text style={{ fontSize: size * 0.4 }}>{icono}</Text>
        </View>
        <View
          style={{
            position: "absolute",
            top: size * 0.09,
            left: size * 0.17,
            width: size * 0.3,
            height: size * 0.12,
            borderRadius: size,
            backgroundColor: "#fff",
            opacity: 0.55,
            transform: [{ rotate: "-28deg" }],
          }}
        />
      </LinearGradient>
      {!bloqueada && nivel >= 1 && nivel <= 3 && (
        <View style={{ position: "absolute", bottom: -4, alignSelf: "center", flexDirection: "row", backgroundColor: C.ink, borderRadius: 8, paddingHorizontal: 4 }}>
          {[1, 2, 3].map((i) => (
            <Text key={i} style={{ fontSize: size * 0.14, color: i <= nivel ? "#ffd84a" : "#6b6a63" }}>
              ★
            </Text>
          ))}
        </View>
      )}
    </View>
  );
}

function Detalle({ it, onClose }) {
  const umbral = it.unico || it.secreta ? null : it.niveles[it.nivel - 1];
  const et = umbral === 1 && it.et1 ? it.et1 : it.etiqueta;
  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <Pressable onPress={onClose} style={{ flex: 1, backgroundColor: "#000b", justifyContent: "center", padding: 24 }}>
        <View>
          <Card>
            <View style={{ alignItems: "center" }}>
              <Medalla icono={it.icono} nivel={it.nivel} size={110} />
              <View style={{ height: 8 }} />
              <Titulo size={26}>{it.nombre.toUpperCase()}</Titulo>
              <Text style={{ fontWeight: "900", color: C.or, marginBottom: 8 }}>
                {METAL[it.nivel].e} {METAL[it.nivel].n}
              </Text>
              <Text style={{ color: C.ink, textAlign: "center", marginBottom: 16 }}>
                {it.secreta ? "Despertaste al toro. Muy pocos lo logran." : it.unico ? "Ganaste el GORDIE GORDO DE ORO." : `Por llegar a ${umbral} ${et}.`}
              </Text>
            </View>
            <Btn title="Cerrar" onPress={onClose} />
          </Card>
        </View>
      </Pressable>
    </Modal>
  );
}

// Solo muestra las insignias que ya se lograron (sin las que faltan ni el progreso)
export function InsigniasCard({ stats = {} }) {
  const [sel, setSel] = useState(null);
  const niv = nivelesDe(stats);
  const items = [
    ...INSIGNIAS.map((b) => ({ ...b, nivel: niv[b.k] })),
    { k: "secreta", secreta: true, nombre: SECRETA.nombre, icono: "🐂", nivel: niv.secreta },
  ]
    .filter((i) => i.nivel > 0)
    .sort((a, b) => b.nivel - a.nivel);

  if (items.length === 0) return null;
  return (
    <Card>
      <Text style={{ fontWeight: "900", color: C.or, marginBottom: 12 }}>🏅 INSIGNIAS ({items.length})</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", rowGap: 16 }}>
        {items.map((it) => (
          <Pressable key={it.k} onPress={() => setSel(it)} style={{ width: "33.33%", alignItems: "center" }}>
            <Medalla icono={it.icono} nivel={it.nivel} size={62} />
            <Text numberOfLines={1} style={{ fontWeight: "800", fontSize: 12, marginTop: 8, color: C.ink }}>
              {it.nombre}
            </Text>
            <Text style={{ fontSize: 11, color: C.mut }}>{METAL[it.nivel].n}</Text>
          </Pressable>
        ))}
      </View>
      {sel && <Detalle it={sel} onClose={() => setSel(null)} />}
    </Card>
  );
}
