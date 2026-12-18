import React from "react";
import { View, Image, Pressable, Linking, Alert } from "react-native";
import { C } from "./theme";

export const REDES = [
  { k: "instagram", n: "Instagram", img: require("../assets/redes/instagram.png"), url: (u) => `https://instagram.com/${u}` },
  { k: "tiktok", n: "TikTok", img: require("../assets/redes/tiktok.png"), url: (u) => `https://www.tiktok.com/@${u}` },
  { k: "twitter", n: "X / Twitter", img: require("../assets/redes/twitter.png"), url: (u) => `https://x.com/${u}` },
  { k: "linkedin", n: "LinkedIn", img: require("../assets/redes/linkedin.png"), url: (u) => `https://www.linkedin.com/in/${u}` },
];
// Acepta "@usuario", "usuario", "instagram.com/usuario" o el link completo.
export function urlRed(r, v) {
  v = String(v || "").trim(); if (!v) return null;
  if (/^https?:\/\//i.test(v)) return v;
  if (/^(www\.)?[\w-]+\.(com|net|org|co|ar)\b/i.test(v)) return "https://" + v;
  return r.url(v.replace(/^@/, "").replace(/\s+/g, ""));
}
export const tieneRedes = (m) => REDES.some((r) => String(m[r.k] || "").trim());
export function RedesIconos({ m }) {
  return (
    <View style={{ flexDirection: "row", gap: 14, flexWrap: "wrap" }}>
      {REDES.filter((r) => String(m[r.k] || "").trim()).map((r) => (
        <Pressable key={r.k} onPress={() => Linking.openURL(urlRed(r, m[r.k])).catch(() => Alert.alert("No se pudo abrir el link"))} accessibilityLabel={r.n}>
          <Image source={r.img} style={{ width: 54, height: 54, borderRadius: 14, borderWidth: 2.5, borderColor: C.ink }} />
        </Pressable>
      ))}
    </View>
  );
}
