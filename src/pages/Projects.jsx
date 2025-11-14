import React, { useEffect, useState } from "react";
import { db } from "../firebase";
import { collection, getDocs, addDoc, serverTimestamp } from "firebase/firestore";
import { useAuth } from "../context/AuthContext";

export default function Projects(){
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);
  const [name,setName] = useState('');
  const [start,setStart] = useState('');
  const [end,setEnd] = useState('');

  useEffect(()=>{ load(); },[]);

  async function load(){
    const snap = await getDocs(collection(db, 'projects'));
    setProjects(snap.docs.map(d=>({ id:d.id, ...d.data() })));
  }

  async function add(){
    if(!name || !start || !end) return alert('Isi lengkap');
    await addDoc(collection(db,'projects'), { name, startDate:start, endDate:end, progress:0, createdBy:user.uid, createdAt:serverTimestamp() });
    setName(''); setStart(''); setEnd(''); load();
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-bold">Proyek</h2>
      </div>

      <div className="card mb-4">
        <input placeholder="Nama Proyek" value={name} onChange={e=>setName(e.target.value)} className="input mb-2" />
        <div className="grid grid-cols-2 gap-2 mb-2">
          <input type="date" value={start} onChange={e=>setStart(e.target.value)} className="input" />
          <input type="date" value={end} onChange={e=>setEnd(e.target.value)} className="input" />
        </div>
        <button onClick={add} className="btn-primary px-3 py-2 rounded">Tambah Proyek</button>
      </div>

      <div className="space-y-4">
        {projects.length ? projects.map(p=>(
          <div key={p.id} className="card">
            <h4 className="font-semibold">{p.name}</h4>
            <p className="text-sm text-gray-600">{p.description}</p>
            <div className="mt-2 text-xs text-gray-500">📅 {p.startDate} - {p.endDate}</div>
          </div>
        )) : <div className="card"><p className="text-gray-500">Belum ada proyek</p></div>}
      </div>
    </div>
  )
}
