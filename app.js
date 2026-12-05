// ============================================================================
// MC Queue — Google Apps Script Backend (v2.0)
// - Email Login + Session Token + Role-based Access (Admin / Editor / Viewer)
// - Activity Audit Trail (Activity_Logs + Host_Logs Updated_By)
// - ScriptLock + Request Idempotency + Duplicate Guard (แก้ปัญหาบันทึกซ้ำ 2 รายการ)
// - Batch Calendar Fetch + Batch Sheet Writes (เร็วขึ้น 5-10 เท่า)
// - Dynamic Column Mapping & Safe Row Verification
// ============================================================================

const CALENDAR_ID_MAIN = 'f2p7qh3ldcugk447snabtf2q0o@group.calendar.google.com';
const CALENDAR_ID_SENTANG = 'r7uufjbuve721s8kducpaev0jk@group.calendar.google.com';
const SPREADSHEET_ID = '1FDzGHPUGGWy4PEtMubvqFQLtos849EorfcAB3dwYXNs';
const HOST_PROFILE_SPREADSHEET_ID = '1mfZansQY_HPtK1UgXI8upMuNHKL0pUiRQ4-XMZKnUtg';

const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // จำล็อกอิน 30 วัน
const SESSION_PREFIX = 'MC_SESS_';

// ============================================================================
// 1. API ROUTING (GET + POST)
// ============================================================================

function processApiRequest(action, data) {
  data = data || {};

  // Public Auth Actions
  if (action === 'loginWithEmail') {
    return loginWithEmail(data.email, data.passcode);
  }
  if (action === 'logout') {
    return logoutSession(data.token);
  }
  if (action === 'checkSession') {
    const user = verifySession(data.token);
    if (!user) return { success: false, authRequired: true, message: 'Session หมดอายุ กรุณาเข้าสู่ระบบใหม่' };
    return { success: true, user: user };
  }

  // Protected Actions — ต้องผ่านการยืนยันตัวตนก่อนทุกคำสั่ง
  const actor = verifySession(data.token);
  if (!actor) {
    return { success: false, authRequired: true, message: 'กรุณาเข้าสู่ระบบด้วยอีเมลทีมงานก่อนใช้งาน' };
  }

  // Read-only actions (Viewer, Editor, Admin)
  if (action === 'getMonthQueue') {
    return getMonthQueue(data.year, data.month, data.programFilter);
  }
  if (action === 'getHostDetail') {
    return getHostDetail(data.rowIdx);
  }
  if (action === 'getActivityLogs') {
    return getActivityLogs(data.limit || 50);
  }
  if (action === 'getProgramSegments') {
    return getProgramSegments(null, data.programName);
  }
  if (action === 'getProgramsConfig') {
    return getProgramsConfig();
  }

  // Admin-only actions
  if (action === 'getTeamUsers') {
    if (actor.role !== 'Admin') return { success: false, message: 'สิทธิ์เฉพาะ Admin เท่านั้น' };
    return getTeamUsers();
  }
  if (action === 'saveTeamUser') {
    if (actor.role !== 'Admin') return { success: false, message: 'สิทธิ์เฉพาะ Admin เท่านั้น' };
    return withScriptLock(() => saveTeamUser(actor, data.userObj));
  }
  if (action === 'deleteTeamUser') {
    if (actor.role !== 'Admin') return { success: false, message: 'สิทธิ์เฉพาะ Admin เท่านั้น' };
    return withScriptLock(() => deleteTeamUser(actor, data.targetEmail));
  }
  if (action === 'saveProgramSegments') {
    if (actor.role !== 'Admin') return { success: false, message: 'สิทธิ์เฉพาะ Admin เท่านั้น' };
    return withScriptLock(() => saveProgramSegments(actor, data.segments, data.programName));
  }
  if (action === 'saveProgramsConfig') {
    if (actor.role !== 'Admin') return { success: false, message: 'สิทธิ์เฉพาะ Admin เท่านั้น' };
    return withScriptLock(() => saveProgramsConfig(actor, data.programs));
  }

  // Write actions (Editor & Admin only)
  if (actor.role === 'Viewer') {
    return { success: false, message: 'บัญชีของคุณมีสิทธิ์ดูข้อมูลอย่างเดียว (Viewer)' };
  }

  if (action === 'saveUniversalQueue') {
    return withScriptLock(() => saveUniversalQueue(data.payload, actor));
  }
  if (action === 'moveQueueDate') {
    return withScriptLock(() => moveQueueDate(data.payload, actor));
  }
  if (action === 'deleteQueueByRow') {
    return withScriptLock(() => deleteQueueByRow(data.dateStr, data.rowIdx, data.fullProgramName, data.guestName, data.eventId, actor));
  }
  if (action === 'updateHostStatus') {
    return withScriptLock(() => updateHostStatus(data.rowIdx, data.newStatus, data.hostName, actor));
  }
  if (action === 'updateHostData') {
    return withScriptLock(() => updateHostData(data.rowIdx, data.formObj, actor));
  }
  if (action === 'addNewHostFull') {
    return withScriptLock(() => addNewHostFull(data.formObj, actor));
  }

  return { success: false, message: 'Unknown action: ' + action };
}

function doGet(e) {
  try {
    if (e && e.parameter && e.parameter.action) {
      const action = e.parameter.action;
      const data = e.parameter.data ? JSON.parse(e.parameter.data) : {};
      if (e.parameter.token && !data.token) {
        data.token = e.parameter.token;
      }
      const result = processApiRequest(action, data);
      return jsonResponse(result);
    }
    return jsonResponse({ status: 'MC Queue API Online (v2.0)', timestamp: new Date() });
  } catch (err) {
    return jsonResponse({ success: false, message: err.toString(), error: err.toString() });
  }
}

function doPost(e) {
  try {
    const req = JSON.parse(e.postData.contents);
    const result = processApiRequest(req.action, req);
    return jsonResponse(result);
  } catch (err) {
    return jsonResponse({ success: false, message: err.toString(), error: err.toString() });
  }
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function withScriptLock(fn) {
  const lock = LockService.getScriptLock();
  try {
    const acquired = lock.tryLock(15000);
    if (!acquired) {
      return { success: false, message: 'ระบบกำลังประมวลผลรายการอื่นอยู่ กรุณาลองใหม่อีกครั้งในอีกสักครู่' };
    }
    return fn();
  } finally {
    try { lock.releaseLock(); } catch (e) {}
  }
}

// ============================================================================
// 2. AUTHENTICATION, USERS & AUDIT LOGS
// ============================================================================

function ensureUsersSheet(ss) {
  let sheet = ss.getSheetByName('Users');
  if (!sheet) {
    sheet = ss.insertSheet('Users');
    sheet.appendRow(['Email', 'Display_Name', 'Role', 'Passcode', 'Active', 'Last_Login']);
    sheet.getRange('A1:F1').setFontWeight('bold').setBackground('#e0e7ff');

    let ownerEmail = '';
    try { ownerEmail = Session.getEffectiveUser().getEmail() || ''; } catch (e) {}
    if (ownerEmail) {
      let defaultName = ownerEmail.split('@')[0];
      sheet.appendRow([ownerEmail.toLowerCase(), defaultName, 'Admin', '', 'TRUE', '']);
    }
  }
  return sheet;
}

function isRowActive(val) {
  if (val === false) return false;
  let str = (val === undefined || val === null) ? '' : val.toString().trim().toUpperCase();
  if (str === 'FALSE' || str === '0' || str === 'NO' || str === 'OFF') return false;
  return true;
}

function loginWithEmail(email, passcode) {
  try {
    const cleanEmail = (email || '').toString().trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      return { success: false, message: 'กรุณากรอกอีเมลให้ถูกต้อง' };
    }

    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ensureUsersSheet(ss);
    const data = sheet.getDataRange().getValues();

    // กรณีชีต Users ยังไม่มีรายชื่อเลย ให้ลงทะเบียนผู้ล็อกอินคนแรกเป็น Admin อัตโนมัติ
    let hasAnyUser = false;
    for (let i = 1; i < data.length; i++) {
      if (data[i][0] && data[i][0].toString().trim()) {
        hasAnyUser = true;
        break;
      }
    }
    if (!hasAnyUser) {
      let autoName = cleanEmail.split('@')[0];
      sheet.appendRow([cleanEmail, autoName, 'Admin', '', 'TRUE', new Date()]);
      return issueSessionForUser(cleanEmail, autoName, 'Admin');
    }

    let matchedRow = -1;
    let userRec = null;
    for (let i = 1; i < data.length; i++) {
      let rowEmail = data[i][0] ? data[i][0].toString().trim().toLowerCase() : '';
      if (rowEmail === cleanEmail) {
        matchedRow = i + 1;
        userRec = {
          email: rowEmail,
          name: data[i][1] ? data[i][1].toString().trim() : rowEmail.split('@')[0],
          role: normalizeRole(data[i][2]),
          passcode: data[i][3] !== undefined && data[i][3] !== null ? data[i][3].toString().trim() : '',
          active: isRowActive(data[i][4])
        };
        break;
      }
    }

    if (!userRec) {
      return {
        success: false,
        message: 'อีเมลนี้ยังไม่ได้รับสิทธิ์ใช้งาน กรุณาติดต่อ Admin เพื่อเพิ่มอีเมลในชีต Users'
      };
    }

    if (!userRec.active) {
      return { success: false, message: 'บัญชีอีเมลนี้ถูกระงับการใช้งานชั่วคราว' };
    }

    // ถ้ามีการตั้งรหัสผ่านในคอลัมน์ Passcode ของชีต Users ให้ตรวจสอบด้วย
    if (userRec.passcode) {
      const provided = (passcode || '').toString().trim();
      if (!provided) {
        return {
          success: false,
          requirePasscode: true,
          message: 'บัญชีนี้ตั้งรหัสผ่านไว้ กรุณากรอกรหัสผ่าน'
        };
      }
      if (provided !== userRec.passcode) {
        return {
          success: false,
          requirePasscode: true,
          message: 'รหัสผ่านไม่ถูกต้อง กรุณาลองใหม่'
        };
      }
    }

    try {
      sheet.getRange(matchedRow, 6).setValue(new Date());
    } catch (e) {}

    return issueSessionForUser(userRec.email, userRec.name, userRec.role);
  } catch (e) {
    return { success: false, message: 'เกิดข้อผิดพลาดในการเข้าสู่ระบบ: ' + e.toString() };
  }
}

function normalizeRole(raw) {
  let r = (raw || '').toString().trim().toLowerCase();
  if (r === 'admin') return 'Admin';
  if (r === 'viewer' || r === 'read' || r === 'readonly') return 'Viewer';
  return 'Editor';
}

function issueSessionForUser(email, name, role) {
  const token = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '').slice(0, 16);
  const now = Date.now();
  const payload = {
    email: email,
    name: name,
    role: role,
    iat: now,
    exp: now + SESSION_TTL_MS
  };

  const props = PropertiesService.getScriptProperties();
  cleanupExpiredSessions(props);
  props.setProperty(SESSION_PREFIX + token, JSON.stringify(payload));

  return {
    success: true,
    token: token,
    user: { email: email, name: name, role: role }
  };
}

function verifySession(token) {
  if (!token || typeof token !== 'string') return null;
  try {
    const props = PropertiesService.getScriptProperties();
    const raw = props.getProperty(SESSION_PREFIX + token);
    if (!raw) return null;
    const sess = JSON.parse(raw);
    if (!sess || !sess.email || (sess.exp && Date.now() > sess.exp)) {
      props.deleteProperty(SESSION_PREFIX + token);
      return null;
    }
    return { email: sess.email, name: sess.name || sess.email, role: sess.role || 'Editor' };
  } catch (e) {
    return null;
  }
}

function logoutSession(token) {
  if (token) {
    try {
      PropertiesService.getScriptProperties().deleteProperty(SESSION_PREFIX + token);
    } catch (e) {}
  }
  return { success: true };
}

function revokeSessionsForEmail(targetEmail) {
  const clean = (targetEmail || '').toLowerCase().trim();
  if (!clean) return;
  try {
    const props = PropertiesService.getScriptProperties();
    const all = props.getProperties();
    for (let k in all) {
      if (!k.startsWith(SESSION_PREFIX)) continue;
      try {
        let obj = JSON.parse(all[k]);
        if (obj && obj.email && obj.email.toLowerCase() === clean) {
          props.deleteProperty(k);
        }
      } catch (e) {}
    }
  } catch (e) {}
}

function cleanupExpiredSessions(props) {
  try {
    const all = props.getProperties();
    const now = Date.now();
    for (let k in all) {
      if (!k.startsWith(SESSION_PREFIX)) continue;
      try {
        let obj = JSON.parse(all[k]);
        if (!obj || (obj.exp && now > obj.exp)) {
          props.deleteProperty(k);
        }
      } catch (e) {
        props.deleteProperty(k);
      }
    }
  } catch (e) {}
}

function getTeamUsers() {
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ensureUsersSheet(ss);
    const data = sheet.getDataRange().getValues();
    const tz = Session.getScriptTimeZone();
    let users = [];
    for (let i = 1; i < data.length; i++) {
      let email = data[i][0] ? data[i][0].toString().trim().toLowerCase() : '';
      if (!email) continue;
      let lastLogin = '';
      if (data[i][5] instanceof Date && !isNaN(data[i][5].getTime())) {
        lastLogin = Utilities.formatDate(data[i][5], tz, 'yyyy-MM-dd HH:mm');
      } else if (data[i][5]) {
        lastLogin = data[i][5].toString();
      }
      users.push({
        rowIdx: i + 1,
        email: email,
        name: data[i][1] ? data[i][1].toString().trim() : email.split('@')[0],
        role: normalizeRole(data[i][2]),
        hasPasscode: !!(data[i][3] && data[i][3].toString().trim()),
        active: isRowActive(data[i][4]),
        lastLogin: lastLogin
      });
    }
    return { success: true, users: users };
  } catch (e) {
    return { success: false, message: e.toString() };
  }
}

function saveTeamUser(actor, userObj) {
  try {
    if (!userObj || !userObj.email) return { success: false, message: 'กรุณาระบุอีเมล' };
    const cleanEmail = userObj.email.toString().trim().toLowerCase();
    if (!cleanEmail.includes('@')) return { success: false, message: 'รูปแบบอีเมลไม่ถูกต้อง' };

    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ensureUsersSheet(ss);
    const data = sheet.getDataRange().getValues();

    let targetRow = -1;
    let existingPasscode = '';
    let existingLastLogin = '';
    for (let i = 1; i < data.length; i++) {
      let rEmail = data[i][0] ? data[i][0].toString().trim().toLowerCase() : '';
      if (rEmail === cleanEmail) {
        targetRow = i + 1;
        existingPasscode = data[i][3] !== undefined && data[i][3] !== null ? data[i][3].toString().trim() : '';
        existingLastLogin = data[i][5] || '';
        break;
      }
    }

    let name = (userObj.name || '').toString().trim() || cleanEmail.split('@')[0];
    let role = normalizeRole(userObj.role);
    let activeStr = (userObj.active === false || userObj.active === 'FALSE') ? 'FALSE' : 'TRUE';
    let passcode = existingPasscode;
    if (userObj.clearPasscode) {
      passcode = '';
    } else if (userObj.passcode !== undefined && userObj.passcode !== null && userObj.passcode.toString().trim() !== '') {
      passcode = "'" + userObj.passcode.toString().trim();
    } else if (existingPasscode) {
      passcode = "'" + existingPasscode;
    }

    if (targetRow === -1) {
      sheet.appendRow([cleanEmail, name, role, passcode, activeStr, '']);
      logActivity(actor, 'ADD_USER', '', cleanEmail, `เพิ่มผู้ใช้ ${name} (${role})`);
    } else {
      sheet.getRange(targetRow, 1, 1, 6).setValues([[cleanEmail, name, role, passcode, activeStr, existingLastLogin]]);
      if (activeStr === 'FALSE') revokeSessionsForEmail(cleanEmail);
      logActivity(actor, 'UPDATE_USER', '', cleanEmail, `อัปเดตสิทธิ์ ${name} (${role}, Active=${activeStr})`);
    }

    return getTeamUsers();
  } catch (e) {
    return { success: false, message: e.toString() };
  }
}

function deleteTeamUser(actor, targetEmail) {
  try {
    const cleanEmail = (targetEmail || '').toString().trim().toLowerCase();
    if (!cleanEmail) return { success: false, message: 'ไม่พบอีเมลที่ต้องการลบ' };
    if (cleanEmail === actor.email.toLowerCase()) {
      return { success: false, message: 'ไม่สามารถลบบัญชีของตัวเองที่กำลังใช้งานอยู่ได้' };
    }

    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ensureUsersSheet(ss);
    const data = sheet.getDataRange().getValues();
    for (let i = data.length - 1; i >= 1; i--) {
      let rEmail = data[i][0] ? data[i][0].toString().trim().toLowerCase() : '';
      if (rEmail === cleanEmail) {
        sheet.deleteRow(i + 1);
        revokeSessionsForEmail(cleanEmail);
        logActivity(actor, 'DELETE_USER', '', cleanEmail, 'ลบสิทธิ์ผู้ใช้งาน');
        break;
      }
    }
    return getTeamUsers();
  } catch (e) {
    return { success: false, message: e.toString() };
  }
}

function logActivity(actor, actionType, targetDate, subject, details) {
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    let sheet = ss.getSheetByName('Activity_Logs');
    if (!sheet) {
      sheet = ss.insertSheet('Activity_Logs');
      sheet.appendRow(['Timestamp', 'Actor_Email', 'Actor_Name', 'Action', 'Target_Date', 'Subject', 'Details']);
      sheet.getRange('A1:G1').setFontWeight('bold').setBackground('#f1f5f9');
    }
    sheet.appendRow([
      new Date(),
      actor ? actor.email : '',
      actor ? actor.name : '',
      actionType || '',
      targetDate || '',
      subject || '',
      details || ''
    ]);
  } catch (e) {}
}

function getActivityLogs(limit) {
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    let sheet = ss.getSheetByName('Activity_Logs');
    if (!sheet) return { success: true, logs: [] };
    const data = sheet.getDataRange().getValues();
    const tz = Session.getScriptTimeZone();
    const maxRows = Math.min(parseInt(limit) || 50, 200);
    let logs = [];
    for (let i = data.length - 1; i >= 1 && logs.length < maxRows; i--) {
      let ts = '';
      if (data[i][0] instanceof Date && !isNaN(data[i][0].getTime())) {
        ts = Utilities.formatDate(data[i][0], tz, 'yyyy-MM-dd HH:mm');
      } else if (data[i][0]) {
        ts = data[i][0].toString();
      }
      logs.push({
        timestamp: ts,
        email: data[i][1] ? data[i][1].toString() : '',
        name: data[i][2] ? data[i][2].toString() : '',
        action: data[i][3] ? data[i][3].toString() : '',
        targetDate: data[i][4] ? data[i][4].toString() : '',
        subject: data[i][5] ? data[i][5].toString() : '',
        details: data[i][6] ? data[i][6].toString() : ''
      });
    }
    return { success: true, logs: logs };
  } catch (e) {
    return { success: false, message: e.toString(), logs: [] };
  }
}

// ============================================================================
// 3. COLUMN MAPPING & UTILITY HELPERS
// ============================================================================

function getQueueColumnMap(data) {
  let map = { startRow: 1, cDate: 1, cProg: 2, cHost1: 3, cHost2: 4, cStatus: 5, cEventId: 6, cSync: 7, cNote: 8, cUpdatedBy: -1 };
  for (let i = 0; i < Math.min(data.length, 5); i++) {
    let rowStr = data[i].join('').toLowerCase();
    if (rowStr.includes('date') || rowStr.includes('program') || rowStr.includes('รายการ')) {
      map.startRow = i + 1;
      for (let j = 0; j < data[i].length; j++) {
        let h = data[i][j].toString().trim().toLowerCase();
        if (h === 'date' || h === 'วันที่') map.cDate = j;
        else if (h.includes('program') || h.includes('รายการ')) map.cProg = j;
        else if (h === 'host 1' || h.includes('พิธีกร 1')) map.cHost1 = j;
        else if (h === 'host 2' || h.includes('พิธีกร 2')) map.cHost2 = j;
        else if (h === 'status' || h.includes('สถานะ')) map.cStatus = j;
        else if (h.includes('event id')) map.cEventId = j;
        else if (h.includes('sync')) map.cSync = j;
        else if (h.includes('note') || h.includes('หมายเหตุ')) map.cNote = j;
        else if (h.includes('updated by') || h.includes('updated_by') || h.includes('ผู้แก้ไข')) map.cUpdatedBy = j;
      }
      break;
    }
  }
  return map;
}

function getHostProfileColumnMap(data) {
  let map = {
    cTimestamp: 0, cName: 1, cLastName: 2, cNick: 3, cBirth: 4, cAddress: 5,
    cPhone: 6, cFacebook: 7, cLine: 8, cEdu: 9, cWork: 10, cOrd: 11,
    cJoinDate: 12, cDept: 13, cReferrer: 14, cProgram: 15, cSex: 16,
    cStatus: 19, cAge: 20, cSeva: 21, cPhotoPkg: 22, cRoleStatus: 23
  };
  for (let i = 0; i < Math.min(data.length, 3); i++) {
    for (let j = 0; j < data[i].length; j++) {
      let h = data[i][j].toString().trim().toLowerCase();
      if (h === 'ชื่อ') map.cName = j;
      else if (h.includes('นามสกุล')) map.cLastName = j;
      else if (h.includes('ชื่อเล่น')) map.cNick = j;
      else if (h.includes('เกิด')) map.cBirth = j;
      else if (h.includes('ที่อยู่')) map.cAddress = j;
      else if (h.includes('เบอร์โทร') || h.includes('โทร')) map.cPhone = j;
      else if (h.includes('facebook')) map.cFacebook = j;
      else if (h.includes('line')) map.cLine = j;
      else if (h.includes('ศึกษา')) map.cEdu = j;
      else if (h.includes('ทำงาน')) map.cWork = j;
      else if (h.includes('อบรม') || h.includes('บวช')) map.cOrd = j;
      else if (h.includes('ปีที่เข้า') || h.includes('เริ่มรับบุญ')) map.cJoinDate = j;
      else if (h.includes('สังกัด')) map.cDept = j;
      else if (h.includes('ผู้แนะนำ')) map.cReferrer = j;
      else if (h.includes('รายการที่รับบุญ')) map.cProgram = j;
      else if (h === 'เพศ') map.cSex = j;
      else if (h === 'สถานะ') map.cStatus = j;
      else if (h === 'สถานภาพ') map.cRoleStatus = j;
    }
  }
  return map;
}

function parseSheetDate(val) {
  if (!val) return null;
  if (val instanceof Date && !isNaN(val.getTime())) return val;
  let str = val.toString().trim();
  if (str.includes('-')) {
    let p = str.split('T')[0].split('-');
    if (p.length === 3) {
      if (p[0].length === 4) return new Date(parseInt(p[0]), parseInt(p[1]) - 1, parseInt(p[2]));
      return new Date(parseInt(p[2]), parseInt(p[1]) - 1, parseInt(p[0]));
    }
  } else if (str.includes('/')) {
    let p = str.split('/');
    if (p.length === 3) return new Date(parseInt(p[2]), parseInt(p[1]) - 1, parseInt(p[0]));
  }
  let d = new Date(str);
  return isNaN(d.getTime()) ? null : d;
}

function calculateAge(birthVal) {
  let birthDate = parseSheetDate(birthVal);
  if (!birthDate) return '-';
  let today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  let m = today.getMonth() - birthDate.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) age--;
  return age >= 0 ? age : '-';
}

function formatThaiPhone(val) {
  if (!val) return '-';
  let str = val.toString().trim();
  if (str === '-' || str === '') return '-';
  let digits = str.replace(/[^0-9]/g, '');
  if (digits.length === 9 && /^[689]/.test(digits)) return '0' + digits;
  return str;
}

function normalizeDriveImageUrl(url) {
  if (!url) return '';
  let str = url.toString().trim();
  if (!str.startsWith('http')) return '';
  let fileId = '';
  let m1 = str.match(/\/d\/([a-zA-Z0-9_-]+)/);
  let m2 = str.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (m1) fileId = m1[1];
  else if (m2) fileId = m2[1];
  if (fileId) return 'https://lh3.googleusercontent.com/d/' + fileId + '=s600';
  return str;
}

function parsePhotoPkgJson(val) {
  if (!val) return null;
  let str = val.toString().trim();
  if (!str.startsWith('{') || !str.includes('photos')) return null;
  try {
    let pObj = JSON.parse(str);
    let photos = (pObj.photos || ['', '', '']).map(u => normalizeDriveImageUrl(u));
    while (photos.length < 3) photos.push('');
    let mainIndex = parseInt(pObj.mainIndex) || 0;
    let cover = normalizeDriveImageUrl(pObj.cover || photos[mainIndex] || photos.find(x => x) || '');
    return { photos: photos, mainIndex: mainIndex, cover: cover };
  } catch (e) {
    return null;
  }
}

function extractHostPhotosFromRow(rowArray) {
  let result = { photos: ['', '', ''], mainIndex: 0, cover: '' };

  // ตรวจคอลัมน์มาตรฐาน (index 22 / คอลัมน์ W) ก่อนเสมอ
  if (rowArray.length > 22) {
    let primary = parsePhotoPkgJson(rowArray[22]);
    if (primary) return primary;
  }

  for (let idx = rowArray.length - 1; idx >= 17; idx--) {
    let parsed = parsePhotoPkgJson(rowArray[idx]);
    if (parsed) return parsed;
  }

  let foundUrls = [];
  for (let idx = 17; idx < rowArray.length; idx++) {
    let val = rowArray[idx] ? rowArray[idx].toString().trim() : '';
    if (val.includes('http')) {
      let parts = val.split(/[\s,]+/);
      parts.forEach(p => {
        let norm = normalizeDriveImageUrl(p);
        if (norm && !foundUrls.includes(norm)) foundUrls.push(norm);
      });
    }
  }

  if (foundUrls.length > 0) {
    result.photos = [foundUrls[0] || '', foundUrls[1] || '', foundUrls[2] || ''];
    result.cover = foundUrls[0];
  }
  return result;
}

function getOrCreatePhotoFolder() {
  const folderName = 'MC_Profile_Photos';
  const folders = DriveApp.getFoldersByName(folderName);
  if (folders.hasNext()) return folders.next();
  const newFolder = DriveApp.createFolder(folderName);
  try {
    newFolder.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  } catch (e) {}
  return newFolder;
}

function savePhotoToDrive(base64Data, filename) {
  if (!base64Data || !base64Data.toString().startsWith('data:image')) return '';
  const folder = getOrCreatePhotoFolder();
  const parts = base64Data.split(',');
  const mimeMatch = parts[0].match(/:(.*?);/);
  const contentType = mimeMatch ? mimeMatch[1] : 'image/jpeg';
  const decodedBytes = Utilities.base64Decode(parts[1]);
  const blob = Utilities.newBlob(decodedBytes, contentType, filename);
  const file = folder.createFile(blob);
  try {
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  } catch (e) {}
  return 'https://lh3.googleusercontent.com/d/' + file.getId() + '=s600';
}

// ============================================================================
// 4. HOST DIRECTORY & PROFILES
// ============================================================================

function getQueueCountsMap(preloadedQueueData, preloadedCol) {
  let countMap = {};
  try {
    let data = preloadedQueueData;
    let col = preloadedCol;
    if (!data) {
      const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
      let sheet = ss.getSheetByName('Queue_Master') || ss.getSheets()[0];
      if (!sheet) return countMap;
      data = sheet.getDataRange().getValues();
      col = getQueueColumnMap(data);
    }

    for (let i = col.startRow; i < data.length; i++) {
      let h1 = data[i][col.cHost1] ? data[i][col.cHost1].toString().trim() : '';
      let h2 = data[i][col.cHost2] ? data[i][col.cHost2].toString().trim() : '';
      if (h1 && h1 !== '-' && h1 !== 'ไม่มีคิวพิธีกร') countMap[h1] = (countMap[h1] || 0) + 1;
      if (h2 && h2 !== '-' && h2 !== 'ไม่มีคิวพิธีกร') countMap[h2] = (countMap[h2] || 0) + 1;
    }
  } catch (e) {}
  return countMap;
}

function getHostList(preloadedQueueData, preloadedCol) {
  const queueCounts = getQueueCountsMap(preloadedQueueData, preloadedCol);
  let hostsList = [];

  try {
    const ssProfile = SpreadsheetApp.openById(HOST_PROFILE_SPREADSHEET_ID);
    let sheetProfile = ssProfile.getSheetByName('การตอบแบบฟอร์ม 1') || ssProfile.getSheets()[0];
    if (!sheetProfile) return [];

    const data = sheetProfile.getDataRange().getValues();
    const col = getHostProfileColumnMap(data);

    // นับชื่อจริงซ้ำเพื่อป้องกันการจับคู่จำนวนคิวผิดคน
    let firstNameCounts = {};
    for (let i = 1; i < data.length; i++) {
      let fn = data[i][col.cName] ? data[i][col.cName].toString().trim() : '';
      if (fn) firstNameCounts[fn] = (firstNameCounts[fn] || 0) + 1;
    }

    for (let i = 1; i < data.length; i++) {
      let fname = data[i][col.cName] ? data[i][col.cName].toString().trim() : '';
      let lname = data[i][col.cLastName] ? data[i][col.cLastName].toString().trim() : '';

      if (!fname || fname.includes('ชื่อ-นามสกุล') || fname.includes('MC(') || fname.includes('พิธีกร') || fname === 'ชื่อ') continue;

      let nick = data[i][col.cNick] ? data[i][col.cNick].toString().trim() : '';
      let fullName = fname + (lname ? ' ' + lname : '');
      let displayName = fullName + (nick ? ` (${nick})` : '');

      let rawStatus = data[i][col.cStatus] ? data[i][col.cStatus].toString().trim() : '';
      let status = (rawStatus === 'Rest' || rawStatus === 'Retire') ? rawStatus : 'Ready';
      let roleStatus = data[i][col.cRoleStatus] ? data[i][col.cRoleStatus].toString().trim() : '';

      let photoInfo = extractHostPhotosFromRow(data[i]);
      let isUniqueFirstName = firstNameCounts[fname] === 1;

      let qCount = 0;
      for (let k in queueCounts) {
        if (k === fullName || k === displayName || k.startsWith(fullName + ' ') || (isUniqueFirstName && k === fname)) {
          qCount += queueCounts[k];
        }
      }

      hostsList.push({
        rowIdx: i + 1,
        displayName: displayName,
        name: fullName,
        firstName: fname,
        lastName: lname,
        nickname: nick,
        phone: formatThaiPhone(data[i][col.cPhone]),
        line: data[i][col.cLine] ? formatThaiPhone(data[i][col.cLine]) : '-',
        sex: data[i][col.cSex] ? data[i][col.cSex].toString().trim() : '-',
        programDuty: data[i][col.cProgram] ? data[i][col.cProgram].toString().trim() : '-',
        age: calculateAge(data[i][col.cBirth]).toString(),
        education: data[i][col.cEdu] ? data[i][col.cEdu].toString().trim() : '',
        workExp: data[i][col.cWork] ? data[i][col.cWork].toString().trim() : '',
        ordination: data[i][col.cOrd] ? data[i][col.cOrd].toString().trim() : '',
        department: data[i][col.cDept] ? data[i][col.cDept].toString().trim() : '',
        address: data[i][col.cAddress] ? data[i][col.cAddress].toString().trim() : '',
        status: status,
        roleStatus: roleStatus,
        photoCover: photoInfo.cover,
        queueCount: qCount
      });
    }
  } catch (e) {}

  hostsList.sort((a, b) => b.queueCount - a.queueCount);
  return hostsList;
}

function updateHostStatus(rowIdx, newStatus, hostName, actor) {
  try {
    if (!rowIdx || !newStatus) return { success: false, message: 'ข้อมูลไม่ครบถ้วน' };
    const ss = SpreadsheetApp.openById(HOST_PROFILE_SPREADSHEET_ID);
    let sheet = ss.getSheetByName('การตอบแบบฟอร์ม 1') || ss.getSheets()[0];
    const data = sheet.getDataRange().getValues();
    const col = getHostProfileColumnMap(data);

    let rIdx = parseInt(rowIdx);
    // ตรวจสอบว่าแถวตรงกับชื่อเดิม (ป้องกัน row shift)
    if (hostName && rIdx > 1 && rIdx <= data.length) {
      let curFull = ((data[rIdx - 1][col.cName] || '') + (data[rIdx - 1][col.cLastName] ? ' ' + data[rIdx - 1][col.cLastName] : '')).toString().trim();
      if (curFull !== hostName.trim()) {
        let found = -1;
        for (let i = 1; i < data.length; i++) {
          let f = ((data[i][col.cName] || '') + (data[i][col.cLastName] ? ' ' + data[i][col.cLastName] : '')).toString().trim();
          if (f === hostName.trim()) { found = i + 1; break; }
        }
        if (found > 0) rIdx = found;
      }
    }

    sheet.getRange(1, col.cStatus + 1).setValue('สถานะ');
    sheet.getRange(rIdx, col.cStatus + 1).setValue(newStatus);
    logActivity(actor, 'UPDATE_HOST_STATUS', '', hostName || ('Row ' + rIdx), `เปลี่ยนสถานะเป็น ${newStatus}`);

    return { success: true, hosts: getHostList() };
  } catch (e) {
    return { success: false, message: e.toString() };
  }
}

function getHostDetail(rowIdx) {
  try {
    const ss = SpreadsheetApp.openById(HOST_PROFILE_SPREADSHEET_ID);
    let sheet = ss.getSheetByName('การตอบแบบฟอร์ม 1') || ss.getSheets()[0];
    const headerData = sheet.getRange(1, 1, Math.min(3, sheet.getLastRow()), Math.max(sheet.getLastColumn(), 24)).getValues();
    const col = getHostProfileColumnMap(headerData);
    let rowData = sheet.getRange(parseInt(rowIdx), 1, 1, Math.max(sheet.getLastColumn(), 24)).getValues()[0];

    function formatForInput(val) {
      let d = parseSheetDate(val);
      return d ? Utilities.formatDate(d, Session.getScriptTimeZone(), 'yyyy-MM-dd') : '';
    }

    let photoData = extractHostPhotosFromRow(rowData);
    let rawStatus = rowData[col.cStatus] ? rowData[col.cStatus].toString().trim() : '';
    let status = (rawStatus === 'Rest' || rawStatus === 'Retire') ? rawStatus : 'Ready';
    let roleStatus = rowData[col.cRoleStatus] ? rowData[col.cRoleStatus].toString().trim() : '';

    return {
      success: true,
      data: {
        rowIdx: parseInt(rowIdx),
        fname: rowData[col.cName] || '',
        lname: rowData[col.cLastName] || '',
        nick: rowData[col.cNick] || '',
        birthDate: formatForInput(rowData[col.cBirth]),
        address: rowData[col.cAddress] || '',
        phone: formatThaiPhone(rowData[col.cPhone]),
        facebook: rowData[col.cFacebook] || '',
        lineId: formatThaiPhone(rowData[col.cLine]),
        education: rowData[col.cEdu] || '',
        workExp: rowData[col.cWork] || '',
        ordination: rowData[col.cOrd] || '',
        joinDate: formatForInput(rowData[col.cJoinDate]),
        department: rowData[col.cDept] || '',
        referrer: rowData[col.cReferrer] || '',
        programs: rowData[col.cProgram] || '',
        sex: rowData[col.cSex] || 'ชาย',
        status: status,
        roleStatus: roleStatus,
        age: calculateAge(rowData[col.cBirth]),
        photos: photoData.photos,
        mainIndex: photoData.mainIndex,
        photoCover: photoData.cover
      }
    };
  } catch (e) {
    return { success: false, message: e.toString() };
  }
}

function addNewHostFull(formObj, actor) {
  try {
    if (!formObj || !formObj.fname) return { success: false, message: 'กรุณาระบุชื่อจริงของพิธีกร' };
    const ss = SpreadsheetApp.openById(HOST_PROFILE_SPREADSHEET_ID);
    let sheet = ss.getSheetByName('การตอบแบบฟอร์ม 1') || ss.getSheets()[0];
    const headerData = sheet.getRange(1, 1, Math.min(3, Math.max(sheet.getLastRow(), 1)), Math.max(sheet.getLastColumn(), 24)).getValues();
    const col = getHostProfileColumnMap(headerData);

    sheet.getRange(1, col.cStatus + 1).setValue('สถานะ');
    sheet.getRange(1, col.cRoleStatus + 1).setValue('สถานภาพ');

    let now = Utilities.formatDate(new Date(), 'Asia/Bangkok', 'd/M/yyyy, HH:mm:ss');
    let calculatedAge = calculateAge(formObj.birthDate);
    let calculatedSeva = calculateAge(formObj.joinDate);

    let uploadedUrls = ['', '', ''];
    if (formObj.photoFiles && formObj.photoFiles.length > 0) {
      for (let i = 0; i < 3; i++) {
        let p = formObj.photoFiles[i];
        if (p && p.startsWith('data:image')) uploadedUrls[i] = savePhotoToDrive(p, `${formObj.fname}_photo_${i + 1}.jpg`);
        else if (p && p.startsWith('http')) uploadedUrls[i] = normalizeDriveImageUrl(p);
      }
    }
    let mIdx = parseInt(formObj.mainPhotoIndex || 0);
    let photoPackage = JSON.stringify({
      photos: uploadedUrls,
      mainIndex: mIdx,
      cover: uploadedUrls[mIdx] || uploadedUrls.find(x => x) || ''
    });

    let cleanPhone = (formObj.phone && formObj.phone !== '-') ? "'" + formatThaiPhone(formObj.phone) : '-';
    let cleanLine = '-';
    if (formObj.lineId && formObj.lineId !== '-') {
      let formattedLine = formatThaiPhone(formObj.lineId);
      cleanLine = /^[0-9]+$/.test(formattedLine) ? "'" + formattedLine : formattedLine;
    }

    let maxCols = Math.max(sheet.getLastColumn(), 24, col.cRoleStatus + 1);
    let rowData = new Array(maxCols).fill('');
    rowData[col.cTimestamp] = now;
    rowData[col.cName] = formObj.fname.trim();
    rowData[col.cLastName] = formObj.lname ? formObj.lname.trim() : '';
    rowData[col.cNick] = formObj.nick ? formObj.nick.trim() : '';
    rowData[col.cBirth] = formObj.birthDate || '';
    rowData[col.cAddress] = formObj.address || '';
    rowData[col.cPhone] = cleanPhone;
    rowData[col.cFacebook] = formObj.facebook || '';
    rowData[col.cLine] = cleanLine;
    rowData[col.cEdu] = formObj.education || '';
    rowData[col.cWork] = formObj.workExp || '';
    rowData[col.cOrd] = formObj.ordination || '';
    rowData[col.cJoinDate] = formObj.joinDate || '';
    rowData[col.cDept] = formObj.department || '';
    rowData[col.cReferrer] = formObj.referrer || '';
    rowData[col.cProgram] = formObj.programs || '';
    rowData[col.cSex] = formObj.sex || '';
    rowData[col.cStatus] = formObj.status || 'Ready';
    rowData[col.cAge] = calculatedAge;
    rowData[col.cSeva] = calculatedSeva;
    rowData[col.cPhotoPkg] = photoPackage;
    rowData[col.cRoleStatus] = formObj.roleStatus || '';

    sheet.appendRow(rowData);
    let fullName = (formObj.fname.trim() + ' ' + (formObj.lname ? formObj.lname.trim() : '')).trim();
    logActivity(actor, 'ADD_HOST', '', fullName, 'ลงทะเบียนพิธีกรใหม่');

    return { success: true, message: `ลงทะเบียน "${fullName}" เรียบร้อยแล้ว`, hosts: getHostList() };
  } catch (e) {
    return { success: false, message: 'Error: ' + e.toString() };
  }
}

function updateHostData(rowIdx, formObj, actor) {
  try {
    if (!rowIdx || !formObj || !formObj.fname) return { success: false, message: 'ข้อมูลไม่ครบถ้วน' };
    const ss = SpreadsheetApp.openById(HOST_PROFILE_SPREADSHEET_ID);
    let sheet = ss.getSheetByName('การตอบแบบฟอร์ม 1') || ss.getSheets()[0];
    const lastCol = Math.max(sheet.getLastColumn(), 24);
    const headerData = sheet.getRange(1, 1, Math.min(3, sheet.getLastRow()), lastCol).getValues();
    const col = getHostProfileColumnMap(headerData);

    sheet.getRange(1, col.cStatus + 1).setValue('สถานะ');
    sheet.getRange(1, col.cRoleStatus + 1).setValue('สถานภาพ');

    let rIdx = parseInt(rowIdx);
    let rowValues = sheet.getRange(rIdx, 1, 1, lastCol).getValues()[0];

    let calculatedAge = calculateAge(formObj.birthDate);
    let calculatedSeva = calculateAge(formObj.joinDate);

    // รองรับทั้งอัปโหลดใหม่, คงรูปเดิม, และลบรูป (ค่าว่าง "")
    let currentPhotos = ['', '', ''];
    if (formObj.photoFiles && Array.isArray(formObj.photoFiles)) {
      for (let i = 0; i < 3; i++) {
        let p = formObj.photoFiles[i];
        if (p && p.startsWith('data:image')) {
          currentPhotos[i] = savePhotoToDrive(p, `${formObj.fname}_photo_${i + 1}.jpg`);
        } else if (p && p.startsWith('http')) {
          currentPhotos[i] = normalizeDriveImageUrl(p);
        } else {
          currentPhotos[i] = '';
        }
      }
    } else {
      let existingPhotoInfo = extractHostPhotosFromRow(rowValues);
      currentPhotos = existingPhotoInfo.photos || ['', '', ''];
    }

    let mIdx = parseInt(formObj.mainPhotoIndex || 0);
    let photoPackage = JSON.stringify({
      photos: currentPhotos,
      mainIndex: mIdx,
      cover: currentPhotos[mIdx] || currentPhotos.find(x => x) || ''
    });

    let cleanPhone = (formObj.phone && formObj.phone !== '-') ? "'" + formatThaiPhone(formObj.phone) : '-';
    let cleanLine = '-';
    if (formObj.lineId && formObj.lineId !== '-') {
      let formattedLine = formatThaiPhone(formObj.lineId);
      cleanLine = /^[0-9]+$/.test(formattedLine) ? "'" + formattedLine : formattedLine;
    }

    rowValues[col.cName] = formObj.fname.trim();
    rowValues[col.cLastName] = formObj.lname ? formObj.lname.trim() : '';
    rowValues[col.cNick] = formObj.nick ? formObj.nick.trim() : '';
    rowValues[col.cBirth] = formObj.birthDate || '';
    rowValues[col.cAddress] = formObj.address || '';
    rowValues[col.cPhone] = cleanPhone;
    rowValues[col.cFacebook] = formObj.facebook || '';
    rowValues[col.cLine] = cleanLine;
    rowValues[col.cEdu] = formObj.education || '';
    rowValues[col.cWork] = formObj.workExp || '';
    rowValues[col.cOrd] = formObj.ordination || '';
    rowValues[col.cJoinDate] = formObj.joinDate || '';
    rowValues[col.cDept] = formObj.department || '';
    rowValues[col.cReferrer] = formObj.referrer || '';
    rowValues[col.cProgram] = formObj.programs || '';
    rowValues[col.cSex] = formObj.sex || '';
    rowValues[col.cStatus] = formObj.status || 'Ready';
    rowValues[col.cAge] = calculatedAge;
    rowValues[col.cSeva] = calculatedSeva;
    rowValues[col.cPhotoPkg] = photoPackage;
    rowValues[col.cRoleStatus] = formObj.roleStatus || '';

    // Batch write แถวเดียว (แทนการเรียก setValue 21 ครั้ง)
    sheet.getRange(rIdx, 1, 1, rowValues.length).setValues([rowValues]);

    let fullName = (formObj.fname.trim() + ' ' + (formObj.lname ? formObj.lname.trim() : '')).trim();
    logActivity(actor, 'UPDATE_HOST', '', fullName, 'แก้ไขประวัติพิธีกร');

    return { success: true, message: `อัปเดตข้อมูล "${fullName}" เรียบร้อยแล้ว`, hosts: getHostList() };
  } catch (e) {
    return { success: false, message: 'Error: ' + e.toString() };
  }
}

// ============================================================================
// 5. EPISODES & GUESTS HISTORY
// ============================================================================

function getEpisodesGuestsList(preloadedSS) {
  let list = [];
  try {
    const ss = preloadedSS || SpreadsheetApp.openById(SPREADSHEET_ID);
    let sheet = ss.getSheetByName('Episodes_Guests');
    if (!sheet) return [];
    const data = sheet.getDataRange().getValues();
    const tz = Session.getScriptTimeZone();
    for (let i = 1; i < data.length; i++) {
      let d = parseSheetDate(data[i][0]);
      let dateStr = d ? Utilities.formatDate(d, tz, 'yyyy-MM-dd') : '';
      let prog = data[i][1] ? data[i][1].toString().trim() : '';
      let guest = data[i][2] ? data[i][2].toString().trim() : '';
      let episode = data[i][3] ? data[i][3].toString().trim() : '';
      let hosts = data[i][4] ? data[i][4].toString().trim() : '';
      let note = data[i][5] ? data[i][5].toString().trim() : '';
      if (guest || episode) {
        list.push({
          rowIdx: i + 1,
          date: dateStr,
          program: prog,
          guestName: guest,
          episodeTitle: episode,
          hosts: hosts,
          note: note
        });
      }
    }
  } catch (e) {}
  return list;
}

function recordEpisodeGuest(dateStr, programName, guestName, episodeTitle, host1, host2, note, oldDateStr, oldGuestName) {
  try {
    if (!guestName && !episodeTitle) return;
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    let sheet = ss.getSheetByName('Episodes_Guests');
    if (!sheet) {
      sheet = ss.insertSheet('Episodes_Guests');
      sheet.appendRow(['Date', 'Program', 'Guest_Name', 'Episode_Title', 'Hosts', 'Note', 'Updated_At']);
      sheet.getRange('A1:G1').setFontWeight('bold').setBackground('#f1f5f9');
    }

    const data = sheet.getDataRange().getValues();
    const tz = Session.getScriptTimeZone();
    let targetRow = -1;
    let searchDate = oldDateStr || dateStr;
    let searchGuest = (oldGuestName || guestName || '').trim();

    for (let i = 1; i < data.length; i++) {
      let d = parseSheetDate(data[i][0]);
      let rDate = d ? Utilities.formatDate(d, tz, 'yyyy-MM-dd') : '';
      let rProg = data[i][1] ? data[i][1].toString().trim() : '';
      let rGuest = data[i][2] ? data[i][2].toString().trim() : '';
      if (rDate === searchDate && rProg === programName && rGuest === searchGuest) {
        targetRow = i + 1;
        break;
      }
    }

    if (targetRow === -1) targetRow = sheet.getLastRow() + 1;
    let [yyyy, mm, dd] = dateStr.split('-');
    let dateObj = new Date(parseInt(yyyy), parseInt(mm) - 1, parseInt(dd));
    let hostsStr = [host1, host2].filter(x => x && x !== '-').join(', ');

    sheet.getRange(targetRow, 1, 1, 7).setValues([[
      dateObj,
      programName,
      (guestName || '').trim(),
      (episodeTitle || '').trim(),
      hostsStr,
      note || '',
      new Date()
    ]]);
  } catch (e) {}
}

function deleteEpisodeGuest(dateStr, programName, guestName) {
  try {
    const cleanGuest = (guestName || '').trim();
    if (!cleanGuest) return; // ป้องกันลบทุกตอนในวันเดียวกันหากไม่ระบุชื่อวิทยากร
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    let sheet = ss.getSheetByName('Episodes_Guests');
    if (!sheet) return;
    const data = sheet.getDataRange().getValues();
    const tz = Session.getScriptTimeZone();
    for (let i = data.length - 1; i >= 1; i--) {
      let d = parseSheetDate(data[i][0]);
      let rDate = d ? Utilities.formatDate(d, tz, 'yyyy-MM-dd') : '';
      let rProg = data[i][1] ? data[i][1].toString().trim() : '';
      let rGuest = data[i][2] ? data[i][2].toString().trim() : '';
      if (rDate === dateStr && rProg === programName && rGuest === cleanGuest) {
        sheet.deleteRow(i + 1);
        break;
      }
    }
  } catch (e) {}
}

// ============================================================================
// 6. QUEUE MANAGEMENT (FAST BATCH READ & SAFE WRITE)
// ============================================================================

function buildCalendarTimeMapForMonth(year, month) {
  let timeMap = {};
  const tz = Session.getScriptTimeZone();
  const start = new Date(year, month - 1, 1, 0, 0, 0);
  const end = new Date(year, month, 0, 23, 59, 59);

  [CALENDAR_ID_MAIN, CALENDAR_ID_SENTANG].forEach(calId => {
    try {
      const cal = CalendarApp.getCalendarById(calId);
      if (!cal) return;
      const events = cal.getEvents(start, end);
      for (let i = 0; i < events.length; i++) {
        let ev = events[i];
        timeMap[ev.getId()] = {
          start: Utilities.formatDate(ev.getStartTime(), tz, 'HH:mm'),
          end: Utilities.formatDate(ev.getEndTime(), tz, 'HH:mm')
        };
      }
    } catch (e) {}
  });
  return timeMap;
}

function matchGuestForRow(guestsHistory, dateKey, rowProgram) {
  let candidates = guestsHistory.filter(g => g.date === dateKey && rowProgram.includes(g.program));
  if (candidates.length === 0) return null;

  // 1. จับคู่จากชื่อวิทยากรที่ปรากฏอยู่ในชื่อรายการจริงก่อนเสมอ (ป้องกันสลับวิทยากรเมื่อวันเดียวกันมีหลายตอนและชื่อตอนเหมือนกัน)
  let byGuest = candidates.find(g => g.guestName && rowProgram.includes(g.guestName));
  if (byGuest) return byGuest;

  // 2. หากชื่อรายการมีชื่อวิทยากรระบุอยู่หลัง ":" แต่ไม่ตรงกับผู้สมัครใดเลย ห้ามดึงข้อมูลวิทยากรคนอื่นมาปน
  if (rowProgram.includes(' : ')) {
    let byEpOnly = candidates.find(g => !g.guestName && g.episodeTitle && rowProgram.includes(g.episodeTitle));
    return byEpOnly || null;
  }

  // 3. กรณีรายการไม่ได้ระบุชื่อวิทยากรไว้ในแถว Queue_Master
  if (candidates.length === 1) return candidates[0];
  let byEp = candidates.find(g => g.episodeTitle && rowProgram.includes(g.episodeTitle));
  return byEp || null;
}

// ดึงคิวทั้งเดือน (ทุกรายการ เพื่อให้ Frontend กรองได้ทันที 0ms และตรวจเวลาชนกันข้ามรายการได้ครบถ้วน)
function getMonthQueue(year, month, programFilter) {
  try {
    const y = parseInt(year);
    const m = parseInt(month);
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    let sheet = ss.getSheetByName('Queue_Master') || ss.getSheets()[0];
    const data = sheet.getDataRange().getValues();
    const col = getQueueColumnMap(data);
    const tz = Session.getScriptTimeZone();

    const guestsHistory = getEpisodesGuestsList(ss);
    // ดึง Event ปฏิทินทั้งเดือนแค่ 2 ครั้ง (แทนการยิงทีละ Event 40-60 ครั้ง!)
    const calTimeMap = buildCalendarTimeMapForMonth(y, m);

    let queueMap = {};
    let searchIndex = [];

    for (let i = col.startRow; i < data.length; i++) {
      let d = parseSheetDate(data[i][col.cDate]);
      if (!d) continue;

      let dateKey = Utilities.formatDate(d, tz, 'yyyy-MM-dd');
      let rowProgram = data[i][col.cProg] ? data[i][col.cProg].toString().trim() : '';
      if (!rowProgram) continue;

      let h1 = data[i][col.cHost1] ? data[i][col.cHost1].toString().trim() : '';
      let h2 = data[i][col.cHost2] ? data[i][col.cHost2].toString().trim() : '';
      let noteStr = data[i][col.cNote] ? data[i][col.cNote].toString().trim() : '';
      let updatedBy = (col.cUpdatedBy >= 0 && data[i][col.cUpdatedBy]) ? data[i][col.cUpdatedBy].toString().trim() : '';

      let matchedGuest = matchGuestForRow(guestsHistory, dateKey, rowProgram);
      let guestName = matchedGuest ? matchedGuest.guestName : '';
      let episodeTitle = matchedGuest ? matchedGuest.episodeTitle : '';

      searchIndex.push({
        rowIdx: i + 1,
        dateStr: dateKey,
        fullProgram: rowProgram,
        host1: h1,
        host2: h2,
        note: noteStr,
        guestName: guestName,
        episodeTitle: episodeTitle
      });

      if (d.getFullYear() === y && (d.getMonth() + 1) === m) {
        if (!queueMap[dateKey]) queueMap[dateKey] = [];

        let eventId = data[i][col.cEventId] ? data[i][col.cEventId].toString().trim() : '';
        let startTimeStr = '09:00';
        let endTimeStr = '11:00';
        let timeMatch = (rowProgram + ' ' + noteStr).match(/(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})/);
        if (timeMatch) {
          startTimeStr = timeMatch[1].padStart(5, '0');
          endTimeStr = timeMatch[2].padStart(5, '0');
        } else if (rowProgram.includes('บุปพเปตพลี')) {
          startTimeStr = '10:05'; endTimeStr = '12:30';
        } else if (rowProgram.includes('ถวายภัตตาหาร')) {
          startTimeStr = '10:30'; endTimeStr = '12:30';
        } else if (rowProgram.includes('เส้นทางบุญ')) {
          startTimeStr = '14:00'; endTimeStr = '16:00';
        }

        if (eventId && calTimeMap[eventId] && !rowProgram.includes('บุปพเปตพลี') && !rowProgram.includes('ถวายภัตตาหาร')) {
          startTimeStr = calTimeMap[eventId].start;
          endTimeStr = calTimeMap[eventId].end;
        }

        queueMap[dateKey].push({
          rowIdx: i + 1,
          fullProgram: rowProgram,
          host1: h1,
          host2: h2,
          note: noteStr,
          eventId: eventId,
          startTime: startTimeStr,
          endTime: endTimeStr,
          guestName: guestName,
          episodeTitle: episodeTitle,
          updatedBy: updatedBy
        });
      }
    }

    // ส่งข้อมูล Queue_Master ที่อ่านแล้วเข้า getHostList เพื่อไม่ต้องเปิดอ่านชีตซ้ำ 2 รอบ
    const hosts = getHostList(data, col);
    const progRes = getProgramsConfig(ss);
    const allSegMap = getAllProgramSegmentsMap(ss);

    return {
      success: true,
      queue: queueMap,
      hosts: hosts,
      guestsHistory: guestsHistory,
      searchIndex: searchIndex,
      programs: progRes.programs || getDefaultProgramsConfig(),
      programSegmentsMap: allSegMap,
      sentangSegments: allSegMap['เส้นทางบุญ'] || ['นานาสาระธรรม', 'บุญรอบโลก', 'สรุปงานบุญ']
    };
  } catch (err) {
    return { success: false, queue: {}, hosts: [], guestsHistory: [], searchIndex: [], message: err.toString(), error: err.toString() };
  }
}

function recordHostLog(dateStr, programName, host1, host2, note, eventId, actor) {
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    let logSheet = ss.getSheetByName('Host_Logs');
    if (!logSheet) {
      logSheet = ss.insertSheet('Host_Logs');
      logSheet.appendRow(['Timestamp', 'Date', 'Program', 'Host 1', 'Host 2', 'Note', 'Event ID', 'Updated_By']);
      logSheet.getRange('A1:H1').setFontWeight('bold');
    } else if (logSheet.getLastColumn() < 8 || !logSheet.getRange(1, 8).getValue()) {
      logSheet.getRange(1, 8).setValue('Updated_By').setFontWeight('bold');
    }

    const data = logSheet.getDataRange().getValues();
    const tz = Session.getScriptTimeZone();
    let targetRow = -1;
    for (let i = 1; i < data.length; i++) {
      let d = parseSheetDate(data[i][1]);
      let rowDate = d ? Utilities.formatDate(d, tz, 'yyyy-MM-dd') : '';
      let rowProg = data[i][2] ? data[i][2].toString().trim() : '';
      if (rowDate === dateStr && rowProg === programName) {
        targetRow = i + 1;
        break;
      }
    }

    if (targetRow === -1) targetRow = logSheet.getLastRow() + 1;
    let [yyyy, mm, dd] = dateStr.split('-');
    let dateObj = new Date(parseInt(yyyy), parseInt(mm) - 1, parseInt(dd));
    let actorLabel = actor ? `${actor.name} (${actor.email})` : '';

    logSheet.getRange(targetRow, 1, 1, 8).setValues([[
      new Date(),
      dateObj,
      programName,
      host1 || '',
      host2 || '',
      note || '',
      eventId || '',
      actorLabel
    ]]);
  } catch (e) {}
}

function deleteHostLog(dateStr, programName) {
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    let logSheet = ss.getSheetByName('Host_Logs');
    if (!logSheet) return;
    const data = logSheet.getDataRange().getValues();
    const tz = Session.getScriptTimeZone();
    for (let i = data.length - 1; i >= 1; i--) {
      let d = parseSheetDate(data[i][1]);
      let rowDate = d ? Utilities.formatDate(d, tz, 'yyyy-MM-dd') : '';
      let rowProg = data[i][2] ? data[i][2].toString().trim() : '';
      if (rowDate === dateStr && rowProg === programName) {
        logSheet.deleteRow(i + 1);
      }
    }
  } catch (e) {}
}

function findMatchingQueueRow(data, col, dateStr, rowIdx, oldEventId, oldProgramName) {
  const tz = Session.getScriptTimeZone();
  // 1. ตรวจ rowIdx ที่ส่งมาว่าตรงกับข้อมูลเดิมจริงหรือไม่
  if (rowIdx > col.startRow && rowIdx <= data.length) {
    let row = data[rowIdx - 1];
    let d = parseSheetDate(row[col.cDate]);
    let rDate = d ? Utilities.formatDate(d, tz, 'yyyy-MM-dd') : '';
    let rProg = row[col.cProg] ? row[col.cProg].toString().trim() : '';
    let rEv = row[col.cEventId] ? row[col.cEventId].toString().trim() : '';
    if (rDate === dateStr && ((oldEventId && rEv === oldEventId) || (oldProgramName && rProg === oldProgramName.trim()))) {
      return rowIdx;
    }
  }
  // 2. หากแถวเลื่อน (เช่น มีคนอื่นลบแถวด้านบน) ค้นหาด้วย eventId หรือ dateStr + oldProgramName
  for (let i = col.startRow; i < data.length; i++) {
    let row = data[i];
    let rEv = row[col.cEventId] ? row[col.cEventId].toString().trim() : '';
    if (oldEventId && rEv === oldEventId) return i + 1;
  }
  if (oldProgramName) {
    for (let i = col.startRow; i < data.length; i++) {
      let row = data[i];
      let d = parseSheetDate(row[col.cDate]);
      let rDate = d ? Utilities.formatDate(d, tz, 'yyyy-MM-dd') : '';
      let rProg = row[col.cProg] ? row[col.cProg].toString().trim() : '';
      if (rDate === dateStr && rProg === oldProgramName.trim()) return i + 1;
    }
  }
  return -1;
}

function saveUniversalQueue(payload, actor) {
  try {
    if (!payload) return { success: false, message: 'ไม่พบข้อมูลที่ส่งมา' };
    const {
      dateStr, categoryType, evtName, sesName, guestName, episodeTitle,
      sTime, eTime, host1, host2, details, editRowIdx, oldProgramName,
      oldGuestName, oldEventId, requestId
    } = payload;

    if (!dateStr || !categoryType) return { success: false, message: 'ข้อมูลไม่ครบถ้วน' };

    // 🛡️ ป้องกันการบันทึกซ้ำจากปุ่มกดเบิ้ลหรือ Network Retry (Idempotency Key)
    const cache = CacheService.getScriptCache();
    if (requestId) {
      const cached = cache.get('QREQ_' + requestId);
      if (cached) {
        return { success: true, duplicateBlocked: true, message: 'บันทึกคิวเรียบร้อยแล้ว' };
      }
    }

    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    let sheet = ss.getSheetByName('Queue_Master') || ss.getSheets()[0];
    const programsList = getProgramsConfig(ss).programs || getDefaultProgramsConfig();
    const progCfg = findProgramConfigByCategory(programsList, categoryType);
    const oldProgCfg = oldProgramName ? findProgramConfigByFullProgram(programsList, oldProgramName) : null;

    let targetCalId = (progCfg && progCfg.calendarTarget === 'sentang') || categoryType.includes('เส้นทางบุญ')
      ? CALENDAR_ID_SENTANG
      : CALENDAR_ID_MAIN;
    const calendar = CalendarApp.getCalendarById(targetCalId);
    const tz = Session.getScriptTimeZone();

    let [yyyy, mm, dd] = dateStr.split('-');
    let dateObj = new Date(parseInt(yyyy), parseInt(mm) - 1, parseInt(dd));
    let isSunday = (dateObj.getDay() === 0);

    let fullProgramName = '';
    let eventTitle = '';
    let startTime = null, endTime = null;
    let effectiveSTime = sTime || (progCfg ? progCfg.defaultStart : '14:00') || '14:00';
    let effectiveETime = eTime || (progCfg ? progCfg.defaultEnd : '16:00') || '16:00';
    let timeTag = (effectiveSTime && effectiveETime) ? ` ${effectiveSTime}-${effectiveETime}` : '';

    const formType = progCfg ? progCfg.formType : (
      categoryType === 'พิธีบุปพเปตพลี' || categoryType === 'พิธีถวายภัตตาหารเป็นสังฆทาน' ? 'fixed_time' :
      categoryType === 'เส้นทางบุญ' ? 'segments' :
      (categoryType === 'ผู้ออกแบบชีวิต' || categoryType === 'สู้ต่อไป') ? 'guest' :
      categoryType === 'บันทึกเทปอื่นๆ' ? 'tape_other' :
      categoryType === 'รายการพิเศษ' ? 'special' : 'general'
    );
    const broadcastMode = progCfg ? progCfg.broadcastMode : (
      categoryType === 'เส้นทางบุญ' ? 'sunday_live' :
      (formType === 'guest' || formType === 'tape_other') ? 'tape' : 'live'
    );
    const modeTag = broadcastMode === 'tape' ? '[เทป]' : (broadcastMode === 'sunday_live' ? (isSunday ? '[สด]' : '[เทป]') : '[สด]');

    if (formType === 'fixed_time') {
      effectiveSTime = (progCfg && progCfg.defaultStart) || (categoryType === 'พิธีบุปพเปตพลี' ? '10:05' : '10:30');
      effectiveETime = (progCfg && progCfg.defaultEnd) || '12:30';
      let [fsh, fsm] = effectiveSTime.split(':').map(Number);
      let [feh, fem] = effectiveETime.split(':').map(Number);
      startTime = new Date(parseInt(yyyy), parseInt(mm) - 1, parseInt(dd), fsh, fsm, 0);
      endTime = new Date(parseInt(yyyy), parseInt(mm) - 1, parseInt(dd), feh, fem, 0);
      if (categoryType === 'พิธีบุปพเปตพลี' || categoryType === 'พิธีถวายภัตตาหารเป็นสังฆทาน') {
        fullProgramName = categoryType;
        eventTitle = categoryType;
      } else {
        fullProgramName = `${modeTag} ${categoryType} ${effectiveSTime}-${effectiveETime}`;
        eventTitle = categoryType;
      }
    } else if (formType === 'segments') {
      let sub = evtName ? ` (${evtName.trim()})` : '';
      fullProgramName = `${modeTag} ${categoryType}${sub}${timeTag}`;
      eventTitle = `${categoryType}${sub}`;
    } else if (formType === 'guest') {
      let guestPart = guestName ? ` : ${guestName.trim()}` : '';
      let epPart = episodeTitle ? ` (${episodeTitle.trim()})` : '';
      fullProgramName = `${modeTag} ${categoryType}${guestPart}${epPart}${timeTag}`;
      eventTitle = `${modeTag === '[เทป]' ? 'บันทึกเทป ' : ''}${categoryType}${guestPart}${epPart}`;
    } else if (formType === 'tape_other') {
      let titleClean = evtName ? evtName.trim() : categoryType;
      let sesClean = sesName ? ` (${sesName.trim()})` : '';
      fullProgramName = `[เทป] ${titleClean}${sesClean}${timeTag}`;
      eventTitle = `[เทป] ${titleClean}${sesClean}`;
    } else if (formType === 'special') {
      let titleClean = evtName ? evtName.trim() : categoryType;
      let sesClean = sesName ? ` (${sesName.trim()})` : '';
      fullProgramName = `[พิเศษ] ${titleClean}${sesClean}${timeTag}`;
      eventTitle = `${titleClean}${sesName ? ' - ' + sesName.trim() : ''}`;
    } else {
      fullProgramName = `${modeTag} ${categoryType}${timeTag}`;
      eventTitle = categoryType;
    }

    if (!startTime) {
      let [sh, sm] = effectiveSTime.split(':');
      let [eh, em] = effectiveETime.split(':');
      startTime = new Date(parseInt(yyyy), parseInt(mm) - 1, parseInt(dd), parseInt(sh), parseInt(sm), 0);
      endTime = new Date(parseInt(yyyy), parseInt(mm) - 1, parseInt(dd), parseInt(eh), parseInt(em), 0);
    }

    let cleanH1 = (host1 || '').trim();
    let cleanH2 = (host2 || '').trim();
    let actorLabel = actor ? `${actor.name} (${actor.email})` : '';
    let hostDetails = '';
    if (!cleanH1 && !cleanH2) {
      hostDetails = 'หมายเหตุ: ' + (details || 'เปิดเทป');
    } else {
      hostDetails = `พิธีกร 1: ${cleanH1 || '-'}\nพิธีกร 2: ${cleanH2 || '-'}`;
      if (guestName) hostDetails += `\nแขกรับเชิญ: ${guestName.trim()}`;
      if (episodeTitle) hostDetails += `\nชื่อตอน: ${episodeTitle.trim()}`;
      if (details) hostDetails += `\nหมายเหตุ: ${details.trim()}`;
    }
    if (actorLabel) hostDetails += `\nบันทึกโดย: ${actorLabel}`;

    const data = sheet.getDataRange().getValues();
    const col = getQueueColumnMap(data);

    // ตรวจสอบคอลัมน์ Updated_By ใน Queue_Master (เพิ่มอัตโนมัติในคอลัมน์ถัดจาก Note หากยังไม่มี)
    if (col.cUpdatedBy < 0) {
      let headerRow = Math.max(1, col.startRow);
      let nextColIdx = Math.max(col.cNote + 1, data[headerRow - 1].length);
      col.cUpdatedBy = nextColIdx;
      sheet.getRange(headerRow, col.cUpdatedBy + 1).setValue('Updated_By').setFontWeight('bold');
    }

    let isEditMode = !!(editRowIdx && parseInt(editRowIdx) > 0);
    let targetRow = -1;
    let existingEventId = '';

    if (isEditMode) {
      targetRow = findMatchingQueueRow(data, col, dateStr, parseInt(editRowIdx), oldEventId, oldProgramName);
      if (targetRow === -1) {
        return { success: false, message: 'ไม่พบรายการเดิมที่ต้องการแก้ไข (อาจถูกลบโดยทีมงานท่านอื่นแล้ว)' };
      }
      existingEventId = data[targetRow - 1][col.cEventId] ? data[targetRow - 1][col.cEventId].toString().trim() : '';
    } else if (categoryType === 'พิธีบุปพเปตพลี' || categoryType === 'พิธีถวายภัตตาหารเป็นสังฆทาน') {
      for (let i = col.startRow; i < data.length; i++) {
        let d = parseSheetDate(data[i][col.cDate]);
        if (d) {
          let key = Utilities.formatDate(d, tz, 'yyyy-MM-dd');
          let rProg = data[i][col.cProg] ? data[i][col.cProg].toString().trim() : '';
          if (key === dateStr && rProg.includes(categoryType)) {
            targetRow = i + 1;
            existingEventId = data[i][col.cEventId] ? data[i][col.cEventId].toString().trim() : '';
            break;
          }
        }
      }
    } else {
      // 🛡️ ตรวจจับรายการซ้ำบน Server เมื่อเพิ่มรายการใหม่ (ป้องกันซ้ำ 2 รายการ 100%)
      for (let i = col.startRow; i < data.length; i++) {
        let d = parseSheetDate(data[i][col.cDate]);
        if (!d) continue;
        let key = Utilities.formatDate(d, tz, 'yyyy-MM-dd');
        if (key !== dateStr) continue;
        let rProg = data[i][col.cProg] ? data[i][col.cProg].toString().trim() : '';
        if (rProg === fullProgramName) {
          if (requestId) cache.put('QREQ_' + requestId, '1', 300);
          return {
            success: false,
            message: `มีรายการ "${fullProgramName}" ในวันที่ ${dateStr} อยู่แล้ว (ป้องกันการบันทึกซ้ำ)`
          };
        }
      }
    }

    let targetEvent = null;
    if (existingEventId) {
      let oldCalId = ((oldProgCfg && oldProgCfg.calendarTarget === 'sentang') || (oldProgramName && oldProgramName.includes('เส้นทางบุญ')))
        ? CALENDAR_ID_SENTANG
        : CALENDAR_ID_MAIN;
      if (isEditMode && oldProgramName && oldCalId !== targetCalId) {
        // ย้ายหมวดรายการข้ามปฏิทิน: ลบ Event จากปฏิทินเดิมก่อน แล้วค่อยสร้างใหม่ในปฏิทินปลายทาง
        try {
          let oldCal = CalendarApp.getCalendarById(oldCalId);
          let oldEv = oldCal ? oldCal.getEventById(existingEventId) : null;
          if (oldEv) oldEv.deleteEvent();
        } catch (e) {}
        existingEventId = '';
      } else if (calendar) {
        try {
          targetEvent = calendar.getEventById(existingEventId);
          if (targetEvent) {
            targetEvent.setTitle(eventTitle);
            targetEvent.setTime(startTime, endTime);
            targetEvent.setDescription(hostDetails);
          }
        } catch (e) { targetEvent = null; }
      }
    }

    if (!targetEvent && calendar && (categoryType === 'พิธีบุปพเปตพลี' || categoryType === 'พิธีถวายภัตตาหารเป็นสังฆทาน')) {
      let events = calendar.getEventsForDay(dateObj);
      for (let ev of events) {
        let t = ev.getTitle().trim();
        if (t.includes(categoryType) || (categoryType.includes('ถวายภัตตาหาร') && t.includes('ถวายสังฆทาน'))) {
          targetEvent = ev;
          targetEvent.setDescription(hostDetails);
          break;
        }
      }
    }

    if (!targetEvent && calendar) {
      targetEvent = calendar.createEvent(eventTitle, startTime, endTime, {
        location: 'สตูดิโอ',
        description: hostDetails
      });
    }

    let finalEventId = targetEvent ? targetEvent.getId() : '';
    if (targetRow === -1) targetRow = sheet.getLastRow() + 1;

    // Batch write 1 แถว (เร็วกว่า setValue ทีละเซลล์)
    let totalCols = Math.max(
      sheet.getLastColumn(),
      col.cDate + 1, col.cProg + 1, col.cHost1 + 1, col.cHost2 + 1,
      col.cStatus + 1, col.cEventId + 1, col.cSync + 1, col.cNote + 1, col.cUpdatedBy + 1
    );
    let rowArr = (targetRow <= data.length) ? data[targetRow - 1].slice() : [];
    while (rowArr.length < totalCols) rowArr.push('');

    rowArr[col.cDate] = dateObj;
    rowArr[col.cProg] = fullProgramName;
    rowArr[col.cHost1] = cleanH1;
    rowArr[col.cHost2] = cleanH2;
    rowArr[col.cStatus] = 'Confirm';
    rowArr[col.cEventId] = finalEventId;
    rowArr[col.cSync] = 'Synced Correctly';
    rowArr[col.cNote] = details || '';
    rowArr[col.cUpdatedBy] = actorLabel;

    sheet.getRange(targetRow, 1, 1, rowArr.length).setValues([rowArr]);

    if (formType === 'guest') {
      recordEpisodeGuest(dateStr, categoryType, guestName, episodeTitle, cleanH1, cleanH2, details, dateStr, oldGuestName);
    } else if (isEditMode && oldProgramName && oldGuestName && ((oldProgCfg && oldProgCfg.formType === 'guest') || oldProgramName.includes('ผู้ออกแบบชีวิต') || oldProgramName.includes('สู้ต่อไป'))) {
      let oldProgTag = oldProgCfg ? oldProgCfg.name : (oldProgramName.includes('สู้ต่อไป') ? 'สู้ต่อไป' : 'ผู้ออกแบบชีวิต');
      deleteEpisodeGuest(dateStr, oldProgTag, oldGuestName);
    }

    if (oldProgramName && oldProgramName.trim() !== fullProgramName) {
      deleteHostLog(dateStr, oldProgramName.trim());
    }
    recordHostLog(dateStr, fullProgramName, cleanH1, cleanH2, details, finalEventId, actor);

    logActivity(
      actor,
      isEditMode ? 'EDIT_QUEUE' : 'ADD_QUEUE',
      dateStr,
      fullProgramName,
      `พิธีกร: ${[cleanH1, cleanH2].filter(Boolean).join(', ') || 'เปิดเทป'}${details ? ' | ' + details : ''}`
    );

    if (requestId) cache.put('QREQ_' + requestId, '1', 300);

    return {
      success: true,
      message: isEditMode ? 'อัปเดตคิวและ Sync ปฏิทินเรียบร้อยแล้ว' : 'เพิ่มคิวและ Sync ปฏิทินเรียบร้อยแล้ว'
    };
  } catch (e) {
    return { success: false, message: 'บันทึกไม่สำเร็จ: ' + e.toString() };
  }
}

function deleteQueueByRow(dateStr, rowIdx, fullProgramName, guestName, eventId, actor) {
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    let sheet = ss.getSheetByName('Queue_Master') || ss.getSheets()[0];
    const data = sheet.getDataRange().getValues();
    const col = getQueueColumnMap(data);
    const programsList = getProgramsConfig(ss).programs || getDefaultProgramsConfig();

    let rIdx = findMatchingQueueRow(data, col, dateStr, parseInt(rowIdx), eventId, fullProgramName);
    if (rIdx > 0 && rIdx <= data.length) {
      let foundEventId = data[rIdx - 1][col.cEventId] ? data[rIdx - 1][col.cEventId].toString().trim() : '';
      let prog = data[rIdx - 1][col.cProg] ? data[rIdx - 1][col.cProg].toString().trim() : fullProgramName;
      let progCfg = findProgramConfigByFullProgram(programsList, prog);
      let targetCalId = ((progCfg && progCfg.calendarTarget === 'sentang') || prog.includes('เส้นทางบุญ'))
        ? CALENDAR_ID_SENTANG
        : CALENDAR_ID_MAIN;
      const calendar = CalendarApp.getCalendarById(targetCalId);

      if (foundEventId && calendar) {
        try {
          let ev = calendar.getEventById(foundEventId);
          if (ev) ev.deleteEvent();
        } catch (e) {}
      }
      sheet.deleteRow(rIdx);
      deleteHostLog(dateStr, prog);
      if (guestName && ((progCfg && progCfg.formType === 'guest') || prog.includes('ผู้ออกแบบชีวิต') || prog.includes('สู้ต่อไป'))) {
        let progTag = progCfg ? progCfg.name : (prog.includes('สู้ต่อไป') ? 'สู้ต่อไป' : 'ผู้ออกแบบชีวิต');
        deleteEpisodeGuest(dateStr, progTag, guestName);
      }

      logActivity(actor, 'DELETE_QUEUE', dateStr, prog, 'ลบคิวงานและลบ Event ในปฏิทิน');
      return { success: true, message: 'ลบรายการเรียบร้อยแล้ว' };
    }
    return { success: false, message: 'ไม่พบรายการที่ต้องการลบ (อาจถูกลบไปแล้ว)' };
  } catch (e) {
    return { success: false, message: 'ลบรายการไม่สำเร็จ: ' + e.toString() };
  }
}

function moveQueueDate(payload, actor) {
  try {
    if (!payload) return { success: false, message: 'ไม่พบข้อมูลที่ต้องการย้ายวัน' };
    const { fromDateStr, toDateStr, rowIdx, fullProgramName, eventId, guestName, startTime, endTime } = payload;
    if (!fromDateStr || !toDateStr) return { success: false, message: 'กรุณาระบุวันที่เดิมและวันที่ปลายทาง' };
    if (fromDateStr === toDateStr) return { success: false, message: 'วันที่ปลายทางเป็นวันเดิม' };

    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    let sheet = ss.getSheetByName('Queue_Master') || ss.getSheets()[0];
    const data = sheet.getDataRange().getValues();
    const col = getQueueColumnMap(data);
    const tz = Session.getScriptTimeZone();
    const programsList = getProgramsConfig(ss).programs || getDefaultProgramsConfig();

    let rIdx = findMatchingQueueRow(data, col, fromDateStr, parseInt(rowIdx), eventId, fullProgramName);
    if (rIdx <= 0 || rIdx > data.length) {
      return { success: false, message: 'ไม่พบรายการเดิม (อาจถูกแก้ไขหรือลบโดยทีมงานท่านอื่นแล้ว)' };
    }

    let rowArr = data[rIdx - 1].slice();
    let oldProg = rowArr[col.cProg] ? rowArr[col.cProg].toString().trim() : (fullProgramName || '');
    let foundEventId = rowArr[col.cEventId] ? rowArr[col.cEventId].toString().trim() : (eventId || '');
    let h1 = rowArr[col.cHost1] ? rowArr[col.cHost1].toString().trim() : '';
    let h2 = rowArr[col.cHost2] ? rowArr[col.cHost2].toString().trim() : '';
    let noteStr = rowArr[col.cNote] ? rowArr[col.cNote].toString().trim() : '';
    let progCfg = findProgramConfigByFullProgram(programsList, oldProg);

    let [toY, toM, toD] = toDateStr.split('-').map(Number);
    let newDateObj = new Date(toY, toM - 1, toD);

    // ปรับแท็ก [สด]/[เทป] อัตโนมัติสำหรับรายการที่เป็นโหมดสดเฉพาะวันอาทิตย์ (เช่น เส้นทางบุญ)
    let newProg = oldProg;
    if ((progCfg && progCfg.broadcastMode === 'sunday_live') || oldProg.includes('เส้นทางบุญ')) {
      let isSunday = (newDateObj.getDay() === 0);
      newProg = oldProg.replace(/^\[(สด|เทป)\]\s*/, (isSunday ? '[สด] ' : '[เทป] '));
    }

    // ป้องกันการย้ายไปซ้ำกับรายการชื่อเดียวกันในวันปลายทาง
    for (let i = col.startRow; i < data.length; i++) {
      if (i + 1 === rIdx) continue;
      let d = parseSheetDate(data[i][col.cDate]);
      if (!d) continue;
      let key = Utilities.formatDate(d, tz, 'yyyy-MM-dd');
      if (key === toDateStr) {
        let p = data[i][col.cProg] ? data[i][col.cProg].toString().trim() : '';
        if (p === newProg) {
          return { success: false, message: `มีรายการ "${newProg}" ในวันที่ปลายทางอยู่แล้ว` };
        }
      }
    }

    // ย้าย Event ใน Google Calendar ด้วยเวลาเดิมเป๊ะ
    let targetCalId = ((progCfg && progCfg.calendarTarget === 'sentang') || newProg.includes('เส้นทางบุญ'))
      ? CALENDAR_ID_SENTANG
      : CALENDAR_ID_MAIN;
    const calendar = CalendarApp.getCalendarById(targetCalId);
    if (foundEventId && calendar) {
      try {
        let ev = calendar.getEventById(foundEventId);
        if (ev) {
          let oldStart = ev.getStartTime();
          let oldEnd = ev.getEndTime();
          let newStart = new Date(toY, toM - 1, toD, oldStart.getHours(), oldStart.getMinutes(), 0);
          let newEnd = new Date(toY, toM - 1, toD, oldEnd.getHours(), oldEnd.getMinutes(), 0);
          ev.setTime(newStart, newEnd);
        }
      } catch (e) {}
    }

    if (col.cUpdatedBy < 0) {
      let headerRow = Math.max(1, col.startRow);
      let nextColIdx = Math.max(col.cNote + 1, data[headerRow - 1].length);
      col.cUpdatedBy = nextColIdx;
      sheet.getRange(headerRow, col.cUpdatedBy + 1).setValue('Updated_By').setFontWeight('bold');
    }

    let totalCols = Math.max(sheet.getLastColumn(), col.cUpdatedBy + 1);
    while (rowArr.length < totalCols) rowArr.push('');
    let actorLabel = actor ? `${actor.name} (${actor.email})` : '';

    rowArr[col.cDate] = newDateObj;
    rowArr[col.cProg] = newProg;
    rowArr[col.cSync] = 'Synced Correctly';
    rowArr[col.cUpdatedBy] = actorLabel;

    sheet.getRange(rIdx, 1, 1, rowArr.length).setValues([rowArr]);

    // อัปเดต Host_Logs และ Episodes_Guests
    deleteHostLog(fromDateStr, oldProg);
    recordHostLog(toDateStr, newProg, h1, h2, noteStr, foundEventId, actor);

    if (guestName && ((progCfg && progCfg.formType === 'guest') || oldProg.includes('ผู้ออกแบบชีวิต') || oldProg.includes('สู้ต่อไป'))) {
      let progTag = progCfg ? progCfg.name : (oldProg.includes('สู้ต่อไป') ? 'สู้ต่อไป' : 'ผู้ออกแบบชีวิต');
      let guests = getEpisodesGuestsList(ss);
      let matched = guests.find(g => g.date === fromDateStr && g.program === progTag && g.guestName === guestName);
      recordEpisodeGuest(
        toDateStr, progTag, guestName,
        matched ? matched.episodeTitle : '',
        h1, h2, noteStr, fromDateStr, guestName
      );
    }

    logActivity(actor, 'MOVE_QUEUE', toDateStr, newProg, `ย้ายวันจาก ${fromDateStr} → ${toDateStr}`);
    return { success: true, message: `ย้ายคิวไปวันที่ ${toDateStr} และ Sync ปฏิทินเรียบร้อยแล้ว` };
  } catch (e) {
    return { success: false, message: 'ย้ายวันไม่สำเร็จ: ' + e.toString() };
  }
}

// ============================================================================
// 7. DYNAMIC PROGRAMS CONFIG & SUB-SEGMENTS SETTINGS (Admin Only)
// ============================================================================

function getDefaultProgramsConfig() {
  return [
    { id: 'buppha', name: 'พิธีบุปพเปตพลี', shortName: 'พิธีบุปพเปตพลี', colorKey: 'fuchsia', broadcastMode: 'live', formType: 'fixed_time', defaultStart: '10:05', defaultEnd: '12:30', calendarTarget: 'main', active: true, order: 1 },
    { id: 'food', name: 'พิธีถวายภัตตาหารเป็นสังฆทาน', shortName: 'ถวายภัตตาหารฯ', colorKey: 'blue', broadcastMode: 'live', formType: 'fixed_time', defaultStart: '10:30', defaultEnd: '12:30', calendarTarget: 'main', active: true, order: 2 },
    { id: 'sentang', name: 'เส้นทางบุญ', shortName: 'เส้นทางบุญ', colorKey: 'emerald', broadcastMode: 'sunday_live', formType: 'segments', defaultStart: '14:00', defaultEnd: '16:00', calendarTarget: 'sentang', active: true, order: 3 },
    { id: 'design', name: 'ผู้ออกแบบชีวิต', shortName: 'ผู้ออกแบบชีวิต', colorKey: 'orange', broadcastMode: 'tape', formType: 'guest', defaultStart: '14:00', defaultEnd: '16:00', calendarTarget: 'main', active: true, order: 4 },
    { id: 'fight', name: 'สู้ต่อไป', shortName: 'สู้ต่อไป', colorKey: 'red', broadcastMode: 'tape', formType: 'guest', defaultStart: '14:00', defaultEnd: '16:00', calendarTarget: 'main', active: true, order: 5 },
    { id: 'tape_other', name: 'บันทึกเทปอื่นๆ', shortName: 'บันทึกเทปอื่นๆ', colorKey: 'slate', broadcastMode: 'tape', formType: 'tape_other', defaultStart: '14:00', defaultEnd: '16:00', calendarTarget: 'main', active: true, order: 6 },
    { id: 'special', name: 'รายการพิเศษ', shortName: 'รายการพิเศษ', colorKey: 'amber', broadcastMode: 'live', formType: 'special', defaultStart: '09:00', defaultEnd: '11:30', calendarTarget: 'main', active: true, order: 7 }
  ];
}

function formatSheetTimeHHMM(val, fallback) {
  if (val === undefined || val === null || val === '') return fallback || '14:00';
  if (val instanceof Date && !isNaN(val.getTime())) {
    return Utilities.formatDate(val, Session.getScriptTimeZone(), 'HH:mm');
  }
  const str = val.toString().trim();
  const exact = str.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if (exact) {
    return exact[1].padStart(2, '0') + ':' + exact[2];
  }
  const embedded = str.match(/\b(\d{1,2}):(\d{2}):\d{2}\b/);
  if (embedded) {
    return embedded[1].padStart(2, '0') + ':' + embedded[2];
  }
  return fallback || '14:00';
}

function ensureProgramsSheet(ss) {
  let sheet = ss.getSheetByName('Programs_Config');
  if (!sheet) {
    sheet = ss.insertSheet('Programs_Config');
    sheet.appendRow([
      'ID', 'Name', 'Short_Name', 'Color_Key', 'Broadcast_Mode', 'Form_Type',
      'Default_Start', 'Default_End', 'Calendar_Target', 'Active', 'Sort_Order', 'Updated_By'
    ]);
    sheet.getRange('A1:L1').setFontWeight('bold').setBackground('#e0e7ff');
    const defaults = getDefaultProgramsConfig();
    const rows = defaults.map(p => [
      p.id, p.name, p.shortName, p.colorKey, p.broadcastMode, p.formType,
      p.defaultStart, p.defaultEnd, p.calendarTarget, p.active ? 'TRUE' : 'FALSE', p.order, 'System'
    ]);
    sheet.getRange(2, 7, rows.length, 2).setNumberFormat('@');
    sheet.getRange(2, 1, rows.length, 12).setValues(rows);
  }
  return sheet;
}

function getProgramsConfig(preloadedSS) {
  try {
    const ss = preloadedSS || SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ensureProgramsSheet(ss);
    const data = sheet.getDataRange().getValues();
    const list = [];
    for (let i = 1; i < data.length; i++) {
      let id = data[i][0] ? data[i][0].toString().trim() : '';
      let name = data[i][1] ? data[i][1].toString().trim() : '';
      if (!name) continue;
      list.push({
        id: id || ('prog_' + i),
        name: name,
        shortName: (data[i][2] ? data[i][2].toString().trim() : '') || name,
        colorKey: (data[i][3] ? data[i][3].toString().trim() : '') || 'blue',
        broadcastMode: (data[i][4] ? data[i][4].toString().trim() : '') || 'live',
        formType: (data[i][5] ? data[i][5].toString().trim() : '') || 'general',
        defaultStart: formatSheetTimeHHMM(data[i][6], '14:00'),
        defaultEnd: formatSheetTimeHHMM(data[i][7], '16:00'),
        calendarTarget: (data[i][8] ? data[i][8].toString().trim() : '') || 'main',
        active: isRowActive(data[i][9]),
        order: parseInt(data[i][10], 10) || i
      });
    }
    list.sort((a, b) => a.order - b.order);
    return {
      success: true,
      programs: list.length > 0 ? list : getDefaultProgramsConfig()
    };
  } catch (e) {
    return { success: false, message: e.toString(), programs: getDefaultProgramsConfig() };
  }
}

function saveProgramsConfig(actor, programsList) {
  try {
    if (!Array.isArray(programsList) || programsList.length === 0) {
      return { success: false, message: 'ต้องมีรายการอย่างน้อย 1 รายการ' };
    }
    const validColors = ['fuchsia', 'blue', 'emerald', 'orange', 'red', 'slate', 'amber', 'indigo', 'teal', 'pink'];
    const validModes = ['live', 'tape', 'sunday_live'];
    const validForms = ['general', 'fixed_time', 'guest', 'segments', 'tape_other', 'special'];
    const cleanList = [];
    const seenNames = {};

    programsList.forEach((p, idx) => {
      if (!p) return;
      let name = (p.name || '').toString().trim();
      if (!name || name === 'รวมทุกรายการ') return;
      let nameKey = name.toLowerCase();
      if (seenNames[nameKey]) return;
      seenNames[nameKey] = true;

      let id = (p.id || '').toString().trim() || ('prog_' + Date.now() + '_' + idx);
      let shortName = (p.shortName || '').toString().trim() || name;
      let colorKey = validColors.indexOf(p.colorKey) >= 0 ? p.colorKey : 'blue';
      let broadcastMode = validModes.indexOf(p.broadcastMode) >= 0 ? p.broadcastMode : 'live';
      let formType = validForms.indexOf(p.formType) >= 0 ? p.formType : 'general';
      let defaultStart = (p.defaultStart || '14:00').toString().trim();
      let defaultEnd = (p.defaultEnd || '16:00').toString().trim();
      let calendarTarget = p.calendarTarget === 'sentang' ? 'sentang' : 'main';
      let active = p.active !== false;

      cleanList.push({
        id: id,
        name: name,
        shortName: shortName,
        colorKey: colorKey,
        broadcastMode: broadcastMode,
        formType: formType,
        defaultStart: defaultStart,
        defaultEnd: defaultEnd,
        calendarTarget: calendarTarget,
        active: active,
        order: idx + 1
      });
    });

    if (cleanList.filter(p => p.active).length === 0) {
      return { success: false, message: 'ต้องเปิดใช้งานอย่างน้อย 1 รายการ' };
    }

    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ensureProgramsSheet(ss);
    const actorLabel = actor ? `${actor.name} (${actor.email})` : '';
    const rows = cleanList.map(p => [
      p.id, p.name, p.shortName, p.colorKey, p.broadcastMode, p.formType,
      p.defaultStart, p.defaultEnd, p.calendarTarget, p.active ? 'TRUE' : 'FALSE', p.order, actorLabel
    ]);

    if (sheet.getLastRow() > 1) {
      sheet.getRange(2, 1, sheet.getLastRow() - 1, 12).clearContent();
    }
    sheet.getRange(2, 7, rows.length, 2).setNumberFormat('@');
    sheet.getRange(2, 1, rows.length, 12).setValues(rows);

    logActivity(
      actor,
      'UPDATE_PROGRAMS',
      '',
      'ตั้งค่ารายการ (Programs)',
      `ทั้งหมด ${cleanList.length} รายการ (เปิดใช้งาน ${cleanList.filter(p => p.active).length})`
    );

    return {
      success: true,
      message: 'บันทึกการตั้งค่ารายการเรียบร้อยแล้ว',
      programs: cleanList
    };
  } catch (e) {
    return { success: false, message: 'บันทึกไม่สำเร็จ: ' + e.toString() };
  }
}

function findProgramConfigByCategory(programsList, categoryType) {
  if (!categoryType || !Array.isArray(programsList)) return null;
  const clean = categoryType.toString().trim();
  let exact = programsList.find(p => p.name === clean || p.id === clean);
  if (exact) return exact;
  return programsList.find(p => clean.includes(p.name)) || null;
}

function findProgramConfigByFullProgram(programsList, fullProgram) {
  if (!fullProgram || !Array.isArray(programsList)) return null;
  const full = fullProgram.toString().trim();
  const core = full
    .replace(/^\[(พิเศษ|เทป|สด)\]\s*/, '')
    .replace(/\s*\d{1,2}:\d{2}\s*-\s*\d{1,2}:\d{2}$/, '')
    .trim();
  let baseTitle = core;
  if (core.includes(' : ')) baseTitle = core.split(' : ')[0].trim();
  else {
    let m = core.match(/^(.*?)\s*\((.*)\)$/);
    if (m && m[1]) baseTitle = m[1].trim();
  }

  const specific = programsList
    .filter(p => p.formType !== 'tape_other' && p.formType !== 'special')
    .slice()
    .sort((a, b) => b.name.length - a.name.length);

  for (let i = 0; i < specific.length; i++) {
    let p = specific[i];
    if (baseTitle === p.name || core === p.name || core.startsWith(p.name + ' ') || core.startsWith(p.name + '(') || core.startsWith(p.name + ':')) {
      return p;
    }
  }
  if (full.includes('บุปพเปตพลี')) return programsList.find(p => p.id === 'buppha' || p.name.includes('บุปพเปตพลี')) || null;
  if (full.includes('ถวายภัตตาหาร')) return programsList.find(p => p.id === 'food' || p.name.includes('ถวายภัตตาหาร')) || null;
  if (full.includes('เส้นทางบุญ')) return programsList.find(p => p.id === 'sentang' || p.name.includes('เส้นทางบุญ')) || null;
  if (full.startsWith('[พิเศษ]')) return programsList.find(p => p.formType === 'special' || p.id === 'special') || null;
  if (full.startsWith('[เทป]')) return programsList.find(p => p.formType === 'tape_other' || p.id === 'tape_other') || null;
  return null;
}

function ensureProgramSettingsSheet(ss) {
  let sheet = ss.getSheetByName('Program_Settings');
  if (!sheet) {
    sheet = ss.insertSheet('Program_Settings');
    sheet.appendRow(['Program', 'Segment_Name', 'Active', 'Sort_Order', 'Updated_By']);
    sheet.getRange('A1:E1').setFontWeight('bold').setBackground('#e0e7ff');
    sheet.getRange(2, 1, 3, 5).setValues([
      ['เส้นทางบุญ', 'นานาสาระธรรม', 'TRUE', 1, 'System'],
      ['เส้นทางบุญ', 'บุญรอบโลก', 'TRUE', 2, 'System'],
      ['เส้นทางบุญ', 'สรุปงานบุญ', 'TRUE', 3, 'System']
    ]);
  }
  return sheet;
}

function getAllProgramSegmentsMap(preloadedSS) {
  const map = {};
  try {
    const ss = preloadedSS || SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ensureProgramSettingsSheet(ss);
    const data = sheet.getDataRange().getValues();
    const grouped = {};
    for (let i = 1; i < data.length; i++) {
      let prog = (data[i][0] ? data[i][0].toString().trim() : '') || 'เส้นทางบุญ';
      let name = data[i][1] ? data[i][1].toString().trim() : '';
      if (!name) continue;
      if (!isRowActive(data[i][2])) continue;
      if (!grouped[prog]) grouped[prog] = [];
      grouped[prog].push({ name: name, order: parseInt(data[i][3], 10) || i });
    }
    for (let prog in grouped) {
      grouped[prog].sort((a, b) => a.order - b.order);
      map[prog] = grouped[prog].map(x => x.name);
    }
  } catch (e) {}
  if (!map['เส้นทางบุญ'] || map['เส้นทางบุญ'].length === 0) {
    map['เส้นทางบุญ'] = ['นานาสาระธรรม', 'บุญรอบโลก', 'สรุปงานบุญ'];
  }
  return map;
}

function getProgramSegments(preloadedSS, programName) {
  const targetProg = (programName || 'เส้นทางบุญ').toString().trim();
  const fallback = targetProg === 'เส้นทางบุญ' ? ['นานาสาระธรรม', 'บุญรอบโลก', 'สรุปงานบุญ'] : [];
  try {
    const ss = preloadedSS || SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ensureProgramSettingsSheet(ss);
    const data = sheet.getDataRange().getValues();
    let segments = [];
    for (let i = 1; i < data.length; i++) {
      let prog = (data[i][0] ? data[i][0].toString().trim() : '') || 'เส้นทางบุญ';
      let name = data[i][1] ? data[i][1].toString().trim() : '';
      if (!name || prog !== targetProg) continue;
      segments.push({
        name: name,
        active: isRowActive(data[i][2]),
        order: parseInt(data[i][3], 10) || i
      });
    }
    segments.sort((a, b) => a.order - b.order);
    const activeNames = segments.filter(s => s.active).map(s => s.name);
    return {
      success: true,
      programName: targetProg,
      segments: segments,
      activeNames: activeNames.length > 0 ? activeNames : fallback
    };
  } catch (e) {
    return {
      success: false,
      programName: targetProg,
      message: e.toString(),
      segments: [],
      activeNames: fallback
    };
  }
}

function saveProgramSegments(actor, segmentsList, programName) {
  try {
    const targetProg = (programName || 'เส้นทางบุญ').toString().trim();
    if (!Array.isArray(segmentsList)) {
      return { success: false, message: 'รูปแบบข้อมูลช่วงรายการไม่ถูกต้อง' };
    }
    const cleanList = [];
    const seen = {};
    segmentsList.forEach((item, idx) => {
      let name = item && item.name ? item.name.toString().trim() : '';
      if (!name || name === 'อื่นๆ') return;
      let key = name.toLowerCase();
      if (seen[key]) return;
      seen[key] = true;
      cleanList.push({
        name: name,
        active: item.active !== false,
        order: idx + 1
      });
    });

    if (cleanList.filter(s => s.active).length === 0) {
      return { success: false, message: 'ต้องเปิดใช้งานช่วงรายการอย่างน้อย 1 รายการ' };
    }

    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ensureProgramSettingsSheet(ss);
    const actorLabel = actor ? `${actor.name} (${actor.email})` : '';

    const existing = sheet.getDataRange().getValues();
    let otherRows = [];
    for (let i = 1; i < existing.length; i++) {
      let prog = (existing[i][0] ? existing[i][0].toString().trim() : '') || 'เส้นทางบุญ';
      if (prog !== targetProg && existing[i][1]) {
        otherRows.push(existing[i].slice(0, 5));
      }
    }

    const newRows = otherRows.concat(
      cleanList.map(s => [targetProg, s.name, s.active ? 'TRUE' : 'FALSE', s.order, actorLabel])
    );

    if (sheet.getLastRow() > 1) {
      sheet.getRange(2, 1, sheet.getLastRow() - 1, 5).clearContent();
    }
    if (newRows.length > 0) {
      sheet.getRange(2, 1, newRows.length, 5).setValues(newRows);
    }

    logActivity(
      actor,
      'UPDATE_SEGMENTS',
      '',
      `ตั้งค่าช่วงรายการ ${targetProg}`,
      cleanList.filter(s => s.active).map(s => s.name).join(', ')
    );

    return {
      success: true,
      programName: targetProg,
      message: 'บันทึกการตั้งค่าช่วงรายการเรียบร้อยแล้ว',
      segments: cleanList,
      activeNames: cleanList.filter(s => s.active).map(s => s.name)
    };
  } catch (e) {
    return { success: false, message: 'บันทึกไม่สำเร็จ: ' + e.toString() };
  }
}
