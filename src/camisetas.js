import React from "react";
import Svg, { Path, Rect, G, ClipPath, Defs } from "react-native-svg";

// Silueta base de la camiseta
const SILUETA =
  "M 34 12 L 50 18 L 66 12 L 94 26 L 86 48 L 74 43 L 74 92 L 26 92 L 26 43 L 14 48 L 6 26 Z";

export function Camiseta({ equipo, size = 34 }) {
  const n = String(equipo || "").trim().toLowerCase();
  const esLechester = n.includes("lechester");
  const esBorbotones = n.includes("borboton");

  if (!esLechester && !esBorbotones) {
    return (
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Path d={SILUETA} fill="#9CA3AF" stroke="#111827" strokeWidth="3" strokeLinejoin="round" />
      </Svg>
    );
  }

  if (esLechester) {
    // Lechester: Naranja estilo Holanda '88 con cuello blanco/naranja y 3 tiras blancas
    return (
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Defs>
          <ClipPath id="clipL">
            <Path d={SILUETA} />
          </ClipPath>
        </Defs>

        <G clipPath="url(#clipL)">
          {/* Base naranja */}
          <Rect x="0" y="0" width="100" height="100" fill="#EA580C" />

          {/* Trama geométrica sutil estilo retro */}
          <Path d="M 26 36 L 50 24 L 74 36 L 50 48 Z" fill="#FB923C" opacity="0.45" />
          <Path d="M 26 54 L 50 42 L 74 54 L 50 66 Z" fill="#FFF7ED" opacity="0.28" />
          <Path d="M 26 72 L 50 60 L 74 72 L 50 84 Z" fill="#FB923C" opacity="0.45" />
          <Path d="M 50 18 L 50 92" stroke="#FED7AA" strokeWidth="1.5" opacity="0.5" />

          {/* Tres tiras blancas en hombros */}
          <Path d="M 10 25 L 32 14 M 12 29 L 34 18 M 14 33 L 36 22" stroke="#FFFFFF" strokeWidth="2.2" />
          <Path d="M 90 25 L 68 14 M 88 29 L 66 18 M 86 33 L 64 22" stroke="#FFFFFF" strokeWidth="2.2" />

          {/* Cuello en V blanco con borde naranja */}
          <Path d="M 35 12 L 50 27 L 65 12 L 60 10 L 50 21 L 40 10 Z" fill="#FFFFFF" />
          <Path d="M 39 11 L 50 22 L 61 11" fill="none" stroke="#EA580C" strokeWidth="1.8" />

          {/* Escudo negro en el pecho */}
          <Rect x="57" y="31" width="8" height="10" rx="2" fill="#111827" />
        </G>

        {/* Contorno limpio */}
        <Path d={SILUETA} fill="none" stroke="#9A3412" strokeWidth="2.8" strokeLinejoin="round" />
      </Svg>
    );
  }

  // Borbotones: Franjas horizontales verdes y blancas estilo Celtic con 3 tiras negras
  const franjas = [16, 28, 40, 52, 64, 76, 88];
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Defs>
        <ClipPath id="clipB">
          <Path d={SILUETA} />
        </ClipPath>
      </Defs>

      <G clipPath="url(#clipB)">
        {/* Base blanca */}
        <Rect x="0" y="0" width="100" height="100" fill="#FFFFFF" />

        {/* Franjas horizontales verde esmeralda */}
        {franjas.map((y, idx) => (
          <Rect key={idx} x="0" y={y} width="100" height="6.5" fill="#15803D" />
        ))}

        {/* Hombros blancos para las 3 tiras negras */}
        <Path d="M 6 26 L 34 12 L 38 22 L 12 35 Z" fill="#FFFFFF" />
        <Path d="M 94 26 L 66 12 L 62 22 L 88 35 Z" fill="#FFFFFF" />

        {/* Tres tiras negras en hombros */}
        <Path d="M 10 25 L 32 14 M 12 29 L 34 18 M 14 33 L 36 22" stroke="#111827" strokeWidth="2.2" />
        <Path d="M 90 25 L 68 14 M 88 29 L 66 18 M 86 33 L 64 22" stroke="#111827" strokeWidth="2.2" />

        {/* Cuello redondo blanco con vivo verde */}
        <Path d="M 36 12 Q 50 24 64 12 L 60 10 Q 50 19 40 10 Z" fill="#FFFFFF" stroke="#15803D" strokeWidth="1.5" />

        {/* Escudo circular verde en el pecho */}
        <Rect x="57" y="30" width="9" height="9" rx="4.5" fill="#15803D" stroke="#FBBF24" strokeWidth="1.2" />
      </G>

      {/* Contorno limpio */}
      <Path d={SILUETA} fill="none" stroke="#14532D" strokeWidth="2.8" strokeLinejoin="round" />
    </Svg>
  );
}