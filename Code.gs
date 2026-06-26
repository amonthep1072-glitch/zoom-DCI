/**
 * ระบบจองห้อง Zoom - สถาบันพุทธศาสตร์ศึกษา DCI
 * ไฟล์ Backend: Code.gs (สำหรับติดตั้งบน Google Apps Script เพื่อเป็น JSON API)
 * รองรับ: ระบบเช็คจองซ้อนสองมิติ, ระบบยกเลิกด้วย PIN/Owner, ระบบล็อกอินด้วยรหัสนิสิต & เปิดใช้งานครั้งแรก, จัดการทรัพยากร (สถานที่ & บัญชี Zoom) แบบไดนามิก
 */

var SPREADSHEET_ID = ""; // ใส่ ID ของ Spreadsheet ที่นี่หากไม่ได้ผูกสคริปต์ไว้กับชีตโดยตรง
var SHEET_BOOKINGS = "Bookings";
var SHEET_SETTINGS = "ZoomSettings";
var SHEET_USERS = "Users";
var SHEET_VENUES = "Venues";

/**
 * ตั้งค่าเริ่มต้นของทั้งสี่ชีต (Bookings, ZoomSettings, Users, Venues)
 */
function setupSheets() {
  var ss = SPREADSHEET_ID ? SpreadsheetApp.openById(SPREADSHEET_ID) : SpreadsheetApp.getActiveSpreadsheet();
  
  // 1. ตั้งค่าชีต Bookings
  var bookingSheet = ss.getSheetByName(SHEET_BOOKINGS);
  if (!bookingSheet) {
    bookingSheet = ss.insertSheet(SHEET_BOOKINGS);
    var bookingHeaders = [
      'ID', 
      'ประเภทผู้จอง', 
      'ชื่อผู้จอง', 
      'สถานที่ใช้งาน', 
      'บัญชี Zoom ที่ใช้', 
      'วันที่', 
      'เวลาเริ่ม', 
      'เวลาสิ้นสุด', 
      'วัตถุประสงค์', 
      'รหัสยกเลิก (PIN)', 
      'ลิงก์ Zoom ที่ใช้', 
      'เวลาที่บันทึก', 
      'สถานะ',
      'รหัสผู้ใช้งาน'
    ];
    bookingSheet.appendRow(bookingHeaders);
    bookingSheet.getRange(1, 1, 1, bookingHeaders.length).setFontWeight("bold").setBackground("#f3f4f6");
    bookingSheet.setFrozenRows(1);
  } else {
    // อัปเกรดเฮดเดอร์ถ้ายังไม่มีคอลัมน์ รหัสผู้ใช้งาน
    var lastCol = bookingSheet.getLastColumn();
    if (lastCol < 14) {
      bookingSheet.getRange(1, 14).setValue("รหัสผู้ใช้งาน").setFontWeight("bold");
    }
  }

  // 2. ตั้งค่าชีต ZoomSettings
  var settingsSheet = ss.getSheetByName(SHEET_SETTINGS);
  if (!settingsSheet) {
    settingsSheet = ss.insertSheet(SHEET_SETTINGS);
    var settingsHeaders = ['บัญชี Zoom', 'ลิงก์ Zoom'];
    settingsSheet.appendRow(settingsHeaders);
    settingsSheet.getRange(1, 1, 1, settingsHeaders.length).setFontWeight("bold").setBackground("#f3f4f6");
    settingsSheet.setFrozenRows(1);
    
    settingsSheet.appendRow(['บัญชี Zoom 1', 'https://dci-buddhist.zoom.us/j/9991112222?pwd=Room1ZoomLink']);
    settingsSheet.appendRow(['บัญชี Zoom 2', 'https://dci-buddhist.zoom.us/j/8883334444?pwd=Room2ZoomLink']);
    settingsSheet.appendRow(['บัญชี Zoom 3 (ห้องประชุม)', 'https://dci-buddhist.zoom.us/j/7775556666?pwd=Room3ZoomLink']);
  }

  // 3. ตั้งค่าชีต Users
  var usersSheet = ss.getSheetByName(SHEET_USERS);
  if (!usersSheet) {
    usersSheet = ss.insertSheet(SHEET_USERS);
    var usersHeaders = ['รหัสประจำตัว', 'ชื่อ-ฉายา/นามสกุล', 'ประเภท', 'รหัสผ่าน/PIN', 'เวลาเปิดใช้งาน'];
    usersSheet.appendRow(usersHeaders);
    usersSheet.getRange(1, 1, 1, usersHeaders.length).setFontWeight("bold").setBackground("#f3f4f6");
    usersSheet.setFrozenRows(1);
    
    // ใส่บัญชีทดสอบเริ่มต้น
    usersSheet.appendRow(['ST69001', 'พระมหาประเสริฐ สุเมโธ', 'พระนิสิต', '', '']);
    usersSheet.appendRow(['ST69002', 'สามเณรรักดี ท่องธรรม', 'เณรนิสิต', '', '']);
    usersSheet.appendRow(['EMP2001', 'โยมจินตนา รักสงบ', 'เจ้าหน้าที่', '', '']);
    usersSheet.appendRow(['DCI8801', 'โยมศิริพร ใจบุญ', 'อุบาสิกา', '', '']);
  }

  // 4. ตั้งค่าชีต Venues
  var venuesSheet = ss.getSheetByName(SHEET_VENUES);
  if (!venuesSheet) {
    venuesSheet = ss.insertSheet(SHEET_VENUES);
    var venuesHeaders = ['สถานที่'];
    venuesSheet.appendRow(venuesHeaders);
    venuesSheet.getRange(1, 1, 1, venuesHeaders.length).setFontWeight("bold").setBackground("#f3f4f6");
    venuesSheet.setFrozenRows(1);
    
    // ใส่สถานที่เริ่มต้น
    venuesSheet.appendRow(['ห้องเรียน A']);
    venuesSheet.appendRow(['ห้องเรียน B']);
    venuesSheet.appendRow(['ห้องประชุม DCI']);
  }
}

/**
 * ส่งคำตอบกลับพร้อมหัวข้อสิทธิ์ CORS
 */
function createResponse(data) {
  return ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON)
    .setHeader("Access-Control-Allow-Origin", "*")
    .setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
    .setHeader("Access-Control-Allow-Headers", "Content-Type");
}

/**
 * OPTIONS Request for CORS Preflight
 */
function doOptions(e) {
  return createResponse({ status: "CORS Ok" });
}

/**
 * ดึงข้อมูลระบบทั้งหมด (GET Method)
 */
function doGet(e) {
  try {
    var ss = SPREADSHEET_ID ? SpreadsheetApp.openById(SPREADSHEET_ID) : SpreadsheetApp.getActiveSpreadsheet();
    setupSheets();
    
    // 1. ดึงการตั้งค่า Zoom
    var settingsSheet = ss.getSheetByName(SHEET_SETTINGS);
    var settingsRows = settingsSheet.getDataRange().getValues();
    var zoomSettings = {};
    for (var j = 1; j < settingsRows.length; j++) {
      if (settingsRows[j][0]) {
        zoomSettings[settingsRows[j][0]] = settingsRows[j][1];
      }
    }
    
    // 2. ดึงรายการจอง
    var bookingSheet = ss.getSheetByName(SHEET_BOOKINGS);
    var rows = bookingSheet.getDataRange().getValues();
    var bookings = [];
    
    for (var i = 1; i < rows.length; i++) {
      var row = rows[i];
      if (!row[0]) continue;
      
      var rawDate = row[5];
      var dateStr = "";
      if (rawDate instanceof Date) {
        dateStr = Utilities.formatDate(rawDate, Session.getScriptTimeZone(), "yyyy-MM-dd");
      } else {
        dateStr = String(rawDate);
      }
      
      bookings.push({
        id: String(row[0]),
        userType: row[1],
        userName: row[2],
        venue: row[3],
        zoomAccount: row[4],
        date: dateStr,
        startTime: formatTimeString(row[6]),
        endTime: formatTimeString(row[7]),
        purpose: row[8],
        pin: String(row[9]),
        zoomLink: row[10],
        timestamp: row[11],
        status: row[12] || "อนุมัติแล้ว",
        userId: row[13] ? String(row[13]) : ""
      });
    }

    // 3. ดึงรายการผู้ใช้งาน
    var usersSheet = ss.getSheetByName(SHEET_USERS);
    var userRows = usersSheet.getDataRange().getValues();
    var users = [];
    for (var k = 1; k < userRows.length; k++) {
      var uRow = userRows[k];
      if (!uRow[0]) continue;
      users.push({
        id: String(uRow[0]),
        name: String(uRow[1]),
        type: String(uRow[2]),
        password: String(uRow[3] || "")
      });
    }

    // 4. ดึงรายชื่อสถานที่
    var venuesSheet = ss.getSheetByName(SHEET_VENUES);
    var venuesRows = venuesSheet.getDataRange().getValues();
    var venues = [];
    for (var v = 1; v < venuesRows.length; v++) {
      if (venuesRows[v][0]) {
        venues.push(String(venuesRows[v][0]));
      }
    }
    
    return createResponse({ 
      status: "success", 
      bookings: bookings, 
      zoomSettings: zoomSettings,
      users: users,
      venues: venues
    });
  } catch (error) {
    return createResponse({ status: "error", message: error.toString() });
  }
}

/**
 * รับส่งคิวจัดการระบบ (POST Method)
 */
function doPost(e) {
  var postData;
  try {
    postData = JSON.parse(e.postData.contents);
  } catch (err) {
    return createResponse({ status: "error", message: "ฟอร์แมต JSON ไม่ถูกต้อง" });
  }
  
  var ss = SPREADSHEET_ID ? SpreadsheetApp.openById(SPREADSHEET_ID) : SpreadsheetApp.getActiveSpreadsheet();
  setupSheets();
  var action = postData.action;

  if (action === "login") {
    return handleLogin(ss, postData.userId, postData.password);
  }
  if (action === "activateUser") {
    return handleActivateUser(ss, postData.userId, postData.last4Digits);
  }
  if (action === "adminAddUser") {
    return handleAdminAddUser(ss, postData.user);
  }
  if (action === "adminResetUserPassword") {
    return handleAdminResetUserPassword(ss, postData.userId);
  }
  if (action === "adminDeleteUser") {
    return handleAdminDeleteUser(ss, postData.userId);
  }
  if (action === "adminAddVenue") {
    return handleAdminAddVenue(ss, postData.venueName);
  }
  if (action === "adminDeleteVenue") {
    return handleAdminDeleteVenue(ss, postData.venueName);
  }
  if (action === "adminAddZoomAccount") {
    return handleAdminAddZoomAccount(ss, postData.name, postData.link);
  }
  if (action === "adminDeleteZoomAccount") {
    return handleAdminDeleteZoomAccount(ss, postData.name);
  }
  if (action === "saveZoomSettings") {
    return handleSaveZoomSettings(ss, postData.settings);
  }
  if (action === "cancelBooking") {
    return handleCancelBooking(ss, postData.bookingId, postData.pin, postData.isAdmin, postData.currentUserId);
  }
  
  return handleAddBooking(ss, postData);
}

/**
 * จัดการล็อกอิน
 */
function handleLogin(ss, userId, password) {
  var usersSheet = ss.getSheetByName(SHEET_USERS);
  var rows = usersSheet.getDataRange().getValues();
  var cleanId = String(userId).toLowerCase().trim();
  
  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][0]).toLowerCase().trim() === cleanId) {
      var id = String(rows[i][0]);
      var name = String(rows[i][1]);
      var type = String(rows[i][2]);
      var dbPassword = String(rows[i][3] || "").trim();
      
      // บัญชียังไม่ได้ตั้งรหัสผ่าน (เปิดใช้งานครั้งแรก)
      if (dbPassword === "") {
        return createResponse({
          status: "activation_required",
          message: "รหัสประจำตัวนี้ได้รับสิทธิ์แล้ว แต่ยังไม่ได้ตั้งรหัสผ่าน/เปิดใช้งานบัญชีครั้งแรก",
          user: { id: id, name: name, type: type }
        });
      }
      
      // ล็อกอินปกติ
      if (dbPassword === String(password).trim()) {
        return createResponse({
          status: "success",
          message: "เข้าสู่ระบบสำเร็จ",
          user: { id: id, name: name, type: type }
        });
      } else {
        return createResponse({ status: "error", message: "รหัสผ่านไม่ถูกต้อง" });
      }
    }
  }
  return createResponse({ status: "error", message: "ไม่พบรหัสประจำตัวนี้ในระบบ" });
}

/**
 * เปิดใช้งานบัญชีครั้งแรก
 */
function handleActivateUser(ss, userId, last4Digits) {
  var usersSheet = ss.getSheetByName(SHEET_USERS);
  var rows = usersSheet.getDataRange().getValues();
  var cleanId = String(userId).toLowerCase().trim();
  
  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][0]).toLowerCase().trim() === cleanId) {
      var dbPassword = String(rows[i][3] || "").trim();
      if (dbPassword !== "") {
        return createResponse({ status: "error", message: "บัญชีนี้เคยถูกเปิดใช้งานเรียบร้อยแล้ว" });
      }
      
      var origId = String(rows[i][0]).trim();
      var actualLast4 = origId.substring(origId.length - 4);
      
      if (String(last4Digits).trim() === actualLast4) {
        // บันทึกรหัสผ่านในคอลัมน์ที่ 4 และเวลาในคอลัมน์ที่ 5
        usersSheet.getRange(i + 1, 4).setValue(actualLast4);
        usersSheet.getRange(i + 1, 5).setValue(new Date());
        
        return createResponse({
          status: "success",
          message: "เปิดใช้งานสำเร็จ! รหัสผ่านคือเลขท้าย 4 ตัวนี้",
          user: { id: origId, name: String(rows[i][1]), type: String(rows[i][2]) }
        });
      } else {
        return createResponse({ status: "error", message: "เลขท้าย 4 ตัวไม่ถูกต้อง" });
      }
    }
  }
  return createResponse({ status: "error", message: "ไม่พบรหัสประจำตัวนี้ในระบบ" });
}

/**
 * แอดมินเพิ่มผู้ใช้ใหม่
 */
function handleAdminAddUser(ss, userData) {
  var usersSheet = ss.getSheetByName(SHEET_USERS);
  var rows = usersSheet.getDataRange().getValues();
  var targetId = String(userData.id).toLowerCase().trim();
  
  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][0]).toLowerCase().trim() === targetId) {
      return createResponse({ status: "error", message: "รหัสประจำตัวนี้มีในระบบอยู่แล้ว" });
    }
  }
  
  usersSheet.appendRow([
    String(userData.id).trim(),
    String(userData.name).trim(),
    String(userData.type).trim(),
    "", // รหัสผ่านว่าง
    ""
  ]);
  return createResponse({ status: "success", message: "เพิ่มบัญชีผู้ใช้งานสำเร็จ" });
}

/**
 * แอดมินรีเซ็ตรหัสผ่าน
 */
function handleAdminResetUserPassword(ss, userId) {
  var usersSheet = ss.getSheetByName(SHEET_USERS);
  var rows = usersSheet.getDataRange().getValues();
  var targetId = String(userId).toLowerCase().trim();
  
  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][0]).toLowerCase().trim() === targetId) {
      usersSheet.getRange(i + 1, 4).setValue(""); // เคลียร์พาสเวิร์ด
      usersSheet.getRange(i + 1, 5).setValue("");
      return createResponse({ status: "success", message: "รีเซ็ตรหัสผ่านเป็นค่าเริ่มต้นสำเร็จ" });
    }
  }
  return createResponse({ status: "error", message: "ไม่พบผู้ใช้ในระบบ" });
}

/**
 * แอดมินลบผู้ใช้
 */
function handleAdminDeleteUser(ss, userId) {
  var usersSheet = ss.getSheetByName(SHEET_USERS);
  var rows = usersSheet.getDataRange().getValues();
  var targetId = String(userId).toLowerCase().trim();
  
  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][0]).toLowerCase().trim() === targetId) {
      usersSheet.deleteRow(i + 1);
      return createResponse({ status: "success", message: "ลบผู้ใช้สำเร็จ" });
    }
  }
  return createResponse({ status: "error", message: "ไม่พบผู้ใช้ในระบบ" });
}

/**
 * แอดมินเพิ่มสถานที่
 */
function handleAdminAddVenue(ss, venueName) {
  var sheet = ss.getSheetByName(SHEET_VENUES);
  var rows = sheet.getDataRange().getValues();
  var cleanName = String(venueName).trim();
  
  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][0]).toLowerCase().trim() === cleanName.toLowerCase()) {
      return createResponse({ status: "error", message: "สถานที่นี้มีอยู่ในระบบแล้ว" });
    }
  }
  
  sheet.appendRow([cleanName]);
  return createResponse({ status: "success", message: "เพิ่มสถานที่จัดงานสำเร็จ" });
}

/**
 * แอดมินลบสถานที่
 */
function handleAdminDeleteVenue(ss, venueName) {
  var sheet = ss.getSheetByName(SHEET_VENUES);
  var rows = sheet.getDataRange().getValues();
  var cleanName = String(venueName).toLowerCase().trim();
  
  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][0]).toLowerCase().trim() === cleanName) {
      sheet.deleteRow(i + 1);
      return createResponse({ status: "success", message: "ลบสถานที่จัดงานสำเร็จ" });
    }
  }
  return createResponse({ status: "error", message: "ไม่พบสถานที่นี้ในระบบ" });
}

/**
 * แอดมินเพิ่มบัญชี Zoom
 */
function handleAdminAddZoomAccount(ss, name, link) {
  var sheet = ss.getSheetByName(SHEET_SETTINGS);
  var rows = sheet.getDataRange().getValues();
  var cleanName = String(name).trim();
  
  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][0]).toLowerCase().trim() === cleanName.toLowerCase()) {
      return createResponse({ status: "error", message: "บัญชี Zoom นี้มีอยู่ในระบบแล้ว" });
    }
  }
  
  sheet.appendRow([cleanName, String(link).trim()]);
  return createResponse({ status: "success", message: "เพิ่มบัญชี Zoom สำเร็จ" });
}

/**
 * แอดมินลบบัญชี Zoom
 */
function handleAdminDeleteZoomAccount(ss, name) {
  var sheet = ss.getSheetByName(SHEET_SETTINGS);
  var rows = sheet.getDataRange().getValues();
  var cleanName = String(name).toLowerCase().trim();
  
  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][0]).toLowerCase().trim() === cleanName) {
      sheet.deleteRow(i + 1);
      return createResponse({ status: "success", message: "ลบบัญชี Zoom สำเร็จ" });
    }
  }
  return createResponse({ status: "error", message: "ไม่พบบัญชี Zoom ในระบบ" });
}

/**
 * บันทึกตั้งค่า Zoom (สำหรับแอดมิน - ปล่อยฟังก์ชันนี้ไว้เพื่อ backward compatibility)
 */
function handleSaveZoomSettings(ss, settings) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
  } catch (e) {
    return createResponse({ status: "error", message: "ระบบหนาแน่นชั่วคราว" });
  }
  
  try {
    var settingsSheet = ss.getSheetByName(SHEET_SETTINGS);
    settingsSheet.clear();
    var headers = ['บัญชี Zoom', 'ลิงก์ Zoom'];
    settingsSheet.appendRow(headers);
    settingsSheet.getRange(1, 1, 1, headers.length).setFontWeight("bold").setBackground("#f3f4f6");
    
    Object.keys(settings).forEach(function(key) {
      settingsSheet.appendRow([key, settings[key]]);
    });
    
    lock.releaseLock();
    return createResponse({ status: "success", message: "บันทึกตั้งค่าลิงก์ Zoom สำเร็จแล้ว" });
  } catch (error) {
    lock.releaseLock();
    return createResponse({ status: "error", message: error.toString() });
  }
}

/**
 * ยกเลิกการจอง
 */
function handleCancelBooking(ss, bookingId, pin, isAdmin, currentUserId) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
  } catch (e) {
    return createResponse({ status: "error", message: "ระบบหนาแน่นชั่วคราว" });
  }
  
  try {
    var bookingSheet = ss.getSheetByName(SHEET_BOOKINGS);
    var rows = bookingSheet.getDataRange().getValues();
    var foundIndex = -1;
    
    for (var i = 1; i < rows.length; i++) {
      if (String(rows[i][0]) === String(bookingId)) {
        foundIndex = i + 1;
        break;
      }
    }
    
    if (foundIndex === -1) {
      lock.releaseLock();
      return createResponse({ status: "error", message: "ไม่พบข้อมูลรายการจองในระบบ" });
    }
    
    var rowData = rows[foundIndex - 1];
    var dbPin = String(rowData[9]);
    var existStatus = rowData[12];
    var dbUserId = rowData[13] ? String(rowData[13]) : "";
    
    if (existStatus === "ยกเลิก") {
      lock.releaseLock();
      return createResponse({ status: "error", message: "รายการจองนี้ถูกยกเลิกแล้ว" });
    }
    
    var isOwner = currentUserId && String(dbUserId) === String(currentUserId);
    
    if (!isAdmin && !isOwner && dbPin !== String(pin)) {
      lock.releaseLock();
      return createResponse({ status: "error", message: "ไม่มีสิทธิ์ยกเลิก หรือรหัส PIN ไม่ถูกต้อง" });
    }
    
    bookingSheet.getRange(foundIndex, 13).setValue("ยกเลิก");
    
    lock.releaseLock();
    return createResponse({ status: "success", message: "ยกเลิกรายการจองสำเร็จ" });
  } catch (error) {
    lock.releaseLock();
    return createResponse({ status: "error", message: error.toString() });
  }
}

/**
 * ตรวจสอบเวลาชนและบันทึกรายการจองใหม่
 */
function handleAddBooking(ss, postData) {
  var userType = postData.userType;
  var userName = postData.userName;
  var venue = postData.venue;
  var zoomAccount = postData.zoomAccount;
  var dateStr = postData.date;
  var startTimeStr = postData.startTime;
  var endTimeStr = postData.endTime;
  var purpose = postData.purpose;
  var userId = postData.userId || "";
  
  if (!userType || !userName || !venue || !zoomAccount || !dateStr || !startTimeStr || !endTimeStr) {
    return createResponse({ status: "error", message: "กรุณากรอกข้อมูลที่จำเป็นให้ครบถ้วน" });
  }
  
  var newStartSec = timeToSeconds(startTimeStr);
  var newEndSec = timeToSeconds(endTimeStr);
  
  if (newEndSec <= newStartSec) {
    return createResponse({ status: "error", message: "เวลาสิ้นสุดการใช้งานต้องมากกว่าเวลาเริ่มต้น" });
  }
  
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
  } catch (e) {
    return createResponse({ status: "error", message: "ระบบหนาแน่นชั่วคราว" });
  }
  
  try {
    var bookingSheet = ss.getSheetByName(SHEET_BOOKINGS);
    var rows = bookingSheet.getDataRange().getValues();
    
    // ตรวจจองซ้อนสองมิติ
    for (var i = 1; i < rows.length; i++) {
      var row = rows[i];
      var existVenue = row[3];
      var existZoom = row[4];
      
      var existDate = row[5];
      var existDateStr = "";
      if (existDate instanceof Date) {
        existDateStr = Utilities.formatDate(existDate, Session.getScriptTimeZone(), "yyyy-MM-dd");
      } else {
        existDateStr = String(existDate);
      }
      
      var existStatus = row[12] || "อนุมัติแล้ว";
      
      if (existDateStr === dateStr && existStatus !== "ยกเลิก") {
        var existStartStr = formatTimeString(row[6]);
        var existEndStr = formatTimeString(row[7]);
        
        var existStartSec = timeToSeconds(existStartStr);
        var existEndSec = timeToSeconds(existEndStr);
        
        var isTimeOverlap = !(newStartSec >= existEndSec || newEndSec <= existStartSec);
        
        if (isTimeOverlap) {
          if (venue !== "ไม่ใช้ห้องประชุม (ใช้เฉพาะ Zoom ออนไลน์)" && existVenue === venue) {
            lock.releaseLock();
            return createResponse({ 
              status: "error", 
              message: "สถานที่ " + venue + " ถูกจองใช้งานชนกันในช่วงเวลา " + existStartStr + " - " + existEndStr + " น. โดย " + row[2] 
            });
          }
          if (zoomAccount !== "ไม่ใช้งาน Zoom (ใช้เฉพาะห้องประชุมกายภาพ)" && existZoom === zoomAccount) {
            lock.releaseLock();
            return createResponse({ 
              status: "error", 
              message: "บัญชี " + zoomAccount + " ถูกล็อกใช้งานซ้อนกันในช่วงเวลา " + existStartStr + " - " + existEndStr + " น. โดย " + row[2] 
            });
          }
        }
      }
    }
    
    // ดึงลิงก์ Zoom ประจำห้อง
    var settingsSheet = ss.getSheetByName(SHEET_SETTINGS);
    var settingsRows = settingsSheet.getDataRange().getValues();
    var targetZoomLink = "-";
    
    if (zoomAccount !== "ไม่ใช้งาน Zoom (ใช้เฉพาะห้องประชุมกายภาพ)") {
      for (var j = 1; j < settingsRows.length; j++) {
        if (settingsRows[j][0] === zoomAccount) {
          targetZoomLink = settingsRows[j][1];
          break;
        }
      }
    }
    
    var timestamp = new Date();
    var id = "BK" + timestamp.getTime();
    var pin = String(Math.floor(1000 + Math.random() * 9000));
    
    bookingSheet.appendRow([
      id,
      userType,
      userName,
      venue,
      zoomAccount,
      dateStr,
      startTimeStr,
      endTimeStr,
      purpose,
      pin,
      targetZoomLink,
      timestamp,
      "อนุมัติแล้ว",
      userId
    ]);
    
    lock.releaseLock();
    return createResponse({ 
      status: "success", 
      message: "บันทึกข้อมูลการจองสำเร็จ", 
      bookingId: id,
      pin: pin,
      zoomLink: targetZoomLink
    });
    
  } catch (error) {
    lock.releaseLock();
    return createResponse({ status: "error", message: error.toString() });
  }
}

function formatTimeString(timeVal) {
  if (timeVal instanceof Date) {
    return Utilities.formatDate(timeVal, Session.getScriptTimeZone(), "HH:mm");
  }
  var str = String(timeVal).trim();
  if (str.indexOf(":") !== -1) {
    var parts = str.split(" ");
    for (var i = 0; i < parts.length; i++) {
      if (parts[i].indexOf(":") !== -1) {
        var timeParts = parts[i].split(":");
        return padZero(timeParts[0]) + ":" + padZero(timeParts[1]);
      }
    }
  }
  return str;
}

function timeToSeconds(timeStr) {
  var parts = timeStr.split(":");
  var hours = parseInt(parts[0], 10);
  var minutes = parseInt(parts[1], 10);
  return (hours * 3600) + (minutes * 60);
}

function padZero(num) {
  var n = parseInt(num, 10);
  return n < 10 ? "0" + n : String(n);
}
