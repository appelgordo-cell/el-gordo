import { Platform, AppState } from "react-native";
import { useEffect, useRef } from "react";
import { supabase } from "./supabase";
import { hoy } from "./util";
import { HORA_CUMPLE, HORA_EVENTO_DIA, HORA_EVENTO_VISPERA } from "./config";

let N = null;
let listo = false;

function cargarMod() {
  if (!N) {
    N = require("expo-notifications");
  }
  if (!listo) {
    N.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });
    listo = true;
  }
  return N;
}

async function permiso() {
  const n = cargarMod();
  let st = (await n.getPermissionsAsync()).status;
  if (st !== "granted") st = (await n.requestPermissionsAsync()).status;
  if (Platform.OS === "android") {
    await n.setNotificationChannelAsync("default", {
      name: "Avisos del grupo",
      importance: n.AndroidImportance.HIGH,
    });
  }
  return st === "granted";
}

const en = (d, h) => {
  const x = new Date(d);
  x.setHours(h, 0, 0, 0);
  return x;
};

export async function programar(members) {
  if (Platform.OS === "web") return "web";
  try {
    const n = cargarMod();
    if (!(await permiso())) return "permiso";
    await n.cancelAllScheduledNotificationsAsync();

    const ahora = new Date();
    const lista = [];

    members.forEach((m) => {
      if (!m.cumple) return;
      const [, mo, d] = m.cumple.split("-").map(Number);
      let f = en(new Date(ahora.getFullYear(), mo - 1, d), HORA_CUMPLE);
      if (f <= ahora) f = en(new Date(ahora.getFullYear() + 1, mo - 1, d), HORA_CUMPLE);
      lista.push({ f, title: `🎂 ¡Hoy cumple ${m.apodo}!`, body: "Mandale un saludo al grupo." });
    });

    const { data } = await supabase.from("events").select("nombre,fecha,lugar").gte("fecha", hoy()).order("fecha").limit(20);
    (data || []).forEach((e) => {
      const [y, mo, d] = e.fecha.split("-").map(Number);
      const lug = e.lugar ? ` en ${e.lugar}` : "";
      lista.push({ f: en(new Date(y, mo - 1, d - 1), HORA_EVENTO_VISPERA), title: `📅 Mañana: ${e.nombre}`, body: `Juntada${lug}` });
      lista.push({ f: en(new Date(y, mo - 1, d), HORA_EVENTO_DIA), title: `📅 Hoy: ${e.nombre}`, body: `Juntada${lug}` });
    });

    const dateTrigger = n.SchedulableTriggerInputTypes?.DATE ?? "date";
    const futuras = lista.filter((x) => x.f > ahora).sort((a, b) => a.f - b.f).slice(0, 60);

    for (const x of futuras) {
      await n.scheduleNotificationAsync({
        content: { title: x.title, body: x.body, sound: true },
        trigger: { type: dateTrigger, date: x.f, channelId: "default" },
      });
    }
    return "ok";
  } catch (e) {
    return "error: " + (e.message || e);
  }
}

export async function probarAviso() {
  if (Platform.OS === "web") return "No disponible en web.";
  try {
    const n = cargarMod();
    if (!(await permiso())) return "No diste permiso para notificaciones. Activalo en Ajustes del celular > Apps > El Gordo.";
    const intervalTrigger = n.SchedulableTriggerInputTypes?.TIME_INTERVAL ?? "timeInterval";
    await n.scheduleNotificationAsync({
      content: { title: "🔔 Prueba de aviso", body: "Los avisos del grupo funcionan." },
      trigger: { type: intervalTrigger, seconds: 5, channelId: "default" },
    });
    return "Listo: en 5 segundos tiene que llegar una notificación. Si querés, cerrá la app para comprobar que llega igual.";
  } catch (e) {
    return "No se pudo programar: " + (e.message || e);
  }
}

let ultimoToken = null;

export async function registrarPush() {
  if (Platform.OS === "web") return "web";
  try {
    const n = cargarMod();
    if (!(await permiso())) return "permiso";
    const Constants = require("expo-constants").default;
    const projectId = Constants?.expoConfig?.extra?.eas?.projectId ?? Constants?.easConfig?.projectId;
    if (!projectId) return "sin projectId";
    const token = (await n.getExpoPushTokenAsync({ projectId })).data;
    ultimoToken = token;
    const { error } = await supabase.rpc("registrar_push", { p_token: token });
    return error ? "error: " + error.message : "ok";
  } catch (e) {
    return "error: " + (e.message || e);
  }
}

export async function quitarPush() {
  if (Platform.OS === "web") return;
  try {
    if (ultimoToken) await supabase.rpc("quitar_push", { p_token: ultimoToken });
  } catch (e) {}
}

export function useAvisos(members, yoId) {
  const ref = useRef(members);
  ref.current = members;

  useEffect(() => {
    if (Platform.OS === "web") return;
    if (yoId) registrarPush();
  }, [yoId]);

  const clave = members.map((m) => m.apodo + "|" + m.cumple).join(",");
  useEffect(() => {
    if (Platform.OS === "web") return;
    if (members.length) programar(members);
  }, [clave]);

  useEffect(() => {
    if (Platform.OS === "web") return;
    const s = AppState.addEventListener("change", (st) => {
      if (st === "active" && ref.current.length) programar(ref.current);
    });
    return () => s.remove();
  }, []);
}