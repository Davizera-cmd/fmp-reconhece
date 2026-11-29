import { useCallback, useEffect, useState } from "react";
import { collection, deleteDoc, doc, getDocs, orderBy, query, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";

export interface FirestoreFace {
  id: string;
  name: string;
  photoDataUrl: string;
  status: "pendente" | "aprovado";
  createdAt?: string;
}

export function useFirestoreFaces(enabled: boolean) {
  const [faces, setFaces] = useState<FirestoreFace[]>([]);
  const [loadingFaces, setLoadingFaces] = useState(false);

  const refreshFaces = useCallback(async () => {
    if (!enabled) return;
    setLoadingFaces(true);
    try {
      const q = query(collection(db, "faces"), orderBy("createdAt", "desc"));
      const snapshot = await getDocs(q);
      const list: FirestoreFace[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          name: String(data.name ?? ""),
          photoDataUrl: String(data.photoDataUrl ?? ""),
          status: data.status === "aprovado" ? "aprovado" : "pendente",
          createdAt: typeof data.createdAt === "string" ? data.createdAt : undefined,
        };
      });
      setFaces(list);
    } finally {
      setLoadingFaces(false);
    }
  }, [enabled]);

  useEffect(() => {
    refreshFaces();
  }, [refreshFaces]);

  const approveFace = async (id: string) => {
    await updateDoc(doc(db, "faces", id), { status: "aprovado" });
    setFaces((prev) => prev.map((f) => (f.id === id ? { ...f, status: "aprovado" } : f)));
  };

  const deleteFace = async (id: string) => {
    await deleteDoc(doc(db, "faces", id));
    setFaces((prev) => prev.filter((f) => f.id !== id));
  };

  return {
    pendingFaces: faces.filter((f) => f.status === "pendente"),
    approvedFaces: faces.filter((f) => f.status === "aprovado"),
    loadingFaces,
    refreshFaces,
    approveFace,
    deleteFace,
  };
}
