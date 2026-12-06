import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyDVHNvrSS0HTdPQEB3VdaPeT3zqcJjPVq4",
  authDomain: "get-quality-3122d.firebaseapp.com",
  projectId: "get-quality-3122d",
  storageBucket: "get-quality-3122d.firebasestorage.app",
  messagingSenderId: "851923681593",
  appId: "1:851923681593:web:a92cd2a1b29a841c18e8e8"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);

// Donos iniciais: entram como admin no 1º login (depende das regras do Firestore).
export const OWNERS = ["higordmeneses@gmail.com"];
