import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

export function getAdminFirestore() {
  if (getApps().length === 0) {
    const rawServiceAccount = process.env.FIREBASE_SERVICE_ACCOUNT;
    if (!rawServiceAccount) {
      throw new Error("Variável de ambiente FIREBASE_SERVICE_ACCOUNT não configurada.");
    }
    const serviceAccount = JSON.parse(rawServiceAccount);
    initializeApp({
      credential: cert(serviceAccount),
    });
  }
  return getFirestore();
}
