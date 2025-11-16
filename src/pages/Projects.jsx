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

export default function Retainer() {
  const { user } = useAuth();
  const [retainers, setRetainers] = useState([]);
  const [users, setUsers] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editId, setEditId] = useState(null);
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState({
    name: "",
    address: "",
    business: "",
    team: [],
  });

  useEffect(() => {
    loadRetainers();
    loadUsers();
  }, []);

  // ========================= LOAD DATA =========================
  async function loadRetainers() {
    setLoading(true);

    try {
      let q;

      if (user.role === "admin") {
        q = query(collection(db, "retainers"), orderBy("createdAt", "desc"));
      } else {
        q = query(
          collection(db, "retainers"),
          where("team", "array-contains", user.uid)
        );
      }

      const snap = await getDocs(q);
      setRetainers(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (err) {
      console.error("Error load retainers:", err);
    }

    setLoading(false);
  }

  async function loadUsers() {
    const snap = await getDocs(collection(db, "users"));
    setUsers(snap.docs.map(d => ({ id: d.id, ...d.data() })));
  }

  // ========================= MODAL HANDLING =========================
  function openModal(data = null) {
    if (data) {
      setEditId(data.id);
      setForm({
        name: data.name,
        address: data.address,
        business: data.business,
        team: data.team || [],
      });
    } else {
      setEditId(null);
      setForm({ name: "", address: "", business: "", team: [] });
    }
    setModalOpen(true);
  }

  function closeModal() {
    setModalOpen(false);
    setEditId(null);
    setForm({ name: "", address: "", business: "", team: [] });
  }

  // ========================= CRUD =========================
  async function saveRetainer(e) {
    e.preventDefault();

    if (!form.name) return alert("Nama perusahaan wajib diisi!");

    const payload = {
      ...form,
      createdBy: user.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      if (editId) {
        await updateDoc(doc(db, "retainers", editId), payload);
      } else {
        await addDoc(collection(db, "retainers"), payload);
      }
      loadRetainers();
      closeModal();
    } catch (err) {
      alert("Gagal menyimpan retainer");
    }
  }

  async function deleteRetainer(id) {
    if (!confirm("Hapus retainer ini?")) return;
    await deleteDoc(doc(db, "retainers", id));
    loadRetainers();
  }

  // ========================= TEAM CHECKBOX =========================
  function toggleTeam(uid) {
    setForm(prev => ({
      ...prev,
      team: prev.team.includes(uid)
        ? prev.team.filter(x => x !== uid)
        : [...prev.team, uid],
    }));
  }

  const isAdmin = user.role === "admin";

  // ========================= RENDER =========================
  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">

        {/* HEADER - Modern & Clean */}
        <div className="mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">Retainer</h1>
              <p className="text-gray-600">Kelola data klien retainer Anda</p>
            </div>

            {isAdmin && (
              <button
                onClick={() => openModal()}
                className="bg-gradient-to-r from-[#A97C09] to-[#C4A747] text-white px-6 py-3 rounded-xl font-semibold hover:shadow-lg hover:scale-105 transition-all duration-200 flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Tambah Retainer
              </button>
            )}
          </div>
        </div>

        {/* LOADING */}
        {loading && (
          <div className="flex justify-center py-20">
            <div className="w-12 h-12 border-4 border-gray-200 border-t-[#C4A747] rounded-full animate-spin"></div>
          </div>
        )}

        {/* EMPTY STATE */}
        {!loading && retainers.length === 0 && (
          <div className="bg-white rounded-2xl border-2 border-dashed border-gray-200 p-16 text-center">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Belum ada retainer</h3>
            <p className="text-gray-600 mb-6">Mulai tambahkan klien retainer pertama Anda</p>
            {isAdmin && (
              <button
                onClick={() => openModal()}
                className="bg-gradient-to-r from-[#A97C09] to-[#C4A747] text-white px-6 py-3 rounded-xl font-semibold hover:shadow-lg transition-all duration-200 inline-flex items-center gap-2"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Tambah Retainer
              </button>
            )}
          </div>
        )}

        {/* LIST RETAINERS - Modern Card Design */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {retainers.map(r => (
            <div 
              key={r.id} 
              className="bg-white rounded-2xl border border-gray-200 hover:border-[#C4A747] hover:shadow-xl transition-all duration-300 overflow-hidden group"
            >
              {/* Gradient accent bar */}
              <div className="h-1.5 bg-gradient-to-r from-[#A97C09] to-[#C4A747]"></div>
              
              <div className="p-6">
                {/* Company Header */}
                <div className="flex items-start gap-4 mb-5">
                  <div className="w-12 h-12 bg-gradient-to-br from-[#A97C09] to-[#C4A747] rounded-xl flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform">
                    <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                    </svg>
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-lg text-gray-900 mb-1 truncate">{r.name}</h3>
                    <div className="flex items-center gap-2 text-sm text-gray-500">
                      <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                      </svg>
                      <span className="truncate">{r.business || "Tidak disebutkan"}</span>
                    </div>
                  </div>
                </div>

                {/* Address */}
                {r.address && (
                  <div className="flex items-start gap-2 text-sm text-gray-600 mb-5 bg-gray-50 p-3 rounded-lg">
                    <svg className="w-4 h-4 mt-0.5 flex-shrink-0 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    <span className="flex-1">{r.address}</span>
                  </div>
                )}

                {/* Team Members */}
                <div className="mb-5">
                  <div className="flex items-center gap-2 mb-3">
                    <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                    </svg>
                    <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Tim</span>
                  </div>
                  
                  {r.team && r.team.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {r.team.map(uid => {
                        const u = users.find(x => x.id === uid);
                        return (
                          <div key={uid} className="flex items-center gap-2 px-3 py-2 rounded-lg bg-gray-50 border border-gray-200 hover:bg-gray-100 transition-colors">
                            <img
                              src={u?.photo || `https://ui-avatars.com/api/?name=${u?.name || uid}&background=C4A747&color=fff`}
                              className="w-6 h-6 rounded-full object-cover"
                              alt={u?.name || uid}
                            />
                            <span className="text-sm font-medium text-gray-700">{u?.name || uid}</span>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-sm text-gray-400 italic">Belum ada tim</p>
                  )}
                </div>

                {/* Action Buttons */}
                {isAdmin && (
                  <div className="flex gap-3 pt-4 border-t border-gray-100">
                    <button
                      onClick={() => openModal(r)}
                      className="flex-1 bg-gradient-to-r from-[#A97C09] to-[#C4A747] text-white px-4 py-2.5 rounded-lg font-semibold hover:shadow-lg transition-all duration-200 flex items-center justify-center gap-2"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                      </svg>
                      Edit
                    </button>

                    <button
                      onClick={() => deleteRetainer(r.id)}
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

        {/* ========================= MODAL ========================= */}
        {modalOpen && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex justify-center items-center p-4 z-50 animate-fadeIn">
            <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden animate-slideUp">

              {/* Modal Header */}
              <div className="bg-gradient-to-r from-[#A97C09] to-[#C4A747] text-white p-6 flex justify-between items-center">
                <h2 className="text-xl font-bold flex items-center gap-2">
                  {editId ? (
                    <>
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                      </svg>
                      Edit Retainer
                    </>
                  ) : (
                    <>
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                      </svg>
                      Tambah Retainer
                    </>
                  )}
                </h2>
                <button 
                  onClick={closeModal}
                  className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white/20 transition-colors"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {/* Modal Form */}
              <form onSubmit={saveRetainer} className="p-6 space-y-5 max-h-[calc(100vh-200px)] overflow-y-auto">

                {/* Name */}
                <div>
                  <label className="block mb-2 font-semibold text-gray-700">
                    Nama PT / Perusahaan <span className="text-red-500">*</span>
                  </label>
                  <input
                    value={form.name}
                    onChange={e => setForm({ ...form, name: e.target.value })}
                    className="w-full border border-gray-300 p-3 rounded-xl focus:ring-2 focus:ring-[#C4A747] focus:border-transparent transition-all"
                    placeholder="Contoh: PT Maju Jaya Sentosa"
                    required
                  />
                </div>

                {/* Address */}
                <div>
                  <label className="block mb-2 font-semibold text-gray-700">Alamat</label>
                  <textarea
                    rows={3}
                    value={form.address}
                    onChange={e => setForm({ ...form, address: e.target.value })}
                    className="w-full border border-gray-300 p-3 rounded-xl focus:ring-2 focus:ring-[#C4A747] focus:border-transparent transition-all resize-none"
                    placeholder="Alamat lengkap perusahaan"
                  />
                </div>

                {/* Business */}
                <div>
                  <label className="block mb-2 font-semibold text-gray-700">Bidang Usaha</label>
                  <input
                    value={form.business}
                    onChange={e => setForm({ ...form, business: e.target.value })}
                    className="w-full border border-gray-300 p-3 rounded-xl focus:ring-2 focus:ring-[#C4A747] focus:border-transparent transition-all"
                    placeholder="Contoh: Teknologi Informasi"
                  />
                </div>

                {/* Team Checklist */}
                {isAdmin && (
                  <div>
                    <label className="block mb-2 font-semibold text-gray-700">Tim</label>
                    <div className="max-h-60 overflow-y-auto border border-gray-300 rounded-xl p-3 space-y-2 bg-gray-50">
                      {users.length > 0 ? (
                        users.map(u => (
                          <label
                            key={u.id}
                            className="flex items-center gap-3 bg-white p-3 rounded-lg hover:bg-gray-100 cursor-pointer transition-colors border border-transparent hover:border-[#C4A747]"
                          >
                            <input
                              type="checkbox"
                              checked={form.team.includes(u.id)}
                              onChange={() => toggleTeam(u.id)}
                              className="w-5 h-5 rounded border-gray-300 text-[#C4A747] focus:ring-[#C4A747]"
                            />

                            <img
                              src={u.photo || `https://ui-avatars.com/api/?name=${u.name}&background=C4A747&color=fff`}
                              className="w-10 h-10 rounded-full object-cover"
                              alt={u.name}
                            />

                            <span className="font-medium text-gray-700">{u.name}</span>
                          </label>
                        ))
                      ) : (
                        <p className="text-center text-gray-500 py-4">Tidak ada user tersedia</p>
                      )}
                    </div>
                  </div>
                )}

                {/* Buttons */}
                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={closeModal}
                    className="flex-1 border-2 border-gray-300 text-gray-700 p-3 rounded-xl font-semibold hover:bg-gray-50 transition-colors"
                  >
                    Batal
                  </button>

                  <button
                    type="submit"
                    className="flex-1 bg-gradient-to-r from-[#A97C09] to-[#C4A747] text-white p-3 rounded-xl font-semibold hover:shadow-lg transition-all duration-200 flex items-center justify-center gap-2"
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