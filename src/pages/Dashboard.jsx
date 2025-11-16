import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { db } from "../firebase";
import { collection, getDocs, query, where } from "firebase/firestore";
import { useAuth } from "../context/AuthContext";

function Card({ color, title, value, icon, trend }) {
  return (
    <div className="bg-white w-50 md:w-80 rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-lg transition-all duration-300 hover:scale-105">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-sm font-medium text-gray-500 mb-1">{title}</p>
          <p className="text-3xl font-bold text-gray-900 mb-2">{value}</p>
          {trend && (
            <span className="text-xs text-green-600 font-medium">
              ↗ {trend}% dari minggu lalu
            </span>
          )}
        </div>
        <div
          className="p-4 rounded-xl shadow-sm"
          style={{ backgroundColor: color }}
        >
          {icon}
        </div>
      </div>
    </div>
  );
}

function MiniCalendar() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());

  const monthNames = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember"
  ];

  const getDaysInMonth = (date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    return { firstDay, daysInMonth };
  };

  const { firstDay, daysInMonth } = getDaysInMonth(currentDate);

  const prevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1));
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 h-auto">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-bold text-gray-900">
          {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
        </h3>
        <div className="flex gap-2">
          <button
            onClick={prevMonth}
            className="p-1.5 hover:bg-gray-100 rounded-lg transition"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <button
            onClick={nextMonth}
            className="p-1.5 hover:bg-gray-100 rounded-lg transition"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 mb-2">
        {["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"].map((day) => (
          <div key={day} className="text-center text-xs font-semibold text-gray-500 py-2">
            {day}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {Array.from({ length: firstDay }).map((_, i) => (
          <div key={`empty-${i}`} className="aspect-square" />
        ))}
        {Array.from({ length: daysInMonth }).map((_, i) => {
          const day = i + 1;
          const isToday =
            day === new Date().getDate() &&
            currentDate.getMonth() === new Date().getMonth() &&
            currentDate.getFullYear() === new Date().getFullYear();
          const isSelected =
            day === selectedDate.getDate() &&
            currentDate.getMonth() === selectedDate.getMonth() &&
            currentDate.getFullYear() === selectedDate.getFullYear();

          return (
            <button
              key={day}
              onClick={() =>
                setSelectedDate(new Date(currentDate.getFullYear(), currentDate.getMonth(), day))
              }
              className={`aspect-square flex items-center justify-center text-sm rounded-lg transition ${
                isToday
                  ? "bg-[#C4A747] text-white font-bold"
                  : isSelected
                  ? "bg-[#F8F7F2] text-[#A97C09] font-semibold"
                  : "hover:bg-gray-100"
              }`}
            >
              {day}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function DigitalClock() {
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const days = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
  const months = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember"
  ];

  return (
    <div className="bg-gradient-to-br from-[#A97C09] to-[#C4A747] rounded-xl shadow-lg p-6 text-white">
      <div className="text-center">
        <div className="text-5xl font-bold mb-2 tracking-tight">
          {time.toLocaleTimeString("id-ID", {
            hour: "2-digit",
            minute: "2-digit",
          })}
        </div>
        <div className="text-sm opacity-90">
          {days[time.getDay()]}, {time.getDate()} {months[time.getMonth()]}{" "}
          {time.getFullYear()}
        </div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    totalTasks: 0,
    completedTasks: 0,
    totalProjects: 0,
  });
  const [announcements, setAnnouncements] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      if (!user) return;
      setLoading(true);
      try {
        // 1) Tasks assigned to user
        const tasksSnap = await getDocs(
          query(collection(db, "tasks"), where("assignedTo", "==", user.uid))
        );
        const allTasks = tasksSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
        const completed = allTasks.filter((t) => t.status === "completed").length;
        setTasks(allTasks);

        // 2) Projects (just count)
        const projectsSnap = await getDocs(collection(db, "projects"));

        // 3) Announcements
        const announcementsSnap = await getDocs(collection(db, "announcements"));
        let ann = announcementsSnap.docs.map((d) => ({
          id: d.id,
          ...d.data(),
          createdAt: d.data().createdAt?.toDate?.() || new Date(),
        }));

        // 4) Load all users once to map avatars (so we can attach author photo)
        const usersSnap = await getDocs(collection(db, "users"));
        const usersMap = {};
        usersSnap.docs.forEach((u) => {
          usersMap[u.id] = u.data();
        });

        // 5) Attach authorPhoto (from users collection) to each announcement
        ann = ann.map((item) => ({
          ...item,
          authorPhoto:
            (item.authorUid && usersMap[item.authorUid]?.photo) ||
            (item.authorUid && usersMap[item.authorUid]?.photoURL) ||
            null,
        }));

        // 6) sort by date desc
        ann = ann.sort((a, b) => b.createdAt - a.createdAt);

        // set states
        setStats({
          totalTasks: tasksSnap.size,
          completedTasks: completed,
          totalProjects: projectsSnap.size,
        });
        setAnnouncements(ann.slice(0, 5));
      } catch (error) {
        console.error("Error loading dashboard:", error);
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
          <div className="inline-block w-12 h-12 border-4 border-gray-200 border-t-[#C4A747] rounded-full animate-spin"></div>
          <p className="mt-4 text-gray-600 font-medium">Memuat data...</p>
        </div>
      </div>
    );
  }

  const completionRate = stats.totalTasks > 0
    ? Math.round((stats.completedTasks / stats.totalTasks) * 100)
    : 0;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header dengan Gradient + Avatar */}
      <div className="bg-gradient-to-r from-[#A97C09] to-[#C4A747] rounded-2xl shadow-lg p-8 text-white flex items-center gap-6">
        <img
          src={
            user?.photo ||
            `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.name || "User")}&background=A97C09&color=fff`
          }
          alt="Profile"
          onError={(e) => {
            e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.name || "User")}&background=A97C09&color=fff`;
          }}
          className="w-20 h-20 rounded-full object-cover border-4 border-white shadow-lg"
        />
        <div>
          <h2 className="text-3xl font-bold mb-2">
            Selamat Datang, {user?.name || "Pengguna"}! 👋
          </h2>
          <p className="text-yellow-100">
            Pantau progres dan kelola pekerjaan Anda dengan mudah
          </p>
        </div>
      </div>

      {/* Grid Stats & Clock */}
      <div className="flex flex-col md:flex-row md:justify-between gap-5 items-center">
        <Card
          color="#C4A747"
          title="Total Tugas"
          value={stats.totalTasks}
          icon={
            <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
            </svg>
          }
        />
        <Card
          color="#22c55e"
          title="Tugas Selesai"
          value={stats.completedTasks}
          icon={
            <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          }
        />
        <Card
          color="#A97C09"
          title="Total Proyek"
          value={stats.totalProjects}
          icon={
            <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
            </svg>
          }
        />
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Announcements - 2 kolom */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
              <span className="text-2xl">📢</span> Pengumuman Terbaru
            </h3>
            <Link
              to="/announcements"
              className="text-sm text-[#A97C09] hover:text-[#C4A747] font-semibold"
            >
              Lihat Semua →
            </Link>
          </div>

          {announcements.length ? (
            <div className="space-y-4">
              {announcements.map((a) => {
                const authorAvatar = a.authorPhoto
                  ? a.authorPhoto
                  : `https://ui-avatars.com/api/?name=${encodeURIComponent(a.authorName || "User")}&background=A97C09&color=fff`;

                return (
                  <div
                    key={a.id}
                    className="bg-white rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-all duration-300 overflow-hidden"
                  >
                    <div className="p-6">
                      <div className="flex items-start justify-between  gap-4">
                        {/* Avatar */}
                        <img
                          src={authorAvatar}
                          alt={a.authorName}
                          onError={(e) => {
                            e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(a.authorName || "User")}&background=A97C09&color=fff`;
                          }}
                          className="w-12 h-12 rounded-full object-cover border-2 border-[#C4A747] shadow-sm"
                        />

                        {/* Content */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1 mb-1">
                            <span className="font-bold text-gray-900">
                              {a.authorName || "Anonim"}
                            </span>
                            <span className="text-gray-400">•</span>
                            <span className="text-sm text-gray-500">
                              {a.createdAt.toLocaleDateString("id-ID", {
                                day: "numeric",
                                month: "short",
                              })}{" "}
                              {a.createdAt.toLocaleTimeString("id-ID", {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </span>
                          </div>

                          <h4 className="font-bold text-gray-900 mt-3 text-lg">
                            {a.title}
                          </h4>

                          <p className="text-gray-600 mb-3 line-clamp-2">{a.content}</p>

                          <Link
                            to={`/announcements/${a.id}`}
                            className="inline-flex items-center gap-1 text-sm font-semibold text-[#A97C09] hover:text-[#C4A747]"
                          >
                            Baca Selengkapnya
                            <svg
                              className="w-4 h-4"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                            </svg>
                          </Link>
                        </div>

                        {/* Thumbnail jika ada */}
                        {a.file &&
                          (a.file.startsWith("data:image") || a.file.startsWith("http")) && (
                            <img
                              src={a.file}
                              alt={a.fileName || "Gambar"}
                              className="md:w-40 md:h-40 w-24 h-24 object-cover rounded-lg shadow-sm"
                            />
                          )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-12 text-center">
              <div className="text-6xl mb-4">📭</div>
              <p className="text-gray-500">Belum ada pengumuman</p>
            </div>
          )}

          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
            <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
              <span>📝</span> Tugas Hari Ini
            </h3>
            {tasks.length ? (
              <div className="space-y-3">
                {tasks.slice(0, 5).map((t) => (
                  <div
                    key={t.id}
                    className="p-3 rounded-lg border border-gray-100 hover:border-[#C4A747] hover:bg-[#F8F7F2] transition"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-gray-900 text-sm truncate">
                          {t.title}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <span
                            className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                              t.status === "completed"
                                ? "bg-green-100 text-green-700"
                                : t.status === "in-progress"
                                ? "bg-yellow-100 text-yellow-700"
                                : "bg-gray-100 text-gray-700"
                            }`}
                          >
                            {t.status}
                          </span>
                          {t.deadline && (
                            <span className="text-xs text-gray-500">
                              📅 {t.deadline.toDate().toLocaleDateString("id-ID")}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <div className="text-4xl mb-2">✅</div>
                <p className="text-gray-500 text-sm">Tidak ada tugas hari ini</p>
              </div>
            )}
          </div>
        </div>

        {/* Sidebar - 1 kolom */}
        <div className="space-y-6">
          {/* Digital Clock */}
          <DigitalClock />

          {/* Mini Calendar */}
          <MiniCalendar />
        </div>
      </div>
    </div>
  );
}
