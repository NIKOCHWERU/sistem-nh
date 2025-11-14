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
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editId, setEditId] = useState(null);

  useEffect(() => {
    loadTasks();
  }, [user]);

  // ===================== LOAD TASKS =====================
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
        alert(
          "Query membutuhkan composite index. Silakan buat index di Firebase Console."
        );
      }
    } finally {
      setLoading(false);
    }
  }

  // ===================== ADD LOCAL TASK =====================
  function addLocalTask() {
    if (!title.trim()) return alert("Judul wajib diisi!");
    const newTask = {
      id: Date.now(),
      title,
      description: desc,
      status: "pending",
    };
    setLocalTasks([...localTasks, newTask]);
    setTitle("");
    setDesc("");
  }

  // ===================== SAVE ALL TASKS =====================
  async function saveAllTasks() {
    if (!localTasks.length && !editId) {
      setModalOpen(false);
      return;
    }
    setLoading(true);
    try {
      if (editId) {
        // EDIT TASK
        await updateDoc(doc(db, "tasks", editId), {
          title,
          description: desc,
          updatedAt: serverTimestamp(),
        });
      } else {
        // SAVE NEW TASKS
        for (const task of localTasks) {
          await addDoc(collection(db, "tasks"), {
            title: task.title,
            description: task.description,
            priority: "medium",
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

  // ===================== OPEN MODAL =====================
  function openModal(task = null) {
    resetForm();
    if (task) {
      setEditId(task.id);
      setTitle(task.title);
      setDesc(task.description);
    }
    setModalOpen(true);
  }

  function resetForm() {
    setEditId(null);
    setTitle("");
    setDesc("");
    setLocalTasks([]);
  }

  // ===================== TOGGLE STATUS =====================
  async function toggleStatus(t) {
    const statuses = ["pending", "in_progress", "completed"];
    const next = statuses[(statuses.indexOf(t.status) + 1) % statuses.length];
    await updateDoc(doc(db, "tasks", t.id), { status: next });
    loadTasks();
  }

  // ===================== DELETE TASK =====================
  async function remove(t) {
    if (!confirm("Hapus tugas ini?")) return;
    await deleteDoc(doc(db, "tasks", t.id));
    loadTasks();
  }

  // ===================== RENDER =====================
  return (
    <div className="p-6 flex flex-col items-center">
      <div className="w-full max-w-2xl space-y-6">
        {/* HEADER */}
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold text-gray-800">📝 Tugas Saya</h2>
          <button
            onClick={() => openModal()}
            className="bg-yellow-600 text-white px-4 py-2 rounded-lg hover:bg-yellow-700 transition"
          >
            + Tambah Tugas
          </button>
        </div>

        {/* LIST TASKS */}
        {loading ? (
          <p className="text-gray-500 text-center">Memuat data...</p>
        ) : tasks.length ? (
          tasks.map((t) => (
            <div
              key={t.id}
              className="border border-gray-200 p-4 rounded-lg bg-white shadow-sm"
            >
              <div className="flex justify-between items-start">
                <div>
                  <h4 className="font-semibold text-lg text-gray-800">{t.title}</h4>
                  <p className="text-gray-600 mt-1 whitespace-pre-line">{t.description}</p>
                  <span
                    className={`mt-2 inline-block text-xs px-2 py-1 rounded-full ${
                      t.status === "completed"
                        ? "bg-green-100 text-green-700"
                        : t.status === "in_progress"
                        ? "bg-yellow-100 text-yellow-700"
                        : "bg-gray-100 text-gray-700"
                    }`}
                  >
                    {t.status === "completed"
                      ? "Selesai"
                      : t.status === "in_progress"
                      ? "Sedang Dikerjakan"
                      : "Menunggu"}
                  </span>
                </div>

                <div className="flex flex-col gap-2 ml-4">
                  <button
                    onClick={() => toggleStatus(t)}
                    className="bg-blue-600 text-white px-3 py-1 rounded hover:bg-blue-700 text-sm"
                  >
                    Ubah Status
                  </button>
                  <button
                    onClick={() => openModal(t)}
                    className="bg-yellow-600 text-white px-3 py-1 rounded hover:bg-yellow-700 text-sm"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => remove(t)}
                    className="bg-red-600 text-white px-3 py-1 rounded hover:bg-red-700 text-sm"
                  >
                    Hapus
                  </button>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="border border-gray-200 p-4 rounded bg-white shadow-sm text-center">
            <p className="text-gray-500">Belum ada tugas</p>
          </div>
        )}
      </div>

      {/* MODAL */}
      {modalOpen && (
        <div
          className="fixed inset-0 bg-black/40 flex items-center justify-center z-50"
          onClick={(e) => e.target === e.currentTarget && setModalOpen(false)}
        >
          <div className="bg-white w-full max-w-lg rounded-xl shadow-lg p-6 relative overflow-y-auto max-h-[90vh]">
            <h3 className="text-lg font-semibold mb-4 text-gray-800 text-center">
              {editId ? "Edit Tugas" : "Tambah Tugas Baru"}
            </h3>

            {!editId && (
              <>
                <div className="space-y-4 mb-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Judul Tugas</label>
                    <input
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="Masukkan judul tugas"
                      className="border-gray-300 border rounded-lg w-full px-3 py-2 focus:outline-none focus:ring-2 focus:ring-yellow-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Deskripsi</label>
                    <textarea
                      value={desc}
                      onChange={(e) => setDesc(e.target.value)}
                      placeholder="Tuliskan deskripsi tugas"
                      className="border-gray-300 border rounded-lg w-full px-3 py-2 focus:outline-none focus:ring-2 focus:ring-yellow-500"
                      rows={3}
                    ></textarea>
                  </div>

                  <button
                    type="button"
                    onClick={addLocalTask}
                    className="bg-blue-600 text-white w-full py-2 rounded-lg hover:bg-blue-700 transition"
                  >
                    + Tambah ke Daftar
                  </button>
                </div>

                {localTasks.length > 0 && (
                  <div className="border-t pt-3">
                    <h4 className="font-semibold mb-2 text-gray-700">Tugas Baru:</h4>
                    <ul className="space-y-2">
                      {localTasks.map((t) => (
                        <li key={t.id} className="border rounded p-2 bg-gray-50 flex justify-between">
                          <div>
                            <p className="font-medium">{t.title}</p>
                            <p className="text-sm text-gray-600">{t.description}</p>
                          </div>
                          <button
                            onClick={() => setLocalTasks(localTasks.filter((x) => x.id !== t.id))}
                            className="text-red-500 hover:text-red-700 text-sm"
                          >
                            Hapus
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </>
            )}

            {/* TOMBOL BAWAH MODAL */}
            <div className="flex justify-end gap-2 mt-6 border-t pt-3">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 border rounded-lg text-gray-600 hover:bg-gray-100"
              >
                Kembali
              </button>

              {!editId && (
                <button
                  type="button"
                  onClick={addLocalTask}
                  className="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600"
                >
                  Tambah Tugas
                </button>
              )}

              <button
                type="button"
                disabled={loading}
                onClick={saveAllTasks}
                className="bg-yellow-600 text-white px-4 py-2 rounded-lg hover:bg-yellow-700"
              >
                {loading ? "Menyimpan..." : "Simpan"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
