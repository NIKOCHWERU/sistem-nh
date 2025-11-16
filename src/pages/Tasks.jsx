import React, { useEffect, useState } from "react";
import { db } from "../firebase";
import {
  collection,
  query,
  where,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  serverTimestamp,
  orderBy,
} from "firebase/firestore";
import { useAuth } from "../context/AuthContext";

export default function Tasks() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [localTasks, setLocalTasks] = useState([]);
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [priority, setPriority] = useState("medium");
  const [dueDate, setDueDate] = useState("");
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editId, setEditId] = useState(null);
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterPriority, setFilterPriority] = useState("all");

  useEffect(() => {
    loadTasks();
  }, [user]);

  async function loadTasks() {
    if (!user) return;
    setLoading(true);
    try {
      const q = query(
        collection(db, "tasks"),
        where("assignedTo", "==", user.uid),
        orderBy("createdAt", "desc")
      );

      const snap = await getDocs(q);
      setTasks(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    } catch (err) {
      console.error(err);
      if (err.code === "failed-precondition") {
        alert("Query membutuhkan composite index. Silakan buat index di Firebase Console.");
      }
    } finally {
      setLoading(false);
    }
  }

  function addLocalTask() {
    if (!title.trim()) return alert("Judul wajib diisi!");
    const newTask = {
      id: Date.now(),
      title,
      description: desc,
      priority,
      dueDate,
      status: "pending",
    };
    setLocalTasks([...localTasks, newTask]);
    setTitle("");
    setDesc("");
    setPriority("medium");
    setDueDate("");
  }

  async function saveAllTasks() {
    if (!localTasks.length && !editId) {
      setModalOpen(false);
      return;
    }
    setLoading(true);
    try {
      if (editId) {
        await updateDoc(doc(db, "tasks", editId), {
          title,
          description: desc,
          priority,
          dueDate: dueDate || null,
          updatedAt: serverTimestamp(),
        });
      } else {
        for (const task of localTasks) {
          await addDoc(collection(db, "tasks"), {
            title: task.title,
            description: task.description,
            priority: task.priority,
            dueDate: task.dueDate || null,
            status: "pending",
            assignedTo: user.uid,
            createdBy: user.uid,
            createdAt: serverTimestamp(),
          });
        }
      }
      setLocalTasks([]);
      setModalOpen(false);
      await loadTasks();
    } catch (err) {
      alert("Gagal menyimpan tugas: " + err.message);
    } finally {
      setLoading(false);
    }
  }

  function openModal(task = null) {
    resetForm();
    if (task) {
      setEditId(task.id);
      setTitle(task.title);
      setDesc(task.description || "");
      setPriority(task.priority || "medium");
      setDueDate(task.dueDate || "");
    }
    setModalOpen(true);
  }

  function resetForm() {
    setEditId(null);
    setTitle("");
    setDesc("");
    setPriority("medium");
    setDueDate("");
    setLocalTasks([]);
  }

  async function toggleStatus(t) {
    const statuses = ["pending", "in_progress", "completed"];
    const next = statuses[(statuses.indexOf(t.status) + 1) % statuses.length];
    await updateDoc(doc(db, "tasks", t.id), { 
      status: next,
      completedAt: next === "completed" ? serverTimestamp() : null,
      updatedAt: serverTimestamp()
    });
    loadTasks();
  }

  async function remove(t) {
    if (!confirm("Hapus tugas ini?")) return;
    await deleteDoc(doc(db, "tasks", t.id));
    loadTasks();
  }

  const filteredTasks = tasks.filter(t => {
    if (filterStatus !== "all" && t.status !== filterStatus) return false;
    if (filterPriority !== "all" && t.priority !== filterPriority) return false;
    return true;
  });

  const stats = {
    total: tasks.length,
    pending: tasks.filter(t => t.status === "pending").length,
    inProgress: tasks.filter(t => t.status === "in_progress").length,
    completed: tasks.filter(t => t.status === "completed").length,
    high: tasks.filter(t => t.priority === "high" && t.status !== "completed").length,
  };

  function getStatusColor(status) {
    switch(status) {
      case "completed": return "bg-green-50 text-green-700 border-green-200";
      case "in_progress": return "bg-blue-50 text-blue-700 border-blue-200";
      default: return "bg-gray-50 text-gray-700 border-gray-200";
    }
  }

  function getStatusText(status) {
    switch(status) {
      case "completed": return "Selesai";
      case "in_progress": return "Sedang Dikerjakan";
      default: return "Menunggu";
    }
  }

  function getPriorityColor(priority) {
    switch(priority) {
      case "high": return "bg-red-50 text-red-700 border-red-200";
      case "low": return "bg-gray-50 text-gray-600 border-gray-200";
      default: return "bg-yellow-50 text-yellow-700 border-yellow-200";
    }
  }

  function getPriorityText(priority) {
    switch(priority) {
      case "high": return "Tinggi";
      case "low": return "Rendah";
      default: return "Sedang";
    }
  }

  function isOverdue(dueDate) {
    if (!dueDate) return false;
    return new Date(dueDate) < new Date() && new Date(dueDate).toDateString() !== new Date().toDateString();
  }

  function formatDate(dateString) {
    if (!dateString) return null;
    const date = new Date(dateString);
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    if (date.toDateString() === today.toDateString()) return "Hari ini";
    if (date.toDateString() === tomorrow.toDateString()) return "Besok";
    
    return date.toLocaleDateString("id-ID", { 
      day: "numeric", 
      month: "short", 
      year: "numeric" 
    });
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        
        {/* Header */}
        <div className="mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">Tugas Saya</h1>
              <p className="text-gray-600">Kelola dan pantau progres tugas Anda</p>
            </div>

            <button
              onClick={() => openModal()}
              className="bg-gradient-to-r from-[#A97C09] to-[#C4A747] text-white px-6 py-3 rounded-xl font-semibold hover:shadow-lg hover:scale-105 transition-all duration-200 flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Tambah Tugas
            </button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
          <div className="bg-white rounded-xl p-5 border border-gray-100 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between mb-2">
              <div className="w-10 h-10 bg-gradient-to-br from-[#A97C09] to-[#C4A747] rounded-lg flex items-center justify-center">
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
              </div>
            </div>
            <p className="text-sm text-gray-600 mb-1">Total</p>
            <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
          </div>

          <div className="bg-white rounded-xl p-5 border border-gray-100 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between mb-2">
              <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center">
                <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
            </div>
            <p className="text-sm text-gray-600 mb-1">Menunggu</p>
            <p className="text-2xl font-bold text-gray-900">{stats.pending}</p>
          </div>

          <div className="bg-white rounded-xl p-5 border border-gray-100 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between mb-2">
              <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center">
                <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
            </div>
            <p className="text-sm text-gray-600 mb-1">Dikerjakan</p>
            <p className="text-2xl font-bold text-gray-900">{stats.inProgress}</p>
          </div>

          <div className="bg-white rounded-xl p-5 border border-gray-100 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between mb-2">
              <div className="w-10 h-10 bg-green-50 rounded-lg flex items-center justify-center">
                <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
            </div>
            <p className="text-sm text-gray-600 mb-1">Selesai</p>
            <p className="text-2xl font-bold text-gray-900">{stats.completed}</p>
          </div>

          <div className="bg-white rounded-xl p-5 border border-gray-100 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between mb-2">
              <div className="w-10 h-10 bg-red-50 rounded-lg flex items-center justify-center">
                <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
            </div>
            <p className="text-sm text-gray-600 mb-1">Prioritas Tinggi</p>
            <p className="text-2xl font-bold text-gray-900">{stats.high}</p>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl border border-gray-200 p-4 mb-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <label className="block text-sm font-semibold text-gray-700 mb-2">Filter Status</label>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#C4A747] focus:border-transparent transition-all"
              >
                <option value="all">Semua Status</option>
                <option value="pending">Menunggu</option>
                <option value="in_progress">Sedang Dikerjakan</option>
                <option value="completed">Selesai</option>
              </select>
            </div>
            
            <div className="flex-1">
              <label className="block text-sm font-semibold text-gray-700 mb-2">Filter Prioritas</label>
              <select
                value={filterPriority}
                onChange={(e) => setFilterPriority(e.target.value)}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#C4A747] focus:border-transparent transition-all"
              >
                <option value="all">Semua Prioritas</option>
                <option value="high">Tinggi</option>
                <option value="medium">Sedang</option>
                <option value="low">Rendah</option>
              </select>
            </div>

            {(filterStatus !== "all" || filterPriority !== "all") && (
              <div className="flex items-end">
                <button
                  onClick={() => {
                    setFilterStatus("all");
                    setFilterPriority("all");
                  }}
                  className="px-4 py-2.5 text-gray-600 hover:text-gray-900 font-medium transition-colors whitespace-nowrap"
                >
                  Reset Filter
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Empty State */}
        {filteredTasks.length === 0 && (
          <div className="bg-white rounded-2xl border-2 border-dashed border-gray-200 p-16 text-center">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              {tasks.length === 0 ? "Belum ada tugas" : "Tidak ada tugas yang sesuai filter"}
            </h3>
            <p className="text-gray-600 mb-6">
              {tasks.length === 0 ? "Mulai dengan membuat tugas baru" : "Coba ubah filter untuk melihat tugas lainnya"}
            </p>
            {tasks.length === 0 && (
              <button
                onClick={() => openModal()}
                className="bg-gradient-to-r from-[#A97C09] to-[#C4A747] text-white px-6 py-3 rounded-xl font-semibold hover:shadow-lg transition-all duration-200 inline-flex items-center gap-2"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Tambah Tugas
              </button>
            )}
          </div>
        )}

        {/* Task List */}
        {!loading && filteredTasks.length > 0 && (
          <div className="space-y-4">
            {filteredTasks.map((t) => (
              <div
                key={t.id}
                className="bg-white rounded-2xl border border-gray-200 hover:border-[#C4A747] hover:shadow-xl transition-all duration-300 overflow-hidden group"
              >
                <div className={`h-1.5 ${
                  t.priority === "high" ? "bg-gradient-to-r from-red-500 to-red-600" :
                  t.priority === "low" ? "bg-gradient-to-r from-gray-400 to-gray-500" :
                  "bg-gradient-to-r from-[#A97C09] to-[#C4A747]"
                }`}></div>
                
                <div className="p-6">
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start gap-3 mb-3">
                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${
                          t.status === "completed" ? "bg-green-100" :
                          t.status === "in_progress" ? "bg-blue-100" : "bg-gray-100"
                        }`}>
                          {t.status === "completed" ? (
                            <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                          ) : t.status === "in_progress" ? (
                            <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                            </svg>
                          ) : (
                            <svg className="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <h4 className="font-bold text-lg text-gray-900 mb-2">{t.title}</h4>
                          
                          <div className="flex flex-wrap gap-2 mb-3">
                            <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-semibold border ${getStatusColor(t.status)}`}>
                              {getStatusText(t.status)}
                            </span>
                            
                            <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-semibold border ${getPriorityColor(t.priority)}`}>
                              <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                                <path d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-11a1 1 0 10-2 0v2H7a1 1 0 100 2h2v2a1 1 0 102 0v-2h2a1 1 0 100-2h-2V7z" />
                              </svg>
                              {getPriorityText(t.priority)}
                            </span>

                            {t.dueDate && (
                              <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-semibold border ${
                                isOverdue(t.dueDate) && t.status !== "completed"
                                  ? "bg-red-50 text-red-700 border-red-200"
                                  : "bg-purple-50 text-purple-700 border-purple-200"
                              }`}>
                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                </svg>
                                {formatDate(t.dueDate)}
                                {isOverdue(t.dueDate) && t.status !== "completed" && " (Terlambat)"}
                              </span>
                            )}
                          </div>

                          {t.description && (
                            <p className="text-gray-600 text-sm whitespace-pre-line bg-gray-50 p-3 rounded-lg">
                              {t.description}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex lg:flex-col gap-2 flex-wrap lg:flex-nowrap">
                      <button
                        onClick={() => toggleStatus(t)}
                        className="flex-1 lg:flex-none bg-gradient-to-r from-[#A97C09] to-[#C4A747] text-white px-4 py-2 rounded-lg font-semibold hover:shadow-lg transition-all duration-200 flex items-center justify-center gap-2 text-sm whitespace-nowrap"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                        </svg>
                        Ubah Status
                      </button>

                      <button
                        onClick={() => openModal(t)}
                        className="flex-1 lg:flex-none bg-blue-50 text-blue-600 px-4 py-2 rounded-lg font-semibold hover:bg-blue-100 transition-colors flex items-center justify-center gap-2 text-sm whitespace-nowrap"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                        Edit
                      </button>

                      <button
                        onClick={() => remove(t)}
                        className="flex-1 lg:flex-none bg-red-50 text-red-600 px-4 py-2 rounded-lg font-semibold hover:bg-red-100 transition-colors flex items-center justify-center gap-2 text-sm whitespace-nowrap"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                        Hapus
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Modal */}
        {modalOpen && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fadeIn">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[calc(100vh-2rem)] overflow-hidden animate-slideUp">
              
              <div className="bg-gradient-to-r from-[#A97C09] to-[#C4A747] text-white p-6 flex justify-between items-center">
                <h3 className="text-xl font-bold flex items-center gap-2">
                  {editId ? (
                    <>
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                      </svg>
                      Edit Tugas
                    </>
                  ) : (
                    <>
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                      </svg>
                      Tambah Tugas Baru
                    </>
                  )}
                </h3>
                <button
                  onClick={() => { setModalOpen(false); resetForm(); }}
                  className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white/20 transition-colors"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <div className="p-6 max-h-[calc(100vh-180px)] overflow-y-auto">
                
                <div className="space-y-5 mb-6">
                  
                  <div>
                    <label className="block mb-2 font-semibold text-gray-700">
                      Judul Tugas <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="Contoh: Review dokumen kontrak"
                      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#C4A747] focus:border-transparent transition-all"
                    />
                  </div>

                  <div>
                    <label className="block mb-2 font-semibold text-gray-700">
                      Deskripsi
                    </label>
                    <textarea
                      value={desc}
                      onChange={(e) => setDesc(e.target.value)}
                      placeholder="Tambahkan detail tugas..."
                      rows={3}
                      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#C4A747] focus:border-transparent transition-all resize-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block mb-2 font-semibold text-gray-700">
                        Prioritas
                      </label>
                      <select
                        value={priority}
                        onChange={(e) => setPriority(e.target.value)}
                        className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#C4A747] focus:border-transparent transition-all"
                      >
                        <option value="low">Rendah</option>
                        <option value="medium">Sedang</option>
                        <option value="high">Tinggi</option>
                      </select>
                    </div>

                    <div>
                      <label className="block mb-2 font-semibold text-gray-700">
                        Tenggat Waktu
                      </label>
                      <input
                        type="date"
                        value={dueDate}
                        onChange={(e) => setDueDate(e.target.value)}
                        className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#C4A747] focus:border-transparent transition-all"
                      />
                    </div>
                  </div>

                  {!editId && (
                    <button
                      type="button"
                      onClick={addLocalTask}
                      className="w-full bg-blue-50 text-blue-600 px-4 py-3 rounded-xl font-semibold hover:bg-blue-100 transition-colors flex items-center justify-center gap-2 border-2 border-blue-200"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                      </svg>
                      Tambah ke Daftar
                    </button>
                  )}
                </div>

                {!editId && localTasks.length > 0 && (
                  <div className="border-t border-gray-200 pt-6 mb-6">
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="font-bold text-gray-900 flex items-center gap-2">
                        <svg className="w-5 h-5 text-[#A97C09]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                        </svg>
                        Daftar Tugas Baru ({localTasks.length})
                      </h4>
                    </div>
                    
                    <div className="space-y-3 max-h-60 overflow-y-auto">
                      {localTasks.map((t) => (
                        <div key={t.id} className="border-2 border-gray-200 rounded-xl p-4 bg-gray-50 hover:bg-gray-100 transition-colors">
                          <div className="flex justify-between items-start gap-3">
                            <div className="flex-1 min-w-0">
                              <h5 className="font-semibold text-gray-900 mb-1">{t.title}</h5>
                              {t.description && (
                                <p className="text-sm text-gray-600 mb-2 line-clamp-2">{t.description}</p>
                              )}
                              <div className="flex flex-wrap gap-2">
                                <span className={`inline-block px-2 py-1 rounded-lg text-xs font-semibold ${getPriorityColor(t.priority)}`}>
                                  {getPriorityText(t.priority)}
                                </span>
                                {t.dueDate && (
                                  <span className="inline-block px-2 py-1 rounded-lg text-xs font-semibold bg-purple-50 text-purple-700">
                                    {formatDate(t.dueDate)}
                                  </span>
                                )}
                              </div>
                            </div>
                            <button
                              onClick={() => setLocalTasks(localTasks.filter((x) => x.id !== t.id))}
                              className="flex-shrink-0 w-8 h-8 flex items-center justify-center rounded-lg text-red-600 hover:bg-red-50 transition-colors"
                            >
                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                              </svg>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {!editId && (
                  <div className="bg-blue-50 border-2 border-blue-200 rounded-xl p-4 mb-6">
                    <div className="flex items-start gap-3">
                      <svg className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <div>
                        <p className="text-sm font-semibold text-blue-900">Tips</p>
                        <p className="text-xs text-blue-700 mt-1">
                          Anda bisa menambahkan beberapa tugas sekaligus dengan tombol "Tambah ke Daftar", 
                          lalu klik "Simpan Semua" untuk menyimpan semuanya.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex gap-3 pt-4 border-t border-gray-200">
                  <button
                    type="button"
                    onClick={() => { setModalOpen(false); resetForm(); }}
                    className="flex-1 px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-xl font-semibold hover:bg-gray-50 transition-colors"
                  >
                    Batal
                  </button>
                  
                  <button
                    type="button"
                    disabled={loading || (!editId && localTasks.length === 0)}
                    onClick={saveAllTasks}
                    className="flex-1 px-6 py-3 bg-gradient-to-r from-[#A97C09] to-[#C4A747] text-white rounded-xl font-semibold hover:shadow-lg transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {loading ? (
                      <>
                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        Menyimpan...
                      </>
                    ) : editId ? (
                      <>
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                        Update
                      </>
                    ) : (
                      <>
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
                        </svg>
                        Simpan Semua ({localTasks.length})
                      </>
                    )}
                  </button>
                </div>

              </div>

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