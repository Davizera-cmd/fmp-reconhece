import { useState, useEffect, useCallback } from "react";
import {
  FirestoreFaceRecord,
  fetchAllFaces,
  approveFaceRecord,
  deleteFaceRecord,
  updateFaceRecordData,
  createApprovedFaceRecord,
} from "@/services/faceRepository";

export function useFirestoreFaces(enabled: boolean) {
  const [faces, setFaces] = useState<FirestoreFaceRecord[]>([]);
  const [loadingFaces, setLoadingFaces] = useState(false);
  const [errorFaces, setErrorFaces] = useState<string | null>(null);

  const refreshFaces = useCallback(async () => {
    if (!enabled) return;
    setLoadingFaces(true);
    setErrorFaces(null);
    try {
      const list = await fetchAllFaces();
      setFaces(list);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Falha ao carregar registros do Firestore.";
      setErrorFaces(msg);
    } finally {
      setLoadingFaces(false);
    }
  }, [enabled]);

  useEffect(() => {
    refreshFaces();
  }, [refreshFaces]);

  const approveFace = async (id: string) => {
    await approveFaceRecord(id);
    setFaces((prev) => prev.map((f) => (f.id === id ? { ...f, status: "aprovado" } : f)));
  };

  const deleteFace = async (id: string) => {
    await deleteFaceRecord(id);
    setFaces((prev) => prev.filter((f) => f.id !== id));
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
    setFaces((prev) =>
      prev.map((f) =>
        f.id === id
          ? {
              ...f,
              name: payload.name,
              photoDataUrl: payload.photoDataUrl,
              extraPhotos: payload.extraPhotos,
              descriptors: payload.descriptors,
            }
          : f
      )
    );
  };

  const createFace = async (payload: {
    name: string;
    photoDataUrl: string;
    extraPhotos: string[];
    descriptors: Array<{ values: number[] }>;
  }) => {
    const newId = await createApprovedFaceRecord(payload);
    await refreshFaces();
    return newId;
  };

  return {
    faces,
    pendingFaces: faces.filter((f) => f.status === "pendente"),
    approvedFaces: faces.filter((f) => f.status === "aprovado"),
    loadingFaces,
    errorFaces,
    refreshFaces,
    approveFace,
    deleteFace,
    updateFace,
    createFace,
  };
}
