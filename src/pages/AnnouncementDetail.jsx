import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { db } from "../firebase";
import {
  doc,
  getDoc,
  collection,
  addDoc,
  onSnapshot,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  serverTimestamp,
  arrayUnion,
  arrayRemove,
} from "firebase/firestore";
import { useAuth } from "../context/AuthContext";

export default function AnnouncementDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [announcement, setAnnouncement] = useState(null);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const docRef = doc(db, "announcements", id);
        const snap = await getDoc(docRef);
        if (snap.exists()) {
          setAnnouncement({
            id: snap.id,
            ...snap.data(),
            createdAt: snap.data().createdAt?.toDate?.() || new Date(),
          });
        }
      } catch (e) {
        console.error("Gagal memuat:", e);
      } finally {
        setLoading(false);
      }
    };

    fetchData();

    const q = query(
      collection(db, "announcements", id, "comments"),
      orderBy("createdAt", "asc")
    );
    const unsub = onSnapshot(q, (snapshot) =>
      setComments(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })))
    );
    return () => unsub();
  }, [id]);

  async function postComment(e) {
    e.preventDefault();
    if (!newComment.trim()) return;

    try {
      const username = user.name || "Anonim";
      const avatar =
        user.photo ||
        `https://ui-avatars.com/api/?name=${encodeURIComponent(
          username
        )}&background=random`;

      await addDoc(collection(db, "announcements", id, "comments"), {
        text: newComment,
        uid: user.uid,
        author: username,
        avatar,
        likes: [],
        emoji: null,
        createdAt: serverTimestamp(),
      });

      setNewComment("");
    } catch (err) {
      console.error("Gagal kirim komentar:", err);
      alert("Gagal kirim komentar: " + err.message);
    }
  }

  async function likeComment(commentId, commentLikes = []) {
    const ref = doc(db, "announcements", id, "comments", commentId);
    if (!commentLikes.includes(user.uid)) {
      await updateDoc(ref, { likes: arrayUnion(user.uid) });
    } else {
      await updateDoc(ref, { likes: arrayRemove(user.uid) });
    }
  }

  async function reactComment(commentId, emoji) {
    const ref = doc(db, "announcements", id, "comments", commentId);
    await updateDoc(ref, { emoji });
  }

  async function editComment(commentId, newText) {
    const ref = doc(db, "announcements", id, "comments", commentId);
    await updateDoc(ref, { text: newText });
  }

  async function deleteComment(commentId) {
    const ref = doc(db, "announcements", id, "comments", commentId);
    await deleteDoc(ref);
  }

  if (loading) return <p className="text-center mt-10">Memuat...</p>;
  if (!announcement)
    return <p className="text-center mt-10">Pengumuman tidak ditemukan</p>;

  return (
    <div className="max-w-3xl mx-auto p-6 bg-white rounded-lg shadow mt-6">
      {/* Tombol Kembali */}
      <button
        onClick={() => navigate(-1)}
        className="mb-6 px-4 py-2 bg-gray-200 rounded hover:bg-gray-300"
      >
        ← Kembali
      </button>

      {/* Judul dan tanggal */}
      <h1 className="text-2xl font-bold text-center mb-2">
        {announcement.title}
      </h1>
      <p className="text-sm text-gray-500 text-center mb-4">
        {announcement.createdAt.toLocaleDateString("id-ID")} •{" "}
        {announcement.createdAt.toLocaleTimeString("id-ID")}
      </p>

      {/* Konten */}
      <p className="text-gray-800 whitespace-pre-line text-center mb-4">
        {announcement.content}
      </p>

      {/* Gambar */}
      {announcement.file &&
        announcement.file.match(/\.(jpg|jpeg|png|webp)$/i) && (
          <div className="mt-4 flex justify-center overflow-hidden rounded-lg max-h-[70vh]">
            <img
              src={announcement.file}
              alt="lampiran"
              className="object-contain w-full h-full"
            />
          </div>
        )}

      {/* PDF */}
      {announcement.file && announcement.file.endsWith(".pdf") && (
        <a
          href={announcement.file}
          target="_blank"
          rel="noopener noreferrer"
          className="block mt-4 text-blue-600 hover:underline text-center"
        >
          📄 Lihat Lampiran PDF
        </a>
      )}

      {/* Komentar */}
      <div className="mt-8 max-h-[70vh] overflow-y-auto pr-2">
        <h3 className="text-lg font-semibold mb-2">💬 Komentar</h3>

        {comments.map((c) => (
          <CommentItem
            key={c.id}
            comment={c}
            onLike={() => likeComment(c.id, c.likes || [])}
            onReact={reactComment}
            onEdit={editComment}
            onDelete={deleteComment}
            currentUser={user}
          />
        ))}

        {user && (
          <form
            onSubmit={postComment}
            className="mt-4 border-t border-gray-200 pt-3"
          >
            <textarea
              className="w-full border rounded-md p-2 text-sm focus:ring focus:ring-blue-200"
              placeholder="Tulis komentar..."
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
            ></textarea>
            <button
              type="submit"
              className="mt-2 w-full bg-blue-600 text-white rounded-md py-2 hover:bg-blue-700"
            >
              Kirim
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

function CommentItem({ comment, onLike, onReact, onEdit, onDelete, currentUser }) {
  const emojis = ["❤️", "😂", "👍", "😮", "😢", "😡", "😍", "🙏", "🎉", "👏"];
  const [editing, setEditing] = useState(false);
  const [editText, setEditText] = useState(comment.text);

  const canEditOrDelete =
    currentUser?.uid === comment.uid || currentUser?.email === "admin@kantor.com";

  return (
    <div className="border border-gray-200 rounded-md p-3 mb-3 bg-gray-50">
      <div className="flex items-start space-x-3">
        <img
          src={comment.avatar}
          alt={comment.author}
          className="w-8 h-8 rounded-full border"
        />
        <div className="flex-1">
          <p className="font-semibold text-gray-900 text-sm">{comment.author}</p>

          {editing ? (
            <>
              <textarea
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
                className="w-full border p-2 rounded-md text-sm mt-1"
              />
              <div className="flex flex-wrap gap-2 mt-2">
                <button
                  onClick={() => {
                    onEdit(comment.id, editText);
                    setEditing(false);
                  }}
                  className="text-white bg-blue-600 px-3 py-1 rounded-md text-sm"
                >
                  Simpan
                </button>
                <button
                  onClick={() => setEditing(false)}
                  className="text-gray-600 border px-3 py-1 rounded-md text-sm"
                >
                  Batal
                </button>
              </div>
            </>
          ) : (
            <p className="text-sm text-gray-800 mt-1">{comment.text}</p>
          )}

          <div className="flex items-center mt-2 space-x-3 text-xs text-gray-500">
            <button onClick={onLike}>❤️ {comment.likes ? comment.likes.length : 0}</button>

            {canEditOrDelete && (
              <>
                <button
                  onClick={() => setEditing(true)}
                  className="text-blue-500 hover:underline"
                >
                  Edit
                </button>
                <button
                  onClick={() => onDelete(comment.id)}
                  className="text-red-500 hover:underline"
                >
                  Hapus
                </button>
              </>
            )}
          </div>

          {comment.emoji && <div className="mt-1 text-xl">{comment.emoji}</div>}

          <div className="flex flex-wrap mt-2">
            {emojis.map((e) => (
              <button
                key={e}
                onClick={() => onReact(comment.id, e)}
                className="text-lg hover:scale-125 transition mr-1"
              >
                {e}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
