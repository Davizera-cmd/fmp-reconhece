import { getAdminFirestore } from "./_firebaseAdmin.js";

const FACE_MATCH_DISTANCE_THRESHOLD = 0.50;
const PHOTO_RELEASE_DISTANCE_THRESHOLD = 0.33;
const SIMILARITY_DISPLAY_REFERENCE = 0.65;
const SIMILARITY_DISPLAY_GAMMA = 0.5;

function euclideanDistance(a: number[], b: number[]): number {
  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    const diff = a[i] - b[i];
    sum += diff * diff;
  }
  return Math.sqrt(sum);
}

function distanceToConfidence(distance: number): number {
  const ratio = Math.max(0, 1 - distance / SIMILARITY_DISPLAY_REFERENCE);
  return Math.round(Math.pow(ratio, SIMILARITY_DISPLAY_GAMMA) * 100);
}

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Método não permitido." });
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
    const { descriptor } = body ?? {};
    if (
      !Array.isArray(descriptor) ||
      descriptor.length !== 128 ||
      !descriptor.every((v) => typeof v === "number" && Number.isFinite(v))
    ) {
      return res.status(400).json({ error: "Vetor facial inválido." });
    }

    const db = getAdminFirestore();
    const snapshot = await db
      .collection("faces")
      .where("status", "==", "aprovado")
      .select("name", "photoDataUrl", "descriptors", "descriptor")
      .get();

    let bestMatch: { name: string; photoDataUrl?: string; distance: number } | null = null;

    snapshot.forEach((doc) => {
      const data = doc.data();
      const descriptors: number[][] = Array.isArray(data.descriptors)
        ? data.descriptors.map((item: any) => (Array.isArray(item) ? item : item?.values)).filter(Array.isArray)
        : Array.isArray(data.descriptor)
          ? [data.descriptor]
          : [];

      for (const candidate of descriptors) {
        if (candidate.length !== 128) continue;
        const distance = euclideanDistance(descriptor, candidate);
        if (distance <= FACE_MATCH_DISTANCE_THRESHOLD && (!bestMatch || distance < bestMatch.distance)) {
          bestMatch = {
            name: String(data.name),
            photoDataUrl: typeof data.photoDataUrl === "string" ? data.photoDataUrl : undefined,
            distance,
          };
        }
      }
    });

    if (!bestMatch) {
      return res.status(200).json({ matched: false });
    }

    const confidence = distanceToConfidence(bestMatch.distance);
    const safePhotoUrl =
      bestMatch.distance <= PHOTO_RELEASE_DISTANCE_THRESHOLD
        ? bestMatch.photoDataUrl
        : undefined;

    return res.status(200).json({
      matched: true,
      name: bestMatch.name,
      photoDataUrl: safePhotoUrl,
      distance: bestMatch.distance,
      confidence,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erro interno ao reconhecer rosto.";
    return res.status(500).json({ error: message });
  }
}
