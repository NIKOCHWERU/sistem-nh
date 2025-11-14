import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { toBase64 } from "../utils/toBase64";

export default function Settings(){
  const { user, updateProfile } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [department, setDepartment] = useState(user?.department || '');
  const [photoFile, setPhotoFile] = useState(null);

  async function save(){
    if(!name) return alert('Nama kosong');
    let base64 = user?.photo || '';
    if(photoFile){
      base64 = await toBase64(photoFile);
    }
    await updateProfile({ name, department, photo: base64 });
    alert('Profil diperbarui');
  }

  return (
    <div>
      <h2 className="text-xl font-bold mb-4">Pengaturan</h2>

      <div className="card">
        <div className="text-center mb-4">
          <img src={user?.photo && user.photo.length ? user.photo : `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.name)}&background=A97C09&color=fff`} className="w-24 h-24 rounded-full mx-auto" />
        </div>
        <div className="space-y-4">
          <div>
            <label className="block text-sm">Nama Lengkap</label>
            <input className="input" value={name} onChange={e=>setName(e.target.value)} />
          </div>
          <div>
            <label className="block text-sm">Departemen</label>
            <input className="input" value={department} onChange={e=>setDepartment(e.target.value)} />
          </div>
          <div>
            <label className="block text-sm">Ganti Foto Profil</label>
            <input type="file" accept="image/*" onChange={e=>setPhotoFile(e.target.files[0])} className="input" />
          </div>
          <div>
            <button onClick={save} className="btn-primary px-3 py-2 rounded">Simpan Perubahan</button>
          </div>
        </div>
      </div>
    </div>
  )
}
