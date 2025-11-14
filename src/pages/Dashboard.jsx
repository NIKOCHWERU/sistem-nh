import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { db } from "../firebase";
import { collection, getDocs, query, where } from "firebase/firestore";
import { useAuth } from "../context/AuthContext";

function Card({ color, title, value, icon }) {
  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 flex items-center gap-4 hover:shadow-md transition-shadow">
      <div className="p-3 rounded-lg" style={{ backgroundColor: color }}>
        {icon}
      </div>
      <div>
        <p className="text-sm text-gray-600">{title}</p>
        <p className="text-2xl font-bold text-gray-900">{value}</p>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState({ totalTasks: 0, completedTasks: 0, totalProjects: 0 });
  const [announcements, setAnnouncements] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      if (!user) return;
      try {
        // ambil tugas user
        const tasksSnap = await getDocs(query(collection(db, "tasks"), where("assignedTo", "==", user.uid)));
        const allTasks = tasksSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
        const completed = allTasks.filter((t) => t.status === "completed").length;
        setTasks(allTasks);

        // proyek
        const projectsSnap = await getDocs(collection(db, "projects"));

        // pengumuman
        const announcementsSnap = await getDocs(collection(db, "announcements"));
        const data = announcementsSnap.docs
          .map((d) => ({
            id: d.id,
            ...d.data(),
            createdAt: d.data().createdAt?.toDate?.() || new Date(),
          }))
          .sort((a, b) => b.createdAt - a.createdAt);

        setStats({
          totalTasks: tasksSnap.size,
          completedTasks: completed,
          totalProjects: projectsSnap.size,
        });

        setAnnouncements(data.slice(0, 5)); // tampilkan 5 pengumuman
      } catch (error) {
        console.error("Error loading data:", error);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [user]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="inline-block w-8 h-8 border-4 border-gray-300 border-t-blue-500 rounded-full animate-spin"></div>
          <p className="mt-4 text-gray-600">Memuat data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900">
          Selamat Datang, {user?.name || "Pengguna"} 🎉
        </h2>
        <p className="text-gray-600 mt-1">Data tersinkron real-time</p>
      </div>

      {/* Statistik */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card color="#C4A747" title="Total Tugas" value={stats.totalTasks} icon={<svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" /></svg>} />
        <Card color="#22c55e" title="Tugas Selesai" value={stats.completedTasks} icon={<svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>} />
        <Card color="#3b82f6" title="Total Proyek" value={stats.totalProjects} icon={<svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" /></svg>} />
      </div>

      {/* Konten 2 kolom */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Pengumuman */}
        <div className="lg:col-span-2 space-y-4">
          <h3 className="text-lg font-bold text-gray-900">📢 Pengumuman Terbaru</h3>
          {announcements.length ? (
            <div className="space-y-4">
              {announcements.map((a) => (
                <div
                  key={a.id}
                  className="flex justify-between items-start bg-white p-4 rounded-lg shadow-sm hover:shadow-md transition"
                >
                  {/* Konten kiri */}
                  <div className="flex-1 pr-4">
                    <div className="flex items-center gap-3 mb-1">
                      {a.authorPhoto ? (
                        <img
                          src={a.authorPhoto}
                          alt={a.authorName}
                          className="w-8 h-8 rounded-full object-cover border"
                        />
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-gray-300 flex items-center justify-center text-xs text-white">
                          {a.authorName?.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <span className="font-semibold text-gray-900">{a.authorName || "Anonim"}</span>
                    </div>
                    <h4 className="font-semibold text-gray-900">{a.title}</h4>
                    <p className="text-sm text-gray-600 mt-1">{a.content?.slice(0, 100)}...</p>
                    <p className="text-xs text-gray-500 mt-1">
                      📅 {a.createdAt.toLocaleDateString("id-ID")} — ⏰ {a.createdAt.toLocaleTimeString("id-ID")}
                    </p>
                    <Link
                      to={`/announcements/${a.id}`}
                      className="inline-block mt-2 text-sm font-semibold text-blue-600 hover:underline"
                    >
                      🔗 Lihat di Pengumuman
                    </Link>
                  </div>
                  {/* Thumbnail mini image */}
                  {a.file && a.file.startsWith("data:image") && (
                    <img
                      src={a.file}
                      alt={a.fileName || "Gambar"}
                      className="w-24 h-24 object-cover rounded shadow-sm"
                    />
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-500 text-center mt-4">Belum ada pengumuman</p>
          )}
        </div>

        {/* Tugas Hari Ini */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <h3 className="text-lg font-bold text-gray-900 mb-4">📝 Tugas Hari Ini</h3>
          {tasks.length ? (
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm text-left border-collapse">
                <thead>
                  <tr>
                    <th className="px-2 py-1 border-b border-gray-200">Judul</th>
                    <th className="px-2 py-1 border-b border-gray-200">Status</th>
                    <th className="px-2 py-1 border-b border-gray-200">Deadline</th>
                  </tr>
                </thead>
                <tbody>
                  {tasks.map((t) => (
                    <tr key={t.id} className="hover:bg-gray-50">
                      <td className="px-2 py-1">{t.title}</td>
                      <td className="px-2 py-1">{t.status}</td>
                      <td className="px-2 py-1">{t.deadline ? t.deadline.toDate().toLocaleDateString("id-ID") : "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-gray-500">Tidak ada tugas hari ini</p>
          )}
        </div>
      </div>
    </div>
  );
}
