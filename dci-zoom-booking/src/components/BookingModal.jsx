import React, { useState } from "react";
import { X, Copy, Check, Calendar, Clock, Video, User, FileText, CheckCircle, MapPin, Trash2, Key } from "lucide-react";

export default function BookingModal({ booking, onClose, onCancelBooking, currentUser = null }) {
  const [copied, setCopied] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [pin, setPin] = useState("");
  const [cancelLoading, setCancelLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  if (!booking) return null;

  const hasZoom = booking.zoomAccount !== "ไม่ใช้งาน Zoom (ใช้เฉพาะห้องประชุมกายภาพ)";
  const zoomLink = booking.zoomLink || "-";

  // ตรวจสอบว่าผู้ใช้งานที่ล็อกอินเป็นผู้จองรายการนี้หรือไม่
  const isOwner = currentUser && String(booking.userId) === String(currentUser.id);

  const handleCopyLink = async () => {
    if (zoomLink === "-") return;
    try {
      await navigator.clipboard.writeText(zoomLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy link: ", err);
    }
  };

  const handleCancelSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!isOwner && !pin) return;
    
    setCancelLoading(true);
    setErrorMsg("");
    
    try {
      const result = await onCancelBooking(booking.id, isOwner ? "" : pin);
      if (result.status === "success") {
        onClose();
      } else {
        setErrorMsg(result.message || "การยกเลิกไม่สำเร็จ");
      }
    } catch (err) {
      setErrorMsg("ไม่สามารถเชื่อมต่อระบบได้");
    } finally {
      setCancelLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900 bg-opacity-40 backdrop-blur-md animate-fade-in">
      <div className="bg-white w-full max-w-md rounded-2xl border border-slate-100 shadow-2xl overflow-hidden transform scale-100 transition-all duration-300 relative">
        
        {/* Header Block - Saffron Gold Accent */}
        <div className="bg-gradient-to-r from-buddhist-600 to-buddhist-700 px-6 py-4 flex items-center justify-between text-white">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-5 h-5 text-buddhist-200" />
            <h3 className="font-kanit font-semibold text-base">
              {isCancelling ? "ยืนยันยกเลิกการจอง" : "รายละเอียดการจอง"}
            </h3>
          </div>
          <button 
            onClick={onClose} 
            className="p-1 rounded-lg text-white text-opacity-80 hover:text-opacity-100 hover:bg-white hover:bg-opacity-10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        {!isCancelling ? (
          <div className="p-6 space-y-4 font-sarabun text-sm text-slate-700">
            {/* ผู้ขอใช้งาน */}
            <div className="flex gap-3.5 items-start">
              <div className="p-2 bg-slate-100 rounded-lg text-slate-500 mt-0.5">
                <User className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs text-slate-400 font-kanit">ผู้ขอใช้งาน ({booking.userType})</p>
                <p className="font-semibold text-slate-800 text-base">{booking.userName}</p>
              </div>
            </div>

            {/* สถานที่ใช้งาน */}
            <div className="flex gap-3.5 items-start">
              <div className="p-2 bg-slate-100 rounded-lg text-slate-500 mt-0.5">
                <MapPin className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs text-slate-400 font-kanit">สถานที่ / ห้องประชุมกายภาพ</p>
                <p className="font-semibold text-slate-800">{booking.venue}</p>
              </div>
            </div>

            {/* บัญชี Zoom */}
            <div className="flex gap-3.5 items-start">
              <div className="p-2 bg-slate-100 rounded-lg text-slate-500 mt-0.5">
                <Video className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs text-slate-400 font-kanit">บัญชี Zoom</p>
                <p className="font-semibold text-slate-800">{booking.zoomAccount}</p>
              </div>
            </div>

            {/* วันเวลา */}
            <div className="grid grid-cols-2 gap-4">
              <div className="flex gap-3.5 items-start">
                <div className="p-2 bg-slate-100 rounded-lg text-slate-500 mt-0.5">
                  <Calendar className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs text-slate-400 font-kanit">วันที่จอง</p>
                  <p className="font-semibold text-slate-800">{booking.date}</p>
                </div>
              </div>
              <div className="flex gap-3.5 items-start">
                <div className="p-2 bg-slate-100 rounded-lg text-slate-500 mt-0.5">
                  <Clock className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs text-slate-400 font-kanit">ช่วงเวลา</p>
                  <p className="font-semibold text-slate-800">{booking.startTime} - {booking.endTime} น.</p>
                </div>
              </div>
            </div>

            {/* วัตถุประสงค์ */}
            <div className="flex gap-3.5 items-start">
              <div className="p-2 bg-slate-100 rounded-lg text-slate-500 mt-0.5">
                <FileText className="w-4 h-4" />
              </div>
              <div className="flex-1">
                <p className="text-xs text-slate-400 font-kanit">วัตถุประสงค์</p>
                <p className="text-slate-800 bg-slate-50 p-2.5 rounded-lg border border-slate-100 mt-1 italic">
                  {booking.purpose || "ไม่ได้ระบุวัตถุประสงค์"}
                </p>
              </div>
            </div>

            <div className="text-[10px] text-slate-300 text-right">
              ID: {booking.id}
            </div>

            {/* ลิงก์ Zoom */}
            {hasZoom && (
              <div className="mt-6 pt-4 border-t border-slate-100">
                <label className="block text-xs text-slate-400 font-kanit mb-2">ลิงก์เข้าใช้ประชุม Zoom</label>
                <div className="flex items-center gap-2 bg-buddhist-50 border border-buddhist-100 p-2.5 rounded-xl">
                  <input
                    type="text"
                    readOnly
                    value={zoomLink}
                    className="bg-transparent border-none text-xs text-buddhist-800 font-mono focus:outline-none flex-1 truncate select-all"
                  />
                  <button
                    onClick={handleCopyLink}
                    disabled={zoomLink === "-"}
                    className={`p-2 rounded-lg transition-colors flex items-center justify-center gap-1 font-kanit text-xs font-semibold
                      ${copied 
                        ? "bg-emerald-600 text-white" 
                        : "bg-buddhist-600 text-white hover:bg-buddhist-700 disabled:opacity-50"
                      }`}
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>คัดลอกแล้ว</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>คัดลอกลิงก์</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

          </div>
        ) : (
          /* หน้ากดยืนยันยกเลิกการจอง */
          <form onSubmit={handleCancelSubmit} className="p-6 space-y-4 font-sarabun text-sm">
            <div className="flex flex-col items-center justify-center text-center p-4 bg-rose-50 border border-rose-100 rounded-xl text-rose-800 mb-2">
              <Trash2 className="w-8 h-8 text-rose-600 mb-2 animate-bounce" />
              <h4 className="font-kanit font-semibold text-sm">ต้องการยกเลิกการจองนี้ใช่หรือไม่?</h4>
              {isOwner ? (
                <p className="text-xs text-rose-600 mt-1 opacity-90">
                  ท่านคือผู้ทำรายการจองนี้ สามารถกดยืนยันเพื่อทำการยกเลิกได้ทันทีโดยไม่ต้องใช้รหัสผ่าน
                </p>
              ) : (
                <p className="text-xs text-rose-600 mt-1 opacity-90">
                  กรุณากรอกรหัสยกเลิก 4 หลัก (PIN) ที่ได้รับตอนจองเพื่อทำการยืนยัน
                </p>
              )}
            </div>

            {errorMsg && (
              <div className="p-2.5 text-xs bg-rose-100 border border-rose-200 text-rose-800 rounded-lg text-center font-semibold">
                ⚠️ {errorMsg}
              </div>
            )}

            {!isOwner && (
              <div>
                <label className="block text-slate-600 font-medium mb-1.5 flex items-center gap-1.5 font-kanit">
                  <Key className="w-4 h-4 text-buddhist-600" />
                  กรอกรหัสยกเลิก 4 หลัก (PIN)
                </label>
                <input
                  type="password"
                  required
                  maxLength="4"
                  pattern="\d{4}"
                  placeholder="••••"
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
                  className="w-full text-center tracking-widest text-lg font-bold px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-rose-500 focus:border-rose-500 transition-all font-mono"
                />
              </div>
            )}

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setIsCancelling(false);
                  setPin("");
                  setErrorMsg("");
                }}
                className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 font-kanit font-semibold text-xs transition-colors"
              >
                ย้อนกลับ
              </button>
              <button
                type="submit"
                disabled={(!isOwner && pin.length !== 4) || cancelLoading}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:bg-rose-300 text-white font-kanit font-semibold text-xs transition-colors flex items-center justify-center gap-1"
              >
                {cancelLoading ? "กำลังยกเลิก..." : "ยืนยันยกเลิกจอง"}
              </button>
            </div>
          </form>
        )}

        {/* Footer Actions (เฉพาะตอนไม่ได้กดยกเลิก) */}
        {!isCancelling && (
          <div className="bg-slate-50 px-6 py-4 flex justify-between items-center border-t border-slate-100">
            <button
              onClick={() => setIsCancelling(true)}
              className="flex items-center gap-1 text-xs font-kanit font-semibold text-rose-600 hover:text-rose-700 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
              <span>ยกเลิกการจองนี้</span>
            </button>
            <button
              onClick={onClose}
              className="px-5 py-2 rounded-xl bg-white border border-slate-200 text-slate-600 font-kanit font-medium text-xs hover:bg-slate-50 active:scale-[0.98] transition-all"
            >
              ปิดหน้าต่าง
            </button>
          </div>
        )}

      </div>
    </div>
  );
}
