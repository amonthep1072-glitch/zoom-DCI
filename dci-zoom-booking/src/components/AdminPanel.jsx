import React, { useState } from "react";
import { Lock, Unlock, Settings, Table, LogOut, Check, Search, Trash2, SlidersHorizontal, RefreshCw, X, Users, UserPlus, RotateCcw, MapPin, Video, Plus } from "lucide-react";
import { 
  adminAddUser, 
  adminResetUserPassword, 
  adminDeleteUser,
  adminAddVenue,
  adminDeleteVenue,
  adminAddZoomAccount,
  adminDeleteZoomAccount
} from "../api";

export default function AdminPanel({ 
  bookings = [], 
  zoomSettings = {}, 
  users = [],
  venues = [],
  onCancelBooking, 
  onSaveZoomSettings,
  onClose,
  loadBookings,
  showToast
}) {
  const [auth, setAuth] = useState(false);
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  
  const [activeTab, setActiveTab] = useState("bookings"); // 'bookings' | 'settings' | 'users'
  
  // สถานะจัดการใน Tab 1: ตารางผู้จอง
  const [search, setSearch] = useState("");
  const [filterVenue, setFilterVenue] = useState("");
  const [filterZoom, setFilterZoom] = useState("");
  
  // สถานะจัดการใน Tab 2: ตั้งค่า Zoom & Venues
  const [newVenueName, setNewVenueName] = useState("");
  const [newZoomName, setNewZoomName] = useState("");
  const [newZoomLink, setNewZoomLink] = useState("");
  const [settingsLoading, setSettingsLoading] = useState(false);

  // สถานะจัดการใน Tab 3: จัดการผู้ใช้งาน
  const [newUserId, setNewUserId] = useState("");
  const [newUserName, setNewUserName] = useState("");
  const [newUserType, setNewUserType] = useState("พระนิสิต");
  const [userSearch, setUserSearch] = useState("");
  const [userActionLoading, setUserActionLoading] = useState(false);

  const handleLoginSubmit = (e) => {
    e.preventDefault();
    if (password === "dciadmin") {
      setAuth(true);
      setAuthError("");
    } else {
      setAuthError("รหัสผ่านผู้ดูแลระบบไม่ถูกต้อง กรุณาลองใหม่");
    }
  };

  const handleAdminCancel = async (bookingId) => {
    if (!window.confirm("คุณแน่ใจหรือไม่ที่จะยกเลิกสิทธิ์การจองรายการนี้ (ในฐานะผู้ดูแลระบบ)?")) {
      return;
    }
    
    try {
      const result = await onCancelBooking(bookingId, "", true); // isAdmin = true, pin = ""
      if (result.status !== "success") {
        alert(result.message || "ยกเลิกไม่สำเร็จ");
      }
    } catch (err) {
      alert("เกิดข้อผิดพลาดในการส่งคำขอ");
    }
  };

  // จัดการเพิ่มสถานที่จัดงาน
  const handleAddVenueSubmit = async (e) => {
    e.preventDefault();
    if (!newVenueName.trim()) return;
    setSettingsLoading(true);
    try {
      const result = await adminAddVenue(newVenueName);
      if (result.status === "success") {
        showToast(result.message, "success");
        setNewVenueName("");
        await loadBookings();
      } else {
        showToast(result.message || "เพิ่มสถานที่ล้มเหลว", "error");
      }
    } catch (err) {
      showToast("เกิดข้อผิดพลาดในการเชื่อมต่อ", "error");
    } finally {
      setSettingsLoading(false);
    }
  };

  // จัดการลบสถานที่จัดงาน
  const handleDeleteVenue = async (venueName) => {
    if (!window.confirm(`คุณแน่ใจที่จะลบสถานที่ "${venueName}" หรือไม่? รายการจองเดิมจะยังคงอยู่ แต่ผู้ใช้จะไม่สามารถเลือกสถานที่นี้ในการจองใหม่ได้อีก`)) {
      return;
    }
    setSettingsLoading(true);
    try {
      const result = await adminDeleteVenue(venueName);
      if (result.status === "success") {
        showToast(result.message, "success");
        await loadBookings();
      } else {
        showToast(result.message || "ลบสถานที่ล้มเหลว", "error");
      }
    } catch (err) {
      showToast("เกิดข้อผิดพลาดในการเชื่อมต่อ", "error");
    } finally {
      setSettingsLoading(false);
    }
  };

  // จัดการเพิ่มบัญชี Zoom
  const handleAddZoomSubmit = async (e) => {
    e.preventDefault();
    if (!newZoomName.trim() || !newZoomLink.trim()) return;
    setSettingsLoading(true);
    try {
      const result = await adminAddZoomAccount(newZoomName, newZoomLink);
      if (result.status === "success") {
        showToast(result.message, "success");
        setNewZoomName("");
        setNewZoomLink("");
        await loadBookings();
      } else {
        showToast(result.message || "เพิ่มบัญชี Zoom ล้มเหลว", "error");
      }
    } catch (err) {
      showToast("เกิดข้อผิดพลาดในการเชื่อมต่อ", "error");
    } finally {
      setSettingsLoading(false);
    }
  };

  // จัดการลบบัญชี Zoom
  const handleDeleteZoom = async (zoomName) => {
    if (!window.confirm(`คุณแน่ใจที่จะลบบัญชี Zoom "${zoomName}" หรือไม่?`)) {
      return;
    }
    setSettingsLoading(true);
    try {
      const result = await adminDeleteZoomAccount(zoomName);
      if (result.status === "success") {
        showToast(result.message, "success");
        await loadBookings();
      } else {
        showToast(result.message || "ลบบัญชี Zoom ล้มเหลว", "error");
      }
    } catch (err) {
      showToast("เกิดข้อผิดพลาดในการเชื่อมต่อ", "error");
    } finally {
      setSettingsLoading(false);
    }
  };

  // จัดการเพิ่มผู้ใช้ใหม่
  const handleAddUserSubmit = async (e) => {
    e.preventDefault();
    if (!newUserId.trim() || !newUserName.trim()) {
      showToast("กรุณากรอกข้อมูลผู้ใช้ให้ครบถ้วน", "error");
      return;
    }
    setUserActionLoading(true);
    try {
      const result = await adminAddUser({
        id: newUserId,
        name: newUserName,
        type: newUserType
      });
      if (result.status === "success") {
        showToast(result.message, "success");
        setNewUserId("");
        setNewUserName("");
        setNewUserType("พระนิสิต");
        await loadBookings();
      } else {
        showToast(result.message || "เพิ่มผู้ใช้ไม่สำเร็จ", "error");
      }
    } catch (err) {
      showToast("เกิดข้อผิดพลาดในการเพิ่มผู้ใช้", "error");
    } finally {
      setUserActionLoading(false);
    }
  };

  // รีเซ็ตรหัสผ่านผู้ใช้
  const handleResetUserPassword = async (userId, userName) => {
    if (!window.confirm(`คุณแน่ใจหรือไม่ที่จะรีเซ็ตรหัสผ่านของ ${userName}? บัญชีจะกลับไปอยู่ในสถานะ "รอเปิดใช้งานครั้งแรก"`)) {
      return;
    }
    setUserActionLoading(true);
    try {
      const result = await adminResetUserPassword(userId);
      if (result.status === "success") {
        showToast(result.message, "success");
        await loadBookings();
      } else {
        showToast(result.message || "รีเซ็ตไม่สำเร็จ", "error");
      }
    } catch (err) {
      showToast("เกิดข้อผิดพลาด", "error");
    } finally {
      setUserActionLoading(false);
    }
  };

  // ลบผู้ใช้
  const handleDeleteUser = async (userId, userName) => {
    if (!window.confirm(`คุณแน่ใจหรือไม่ที่จะลบผู้ใช้งาน ${userName} ออกจากระบบ? การจองเดิมของเขายังคงอยู่แต่เขาจะไม่สามารถเข้าใช้งานระบบได้อีก`)) {
      return;
    }
    setUserActionLoading(true);
    try {
      const result = await adminDeleteUser(userId);
      if (result.status === "success") {
        showToast(result.message, "success");
        await loadBookings();
      } else {
        showToast(result.message || "ลบไม่สำเร็จ", "error");
      }
    } catch (err) {
      showToast("เกิดข้อผิดพลาด", "error");
    } finally {
      setUserActionLoading(false);
    }
  };

  // ตัวกรองตารางข้อมูลการจอง
  const filteredBookings = bookings.filter((b) => {
    const matchSearch = 
      b.userName.toLowerCase().includes(search.toLowerCase()) || 
      b.purpose.toLowerCase().includes(search.toLowerCase()) ||
      b.id.toLowerCase().includes(search.toLowerCase());
      
    const matchVenue = filterVenue === "" || b.venue === filterVenue;
    const matchZoom = filterZoom === "" || b.zoomAccount === filterZoom;
    
    return matchSearch && matchVenue && matchZoom;
  });

  // ตัวกรองข้อมูลผู้ใช้งาน
  const filteredUsers = users.filter((u) => {
    return (
      u.id.toLowerCase().includes(userSearch.toLowerCase()) ||
      u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
      u.type.toLowerCase().includes(userSearch.toLowerCase())
    );
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900 bg-opacity-40 backdrop-blur-md animate-fade-in">
      <div className="bg-white w-full max-w-4xl rounded-2xl border border-slate-100 shadow-2xl overflow-hidden transform scale-100 transition-all duration-300 relative flex flex-col max-h-[85vh]">
        
        {/* Header Block - Dark Blue/Slate Premium Accent */}
        <div className="bg-slate-800 px-6 py-4 flex items-center justify-between text-white flex-shrink-0">
          <div className="flex items-center gap-2">
            {auth ? <Unlock className="w-5 h-5 text-buddhist-400" /> : <Lock className="w-5 h-5 text-buddhist-400" />}
            <h3 className="font-kanit font-semibold text-base">ระบบหลังบ้านผู้ดูแลระบบ (DCI Zoom Admin Panel)</h3>
          </div>
          <button 
            onClick={onClose} 
            className="p-1 rounded-lg text-white text-opacity-80 hover:text-opacity-100 hover:bg-white hover:bg-opacity-10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 🔒 1. หน้าจอตรวจรหัสผ่าน */}
        {!auth ? (
          <div className="p-8 flex flex-col items-center justify-center space-y-6 font-sarabun text-slate-700">
            <div className="p-4 bg-buddhist-50 rounded-full text-buddhist-600 border border-buddhist-100 shadow-sm animate-pulse">
              <Lock className="w-8 h-8" />
            </div>
            
            <div className="text-center max-w-sm">
              <h4 className="font-kanit font-bold text-base text-slate-800">เข้าใช้งานส่วนจัดการแอดมิน</h4>
              <p className="text-xs text-slate-400 mt-1">
                สำหรับจัดการลิงก์ Zoom และควบคุมรายการจองของพระนิสิตและอุบาสกทั้งหมด
              </p>
            </div>

            <form onSubmit={handleLoginSubmit} className="w-full max-w-xs space-y-3.5">
              {authError && (
                <div className="p-2 text-xs bg-rose-100 border border-rose-200 text-rose-800 text-center rounded-lg font-semibold">
                  ⚠️ {authError}
                </div>
              )}
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="กรอกรหัสผ่านหลังบ้าน (dciadmin)"
                className="w-full text-center px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-500 focus:border-slate-500 transition-all font-sans"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-kanit font-semibold text-xs active:scale-[0.98] transition-all shadow-sm"
              >
                ยืนยันตัวตน
              </button>
            </form>
          </div>
        ) : (
          /* 🔓 2. หน้าจอจัดการระบบหลังบ้านเมื่อล็อกอินผ่าน */
          <>
            {/* Tabs Selector Navigation */}
            <div className="bg-slate-100 px-6 py-2.5 flex flex-wrap gap-2 items-center justify-between border-b border-slate-200 flex-shrink-0">
              <div className="flex gap-2">
                <button
                  onClick={() => setActiveTab("bookings")}
                  className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg font-kanit text-xs font-semibold transition-all
                    ${activeTab === "bookings"
                      ? "bg-white text-slate-800 shadow-sm"
                      : "text-slate-500 hover:bg-slate-200 hover:text-slate-800"
                    }`}
                >
                  <Table className="w-4 h-4" />
                  <span>จัดการข้อมูลผู้จอง</span>
                </button>
                
                <button
                  onClick={() => setActiveTab("users")}
                  className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg font-kanit text-xs font-semibold transition-all
                    ${activeTab === "users"
                      ? "bg-white text-slate-800 shadow-sm"
                      : "text-slate-500 hover:bg-slate-200 hover:text-slate-800"
                    }`}
                >
                  <Users className="w-4 h-4" />
                  <span>จัดการรายชื่อผู้ใช้สิทธิ์</span>
                </button>

                <button
                  onClick={() => setActiveTab("settings")}
                  className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg font-kanit text-xs font-semibold transition-all
                    ${activeTab === "settings"
                      ? "bg-white text-slate-800 shadow-sm"
                      : "text-slate-500 hover:bg-slate-200 hover:text-slate-800"
                    }`}
                >
                  <Settings className="w-4 h-4" />
                  <span>จัดการสถานที่ & Zoom</span>
                </button>
              </div>

              <button
                onClick={() => {
                  setAuth(false);
                  setPassword("");
                }}
                className="flex items-center gap-1 text-slate-500 hover:text-rose-600 font-kanit text-xs font-semibold px-2 py-1 rounded-md transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                ออกจากระบบ
              </button>
            </div>

            {/* Content Display Area (Scrollable body) */}
            <div className="flex-1 overflow-y-auto p-6">
              
              {/* Tab 1: Bookings Management */}
              {activeTab === "bookings" && (
                <div className="space-y-4 font-sarabun text-slate-700 text-sm">
                  
                  {/* Filters and Search Bar */}
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-100 flex-shrink-0">
                    {/* Search */}
                    <div className="relative md:col-span-2">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                      <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="ค้นหาชื่อผู้จอง, ฉายา หรือวัตถุประสงค์..."
                        className="w-full pl-9 pr-4 py-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-500 focus:border-slate-500 bg-white"
                      />
                    </div>
                    {/* Filter Venue */}
                    <select
                      value={filterVenue}
                      onChange={(e) => setFilterVenue(e.target.value)}
                      className="px-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-none bg-white font-sarabun text-slate-600"
                    >
                      <option value="">กรองตามสถานที่ (ทั้งหมด)</option>
                      <option value="ไม่ใช้ห้องประชุม (ใช้เฉพาะ Zoom ออนไลน์)">ไม่ใช้สถานที่</option>
                      {venues.map(v => (
                        <option key={v} value={v}>{v}</option>
                      ))}
                    </select>
                    {/* Filter Zoom */}
                    <select
                      value={filterZoom}
                      onChange={(e) => setFilterZoom(e.target.value)}
                      className="px-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-none bg-white font-sarabun text-slate-600"
                    >
                      <option value="">กรองตามบัญชี Zoom (ทั้งหมด)</option>
                      <option value="ไม่ใช้งาน Zoom (ใช้เฉพาะห้องประชุมกายภาพ)">ไม่ใช้ Zoom</option>
                      {Object.keys(zoomSettings).map(z => (
                        <option key={z} value={z}>{z}</option>
                      ))}
                    </select>
                  </div>

                  {/* Booking Table */}
                  <div className="overflow-x-auto border border-slate-100 rounded-xl shadow-sm">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-100 font-kanit text-slate-500 font-semibold uppercase">
                          <th className="px-4 py-3">ID / วันที่</th>
                          <th className="px-4 py-3">ผู้ขอใช้งาน</th>
                          <th className="px-4 py-3">สถานที่</th>
                          <th className="px-4 py-3">บัญชี Zoom</th>
                          <th className="px-4 py-3">ช่วงเวลา</th>
                          <th className="px-4 py-3">วัตถุประสงค์</th>
                          <th className="px-4 py-3 text-center">รหัส PIN</th>
                          <th className="px-4 py-3 text-center">สถานะ</th>
                          <th className="px-4 py-3 text-right">ดำเนินการ</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-sarabun">
                        {filteredBookings.length === 0 ? (
                          <tr>
                            <td colSpan="9" className="text-center py-8 text-slate-400 font-medium italic">
                              ไม่มีข้อมูลรายการจอง
                            </td>
                          </tr>
                        ) : (
                          filteredBookings.map((b) => (
                            <tr key={b.id} className={`hover:bg-slate-50 transition-colors ${b.status === "ยกเลิก" ? "opacity-60 bg-slate-50" : ""}`}>
                              <td className="px-4 py-3.5">
                                <div className="font-semibold text-slate-800">{b.id}</div>
                                <div className="text-[10px] text-slate-400 font-sans mt-0.5">{b.date}</div>
                              </td>
                              <td className="px-4 py-3.5">
                                <div className="font-semibold text-slate-800">{b.userName}</div>
                                <div className="text-[10px] text-buddhist-700 font-medium font-kanit">{b.userType}</div>
                              </td>
                              <td className="px-4 py-3.5 font-medium">{b.venue.replace("ไม่ใช้ห้องประชุม (ใช้เฉพาะ Zoom ออนไลน์)", "ไม่ใช้สถานที่")}</td>
                              <td className="px-4 py-3.5 font-medium">{b.zoomAccount.replace("ไม่ใช้งาน Zoom (ใช้เฉพาะห้องประชุมกายภาพ)", "ไม่ใช้ Zoom")}</td>
                              <td className="px-4 py-3.5 font-semibold text-slate-800">{b.startTime} - {b.endTime} น.</td>
                              <td className="px-4 py-3.5 text-slate-500 max-w-[150px] truncate" title={b.purpose}>{b.purpose || "-"}</td>
                              <td className="px-4 py-3.5 text-center font-mono font-bold text-slate-500 text-xs">{b.pin}</td>
                              <td className="px-4 py-3.5 text-center">
                                <span className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-kanit font-semibold
                                  ${b.status === "ยกเลิก" 
                                    ? "bg-rose-50 border border-rose-100 text-rose-700" 
                                    : "bg-emerald-50 border border-emerald-100 text-emerald-700"
                                  }`}
                                >
                                  {b.status || "อนุมัติแล้ว"}
                                </span>
                              </td>
                              <td className="px-4 py-3.5 text-right">
                                {b.status !== "ยกเลิก" && (
                                  <button
                                    onClick={() => handleAdminCancel(b.id)}
                                    className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 transition-colors flex items-center justify-center gap-1 font-kanit text-[10px] font-semibold ml-auto"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                    ยกเลิกการจอง
                                  </button>
                                )}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Tab 3: Users Management */}
              {activeTab === "users" && (
                <div className="space-y-6 font-sarabun text-slate-700 text-sm">
                  
                  {/* Grid layout for user list & Add user form */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    
                    {/* Add New User Box (Span 4) */}
                    <form onSubmit={handleAddUserSubmit} className="lg:col-span-4 bg-slate-50 border border-slate-100 p-5 rounded-2xl space-y-4">
                      <h4 className="font-kanit font-bold text-sm text-slate-800 flex items-center gap-2 border-b border-slate-200 pb-2">
                        <UserPlus className="w-4 h-4 text-buddhist-600" />
                        เพิ่มบัญชีผู้ใช้ใหม่
                      </h4>

                      <div>
                        <label className="block text-xs font-semibold text-slate-500 mb-1 font-kanit">
                          รหัสประจำตัว (Student/Employee ID)
                        </label>
                        <input
                          type="text"
                          required
                          value={newUserId}
                          onChange={(e) => setNewUserId(e.target.value)}
                          placeholder="เช่น ST69003 หรือ EMP2005"
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-700 focus:outline-none focus:ring-1 focus:ring-buddhist-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-500 mb-1 font-kanit">
                          ชื่อ-ฉายา / นามสกุล
                        </label>
                        <input
                          type="text"
                          required
                          value={newUserName}
                          onChange={(e) => setNewUserName(e.target.value)}
                          placeholder="เช่น พระมหาปรีชา ชินวํโส"
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-700 focus:outline-none focus:ring-1 focus:ring-buddhist-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-500 mb-1 font-kanit">
                          ประเภทผู้ใช้งาน
                        </label>
                        <select
                          value={newUserType}
                          onChange={(e) => setNewUserType(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-700 focus:outline-none focus:ring-1 focus:ring-buddhist-500 bg-white"
                        >
                          <option value="พระนิสิต">พระนิสิต</option>
                          <option value="เณรนิสิต">เณรนิสิต</option>
                          <option value="เจ้าหน้าที่">เจ้าหน้าที่</option>
                          <option value="อุบาสก">อุบาสก</option>
                          <option value="อุบาสิกา">อุบาสิกา</option>
                        </select>
                      </div>

                      <button
                        type="submit"
                        disabled={userActionLoading}
                        className="w-full py-2 bg-slate-800 hover:bg-slate-900 text-white font-kanit font-bold text-xs rounded-xl active:scale-[0.98] transition-all"
                      >
                        {userActionLoading ? "กำลังดำเนินการ..." : "เพิ่มสิทธิ์เข้าใช้"}
                      </button>

                      <div className="text-[10px] text-slate-400 bg-white p-2.5 rounded-lg border border-slate-100">
                        * ผู้ใช้ใหม่จะถูกเพิ่มเข้าระบบในสถานะ **"รอเปิดใช้งาน"** เมื่อเขาเข้าใช้ระบบครั้งแรก ระบบจะให้ยืนยันตัวตนด้วยเลขท้าย 4 ตัวของรหัสประจำตัวที่ตั้งไว้ข้างต้น
                      </div>
                    </form>

                    {/* Users list Table (Span 8) */}
                    <div className="lg:col-span-8 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="relative flex-1">
                          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                          <input
                            type="text"
                            value={userSearch}
                            onChange={(e) => setUserSearch(e.target.value)}
                            placeholder="ค้นหาชื่อ, รหัสประจำตัว หรือประเภทผู้ใช้..."
                            className="w-full pl-9 pr-4 py-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-1 focus:ring-slate-500 bg-white"
                          />
                        </div>
                      </div>

                      <div className="overflow-x-auto border border-slate-100 rounded-xl shadow-sm">
                        <table className="w-full text-left text-xs border-collapse">
                          <thead>
                            <tr className="bg-slate-50 border-b border-slate-100 font-kanit text-slate-500 font-semibold">
                              <th className="px-4 py-2.5">รหัสประจำตัว</th>
                              <th className="px-4 py-2.5">ชื่อ-ฉายา / นามสกุล</th>
                              <th className="px-4 py-2.5">ประเภท</th>
                              <th className="px-4 py-2.5 text-center">สถานะรหัสผ่าน</th>
                              <th className="px-4 py-2.5 text-right">ดำเนินการ</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {filteredUsers.length === 0 ? (
                              <tr>
                                <td colSpan="5" className="text-center py-6 text-slate-400 italic font-medium">
                                  ไม่พบรายชื่อผู้ใช้งาน
                                </td>
                              </tr>
                            ) : (
                              filteredUsers.map((u) => {
                                const hasPassword = u.password && u.password.trim() !== "";
                                return (
                                  <tr key={u.id} className="hover:bg-slate-50 transition-colors">
                                    <td className="px-4 py-3 font-mono font-bold text-slate-800">{u.id}</td>
                                    <td className="px-4 py-3 font-semibold text-slate-800">{u.name}</td>
                                    <td className="px-4 py-3 font-medium text-slate-500">{u.type}</td>
                                    <td className="px-4 py-3 text-center">
                                      <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-kanit font-semibold
                                        ${hasPassword 
                                          ? "bg-emerald-50 text-emerald-700 border border-emerald-100" 
                                          : "bg-amber-50 text-amber-700 border border-amber-100"
                                        }`}
                                      >
                                        {hasPassword ? "เปิดใช้งานแล้ว" : "รอเปิดใช้งาน"}
                                      </span>
                                    </td>
                                    <td className="px-4 py-3 text-right space-x-1.5 flex justify-end">
                                      {hasPassword && (
                                        <button
                                          onClick={() => handleResetUserPassword(u.id, u.name)}
                                          disabled={userActionLoading}
                                          className="p-1 px-2 rounded-lg border border-amber-200 text-amber-700 hover:bg-amber-50 transition-colors inline-flex items-center gap-1 font-kanit text-[10px] font-semibold"
                                          title="รีเซ็ตรหัสผ่านกลับไปสถานะรอเปิดใช้งาน"
                                        >
                                          <RotateCcw className="w-3 h-3" />
                                          รีเซ็ต
                                        </button>
                                      )}
                                      <button
                                        onClick={() => handleDeleteUser(u.id, u.name)}
                                        disabled={userActionLoading}
                                        className="p-1 px-2 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 transition-colors inline-flex items-center gap-1 font-kanit text-[10px] font-semibold"
                                        title="ลบผู้ใช้ออกจากระบบ"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                        ลบ
                                      </button>
                                    </td>
                                  </tr>
                                );
                              })
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>

                  </div>
                </div>
              )}

              {/* Tab 2: Settings (Dynamic Venues & Zoom Accounts Management) */}
              {activeTab === "settings" && (
                <div className="space-y-6 font-sarabun text-slate-700 text-sm">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
                    
                    {/* Left Side: Venues Management */}
                    <div className="space-y-4 bg-slate-50 border border-slate-100 p-5 rounded-2xl">
                      <h4 className="font-kanit font-bold text-sm text-slate-800 flex items-center gap-2 border-b border-slate-200 pb-2">
                        <MapPin className="w-4 h-4 text-buddhist-600" />
                        จัดการสถานที่ / ห้องเรียนกายภาพ
                      </h4>

                      {/* Add Venue Form */}
                      <form onSubmit={handleAddVenueSubmit} className="flex gap-2">
                        <input
                          type="text"
                          required
                          value={newVenueName}
                          onChange={(e) => setNewVenueName(e.target.value)}
                          placeholder="พิมพ์ชื่อสถานที่ใหม่ เช่น อาคาร 60 ปี DCI"
                          className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-700 focus:outline-none focus:ring-1 focus:ring-buddhist-500 bg-white"
                        />
                        <button
                          type="submit"
                          disabled={settingsLoading}
                          className="p-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl active:scale-[0.98] transition-all flex items-center justify-center gap-1 font-kanit text-xs font-semibold px-4"
                        >
                          <Plus className="w-4 h-4" />
                          <span>เพิ่ม</span>
                        </button>
                      </form>

                      {/* Venues List Table */}
                      <div className="overflow-hidden border border-slate-100 rounded-xl bg-white shadow-sm">
                        <table className="w-full text-left text-xs border-collapse">
                          <thead>
                            <tr className="bg-slate-50 border-b border-slate-100 font-kanit text-slate-500 font-semibold">
                              <th className="px-4 py-2">สถานที่</th>
                              <th className="px-4 py-2 text-right">ดำเนินการ</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {venues.length === 0 ? (
                              <tr>
                                <td colSpan="2" className="text-center py-4 text-slate-400 italic">
                                  ไม่มีสถานที่ในระบบ
                                </td>
                              </tr>
                            ) : (
                              venues.map((v) => (
                                <tr key={v} className="hover:bg-slate-50 transition-colors">
                                  <td className="px-4 py-2.5 font-medium text-slate-700">{v}</td>
                                  <td className="px-4 py-2.5 text-right">
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteVenue(v)}
                                      disabled={settingsLoading}
                                      className="p-1 px-2 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 transition-colors inline-flex items-center gap-1 font-kanit text-[10px] font-semibold"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                      ลบ
                                    </button>
                                  </td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Right Side: Zoom Accounts Management */}
                    <div className="space-y-4 bg-slate-50 border border-slate-100 p-5 rounded-2xl">
                      <h4 className="font-kanit font-bold text-sm text-slate-800 flex items-center gap-2 border-b border-slate-200 pb-2">
                        <Video className="w-4 h-4 text-buddhist-600" />
                        จัดการบัญชี Zoom
                      </h4>

                      {/* Add Zoom Account Form */}
                      <form onSubmit={handleAddZoomSubmit} className="space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <input
                            type="text"
                            required
                            value={newZoomName}
                            onChange={(e) => setNewZoomName(e.target.value)}
                            placeholder="ชื่อบัญชี เช่น บัญชี Zoom 4"
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-700 focus:outline-none focus:ring-1 focus:ring-buddhist-500 bg-white"
                          />
                          <input
                            type="url"
                            required
                            value={newZoomLink}
                            onChange={(e) => setNewZoomLink(e.target.value)}
                            placeholder="ลิงก์ห้องซูม https://..."
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-700 focus:outline-none focus:ring-1 focus:ring-buddhist-500 bg-white font-mono"
                          />
                        </div>
                        <button
                          type="submit"
                          disabled={settingsLoading}
                          className="w-full py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl active:scale-[0.98] transition-all flex items-center justify-center gap-1.5 font-kanit text-xs font-semibold shadow-sm"
                        >
                          <Plus className="w-4 h-4" />
                          <span>เพิ่มบัญชี Zoom ใหม่</span>
                        </button>
                      </form>

                      {/* Zoom Accounts List Table */}
                      <div className="overflow-hidden border border-slate-100 rounded-xl bg-white shadow-sm">
                        <table className="w-full text-left text-xs border-collapse">
                          <thead>
                            <tr className="bg-slate-50 border-b border-slate-100 font-kanit text-slate-500 font-semibold">
                              <th className="px-4 py-2">บัญชี Zoom</th>
                              <th className="px-4 py-2">ลิงก์</th>
                              <th className="px-4 py-2 text-right">ดำเนินการ</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {Object.keys(zoomSettings).length === 0 ? (
                              <tr>
                                <td colSpan="3" className="text-center py-4 text-slate-400 italic">
                                  ไม่มีบัญชี Zoom ในระบบ
                                </td>
                              </tr>
                            ) : (
                              Object.keys(zoomSettings).map((key) => (
                                <tr key={key} className="hover:bg-slate-50 transition-colors">
                                  <td className="px-4 py-2.5 font-medium text-slate-700">{key}</td>
                                  <td className="px-4 py-2.5 font-mono text-[10px] text-slate-400 truncate max-w-[140px]" title={zoomSettings[key]}>
                                    {zoomSettings[key]}
                                  </td>
                                  <td className="px-4 py-2.5 text-right">
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteZoom(key)}
                                      disabled={settingsLoading}
                                      className="p-1 px-2 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 transition-colors inline-flex items-center gap-1 font-kanit text-[10px] font-semibold"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                      ลบ
                                    </button>
                                  </td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>

                  </div>
                </div>
              )}

            </div>
          </>
        )}

      </div>
    </div>
  );
}
