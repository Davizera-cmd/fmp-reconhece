import { getAdminFirestore } from "./_firebaseAdmin.js";

export default async function handler(req: any, res: any) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Método não permitido." });
  }

  try {
    const db = getAdminFirestore();
    const snapshot = await db
      .collection("faces")
      .select("name", "status", "createdAt")
      .get();

    const list: Array<{ name: string; status: string; createdAt?: string }> = [];

    snapshot.forEach((doc) => {
      const data = doc.data();
      list.push({
        name: String(data.name ?? ""),
        status: data.status === "aprovado" ? "aprovado" : "pendente",
        createdAt: typeof data.createdAt === "string" ? data.createdAt : undefined,
      });
    });

    list.sort((a, b) => {
      const tA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const tB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return tB - tA;
    });

    return res.status(200).json(list);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erro ao consultar status público.";
    return res.status(500).json({ error: message });
  }
}
