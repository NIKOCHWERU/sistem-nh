import React, { useState, useEffect, useRef } from "react";
import { db } from "../firebase";
import { collection, getDocs, query, where } from "firebase/firestore";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";
import interactionPlugin from "@fullcalendar/interaction";
import idLocale from "@fullcalendar/core/locales/id";

export default function Calendar() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const calendarRef = useRef(null);
  const [events, setEvents] = useState([]);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState(null);
  const [dateEvents, setDateEvents] = useState({ jadwal: [], tugas: [] });

  useEffect(() => {
    loadEvents();
  }, []);

  async function loadEvents() {
    try {
      let allEvents = [];

      // Load Jadwal (with error handling)
      try {
        const jadwalSnap = await getDocs(collection(db, "jadwal"));
        const jadwalData = jadwalSnap.docs.map((doc) => {
          const data = doc.data();
          return {
            id: doc.id,
            title: data.title || "Jadwal",
            start: data.date?.toDate ? data.date.toDate() : new Date(),
            backgroundColor: "#C4A747",
            borderColor: "#C4A747",
            type: "jadwal",
            extendedProps: {
              description: data.description || "",
              type: "jadwal",
              data: data
            }
          };
        });
        allEvents = [...allEvents, ...jadwalData];
      } catch (jadwalErr) {
        console.log("Jadwal collection not accessible or doesn't exist");
      }

      // Load Tasks (with error handling)
      try {
        const tasksSnap = await getDocs(collection(db, "tasks"));
        const tasksData = tasksSnap.docs.map((doc) => {
          const data = doc.data();
          return {
            id: doc.id,
            title: data.title || "Tugas",
            start: data.deadline?.toDate ? data.deadline.toDate() : new Date(),
            backgroundColor: data.status === "completed" ? "#22c55e" : "#3b82f6",
            borderColor: data.status === "completed" ? "#22c55e" : "#3b82f6",
            type: "tugas",
            extendedProps: {
              description: data.description || "",
              type: "tugas",
              status: data.status,
              data: data
            }
          };
        });
        allEvents = [...allEvents, ...tasksData];
      } catch (tasksErr) {
        console.log("Tasks collection not accessible");
      }

      setEvents(allEvents);
    } catch (err) {
      console.error("Error loading events:", err);
    }
  }

  // Handle klik tanggal
  const handleDateClick = (info) => {
    const clickedDate = new Date(info.dateStr);
    setSelectedDate(clickedDate);
    
    // Filter events untuk tanggal yang diklik
    const dateStr = clickedDate.toDateString();
    const eventsOnDate = events.filter(e => 
      e.start.toDateString() === dateStr
    );
    
    const jadwalOnDate = eventsOnDate.filter(e => e.type === "jadwal");
    const tugasOnDate = eventsOnDate.filter(e => e.type === "tugas");
    
    setDateEvents({
      jadwal: jadwalOnDate,
      tugas: tugasOnDate
    });
    
    setDetailModalOpen(true);
  };

  // Handle klik event
  const handleEventClick = (info) => {
    const clickedDate = info.event.start;
    setSelectedDate(clickedDate);
    
    // Filter events untuk tanggal yang diklik
    const dateStr = clickedDate.toDateString();
    const eventsOnDate = events.filter(e => 
      e.start.toDateString() === dateStr
    );
    
    const jadwalOnDate = eventsOnDate.filter(e => e.type === "jadwal");
    const tugasOnDate = eventsOnDate.filter(e => e.type === "tugas");
    
    setDateEvents({
      jadwal: jadwalOnDate,
      tugas: tugasOnDate
    });
    
    setDetailModalOpen(true);
  };

  const formatDate = (date) => {
    return date.toLocaleDateString("id-ID", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric"
    });
  };

  return (
    <div className="p-4 md:p-6 w-full">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#A97C09] to-[#C4A747] rounded-xl md:rounded-2xl shadow-lg p-4 md:p-6 mb-4 md:mb-6 text-white">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div>
              <h2 className="text-xl md:text-2xl font-bold mb-1 md:mb-2">📅 Kalender</h2>
              <p className="text-sm md:text-base text-yellow-100">Lihat semua jadwal dan tugas Anda</p>
            </div>
            <div className="flex flex-wrap gap-2 text-xs md:text-sm">
              <div className="flex items-center gap-2 bg-white/20 px-3 py-2 rounded-lg">
                <div className="w-3 h-3 md:w-4 md:h-4 rounded bg-[#C4A747]"></div>
                <span>Jadwal</span>
              </div>
              <div className="flex items-center gap-2 bg-white/20 px-3 py-2 rounded-lg">
                <div className="w-3 h-3 md:w-4 md:h-4 rounded bg-[#3b82f6]"></div>
                <span>Tugas</span>
              </div>
            </div>
          </div>
        </div>

        {/* FullCalendar */}
        <div className="bg-white rounded-xl shadow-lg p-3 md:p-6 border border-gray-100 overflow-hidden">
        <style>{`
          .fc {
            font-family: inherit;
            width: 100% !important;
            max-width: 100% !important;
          }
          .fc-view-harness {
            width: 100% !important;
          }
          .fc-toolbar {
            flex-direction: column;
            gap: 0.75rem;
            margin-bottom: 1rem !important;
            flex-wrap: wrap;
          }
          @media (min-width: 768px) {
            .fc-toolbar {
              flex-direction: row;
            }
          }
          .fc-toolbar-chunk {
            display: flex;
            gap: 0.5rem;
            flex-wrap: wrap;
            justify-content: center;
          }
          @media (min-width: 768px) {
            .fc-toolbar-chunk {
              justify-content: flex-start;
            }
          }
          .fc-toolbar-title {
            font-size: 1rem !important;
            font-weight: 700 !important;
            color: #1f2937;
            white-space: normal;
            text-align: center;
            line-height: 1.2;
          }
          @media (min-width: 640px) {
            .fc-toolbar-title {
              font-size: 1.25rem !important;
            }
          }
          @media (min-width: 768px) {
            .fc-toolbar-title {
              font-size: 1.5rem !important;
            }
          }
          .fc-button {
            background-color: #C4A747 !important;
            border-color: #C4A747 !important;
            color: white !important;
            padding: 0.375rem 0.625rem !important;
            border-radius: 0.5rem !important;
            font-weight: 600 !important;
            transition: all 0.2s !important;
            font-size: 0.75rem !important;
            white-space: nowrap;
          }
          @media (min-width: 640px) {
            .fc-button {
              padding: 0.5rem 0.875rem !important;
              font-size: 0.875rem !important;
            }
          }
          @media (min-width: 768px) {
            .fc-button {
              padding: 0.5rem 1rem !important;
              font-size: 1rem !important;
            }
          }
          .fc-button:hover {
            background-color: #A97C09 !important;
            border-color: #A97C09 !important;
            transform: translateY(-1px);
            box-shadow: 0 4px 6px rgba(0,0,0,0.1);
          }
          .fc-button:disabled {
            background-color: #e5e7eb !important;
            border-color: #e5e7eb !important;
            color: #9ca3af !important;
          }
          .fc-button-active {
            background-color: #A97C09 !important;
            border-color: #A97C09 !important;
          }
          .fc-daygrid-day-number {
            color: #374151;
            font-weight: 600;
            font-size: 0.75rem;
            padding: 0.25rem;
          }
          @media (min-width: 640px) {
            .fc-daygrid-day-number {
              font-size: 0.875rem;
            }
          }
          @media (min-width: 768px) {
            .fc-daygrid-day-number {
              font-size: 1rem;
            }
          }
          .fc-col-header-cell {
            padding: 0.5rem 0.25rem !important;
          }
          .fc-col-header-cell-cushion {
            color: #6b7280;
            font-weight: 600;
            padding: 0.5rem 0.25rem;
            font-size: 0.625rem;
          }
          @media (min-width: 640px) {
            .fc-col-header-cell-cushion {
              font-size: 0.75rem;
              padding: 0.5rem;
            }
          }
          @media (min-width: 768px) {
            .fc-col-header-cell-cushion {
              padding: 0.75rem;
              font-size: 0.875rem;
            }
          }
          .fc-daygrid-day.fc-day-today {
            background-color: #FEF3C7 !important;
          }
          .fc-daygrid-day:hover {
            background-color: #F8F7F2;
            cursor: pointer;
          }
          .fc-event {
            cursor: pointer;
            max-width: 45%;
            border-radius: 0.25rem;
            padding: 1px 2px;
            font-weight: 500;
            transition: all 0.2s;
            font-size: 0.625rem;
            margin-bottom: 1px;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
          }
          @media (min-width: 640px) {
            .fc-event {
              font-size: 0.75rem;
              padding: 2px 3px;
              margin-bottom: 2px;
            }
          }
          @media (min-width: 768px) {
            .fc-event {
              border-radius: 0.375rem;
              padding: 2px 4px;
              font-size: 0.875rem;
            }
          }
          .fc-event:hover {
            transform: translateY(-1px);
            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
          }
          .fc-daygrid-event-dot {
            display: none;
          }
          .fc .fc-daygrid-day-frame {
            min-height: 50px;
          }
          @media (min-width: 640px) {
            .fc .fc-daygrid-day-frame {
              min-height: 70px;
            }
          }
          @media (min-width: 768px) {
            .fc .fc-daygrid-day-frame {
              min-height: 100px;
            }
          }
          .fc-daygrid-event {
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
          }
          .fc-scroller {
            overflow-x: auto !important;
            overflow-y: hidden !important;
          }
          .fc-daygrid-body {
            width: 100% !important;
          }
          .fc table {
            width: 100% !important;
            table-layout: fixed;
          }
        `}</style>
        
        <FullCalendar
          ref={calendarRef}
          plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
          initialView="dayGridMonth"
          locale={idLocale}
          headerToolbar={{
            left: "prev,next",
            center: "title",
            right: "today"
          }}
          buttonText={{
            today: "Hari Ini"
          }}
          events={events}
          dateClick={handleDateClick}
          eventClick={handleEventClick}
          selectable={true}
          selectMirror={true}
          dayMaxEvents={2}
          height="auto"
          contentHeight="auto"
          aspectRatio={1.5}
          eventDisplay="block"
          displayEventTime={false}
          fixedWeekCount={false}
          handleWindowResize={true}
          windowResizeDelay={100}
        />
      </div>

      {/* Modal Detail Tanggal */}
      {detailModalOpen && selectedDate && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl my-8 max-h-[calc(100vh-4rem)] overflow-y-auto">
            {/* Header */}
            <div className="sticky top-0 bg-gradient-to-r from-[#A97C09] to-[#C4A747] text-white p-4 md:p-6 rounded-t-2xl z-10">
              <div className="flex items-start justify-between mb-2">
                <div className="flex-1 pr-4">
                  <h3 className="text-lg md:text-2xl font-bold mb-1 break-words">
                    📅 {formatDate(selectedDate)}
                  </h3>
                  <p className="text-xs md:text-sm text-yellow-100">
                    {dateEvents.jadwal.length + dateEvents.tugas.length} item ditemukan
                  </p>
                </div>
                <button
                  onClick={() => setDetailModalOpen(false)}
                  className="p-2 hover:bg-white/20 rounded-lg transition flex-shrink-0"
                >
                  <svg className="w-5 h-5 md:w-6 md:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            <div className="p-4 md:p-6 space-y-6">
              {/* Action Buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  onClick={() => {
                    navigate("/jadwal", { state: { selectedDate } });
                    setDetailModalOpen(false);
                  }}
                  className="flex items-center justify-center gap-2 md:gap-3 bg-gradient-to-r from-[#A97C09] to-[#C4A747] text-white px-4 md:px-6 py-3 md:py-4 rounded-xl font-semibold hover:shadow-lg transition-all hover:scale-105 text-sm md:text-base"
                >
                  <svg className="w-5 h-5 md:w-6 md:h-6 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  <span>Buat Jadwal</span>
                </button>
                <button
                  onClick={() => {
                    navigate("/tasks", { state: { selectedDate } });
                    setDetailModalOpen(false);
                  }}
                  className="flex items-center justify-center gap-2 md:gap-3 bg-gradient-to-r from-[#3b82f6] to-[#2563eb] text-white px-4 md:px-6 py-3 md:py-4 rounded-xl font-semibold hover:shadow-lg transition-all hover:scale-105 text-sm md:text-base"
                >
                  <svg className="w-5 h-5 md:w-6 md:h-6 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  <span>Buat Tugas</span>
                </button>
              </div>

              {/* Jadwal Section */}
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-3 h-3 md:w-4 md:h-4 rounded bg-[#C4A747] flex-shrink-0"></div>
                  <h4 className="text-base md:text-lg font-bold text-gray-900">Jadwal ({dateEvents.jadwal.length})</h4>
                </div>
                
                {dateEvents.jadwal.length > 0 ? (
                  <div className="space-y-3">
                    {dateEvents.jadwal.map((item) => (
                      <div
                        key={item.id}
                        className="bg-[#F8F7F2] border-l-4 border-[#C4A747] p-3 md:p-4 rounded-lg hover:shadow-md transition cursor-pointer"
                        onClick={() => {
                          navigate("/jadwal");
                          setDetailModalOpen(false);
                        }}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <h5 className="font-bold text-gray-900 mb-1 text-sm md:text-base break-words">{item.title}</h5>
                            {item.extendedProps.description && (
                              <p className="text-xs md:text-sm text-gray-600 line-clamp-2 break-words">
                                {item.extendedProps.description}
                              </p>
                            )}
                            {item.extendedProps.data.time && (
                              <p className="text-xs text-gray-500 mt-2 flex items-center gap-1">
                                <svg className="w-3 h-3 md:w-4 md:h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                <span>{item.extendedProps.data.time}</span>
                              </p>
                            )}
                          </div>
                          <svg className="w-4 h-4 md:w-5 md:h-5 text-gray-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                          </svg>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="bg-gray-50 border-2 border-dashed border-gray-200 rounded-lg p-6 md:p-8 text-center">
                    <div className="text-3xl md:text-4xl mb-2">📭</div>
                    <p className="text-gray-500 text-xs md:text-sm">Tidak ada jadwal pada tanggal ini</p>
                  </div>
                )}
              </div>

              {/* Tugas Section */}
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-3 h-3 md:w-4 md:h-4 rounded bg-[#3b82f6] flex-shrink-0"></div>
                  <h4 className="text-base md:text-lg font-bold text-gray-900">Tugas ({dateEvents.tugas.length})</h4>
                </div>
                
                {dateEvents.tugas.length > 0 ? (
                  <div className="space-y-3">
                    {dateEvents.tugas.map((item) => (
                      <div
                        key={item.id}
                        className="bg-blue-50 border-l-4 border-blue-500 p-3 md:p-4 rounded-lg hover:shadow-md transition cursor-pointer"
                        onClick={() => {
                          navigate("/tasks");
                          setDetailModalOpen(false);
                        }}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1 flex-wrap">
                              <h5 className="font-bold text-gray-900 text-sm md:text-base break-words">{item.title}</h5>
                              <span
                                className={`text-xs px-2 py-0.5 rounded-full font-medium flex-shrink-0 ${
                                  item.extendedProps.status === "completed"
                                    ? "bg-green-100 text-green-700"
                                    : item.extendedProps.status === "in-progress"
                                    ? "bg-yellow-100 text-yellow-700"
                                    : "bg-gray-100 text-gray-700"
                                }`}
                              >
                                {item.extendedProps.status}
                              </span>
                            </div>
                            {item.extendedProps.description && (
                              <p className="text-xs md:text-sm text-gray-600 line-clamp-2 break-words">
                                {item.extendedProps.description}
                              </p>
                            )}
                          </div>
                          <svg className="w-4 h-4 md:w-5 md:h-5 text-gray-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                          </svg>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="bg-gray-50 border-2 border-dashed border-gray-200 rounded-lg p-6 md:p-8 text-center">
                    <div className="text-3xl md:text-4xl mb-2">✅</div>
                    <p className="text-gray-500 text-xs md:text-sm">Tidak ada tugas pada tanggal ini</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>                                      
  </div>                                     
);
}