export function construirBloquesTruco(puntos = 0, maxPuntos = 30) {
  const safe = Math.max(0, Math.min(maxPuntos, Number(puntos) || 0));
  const totalBloques = Math.ceil(maxPuntos / 5);
  const bloques = [];

  for (let i = 0; i < totalBloques; i++) {
    const restante = Math.max(0, Math.min(5, safe - i * 5));
    bloques.push({
      index: i,
      count: restante,
      top: restante >= 1,
      right: restante >= 2,
      bottom: restante >= 3,
      left: restante >= 4,
      diagonal: restante >= 5,
    });
  }
  return bloques;
}