import { Alert, Platform } from "react-native";

// En la versión web Alert.alert no existe: se reemplaza por los cuadros del navegador.
if (Platform.OS === "web") {
  Alert.alert = (titulo, mensaje, botones) => {
    const texto = [titulo, mensaje].filter(Boolean).join("\n\n");
    const bs = Array.isArray(botones) ? botones : [];
    if (bs.length <= 1) { window.alert(texto); if (bs[0] && bs[0].onPress) bs[0].onPress(); return; }
    const cancelar = bs.find((b) => b.style === "cancel" || /^(cancelar|no)$/i.test(b.text || ""));
    const accion = [...bs].reverse().find((b) => b !== cancelar);
    if (window.confirm(texto)) { if (accion && accion.onPress) accion.onPress(); }
    else if (cancelar && cancelar.onPress) cancelar.onPress();
  };
}
