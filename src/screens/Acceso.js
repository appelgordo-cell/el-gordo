import React, { useEffect, useRef, useState } from "react";
import { View, Text, ScrollView, Image, Pressable, Alert, KeyboardAvoidingView, Keyboard, Platform } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { supabase } from "../supabase";
import { C } from "../theme";
import { Card, Avatar, Btn, Titulo } from "../ui";
import { Campo } from "../campos";
import { Chip } from "../nom";

const inp = { backgroundColor: C.card, borderWidth: 2, borderColor: C.ink, borderRadius: 10, padding: 12, fontSize: 16, marginBottom: 12 };

const traducir = (m) => {
  const t = String(m).toLowerCase();
  if (t.includes("invalid login")) return "Email o contraseña incorrectos.";
  if (t.includes("already registered") || t.includes("already been registered")) return "Ese email ya tiene una cuenta. Probá iniciar sesión.";
  if (t.includes("at least")) return "La contraseña tiene que tener al menos 6 caracteres.";
  if (t.includes("not confirmed")) return "Tu cuenta quedó sin confirmar. Pedile al administrador que desactive “Confirm email” en Supabase y confirme tu usuario.";
  if (t.includes("rate limit")) return "Demasiados intentos. Esperá unos minutos y probá de nuevo.";
  if (t.includes("network") || t.includes("fetch")) return "No hay conexión. Revisá tu internet.";
  return m;
};

function parametros(url) {
  const p = {};
  const q = (url.split("?")[1] || "").split("#")[0];
  const h = url.split("#")[1] || "";
  [q, h].forEach((x) => {
    if (x)
      x.split("&").forEach((kv) => {
        const [k, v] = kv.split("=");
        if (k) p[decodeURIComponent(k)] = decodeURIComponent((v || "").replace(/\+/g, " "));
      });
  });
  return p;
}

const Logo = () => (
  <View style={{ alignItems: "center", marginBottom: 6 }}>
    <Image source={require("../../assets/logo.png")} style={{ width: 130, height: 130, borderRadius: 22, borderWidth: 3, borderColor: C.ink }} />
  </View>
);

function Login() {
  const [modo, setModo] = useState("entrar"); // "entrar" | "crear" | "recuperar" | "codigo"
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [pass2, setPass2] = useState("");
  const [codigo, setCodigo] = useState("");
  const [msg, setMsg] = useState("");
  const [ok, setOk] = useState(false);
  const [busy, setBusy] = useState(false);
  const sc = useRef(null);

  useEffect(() => {
    const k = Keyboard.addListener("keyboardDidShow", () =>
      setTimeout(() => {
        if (sc.current) sc.current.scrollToEnd({ animated: true });
      }, 60)
    );
    return () => k.remove();
  }, []);

  async function google() {
    if (busy) return;

    if (Platform.OS === "web") {
      try {
        setMsg("");
        setOk(false);
        setBusy(true);
        const { error } = await supabase.auth.signInWithOAuth({
          provider: "google",
          options: {
            redirectTo: window.location.origin,
            queryParams: { prompt: "select_account" },
          },
        });
        if (error) throw error;
      } catch (e) {
        setMsg(traducir(e.message || String(e)));
        setBusy(false);
      }
      return;
    }

    let WB, LK;
    try {
      WB = require("expo-web-browser");
      LK = require("expo-linking");
    } catch (e) {
      return Alert.alert("Falta actualizar la app", "Esta versión de la app todavía no incluye el inicio con Google. Instalá el APK nuevo.");
    }
    try {
      setMsg("");
      setOk(false);
      setBusy(true);
      WB.maybeCompleteAuthSession();
      const redirectTo = LK.createURL("google-auth");
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo, skipBrowserRedirect: true, queryParams: { prompt: "select_account" } },
      });
      if (error || !data?.url) throw error || new Error("No se pudo iniciar con Google.");
      const r = await WB.openAuthSessionAsync(data.url, redirectTo);
      if (r.type !== "success") {
        setBusy(false);
        setMsg(
          `El inicio con Google se cerró antes de terminar (${r.type}). Redirección usada: ${redirectTo}. Si estás en Expo Go, probalo en el APK; si estás en el APK, revisá que esa dirección esté en Redirect URLs de Supabase.`
        );
        return;
      }
      const p = parametros(r.url);
      if (p.error_description || p.error) throw new Error(p.error_description || p.error);
      if (p.access_token && p.refresh_token) {
        const e2 = (await supabase.auth.setSession({ access_token: p.access_token, refresh_token: p.refresh_token })).error;
        if (e2) throw e2;
      } else if (p.code) {
        const e3 = (await supabase.auth.exchangeCodeForSession(p.code)).error;
        if (e3) throw e3;
      } else {
        throw new Error(
          "Google no devolvió los datos de la sesión. Volvió a: " +
            r.url.split("#")[0].split("?")[0] +
            ". Si no empieza con elgordo://, esa dirección de redirección no está permitida en Supabase."
        );
      }
    } catch (e) {
      setMsg(traducir(e.message || String(e)));
    } finally {
      setBusy(false);
    }
  }

  async function pedirCodigo() {
    setMsg("");
    setOk(false);
    const em = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(em)) return setMsg("Escribí un email válido.");
    setBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(em);
    setBusy(false);
    if (error) return setMsg(traducir(error.message));
    setOk(true);
    setMsg("Te mandamos un código a tu correo (fijate en spam).");
    setCodigo("");
    setPass("");
    setPass2("");
    setModo("codigo");
  }

  async function confirmarCodigo() {
    setMsg("");
    setOk(false);
    const em = email.trim().toLowerCase();
    const cod = codigo.trim();
    if (!/^\S+@\S+\.\S+$/.test(em)) return setMsg("Escribí el email al que te llegó el código.");
    if (cod.length < 4) return setMsg("Escribí el código que te llegó por mail.");
    if (pass.length < 6) return setMsg("La nueva contraseña tiene que tener al menos 6 caracteres.");
    if (pass !== pass2) return setMsg("Las contraseñas no coinciden.");

    setBusy(true);
    const { error: errOtp } = await supabase.auth.verifyOtp({
      email: em,
      token: cod,
      type: "recovery",
    });
    if (errOtp) {
      setBusy(false);
      return setMsg("Código inválido o vencido. Probá pedir uno nuevo.");
    }

    const { error: errPass } = await supabase.auth.updateUser({ password: pass });
    setBusy(false);
    if (errPass) return setMsg(traducir(errPass.message));

    if (Platform.OS === "web") window.alert("Contraseña actualizada. Ya podés usar la app.");
    else Alert.alert("Listo", "Contraseña actualizada. Ya podés usar la app.");
    setPass("");
    setPass2("");
    setCodigo("");
    setModo("entrar");
  }

  async function enviar() {
    if (modo === "recuperar") return pedirCodigo();
    if (modo === "codigo") return confirmarCodigo();
    setMsg("");
    setOk(false);
    const em = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(em)) return setMsg("Escribí un email válido.");
    if (pass.length < 6) return setMsg("La contraseña tiene que tener al menos 6 caracteres.");
    if (modo === "crear" && pass !== pass2) return setMsg("Las contraseñas no coinciden.");
    setBusy(true);
    const r = modo === "crear" ? await supabase.auth.signUp({ email: em, password: pass }) : await supabase.auth.signInWithPassword({ email: em, password: pass });
    setBusy(false);
    if (r.error) return setMsg(traducir(r.error.message));
    if (modo === "crear" && !r.data.session) {
      setMsg(
        "Cuenta creada, pero Supabase está pidiendo confirmar el email y esos mails no llegan. Pedile al administrador que desactive “Confirm email” en Supabase (Authentication > Providers > Email) y que confirme tu usuario."
      );
    }
  }

  const enRecuperacion = modo === "recuperar" || modo === "codigo";

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 20}
      >
        <ScrollView
          ref={sc}
          contentContainerStyle={{ flexGrow: 1, justifyContent: "center", padding: 20, paddingBottom: 60 }}
          keyboardShouldPersistTaps="handled"
        >
          <Logo />
          <View style={{ alignItems: "center" }}>
            <Titulo size={36}>EL GORDO</Titulo>
          </View>
          {!enRecuperacion && (
            <View style={{ marginBottom: 14 }}>
              <Pressable
                disabled={busy}
                onPress={google}
                style={({ pressed }) => ({
                  backgroundColor: "#fff",
                  borderWidth: 2.5,
                  borderColor: C.ink,
                  borderRadius: 12,
                  paddingVertical: 13,
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 10,
                  opacity: pressed || busy ? 0.65 : 1,
                })}
              >
                <Text style={{ fontSize: 22, fontWeight: "900", color: "#4285F4" }}>G</Text>
                <Text style={{ fontWeight: "900", fontSize: 16, color: "#0F172A" }}>Continuar con Google</Text>
              </Pressable>
              <Text style={{ textAlign: "center", color: C.mut, marginTop: 10 }}>— o con tu email —</Text>
            </View>
          )}
          <Card>
            {enRecuperacion ? (
              <Text style={{ fontWeight: "900", fontSize: 18, color: C.ink, marginBottom: 10 }}>
                {modo === "codigo" ? "Ingresá el código" : "Recuperar contraseña"}
              </Text>
            ) : (
              <View style={{ flexDirection: "row", gap: 8, marginBottom: 14 }}>
                <Chip
                  t="Iniciar sesión"
                  on={modo === "entrar"}
                  onPress={() => {
                    setModo("entrar");
                    setMsg("");
                    setOk(false);
                  }}
                />
                <Chip
                  t="Crear cuenta"
                  on={modo === "crear"}
                  onPress={() => {
                    setModo("crear");
                    setMsg("");
                    setOk(false);
                  }}
                />
              </View>
            )}

            <Campo label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" style={inp} />

            {modo === "codigo" && (
              <Campo
                label="Código del mail"
                value={codigo}
                onChangeText={setCodigo}
                keyboardType="default"
                autoCapitalize="none"
                autoCorrect={false}
                style={inp}
              />
            )}

            {modo !== "recuperar" && (
              <Campo
                label={modo === "codigo" ? "Nueva contraseña" : "Contraseña"}
                value={pass}
                onChangeText={setPass}
                secureTextEntry
                autoCapitalize="none"
                style={inp}
              />
            )}

            {(modo === "crear" || modo === "codigo") && (
              <Campo label="Repetir contraseña" value={pass2} onChangeText={setPass2} secureTextEntry autoCapitalize="none" style={inp} />
            )}

            {msg ? (
              <Text style={{ color: ok || msg.startsWith("Cuenta creada") ? C.ink : C.err, fontWeight: "700", marginBottom: 10 }}>
                {msg}
              </Text>
            ) : null}

            <Btn
              title={
                modo === "crear"
                  ? "Crear cuenta"
                  : modo === "recuperar"
                  ? "Enviar código"
                  : modo === "codigo"
                  ? "Cambiar contraseña"
                  : "Entrar"
              }
              loading={busy}
              onPress={enviar}
            />

            {modo === "entrar" && (
              <Pressable
                onPress={() => {
                  setModo("recuperar");
                  setMsg("");
                  setOk(false);
                }}
                style={{ marginTop: 12, alignItems: "center" }}
              >
                <Text style={{ color: C.mut, fontWeight: "700", textDecorationLine: "underline" }}>¿Olvidaste tu contraseña?</Text>
              </Pressable>
            )}

            {modo === "recuperar" && (
              <Pressable
                onPress={() => {
                  setModo("codigo");
                  setMsg("");
                  setOk(false);
                }}
                style={{ marginTop: 12, alignItems: "center" }}
              >
                <Text style={{ color: C.or, fontWeight: "700" }}>Ya tengo un código</Text>
              </Pressable>
            )}

            {modo === "codigo" && (
              <Pressable onPress={pedirCodigo} disabled={busy} style={{ marginTop: 12, alignItems: "center" }}>
                <Text style={{ color: C.or, fontWeight: "700" }}>Reenviar código</Text>
              </Pressable>
            )}

            {enRecuperacion && (
              <Pressable
                onPress={() => {
                  setModo("entrar");
                  setMsg("");
                  setOk(false);
                }}
                style={{ marginTop: 12, alignItems: "center" }}
              >
                <Text style={{ color: C.mut, fontWeight: "700" }}>Volver a iniciar sesión</Text>
              </Pressable>
            )}
          </Card>
          <Text style={{ color: C.mut, textAlign: "center", marginTop: 10 }}>
            {modo === "crear"
              ? "Después de crear la cuenta vas a elegir qué integrante sos."
              : enRecuperacion
              ? "Podés leer el código en el celu o en la PC e ingresarlo acá mismo."
              : "La sesión queda iniciada en este dispositivo hasta que cierres sesión."}
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function NuevaClave({ onListo, onSalir }) {
  const [pass, setPass] = useState("");
  const [pass2, setPass2] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function guardar() {
    setMsg("");
    if (pass.length < 6) return setMsg("La contraseña tiene que tener al menos 6 caracteres.");
    if (pass !== pass2) return setMsg("Las contraseñas no coinciden.");
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: pass });
    setBusy(false);
    if (error) return setMsg(traducir(error.message));
    if (Platform.OS === "web") window.alert("Contraseña actualizada. Ya podés usar la app.");
    else Alert.alert("Listo", "Contraseña actualizada. Ya podés usar la app.");
    if (onListo) onListo();
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 20}
      >
        <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: "center", padding: 20, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
          <Logo />
          <View style={{ alignItems: "center" }}>
            <Titulo size={30}>NUEVA CONTRASEÑA</Titulo>
          </View>
          <Card>
            <Campo label="Nueva contraseña" value={pass} onChangeText={setPass} secureTextEntry autoCapitalize="none" style={inp} />
            <Campo label="Repetir contraseña" value={pass2} onChangeText={setPass2} secureTextEntry autoCapitalize="none" style={inp} />
            {msg ? <Text style={{ color: C.err, fontWeight: "700", marginBottom: 10 }}>{msg}</Text> : null}
            <Btn title="Guardar contraseña" loading={busy} onPress={guardar} />
            {onSalir && (
              <View style={{ marginTop: 10 }}>
                <Btn secondary title="Cancelar" onPress={onSalir} />
              </View>
            )}
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function ElegirMiembro({ onListo, onSalir }) {
  const [libres, setLibres] = useState(null);
  const [codigo, setCodigo] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.rpc("miembros_libres").then(({ data, error }) => {
      if (error) {
        if (Platform.OS === "web") window.alert("No se pudo cargar la lista: " + error.message);
        else Alert.alert("No se pudo cargar la lista", error.message);
      }
      setLibres(data || []);
    });
  }, []);

  async function confirmarReclamo(m) {
    setBusy(true);
    const { error } = await supabase.rpc("reclamar_miembro", { p_id: m.id, p_codigo: codigo });
    setBusy(false);
    if (error) {
      if (Platform.OS === "web") window.alert("No se pudo: " + error.message);
      else Alert.alert("No se pudo", error.message);
    } else {
      onListo();
    }
  }

  function elegir(m) {
    if (busy) return;
    if (Platform.OS === "web") {
      if (window.confirm(`¿Sos ${m.apodo}? Tu cuenta va a quedar vinculada a este integrante y solo vos vas a poder editar su perfil.`)) {
        confirmarReclamo(m);
      }
      return;
    }
    Alert.alert(`¿Sos ${m.apodo}?`, "Tu cuenta va a quedar vinculada a este integrante y solo vos vas a poder editar su perfil.", [
      { text: "No" },
      { text: "Sí, soy yo", onPress: () => confirmarReclamo(m) },
    ]);
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 20}
      >
        <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
          <View style={{ alignItems: "center" }}>
            <Titulo size={32}>¿QUÉ INTEGRANTE SOS?</Titulo>
          </View>
          <Text style={{ color: C.mut, textAlign: "center", marginBottom: 14 }}>
            Escribí el código del grupo y tocá tu nombre. Cada integrante puede vincularse con una sola cuenta.
          </Text>
          <Campo label="Código del grupo" value={codigo} onChangeText={setCodigo} autoCapitalize="none" autoCorrect={false} style={inp} />
          {libres === null ? (
            <Text style={{ textAlign: "center", color: C.mut }}>Cargando…</Text>
          ) : libres.length === 0 ? (
            <Text style={{ textAlign: "center", color: C.ink, marginVertical: 20 }}>
              Todos los integrantes ya tienen cuenta. Si te equivocaste de integrante, pedile al administrador que libere el tuyo.
            </Text>
          ) : (
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 14, justifyContent: "center", marginVertical: 10, opacity: busy ? 0.5 : 1 }}>
              {libres.map((m) => (
                <Pressable key={m.id} disabled={busy} onPress={() => elegir(m)} style={{ alignItems: "center", width: 90 }}>
                  <Avatar m={m} size={64} />
                  <Text style={{ fontWeight: "800", marginTop: 4, color: C.ink }}>{m.apodo}</Text>
                </Pressable>
              ))}
            </View>
          )}
          <View style={{ marginTop: 16 }}>
            <Btn secondary title="Cerrar sesión" onPress={onSalir} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export default function Acceso({ paso, onListo, onSalir }) {
  if (paso === "recuperar") return <NuevaClave onListo={onListo} onSalir={onSalir} />;
  return paso === "miembro" ? <ElegirMiembro onListo={onListo} onSalir={onSalir} /> : <Login />;
}
