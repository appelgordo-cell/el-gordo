import React, { useCallback, useRef, useState } from "react";
import { View, Text, ScrollView, Pressable, Image, Animated } from "react-native";
import { supabase } from "../supabase";
import { useLive } from "../live";
import { useApp } from "../ctx";
import { C, F } from "../theme";
import { Card, Avatar, Barra, Appear, Pulso, daysTo } from "../ui";
import { TarjetaFestivaInicio } from "../festivos";
import { Camiseta } from "../camisetas";
import { hoy, diasHasta, plazoTxt } from "../util";

const ACCESOS = [
  { k: "futbol", t: "Fútbol", i: "⚽" },
  { k: "torneos", t: "Torneos", i: "🏟️" },
  { k: "juegos", t: "Juegos", i: "🎮" },
  { k: "objetivos", t: "Objetivos", i: "🎯" },
  { k: "eventos", t: "Eventos", i: "📅" },
  { k: "viajes", t: "Viajes", i: "✈️" },
  { k: "gordies", t: "Les Gordies", i: "🥇" },
  { k: "gastos", t: "Gastos", i: "💸" },
];

function AccesoTile({ item, onPress }) {
  const s = useRef(new Animated.Value(1)).current;
  const to = (v) => Animated.spring(s, { toValue: v, useNativeDriver: true, speed: 50, bounciness: 8 }).start();

  return (
    <Animated.View style={{ width: "23.5%", transform: [{ scale: s }] }}>
      <Pressable
        onPress={onPress}
        onPressIn={() => to(0.91)}
        onPressOut={() => to(1)}
        style={{
          backgroundColor: C.card,
          borderWidth: 1,
          borderColor: C.ln,
          borderRadius: 14,
          paddingVertical: 12,
          alignItems: "center",
          gap: 6,
          shadowColor: "#0F172A",
          shadowOffset: { width: 0, height: 1 },
          shadowOpacity: 0.04,
          shadowRadius: 4,
          elevation: 1,
        }}
      >
        <Text style={{ fontSize: 22 }}>{item.i}</Text>
        <Text numberOfLines={1} style={{ fontSize: 11.5, fontWeight: "700", color: C.ink }}>
          {item.t}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

export default function Inicio({ onNav }) {
  const { yo, members } = useApp();
  const [data, setData] = useState({
    evento: null,
    viaje: null,
    objetivo: null,
    objTotal: 0,
    partido: null,
    torneo: null,
    jugadosHoy: 0,
  });

  const cargar = useCallback(async () => {
    const h = hoy();
    const [evR, vjR, obR, apR, paR, toR, juR] = await Promise.all([
      supabase.from("events").select("*").gte("fecha", h).order("fecha").limit(1),
      supabase.from("viajes").select("*").gte("hasta", h).order("desde").limit(1),
      supabase.from("objetivos").select("*").order("id", { ascending: false }).limit(1),
      supabase.from("aportes_resumen").select("*"),
      supabase.from("futbol_partidos").select("*").order("fecha", { ascending: false }).order("id", { ascending: false }).limit(1),
      supabase.from("tournaments").select("*").order("id", { ascending: false }).limit(5),
      yo ? supabase.from("juegos_resultados").select("juego").eq("dia", h).eq("member_id", yo.id) : Promise.resolve({ data: [] }),
    ]);

    const ob = obR.data?.[0] || null;
    const objTotal = ob
      ? (apR.data || []).filter((r) => r.objetivo_id === ob.id).reduce((s, r) => s + Number(r.total), 0)
      : 0;
    const torneoActivo = (toR.data || []).find((t) => !t.data?.campeon) || toR.data?.[0] || null;

    setData({
      evento: evR.data?.[0] || null,
      viaje: vjR.data?.[0] || null,
      objetivo: ob,
      objTotal,
      partido: paR.data?.[0] || null,
      torneo: torneoActivo,
      jugadosHoy: (juR.data || []).length,
    });
  }, [yo?.id]);

  useLive(["events", "viajes", "objetivos", "aportes", "futbol_partidos", "tournaments", "juegos_resultados"], cargar);

  const proxCumple = members
    .map((m) => ({ m, d: daysTo(m.cumple) }))
    .filter((x) => x.d !== null)
    .sort((a, b) => a.d - b.d)[0];

  const SectionLabel = ({ text, action, onPress }) => (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8, marginTop: 6 }}>
      <Text style={{ fontSize: 12, fontWeight: "800", color: C.mut, letterSpacing: 0.8 }}>{text.toUpperCase()}</Text>
      {action && (
        <Pressable onPress={onPress} hitSlop={8}>
          <Text style={{ fontSize: 13, fontWeight: "700", color: C.or }}>{action}</Text>
        </Pressable>
      )}
    </View>
  );

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
      {/* Saludo superior */}
      <Appear i={0}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 18 }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 13, fontWeight: "600", color: C.mut }}>Bienvenido de vuelta</Text>
            <Text style={{ fontSize: 26, fontWeight: "900", color: C.ink, letterSpacing: -0.5 }}>
              Hola, {yo?.apodo || "Gordo"} 👋
            </Text>
          </View>
          <Image source={require("../../assets/logo.png")} style={{ width: 48, height: 48, borderRadius: 14, borderWidth: 1, borderColor: C.ln }} />
        </View>
      </Appear>

      {/* Tarjeta festiva (solo aparece en fechas especiales o cumpleaños) */}
      <Appear i={0}>
        <TarjetaFestivaInicio onPressCumple={() => onNav("grupo")} />
      </Appear>

      {/* Accesos rápidos */}
      <Appear i={1}>
        <SectionLabel text="Accesos rápidos" />
        <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 10, marginBottom: 14 }}>
          {ACCESOS.map((a) => (
            <AccesoTile key={a.k} item={a} onPress={() => onNav(a.k)} />
          ))}
        </View>
      </Appear>

      {/* Juegos diarios */}
      <Appear i={2}>
        <Card onPress={() => onNav("juegos")} style={{backgroundColor: C.dark ? C.card : "#FFFBF5", borderColor: C.dark ? C.ln : "#FDE68A",}}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <Pulso active={data.jugadosHoy < 10}>
              <View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: "#FEF3C7", alignItems: "center", justifyContent: "center" }}>
                <Text style={{ fontSize: 22 }}>🎮</Text>
              </View>
            </Pulso>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 15, fontWeight: "800", color: C.ink }}>Juegos diarios</Text>
              <Text style={{ fontSize: 13, color: C.mut, marginTop: 1 }}>
                {data.jugadosHoy >= 10
                  ? "¡Completaste los 10 juegos de hoy!"
                  : `Jugaste ${data.jugadosHoy} de 10 hoy · sumá puntos para el mes`}
              </Text>
            </View>
            <Text style={{ fontSize: 18, fontWeight: "700", color: C.or }}>›</Text>
          </View>
        </Card>
      </Appear>

      {/* Agenda del grupo */}
      <Appear i={3}>
        <SectionLabel text="Agenda del grupo" action="Ver eventos" onPress={() => onNav("eventos")} />
        <View style={{ flexDirection: "row", gap: 10 }}>
          <Card onPress={() => onNav("eventos")} style={{ flex: 1 }}>
            <Text style={{ fontSize: 11, fontWeight: "800", color: C.or, marginBottom: 4 }}>PRÓXIMA JUNTADA</Text>
            {data.evento ? (
              <>
                <Text numberOfLines={1} style={{ fontSize: 15, fontWeight: "800", color: C.ink }}>
                  {data.evento.nombre}
                </Text>
                <Text style={{ fontSize: 12, color: C.mut, marginTop: 2 }}>
                  {(() => {
                    const d = diasHasta(data.evento.fecha);
                    return d === 0 ? "¡Es hoy!" : d === 1 ? "Mañana" : `En ${d} días`;
                  })()}
                  {data.evento.lugar ? ` · ${data.evento.lugar}` : ""}
                </Text>
              </>
            ) : (
              <Text style={{ fontSize: 13, color: C.mut }}>Sin eventos próximos</Text>
            )}
          </Card>

          <Card onPress={() => onNav("grupo")} style={{ flex: 1 }}>
            <Text style={{ fontSize: 11, fontWeight: "800", color: C.yl, marginBottom: 4 }}>PRÓXIMO CUMPLE</Text>
            {proxCumple ? (
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <Avatar m={proxCumple.m} size={32} />
                <View style={{ flex: 1 }}>
                  <Text numberOfLines={1} style={{ fontSize: 15, fontWeight: "800", color: C.ink }}>
                    {proxCumple.m.apodo}
                  </Text>
                  <Text style={{ fontSize: 12, color: C.mut }}>
                    {proxCumple.d === 0 ? "¡Cumple hoy! 🎂" : proxCumple.d === 1 ? "Mañana" : `En ${proxCumple.d} días`}
                  </Text>
                </View>
              </View>
            ) : (
              <Text style={{ fontSize: 13, color: C.mut }}>Sin fechas cargadas</Text>
            )}
          </Card>
        </View>
      </Appear>

      {/* Próximo viaje */}
      {data.viaje && (
        <Appear i={4}>
          <Card onPress={() => onNav("viajes")}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              <Text style={{ fontSize: 26 }}>✈️</Text>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 11, fontWeight: "800", color: C.or }}>PRÓXIMO VIAJE</Text>
                <Text style={{ fontSize: 16, fontWeight: "800", color: C.ink }}>{data.viaje.lugar}</Text>
                <Text style={{ fontSize: 12, color: C.mut }}>
                  {data.viaje.desde.split("-").reverse().join("/")} al {data.viaje.hasta.split("-").reverse().join("/")}
                </Text>
              </View>
              <Text style={{ fontSize: 18, color: C.mut }}>›</Text>
            </View>
          </Card>
        </Appear>
      )}

      {/* Objetivo en curso */}
      {data.objetivo && (
        <Appear i={4}>
          <SectionLabel text="Objetivo en curso" action="Ver todos" onPress={() => onNav("objetivos")} />
          <Card onPress={() => onNav("objetivos")}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 10 }}>
              <Text style={{ fontSize: 26 }}>{data.objetivo.emoji}</Text>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 16, fontWeight: "800", color: C.ink }}>{data.objetivo.nombre}</Text>
                <Text style={{ fontSize: 12, color: C.mut }}>
                  {data.objTotal} / {data.objetivo.meta} {data.objetivo.unidad}
                </Text>
              </View>
              <Text style={{ fontSize: 18, fontWeight: "900", color: C.or }}>
                {data.objetivo.meta > 0 ? Math.round((data.objTotal / data.objetivo.meta) * 100) : 0}%
              </Text>
            </View>
            <Barra pct={data.objTotal / data.objetivo.meta} h={8} />
            {data.objetivo.fecha_limite ? (
              <Text style={{ fontSize: 12, color: C.mut, marginTop: 8 }}>{plazoTxt(data.objetivo, data.objTotal)}</Text>
            ) : null}
          </Card>
        </Appear>
      )}

      {/* Último partido con camiseta */}
      {data.partido && (
        <Appear i={5}>
          <SectionLabel text="Último partido" action="Ir a Fútbol" onPress={() => onNav("futbol")} />
          <Card onPress={() => onNav("futbol")}>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
              <Text style={{ fontSize: 12, color: C.mut }}>
                {data.partido.fecha.split("-").reverse().join("/")}
                {data.partido.lugar ? ` · ${data.partido.lugar}` : ""}
              </Text>
              <View
                style={{
                  backgroundColor: data.partido.gf > data.partido.gc ? "#DCFCE7" : data.partido.gf < data.partido.gc ? "#FEE2E2" : "#FEF3C7",
                  paddingHorizontal: 8,
                  paddingVertical: 2,
                  borderRadius: 8,
                }}
              >
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: "800",
                    color: data.partido.gf > data.partido.gc ? C.ok : data.partido.gf < data.partido.gc ? C.err : "#B45309",
                  }}
                >
                  {data.partido.gf > data.partido.gc ? "VICTORIA" : data.partido.gf < data.partido.gc ? "DERROTA" : "EMPATE"}
                </Text>
              </View>
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <View style={{ flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "flex-end", gap: 6 }}>
                <Text numberOfLines={1} style={{ flexShrink: 1, textAlign: "right", fontSize: 15, fontWeight: "800", color: C.ink }}>
                  {data.partido.equipo}
                </Text>
                <Camiseta equipo={data.partido.equipo} size={26} />
              </View>
              <View style={{ backgroundColor: C.soft, borderWidth: 1, borderColor: C.ln, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 4 }}>
                <Text style={{ fontFamily: F.display, fontSize: 22, color: C.ink }}>
                  {data.partido.gf} - {data.partido.gc}
                </Text>
              </View>
              <Text numberOfLines={1} style={{ flex: 1, fontSize: 15, fontWeight: "800", color: C.ink }}>
                {data.partido.rival}
              </Text>
            </View>
          </Card>
        </Appear>
      )}

      {/* Torneo reciente */}
      {data.torneo && (
        <Appear i={6}>
          <SectionLabel text="Torneos" action="Ver torneos" onPress={() => onNav("torneos")} />
          <Card onPress={() => onNav("torneos")}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              <Text style={{ fontSize: 24 }}>🏟️</Text>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 15, fontWeight: "800", color: C.ink }}>{data.torneo.name}</Text>
                <Text style={{ fontSize: 12, color: C.mut }}>
                  {data.torneo.data?.campeon ? `Campeón: ${data.torneo.data.campeon} 🏆` : "Torneo en curso"}
                </Text>
              </View>
              <Text style={{ fontSize: 18, color: C.mut }}>›</Text>
            </View>
          </Card>
        </Appear>
      )}
    </ScrollView>
  );
}