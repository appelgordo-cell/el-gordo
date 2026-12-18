import { useEffect, useRef } from "react";
import { AppState } from "react-native";
import { supabase } from "./supabase";

// Mantiene una pantalla al día: tiempo real + recarga de respaldo cada 30 s + recarga al volver a la app.
export function useLive(tablas, cargar, cada = 30000) {
  const ref = useRef(cargar);
  ref.current = cargar;
  const key = tablas.join("-");

  useEffect(() => {
    const f = () => ref.current();
    f();

    const ch = supabase.channel("rt-" + key + "-" + Math.random().toString(36).slice(2, 7));
    tablas.forEach((t) => ch.on("postgres_changes", { event: "*", schema: "public", table: t }, f));
    ch.subscribe();

    const id = setInterval(f, cada);
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active") f();
    });

    return () => {
      clearInterval(id);
      sub.remove();
      supabase.removeChannel(ch);
    };
  }, [key, cada]);
}