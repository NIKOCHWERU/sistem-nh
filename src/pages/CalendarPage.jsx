import React, { useState, useEffect } from "react";
import { 
  format, startOfMonth, endOfMonth, startOfWeek, endOfWeek, 
  addDays, addMonths, subMonths, isSameMonth, isSameDay 
} from "date-fns";
import { db } from "../firebase";
import { collection, getDocs } from "firebase/firestore";

export default function Calendar() {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [events, setEvents] = useState([]);

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(monthStart);
  const startDate = startOfWeek(monthStart, { weekStartsOn: 1 }); // Senin
  const endDate = endOfWeek(monthEnd, { weekStartsOn: 1 });

  // Ambil events dari Firestore
  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const snapshot = await getDocs(collection(db, "tasks"));
        const data = snapshot.docs.map((doc) => {
          const docData = doc.data();
          return {
            id: doc.id,
            title: docData.title || "Untitled",
            description: docData.description || "",
            time: docData.time || "",
            date: docData.date?.toDate ? docData.date.toDate() : new Date()
          };
        });
        setEvents(data);
      } catch (err) {
        console.error("Error fetching events:", err);
      }
    };
    fetchEvents();
  }, []);

  const nextMonth = () => setCurrentMonth(addMonths(currentMonth, 1));
  const prevMonth = () => setCurrentMonth(subMonths(currentMonth, 1));

  // Header bulan
  const renderHeader = () => (
    <div className="px-4 flex items-center justify-between">
      <span className="text-base font-bold text-gray-800 light:text-gray-100">
        {format(currentMonth, "MMMM yyyy")}
      </span>
      <div className="flex items-center gap-2">
        <button onClick={prevMonth} className="hover:text-gray-600 light:text-gray-100 focus:outline-none">&lt;</button>
        <button onClick={nextMonth} className="hover:text-gray-600 light:text-gray-100 focus:outline-none">&gt;</button>
      </div>
    </div>
  );

  // Hari-hari di header
  const renderDays = () => {
    const days = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
    return (
      <div className="grid grid-cols-7 text-center mt-6">
        {days.map((day) => (
          <div key={day} className="text-gray-800 light:text-gray-100 font-medium">{day}</div>
        ))}
      </div>
    );
  };

  // Grid tanggal
  const renderCells = () => {
    const rows = [];
    let days = [];
    let day = startDate;

    while (day <= endDate) {
      for (let i = 0; i < 7; i++) {
        const cloneDay = day;
        const isSelected = isSameDay(day, selectedDate);

        days.push(
          <div key={day} className="pt-4 flex justify-center">
            <div
              onClick={() => setSelectedDate(cloneDay)}
              className={`w-8 h-8 flex items-center justify-center cursor-pointer rounded-full
                ${!isSameMonth(day, monthStart) ? "text-gray-400 light:text-gray-400" : "text-gray-800 light:text-gray-100"}
                ${isSelected ? "bg-indigo-700 text-white" : ""}`}
            >
              {format(day, "d")}
            </div>
          </div>
        );
        day = addDays(day, 1);
      }
      rows.push(
        <div key={day} className="grid grid-cols-7">{days}</div>
      );
      days = [];
    }
    return <div className="mt-4">{rows}</div>;
  };

  // Events per tanggal
  const renderEvents = () => {
    const eventsForDay = events.filter((e) => isSameDay(e.date, selectedDate));
    if (eventsForDay.length === 0) return <p className="text-gray-500 light:text-gray-300">Tidak ada jadwal.</p>;

    return eventsForDay.map((event) => (
      <div key={event.id} className="border-b border-gray-300 light:border-gray-600 py-3">
        {event.time && <p className="text-xs text-gray-500 light:text-gray-300">{event.time}</p>}
        <p className="font-medium text-gray-800 light:text-gray-100">{event.title}</p>
        {event.description && <p className="text-sm text-gray-600 light:text-gray-300">{event.description}</p>}
      </div>
    ));
  };

  return (
    <div className="flex items-start justify-center py-8 px-4 gap-6">
      {/* Kalender di kiri */}
      <div className="w-72 shadow-lg rounded-lg overflow-hidden">
        <div className="p-6 bg-white light:bg-gray-800">
          {renderHeader()}
          {renderDays()}
          {renderCells()}
        </div>
      </div>

      {/* Daftar tugas & jadwal di kanan */}
      <div className="flex-1 max-w-md bg-gray-50 light:bg-gray-700 rounded-lg p-4 shadow-lg max-h-[500px] overflow-y-auto">
        <h2 className="font-bold text-gray-800 light:text-gray-100 mb-4">
          Jadwal {format(selectedDate, "dd MMMM yyyy")}
        </h2>
        {renderEvents()}
      </div>
    </div>
  );
}
