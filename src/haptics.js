let Haptics = null;
try {
  Haptics = require("expo-haptics");
} catch (e) {}

export const tap = () => {
  try {
    Haptics?.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  } catch (e) {}
};

export const med = () => {
  try {
    Haptics?.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  } catch (e) {}
};

export const exito = () => {
  try {
    Haptics?.notificationAsync(Haptics.NotificationFeedbackType.Success);
  } catch (e) {}
};