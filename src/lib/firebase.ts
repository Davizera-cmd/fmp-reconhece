import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyDyjZvIpDU7awJbholI8r-94oHyuaoc9jk",
  authDomain: "fmp-reconhece.firebaseapp.com",
  projectId: "fmp-reconhece",
  storageBucket: "fmp-reconhece.firebasestorage.app",
  messagingSenderId: "492032386720",
  appId: "1:492032386720:web:acdcf77d1cc773174e8bc5",
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
