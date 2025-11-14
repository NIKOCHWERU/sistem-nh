import React from "react";
import { useAuth } from "../context/AuthContext";

export default function Header({ title, collapsed, setCollapsed, isMobile, mobileOpen, setMobileOpen }) {
  const { user } = useAuth();
  const avatar = user?.photo
    ? user.photo
    : `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.name || "User")}&background=A97C09&color=fff`;

  return (
    <header className="bg-white border-b border-gray-200 px-4 lg:px-6 py-3 shadow-sm flex justify-between items-center">
      <button
        onClick={() => (isMobile ? setMobileOpen(!mobileOpen) : setCollapsed(!collapsed))}
        className="p-2 rounded hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-[#C4A747]"
        aria-label="Toggle menu"
      >
        <span
          className="iconify text-2xl"
          data-icon={
            isMobile ? (mobileOpen ? "tabler:x" : "tabler:menu") : collapsed ? "tabler:layout-sidebar-right-collapse" : "tabler:layout-sidebar-left-collapse"
          }
        />
      </button>

      <h1 className="text-lg font-semibold text-gray-800 truncate mx-4">{title}</h1>

      <div className="flex items-center gap-3">
        <span className="text-xs text-green-600 flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-green-500 block" />
          Online
        </span>
        <img src={avatar} alt="User" className="w-8 h-8 rounded-full border border-gray-300" />
      </div>
    </header>
  );
}
