import React, { createContext, useContext, useEffect, useState } from "react";
import { auth, db } from "../firebase";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signOut,
} from "firebase/auth";
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  serverTimestamp,
} from "firebase/firestore";

const AuthContext = createContext();
export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loadingAuth, setLoadingAuth] = useState(true);

  // 🔹 pantau status login
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      if (u) {
        const ref = doc(db, "users", u.uid);
        const snap = await getDoc(ref);

        if (snap.exists()) {
          setUser({ uid: u.uid, email: u.email, ...snap.data() });
        } else {
          // buat dokumen minimal kalau belum ada
          const fallbackData = {
            name: u.email.split("@")[0],
            email: u.email,
            role: "karyawan",
            createdAt: serverTimestamp(),
          };
          await setDoc(ref, fallbackData);
          setUser({ uid: u.uid, ...fallbackData });
        }
      } else {
        setUser(null);
      }
      setLoadingAuth(false);
    });
    return () => unsub();
  }, []);

  // 🔹 login
  async function login(email, password) {
    return signInWithEmailAndPassword(auth, email, password);
  }

  // 🔹 registrasi user baru
  async function register({ name, email, password, department, photoBase64 }) {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    const uid = cred.user.uid;

    // batasi ukuran base64 agar tidak lebih dari 1 MB
    const safePhoto =
      photoBase64 && photoBase64.length > 900000 ? "" : photoBase64;

    await setDoc(doc(db, "users", uid), {
      uid,
      name: name || email.split("@")[0],
      email,
      department: department || "",
      role: "karyawan",
      photo: safePhoto || "",
      createdAt: serverTimestamp(),
    });

    return cred;
  }

  // 🔹 logout
  async function logout() {
    return signOut(auth);
  }

  // 🔹 update profil (buat dokumen jika belum ada)
  async function updateProfile(profile) {
    if (!user) throw new Error("No user logged in");

    const ref = doc(db, "users", user.uid);
    const snap = await getDoc(ref);

    // hindari upload base64 > 1 MB
    if (profile.photo && profile.photo.length > 900000) {
      throw new Error("Ukuran foto terlalu besar (maks 1MB)");
    }

    if (snap.exists()) {
      await updateDoc(ref, { ...profile });
    } else {
      await setDoc(ref, { ...profile, createdAt: serverTimestamp() });
    }

    setUser((prev) => ({ ...prev, ...profile }));
  }

  const value = { user, login, register, logout, updateProfile, loadingAuth };
  return (
    <AuthContext.Provider value={value}>
      {!loadingAuth && children}
    </AuthContext.Provider>
  );
}
