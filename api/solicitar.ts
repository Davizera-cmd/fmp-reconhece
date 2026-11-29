import { getAdminFirestore } from "./_firebaseAdmin.js";

const MAX_PHOTO_BASE64_LENGTH = 250_000;
const MAX_EXTRA_PHOTOS = 4;

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Método não permitido." });
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
    const { name, photoDataUrl, extraPhotos, descriptors, descriptor, lgpdAccepted } = body ?? {};

    if (typeof name !== "string" || name.trim().length < 2) {
      return res.status(400).json({ error: "Informe um nome válido." });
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
        if (typeof item === "string" && item.startsWith("data:image/") && item.length <= MAX_PHOTO_BASE64_LENGTH) {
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
        if (Array.isArray(vals) && vals.length === 128) {
          allDescriptors.push({ values: vals });
        }
      }
    } else if (Array.isArray(descriptor) && descriptor.length === 128) {
      allDescriptors = [{ values: descriptor }];
    }

    if (allDescriptors.length === 0) {
      return res.status(400).json({ error: "Nenhum vetor biométrico válido informado." });
    }

    if (
      typeof photoDataUrl !== "string" ||
      !photoDataUrl.startsWith("data:image/") ||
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
