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
  where,
  orderBy,
  serverTimestamp,
} from "firebase/firestore";
import { useAuth } from "../context/AuthContext";
import { useLocation } from "react-router-dom";

export default function Jadwal() {
  const { user } = useAuth();
  const location = useLocation();
  const [jadwals, setJadwals] = useState([]);
  const [users, setUsers] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editId, setEditId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    date: "",
    time: "",
    assignedTo: "all",
    assignedToUsers: [],
  });

  useEffect(() => {
    loadData();
    if (user?.role === "admin") {
      loadUsers();
    }

    if (location.state?.selectedDate) {
      const date = new Date(location.state.selectedDate);
      const dateStr = date.toISOString().split('T')[0];
      setFormData(prev => ({ ...prev, date: dateStr }));
      setModalOpen(true);
    }
  }, [location.state]);

  async function loadData() {
    try {
      let q;
      if (user?.role === "admin") {
        q = query(collection(db, "jadwal"), orderBy("date", "desc"));
      } else {
        q = query(
          collection(db, "jadwal"),
          where("assignedTo", "in", ["all", user.uid]),
          orderBy("date", "desc")
        );
      }
      
      const snap = await getDocs(q);
      const data = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setJadwals(data);
    } catch (err) {
      console.error("Error loading jadwal:", err);
    } finally {
      setLoading(false);
    }
  }

  async function loadUsers() {
    try {
      const snap = await getDocs(collection(db, "users"));
      const data = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setUsers(data);
    } catch (err) {
      console.error("Error loading users:", err);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!formData.title || !formData.date) {
      return alert("Judul dan tanggal wajib diisi!");
    }

    try {
      const jadwalData = {
        title: formData.title,
        description: formData.description,
        date: new Date(formData.date),
        time: formData.time,
        createdBy: user.uid,
        createdByName: user.name,
        updatedAt: serverTimestamp(),
      };

      if (user?.role === "admin") {
        if (formData.assignedTo === "all") {
          jadwalData.assignedTo = "all";
          jadwalData.assignedToNames = ["Semua User"];
        } else if (formData.assignedTo === "specific") {
          jadwalData.assignedTo = formData.assignedToUsers;
          jadwalData.assignedToNames = users
            .filter(u => formData.assignedToUsers.includes(u.id))
            .map(u => u.name);
        }
      } else {
        jadwalData.assignedTo = user.uid;
        jadwalData.assignedToNames = [user.name];
      }

      if (editId) {
        const ref = doc(db, "jadwal", editId);
        await updateDoc(ref, jadwalData);
      } else {
        jadwalData.createdAt = serverTimestamp();
        await addDoc(collection(db, "jadwal"), jadwalData);
      }

      await loadData();
      setModalOpen(false);
      resetForm();
    } catch (err) {
      alert("Gagal menyimpan jadwal: " + err.message);
    }
  }

  async function handleDelete(id) {
    if (!confirm("Yakin ingin menghapus jadwal ini?")) return;
    try {
      await deleteDoc(doc(db, "jadwal", id));
      await loadData();
    } catch (err) {
      alert("Gagal menghapus jadwal: " + err.message);
    }
  }

  function openModal(edit = null) {
    if (edit) {
      setEditId(edit.id);
      setFormData({
        title: edit.title,
        description: edit.description || "",
        date: edit.date?.toDate?.().toISOString().split('T')[0] || "",
        time: edit.time || "",
        assignedTo: edit.assignedTo === "all" ? "all" : Array.isArray(edit.assignedTo) ? "specific" : "self",
        assignedToUsers: Array.isArray(edit.assignedTo) ? edit.assignedTo : [],
      });
    } else {
      resetForm();
    }
    setModalOpen(true);
  }

  function resetForm() {
    setEditId(null);
    setFormData({
      title: "",
      description: "",
      date: "",
      time: "",
      assignedTo: "all",
      assignedToUsers: [],
    });
  }

  function handleUserSelection(userId) {
    setFormData(prev => {
      const newUsers = prev.assignedToUsers.includes(userId)
        ? prev.assignedToUsers.filter(id => id !== userId)
        : [...prev.assignedToUsers, userId];
      return { ...prev, assignedToUsers: newUsers };
    });
  }

  function canEdit(jadwal) {
    if (user?.role === "admin") return true;
    if (jadwal.createdBy === user.uid) return true;
    return false;
  }

  function getAssignedToDisplay(jadwal) {
    if (jadwal.assignedTo === "all") return "Semua User";
    if (Array.isArray(jadwal.assignedTo)) {
      return jadwal.assignedToNames?.join(", ") || "User Tertentu";
    }
    return jadwal.assignedToNames?.[0] || "User";
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center">
          <div className="inline-block w-12 h-12 border-4 border-gray-200 border-t-[#C4A747] rounded-full animate-spin"></div>
          <p className="mt-4 text-gray-600 font-medium">Memuat jadwal...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        
        {/* Header - Modern & Clean */}
        <div className="mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">Jadwal</h1>
              <p className="text-gray-600">
                {user?.role === "admin" 
                  ? "Kelola jadwal untuk semua user" 
                  : "Kelola jadwal pribadi Anda"}
              </p>
            </div>

            <button
              onClick={() => openModal()}
              className="bg-gradient-to-r from-[#A97C09] to-[#C4A747] text-white px-6 py-3 rounded-xl font-semibold hover:shadow-lg hover:scale-105 transition-all duration-200 flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Tambah Jadwal
            </button>
          </div>
        </div>

        {/* Empty State */}
        {jadwals.length === 0 ? (
          <div className="bg-white rounded-2xl border-2 border-dashed border-gray-200 p-16 text-center">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Belum ada jadwal</h3>
            <p className="text-gray-600 mb-6">Mulai dengan membuat jadwal baru</p>
            <button
              onClick={() => openModal()}
              className="bg-gradient-to-r from-[#A97C09] to-[#C4A747] text-white px-6 py-3 rounded-xl font-semibold hover:shadow-lg transition-all duration-200 inline-flex items-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Tambah Jadwal
            </button>
          </div>
        ) : (
          /* List Jadwal - Modern Card Design */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {jadwals.map((j) => (
              <div
                key={j.id}
                className="bg-white rounded-2xl border border-gray-200 hover:border-[#C4A747] hover:shadow-xl transition-all duration-300 overflow-hidden group"
              >
                {/* Gradient accent bar */}
                <div className="h-1.5 bg-gradient-to-r from-[#A97C09] to-[#C4A747]"></div>
                
                <div className="p-6">
                  {/* Date Badge & Title */}
                  <div className="flex items-start gap-4 mb-5">
                    <div className="bg-gradient-to-br from-[#A97C09] to-[#C4A747] text-white px-4 py-3 rounded-xl text-center min-w-[70px] shadow-md group-hover:scale-105 transition-transform">
                      <div className="text-2xl font-bold leading-none">
                        {j.date?.toDate?.().getDate() || "-"}
                      </div>
                      <div className="text-xs uppercase mt-1 opacity-90">
                        {j.date?.toDate?.().toLocaleDateString("id-ID", { month: "short" }) || "-"}
                      </div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-lg text-gray-900 mb-2 line-clamp-2">{j.title}</h3>
                      {j.time && (
                        <div className="flex items-center gap-2 text-sm text-gray-500">
                          <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                          <span>{j.time}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Description */}
                  {j.description && (
                    <div className="mb-5 bg-gray-50 p-3 rounded-lg">
                      <p className="text-sm text-gray-600 line-clamp-3">{j.description}</p>
                    </div>
                  )}

                  {/* Assigned To Badge */}
                  <div className="mb-5">
                    <div className="flex items-center gap-2 mb-2">
                      <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                      </svg>
                      <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Untuk</span>
                    </div>
                    <span className="inline-block bg-amber-50 border border-amber-200 text-[#A97C09] px-3 py-1.5 rounded-lg text-sm font-medium">
                      {getAssignedToDisplay(j)}
                    </span>
                  </div>

                  {/* Footer - Creator Info */}
                  <div className="text-xs text-gray-400 mb-5 pb-4 border-t border-gray-100 pt-4">
                    <span className="font-medium">Dibuat oleh:</span> {j.createdByName || "Unknown"}
                  </div>

                  {/* Action Buttons */}
                  {canEdit(j) && (
                    <div className="flex gap-3">
                      <button
                        onClick={() => openModal(j)}
                        className="flex-1 bg-gradient-to-r from-[#A97C09] to-[#C4A747] text-white px-4 py-2.5 rounded-lg font-semibold hover:shadow-lg transition-all duration-200 flex items-center justify-center gap-2"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                        Edit
                      </button>

                      <button
                        onClick={() => handleDelete(j.id)}
                        className="flex-1 bg-red-50 text-red-600 px-4 py-2.5 rounded-lg font-semibold hover:bg-red-100 transition-colors flex items-center justify-center gap-2"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                        Hapus
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Modal Tambah/Edit */}
        {modalOpen && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fadeIn">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[calc(100vh-2rem)] overflow-hidden animate-slideUp">
              
              {/* Modal Header */}
              <div className="bg-gradient-to-r from-[#A97C09] to-[#C4A747] text-white p-6 flex justify-between items-center">
                <h3 className="text-xl font-bold flex items-center gap-2">
                  {editId ? (
                    <>
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                      </svg>
                      Edit Jadwal
                    </>
                  ) : (
                    <>
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                      </svg>
                      Tambah Jadwal Baru
                    </>
                  )}
                </h3>
                <button
                  onClick={() => {
                    setModalOpen(false);
                    resetForm();
                  }}
                  className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white/20 transition-colors"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {/* Modal Form */}
              <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[calc(100vh-180px)] overflow-y-auto">
                
                {/* Title */}
                <div>
                  <label className="block mb-2 font-semibold text-gray-700">
                    Judul Jadwal <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    placeholder="Contoh: Meeting Tim"
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#C4A747] focus:border-transparent transition-all"
                    required
                  />
                </div>

                {/* Description */}
                <div>
                  <label className="block mb-2 font-semibold text-gray-700">
                    Deskripsi
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Tambahkan detail jadwal..."
                    rows={3}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#C4A747] focus:border-transparent transition-all resize-none"
                  />
                </div>

                {/* Date & Time */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block mb-2 font-semibold text-gray-700">
                      Tanggal <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="date"
                      value={formData.date}
                      onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#C4A747] focus:border-transparent transition-all"
                      required
                    />
                  </div>

                  <div>
                    <label className="block mb-2 font-semibold text-gray-700">
                      Waktu
                    </label>
                    <input
                      type="time"
                      value={formData.time}
                      onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#C4A747] focus:border-transparent transition-all"
                    />
                  </div>
                </div>

                {/* Assignment Section - Only for Admin */}
                {user?.role === "admin" && (
                  <div>
                    <label className="block mb-3 font-semibold text-gray-700">
                      Jadwal Untuk
                    </label>
                    <div className="space-y-3">
                      <label className="flex items-start gap-3 p-4 border-2 border-gray-200 rounded-xl cursor-pointer hover:border-[#C4A747] hover:bg-gray-50 transition-all">
                        <input
                          type="radio"
                          name="assignedTo"
                          value="all"
                          checked={formData.assignedTo === "all"}
                          onChange={(e) => setFormData({ ...formData, assignedTo: e.target.value })}
                          className="w-5 h-5 mt-0.5 text-[#C4A747] focus:ring-[#C4A747]"
                        />
                        <div className="flex-1">
                          <div className="font-semibold text-gray-900">Semua User</div>
                          <div className="text-sm text-gray-500 mt-1">Jadwal akan terlihat oleh semua user</div>
                        </div>
                      </label>

                      <label className="flex items-start gap-3 p-4 border-2 border-gray-200 rounded-xl cursor-pointer hover:border-[#C4A747] hover:bg-gray-50 transition-all">
                        <input
                          type="radio"
                          name="assignedTo"
                          value="specific"
                          checked={formData.assignedTo === "specific"}
                          onChange={(e) => setFormData({ ...formData, assignedTo: e.target.value })}
                          className="w-5 h-5 mt-0.5 text-[#C4A747] focus:ring-[#C4A747]"
                        />
                        <div className="flex-1">
                          <div className="font-semibold text-gray-900">User Tertentu</div>
                          <div className="text-sm text-gray-500 mt-1">Pilih user spesifik</div>
                        </div>
                      </label>
                    </div>

                    {/* User Selection */}
                    {formData.assignedTo === "specific" && (
                      <div className="mt-4 p-4 border-2 border-gray-200 rounded-xl bg-gray-50 max-h-60 overflow-y-auto">
                        <p className="text-sm font-semibold text-gray-700 mb-3">
                          Pilih User <span className="text-[#A97C09]">({formData.assignedToUsers.length} dipilih)</span>
                        </p>
                        <div className="space-y-2">
                          {users.map((u) => (
                            <label
                              key={u.id}
                              className="flex items-center gap-3 p-3 bg-white border border-gray-200 hover:border-[#C4A747] rounded-lg cursor-pointer transition-all"
                            >
                              <input
                                type="checkbox"
                                checked={formData.assignedToUsers.includes(u.id)}
                                onChange={() => handleUserSelection(u.id)}
                                className="w-5 h-5 text-[#C4A747] focus:ring-[#C4A747] rounded"
                              />
                              <img
                                src={u.photo || `https://ui-avatars.com/api/?name=${encodeURIComponent(u.name)}&background=C4A747&color=fff`}
                                alt={u.name}
                                className="w-10 h-10 rounded-full object-cover"
                              />
                              <div className="flex-1">
                                <div className="font-medium text-gray-900">{u.name}</div>
                                <div className="text-xs text-gray-500 capitalize">{u.role}</div>
                              </div>
                            </label>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* User biasa info */}
                {user?.role !== "admin" && (
                  <div className="bg-blue-50 border-2 border-blue-200 rounded-xl p-4">
                    <div className="flex items-start gap-3">
                      <svg className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <div>
                        <p className="text-sm font-semibold text-blue-900">Jadwal Pribadi</p>
                        <p className="text-xs text-blue-700 mt-1">
                          Jadwal ini hanya akan terlihat oleh Anda
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex gap-3 pt-4 border-t border-gray-200">
                  <button
                    type="button"
                    onClick={() => {
                      setModalOpen(false);
                      resetForm();
                    }}
                    className="flex-1 px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-xl font-semibold hover:bg-gray-50 transition-colors"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="flex-1 px-6 py-3 bg-gradient-to-r from-[#A97C09] to-[#C4A747] text-white rounded-xl font-semibold hover:shadow-lg transition-all duration-200 flex items-center justify-center gap-2"
                  >
                    {editId ? (
                      <>
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                        Update
                      </>
                    ) : (
                      <>
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                        </svg>
                        Simpan
                      </>
                    )}
                  </button>
                </div>

              </form>

            </div>
          </div>
        )}

      </div>

      <style jsx>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes slideUp {
          from { transform: translateY(20px); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
        .animate-fadeIn {
          animation: fadeIn 0.2s ease-out;
        }
        .animate-slideUp {
          animation: slideUp 0.3s ease-out;
        }
      `}</style>
    </div>
  );
}