// src/pages/Login.jsx
import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { toBase64 } from "../utils/toBase64";
import { useNavigate } from "react-router-dom";

export default function Login() {
  const { login, register } = useAuth();
  const [isRegister, setIsRegister] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const [form, setForm] = useState({
    email: "",
    password: "",
    name: "",
    department: "",
    photoFile: null,
  });

  const handleChange = (e) => {
    const { id, value, files } = e.target;
    if (id === "regPhoto") setForm((f) => ({ ...f, photoFile: files[0] }));
    else setForm((f) => ({ ...f, [id]: value }));
  };

  async function handleLogin(e) {
    e.preventDefault();
    setLoading(true);
    try {
      await login(form.email, form.password);
      navigate("/");
    } catch (err) {
      alert("Login gagal: " + err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleRegister(e) {
    e.preventDefault();
    setLoading(true);
    try {
      const base64 = form.photoFile ? await toBase64(form.photoFile) : "";
      await register({
        name: form.name,
        email: form.email,
        password: form.password,
        department: form.department,
        photoBase64: base64,
      });
      alert("Registrasi berhasil. Silakan login.");
      setIsRegister(false);
    } catch (err) {
      alert("Registrasi gagal: " + err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-white to-gray-100 px-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-lg p-8 border border-gray-100">
        <div className="text-center mb-6">
          <img
            src="https://ui-avatars.com/api/?name=Kantor+NH&background=A97C09&color=fff&size=100"
            className="mx-auto w-24 h-24 rounded-full mb-4 shadow-md border-4 border-yellow-500"
          />
          <h2 className="text-3xl font-bold text-gray-800">Kantor NH</h2>
          <p className="text-sm text-gray-500">
            Office Management System
          </p>
        </div>

        {!isRegister ? (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Email
              </label>
              <input
                id="email"
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full mt-1 p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">
                Password
              </label>
              <input
                type="password"
                id="password"
                required
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full mt-1 p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-500 outline-none"
              />
            </div>

            <button
              className="w-full bg-yellow-600 text-white font-semibold py-2 rounded-lg hover:bg-yellow-700 transition disabled:opacity-60"
              disabled={loading}
            >
              {loading ? "Loading..." : "Masuk"}
            </button>

            <p className="text-center text-sm text-gray-600">
              Belum punya akun?{" "}
              <button
                type="button"
                onClick={() => setIsRegister(true)}
                className="text-yellow-700 font-medium hover:underline"
              >
                Daftar
              </button>
            </p>
          </form>
        ) : (
          <form onSubmit={handleRegister} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Nama Lengkap
              </label>
              <input
                id="name"
                required
                value={form.name}
                onChange={handleChange}
                className="w-full mt-1 p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">
                Email
              </label>
              <input
                id="email"
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full mt-1 p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">
                Password
              </label>
              <input
                type="password"
                id="password"
                required
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full mt-1 p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">
                Departemen
              </label>
              <input
                id="department"
                value={form.department}
                onChange={(e) =>
                  setForm({ ...form, department: e.target.value })
                }
                className="w-full mt-1 p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">
                Foto Profil (opsional)
              </label>
              <input
                id="regPhoto"
                type="file"
                accept="image/*"
                onChange={handleChange}
                className="w-full mt-1 text-sm border border-gray-300 rounded-lg p-1"
              />
            </div>

            <button
              className="w-full bg-yellow-600 text-white font-semibold py-2 rounded-lg hover:bg-yellow-700 transition disabled:opacity-60"
              disabled={loading}
            >
              {loading ? "Loading..." : "Daftar"}
            </button>

            <p className="text-center text-sm text-gray-600">
              Sudah punya akun?{" "}
              <button
                type="button"
                onClick={() => setIsRegister(false)}
                className="text-yellow-700 font-medium hover:underline"
              >
                Login
              </button>
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
