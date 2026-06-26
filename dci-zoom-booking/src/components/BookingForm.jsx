import React, { useState, useEffect } from "react";
import { Calendar, Clock, Video, User, ListCollapse, BookOpen, MapPin } from "lucide-react";

export default function BookingForm({ onSubmit, loading, zoomSettings = {}, venues = [], currentUser = null }) {
  const [userType, setUserType] = useState("พระนิสิต");
  const [userName, setUserName] = useState("");
  const [venue, setVenue] = useState("ไม่ใช้ห้องประชุม (ใช้เฉพาะ Zoom ออนไลน์)");
  const [zoomAccount, setZoomAccount] = useState("ไม่ใช้งาน Zoom (ใช้เฉพาะห้องประชุมกายภาพ)");
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("10:00");
  const [purpose, setPurpose] = useState("");
  
  // โหลดข้อมูลผู้ใช้งานปัจจุบัน
  useEffect(() => {
    if (currentUser) {
      setUserType(currentUser.type);
      setUserName(currentUser.name);
    }
  }, [currentUser]);

  // ซิงค์ค่าห้องที่เลือกให้อยู่ในขอบเขตปัจจุบันป้องกันบั๊กกรณีห้องโดนแอดมินลบ
  useEffect(() => {
    if (venues.length > 0 && venue !== "ไม่ใช้ห้องประชุม (ใช้เฉพาะ Zoom ออนไลน์)" && !venues.includes(venue)) {
      setVenue(venues[0]);
    }
  }, [venues, venue]);

  // ซิงค์ค่าบัญชี Zoom ที่เลือกให้อยู่ในขอบเขตปัจจุบัน
  useEffect(() => {
    const zoomOptions = Object.keys(zoomSettings);
    if (zoomOptions.length > 0 && zoomAccount !== "ไม่ใช้งาน Zoom (ใช้เฉพาะห้องประชุมกายภาพ)" && !zoomOptions.includes(zoomAccount)) {
      setZoomAccount(zoomOptions[0]);
    }
  }, [zoomSettings, zoomAccount]);

  // โหลดรายการบัญชี Zoom จาก Settings
  const zoomOptions = [
    "ไม่ใช้งาน Zoom (ใช้เฉพาะห้องประชุมกายภาพ)",
    ...Object.keys(zoomSettings)
  ];

  // ป้องกันการเลือกวันในอดีต
  const todayStr = new Date().toISOString().split("T")[0];

  const resetForm = () => {
    setPurpose("");
    setDate("");
    setStartTime("09:00");
    setEndTime("10:00");
  };

  const handleStartTimeChange = (e) => {
    const startVal = e.target.value;
    setStartTime(startVal);
    
    const [h, m] = startVal.split(":").map(Number);
    const endH = (h + 1) % 24;
    const endHStr = endH < 10 ? `0${endH}` : `${endH}`;
    const mStr = m < 10 ? `0${m}` : `${m}`;
    setEndTime(`${endHStr}:${mStr}`);
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (!userName.trim() || !date || !startTime || !endTime) return;
    
    // แจ้งเตือนหากเลือก "ไม่ใช้ทั้งสถานที่ และ ไม่ใช้ทั้ง Zoom"
    if (
      venue === "ไม่ใช้ห้องประชุม (ใช้เฉพาะ Zoom ออนไลน์)" &&
      zoomAccount === "ไม่ใช้งาน Zoom (ใช้เฉพาะห้องประชุมกายภาพ)"
    ) {
      alert("กรุณาเลือก ทรัพยากรอย่างน้อย 1 อย่าง (สถานที่ใช้งาน หรือ บัญชี Zoom)");
      return;
    }

    onSubmit({
      userType,
      userName,
      venue,
      zoomAccount,
      date,
      startTime,
      endTime,
      purpose
    }, resetForm);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-md p-6 relative overflow-hidden">
      {/* Saffron Gold bar */}
      <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-buddhist-400 via-buddhist-600 to-buddhist-700"></div>

      <h2 className="font-kanit text-lg font-semibold text-slate-800 flex items-center gap-2 mb-5">
        <Video className="w-5 h-5 text-buddhist-600" />
        จองสถานที่เรียน & ห้อง Zoom
      </h2>

      <form onSubmit={handleFormSubmit} className="space-y-4 font-sarabun text-sm">
        {/* ประเภทผู้จอง (แสดงอย่างเดียว) */}
        <div>
          <label className="block text-slate-600 font-medium mb-1.5 flex items-center gap-1.5">
            <ListCollapse className="w-4 h-4 text-buddhist-600" />
            ประเภทผู้ใช้งาน
          </label>
          <input
            type="text"
            readOnly
            value={userType}
            className="w-full px-4 py-2.5 rounded-xl border border-slate-100 bg-slate-50 text-slate-500 font-kanit text-xs focus:outline-none select-none cursor-not-allowed"
          />
        </div>

        {/* ชื่อผู้จอง */}
        <div>
          <label className="block text-slate-600 font-medium mb-1.5 flex items-center gap-1.5">
            <User className="w-4 h-4 text-buddhist-600" />
            ชื่อผู้จอง / ฉายา
          </label>
          <input
            type="text"
            readOnly
            value={userName}
            className="w-full px-4 py-2.5 rounded-xl border border-slate-100 bg-slate-50 text-slate-500 font-sarabun focus:outline-none select-none cursor-not-allowed"
          />
        </div>

        {/* 1. เลือกสถานที่กายภาพ */}
        <div>
          <label className="block text-slate-600 font-medium mb-1.5 flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-buddhist-600" />
            1. สถานที่ / ห้องเรียนกายภาพ
          </label>
          <select
            value={venue}
            onChange={(e) => setVenue(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-buddhist-500 focus:border-buddhist-500 transition-all font-sarabun text-slate-700 bg-white"
          >
            <option value="ไม่ใช้ห้องประชุม (ใช้เฉพาะ Zoom ออนไลน์)">❌ ไม่ใช้สถานที่ (ใช้เฉพาะ Zoom ออนไลน์)</option>
            {venues.map((v) => (
              <option key={v} value={v}>🏫 {v}</option>
            ))}
          </select>
        </div>

        {/* 2. เลือกบัญชี Zoom */}
        <div>
          <label className="block text-slate-600 font-medium mb-1.5 flex items-center gap-1.5">
            <Video className="w-4 h-4 text-buddhist-600" />
            2. บัญชี Zoom
          </label>
          <select
            value={zoomAccount}
            onChange={(e) => setZoomAccount(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-buddhist-500 focus:border-buddhist-500 transition-all font-sarabun text-slate-700 bg-white"
          >
            {zoomOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt.includes("ไม่ใช้งาน") ? "❌ " : "🎦 "} {opt}
              </option>
            ))}
          </select>
        </div>

        {/* เลือกวันที่ */}
        <div>
          <label className="block text-slate-600 font-medium mb-1.5 flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-buddhist-600" />
            เลือกวันที่
          </label>
          <input
            type="date"
            required
            min={todayStr}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-buddhist-500 focus:border-buddhist-500 transition-all font-sarabun text-slate-700"
          />
        </div>

        {/* เลือกเวลาเริ่มต้น - เวลาสิ้นสุด */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-slate-600 font-medium mb-1.5 flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-buddhist-600" />
              เวลาเริ่มต้น
            </label>
            <input
              type="time"
              required
              value={startTime}
              onChange={handleStartTimeChange}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-buddhist-500 focus:border-buddhist-500 transition-all font-sarabun text-slate-700"
            />
          </div>
          <div>
            <label className="block text-slate-600 font-medium mb-1.5 flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-buddhist-600" />
              เวลาสิ้นสุด
            </label>
            <input
              type="time"
              required
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-buddhist-500 focus:border-buddhist-500 transition-all font-sarabun text-slate-700"
            />
          </div>
        </div>

        {/* วัตถุประสงค์การใช้ */}
        <div>
          <label className="block text-slate-600 font-medium mb-1.5 flex items-center gap-1.5">
            <BookOpen className="w-4 h-4 text-buddhist-600" />
            วัตถุประสงค์การใช้งาน
          </label>
          <textarea
            value={purpose}
            onChange={(e) => setPurpose(e.target.value)}
            placeholder="ระบุวิชาเรียน ประชุมกลุ่ม กิจกรรมสวดมนต์..."
            rows="2"
            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-buddhist-500 focus:border-buddhist-500 transition-all font-sarabun placeholder-slate-400 text-slate-700 resize-none"
          />
        </div>

        {/* ปุ่ม Submit */}
        <button
          type="submit"
          disabled={loading}
          className={`w-full py-3 px-4 rounded-xl font-kanit font-semibold text-white bg-gradient-to-r from-buddhist-600 to-buddhist-700 hover:from-buddhist-700 hover:to-buddhist-800 active:scale-[0.98] transition-all duration-150 shadow-md flex items-center justify-center gap-2
            ${loading ? "opacity-75 cursor-not-allowed" : ""}`}
        >
          {loading ? (
            <>
              <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              กำลังบันทึก...
            </>
          ) : (
            "ส่งคำขอจองใช้ห้อง"
          )}
        </button>
      </form>
    </div>
  );
}
