// Conexão com o Firebase (usa os SDKs "compat" carregados no index.html).
// Exporta db (Firestore) e auth (login Google). Se algo falhar, ficam null
// e os outros módulos tratam a ausência mostrando o erro no portão de login.

const firebaseConfig = {
  apiKey: "AIzaSyDVHNvrSS0HTdPQEB3VdaPeT3zqcJjPVq4",
  authDomain: "get-quality-3122d.firebaseapp.com",
  projectId: "get-quality-3122d",
  storageBucket: "get-quality-3122d.firebasestorage.app",
  messagingSenderId: "851923681593",
  appId: "1:851923681593:web:a92cd2a1b29a841c18e8e8"
};

// `firebase` é um global injetado pelos <script> compat do index.html.
const fb = (typeof window !== "undefined" && window.firebase) ? window.firebase : null;

let db = null, auth = null;
try {
  fb.initializeApp(firebaseConfig);
  db = fb.firestore();
  auth = fb.auth();
} catch (e) { /* SDK indisponível — segue com null */ }

export { db, auth, fb as firebase };
