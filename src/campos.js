import React, { useState } from "react";
import { View, Text, TextInput, Pressable, Modal, Platform, StyleSheet } from "react-native";
import { C } from "./theme";
import { Btn } from "./ui";
import DateTimePicker from "./pickerNativo";

const estiloWeb = {
  width: "100%",
  boxSizing: "border-box",
  minHeight: 50,
  padding: 10,
  fontSize: 16,
  border: `1.5px solid ${C.ln}`,
  borderRadius: 12,
  background: C.soft,
  color: C.ink,
  fontFamily: "inherit",
};

const getLbl = () => ({ fontSize: 13, fontWeight: "800", color: C.mut, marginBottom: 4 });

export function Campo({ label, placeholder, style, secureTextEntry, ...p }) {
  const [ver, setVer] = useState(false);
  let l = label, h = placeholder;
  if (!l && typeof placeholder === "string" && placeholder) {
    const m = placeholder.match(/^(.*?)\s*\((.*)\)\s*$/);
    if (m) {
      l = m[1];
      h = m[2];
    } else {
      l = placeholder;
      h = "";
    }
  }
  const { flex, ...resto } = StyleSheet.flatten(style) || {};
  const input = (
    <TextInput
      placeholder={h}
      placeholderTextColor={C.mut}
      secureTextEntry={!!secureTextEntry && !ver}
      style={[
        {
          minHeight: 50,
          backgroundColor: C.soft,
          borderWidth: 1,
          borderColor: C.ln,
          borderRadius: 12,
          padding: 12,
          fontSize: 16,
          color: C.ink,
          textAlignVertical: p.multiline ? "top" : "center",
        },
        resto,
        { backgroundColor: C.soft, borderColor: C.ln, color: C.ink },
        secureTextEntry ? { paddingRight: 54 } : null,
      ]}
      {...p}
    />
  );
  return (
    <View style={flex ? { flex } : undefined}>
      {l ? <Text numberOfLines={1} style={getLbl()}>{l}</Text> : null}
      {secureTextEntry ? (
        <View>
          {input}
          <Pressable
            onPress={() => setVer(!ver)}
            hitSlop={6}
            accessibilityLabel={ver ? "Ocultar contraseña" : "Ver contraseña"}
            style={{ position: "absolute", right: 0, top: 0, width: 52, height: 50, alignItems: "center", justifyContent: "center" }}
          >
            <Text style={{ fontSize: 22 }}>{ver ? "🙈" : "👁️"}</Text>
          </Pressable>
        </View>
      ) : (
        input
      )}
    </View>
  );
}

const aDate = (s) => {
  if (s && /^\d{4}-\d{2}-\d{2}$/.test(s)) {
    const [y, m, d] = s.split("-").map(Number);
    return new Date(y, m - 1, d);
  }
  return null;
};
const aStr = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const verFecha = (s) => (s && /^\d{4}-\d{2}-\d{2}$/.test(s) ? s.split("-").reverse().join("-") : "");

export function FechaCampo({ label, value, onChange, min, max, ini, opcional, mb = 10 }) {
  const [abierto, setAbierto] = useState(false);
  const base = aDate(value) || aDate(ini) || new Date();
  const props = { value: base, mode: "date", minimumDate: aDate(min) || undefined, maximumDate: aDate(max) || undefined };

  if (Platform.OS === "web")
    return (
      <View style={{ marginBottom: mb }}>
        {label ? <Text numberOfLines={1} style={getLbl()}>{label}</Text> : null}
        <input type="date" value={value || ""} min={min || undefined} max={max || undefined} onChange={(e) => onChange(e.target.value)} style={estiloWeb} />
        {opcional && value ? (
          <Pressable onPress={() => onChange("")} hitSlop={8}>
            <Text style={{ color: C.or, fontWeight: "800", marginTop: 4 }}>Quitar fecha</Text>
          </Pressable>
        ) : null}
      </View>
    );

  return (
    <View style={{ marginBottom: mb }}>
      {label ? <Text numberOfLines={1} style={getLbl()}>{label}</Text> : null}
      <Pressable
        onPress={() => setAbierto(true)}
        style={{
          backgroundColor: C.soft,
          borderWidth: 1,
          borderColor: C.ln,
          borderRadius: 12,
          padding: 12,
          minHeight: 50,
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <Text style={{ fontSize: 16, color: value ? C.ink : C.mut }}>{value ? verFecha(value) : ""}</Text>
        <Text style={{ fontSize: 20 }}>📅</Text>
      </Pressable>
      {opcional && value ? (
        <Pressable onPress={() => onChange("")} hitSlop={8}>
          <Text style={{ color: C.or, fontWeight: "800", marginTop: 4 }}>Quitar fecha</Text>
        </Pressable>
      ) : null}
      {abierto && Platform.OS === "android" && (
        <DateTimePicker
          {...props}
          display="calendar"
          onChange={(e, d) => {
            setAbierto(false);
            if (e.type === "set" && d) onChange(aStr(d));
          }}
        />
      )}
      {abierto && Platform.OS === "ios" && (
        <Modal transparent animationType="slide">
          <View style={{ flex: 1, justifyContent: "flex-end", backgroundColor: "#0008" }}>
            <View style={{ backgroundColor: C.card, padding: 16, paddingBottom: 30 }}>
              <DateTimePicker
                {...props}
                display="inline"
                themeVariant={C.dark ? "dark" : "light"}
                onChange={(e, d) => {
                  if (d) onChange(aStr(d));
                }}
              />
              <Btn
                title="Listo"
                onPress={() => {
                  if (!value) onChange(aStr(base));
                  setAbierto(false);
                }}
              />
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
}

const hh = (d) => `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;

export function HoraCampo({ label, value, onChange, mb = 10 }) {
  const [abierto, setAbierto] = useState(false);
  const base = new Date();
  if (value && /^\d{2}:\d{2}$/.test(value)) {
    const [h, m] = value.split(":").map(Number);
    base.setHours(h, m, 0, 0);
  }

  if (Platform.OS === "web")
    return (
      <View style={{ marginBottom: mb }}>
        {label ? <Text numberOfLines={1} style={getLbl()}>{label}</Text> : null}
        <input type="time" value={value || ""} onChange={(e) => onChange(e.target.value)} style={estiloWeb} />
      </View>
    );

  return (
    <View style={{ marginBottom: mb }}>
      {label ? <Text numberOfLines={1} style={getLbl()}>{label}</Text> : null}
      <Pressable
        onPress={() => setAbierto(true)}
        style={{
          backgroundColor: C.soft,
          borderWidth: 1,
          borderColor: C.ln,
          borderRadius: 12,
          padding: 12,
          minHeight: 50,
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <Text style={{ fontSize: 16, color: value ? C.ink : C.mut }}>{value || "hh:mm · tocá para elegir"}</Text>
        <Text style={{ fontSize: 20 }}>🕒</Text>
      </Pressable>
      {abierto && Platform.OS === "android" && (
        <DateTimePicker
          value={base}
          mode="time"
          is24Hour
          display="default"
          onChange={(e, d) => {
            setAbierto(false);
            if (e.type === "set" && d) onChange(hh(d));
          }}
        />
      )}
      {abierto && Platform.OS === "ios" && (
        <Modal transparent animationType="slide">
          <View style={{ flex: 1, justifyContent: "flex-end", backgroundColor: "#0008" }}>
            <View style={{ backgroundColor: C.card, padding: 16, paddingBottom: 30 }}>
              <DateTimePicker
                value={base}
                mode="time"
                is24Hour
                display="spinner"
                themeVariant={C.dark ? "dark" : "light"}
                onChange={(e, d) => {
                  if (d) onChange(hh(d));
                }}
              />
              <Btn
                title="Listo"
                onPress={() => {
                  if (!value) onChange(hh(base));
                  setAbierto(false);
                }}
              />
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
}