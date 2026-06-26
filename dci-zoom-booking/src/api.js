/**
 * API Client - ระบบจองห้อง Zoom สถาบันพุทธศาสตร์ศึกษา DCI
 * รองรับ: ระบบเช็คจองซ้อนสองมิติ (สถานที่ & บัญชี Zoom), ดึงลิงก์ Zoom จากแอดมิน, ยกเลิกผ่าน PIN/Owner, ระบบล็อกอิน/เปิดบัญชี
 * และการจัดการสถานที่ (Venues) และบัญชี Zoom แบบไดนามิกโดยแอดมิน
 */

const API_URL = ""; // ใส่ URL ของ Google Apps Script Web App ที่ Deploy แล้วที่นี่

/**
 * ดึงรายการจองทั้งหมด, ข้อมูลลิงก์ Zoom, ข้อมูลผู้ใช้งาน และรายชื่อสถานที่
 */
export async function getBookings() {
  if (API_URL) {
    try {
      const response = await fetch(API_URL);
      const result = await response.json();
      if (result.status === "success") {
        return {
          bookings: result.bookings,
          zoomSettings: result.zoomSettings,
          users: result.users || [],
          venues: result.venues || []
        };
      } else {
        throw new Error(result.message || "เกิดข้อผิดพลาดในการดึงข้อมูล");
      }
    } catch (error) {
      console.error("API Error, falling back to LocalStorage:", error);
    }
  }
  
  // โหมดจำลองข้อมูล (LocalStorage)
  return {
    bookings: getLocalBookings(),
    zoomSettings: getLocalZoomSettings(),
    users: getLocalUsers(),
    venues: getLocalVenues()
  };
}

/**
 * บันทึกการจองใหม่
 */
export async function addBooking(bookingData) {
  if (API_URL) {
    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(bookingData)
      });
      const result = await response.json();
      return result;
    } catch (error) {
      return { status: "error", message: "ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้: " + error.message };
    }
  }

  // โหมดจำลองข้อมูล (LocalStorage)
  return saveLocalBooking(bookingData);
}

/**
 * ยกเลิกการจอง (กรอก PIN, สิทธิ์เจ้าของ หรือผ่านแอดมิน)
 */
export async function cancelBooking(bookingId, pin, isAdmin = false, currentUserId = null) {
  if (API_URL) {
    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "cancelBooking",
          bookingId,
          pin,
          isAdmin,
          currentUserId
        })
      });
      const result = await response.json();
      return result;
    } catch (error) {
      return { status: "error", message: "ไม่สามารถส่งคำขอยกเลิกได้: " + error.message };
    }
  }

  // โหมดจำลองข้อมูล (LocalStorage)
  return cancelLocalBooking(bookingId, pin, isAdmin, currentUserId);
}

/**
 * บันทึกการตั้งค่าลิงก์ Zoom (สำหรับแอดมิน)
 */
export async function saveZoomSettings(settings) {
  if (API_URL) {
    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "saveZoomSettings",
          settings
        })
      });
      const result = await response.json();
      return result;
    } catch (error) {
      return { status: "error", message: "ไม่สามารถบันทึกการตั้งค่าได้: " + error.message };
    }
  }

  // โหมดจำลองข้อมูล (LocalStorage)
  localStorage.setItem(LOCAL_SETTINGS_KEY, JSON.stringify(settings));
  return { status: "success", message: "บันทึกตั้งค่าลิงก์ Zoom สำเร็จแล้ว" };
}

/**
 * เข้าสู่ระบบ (Login)
 */
export async function login(userId, password) {
  if (API_URL) {
    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "login", userId, password })
      });
      return await response.json();
    } catch (error) {
      return { status: "error", message: "ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์เพื่อล็อกอินได้" };
    }
  }

  // โหมดจำลองข้อมูล
  const users = getLocalUsers();
  const user = users.find(u => String(u.id).toLowerCase() === String(userId).toLowerCase().trim());
  
  if (!user) {
    return { status: "error", message: "ไม่พบรหัสประจำตัวนี้ในฐานข้อมูลสิทธิ์" };
  }
  
  // บัญชียังไม่ได้ตั้งรหัสผ่าน (เปิดใช้งานครั้งแรก)
  if (!user.password || user.password.trim() === "") {
    return { 
      status: "activation_required", 
      message: "รหัสประจำตัวนี้ได้รับสิทธิ์แล้ว แต่ยังไม่ได้เปิดใช้งานบัญชีครั้งแรก",
      user: { id: user.id, name: user.name, type: user.type }
    };
  }
  
  // ล็อกอินปกติ
  if (String(user.password) === String(password).trim()) {
    return {
      status: "success",
      message: "เข้าสู่ระบบสำเร็จ",
      user: { id: user.id, name: user.name, type: user.type }
    };
  } else {
    return { status: "error", message: "รหัสผ่านไม่ถูกต้อง กรุณาป้อนใหม่อีกครั้ง" };
  }
}

/**
 * เปิดใช้งานบัญชีครั้งแรกด้วยรหัสท้าย 4 หลัก
 */
export async function activateUser(userId, last4Digits) {
  if (API_URL) {
    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "activateUser", userId, last4Digits })
      });
      return await response.json();
    } catch (error) {
      return { status: "error", message: "ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์เปิดใช้งานบัญชีได้" };
    }
  }

  // โหมดจำลองข้อมูล
  const users = getLocalUsers();
  const userIndex = users.findIndex(u => String(u.id).toLowerCase() === String(userId).toLowerCase().trim());
  
  if (userIndex === -1) {
    return { status: "error", message: "ไม่พบรหัสประจำตัวนี้ในฐานข้อมูลสิทธิ์" };
  }
  
  const user = users[userIndex];
  if (user.password && user.password.trim() !== "") {
    return { status: "error", message: "บัญชีนี้เคยถูกเปิดใช้งานเรียบร้อยแล้ว" };
  }
  
  // หาเลข 4 หลักสุดท้ายของ ID
  const cleanId = String(user.id).trim();
  const actualLast4 = cleanId.substring(cleanId.length - 4);
  
  if (String(last4Digits).trim() === actualLast4) {
    // บันทึกรหัสผ่านเป็นเลข 4 หลักท้ายนั้น
    users[userIndex].password = actualLast4;
    localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(users));
    
    return {
      status: "success",
      message: "เปิดใช้งานบัญชีสำเร็จ! รหัสผ่านเริ่มต้นของคุณคือเลขท้าย 4 ตัวนี้",
      user: { id: user.id, name: user.name, type: user.type }
    };
  } else {
    return { status: "error", message: `กรุณากรอกตัวอักษร/เลขท้าย 4 หลักให้ตรงกับรหัสประจำตัวของคุณ (เฉลยสำหรับทดสอบเดโมคือ: ${actualLast4})` };
  }
}

/**
 * แอดมินจัดการผู้ใช้: เพิ่มผู้ใช้ใหม่
 */
export async function adminAddUser(userData) {
  if (API_URL) {
    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "adminAddUser", user: userData })
      });
      return await response.json();
    } catch (error) {
      return { status: "error", message: "ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้" };
    }
  }

  const users = getLocalUsers();
  const exists = users.some(u => String(u.id).toLowerCase() === String(userData.id).toLowerCase().trim());
  
  if (exists) {
    return { status: "error", message: "รหัสประจำตัวนี้มีอยู่ในระบบเรียบร้อยแล้ว" };
  }
  
  const newUser = {
    id: String(userData.id).trim(),
    name: String(userData.name).trim(),
    type: String(userData.type).trim(),
    password: "" // เริ่มต้นว่างเปล่าเพื่อให้ไปเปิดใช้งานครั้งแรก
  };
  
  users.push(newUser);
  localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(users));
  return { status: "success", message: `เพิ่มผู้ใช้ ${newUser.name} เรียบร้อยแล้ว (สถานะ: รอเปิดใช้งาน)` };
}

/**
 * แอดมินจัดการผู้ใช้: รีเซ็ตรหัสผ่านให้กลับเป็นว่าง
 */
export async function adminResetUserPassword(userId) {
  if (API_URL) {
    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "adminResetUserPassword", userId })
      });
      return await response.json();
    } catch (error) {
      return { status: "error", message: "ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้" };
    }
  }

  const users = getLocalUsers();
  const userIndex = users.findIndex(u => String(u.id) === String(userId));
  
  if (userIndex === -1) {
    return { status: "error", message: "ไม่พบรหัสผู้ใช้งานในระบบ" };
  }
  
  users[userIndex].password = "";
  localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(users));
  return { status: "success", message: `รีเซ็ตรหัสผ่านผู้ใช้ ${users[userIndex].name} เป็นสถานะรอเปิดใช้งานแล้ว` };
}

/**
 * แอดมินจัดการผู้ใช้: ลบผู้ใช้
 */
export async function adminDeleteUser(userId) {
  if (API_URL) {
    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "adminDeleteUser", userId })
      });
      return await response.json();
    } catch (error) {
      return { status: "error", message: "ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้" };
    }
  }

  let users = getLocalUsers();
  const userIndex = users.findIndex(u => String(u.id) === String(userId));
  
  if (userIndex === -1) {
    return { status: "error", message: "ไม่พบรหัสผู้ใช้งานในระบบ" };
  }
  
  const deletedName = users[userIndex].name;
  users = users.filter(u => String(u.id) !== String(userId));
  localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(users));
  return { status: "success", message: `ลบผู้ใช้ ${deletedName} ออกจากระบบเรียบร้อยแล้ว` };
}

/**
 * แอดมินจัดการสถานที่: เพิ่มสถานที่จัดงาน
 */
export async function adminAddVenue(venueName) {
  if (API_URL) {
    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "adminAddVenue", venueName })
      });
      return await response.json();
    } catch (error) {
      return { status: "error", message: "ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้" };
    }
  }

  const venues = getLocalVenues();
  const cleanName = String(venueName).trim();
  if (venues.some(v => v.toLowerCase() === cleanName.toLowerCase())) {
    return { status: "error", message: "สถานที่นี้มีอยู่ในระบบแล้ว" };
  }

  venues.push(cleanName);
  localStorage.setItem(LOCAL_VENUES_KEY, JSON.stringify(venues));
  return { status: "success", message: `เพิ่มสถานที่ "${cleanName}" สำเร็จ` };
}

/**
 * แอดมินจัดการสถานที่: ลบสถานที่จัดงาน
 */
export async function adminDeleteVenue(venueName) {
  if (API_URL) {
    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "adminDeleteVenue", venueName })
      });
      return await response.json();
    } catch (error) {
      return { status: "error", message: "ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้" };
    }
  }

  let venues = getLocalVenues();
  const cleanName = String(venueName).trim();
  if (!venues.includes(cleanName)) {
    return { status: "error", message: "ไม่พบสถานที่นี้ในระบบ" };
  }

  venues = venues.filter(v => v !== cleanName);
  localStorage.setItem(LOCAL_VENUES_KEY, JSON.stringify(venues));
  return { status: "success", message: `ลบสถานที่ "${cleanName}" เรียบร้อยแล้ว` };
}

/**
 * แอดมินจัดการบัญชี Zoom: เพิ่มบัญชี Zoom
 */
export async function adminAddZoomAccount(name, link) {
  if (API_URL) {
    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "adminAddZoomAccount", name, link })
      });
      return await response.json();
    } catch (error) {
      return { status: "error", message: "ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้" };
    }
  }

  const settings = getLocalZoomSettings();
  const cleanName = String(name).trim();
  if (settings[cleanName]) {
    return { status: "error", message: "บัญชี Zoom นี้มีอยู่ในระบบแล้ว" };
  }

  settings[cleanName] = String(link).trim();
  localStorage.setItem(LOCAL_SETTINGS_KEY, JSON.stringify(settings));
  return { status: "success", message: `เพิ่มบัญชี Zoom "${cleanName}" สำเร็จ` };
}

/**
 * แอดมินจัดการบัญชี Zoom: ลบบัญชี Zoom
 */
export async function adminDeleteZoomAccount(name) {
  if (API_URL) {
    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "adminDeleteZoomAccount", name })
      });
      return await response.json();
    } catch (error) {
      return { status: "error", message: "ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้" };
    }
  }

  const settings = getLocalZoomSettings();
  const cleanName = String(name).trim();
  if (!settings[cleanName]) {
    return { status: "error", message: "ไม่พบบัญชี Zoom นี้ในระบบ" };
  }

  delete settings[cleanName];
  localStorage.setItem(LOCAL_SETTINGS_KEY, JSON.stringify(settings));
  return { status: "success", message: `ลบบัญชี Zoom "${cleanName}" เรียบร้อยแล้ว` };
}

/**
 * ----------------------------------------------------
 * LOCALSTORAGE MOCK DATABASE FUNCTIONS
 * ----------------------------------------------------
 */

const LOCAL_BOOKINGS_KEY = "dci_zoom_bookings_v2";
const LOCAL_SETTINGS_KEY = "dci_zoom_settings_v2";
const LOCAL_USERS_KEY = "dci_zoom_users_v2";
const LOCAL_VENUES_KEY = "dci_zoom_venues_v2";

const defaultZoomSettings = {
  "บัญชี Zoom 1": "https://dci-buddhist.zoom.us/j/9991112222?pwd=Room1ZoomLink",
  "บัญชี Zoom 2": "https://dci-buddhist.zoom.us/j/8883334444?pwd=Room2ZoomLink",
  "บัญชี Zoom 3 (ห้องประชุม)": "https://dci-buddhist.zoom.us/j/7775556666?pwd=Room3ZoomLink"
};

const defaultMockVenues = [
  "ห้องเรียน A",
  "ห้องเรียน B",
  "ห้องประชุม DCI"
];

const defaultMockUsers = [
  { id: "ST69001", name: "พระมหาประเสริฐ สุเมโธ", type: "พระนิสิต", password: "" },
  { id: "ST69002", name: "สามเณรรักดี ท่องธรรม", type: "เณรนิสิต", password: "" },
  { id: "EMP2001", name: "โยมจินตนา รักสงบ", type: "เจ้าหน้าที่", password: "" },
  { id: "DCI8801", name: "โยมศิริพร ใจบุญ", type: "อุบาสิกา", password: "" }
];

const defaultMockBookings = [
  {
    id: "BK001",
    userId: "ST69001",
    userType: "พระนิสิต",
    userName: "พระมหาประเสริฐ สุเมโธ",
    venue: "ห้องเรียน A",
    zoomAccount: "บัญชี Zoom 1",
    date: getFormattedDate(0), // วันนี้
    startTime: "09:00",
    endTime: "11:00",
    purpose: "บรรยายธรรมวิชาภาษาบาลีชั้นสูง",
    pin: "1234",
    zoomLink: "https://dci-buddhist.zoom.us/j/9991112222?pwd=Room1ZoomLink",
    timestamp: new Date().toISOString(),
    status: "อนุมัติแล้ว"
  },
  {
    id: "BK002",
    userId: "ST69002",
    userType: "เณรนิสิต",
    userName: "สามเณรรักดี ท่องธรรม",
    venue: "ห้องเรียน B",
    zoomAccount: "บัญชี Zoom 2",
    date: getFormattedDate(0), // วันนี้
    startTime: "13:00",
    endTime: "15:00",
    purpose: "สอบซ้อมเทศนาธรรมนิสิต",
    pin: "5678",
    zoomLink: "https://dci-buddhist.zoom.us/j/8883334444?pwd=Room2ZoomLink",
    timestamp: new Date().toISOString(),
    status: "อนุมัติแล้ว"
  },
  {
    id: "BK003",
    userId: "EMP2001",
    userType: "เจ้าหน้าที่",
    userName: "โยมจินตนา รักสงบ",
    venue: "ห้องประชุม DCI",
    zoomAccount: "ไม่ใช้งาน Zoom (ใช้เฉพาะห้องประชุมกายภาพ)",
    date: getFormattedDate(1), // พรุ่งนี้
    startTime: "10:00",
    endTime: "12:00",
    purpose: "ประชุมเตรียมงานอุปสมบทหมู่ประจำปี",
    pin: "9999",
    zoomLink: "-",
    timestamp: new Date().toISOString(),
    status: "อนุมัติแล้ว"
  }
];

function getFormattedDate(offsetDays) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().split('T')[0];
}

export function getLocalVenues() {
  const data = localStorage.getItem(LOCAL_VENUES_KEY);
  if (!data) {
    localStorage.setItem(LOCAL_VENUES_KEY, JSON.stringify(defaultMockVenues));
    return defaultMockVenues;
  }
  return JSON.parse(data);
}

function getLocalZoomSettings() {
  const data = localStorage.getItem(LOCAL_SETTINGS_KEY);
  if (!data) {
    localStorage.setItem(LOCAL_SETTINGS_KEY, JSON.stringify(defaultZoomSettings));
    return defaultZoomSettings;
  }
  return JSON.parse(data);
}

function getLocalBookings() {
  const data = localStorage.getItem(LOCAL_BOOKINGS_KEY);
  if (!data) {
    localStorage.setItem(LOCAL_BOOKINGS_KEY, JSON.stringify(defaultMockBookings));
    return defaultMockBookings;
  }
  return JSON.parse(data);
}

function getLocalUsers() {
  const data = localStorage.getItem(LOCAL_USERS_KEY);
  if (!data) {
    localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(defaultMockUsers));
    return defaultMockUsers;
  }
  return JSON.parse(data);
}

function saveLocalBooking(booking) {
  const bookings = getLocalBookings();
  const settings = getLocalZoomSettings();
  
  const newStartSec = timeToSeconds(booking.startTime);
  const newEndSec = timeToSeconds(booking.endTime);
  
  if (newEndSec <= newStartSec) {
    return { status: "error", message: "เวลาสิ้นสุดการใช้งานต้องมากกว่าเวลาเริ่มต้น" };
  }

  // ค้นหาการจองซ้อนสองมิติ
  for (const exist of bookings) {
    if (exist.date === booking.date && exist.status !== "ยกเลิก") {
      const existStartSec = timeToSeconds(exist.startTime);
      const existEndSec = timeToSeconds(exist.endTime);
      
      const isTimeOverlap = !(newStartSec >= existEndSec || newEndSec <= existStartSec);
      
      if (isTimeOverlap) {
        // 1. เช็คชนสถานที่กายภาพ
        if (booking.venue !== "ไม่ใช้ห้องประชุม (ใช้เฉพาะ Zoom ออนไลน์)" && exist.venue === booking.venue) {
          return {
            status: "error",
            message: `สถานที่ ${booking.venue} ถูกจองใช้งานไปแล้วในช่วงเวลา ${exist.startTime} - ${exist.endTime} น. โดย ${exist.userName}`
          };
        }
        
        // 2. เช็คชนบัญชี Zoom
        if (booking.zoomAccount !== "ไม่ใช้งาน Zoom (ใช้เฉพาะห้องประชุมกายภาพ)" && exist.zoomAccount === booking.zoomAccount) {
          return {
            status: "error",
            message: `บัญชี ${booking.zoomAccount} ถูกล็อกใช้งานทับซ้อนในช่วงเวลา ${exist.startTime} - ${exist.endTime} น. โดย ${exist.userName}`
          };
        }
      }
    }
  }

  // ดึงลิงก์ Zoom ที่บันทึกอยู่มาใช้งาน
  const targetZoomLink = booking.zoomAccount !== "ไม่ใช้งาน Zoom (ใช้เฉพาะห้องประชุมกายภาพ)"
    ? (settings[booking.zoomAccount] || "https://zoom.us")
    : "-";

  // สร้าง ID & Random PIN 4 หลัก
  const timestamp = new Date();
  const pin = String(Math.floor(1000 + Math.random() * 9000));
  
  const newBooking = {
    id: "BK" + timestamp.getTime(),
    ...booking,
    pin: pin,
    zoomLink: targetZoomLink,
    timestamp: timestamp.toISOString(),
    status: "อนุมัติแล้ว"
  };

  bookings.push(newBooking);
  localStorage.setItem(LOCAL_BOOKINGS_KEY, JSON.stringify(bookings));
  
  return { status: "success", message: "บันทึกข้อมูลการจองสำเร็จ", pin: pin, data: newBooking };
}

function cancelLocalBooking(bookingId, pin, isAdmin, currentUserId) {
  const bookings = getLocalBookings();
  const index = bookings.findIndex((b) => String(b.id) === String(bookingId));
  
  if (index === -1) {
    return { status: "error", message: "ไม่พบข้อมูลรายการจองนี้ในระบบ" };
  }
  
  const target = bookings[index];
  if (target.status === "ยกเลิก") {
    return { status: "error", message: "รายการจองนี้ถูกยกเลิกไปแล้ว" };
  }
  
  // ตรวจว่าเป็นผู้สร้างการจองเองหรือไม่
  const isOwner = currentUserId && String(target.userId) === String(currentUserId);
  
  // ยกเลิกได้ถ้าเป็น Admin, หรือถ้าเป็นเจ้าของ, หรือถ้ารหัสยกเลิก PIN ตรงกัน
  if (!isAdmin && !isOwner && String(target.pin) !== String(pin)) {
    return { status: "error", message: "รหัสยกเลิก (PIN) ไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง" };
  }
  
  target.status = "ยกเลิก";
  localStorage.setItem(LOCAL_BOOKINGS_KEY, JSON.stringify(bookings));
  
  return { status: "success", message: "ยกเลิกรายการจองเรียบร้อยแล้ว" };
}

function timeToSeconds(timeStr) {
  const [hours, minutes] = timeStr.split(":").map(Number);
  return (hours * 3600) + (minutes * 60);
}
