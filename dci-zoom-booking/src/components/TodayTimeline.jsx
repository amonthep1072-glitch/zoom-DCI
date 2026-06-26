import React from "react";
import { Clock, MapPin, Video } from "lucide-react";

export default function TodayTimeline({ bookings = [] }) {
  const todayStr = new Date().toISOString().split("T")[0];
  const hours = Array.from({ length: 13 }, (_, i) => i + 8); // 8:00 to 20:00

  const zoomAccounts = [
    "บัญชี Zoom 1",
    "บัญชี Zoom 2",
    "บัญชี Zoom 3 (ห้องประชุม)"
  ];

  // กรองเฉพาะการจองของวันนี้ที่ไม่ได้ยกเลิก
  const todayBookings = bookings.filter(
    (b) => b.date === todayStr && b.status !== "ยกเลิก"
  );

  // คำนวณความคืบหน้าของเวลาปัจจุบัน (สำหรับวาดเส้นเวลาปัจจุบันสีแดงลากผ่าน)
  const getCurrentTimeIndicator = () => {
    const now = new Date();
    const currH = now.getHours();
    const currM = now.getMinutes();
    
    if (currH < 8 || currH >= 20) return null;
    
    const startHour = 8;
    const totalMinutes = (20 - 8) * 60;
    const currentMinutes = (currH - startHour) * 60 + currM;
    return (currentMinutes / totalMinutes) * 100;
  };

  const timePercent = getCurrentTimeIndicator();

  // ตรวจสอบว่าช่วงชั่วโมงนั้น ๆ มีคนจองไว้หรือไม่
  const getBookingForSlot = (account, hr) => {
    return todayBookings.find((b) => {
      if (b.zoomAccount !== account) return false;
      const [startH] = b.startTime.split(":").map(Number);
      const [endH] = b.endTime.split(":").map(Number);
      return hr >= startH && hr < endH;
    });
  };

  const getRoomColorClass = (account) => {
    if (account.includes("Zoom 1")) return "bg-indigo-500 text-white border-indigo-600";
    if (account.includes("Zoom 2")) return "bg-emerald-500 text-white border-emerald-600";
    return "bg-amber-500 text-white border-amber-600";
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-md p-6 mb-8 relative">
      <h2 className="font-kanit text-lg font-semibold text-slate-800 flex items-center gap-2 mb-4">
        <Clock className="w-5 h-5 text-buddhist-600" />
        ตารางเวลาใช้งานวันนี้ (Today's Hourly Grid)
        <span className="text-xs bg-buddhist-50 text-buddhist-800 border border-buddhist-100 py-1 px-2.5 rounded-full font-medium ml-auto">
          {new Date().toLocaleDateString("th-TH", { day: "numeric", month: "long", year: "numeric" })}
        </span>
      </h2>

      {/* Grid Container */}
      <div className="overflow-x-auto">
        <div className="min-w-[800px] relative pb-2 pt-2">
          
          {/* Header Row: Hours */}
          <div className="grid grid-cols-12 border-b border-slate-100 pb-2 text-center text-xs font-kanit font-semibold text-slate-400">
            {hours.slice(0, 12).map((hr) => (
              <div key={hr} className="border-l border-slate-100 first:border-l-0">
                {hr < 10 ? `0${hr}` : hr}:00 น.
              </div>
            ))}
          </div>

          {/* Current Time Line Indicator */}
          {timePercent !== null && (
            <div 
              className="absolute top-8 bottom-2 w-0.5 bg-rose-500 z-10 opacity-70 pointer-events-none"
              style={{ left: `calc(${timePercent}% + 8px)` }}
            >
              <div className="w-2 h-2 bg-rose-500 rounded-full -ml-[3px] -mt-1 shadow-sm"></div>
            </div>
          )}

          {/* Data Rows */}
          <div className="space-y-4 mt-3">
            {zoomAccounts.map((account) => {
              const rowId = account.split(" (")[0];
              return (
                <div key={account} className="flex items-center gap-3">
                  {/* Left Label */}
                  <div className="w-32 flex-shrink-0 font-kanit text-xs font-bold text-slate-600">
                    {rowId}
                  </div>
                  
                  {/* Timeline Bar Block */}
                  <div className="flex-1 grid grid-cols-12 h-14 bg-slate-50 border border-slate-100 rounded-xl relative overflow-hidden">
                    {hours.slice(0, 12).map((hr) => {
                      const b = getBookingForSlot(account, hr);
                      if (!b) {
                        return (
                          <div 
                            key={hr} 
                            className="border-l border-slate-100 first:border-l-0 h-full hover:bg-slate-100 hover:bg-opacity-50 transition-colors"
                          ></div>
                        );
                      }
                      
                      // ตรวจสอบว่าชั่วโมงนี้คือเวลาเริ่มต้นของการจองหรือไม่ เพื่อเขียนข้อความรายละเอียด
                      const [startH] = b.startTime.split(":").map(Number);
                      const isStart = hr === startH;

                      return (
                        <div
                          key={hr}
                          className={`h-full border-l border-slate-100 first:border-l-0 flex flex-col justify-center px-2 py-1 select-none overflow-hidden text-[10px] relative font-sarabun transition-all
                            ${getRoomColorClass(account)}`}
                        >
                          {isStart && (
                            <div className="font-semibold truncate">
                              {b.userName.split(" ")[0]} ({b.venue.replace("ห้องเรียน ", "")})
                            </div>
                          )}
                          {isStart && (
                            <div className="opacity-90 text-[9px] truncate">
                              {b.startTime}-{b.endTime}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

        </div>
      </div>

      {/* Legend คำอธิบายสถานที่ */}
      <div className="mt-4 flex gap-6 text-[10px] font-kanit justify-end text-slate-400">
        <span className="flex items-center gap-1"><MapPin className="w-3 h-3 text-slate-400" />สถานที่กายภาพระบุไว้ในแถบกิจกรรม เช่น (A) สำหรับห้องเรียน A</span>
        <span className="flex items-center gap-1"><Video className="w-3 h-3 text-indigo-500" />แถบสีระบุบัญชีซูมที่ใช้จอง</span>
      </div>
    </div>
  );
}
