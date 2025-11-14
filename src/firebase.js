import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyBkOFcZVr4pCO3SbaySJvZ1s1WOagPprXc",
  authDomain: "appp-b8f8a.firebaseapp.com",
  projectId: "appp-b8f8a",
  storageBucket: "appp-b8f8a.appspot.com", // ✅ diganti ke appspot.com
  messagingSenderId: "79512997863",
  appId: "1:79512997863:web:f1e76397259bb64550b742",
  measurementId: "G-GXQL35YCHN",
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
export const storage = getStorage(app);
