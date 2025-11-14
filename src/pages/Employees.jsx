import React, { useEffect, useState } from "react";
import { db } from "../firebase";
import { collection, getDocs, updateDoc, doc, addDoc, serverTimestamp } from "firebase/firestore";
import { useAuth } from "../context/AuthContext";

export default function Employees() {
  const { user } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [notif, setNotif] = useState("");

  // Message
  const [message, setMessage] = useState("");

  // Edit form
  const [editData, setEditData] = useState({
    name: "",
    email: "",
    department: "",
    photo: null,
    role: "karyawan",
  });

  useEffect(() => {
    loadUsers();
  }, []);

  async function loadUsers() {
    setLoading(true);
    const snap = await getDocs(collection(db, "users"));
    setUsers(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    setLoading(false);
  }

  async function changeRole(u, newRole) {
    if (!user || user.role !== "admin") return;
    const ref = doc(db, "users", u.id);
    await updateDoc(ref, { role: newRole });
    setUsers((prev) =>
      prev.map((p) => (p.id === u.id ? { ...p, role: newRole } : p))
    );
    setNotif(`✅ Role ${u.name} diubah menjadi ${newRole}`);
    setTimeout(() => setNotif(""), 3000);
  }

  function openMessageModal(u) {
    setSelectedUser(u);
    setMessage("");
    setModalOpen(true);
  }

  async function sendMessage() {
    if (!message.trim()) return;
    try {
      await addDoc(collection(db, "messages"), {
        to: selectedUser.id,
        from: user.uid,
        fromName: user.name,
        content: message,
        createdAt: serverTimestamp(),
      });
      setNotif(`✅ Pesan terkirim ke ${selectedUser.name}`);
      setModalOpen(false);
    } catch (e) {
      console.error(e);
      setNotif("❌ Gagal mengirim pesan");
    }
    setTimeout(() => setNotif(""), 3000);
  }

  function openEditModal(u) {
    setSelectedUser(u);
    setEditData({
      name: u.name || "",
      email: u.email || "",
      department: u.department || "",
      photo: u.photo || "",
      role: u.role || "karyawan",
    });
    setEditModalOpen(true);
  }

  async function saveEditData() {
    if (!editData.name || !editData.email) return alert("Nama dan email wajib diisi");
    try {
      const ref = doc(db, "users", selectedUser.id);
      await updateDoc(ref, {
        name: editData.name,
        email: editData.email,
        department: editData.department,
        role: editData.role,
        photo: editData.photo,
      });
      setUsers((prev) =>
        prev.map((u) =>
          u.id === selectedUser.id ? { ...u, ...editData } : u
        )
      );
      setNotif(`✅ Data ${editData.name} berhasil diperbarui`);
      setEditModalOpen(false);
    } catch (e) {
      console.error(e);
      setNotif("❌ Gagal update data karyawan");
    }
    setTimeout(() => setNotif(""), 3000);
  }

  if (loading)
    return <div className="text-center py-10 text-gray-500">Memuat daftar karyawan...</div>;

  return (
    <div className="p-6 space-y-6">
      <h2 className="text-2xl font-bold text-gray-900">👥 Daftar Karyawan</h2>

      {notif && (
        <div className="fixed top-4 right-4 bg-yellow-600 text-white px-4 py-2 rounded shadow z-50">
          {notif}
        </div>
      )}

      <div className="space-y-4">
        {users.map((u) => (
          <div
            key={u.id}
            className="bg-white border border-gray-200 p-4 rounded shadow-sm flex justify-between items-center"
          >
            <div className="flex items-center gap-4">
              <img
                src={
                  u.photo?.length
                    ? u.photo
                    : `https://ui-avatars.com/api/?name=${encodeURIComponent(
                        u.name
                      )}&background=random`
                }
                className="w-12 h-12 rounded-full border"
                alt={u.name}
              />
              <div>
                <p className="font-semibold text-gray-900">{u.name}</p>
                <p className="text-gray-700 text-sm">{u.email}</p>
                <p className="text-gray-700 text-sm">Dept: {u.department || "-"}</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {user?.role === "admin" && (
                <select
                  value={u.role || "karyawan"}
                  onChange={(e) => changeRole(u, e.target.value)}
                  className="border border-gray-300 rounded px-2 py-1 text-sm bg-white"
                >
                  <option value="admin">Admin</option>
                  <option value="karyawan">Karyawan</option>
                </select>
              )}

              {user?.role === "admin" && (
                <div className="flex gap-2">
                  <button
                    onClick={() => openMessageModal(u)}
                    className="bg-yellow-600 text-white px-4 py-2 rounded hover:bg-yellow-700 text-sm"
                  >
                    Kirim Pesan
                  </button>
                  <button
                    onClick={() => openEditModal(u)}
                    className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 text-sm"
                  >
                    Edit Data
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Modal Kirim Pesan */}
      {modalOpen && selectedUser && (
        <div className="fixed inset-0 flex items-center justify-center bg-black/40 z-50">
          <div className="bg-white w-full max-w-md rounded-lg shadow-lg p-6 relative">
            <h3 className="text-lg font-semibold mb-4">
              Kirim Pesan ke {selectedUser.name}
            </h3>
            <textarea
              className="w-full border rounded-md p-2 text-sm mb-3 focus:ring focus:ring-yellow-200"
              placeholder="Tulis pesan..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            ></textarea>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 border border-gray-300 rounded hover:bg-gray-100"
              >
                Batal
              </button>
              <button
                onClick={sendMessage}
                className="bg-yellow-600 text-white px-4 py-2 rounded hover:bg-yellow-700"
              >
                Kirim
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Edit Data */}
      {editModalOpen && selectedUser && (
        <div className="fixed inset-0 flex items-center justify-center bg-black/40 z-50">
          <div className="bg-white w-full max-w-md rounded-lg shadow-lg p-6 relative">
            <h3 className="text-lg font-semibold mb-4">
              Edit Data {selectedUser.name}
            </h3>
            <input
              type="text"
              placeholder="Nama"
              className="w-full border rounded-md p-2 mb-2"
              value={editData.name}
              onChange={(e) => setEditData({ ...editData, name: e.target.value })}
            />
            <input
              type="email"
              placeholder="Email"
              className="w-full border rounded-md p-2 mb-2"
              value={editData.email}
              onChange={(e) => setEditData({ ...editData, email: e.target.value })}
            />
            <input
              type="text"
              placeholder="Departemen"
              className="w-full border rounded-md p-2 mb-2"
              value={editData.department}
              onChange={(e) =>
                setEditData({ ...editData, department: e.target.value })
              }
            />
            <input
              type="text"
              placeholder="Link Foto"
              className="w-full border rounded-md p-2 mb-2"
              value={editData.photo || ""}
              onChange={(e) => setEditData({ ...editData, photo: e.target.value })}
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setEditModalOpen(false)}
                className="px-4 py-2 border border-gray-300 rounded hover:bg-gray-100"
              >
                Batal
              </button>
              <button
                onClick={saveEditData}
                className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
              >
                Simpan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
