import React from "react";
import { Text } from "react-native";
import { C, F } from "../theme";
import { ACERTIJOS } from "./acertijos";
import Pregunta from "./Pregunta";

const norm = (s) => String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
const sinArt = (s) => norm(s).split(" ").filter((w) => !["el", "la", "los", "las", "un", "una", "unos", "unas"].includes(w)).join(" ");

export default function Acertijo({ idx, onFin }) {
  const a = ACERTIJOS[idx % ACERTIJOS.length];
  const check = (r) => { const u = " " + sinArt(r) + " "; return a.a.some((x) => u.includes(" " + sinArt(x) + " ")); };
  return <Pregunta cuerpo={<Text style={{ fontFamily: F.display, fontSize: 24, color: C.ink, lineHeight: 32 }}>“{a.q}”</Text>} check={check} pista={a.pista} solucion={a.a[0]} onFin={onFin} />;
}
