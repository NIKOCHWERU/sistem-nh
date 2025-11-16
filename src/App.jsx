import React, { useState, useEffect } from "react";
import { HashRouter, Routes, Route, Navigate, useNavigate, useLocation } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import Sidebar from "./components/Sidebar";
import Header from "./components/Header";
import Loading from "./components/Loading";

import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Tasks from "./pages/Tasks";
import Projects from "./pages/Projects";
import Team from "./pages/Team";
import Employees from "./pages/Employees";
import Announcements from "./pages/Announcements";
import AnnouncementDetail from "./pages/AnnouncementDetail";
import CalendarPage from "./pages/CalendarPage";
import Jadwal from "./pages/Jadwal";
import Settings from "./pages/Settings";

function AppShell() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 1024);

  const { user, logout, loadingAuth } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 1024);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  async function handleLogout() {
    if (!confirm("Yakin ingin logout?")) return;
    await logout();
    navigate("/login");
  }

  if (loadingAuth) return <Loading />;
  if (!user) return <Navigate to="/login" />;

  const pageTitles = {
    "/": "Dashboard",
    "/calendar": "Kalender",
    "/jadwal": "Jadwal",
    "/tasks": "Tugas",
    "/projects": "Retainer",
    "/team": "Tim",
    "/announcements": "Pengumuman",
    "/employees": "Karyawan",
    "/settings": "Pengaturan",
  };
  const title = pageTitles[location.pathname] || "Kantor NH";

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
        isMobile={isMobile}
        onLogout={handleLogout}
      />
      <div className="flex-1 flex flex-col overflow-hidden transition-all">
        <Header
          title={title}
          collapsed={collapsed}
          setCollapsed={setCollapsed}
          mobileOpen={mobileOpen}
          setMobileOpen={setMobileOpen}
          isMobile={isMobile}
        />
        <main
          className={`transition-all duration-300 flex-1 p-6 overflow-y-auto ${
            !isMobile ? (collapsed ? "ml-20" : "ml-64") : ""
          }`}
        >
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/calendar" element={<CalendarPage />} />
            <Route path="/jadwal" element={<Jadwal />} />
            <Route path="/tasks" element={<Tasks />} />
            <Route path="/projects" element={<Projects />} />
            <Route path="/team" element={<Team />} />
            <Route path="/announcements" element={<Announcements />} />
            <Route path="/announcements/:id" element={<AnnouncementDetail />} />
            <Route path="/employees" element={<Employees />} />
            <Route path="/settings" element={<Settings />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <HashRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/*" element={<AppShell />} />
        </Routes>
      </HashRouter>
    </AuthProvider>
  );
}
