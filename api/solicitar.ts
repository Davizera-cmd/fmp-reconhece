import { getAdminFirestore } from "./_firebaseAdmin.js";

const MAX_PHOTO_BASE64_LENGTH = 250_000;
const MAX_EXTRA_PHOTOS = 4;
const MAX_NAME_LENGTH = 100;
const IMAGE_DATA_URL_REGEX = /^data:image\/(jpeg|jpg|png|webp);base64,/i;

function isValidDescriptor(vals: unknown): vals is number[] {
  return (
    Array.isArray(vals) &&
    vals.length === 128 &&
    vals.every((v) => typeof v === "number" && Number.isFinite(v))
  );
}

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Método não permitido." });
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
    const { name, photoDataUrl, extraPhotos, descriptors, descriptor, lgpdAccepted } = body ?? {};

    if (typeof name !== "string" || name.trim().length < 2 || name.trim().length > MAX_NAME_LENGTH) {
      return res.status(400).json({ error: `Informe um nome válido (entre 2 e ${MAX_NAME_LENGTH} caracteres).` });
    }
    if (lgpdAccepted !== true) {
      return res.status(400).json({ error: "É obrigatório aceitar o termo de consentimento LGPD." });
    }

    const validatedExtraPhotos: string[] = [];
    if (Array.isArray(extraPhotos)) {
      if (extraPhotos.length > MAX_EXTRA_PHOTOS) {
        return res.status(400).json({ error: `Máximo de ${MAX_EXTRA_PHOTOS} fotos complementares permitidas.` });
      }
      for (const item of extraPhotos) {
        if (typeof item === "string" && IMAGE_DATA_URL_REGEX.test(item) && item.length <= MAX_PHOTO_BASE64_LENGTH) {
          validatedExtraPhotos.push(item);
        } else {
          return res.status(400).json({ error: "Uma das fotos complementares ultrapassa o limite ou formato." });
        }
      }
    }

    let allDescriptors: Array<{ values: number[] }> = [];
    if (Array.isArray(descriptors) && descriptors.length > 0) {
      for (const desc of descriptors) {
        const vals = Array.isArray(desc) ? desc : desc?.values;
        if (isValidDescriptor(vals)) {
          allDescriptors.push({ values: vals });
        }
      }
    } else if (isValidDescriptor(descriptor)) {
      allDescriptors = [{ values: descriptor }];
    }

    if (allDescriptors.length === 0) {
      return res.status(400).json({ error: "Nenhum vetor biométrico válido informado." });
    }

    if (
      typeof photoDataUrl !== "string" ||
      !IMAGE_DATA_URL_REGEX.test(photoDataUrl) ||
      photoDataUrl.length > MAX_PHOTO_BASE64_LENGTH
    ) {
      return res.status(400).json({ error: "Imagem principal inválida ou acima do limite permitido." });
    }

    const db = getAdminFirestore();
    const docRef = await db.collection("faces").add({
      name: name.trim(),
      photoDataUrl,
      extraPhotos: validatedExtraPhotos,
      descriptors: allDescriptors,
      status: "pendente",
      lgpdAccepted: true,
      createdAt: new Date().toISOString(),
    });

    return res.status(201).json({ id: docRef.id, status: "pendente" });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erro interno ao registrar solicitação.";
    return res.status(500).json({ error: message });
  }
}
