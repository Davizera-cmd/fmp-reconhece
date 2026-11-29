import { getAdminFirestore } from "./_firebaseAdmin.js";

const MAX_PHOTO_BASE64_LENGTH = 200_000;

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Método não permitido." });
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
    const { name, photoDataUrl, descriptor, lgpdAccepted } = body ?? {};

    if (typeof name !== "string" || name.trim().length < 2) {
      return res.status(400).json({ error: "Informe um nome válido." });
    }
    if (lgpdAccepted !== true) {
      return res.status(400).json({ error: "É obrigatório aceitar o termo de consentimento LGPD." });
    }
    if (!Array.isArray(descriptor) || descriptor.length !== 128) {
      return res.status(400).json({ error: "Vetor facial inválido." });
    }
    if (
      typeof photoDataUrl !== "string" ||
      !photoDataUrl.startsWith("data:image/") ||
      photoDataUrl.length > MAX_PHOTO_BASE64_LENGTH
    ) {
      return res.status(400).json({ error: "Imagem inválida ou acima do limite permitido." });
    }

    const db = getAdminFirestore();
    const docRef = await db.collection("faces").add({
      name: name.trim(),
      photoDataUrl,
      extraPhotos: [],
      descriptors: [{ values: descriptor }],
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
