import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  updateDoc,
  addDoc,
} from "firebase/firestore";
import { db } from "@/lib/firebase";

export interface FirestoreFaceRecord {
  id: string;
  name: string;
  photoDataUrl: string;
  extraPhotos?: string[];
  descriptors?: Array<{ values: number[] }>;
  status: "pendente" | "aprovado";
  createdAt?: string;
  lgpdAccepted?: boolean;
}

export async function fetchAllFaces(): Promise<FirestoreFaceRecord[]> {
  const q = query(collection(db, "faces"), orderBy("createdAt", "desc"));
  const snapshot = await getDocs(q);
  return snapshot.docs.map((d) => {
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
}

export async function approveFaceRecord(id: string): Promise<void> {
  await updateDoc(doc(db, "faces", id), { status: "aprovado" });
}

export async function deleteFaceRecord(id: string): Promise<void> {
  await deleteDoc(doc(db, "faces", id));
}

export async function updateFaceRecordData(
  id: string,
  payload: {
    name: string;
    photoDataUrl: string;
    extraPhotos: string[];
    descriptors: Array<{ values: number[] }>;
  }
): Promise<void> {
  await updateDoc(doc(db, "faces", id), {
    name: payload.name.trim(),
    photoDataUrl: payload.photoDataUrl,
    extraPhotos: payload.extraPhotos,
    descriptors: payload.descriptors,
  });
}

export async function createApprovedFaceRecord(payload: {
  name: string;
  photoDataUrl: string;
  extraPhotos: string[];
  descriptors: Array<{ values: number[] }>;
}): Promise<string> {
  const docRef = await addDoc(collection(db, "faces"), {
    name: payload.name.trim(),
    photoDataUrl: payload.photoDataUrl,
    extraPhotos: payload.extraPhotos,
    descriptors: payload.descriptors,
    status: "aprovado",
    lgpdAccepted: true,
    createdAt: new Date().toISOString(),
  });
  return docRef.id;
}
