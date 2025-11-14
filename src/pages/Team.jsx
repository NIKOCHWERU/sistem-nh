import React, { useEffect, useState } from "react";
import { db } from "../firebase";
import { collection, getDocs } from "firebase/firestore";

export default function Team(){
  const [users, setUsers] = useState([]);

  useEffect(()=>{ load(); },[]);

  async function load(){
    const snap = await getDocs(collection(db,'users'));
    setUsers(snap.docs.map(d=>d.data()));
  }

  return (
    <div>
      <h2 className="text-xl font-bold mb-4">Tim</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {users.length ? users.map((u,i)=>(
          <div key={i} className="card flex items-center gap-4">
            <img src={u.photo && u.photo.length ? u.photo : `https://ui-avatars.com/api/?name=${encodeURIComponent(u.name)}&background=random`} className="w-16 h-16 rounded-full" />
            <div className="flex-1">
              <h4 className="font-semibold">{u.name}</h4>
              <p className="text-sm text-gray-600">{u.department || 'Tidak ada departemen'}</p>
              <span className="badge badge-primary text-xs mt-1">{(u.role||'karyawan').toUpperCase()}</span>
            </div>
            <a href={`mailto:${u.email}`} className="btn btn-secondary px-3 py-2 rounded">Email</a>
          </div>
        )): <p className="text-gray-500">Belum ada anggota tim</p>}
      </div>
    </div>
  )
}
