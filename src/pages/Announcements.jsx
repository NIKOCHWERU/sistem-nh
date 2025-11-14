import React, { useState, useEffect } from "react";
import { db } from "../firebase";
import {
  collection,
  addDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  doc,
  query,
  orderBy,
  serverTimestamp,
} from "firebase/firestore";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";

export default function Announcements() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [ann, setAnn] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editId, setEditId] = useState(null);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    const q = query(
      collection(db, "announcements"),
      orderBy("createdAt", "desc")
    );
    const snap = await getDocs(q);
    setAnn(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
  }

  // 🔹 Upload ke Cloudinary
  async function uploadToCloudinary(file) {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("upload_preset", "pengumuman"); // ganti dengan preset kamu
    formData.append("cloud_name", "dngfip6jp");

    const res = await fetch(
      "https://api.cloudinary.com/v1_1/dngfip6jp/image/upload",
      { method: "POST", body: formData }
    );
    const data = await res.json();
    return data.secure_url;
  }

  async function saveData(e) {
    e.preventDefault();
    if (!title || !content) return alert("Isi semua field");
    setUploading(true);

    try {
      let imageUrl = "";
      if (file) imageUrl = await uploadToCloudinary(file);

      if (editId) {
        const ref = doc(db, "announcements", editId);
        await updateDoc(ref, {
          title,
          content,
          file: imageUrl || "",
          updatedAt: serverTimestamp(),
        });
      } else {
        await addDoc(collection(db, "announcements"), {
          title,
          content,
          authorUid: user.uid,
          authorName: user.name,
          file: imageUrl || "",
          createdAt: serverTimestamp(),
        });
      }

      resetForm();
      await load();
      setModalOpen(false);
    } catch (err) {
      alert("Gagal simpan: " + err.message);
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(id) {
    if (!confirm("Yakin ingin menghapus pengumuman ini?")) return;
    await deleteDoc(doc(db, "announcements", id));
    load();
  }

  function openModal(edit = null) {
    if (edit) {
      setEditId(edit.id);
      setTitle(edit.title);
      setContent(edit.content);
      setFile(null);
    } else {
      resetForm();
    }
    setModalOpen(true);
  }

  function resetForm() {
    setEditId(null);
    setTitle("");
    setContent("");
    setFile(null);
  }

  return (
    <div className="p-6 flex flex-col items-center">
  <div className="w-8/9 space-y-6">
    <div className="flex justify-between items-center mb-4 w-full">
      <h2 className="text-xl font-bold text-center flex-1">📢 Pengumuman</h2>
      {user?.role === "admin" && (
        <button
          onClick={() => openModal()}
          className="bg-yellow-600 text-white px-4 py-2 rounded hover:bg-yellow-700"
        >
          + Buat Pengumuman
        </button>
      )}
    </div>

    {/* Daftar Pengumuman */}
    {ann.map((a) => (
      <div
        key={a.id}
        className="border border-gray-200 p-4 rounded bg-white shadow-sm text-center"
      >
        <h4 className="font-semibold text-lg text-gray-800">{a.title}</h4>
        <p className="text-gray-700 mt-2 whitespace-pre-line">{a.content}</p>

        {a.file && (
          <img
            src={a.file}
            alt=""
            className="mt-3 rounded shadow w-full max-w-full object-contain"
          />
        )}

        <div className="text-xs text-gray-500 mt-2">Oleh: {a.authorName}</div>

        {/* Action Buttons */}
        <div className="flex justify-center gap-2 mt-4 flex-wrap">
          <button
            onClick={() => navigate(`/announcements/${a.id}`)}
            className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 text-sm"
          >
            Buka Pengumuman
          </button>

          {user?.role === "admin" && (
            <>
              <button
                onClick={() => openModal(a)}
                className="bg-yellow-600 text-white px-4 py-2 rounded hover:bg-yellow-700 text-sm"
              >
                Edit
              </button>
              <button
                onClick={() => handleDelete(a.id)}
                className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700 text-sm"
              >
                Hapus
              </button>
            </>
          )}
        </div>
      </div>
    ))}
  </div>

  {/* Modal Tambah/Edit */}
  {modalOpen && (
    <div className="fixed inset-0 flex items-center justify-center bg-black/40 z-50">
      <div className="bg-white w-full max-w-md rounded-lg shadow-lg p-6 relative">
        <h3 className="text-lg font-semibold mb-4">
          {editId ? "Edit Pengumuman" : "Buat Pengumuman"}
        </h3>

        <form onSubmit={saveData} className="space-y-3">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Judul"
            className="border p-2 rounded w-full"
          />
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Isi pengumuman"
            className="border p-2 rounded w-full"
            rows={4}
          ></textarea>
          <label>Pilih Gambar</label>
          <input
  type="file"
  onChange={(e) => setFile(e.target.files[0])}
  accept="image/*"
  className="block w-full text-sm text-gray-700 border border-gray-300 rounded-md cursor-pointer file:bg-orange-300 file:text-black file:border-none file:rounded-md file:px-3 file:py-1 file:hover:bg-blue-700"
/>


          <div className="flex justify-end gap-2 pt-3">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 border rounded"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={uploading}
              className="bg-yellow-600 text-white px-4 py-2 rounded hover:bg-yellow-700"
            >
              {uploading ? "Menyimpan..." : "Simpan"}
            </button>
          </div>
        </form>
      </div>
    </div>
  )}
</div>

  );
}
