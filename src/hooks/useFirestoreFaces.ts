import { useState, useEffect } from "react";
import { collection, onSnapshot, orderBy, query } from "firebase/firestore";
import { db } from "@/lib/firebase";
import {
  FirestoreFaceRecord,
  approveFaceRecord,
  deleteFaceRecord,
  updateFaceRecordData,
  createApprovedFaceRecord,
} from "@/services/faceRepository";

export function useFirestoreFaces(enabled: boolean) {
  const [faces, setFaces] = useState<FirestoreFaceRecord[]>([]);
  const [loadingFaces, setLoadingFaces] = useState(false);
  const [errorFaces, setErrorFaces] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled) return;

    setLoadingFaces(true);
    const q = query(collection(db, "faces"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const list: FirestoreFaceRecord[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            name: String(data.name ?? ""),
            photoDataUrl: String(data.photoDataUrl ?? ""),
            extraPhotos: Array.isArray(data.extraPhotos) ? data.extraPhotos : [],
            descriptors: Array.isArray(data.descriptors) ? data.descriptors : [],
            status: data.status === "aprovado" ? "aprovado" : "pendente",
            createdAt: typeof data.createdAt === "string" ? data.createdAt : undefined,
            lgpdAccepted: Boolean(data.lgpdAccepted),
          };
        });
        setFaces(list);
        setLoadingFaces(false);
      },
      (err) => {
        setErrorFaces(err.message || "Erro no realtime do Firestore.");
        setLoadingFaces(false);
      }
    );

    return () => unsubscribe();
  }, [enabled]);

  const approveFace = async (id: string) => {
    await approveFaceRecord(id);
  };

  const deleteFace = async (id: string) => {
    await deleteFaceRecord(id);
  };

  const updateFace = async (
    id: string,
    payload: {
      name: string;
      photoDataUrl: string;
      extraPhotos: string[];
      descriptors: Array<{ values: number[] }>;
    }
  ) => {
    await updateFaceRecordData(id, payload);
  };

  const createFace = async (payload: {
    name: string;
    photoDataUrl: string;
    extraPhotos: string[];
    descriptors: Array<{ values: number[] }>;
  }) => {
    return await createApprovedFaceRecord(payload);
  };

  return {
    faces,
    pendingFaces: faces.filter((f) => f.status === "pendente"),
    approvedFaces: faces.filter((f) => f.status === "aprovado"),
    loadingFaces,
    errorFaces,
    approveFace,
    deleteFace,
    updateFace,
    createFace,
  };
}
