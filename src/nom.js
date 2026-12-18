import React from "react";
import { View, Text, Pressable } from "react-native";
import { Avatar } from "./ui";
import { C } from "./theme";

export const sinInv = (s) => String(s).replace(/\s*\(inv\.\)$/i, "").trim();

export function Nom({ n, members, size = 26, style }) {
  const m = members.find((x) => x.apodo.toLowerCase() === sinInv(n).toLowerCase());
  return (
    <View style={[{ flexDirection: "row", alignItems: "center", gap: 8 }, style]}>
      <Avatar m={m || { apodo: sinInv(n)[0] || "?" }} size={size} />
      <Text numberOfLines={1} style={{ flexShrink: 1, fontWeight: "800", color: C.ink, fontSize: size > 30 ? 20 : 15 }}>
        {n}
      </Text>
    </View>
  );
}

export const Chip = ({ t, on, onPress }) => (
  <Pressable
    onPress={onPress}
    style={{
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: on ? C.or : C.ln,
      backgroundColor: on ? C.or : C.soft,
    }}
  >
    <Text style={{ fontWeight: "800", color: on ? "#FFFFFF" : C.ink }}>{t}</Text>
  </Pressable>
);

export const MemChip = ({ m, on, onPress }) => (
  <Pressable
    onPress={onPress}
    style={{
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingRight: 12,
      paddingLeft: 4,
      paddingVertical: 4,
      borderRadius: 24,
      borderWidth: 1,
      borderColor: on ? C.or : C.ln,
      backgroundColor: on ? C.or : C.soft,
    }}
  >
    <Avatar m={m} size={26} />
    <Text style={{ fontWeight: "800", color: on ? "#FFFFFF" : C.ink }}>{m.apodo}</Text>
  </Pressable>
);