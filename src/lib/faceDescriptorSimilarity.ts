export const FACE_MATCH_DISTANCE_THRESHOLD = 0.5;

const SIMILARITY_DISPLAY_REFERENCE = 0.65;
const SIMILARITY_DISPLAY_GAMMA = 0.5;

export function distanceToSimilarityPercent(
  distance: number | null | undefined,
  matchThreshold: number = FACE_MATCH_DISTANCE_THRESHOLD
): number {
  if (distance == null || Number.isNaN(distance) || distance >= matchThreshold) {
    return 0;
  }
  if (distance < 0) {
    return 100;
  }
  const t = (SIMILARITY_DISPLAY_REFERENCE - distance) / SIMILARITY_DISPLAY_REFERENCE;
  const clamped = Math.min(1, Math.max(0, t));
  return Math.round(100 * clamped ** SIMILARITY_DISPLAY_GAMMA);
}

export function logFaceMatchDebug(
  context: string,
  distance: number,
  displayPercent: number
): void {
  if (!import.meta.env.DEV) return;
  const payload = {
    distancia: Number(distance.toFixed(4)),
    limiarMatch: FACE_MATCH_DISTANCE_THRESHOLD,
    referenciaExibicao: SIMILARITY_DISPLAY_REFERENCE,
    gama: SIMILARITY_DISPLAY_GAMMA,
    percentualExibido: displayPercent,
  };
  if (typeof globalThis !== "undefined" && "console" in globalThis) {
    globalThis.console.debug(`[reconhecimento-facial] ${context}`, payload);
  }
}
