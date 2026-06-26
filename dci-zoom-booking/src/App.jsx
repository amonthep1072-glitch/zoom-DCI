import React, { useState, useEffect } from "react";
import BookingForm from "./components/BookingForm";
import BookingCalendar from "./components/BookingCalendar";
import BookingModal from "./components/BookingModal";
import TodayTimeline from "./components/TodayTimeline";
import AdminPanel from "./components/AdminPanel";
import Toast from "./components/Toast";
import { getBookings, addBooking, cancelBooking, saveZoomSettings, login, activateUser } from "./api";
import { CalendarRange, Info, RefreshCw, ShieldAlert, CheckCircle, Copy, Check, X, LogIn, LogOut, Key, UserCheck } from "lucide-react";

export default function App() {
  const [currentUser, setCurrentUser] = useState(() => {
    const saved = localStorage.getItem("dci_zoom_current_user");
    return saved ? JSON.parse(saved) : null;
  });

  const [bookings, setBookings] = useState([]);
  const [zoomSettings, setZoomSettings] = useState({});
  const [users, setUsers] = useState([]); // ดึงข้อมูลผู้ใช้ทั้งหมดมาแสดงในแผงผู้ใช้สำหรับ Admin
  const [venues, setVenues] = useState([]); // รายชื่อสถานที่จอง
  const [selectedBooking, setSelectedBooking] = useState(null);
  
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [toast, setToast] = useState(null);
  
  // สถานะเปิดระบบหลังบ้านและป๊อปอัปผลลัพธ์
  const [showAdmin, setShowAdmin] = useState(false);
  const [successBooking, setSuccessBooking] = useState(null);
  const [copiedPin, setCopiedPin] = useState(false);

  // ฟอร์มล็อกอิน
  const [loginMode, setLoginMode] = useState("login"); // "login" หรือ "activate"
  const [loginId, setLoginId] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [activateId, setActivateId] = useState("");
  const [activateLast4, setActivateLast4] = useState("");

  // โหลดรายการจองและการตั้งค่า
  const loadBookings = async (showFeedback = false) => {
    if (showFeedback) setRefreshing(true);
    try {
      const result = await getBookings();
      setBookings(result.bookings);
      setZoomSettings(result.zoomSettings);
      setUsers(result.users || []);
      setVenues(result.venues || []);
      if (showFeedback) {
        showToast("อัปเดตตารางเวลาล่าสุดเรียบร้อย", "success");
      }
    } catch (err) {
      showToast(err.message || "ไม่สามารถดึงข้อมูลการจองได้", "error");
    } finally {
      if (showFeedback) setRefreshing(false);
    }
  };

  useEffect(() => {
    if (currentUser) {
      loadBookings();
    }
  }, [currentUser]);

  const showToast = (message, type = "success") => {
    setToast({ message, type });
  };

  // จัดการล็อกอิน
  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    if (!loginId.trim() || !loginPassword.trim()) {
      showToast("กรุณากรอกรหัสประจำตัวและรหัสผ่าน", "error");
      return;
    }
    setLoading(true);
    try {
      const result = await login(loginId, loginPassword);
      if (result.status === "success") {
        setCurrentUser(result.user);
        localStorage.setItem("dci_zoom_current_user", JSON.stringify(result.user));
        showToast(`ยินดีต้อนรับคุณ ${result.user.name}`, "success");
      } else if (result.status === "activation_required") {
        showToast(result.message, "info");
        // ย้ายไปหน้าเปิดใช้งาน
        setActivateId(loginId);
        setLoginMode("activate");
      } else {
        showToast(result.message || "ล็อกอินไม่สำเร็จ", "error");
      }
    } catch (err) {
      showToast("เกิดข้อผิดพลาดในการล็อกอิน", "error");
    } finally {
      setLoading(false);
    }
  };

  // จัดการเปิดใช้งานบัญชีครั้งแรก
  const handleActivateSubmit = async (e) => {
    e.preventDefault();
    if (!activateId.trim() || !activateLast4.trim()) {
      showToast("กรุณากรอกข้อมูลให้ครบถ้วน", "error");
      return;
    }
    setLoading(true);
    try {
      const result = await activateUser(activateId, activateLast4);
      if (result.status === "success") {
        setCurrentUser(result.user);
        localStorage.setItem("dci_zoom_current_user", JSON.stringify(result.user));
        showToast(result.message, "success");
        setLoginMode("login");
        setLoginId("");
        setLoginPassword("");
        setActivateId("");
        setActivateLast4("");
      } else {
        showToast(result.message || "เปิดใช้งานไม่สำเร็จ", "error");
      }
    } catch (err) {
      showToast("เกิดข้อผิดพลาดในการเปิดใช้งานบัญชี", "error");
    } finally {
      setLoading(false);
    }
  };

  // จัดการออกจากระบบ
  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem("dci_zoom_current_user");
    showToast("ออกจากระบบเรียบร้อยแล้ว", "success");
  };

  // จัดการบันทึกการจองใหม่
  const handleBookingSubmit = async (bookingData, resetForm) => {
    if (!currentUser) return;
    setLoading(true);
    
    // แนบข้อมูลผู้ใช้งานปัจจุบัน
    const completeBookingData = {
      ...bookingData,
      userId: currentUser.id,
      userName: currentUser.name,
      userType: currentUser.type
    };

    try {
      const result = await addBooking(completeBookingData);
      if (result.status === "success") {
        resetForm();
        await loadBookings();
        
        // เปิดป๊อปอัปแจ้งผลสำเร็จพร้อม PIN ยกเลิก 4 หลัก
        setSuccessBooking({
          ...completeBookingData,
          pin: result.pin,
          zoomLink: result.zoomLink
        });
        showToast("ส่งคำขอจองสำเร็จแล้ว", "success");
      } else {
        showToast(result.message || "การจองล้มเหลว", "error");
      }
    } catch (err) {
      showToast(err.message || "เกิดข้อผิดพลาดในการเชื่อมต่อ", "error");
    } finally {
      setLoading(false);
    }
  };

  // จัดการยกเลิกการจอง
  const handleCancelBooking = async (bookingId, pin, isAdmin = false) => {
    try {
      const currentUserId = currentUser ? currentUser.id : null;
      const result = await cancelBooking(bookingId, pin, isAdmin, currentUserId);
      if (result.status === "success") {
        showToast(result.message || "ยกเลิกการจองสำเร็จ", "success");
        await loadBookings();
        return { status: "success" };
      } else {
        return { status: "error", message: result.message };
      }
    } catch (err) {
      return { status: "error", message: "ไม่สามารถส่งคำขอยกเลิกได้" };
    }
  };

  // จัดการแก้ไขลิงก์ Zoom ในฐานะแอดมิน (เก็บไว้เพื่อ Backward Compatibility)
  const handleSaveZoomSettings = async (settings) => {
    try {
      const result = await saveZoomSettings(settings);
      if (result.status === "success") {
        showToast("บันทึกตั้งค่าลิงก์ Zoom สำเร็จ", "success");
        await loadBookings();
        return { status: "success" };
      } else {
        return { status: "error", message: result.message };
      }
    } catch (err) {
      return { status: "error", message: "เกิดข้อผิดพลาดขณะส่งคำขอ" };
    }
  };

  const handleCopyPin = async () => {
    if (!successBooking) return;
    try {
      await navigator.clipboard.writeText(successBooking.pin);
      setCopiedPin(true);
      setTimeout(() => setCopiedPin(false), 2000);
    } catch (err) {
      console.error(err);
    }
  };

  // ดึงข้อความทักทายที่สุภาพและเหมาะสมตามกลุ่มผู้จอง
  const getGreetingMessage = () => {
    if (!currentUser) return "";
    const name = currentUser.name;
    if (currentUser.type === "พระนิสิต" || currentUser.type === "เณรนิสิต") {
      return `นมัสการ ${name} (${currentUser.type})`;
    }
    return `สวัสดี โยม${name.replace(/^โยม/, "")} (${currentUser.type})`;
  };

  // --- RENDERING LOGIN SCREEN ---
  if (!currentUser) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 font-sarabun selection:bg-buddhist-200">
        <div className="w-full max-w-md bg-white rounded-3xl border border-buddhist-100 shadow-xl overflow-hidden p-6 sm:p-8 relative">
          
          {/* Top subtle decorative pattern */}
          <div className="absolute top-0 inset-x-0 h-2 bg-gradient-to-r from-buddhist-400 via-buddhist-500 to-buddhist-600"></div>
          
          <div className="text-center mb-6">
            <div className="w-16 h-16 mx-auto bg-buddhist-50 rounded-2xl border border-buddhist-100 shadow-sm text-buddhist-600 flex items-center justify-center mb-4">
              <CalendarRange className="w-8 h-8 text-buddhist-600" />
            </div>
            <h2 className="font-kanit text-lg sm:text-xl font-bold text-slate-800 tracking-wide">
              ระบบจองห้องซูมและสถานที่จัดงาน
            </h2>
            <p className="text-xs text-buddhist-700 font-kanit font-medium mt-1">
              สถาบันพุทธศาสตร์ศึกษา DCI
            </p>
          </div>

          {loginMode === "login" ? (
            /* --- NORMAL LOGIN FORM --- */
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="block font-kanit font-bold text-xs text-slate-600 mb-1.5">
                  รหัสประจำตัว (Student/Employee ID)
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={loginId}
                    onChange={(e) => setLoginId(e.target.value)}
                    placeholder="เช่น ST69001 หรือ EMP2001"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 focus:border-buddhist-400 focus:ring-1 focus:ring-buddhist-400 outline-none text-xs transition-colors"
                  />
                  <LogIn className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
                </div>
              </div>

              <div>
                <label className="block font-kanit font-bold text-xs text-slate-600 mb-1.5">
                  รหัสผ่าน (Password / PIN)
                </label>
                <div className="relative">
                  <input
                    type="password"
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="ระบุรหัสผ่านเข้าใช้งาน"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 focus:border-buddhist-400 focus:ring-1 focus:ring-buddhist-400 outline-none text-xs transition-colors"
                  />
                  <Key className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 bg-buddhist-600 hover:bg-buddhist-700 disabled:bg-slate-300 text-white font-kanit font-bold text-xs rounded-xl shadow-md shadow-buddhist-100 hover:shadow-lg hover:shadow-buddhist-200 active:scale-[0.99] transition-all flex items-center justify-center gap-2"
              >
                {loading ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <>
                    <LogIn className="w-4 h-4" />
                    <span>เข้าสู่ระบบ</span>
                  </>
                )}
              </button>

              <div className="pt-2 text-center border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setLoginMode("activate")}
                  className="font-kanit text-xs text-buddhist-700 hover:text-buddhist-800 font-semibold hover:underline"
                >
                  เข้าใช้งานครั้งแรก? เปิดใช้งานบัญชีที่นี่
                </button>
              </div>
            </form>
          ) : (
            /* --- FIRST TIME ACTIVATION FORM --- */
            <form onSubmit={handleActivateSubmit} className="space-y-4">
              <div className="bg-buddhist-50 border border-buddhist-100 rounded-xl p-3 text-buddhist-800 text-xs leading-relaxed mb-1">
                <p className="font-kanit font-bold text-buddhist-900 mb-0.5">ℹ️ สำหรับการเปิดสิทธิ์ครั้งแรก</p>
                <p>กรุณาระบุรหัสประจำตัวของท่าน และกรอกตัวอักษร/เลขท้าย 4 ตัวของรหัสประจำตัวเพื่อตั้งค่ารหัสผ่านเริ่มต้นและเปิดเข้าใช้งานระบบ</p>
              </div>

              <div>
                <label className="block font-kanit font-bold text-xs text-slate-600 mb-1.5">
                  รหัสประจำตัว
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={activateId}
                    onChange={(e) => setActivateId(e.target.value)}
                    placeholder="ป้อนรหัส เช่น ST69001"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 focus:border-buddhist-400 focus:ring-1 focus:ring-buddhist-400 outline-none text-xs transition-colors"
                  />
                  <LogIn className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
                </div>
              </div>

              <div>
                <label className="block font-kanit font-bold text-xs text-slate-600 mb-1.5">
                  ป้อนอักษร/เลขท้าย 4 ตัวของ ID เพื่อตั้งรหัสผ่าน
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={activateLast4}
                    onChange={(e) => setActivateLast4(e.target.value)}
                    placeholder="ตัวอย่าง ST69001 กรอก: 9001"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 focus:border-buddhist-400 focus:ring-1 focus:ring-buddhist-400 outline-none text-xs transition-colors"
                  />
                  <UserCheck className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white font-kanit font-bold text-xs rounded-xl shadow-md shadow-emerald-100 hover:shadow-lg active:scale-[0.99] transition-all flex items-center justify-center gap-2"
              >
                {loading ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <>
                    <UserCheck className="w-4 h-4" />
                    <span>เปิดใช้งานและเข้าสู่ระบบ</span>
                  </>
                )}
              </button>

              <div className="pt-2 text-center border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setLoginMode("login")}
                  className="font-kanit text-xs text-slate-500 hover:text-slate-700 font-semibold hover:underline"
                >
                  กลับหน้าเข้าสู่ระบบปกติ
                </button>
              </div>
            </form>
          )}

          {/* 💬 Login Error Toasts */}
          {toast && (
            <Toast 
              message={toast.message} 
              type={toast.type} 
              onClose={() => setToast(null)} 
            />
          )}
        </div>
      </div>
    );
  }

  // --- MAIN DASHBOARD SCREEN ---
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sarabun selection:bg-buddhist-200">
      
      {/* 🏛️ Top Header - Serene Buddhist Accent Title */}
      <header className="bg-white border-b border-slate-100 shadow-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-buddhist-50 rounded-2xl border border-buddhist-100 shadow-sm text-buddhist-600 animate-pulse">
              <CalendarRange className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-kanit text-lg sm:text-xl font-bold text-slate-800 tracking-wide">
                ระบบจองห้องซูมและสถานที่จัดงาน
              </h1>
              <p className="text-xs text-buddhist-700 font-kanit font-medium">
                สถาบันพุทธศาสตร์ศึกษา DCI
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-4 flex-wrap justify-center sm:justify-end">
            {/* ข้อความทักทายผู้ใช้ */}
            <div className="flex items-center gap-2 bg-buddhist-50 border border-buddhist-100 px-3 py-1.5 rounded-xl">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
              <span className="text-xs font-kanit font-bold text-buddhist-800">
                {getGreetingMessage()}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {/* ปุ่มแอดมิน */}
              <button
                onClick={() => setShowAdmin(true)}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 bg-slate-800 hover:bg-slate-900 text-white font-kanit text-xs font-semibold active:scale-[0.98] transition-all"
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>ผู้ดูแลระบบ (Admin)</span>
              </button>

              {/* ปุ่มรีเฟรช */}
              <button
                onClick={() => loadBookings(true)}
                disabled={refreshing}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 font-kanit text-xs font-semibold active:scale-[0.98] transition-all"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin text-buddhist-600" : ""}`} />
                <span>{refreshing ? "กำลังรีเฟรช..." : "รีเฟรช"}</span>
              </button>

              {/* ปุ่มออกจากระบบ */}
              <button
                onClick={handleLogout}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-red-200 hover:bg-red-50 text-red-600 font-kanit text-xs font-semibold active:scale-[0.98] transition-all"
                title="ออกจากระบบ"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>ออก</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* 🚀 Main Workspace Content */}
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        
        {/* Banner Alert/Announcement */}
        <div className="mb-6 bg-buddhist-50 border border-buddhist-100 rounded-2xl p-4 flex gap-3 text-buddhist-800">
          <Info className="w-5 h-5 text-buddhist-600 flex-shrink-0 mt-0.5" />
          <div className="text-xs font-sarabun">
            <p className="font-semibold font-kanit text-sm mb-0.5">ระบบเช็คชนสองมิติ (ห้องเรียนกายภาพ & บัญชี Zoom)</p>
            <p className="opacity-90">
              พระนิสิตและอุบาสกสามารถจองใช้ห้องเรียนกายภาพควบคู่กับบัญชี Zoom ได้อย่างเป็นอิสระ โดยระบบจะล็อกคิวป้องกันการชนกันแยกมิติโดยอัตโนมัติ
            </p>
          </div>
        </div>

        {/* 📅 Today's Timeline Row Grid (เพิ่มความชัดเจนของชั่วโมงใช้งานวันนี้) */}
        <TodayTimeline bookings={bookings} />

        {/* 2-Column Responsive Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left Column: Form (Span 4) */}
          <div className="lg:col-span-4 lg:sticky lg:top-24 h-fit">
            <BookingForm 
              onSubmit={handleBookingSubmit} 
              loading={loading} 
              zoomSettings={zoomSettings}
              venues={venues}
              currentUser={currentUser}
            />
          </div>

          {/* Right Column: Calendar (Span 8) */}
          <div className="lg:col-span-8">
            <BookingCalendar 
              bookings={bookings} 
              onEventClick={(booking) => setSelectedBooking(booking)} 
            />
          </div>

        </div>
      </main>

      {/* 🏛️ Footer */}
      <footer className="bg-white border-t border-slate-100 py-6 mt-12 text-center text-slate-400 text-xs font-kanit">
        <p>© {new Date().getFullYear()} สถาบันพุทธศาสตร์ศึกษา DCI | ระบบจองห้องเรียนและบัญชี Zoom เพื่อการเผยแผ่พระพุทธศาสนา</p>
      </footer>

      {/* 💬 Modal แสดงรายละเอียดการจอง */}
      {selectedBooking && (
        <BookingModal 
          booking={selectedBooking} 
          onCancelBooking={handleCancelBooking}
          onClose={() => setSelectedBooking(null)} 
          currentUser={currentUser}
        />
      )}

      {/* 🔐 Admin Panel Modal */}
      {showAdmin && (
        <AdminPanel
          bookings={bookings}
          zoomSettings={zoomSettings}
          users={users}
          venues={venues}
          onCancelBooking={handleCancelBooking}
          onSaveZoomSettings={handleSaveZoomSettings}
          onClose={() => setShowAdmin(false)}
          loadBookings={loadBookings}
          showToast={showToast}
        />
      )}

      {/* 🎉 Pop-up บันทึกจองสำเร็จและแสดงรหัสยกเลิก (PIN) */}
      {successBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900 bg-opacity-40 backdrop-blur-md animate-fade-in">
          <div className="bg-white w-full max-w-sm rounded-2xl border border-slate-100 shadow-2xl overflow-hidden p-6 relative font-sarabun text-sm text-slate-700">
            <button 
              onClick={() => setSuccessBooking(null)}
              className="absolute top-4 right-4 p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex flex-col items-center justify-center text-center pb-4 mb-4 border-b border-slate-100">
              <div className="p-3 bg-emerald-50 rounded-full text-emerald-600 border border-emerald-100 shadow-sm mb-3">
                <CheckCircle className="w-8 h-8" />
              </div>
              <h3 className="font-kanit font-bold text-base text-slate-800">ส่งขอจองใช้ห้องเรียบร้อย</h3>
              <p className="text-xs text-slate-400 mt-1">ข้อมูลถูกเก็บันทึกเข้าระบบเรียบร้อยแล้ว</p>
            </div>

            <div className="space-y-2 mb-5">
              <div className="flex justify-between"><span className="text-slate-400">ผู้จอง:</span><span className="font-semibold text-slate-800">{successBooking.userName}</span></div>
              <div className="flex justify-between"><span className="text-slate-400">สถานที่:</span><span className="font-semibold text-slate-800">{successBooking.venue}</span></div>
              <div className="flex justify-between"><span className="text-slate-400">บัญชี Zoom:</span><span className="font-semibold text-slate-800">{successBooking.zoomAccount.split(" (")[0]}</span></div>
              <div className="flex justify-between"><span className="text-slate-400">วันที่:</span><span className="font-semibold text-slate-800">{successBooking.date}</span></div>
              <div className="flex justify-between"><span className="text-slate-400">ช่วงเวลา:</span><span className="font-semibold text-slate-800">{successBooking.startTime} - {successBooking.endTime} น.</span></div>
            </div>

            {/* รหัสยกเลิกการจอง */}
            <div className="bg-buddhist-50 border border-buddhist-100 rounded-xl p-4 flex flex-col items-center justify-center text-center">
              <span className="text-xs text-buddhist-800 font-kanit font-semibold mb-1">รหัสยกเลิกการจองของคุณ (PIN)</span>
              <div className="flex items-center gap-2">
                <span className="font-mono text-2xl font-black text-buddhist-800 tracking-wider">
                  {successBooking.pin}
                </span>
                <button
                  onClick={handleCopyPin}
                  className={`p-1.5 rounded-lg border border-buddhist-200 transition-colors flex items-center justify-center
                    ${copiedPin ? "bg-emerald-600 text-white border-emerald-600" : "bg-white text-buddhist-700"}`}
                >
                  {copiedPin ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
              <span className="text-[10px] text-buddhist-600 mt-2 font-medium">
                * คุณสามารถกดยกเลิกสิทธิ์จองนี้ผ่านปฏิทินได้ทันทีโดยไม่ต้องใช้ PIN เนื่องจากล็อกอินใช้งานอยู่
              </span>
            </div>

            <button
              onClick={() => setSuccessBooking(null)}
              className="w-full mt-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-kanit font-semibold text-xs transition-colors"
            >
              รับทราบ / ปิดหน้าต่าง
            </button>
          </div>
        </div>
      )}

      {/* 💬 Toasts Notification */}
      {toast && (
        <Toast 
          message={toast.message} 
          type={toast.type} 
          onClose={() => setToast(null)} 
        />
      )}

    </div>
  );
}
