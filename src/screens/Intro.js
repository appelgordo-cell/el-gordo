import React, { useEffect, useRef } from "react";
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
const IS_WEB = Platform.OS === "web";
const USE_NATIVE_DRIVER = !IS_WEB;

function getWebVideoUri(asset) {
  if (typeof asset === "string") return asset;
  const resolved = Image.resolveAssetSource(asset);
  return resolved?.uri || "";
}

export default function Intro({ onTerminado }) {
  const fadeOut = useRef(new Animated.Value(1)).current;
  const webVideoRef = useRef(null);
  const doneRef = useRef(false);

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    Animated.timing(fadeOut, {
      toValue: 0,
      duration: 220,
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start(() => onTerminado && onTerminado());
  };

  const player = useVideoPlayer(IS_WEB ? null : VIDEO_INTRO, (p) => {
    if (!p) return;
    p.loop = false;
    p.muted = true;
    p.playbackRate = 1.25;
    p.play();
  });

  useEffect(() => {
    if (IS_WEB) {
      const el = webVideoRef.current;
      if (el) {
        el.muted = true;
        el.playbackRate = 1.25;
        const playPromise = el.play?.();
        if (playPromise && typeof playPromise.catch === "function") {
          playPromise.catch((err) => {
            console.log("Autoplay web bloqueado o error:", err);
          });
        }
      }
      const fallbackTimer = setTimeout(finish, 7000);
      return () => clearTimeout(fallbackTimer);
    }

    if (!player) return;
    const subEnd = player.addListener("playToEnd", finish);
    const subStatus = player.addListener("statusChange", ({ status, error }) => {
      if (status === "error") {
        console.log("Error cargando video intro:", error);
        finish();
      }
    });
    const fallbackTimer = setTimeout(finish, 7000);

    return () => {
      subEnd.remove();
      subStatus.remove();
      clearTimeout(fallbackTimer);
    };
  }, [player]);

  const webUri = IS_WEB ? getWebVideoUri(VIDEO_INTRO) : null;

  return (
    <Animated.View style={[s.container, { opacity: fadeOut }]}>
      {!IS_WEB && <StatusBar hidden animated />}

      {IS_WEB ? (
        <View style={s.webStage}>
          <video
            ref={webVideoRef}
            src={webUri}
            autoPlay
            muted
            playsInline
            onLoadedMetadata={() => {
              if (webVideoRef.current) {
                webVideoRef.current.playbackRate = 1.25;
              }
            }}
            onEnded={finish}
            onError={() => finish()}
            style={{
              width: "100%",
              height: "100%",
              maxWidth: "480px",
              maxHeight: "92vh",
              objectFit: "contain",
              display: "block",
            }}
          />
        </View>
      ) : (
        <VideoView
          player={player}
          style={s.video}
          contentFit="cover"
          nativeControls={false}
          surfaceType="textureView"
        />
      )}

      <TouchableOpacity
        style={s.skip}
        onPress={finish}
        activeOpacity={0.7}
        hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
      >
        <Text style={s.skipTxt}>Saltar</Text>
      </TouchableOpacity>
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
  },
  video: {
    ...StyleSheet.absoluteFillObject,
    width: "100%",
    height: "100%",
  },
  skip: {
    position: "absolute",
    top: 24,
    right: 20,
    zIndex: 1000,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: "rgba(0,0,0,0.55)",
  },
  skipTxt: {
    color: "rgba(255,255,255,0.9)",
    fontSize: 12,
    fontWeight: "700",
  },
});
