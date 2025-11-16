import React, { useEffect, useState } from "react";
import { db } from "../firebase";
import { collection, getDocs } from "firebase/firestore";

export default function Team() {
  const [users, setUsers] = useState([]);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    try {
      const snap = await getDocs(collection(db, "users"));
      setUsers(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    } catch (e) {
      console.error("Gagal load users:", e);
    }
  }

  return (
    <div className="p-4">
      <h2 className="text-xl font-bold mb-4">Tim</h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {users.length ? (
          users.map((u, i) => {
            const avatar =
              u.photo && u.photo.length
                ? u.photo
                : `https://ui-avatars.com/api/?name=${encodeURIComponent(
                    u.name || "User"
                  )}&background=random`;

            return (
              <div
                key={u.id}
                className="bg-white shadow-md p-4 rounded-xl flex items-center gap-4 border border-gray-100"
              >
                {/* Foto */}
                <img
                  src={avatar}
                  alt={u.name}
                  className="w-16 h-16 rounded-full object-cover border border-gray-200"
                />

                {/* Data */}
                <div className="flex-1 min-w-0">
                  <h4 className="font-semibold text-gray-900">{u.name}</h4>
                  <p className="text-sm text-gray-600">
                    {u.department || "Tidak ada departemen"}
                  </p>
                  <span className="text-xs bg-[#A97C09] text-white px-2 py-1 rounded">
                    {(u.role || "karyawan").toUpperCase()}
                  </span>
                </div>

                {/* Tombol Email */}
                {u.email ? (
                  <a
                    href={`mailto:${u.email}`}
                    className="px-3 py-2 text-sm rounded bg-gray-800 text-white hover:bg-gray-900"
                  >
                    Email
                  </a>
                ) : (
                  <span className="text-xs text-gray-400">No Email</span>
                )}
              </div>
            );
          })
        ) : (
          <p className="text-gray-500">Belum ada anggota tim</p>
        )}
      </div>
    </div>
  );
}
