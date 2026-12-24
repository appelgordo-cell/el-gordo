import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Image,
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useVideoPlayer, VideoView } from "expo-video";

const VIDEO_INTRO = require("../../assets/intro.mp4");
const VIDEO_NAVIDAD = require("../../assets/navidad.mp4");

const IS_WEB = Platform.OS === "web";
const USE_NATIVE_DRIVER = !IS_WEB;

// Poné true para forzarlo hoy o false para que corra solo el 24 y 25 de diciembre
const FORZAR_NAVIDAD = false;

function usarVideoNavidad() {
  if (FORZAR_NAVIDAD) return true;
  const now = new Date();
  const mes = now.getMonth() + 1;
  const dia = now.getDate();
  return mes === 12 && (dia === 25);
}

function getWebVideoUri(asset) {
  if (typeof asset === "string") return asset;
  const resolved = Image.resolveAssetSource(asset);
  return resolved?.uri || "";
}

export default function Intro({ onTerminado }) {
  const fadeOut = useRef(new Animated.Value(1)).current;
  const webVideoRef = useRef(null);
  const doneRef = useRef(false);

  const esNavidad = usarVideoNavidad();
  const videoSource = esNavidad ? VIDEO_NAVIDAD : VIDEO_INTRO;
  const fallbackMs = esNavidad ? 15000 : 7000;

  // En web arrancamos muteado para que el navegador permita el autoplay; en nativo con audio
  const [muted, setMuted] = useState(IS_WEB);

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    Animated.timing(fadeOut, {
      toValue: 0,
      duration: 220,
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start(() => onTerminado && onTerminado());
  };

  const player = useVideoPlayer(IS_WEB ? null : videoSource, (p) => {
    if (!p) return;
    p.loop = false;
    p.muted = muted;
    p.playbackRate = esNavidad ? 1.0 : 1.25;
    p.play();
  });

  const toggleAudio = () => {
    const next = !muted;
    setMuted(next);
    if (IS_WEB && webVideoRef.current) {
      webVideoRef.current.muted = next;
      if (!next) {
        const playPromise = webVideoRef.current.play?.();
        if (playPromise && typeof playPromise.catch === "function") {
          playPromise.catch(() => {});
        }
      }
    }
    if (!IS_WEB && player) {
      player.muted = next;
    }
  };

  useEffect(() => {
    doneRef.current = false;
    fadeOut.setValue(1);

    if (IS_WEB) {
      const el = webVideoRef.current;
      if (el) {
        el.muted = muted;
        el.playbackRate = esNavidad ? 1.0 : 1.25;
        const playPromise = el.play?.();
        if (playPromise && typeof playPromise.catch === "function") {
          playPromise.catch((err) => {
            console.log("Autoplay web bloqueado o error:", err);
          });
        }
      }
      const fallbackTimer = setTimeout(finish, fallbackMs);
      return () => clearTimeout(fallbackTimer);
    }

    if (!player) return;
    player.muted = muted;
    const subEnd = player.addListener("playToEnd", finish);
    const subStatus = player.addListener("statusChange", ({ status, error }) => {
      if (status === "error") {
        console.log("Error cargando video intro:", error);
        finish();
      }
    });
    const fallbackTimer = setTimeout(finish, fallbackMs);

    return () => {
      subEnd.remove();
      subStatus.remove();
      clearTimeout(fallbackTimer);
    };
  }, [player, esNavidad, fallbackMs]);

  const webUri = IS_WEB ? getWebVideoUri(videoSource) : null;

  return (
    <Animated.View style={[s.container, { opacity: fadeOut }]}>
      {!IS_WEB && <StatusBar hidden animated />}

      {IS_WEB ? (
        <View style={s.webStage}>
          <View style={s.webPhoneFrame}>
            <video
              key={esNavidad ? "navidad" : "intro"}
              ref={webVideoRef}
              src={webUri}
              autoPlay
              muted={muted}
              playsInline
              onLoadedMetadata={() => {
                if (webVideoRef.current) {
                  webVideoRef.current.muted = muted;
                  webVideoRef.current.playbackRate = esNavidad ? 1.0 : 1.25;
                }
              }}
              onEnded={finish}
              onError={() => finish()}
              style={{
                width: "100%",
                height: "100%",
                objectFit: esNavidad ? "cover" : "contain",
                display: "block",
              }}
            />
          </View>
        </View>
      ) : (
        <View style={s.nativeStage}>
          <VideoView
            player={player}
            style={s.video}
            contentFit={esNavidad ? "cover" : "contain"}
            nativeControls={false}
            surfaceType="textureView"
          />
        </View>
      )}

      {esNavidad && (
        <View style={s.badge}>
          <Text style={s.badgeTxt}>🎄 Especial Navidad</Text>
        </View>
      )}

      <View style={s.controls}>
        <TouchableOpacity
          style={s.ctrlBtn}
          onPress={toggleAudio}
          activeOpacity={0.75}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        >
          <Text style={s.ctrlTxt}>{muted ? "🔇 Audio" : "🔊 Audio"}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={s.ctrlBtn}
          onPress={finish}
          activeOpacity={0.75}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        >
          <Text style={s.ctrlTxt}>Saltar</Text>
        </TouchableOpacity>
      </View>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    width: "100%",
    height: "100%",
    backgroundColor: "#000",
    zIndex: 999,
  },
  webStage: {
    flex: 1,
    width: "100%",
    height: "100%",
    backgroundColor: "#000",
    alignItems: "center",
    justifyContent: "center",
    padding: 12,
  },
  webPhoneFrame: {
    width: "100%",
    maxWidth: 420,
    height: "92vh",
    maxHeight: 820,
    aspectRatio: 9 / 16,
    borderRadius: 24,
    overflow: "hidden",
    backgroundColor: "#000",
  },
  nativeStage: {
    flex: 1,
    width: "100%",
    height: "100%",
    backgroundColor: "#000",
    alignItems: "center",
    justifyContent: "center",
  },
  video: {
    width: "100%",
    height: "100%",
  },
  badge: {
    position: "absolute",
    top: 24,
    left: 20,
    zIndex: 1000,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: "rgba(185, 28, 28, 0.85)",
  },
  badgeTxt: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "800",
  },
  controls: {
    position: "absolute",
    top: 24,
    right: 20,
    zIndex: 1000,
    flexDirection: "row",
    gap: 8,
  },
  ctrlBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: "rgba(0,0,0,0.65)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.22)",
  },
  ctrlTxt: {
    color: "rgba(255,255,255,0.95)",
    fontSize: 12,
    fontWeight: "700",
  },
});
