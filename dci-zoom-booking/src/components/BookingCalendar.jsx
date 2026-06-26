import React from "react";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";
import interactionPlugin from "@fullcalendar/interaction";

// ระบุสีแถบงานตาม บัญชี Zoom ที่เลือกใช้งาน
const getZoomColor = (zoomAccount) => {
  if (zoomAccount.includes("Zoom 1")) {
    return { bg: "#e0e7ff", border: "#6366f1", text: "#4338ca" }; // Indigo
  }
  if (zoomAccount.includes("Zoom 2")) {
    return { bg: "#d1fae5", border: "#10b981", text: "#065f46" }; // Emerald
  }
  if (zoomAccount.includes("Zoom 3")) {
    return { bg: "#fef3c7", border: "#d97706", text: "#92400e" }; // Amber
  }
  // ไม่ใช้ซูม (ใช้เฉพาะห้องประชุมกายภาพ)
  return { bg: "#f1f5f9", border: "#94a3b8", text: "#334155" }; // Gray/Slate
};

export default function BookingCalendar({ bookings = [], onEventClick }) {
  
  // แปลงรายการเพื่อนำไปแสดงผลบน FullCalendar (กรองไม่เอาตัวที่ยกเลิก)
  const activeBookings = bookings.filter((b) => b.status !== "ยกเลิก");
  
  const events = activeBookings.map((b) => {
    const colorSpec = getZoomColor(b.zoomAccount);
    
    // ตั้งชื่อหัวข้อปฏิทินแบบสั้นกระชับ: [สถานที่ / บัญชีซูม] ชื่อคน
    const shortZoom = b.zoomAccount.includes("Zoom 1") 
      ? "Zoom 1" 
      : b.zoomAccount.includes("Zoom 2") 
      ? "Zoom 2" 
      : b.zoomAccount.includes("Zoom 3") 
      ? "Zoom 3" 
      : "ไม่ใช้ซูม";
      
    const shortVenue = b.venue.replace("ห้องเรียน ", "เรียน ").replace("ห้องประชุม ", "ประชุม ");
    
    return {
      id: b.id,
      title: `[${shortVenue} | ${shortZoom}] ${b.userName}`,
      start: `${b.date}T${b.startTime}:00`,
      end: `${b.date}T${b.endTime}:00`,
      backgroundColor: colorSpec.bg,
      borderColor: colorSpec.border,
      textColor: colorSpec.text,
      extendedProps: {
        id: b.id,
        userName: b.userName,
        userType: b.userType,
        venue: b.venue,
        zoomAccount: b.zoomAccount,
        date: b.date,
        startTime: b.startTime,
        endTime: b.endTime,
        purpose: b.purpose,
        pin: b.pin,
        zoomLink: b.zoomLink,
        status: b.status
      }
    };
  });

  const handleEventClick = (info) => {
    onEventClick(info.event.extendedProps);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-md p-6 h-full min-h-[500px]">
      <FullCalendar
        plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
        initialView="dayGridMonth"
        headerToolbar={{
          left: "prev,next today",
          center: "title",
          right: "dayGridMonth,timeGridWeek,timeGridDay"
        }}
        events={events}
        eventClick={handleEventClick}
        locale="th"
        slotMinTime="07:00:00"
        slotMaxTime="21:00:00"
        allDaySlot={false}
        height="auto"
        eventTimeFormat={{
          hour: "2-digit",
          minute: "2-digit",
          meridiem: false,
          hour12: false
        }}
        buttonText={{
          today: "วันนี้",
          month: "เดือน",
          week: "สัปดาห์",
          day: "วัน"
        }}
      />
      
      {/* คำอธิบายสัญลักษณ์สีบนปฏิทิน */}
      <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap gap-4 text-xs font-kanit">
        <span className="text-slate-500 font-medium">สัญลักษณ์สีบัญชี Zoom:</span>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full border border-indigo-400 bg-indigo-50"></span>
          <span className="text-indigo-800 font-semibold">บัญชี Zoom 1</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full border border-emerald-400 bg-emerald-50"></span>
          <span className="text-emerald-800 font-semibold">บัญชี Zoom 2</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full border border-amber-400 bg-amber-50"></span>
          <span className="text-amber-800 font-semibold">บัญชี Zoom 3 (ห้องประชุม)</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full border border-slate-400 bg-slate-100"></span>
          <span className="text-slate-700 font-semibold">ไม่ใช้งาน Zoom (กายภาพเท่านั้น)</span>
        </div>
      </div>
    </div>
  );
}
