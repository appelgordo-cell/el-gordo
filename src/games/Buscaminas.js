import React, { useEffect, useMemo, useRef, useState } from "react";
import { View, Text, Pressable, Dimensions } from "react-native";
import { C, F } from "../theme";
import { rng, mmss } from "../util";
import { Btn, Confetti } from "../ui";

const ROWS = 8;
const COLS = 8;
const MINAS = 10;
const CS = Math.floor((Math.min(Dimensions.get("window").width - 32, 400) - 12) / COLS);

const NUM_COLOR = {
  1: "#1d4ed8",
  2: "#15803d",
  3: "#b91c1c",
  4: "#6d28d9",
  5: "#9a3412",
  6: "#0f766e",
  7: "#111827",
  8: "#4b5563",
};

function vecinos(r, c) {
  const out = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS) out.push([nr, nc]);
    }
  }
  return out;
}

function crearTablero(seed, safeR, safeC) {
  const R = rng(`${seed}-${safeR}-${safeC}`);
  const minas = new Set();
  const prohibidas = new Set([`${safeR},${safeC}`]);
  vecinos(safeR, safeC).forEach(([r, c]) => prohibidas.add(`${r},${c}`));

  const pool = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const k = `${r},${c}`;
      if (!prohibidas.has(k)) pool.push(k);
    }
  }
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(R() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  for (let i = 0; i < Math.min(MINAS, pool.length); i++) minas.add(pool[i]);

  const grid = Array.from({ length: ROWS }, (_, r) =>
    Array.from({ length: COLS }, (_, c) => {
      if (minas.has(`${r},${c}`)) return -1;
      return vecinos(r, c).filter(([nr, nc]) => minas.has(`${nr},${nc}`)).length;
    })
  );
  return { grid, minas };
}

export default function Buscaminas({ seed, onFin }) {
  const [board, setBoard] = useState(null);
  const [rev, setRev] = useState(() => new Set());
  const [flags, setFlags] = useState(() => new Set());
  const [modoBandera, setModoBandera] = useState(false);
  const [seg, setSeg] = useState(0);
  const [fin, setFin] = useState(null);
  const [conf, setConf] = useState(false);
  const [intentos, setIntentos] = useState(0);
  const t0 = useRef(null);

  useEffect(() => {
    setBoard(null);
    setRev(new Set());
    setFlags(new Set());
    setModoBandera(false);
    setSeg(0);
    setFin(null);
    setConf(false);
    setIntentos(0);
    t0.current = null;
  }, [seed]);

  useEffect(() => {
    if (!t0.current || fin) return;
    const id = setInterval(() => setSeg(Math.floor((Date.now() - t0.current) / 1000)), 1000);
    return () => clearInterval(id);
  }, [fin]);

  const restantesMinas = useMemo(() => Math.max(0, MINAS - flags.size), [flags]);

  function revelarZona(grid, startR, startC, baseRev) {
    const next = new Set(baseRev);
    const stack = [[startR, startC]];
    while (stack.length) {
      const [r, c] = stack.pop();
      const k = `${r},${c}`;
      if (next.has(k)) continue;
      next.add(k);
      if (grid[r][c] === 0) {
        vecinos(r, c).forEach(([nr, nc]) => {
          if (!next.has(`${nr},${nc}`)) stack.push([nr, nc]);
        });
      }
    }
    return next;
  }

  function alternarBandera(r, c) {
    if (fin) return;
    const k = `${r},${c}`;
    if (rev.has(k)) return;
    const nf = new Set(flags);
    if (nf.has(k)) nf.delete(k);
    else nf.add(k);
    setFlags(nf);
  }

  function finalizarPartida(res, confeti = false) {
    setFin(res);
    setConf(confeti);
    onFin(res);
  }

  function chequearVictoria(nextRev, nextIntentos) {
    const totalSeguras = ROWS * COLS - MINAS;
    if (nextRev.size >= totalSeguras) {
      const s = t0.current ? Math.floor((Date.now() - t0.current) / 1000) : 0;
      finalizarPartida(
        {
          puntos: Math.max(30, 260 - Math.floor(s / 2)),
          tiempo_seg: s,
          intentos: nextIntentos,
          detalle: { minas: MINAS, gano: true },
        },
        true
      );
      return true;
    }
    return false;
  }

  function tocar(r, c) {
    if (fin) return;
    const k = `${r},${c}`;

    if (modoBandera) {
      alternarBandera(r, c);
      return;
    }

    if (flags.has(k)) return;

    let activeBoard = board;
    if (!activeBoard) {
      t0.current = Date.now();
      activeBoard = crearTablero(seed, r, c);
      setBoard(activeBoard);
    }

    // CHORD: tocar un número ya descubierto
    if (rev.has(k)) {
      const val = activeBoard.grid[r][c];
      if (val <= 0) return;

      const vecs = vecinos(r, c);
      const cantBanderas = vecs.filter(([nr, nc]) => flags.has(`${nr},${nc}`)).length;
      if (cantBanderas !== val) return;

      const nextIntentos = intentos + 1;
      setIntentos(nextIntentos);

      let nextRev = new Set(rev);
      let pisoMina = false;

      for (const [nr, nc] of vecs) {
        const nk = `${nr},${nc}`;
        if (flags.has(nk) || nextRev.has(nk)) continue;
        if (activeBoard.grid[nr][nc] === -1) {
          pisoMina = true;
          nextRev.add(nk);
        } else {
          nextRev = revelarZona(activeBoard.grid, nr, nc, nextRev);
        }
      }

      if (pisoMina) {
        setRev(new Set([...nextRev, ...activeBoard.minas]));
        const s = t0.current ? Math.floor((Date.now() - t0.current) / 1000) : 0;
        finalizarPartida({
          puntos: 0,
          tiempo_seg: s,
          intentos: nextIntentos,
          detalle: { minas: MINAS, gano: false },
        });
        return;
      }

      setRev(nextRev);
      chequearVictoria(nextRev, nextIntentos);
      return;
    }

    // ABRIR celda nueva
    const nextIntentos = intentos + 1;
    setIntentos(nextIntentos);

    if (activeBoard.grid[r][c] === -1) {
      setRev(new Set([...rev, ...activeBoard.minas]));
      const s = t0.current ? Math.floor((Date.now() - t0.current) / 1000) : 0;
      finalizarPartida({
        puntos: 0,
        tiempo_seg: s,
        intentos: nextIntentos,
        detalle: { minas: MINAS, gano: false },
      });
      return;
    }

    const nextRev = revelarZona(activeBoard.grid, r, c, rev);
    setRev(nextRev);
    chequearVictoria(nextRev, nextIntentos);
  }

  return (
    <View style={{ flex: 1, alignItems: "center", padding: 12 }}>
      <Text style={{ fontFamily: F.display, fontSize: 28, color: C.ink, marginBottom: 6 }}>
        {fin
          ? fin.puntos
            ? `¡Limpiado! ${mmss(fin.tiempo_seg)} · +${fin.puntos} pts`
            : `💥 ¡Bomba! ${mmss(fin.tiempo_seg)}`
          : `🚩 ${restantesMinas}   ·   ⏱ ${mmss(seg)}`}
      </Text>

      <View style={{ flexDirection: "row", gap: 10, marginBottom: 12 }}>
        <Btn title="💣 Abrir" secondary={modoBandera} onPress={() => setModoBandera(false)} />
        <Btn title="🚩 Bandera" secondary={!modoBandera} onPress={() => setModoBandera(true)} />
      </View>

      <View style={{ borderWidth: 3, borderColor: C.ink, backgroundColor: C.card, padding: 4, borderRadius: 8 }}>
        {Array.from({ length: ROWS }, (_, r) => (
          <View key={r} style={{ flexDirection: "row" }}>
            {Array.from({ length: COLS }, (_, c) => {
              const k = `${r},${c}`;
              const isRev = rev.has(k);
              const isFlag = flags.has(k);
              const val = board ? board.grid[r][c] : 0;

              let label = "";
              if (isRev) {
                if (val === -1) label = "💣";
                else if (val > 0) label = String(val);
              } else if (isFlag) {
                label = "🚩";
              }

              return (
                <Pressable
                  key={c}
                  onPress={() => tocar(r, c)}
                  onLongPress={() => alternarBandera(r, c)}
                  delayLongPress={220}
                  style={{
                    width: CS,
                    height: CS,
                    margin: 1,
                    borderRadius: 5,
                    borderWidth: 1.5,
                    borderColor: C.ink,
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: isRev ? (val === -1 ? "#fecaca" : "#ebe3c2") : C.or,
                  }}
                >
                  <Text
                    style={{
                      fontSize: CS * 0.48,
                      fontWeight: "900",
                      color: val > 0 ? NUM_COLOR[val] || C.ink : C.ink,
                    }}
                  >
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>

      <Confetti show={conf} onEnd={() => setConf(false)} />
    </View>
  );
}
