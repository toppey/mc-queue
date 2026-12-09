// ============================================================================
// MC Queue — Frontend Application (v2.0)
// ============================================================================

const GAS_API_URL = 'https://script.google.com/macros/s/AKfycbyztx_I2CR18LZc-wLs5thTSXDOsUJ0PikKyHWN7FYOG9iHIkeb9YtGEzpc6pKZ7K92tg/exec';

const STORAGE_TOKEN_KEY = 'mc_queue_session_token_v2';
const STORAGE_USER_KEY = 'mc_queue_session_user_v2';

const NO_PHOTO_SVG = 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300">' +
  '<rect width="300" height="300" fill="#f1f5f9"/>' +
  '<circle cx="150" cy="115" r="46" fill="#cbd5e1"/>' +
  '<path d="M68 260c0-46 37-82 82-82s82 36 82 82" fill="#cbd5e1"/>' +
  '</svg>'
);

const MONTHS_TH = [
  'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
  'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
];
const MONTHS_TH_SHORT = [
  'ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.',
  'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'
];
const DAYS_TH = ['วันอาทิตย์', 'วันจันทร์', 'วันอังคาร', 'วันพุธ', 'วันพฤหัสบดี', 'วันศุกร์', 'วันเสาร์'];
const DAYS_TH_SHORT = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'];
const STANDARD_ROLE_STATUSES = ['อุบาสก', 'อุบาสิกา', 'อาสาสมัคร', 'ศาสนูปถัมภ์'];
const DEFAULT_SENTANG_SEGMENTS = ['นานาสาระธรรม', 'บุญรอบโลก', 'สรุปงานบุญ'];

const PROGRAM_COLOR_PRESETS = [
  { key: 'fuchsia', label: 'ม่วงบานเย็น', dot: '#d946ef', cls: 'prog-color-fuchsia' },
  { key: 'blue',    label: 'ฟ้าสดใส',    dot: '#3b82f6', cls: 'prog-color-blue' },
  { key: 'emerald', label: 'เขียวมรกต',  dot: '#10b981', cls: 'prog-color-emerald' },
  { key: 'orange',  label: 'ส้มพีช',     dot: '#f97316', cls: 'prog-color-orange' },
  { key: 'red',     label: 'แดงกุหลาบ',  dot: '#ef4444', cls: 'prog-color-red' },
  { key: 'slate',   label: 'เทาสเลต',    dot: '#64748b', cls: 'prog-color-slate' },
  { key: 'amber',   label: 'เหลืองอำพัน', dot: '#f59e0b', cls: 'prog-color-amber' },
  { key: 'indigo',  label: 'น้ำเงินคราม', dot: '#6366f1', cls: 'prog-color-indigo' },
  { key: 'teal',    label: 'เขียวมินต์',  dot: '#14b8a6', cls: 'prog-color-teal' },
  { key: 'pink',    label: 'ชมพูอ่อน',   dot: '#ec4899', cls: 'prog-color-pink' }
];

const DEFAULT_PROGRAMS_CONFIG = [
  { id: 'buppha',     name: 'พิธีบุปพเปตพลี',                 shortName: 'พิธีบุปพเปตพลี',  colorKey: 'fuchsia', broadcastMode: 'live',        formType: 'fixed_time', defaultStart: '10:05', defaultEnd: '12:30', calendarTarget: 'main',    active: true, order: 1 },
  { id: 'food',       name: 'พิธีถวายภัตตาหารเป็นสังฆทาน',    shortName: 'ถวายภัตตาหารฯ',  colorKey: 'blue',    broadcastMode: 'live',        formType: 'fixed_time', defaultStart: '10:30', defaultEnd: '12:30', calendarTarget: 'main',    active: true, order: 2 },
  { id: 'sentang',    name: 'เส้นทางบุญ',                     shortName: 'เส้นทางบุญ',      colorKey: 'emerald', broadcastMode: 'sunday_live', formType: 'segments',   defaultStart: '14:00', defaultEnd: '16:00', calendarTarget: 'sentang', active: true, order: 3 },
  { id: 'design',     name: 'ผู้ออกแบบชีวิต',                 shortName: 'ผู้ออกแบบชีวิต',  colorKey: 'orange',  broadcastMode: 'tape',        formType: 'guest',      defaultStart: '14:00', defaultEnd: '16:00', calendarTarget: 'main',    active: true, order: 4 },
  { id: 'fight',      name: 'สู้ต่อไป',                      shortName: 'สู้ต่อไป',       colorKey: 'red',     broadcastMode: 'tape',        formType: 'guest',      defaultStart: '14:00', defaultEnd: '16:00', calendarTarget: 'main',    active: true, order: 5 },
  { id: 'tape_other', name: 'บันทึกเทปอื่นๆ',                 shortName: 'บันทึกเทปอื่นๆ',  colorKey: 'slate',   broadcastMode: 'tape',        formType: 'tape_other', defaultStart: '14:00', defaultEnd: '16:00', calendarTarget: 'main',    active: true, order: 6 },
  { id: 'special',    name: 'รายการพิเศษ',                    shortName: 'รายการพิเศษ',     colorKey: 'amber',   broadcastMode: 'live',        formType: 'special',    defaultStart: '09:00', defaultEnd: '11:30', calendarTarget: 'main',    active: true, order: 7 }
];

// Application State
let currentUser = null;
let currentSessionToken = '';
let allMonthData = {};       // คิวทั้งหมดในเดือนที่โหลด (ทุกรายการ)
let filteredMonthData = {};  // คิวที่ผ่านตัวกรองรายการปัจจุบัน
let renderedItemsLookup = {}; // แผนที่ itemKey -> item object (ป้องกัน inline JSON ใน onclick)
let hostOptions = [];
let guestsHistory = [];
let allSearchIndex = [];
let programsConfig = DEFAULT_PROGRAMS_CONFIG.map(p => ({ ...p }));
let programSegmentsMap = { 'เส้นทางบุญ': [...DEFAULT_SENTANG_SEGMENTS] };
let sentangSegments = [...DEFAULT_SENTANG_SEGMENTS];
let programsDraft = [];
let segmentsDraft = [];
let activeSegmentsProgramName = 'เส้นทางบุญ';
let returnToQaAfterSettings = false;
let tempBase64Photos = ['', '', ''];
let currentProfileIndex = -1;
let pendingHighlightDate = '';
let activeDirStatusFilter = 'ALL';
let isSubmittingQueue = false;
let isSubmittingHost = false;
let toastTimer = null;
let pendingConfirmCallback = null;
let teamUsersCache = [];
let mainCalViewMode = (function () {
  try { return localStorage.getItem('mc_queue_cal_view_mode') === 'mini' ? 'mini' : 'default'; } catch (e) { return 'default'; }
})();
let mainMiniSelectedDate = '';

// Modal & Cropper Instances
let qaModal, queueDetailModal, moveDateModal, directoryModal, addHostModal, viewProfileModal, smartFinderModal;
let cropModalInstance = null, activityLogModal, teamUsersModal, programSettingsModal, confirmModal;
let cropperInstance = null;
let currentCropSlotIdx = 0;

// Thai Month Picker, Detail Popup & Drag-and-Drop State
let popoverYear = new Date().getFullYear();
let activeDetailContext = null; // { dateStr, itemKey, item }
let activeMoveContext = null;   // { fromDateStr, item }
let activeDragContext = null;   // { fromDateStr, itemKey }
let isMovingQueue = false;
let touchDragState = {
  timer: null,
  active: false,
  justDragged: false,
  fromDateStr: '',
  itemKey: '',
  startX: 0,
  startY: 0,
  ghostEl: null,
  currentTargetEl: null
};

// ============================================================================
// 1. UTILITIES & SECURITY HELPERS
// ============================================================================

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function generateRequestId() {
  if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
  return 'req_' + Date.now() + '_' + Math.random().toString(36).slice(2, 10);
}

function showToast(text, type = 'success') {
  const toastEl = document.getElementById('copyToast');
  const iconEl = document.getElementById('copyToastIcon');
  const textEl = document.getElementById('copyToastText');

  toastEl.classList.remove('toast-error', 'toast-warning', 'toast-info', 'show');
  if (type === 'error') {
    toastEl.classList.add('toast-error');
    iconEl.className = 'bi bi-x-circle-fill text-white fs-5';
  } else if (type === 'warning') {
    toastEl.classList.add('toast-warning');
    iconEl.className = 'bi bi-exclamation-triangle-fill text-warning fs-5';
  } else if (type === 'info') {
    toastEl.classList.add('toast-info');
    iconEl.className = 'bi bi-info-circle-fill text-white fs-5';
  } else {
    iconEl.className = 'bi bi-check-circle-fill text-success fs-5';
  }

  textEl.innerText = text;
  void toastEl.offsetWidth;
  toastEl.classList.add('show');

  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.classList.remove('show');
  }, type === 'error' ? 4000 : 2800);
}

function openConfirmDialog(title, message, actionText, onConfirm) {
  document.getElementById('confirmModalTitle').innerText = title;
  document.getElementById('confirmModalMessage').innerText = message;
  const btn = document.getElementById('confirmModalActionBtn');
  btn.innerText = actionText || 'ยืนยัน';
  pendingConfirmCallback = onConfirm;
  confirmModal.show();
}

function cleanTelHref(phoneStr) {
  if (!phoneStr || phoneStr === '-') return '#';
  let digits = phoneStr.toString().replace(/[^0-9+]/g, '');
  if (digits.length === 9 && /^[689]/.test(digits)) digits = '0' + digits;
  return 'tel:' + digits;
}

function formatDisplayPhone(phoneStr) {
  if (!phoneStr || phoneStr === '-') return '-';
  let str = phoneStr.toString().trim();
  let digits = str.replace(/[^0-9]/g, '');
  if (digits.length === 9 && /^[689]/.test(digits)) return '0' + digits;
  return str;
}

function formatThaiShortDate(dateStr) {
  if (!dateStr || !dateStr.includes('-')) return dateStr || '-';
  let [yyyy, mm, dd] = dateStr.split('-').map(Number);
  return `${dd} ${MONTHS_TH_SHORT[mm - 1]} ${yyyy + 543}`;
}

function formatThaiFullDate(dateStr) {
  if (!dateStr || !dateStr.includes('-')) return dateStr || '-';
  let [yyyy, mm, dd] = dateStr.split('-').map(Number);
  let dObj = new Date(yyyy, mm - 1, dd);
  return `${DAYS_TH[dObj.getDay()]}ที่ ${dd} ${MONTHS_TH[mm - 1]} ${yyyy + 543}`;
}

// ============================================================================
// 1.5 THAI LUNAR CALENDAR (วันพระ — ปฏิทินจันทรคติไทย อธิกมาส/อธิกวาร พ.ศ. 2567-2575)
// ============================================================================

const THAI_LUNAR_YEAR_TYPES = {
  // 0 = ปกติ (354 วัน), 1 = อธิกวาร (355 วัน, เดือน 7 มี 30 วัน), 2 = อธิกมาส (384 วัน, เดือน 8 สองหน)
  2567: 0,
  2568: 1,
  2569: 2,
  2570: 0,
  2571: 0,
  2572: 2,
  2573: 1,
  2574: 0,
  2575: 2
};

let thaiWanPhraMapCache = null;

function buildThaiWanPhraMap() {
  if (thaiWanPhraMapCache) return thaiWanPhraMapCache;

  function getYearMonths(ytype) {
    const months = [];
    for (let m = 1; m <= 12; m++) {
      if (m === 7 && ytype === 1) {
        months.push({ label: '7', days: 30, num: 7, isSecondEight: false });
      } else if (m === 8 && ytype === 2) {
        months.push({ label: '8/1', days: 30, num: 8, isSecondEight: false });
        months.push({ label: '8/2', days: 30, num: 8, isSecondEight: true });
      } else {
        months.push({ label: String(m), days: (m % 2 === 1 ? 29 : 30), num: m, isSecondEight: false });
      }
    }
    return months;
  }

  function addUtcDays(utcMs, days) {
    return utcMs + days * 86400000;
  }

  function utcMsToDateStr(utcMs) {
    const d = new Date(utcMs);
    return d.getUTCFullYear() + '-' +
      String(d.getUTCMonth() + 1).padStart(2, '0') + '-' +
      String(d.getUTCDate()).padStart(2, '0');
  }

  const years = Object.keys(THAI_LUNAR_YEAR_TYPES).map(Number).sort((a, b) => a - b);
  const minBe = years[0];
  const maxBe = years[years.length - 1];

  // Anchor ที่ยืนยันตามปฏิทินหลวง: ขึ้น 1 ค่ำ เดือน 1 พ.ศ. 2569 = 21 พ.ย. 2568 (2025-11-21)
  const anchorBe = 2569;
  const anchorMs = Date.UTC(2025, 10, 21);
  const starts = { [anchorBe]: anchorMs };

  let curMs = anchorMs;
  for (let be = anchorBe; be < maxBe; be++) {
    const totalDays = getYearMonths(THAI_LUNAR_YEAR_TYPES[be]).reduce((s, x) => s + x.days, 0);
    curMs = addUtcDays(curMs, totalDays);
    starts[be + 1] = curMs;
  }
  curMs = anchorMs;
  for (let be = anchorBe - 1; be >= minBe; be--) {
    const totalDays = getYearMonths(THAI_LUNAR_YEAR_TYPES[be]).reduce((s, x) => s + x.days, 0);
    curMs = addUtcDays(curMs, -totalDays);
    starts[be] = curMs;
  }

  const map = {};
  years.forEach(be => {
    const ytype = THAI_LUNAR_YEAR_TYPES[be];
    let dayMs = starts[be];
    getYearMonths(ytype).forEach(mObj => {
      for (let dInM = 1; dInM <= mObj.days; dInM++) {
        const isWaxing = dInM <= 15;
        const phaseDay = isWaxing ? dInM : dInM - 15;
        const isWanPhra = (isWaxing && (phaseDay === 8 || phaseDay === 15)) ||
          (!isWaxing && (phaseDay === 8 || dInM === mObj.days));

        if (isWanPhra) {
          const shortPhase = `${isWaxing ? 'ขึ้น' : 'แรม'} ${phaseDay} ค่ำ`;
          let holiday = '';
          if (isWaxing && phaseDay === 15) {
            if ((ytype === 2 && mObj.num === 4) || (ytype !== 2 && mObj.num === 3)) holiday = 'วันมาฆบูชา';
            else if ((ytype === 2 && mObj.num === 7) || (ytype !== 2 && mObj.num === 6)) holiday = 'วันวิสาขบูชา';
            else if ((ytype === 2 && mObj.isSecondEight) || (ytype !== 2 && mObj.num === 8)) holiday = 'วันอาสาฬหบูชา';
            else if (mObj.num === 11) holiday = 'วันออกพรรษา';
          }
          map[utcMsToDateStr(dayMs)] = {
            shortPhase,
            fullText: `${shortPhase} เดือน ${mObj.label}`,
            holiday,
            isFullMoon: isWaxing && phaseDay === 15
          };
        }
        dayMs = addUtcDays(dayMs, 1);
      }
    });
  });

  thaiWanPhraMapCache = map;
  return map;
}

function getThaiWanPhraInfo(dateStr) {
  if (!dateStr) return null;
  const map = buildThaiWanPhraMap();
  return map[dateStr] || null;
}

function formatThaiFullDateWithWanPhra(dateStr) {
  const base = formatThaiFullDate(dateStr);
  const wp = getThaiWanPhraInfo(dateStr);
  if (!wp) return base;
  return `${base} • วันพระ (${wp.holiday ? wp.holiday + ' ' : ''}${wp.shortPhase})`;
}

function timeToMinutes(tStr) {
  if (!tStr) return 0;
  let [h, m] = tStr.split(':').map(Number);
  return (h * 60) + (m || 0);
}

function isViewerRole() {
  return currentUser && (currentUser.role === 'Viewer' || currentUser.role === 'MC');
}

// ============================================================================
// 2. API CLIENT & AUTHENTICATION
// ============================================================================

function getStoredToken() {
  if (currentSessionToken) return currentSessionToken;
  try {
    return sessionStorage.getItem(STORAGE_TOKEN_KEY) || localStorage.getItem(STORAGE_TOKEN_KEY) || '';
  } catch (e) {
    return '';
  }
}

function saveSession(token, user) {
  currentSessionToken = token;
  currentUser = user;
  try {
    sessionStorage.setItem(STORAGE_TOKEN_KEY, token);
    sessionStorage.setItem(STORAGE_USER_KEY, JSON.stringify(user));
    localStorage.setItem(STORAGE_TOKEN_KEY, token);
    localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(user));
  } catch (e) {}
}

function clearSession() {
  currentSessionToken = '';
  currentUser = null;
  try {
    sessionStorage.removeItem(STORAGE_TOKEN_KEY);
    sessionStorage.removeItem(STORAGE_USER_KEY);
    localStorage.removeItem(STORAGE_TOKEN_KEY);
    localStorage.removeItem(STORAGE_USER_KEY);
  } catch (e) {}
}

const IS_LOCAL_HOST =
  window.location.hostname === 'localhost' ||
  window.location.hostname === '127.0.0.1' ||
  window.location.hostname.endsWith('.local') ||
  /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[0-1])\.)/.test(window.location.hostname);

const IS_LOCAL_DEMO =
  IS_LOCAL_HOST &&
  (window.location.port === '8088' || new URLSearchParams(window.location.search).get('demo') === '1');

function createLocalDemoBackend() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const todayDay = Math.min(now.getDate(), 28);
  const d1 = `${y}-${m}-${todayDay === 2 ? '04' : '02'}`;
  const d2 = `${y}-${m}-05`;
  const d3 = `${y}-${m}-${String(todayDay).padStart(2, '0')}`;
  const d4 = `${y}-${m}-12`;
  const d5 = `${y}-${m}-18`;

  let nextRowId = 100;
  let demoUsers = [
    { rowIdx: 2, email: 'top@dmc.tv', name: 'Top', role: 'Admin', hasPasscode: false, active: true, lastLogin: `${y}-${m}-03 09:00` },
    { rowIdx: 3, email: 'team@dmc.tv', name: 'ทีมจัดคิว', role: 'Editor', hasPasscode: false, active: true, lastLogin: `${y}-${m}-02 15:20` },
    { rowIdx: 4, email: 'viewer@dmc.tv', name: 'ผู้ชมตาราง', role: 'Viewer', hasPasscode: false, active: true, lastLogin: '' }
  ];
  let demoHosts = [
    { rowIdx: 2, displayName: 'วิทยา ทองแดง (จอร์จ)', name: 'วิทยา ทองแดง', firstName: 'วิทยา', lastName: 'ทองแดง', nickname: 'จอร์จ', phone: '0812345678', line: 'george_mc', sex: 'ชาย', programDuty: 'เส้นทางบุญ, พิธีถวายภัตตาหาร', age: '38', education: 'วท.บ. ม.เกษตรศาสตร์', workExp: 'พิธีกรและสื่อสารองค์กร', ordination: 'ธรรมทายาทรุ่น 22', department: 'สำนักสื่อ DMC', address: 'ปทุมธานี', status: 'Ready', roleStatus: 'อุบาสก', photoCover: '', queueCount: 24, birthDate: '1988-05-12', joinDate: '2016-01-10', facebook: 'George MC', referrer: 'กัลฯ สมชาย', photos: ['', '', ''], mainIndex: 0 },
    { rowIdx: 3, displayName: 'สุภาพร ใจดี (แพรว)', name: 'สุภาพร ใจดี', firstName: 'สุภาพร', lastName: 'ใจดี', nickname: 'แพรว', phone: '0898765432', line: 'praew_dmc', sex: 'หญิง', programDuty: 'ผู้ออกแบบชีวิต, สู้ต่อไป', age: '34', education: 'นิเทศศาสตร์ จุฬาฯ', workExp: 'ผู้ประกาศข่าว', ordination: 'อบรมอุบาสิกาแก้ว', department: 'ฝ่ายรายการ', address: 'กรุงเทพมหานคร', status: 'Ready', roleStatus: 'อุบาสิกา', photoCover: '', queueCount: 19, birthDate: '1992-08-20', joinDate: '2018-04-01', facebook: 'Praew Supaporn', referrer: 'กัลฯ มานี', photos: ['', '', ''], mainIndex: 0 },
    { rowIdx: 4, displayName: 'ธนากร รุ่งเรือง (ต้น)', name: 'ธนากร รุ่งเรือง', firstName: 'ธนากร', lastName: 'รุ่งเรือง', nickname: 'ต้น', phone: '0865554321', line: 'ton_mc', sex: 'ชาย', programDuty: 'พิธีบุปพเปตพลี', age: '42', education: 'บริหารธุรกิจ มธ.', workExp: 'วิทยากรอิสระ', ordination: 'ธรรมทายาทรุ่น 18', department: 'อาสาสมัคร', address: 'นนทบุรี', status: 'Rest', roleStatus: 'อาสาสมัคร', photoCover: '', queueCount: 11, birthDate: '1984-02-14', joinDate: '2015-06-15', facebook: 'Ton Thanakorn', referrer: '-', photos: ['', '', ''], mainIndex: 0 }
  ];
  const d3DateObj = new Date(y, now.getMonth(), todayDay);
  const d3SentangTag = d3DateObj.getDay() === 0 ? '[สด]' : '[เทป]';
  const d3SentangNote = d3DateObj.getDay() === 0 ? 'ออกอากาศสด' : 'บันทึกเทปสตูดิโอ';
  let demoQueue = {
    [d1]: [
      { rowIdx: 10, fullProgram: 'พิธีบุปพเปตพลี', host1: 'วิทยา ทองแดง', host2: 'สุภาพร ใจดี', note: '', eventId: 'ev10', startTime: '10:05', endTime: '12:30', guestName: '', episodeTitle: '', updatedBy: 'Top (top@dmc.tv)' },
      { rowIdx: 11, fullProgram: '[เทป] ผู้ออกแบบชีวิต : ดร.สมหมาย ใจบุญ (พลังแห่งการให้) 14:00-16:00', host1: 'สุภาพร ใจดี', host2: '', note: 'สตูดิโอ 1', eventId: 'ev11', startTime: '14:00', endTime: '16:00', guestName: 'ดร.สมหมาย ใจบุญ', episodeTitle: 'พลังแห่งการให้', updatedBy: 'Top (top@dmc.tv)' }
    ],
    [d2]: [
      { rowIdx: 12, fullProgram: 'พิธีถวายภัตตาหารเป็นสังฆทาน', host1: 'วิทยา ทองแดง', host2: '', note: '', eventId: 'ev12', startTime: '10:30', endTime: '12:30', guestName: '', episodeTitle: '', updatedBy: 'ทีมจัดคิว (team@dmc.tv)' }
    ],
    [d3]: [
      { rowIdx: 13, fullProgram: `${d3SentangTag} เส้นทางบุญ (นานาสาระธรรม) 14:00-16:00`, host1: 'วิทยา ทองแดง', host2: 'สุภาพร ใจดี', note: d3SentangNote, eventId: 'ev13', startTime: '14:00', endTime: '16:00', guestName: '', episodeTitle: '', updatedBy: 'Top (top@dmc.tv)' }
    ],
    [d4]: [
      { rowIdx: 14, fullProgram: '[เทป] สู้ต่อไป : คุณมานะ พากเพียร (ก้าวข้ามวิกฤต) 13:30-15:30', host1: 'สุภาพร ใจดี', host2: '', note: '', eventId: 'ev14', startTime: '13:30', endTime: '15:30', guestName: 'คุณมานะ พากเพียร', episodeTitle: 'ก้าวข้ามวิกฤต', updatedBy: 'Top (top@dmc.tv)' }
    ],
    [d5]: [
      { rowIdx: 15, fullProgram: '[พิเศษ] งานบุญใหญ่ประจำเดือน (ช่วงเช้า) 09:00-11:30', host1: 'วิทยา ทองแดง', host2: 'สุภาพร ใจดี', note: 'เตรียมชุดสุภาพ', eventId: 'ev15', startTime: '09:00', endTime: '11:30', guestName: '', episodeTitle: '', updatedBy: 'Top (top@dmc.tv)' }
    ]
  };
  let demoPrograms = DEFAULT_PROGRAMS_CONFIG.map(p => ({ ...p }));
  let demoSegmentsByProgram = {
    'เส้นทางบุญ': [
      { name: 'นานาสาระธรรม', active: true, order: 1 },
      { name: 'บุญรอบโลก', active: true, order: 2 },
      { name: 'สรุปงานบุญ', active: true, order: 3 }
    ]
  };
  let demoLogs = [
    { timestamp: `${d3} 09:15`, email: 'top@dmc.tv', name: 'Top', action: 'ADD_QUEUE', targetDate: d3, subject: '[สด] เส้นทางบุญ (นานาสาระธรรม) 14:00-16:00', details: 'พิธีกร: วิทยา ทองแดง, สุภาพร ใจดี' },
    { timestamp: `${d2} 14:30`, email: 'team@dmc.tv', name: 'ทีมจัดคิว', action: 'EDIT_QUEUE', targetDate: d2, subject: 'พิธีถวายภัตตาหารเป็นสังฆทาน', details: 'พิธีกร: วิทยา ทองแดง' }
  ];

  function buildSearchIndex() {
    const out = [];
    for (const dateStr in demoQueue) {
      demoQueue[dateStr].forEach(it => out.push({ ...it, dateStr }));
    }
    return out;
  }

  return async function mockGasApi(action, params = {}) {
    await new Promise(r => setTimeout(r, 160));
    if (action === 'loginWithEmail') {
      const email = (params.email || '').trim().toLowerCase();
      if (!email || !email.includes('@')) return { success: false, message: 'กรุณากรอกอีเมลให้ถูกต้อง' };
      const found = demoUsers.find(u => u.email === email) || { email, name: email.split('@')[0], role: 'Admin' };
      return { success: true, token: 'DEMO_TOKEN_' + Date.now(), user: { email: found.email, name: found.name, role: found.role } };
    }
    if (action === 'logout') return { success: true };
    if (action === 'getMonthQueue') {
      const segMap = {};
      for (const k in demoSegmentsByProgram) {
        segMap[k] = demoSegmentsByProgram[k].filter(s => s.active).map(s => s.name);
      }
      return {
        success: true,
        queue: JSON.parse(JSON.stringify(demoQueue)),
        hosts: JSON.parse(JSON.stringify(demoHosts)),
        guestsHistory: [
          { date: d1, program: 'ผู้ออกแบบชีวิต', guestName: 'ดร.สมหมาย ใจบุญ', episodeTitle: 'พลังแห่งการให้', hosts: 'สุภาพร ใจดี' },
          { date: d4, program: 'สู้ต่อไป', guestName: 'คุณมานะ พากเพียร', episodeTitle: 'ก้าวข้ามวิกฤต', hosts: 'สุภาพร ใจดี' }
        ],
        searchIndex: buildSearchIndex(),
        programs: JSON.parse(JSON.stringify(demoPrograms)),
        programSegmentsMap: segMap,
        sentangSegments: segMap['เส้นทางบุญ'] || [...DEFAULT_SENTANG_SEGMENTS]
      };
    }
    if (action === 'getProgramsConfig') {
      return { success: true, programs: JSON.parse(JSON.stringify(demoPrograms)) };
    }
    if (action === 'saveProgramsConfig') {
      demoPrograms = (params.programs || []).map((p, i) => ({ ...p, order: i + 1 }));
      return { success: true, message: '[โหมดทดลอง] บันทึกการตั้งค่ารายการเรียบร้อยแล้ว', programs: JSON.parse(JSON.stringify(demoPrograms)) };
    }
    if (action === 'saveUniversalQueue') {
      const p = params.payload;
      const actor = currentUser ? `${currentUser.name} (${currentUser.email})` : 'Demo';
      const timeTag = p.sTime && p.eTime ? ` ${p.sTime}-${p.eTime}` : '';
      let fullProgram = p.categoryType;
      if (p.categoryType === 'เส้นทางบุญ') {
        const [py, pm, pd] = p.dateStr.split('-').map(Number);
        const sTag = new Date(py, pm - 1, pd).getDay() === 0 ? '[สด]' : '[เทป]';
        fullProgram = `${sTag} เส้นทางบุญ (${p.evtName || 'นานาสาระธรรม'})${timeTag}`;
      }
      else if (p.categoryType === 'ผู้ออกแบบชีวิต' || p.categoryType === 'สู้ต่อไป') {
        fullProgram = `[เทป] ${p.categoryType}${p.guestName ? ' : ' + p.guestName : ''}${p.episodeTitle ? ' (' + p.episodeTitle + ')' : ''}${timeTag}`;
      } else if (p.categoryType === 'บันทึกเทปอื่นๆ') {
        fullProgram = `[เทป] ${p.evtName || 'บันทึกเทป'}${p.sesName ? ' (' + p.sesName + ')' : ''}${timeTag}`;
      } else if (p.categoryType === 'รายการพิเศษ') {
        fullProgram = `[พิเศษ] ${p.evtName || 'รายการพิเศษ'}${p.sesName ? ' (' + p.sesName + ')' : ''}${timeTag}`;
      }
      if (!demoQueue[p.dateStr]) demoQueue[p.dateStr] = [];
      if (p.editRowIdx) {
        const idx = demoQueue[p.dateStr].findIndex(x => String(x.rowIdx) === String(p.editRowIdx));
        if (idx >= 0) {
          demoQueue[p.dateStr][idx] = { ...demoQueue[p.dateStr][idx], fullProgram, host1: p.host1, host2: p.host2, note: p.details, startTime: p.sTime, endTime: p.eTime, guestName: p.guestName, episodeTitle: p.episodeTitle, updatedBy: actor };
        }
      } else {
        demoQueue[p.dateStr].push({ rowIdx: ++nextRowId, fullProgram, host1: p.host1, host2: p.host2, note: p.details, eventId: 'ev' + nextRowId, startTime: p.sTime, endTime: p.eTime, guestName: p.guestName, episodeTitle: p.episodeTitle, updatedBy: actor });
      }
      demoLogs.unshift({ timestamp: 'เมื่อสักครู่ (Demo)', email: currentUser ? currentUser.email : '', name: currentUser ? currentUser.name : 'Demo', action: p.editRowIdx ? 'EDIT_QUEUE' : 'ADD_QUEUE', targetDate: p.dateStr, subject: fullProgram, details: `พิธีกร: ${[p.host1, p.host2].filter(Boolean).join(', ') || 'เปิดเทป'}` });
      return { success: true, message: '[โหมดทดลอง] บันทึกคิวเรียบร้อยแล้ว' };
    }
    if (action === 'deleteQueueByRow') {
      if (demoQueue[params.dateStr]) {
        demoQueue[params.dateStr] = demoQueue[params.dateStr].filter(x => String(x.rowIdx) !== String(params.rowIdx));
      }
      demoLogs.unshift({ timestamp: 'เมื่อสักครู่ (Demo)', email: currentUser ? currentUser.email : '', name: currentUser ? currentUser.name : 'Demo', action: 'DELETE_QUEUE', targetDate: params.dateStr, subject: params.fullProgramName, details: 'ลบคิวงาน (โหมดทดลอง)' });
      return { success: true, message: '[โหมดทดลอง] ลบรายการเรียบร้อยแล้ว' };
    }
    if (action === 'moveQueueDate') {
      const p = params.payload || {};
      const src = demoQueue[p.fromDateStr] || [];
      const idx = src.findIndex(x => String(x.rowIdx) === String(p.rowIdx));
      if (idx < 0) return { success: false, message: 'ไม่พบรายการเดิม' };
      const [moved] = src.splice(idx, 1);
      if (moved.fullProgram && moved.fullProgram.includes('เส้นทางบุญ')) {
        const [ty, tm, td] = p.toDateStr.split('-').map(Number);
        const isSun = new Date(ty, tm - 1, td).getDay() === 0;
        moved.fullProgram = moved.fullProgram.replace(/^\[(สด|เทป)\]\s*/, isSun ? '[สด] ' : '[เทป] ');
      }
      moved.updatedBy = currentUser ? `${currentUser.name} (${currentUser.email})` : 'Demo';
      if (!demoQueue[p.toDateStr]) demoQueue[p.toDateStr] = [];
      demoQueue[p.toDateStr].push(moved);
      demoLogs.unshift({ timestamp: 'เมื่อสักครู่ (Demo)', email: currentUser ? currentUser.email : '', name: currentUser ? currentUser.name : 'Demo', action: 'MOVE_QUEUE', targetDate: p.toDateStr, subject: moved.fullProgram, details: `ย้ายวันจาก ${p.fromDateStr} → ${p.toDateStr}` });
      return { success: true, message: `[โหมดทดลอง] ย้ายคิวไปวันที่ ${formatThaiShortDate(p.toDateStr)} แล้ว` };
    }
    if (action === 'getHostDetail') {
      const h = demoHosts.find(x => x.rowIdx === params.rowIdx) || demoHosts[0];
      return { success: true, data: { rowIdx: h.rowIdx, fname: h.firstName, lname: h.lastName, nick: h.nickname, birthDate: h.birthDate || '', address: h.address, phone: h.phone, facebook: h.facebook || '-', lineId: h.line, education: h.education, workExp: h.workExp, ordination: h.ordination, joinDate: h.joinDate || '', department: h.department, referrer: h.referrer || '-', programs: h.programDuty, sex: h.sex, status: h.status, roleStatus: h.roleStatus, age: h.age, photos: h.photos || ['', '', ''], mainIndex: h.mainIndex || 0, photoCover: h.photoCover } };
    }
    if (action === 'updateHostStatus') {
      const h = demoHosts.find(x => x.rowIdx === params.rowIdx);
      if (h) h.status = params.newStatus;
      return { success: true, hosts: JSON.parse(JSON.stringify(demoHosts)) };
    }
    if (action === 'addNewHostFull' || action === 'updateHostData') {
      const f = params.formObj;
      if (action === 'addNewHostFull') {
        demoHosts.push({ rowIdx: ++nextRowId, displayName: `${f.fname} ${f.lname} (${f.nick})`, name: `${f.fname} ${f.lname}`.trim(), firstName: f.fname, lastName: f.lname, nickname: f.nick, phone: f.phone || '-', line: f.lineId || '-', sex: f.sex, programDuty: f.programs || '-', age: '30', education: f.education, workExp: f.workExp, ordination: f.ordination, department: f.department, address: f.address, status: f.status, roleStatus: f.roleStatus, photoCover: (f.photoFiles || []).find(Boolean) || '', photos: f.photoFiles || ['', '', ''], mainIndex: parseInt(f.mainPhotoIndex || 0, 10), queueCount: 0, birthDate: f.birthDate, joinDate: f.joinDate, facebook: f.facebook, referrer: f.referrer });
      } else {
        const h = demoHosts.find(x => x.rowIdx === params.rowIdx);
        if (h) Object.assign(h, { firstName: f.fname, lastName: f.lname, name: `${f.fname} ${f.lname}`.trim(), nickname: f.nick, phone: f.phone || '-', line: f.lineId || '-', status: f.status, roleStatus: f.roleStatus, education: f.education, workExp: f.workExp, ordination: f.ordination, department: f.department, address: f.address, programDuty: f.programs, photos: f.photoFiles || ['', '', ''], photoCover: (f.photoFiles || [])[parseInt(f.mainPhotoIndex || 0, 10)] || (f.photoFiles || []).find(Boolean) || '' });
      }
      return { success: true, message: '[โหมดทดลอง] บันทึกข้อมูลพิธีกรเรียบร้อยแล้ว', hosts: JSON.parse(JSON.stringify(demoHosts)) };
    }
    if (action === 'getProgramSegments') {
      const pName = (params.programName || 'เส้นทางบุญ').trim();
      const segs = demoSegmentsByProgram[pName] || [];
      return {
        success: true,
        programName: pName,
        segments: JSON.parse(JSON.stringify(segs)),
        activeNames: segs.filter(s => s.active).map(s => s.name)
      };
    }
    if (action === 'saveProgramSegments') {
      const pName = (params.programName || 'เส้นทางบุญ').trim();
      const list = Array.isArray(params.segments) ? params.segments : [];
      const cleaned = list
        .map((s, idx) => ({ name: (s.name || '').trim(), active: s.active !== false, order: idx + 1 }))
        .filter(s => s.name && s.name !== 'อื่นๆ');
      if (cleaned.filter(s => s.active).length === 0) {
        return { success: false, message: 'ต้องเปิดใช้งานช่วงรายการอย่างน้อย 1 รายการ' };
      }
      demoSegmentsByProgram[pName] = cleaned;
      demoLogs.unshift({ timestamp: 'เมื่อสักครู่ (Demo)', email: currentUser ? currentUser.email : '', name: currentUser ? currentUser.name : 'Demo', action: 'UPDATE_SEGMENTS', targetDate: '', subject: `ตั้งค่าช่วงรายการ ${pName}`, details: cleaned.filter(s => s.active).map(s => s.name).join(', ') });
      return {
        success: true,
        programName: pName,
        message: '[โหมดทดลอง] บันทึกการตั้งค่าช่วงรายการเรียบร้อยแล้ว',
        segments: JSON.parse(JSON.stringify(cleaned)),
        activeNames: cleaned.filter(s => s.active).map(s => s.name)
      };
    }
    if (action === 'getActivityLogs') return { success: true, logs: demoLogs };
    if (action === 'getTeamUsers') return { success: true, users: JSON.parse(JSON.stringify(demoUsers)) };
    if (action === 'saveTeamUser') {
      const u = params.userObj;
      const email = u.email.toLowerCase();
      const idx = demoUsers.findIndex(x => x.email === email);
      const rec = { rowIdx: idx >= 0 ? demoUsers[idx].rowIdx : ++nextRowId, email, name: u.name, role: u.role, hasPasscode: !!u.passcode, active: u.active, lastLogin: idx >= 0 ? demoUsers[idx].lastLogin : '' };
      if (idx >= 0) demoUsers[idx] = rec; else demoUsers.push(rec);
      return { success: true, users: JSON.parse(JSON.stringify(demoUsers)) };
    }
    if (action === 'deleteTeamUser') {
      demoUsers = demoUsers.filter(x => x.email !== params.targetEmail.toLowerCase());
      return { success: true, users: JSON.parse(JSON.stringify(demoUsers)) };
    }
    return { success: true };
  };
}

const localDemoApi = IS_LOCAL_DEMO ? createLocalDemoBackend() : null;

async function callGasApi(action, params = {}) {
  const token = getStoredToken();
  const payloadParams = { ...params };
  const isPublicAuthAction = (
    action === 'loginWithEmail' ||
    action === 'loginMcWithPhone' ||
    action === 'getPublicHostsForLogin' ||
    action === 'loginMcWithHostBirth' ||
    action === 'loginWithMagicKey' ||
    action === 'getPublicHostsForRegister' ||
    action === 'registerMcUser'
  );
  if (token && !isPublicAuthAction) {
    payloadParams.token = token;
  }

  const apiEndpoint = IS_LOCAL_DEMO ? (window.location.origin + '/local-api') : GAS_API_URL;
  const hasLargeScript = (
    action === 'saveUniversalQueue' &&
    params.payload &&
    params.payload.scriptContent &&
    params.payload.scriptContent.length > 500
  );
  const isHeavyUpload = (action === 'addNewHostFull' || action === 'updateHostData' || hasLargeScript);
  let response;

  try {
    if (!isHeavyUpload) {
      const url = new URL(apiEndpoint);
      url.searchParams.set('action', action);
      url.searchParams.set('data', JSON.stringify(payloadParams));
      url.searchParams.set('_t', String(Date.now())); // ป้องกัน iOS Safari แคชผลลัพธ์เก่า

      response = await fetch(url.toString(), {
        method: 'GET',
        redirect: 'follow',
        cache: 'no-store'
      });
    } else {
      response = await fetch(apiEndpoint, {
        method: 'POST',
        redirect: 'follow',
        cache: 'no-store',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action, ...payloadParams })
      });
    }

    if (IS_LOCAL_DEMO && response.status === 404 && localDemoApi) {
      return await localDemoApi(action, params);
    }
  } catch (netErr) {
    if (IS_LOCAL_DEMO && localDemoApi) {
      return await localDemoApi(action, params);
    }
    throw netErr;
  }

  if (!response.ok) {
    throw new Error('HTTP Error: ' + response.status);
  }

  const json = await response.json();
  if (json && json.authRequired && !isPublicAuthAction) {
    clearSession();
    showLoginOverlay(json.message || 'กรุณาเข้าสู่ระบบใหม่อีกครั้ง');
    const authErr = new Error(json.message || 'AUTH_REQUIRED');
    authErr.authRequired = true;
    throw authErr;
  }
  return json;
}

function showLoginOverlay(errorMsg = '') {
  const overlay = document.getElementById('authOverlay');
  const errBox = document.getElementById('loginErrorAlert');
  overlay.classList.remove('d-none');

  if (errorMsg) {
    errBox.innerText = errorMsg;
    errBox.classList.remove('d-none');
  } else {
    errBox.classList.add('d-none');
  }

  if (typeof loadMcLoginHostDropdown === 'function') {
    loadMcLoginHostDropdown();
  }

  setTimeout(() => {
    const input = document.getElementById('loginEmailInput');
    if (input && !document.getElementById('loginForm').classList.contains('d-none')) input.focus();
  }, 120);
}

function hideLoginOverlay() {
  document.getElementById('authOverlay').classList.add('d-none');
  document.getElementById('loginErrorAlert').classList.add('d-none');
  document.getElementById('loginPasscodeWrap').classList.add('d-none');
  document.getElementById('loginPasscodeInput').value = '';
}

function applyUserUI() {
  if (!currentUser) return;
  const name = currentUser.name || currentUser.email.split('@')[0];
  const initial = name.charAt(0).toUpperCase();

  document.getElementById('userAvatarInitial').innerText = initial;
  document.getElementById('userDisplayName').innerText = name;
  document.getElementById('menuUserName').innerText = name;
  document.getElementById('menuUserEmail').innerText = currentUser.email;

  const roleBadge = document.getElementById('menuUserRole');
  roleBadge.innerText = currentUser.role === 'MC' ? 'พิธีกร (MC)' : (currentUser.role || 'Editor');
  if (currentUser.role === 'Admin') {
    roleBadge.className = 'badge bg-success bg-opacity-10 text-success mt-1';
  } else if (currentUser.role === 'MC') {
    roleBadge.className = 'badge bg-info bg-opacity-10 text-info mt-1';
  } else if (currentUser.role === 'Viewer') {
    roleBadge.className = 'badge bg-secondary bg-opacity-10 text-secondary mt-1';
  } else {
    roleBadge.className = 'badge bg-primary bg-opacity-10 text-primary mt-1';
  }

  const isAdmin = currentUser.role === 'Admin';
  document.getElementById('menuAdminUsersItem').classList.toggle('d-none', !isAdmin);
  document.getElementById('menuAdminSegmentsItem').classList.toggle('d-none', !isAdmin);
  const btnOpenSeg = document.getElementById('btnOpenSentangSettings');
  if (btnOpenSeg) btnOpenSeg.classList.toggle('d-none', !isAdmin);

  const btnAddHost = document.getElementById('btnAddHost');
  if (btnAddHost) {
    btnAddHost.classList.toggle('d-none', isViewerRole());
  }

  if (typeof applyPortalLayoutAndBadges === 'function') {
    applyPortalLayoutAndBadges();
  }
}

async function handleEmailLogin(event) {
  event.preventDefault();
  const email = document.getElementById('loginEmailInput').value.trim();
  const passcode = document.getElementById('loginPasscodeInput').value.trim();
  const errBox = document.getElementById('loginErrorAlert');
  const btn = document.getElementById('btnLoginSubmit');

  errBox.classList.add('d-none');
  if (!email) return;

  btn.disabled = true;
  btn.innerHTML = '<span class="spinner-border spinner-border-sm"></span> กำลังตรวจสอบสิทธิ์...';

  try {
    const res = await callGasApi('loginWithEmail', { email, passcode });
    if (res && res.success && res.token) {
      if (typeof portalState !== 'undefined') {
        portalState.previewAsMc = false;
        portalState.previewHostName = '';
      }
      saveSession(res.token, res.user);
      applyUserUI();
      hideLoginOverlay();
      showToast(`ยินดีต้อนรับคุณ ${res.user.name}`);
      loadCalendar();
    } else {
      if (res && res.requirePasscode) {
        document.getElementById('loginPasscodeWrap').classList.remove('d-none');
        setTimeout(() => document.getElementById('loginPasscodeInput').focus(), 80);
      }
      errBox.innerText = (res && res.message) ? res.message : 'ไม่สามารถเข้าสู่ระบบได้';
      errBox.classList.remove('d-none');
    }
  } catch (err) {
    errBox.innerText = 'เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ: ' + err.message;
    errBox.classList.remove('d-none');
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="bi bi-box-arrow-in-right"></i> เข้าสู่ระบบ';
  }
}

function handleLogout() {
  const token = getStoredToken();
  if (token) {
    callGasApi('logout', { token }).catch(() => {});
  }
  clearSession();
  if (typeof portalState !== 'undefined') {
    portalState.previewAsMc = false;
    portalState.previewHostName = '';
  }
  allMonthData = {};
  filteredMonthData = {};
  hostOptions = [];
  allSearchIndex = [];
  document.getElementById('calendarGrid').innerHTML = '';
  document.getElementById('mobileAgendaList').innerHTML = '';
  showLoginOverlay();
  showToast('ออกจากระบบแล้ว', 'info');
}

// ============================================================================
// 3. INITIALIZATION
// ============================================================================

window.addEventListener('DOMContentLoaded', () => {
  qaModal = new bootstrap.Modal(document.getElementById('queueActionModal'));
  queueDetailModal = new bootstrap.Modal(document.getElementById('queueDetailModal'));
  moveDateModal = new bootstrap.Modal(document.getElementById('moveDateModal'));
  directoryModal = new bootstrap.Modal(document.getElementById('directoryModal'));
  addHostModal = new bootstrap.Modal(document.getElementById('addHostModal'));
  viewProfileModal = new bootstrap.Modal(document.getElementById('viewProfileModal'));
  smartFinderModal = new bootstrap.Modal(document.getElementById('smartFinderModal'));
  activityLogModal = new bootstrap.Modal(document.getElementById('activityLogModal'));
  teamUsersModal = new bootstrap.Modal(document.getElementById('teamUsersModal'));
  programSettingsModal = new bootstrap.Modal(document.getElementById('programSettingsModal'));
  confirmModal = new bootstrap.Modal(document.getElementById('confirmModal'));

  document.getElementById('programSettingsModal').addEventListener('hidden.bs.modal', () => {
    if (returnToQaAfterSettings) {
      returnToQaAfterSettings = false;
      qaModal.show();
    }
  });

  document.addEventListener('click', () => closeThaiMonthPopover());

  // รีเฟรชข้อมูลเงียบๆ อัตโนมัติเมื่อสลับกลับมาเปิดหน้าแอป (ซิงก์ข้อมูลล่าสุดระหว่างคอมฯ และมือถือ)
  let lastSilentRefreshAt = 0;
  const triggerSilentSync = () => {
    if (!currentUser || !getStoredToken()) return;
    if (document.querySelector('.modal.show')) return;
    const nowMs = Date.now();
    if (nowMs - lastSilentRefreshAt < 3000) return;
    lastSilentRefreshAt = nowMs;
    silentRefreshCalendar();
  };
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') triggerSilentSync();
  });
  window.addEventListener('focus', triggerSilentSync);

  document.getElementById('confirmModalActionBtn').addEventListener('click', () => {
    const cb = pendingConfirmCallback;
    pendingConfirmCallback = null;
    confirmModal.hide();
    if (typeof cb === 'function') cb();
  });

  document.getElementById('directoryModal').addEventListener('hidden.bs.modal', () => {
    document.getElementById('navTabDirectory').classList.remove('active');
  });
  document.getElementById('smartFinderModal').addEventListener('hidden.bs.modal', () => {
    document.getElementById('navTabSearch').classList.remove('active');
  });

  // Live conflict feedback when changing time or hosts inside queue modal
  ['qaStartTime', 'qaEndTime', 'qaHost1', 'qaHost2', 'qaCategorySelect'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('change', updateLiveConflictBanner);
  });

  const today = new Date();
  setPickerMonthValue(today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0'));

  // ตรวจสอบลิงก์เข้าสู่ระบบส่วนตัวสำหรับพิธีกร (?mc=...) ก่อนเป็นอันดับแรก
  if (new URLSearchParams(window.location.search).get('mc') && typeof tryMagicLinkAutoLogin === 'function') {
    tryMagicLinkAutoLogin();
    return;
  }

  // Check saved session (prefer per-tab sessionStorage so Admin & MC tabs can run side-by-side!)
  const savedToken = getStoredToken();
  const savedUserRaw = sessionStorage.getItem(STORAGE_USER_KEY) || localStorage.getItem(STORAGE_USER_KEY);
  if (savedToken && savedUserRaw) {
    try {
      currentSessionToken = savedToken;
      currentUser = JSON.parse(savedUserRaw);
      applyUserUI();
      loadCalendar();
      return;
    } catch (e) {}
  }

  showLoginOverlay();
});

// ============================================================================
// 4. DYNAMIC PROGRAMS, CALENDAR LOADING, CLIENT-SIDE FILTERING & RENDERING
// ============================================================================

function getProgramColorPreset(colorKey) {
  return PROGRAM_COLOR_PRESETS.find(c => c.key === colorKey) || PROGRAM_COLOR_PRESETS[5]; // slate fallback
}

function getProgramByName(name) {
  if (!name) return null;
  const clean = name.trim();
  return programsConfig.find(p => p.name === clean || p.id === clean) || null;
}

function getActivePrograms() {
  return programsConfig
    .filter(p => p.active !== false)
    .slice()
    .sort((a, b) => (a.order || 0) - (b.order || 0));
}

function findProgramConfigByFullName(fullProg) {
  if (!fullProg) return null;
  const full = fullProg.toString().trim();
  const core = full
    .replace(/^\[(พิเศษ|เทป|สด)\]\s*/, '')
    .replace(/\s*\d{1,2}:\d{2}\s*-\s*\d{1,2}:\d{2}$/, '')
    .trim();
  let baseTitle = core;
  if (core.includes(' : ')) {
    baseTitle = core.split(' : ')[0].trim();
  } else {
    const m = core.match(/^(.*?)\s*\((.*)\)$/);
    if (m && m[1]) baseTitle = m[1].trim();
  }

  const specific = programsConfig
    .filter(p => p.formType !== 'tape_other' && p.formType !== 'special')
    .slice()
    .sort((a, b) => b.name.length - a.name.length);

  for (let i = 0; i < specific.length; i++) {
    const p = specific[i];
    if (
      baseTitle === p.name ||
      core === p.name ||
      core.startsWith(p.name + ' ') ||
      core.startsWith(p.name + '(') ||
      core.startsWith(p.name + ':')
    ) {
      return p;
    }
  }

  if (full.includes('บุปพเปตพลี')) return programsConfig.find(p => p.id === 'buppha' || p.name.includes('บุปพเปตพลี')) || null;
  if (full.includes('ถวายภัตตาหาร')) return programsConfig.find(p => p.id === 'food' || p.name.includes('ถวายภัตตาหาร')) || null;
  if (full.includes('เส้นทางบุญ')) return programsConfig.find(p => p.id === 'sentang' || p.name.includes('เส้นทางบุญ')) || null;
  if (full.startsWith('[พิเศษ]')) return programsConfig.find(p => p.formType === 'special' || p.id === 'special') || null;
  if (full.startsWith('[เทป]')) return programsConfig.find(p => p.formType === 'tape_other' || p.id === 'tape_other') || null;
  return null;
}

function renderProgramFilterDropdown() {
  const sel = document.getElementById('programSelect');
  if (!sel) return;
  const prev = sel.value || 'รวมทุกรายการ';
  const activeProgs = getActivePrograms();

  let html = '<option value="รวมทุกรายการ">รวมทุกรายการ</option>';
  activeProgs.forEach(p => {
    html += `<option value="${escapeHtml(p.name)}">${escapeHtml(p.name)}</option>`;
  });
  sel.innerHTML = html;

  if (prev === 'รวมทุกรายการ' || activeProgs.some(p => p.name === prev)) {
    sel.value = prev;
  } else {
    sel.value = 'รวมทุกรายการ';
  }
}

function renderQaCategoryOptions(includeProgramName = '') {
  const sel = document.getElementById('qaCategorySelect');
  if (!sel) return;
  const prev = sel.value;
  const activeProgs = getActivePrograms();
  const list = [...activeProgs];

  if (includeProgramName && !list.some(p => p.name === includeProgramName)) {
    const inactiveMatch = getProgramByName(includeProgramName);
    if (inactiveMatch) {
      list.push(inactiveMatch);
    } else {
      list.push({ id: 'legacy', name: includeProgramName, active: false });
    }
  }

  let html = '<option value="">-- กรุณาเลือกรายการ --</option>';
  list.forEach(p => {
    const suffix = p.active === false ? ' (ปิดใช้งาน)' : '';
    html += `<option value="${escapeHtml(p.name)}">${escapeHtml(p.name + suffix)}</option>`;
  });
  sel.innerHTML = html;

  if (includeProgramName) {
    sel.value = includeProgramName;
  } else if (prev && list.some(p => p.name === prev)) {
    sel.value = prev;
  }
}

function renderLegendBarChips() {
  const bar = document.getElementById('legendBar');
  if (!bar) return;
  const activeProgs = getActivePrograms();
  const currentFilter = document.getElementById('programSelect').value || 'รวมทุกรายการ';

  const chipsHtml = [
    `<span class="legend-chip ${currentFilter === 'รวมทุกรายการ' ? 'active' : ''}" data-program="รวมทุกรายการ" onclick="selectLegendProgram('รวมทุกรายการ')">
      <span>ทั้งหมด</span>
      <span class="legend-count" id="cnt_all">0</span>
    </span>`
  ];

  activeProgs.forEach(p => {
    const preset = getProgramColorPreset(p.colorKey);
    const isAct = currentFilter === p.name ? 'active' : '';
    chipsHtml.push(`
      <span class="legend-chip ${isAct}" data-program="${escapeHtml(p.name)}" onclick="selectLegendProgram('${escapeHtml(p.name)}')">
        <span class="legend-dot" style="background:${preset.dot};"></span>
        <span>${escapeHtml(p.shortName || p.name)}</span>
        <span class="legend-count" data-cnt-prog="${escapeHtml(p.id)}">0</span>
      </span>`);
  });

  chipsHtml.push('<span class="month-summary-badge" id="monthSummaryBadge"></span>');
  bar.innerHTML = chipsHtml.join('');
}

function normalizeTimeHHMM(val, fallback = '14:00') {
  if (val === null || val === undefined || val === '') return fallback;
  const str = String(val).trim();
  const exact = str.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if (exact) return exact[1].padStart(2, '0') + ':' + exact[2];
  // รองรับสตริง Date จาก Google Sheets เช่น "Sat Dec 30 1899 10:30:00 GMT+0642 ..."
  const embedded = str.match(/\b(\d{1,2}):(\d{2}):\d{2}\b/);
  if (embedded) return embedded[1].padStart(2, '0') + ':' + embedded[2];
  return fallback;
}

function syncProgramsFromResponse(res) {
  if (res && Array.isArray(res.programs) && res.programs.length > 0) {
    programsConfig = res.programs.map((p, idx) => ({
      id: p.id || ('prog_' + idx),
      name: p.name || '',
      shortName: p.shortName || p.name || '',
      colorKey: p.colorKey || 'blue',
      broadcastMode: p.broadcastMode || 'live',
      formType: p.formType || 'general',
      defaultStart: normalizeTimeHHMM(p.defaultStart, '14:00'),
      defaultEnd: normalizeTimeHHMM(p.defaultEnd, '16:00'),
      calendarTarget: p.calendarTarget || 'main',
      active: p.active !== false,
      order: p.order || (idx + 1)
    }));
  }
  if (res && res.programSegmentsMap && typeof res.programSegmentsMap === 'object') {
    programSegmentsMap = { ...res.programSegmentsMap };
  }
  if (res && Array.isArray(res.sentangSegments) && res.sentangSegments.length > 0) {
    sentangSegments = res.sentangSegments;
    if (!programSegmentsMap['เส้นทางบุญ'] || programSegmentsMap['เส้นทางบุญ'].length === 0) {
      programSegmentsMap['เส้นทางบุญ'] = [...res.sentangSegments];
    }
  }
  renderProgramFilterDropdown();
  renderLegendBarChips();
  renderQaCategoryOptions();
}

function matchProgramFilter(rowProgram, programFilter) {
  if (!programFilter || programFilter.includes('รวมทุกรายการ')) return true;
  const matchedCfg = findProgramConfigByFullName(rowProgram);
  if (matchedCfg && matchedCfg.name === programFilter) return true;
  const filterCfg = getProgramByName(programFilter);
  if (filterCfg && matchedCfg && filterCfg.id === matchedCfg.id) return true;
  if (!filterCfg) return rowProgram.includes(programFilter);
  return false;
}

function updateLegendCountsAndState() {
  renderLegendBarChips();
  const countsById = {};
  let totalCount = 0;
  let activeDays = 0;

  for (const dateKey in allMonthData) {
    const list = allMonthData[dateKey] || [];
    if (list.length > 0) activeDays++;
    list.forEach(it => {
      totalCount++;
      const cfg = findProgramConfigByFullName(it.fullProgram || '');
      if (cfg) {
        countsById[cfg.id] = (countsById[cfg.id] || 0) + 1;
      }
    });
  }

  const allEl = document.getElementById('cnt_all');
  if (allEl) allEl.innerText = totalCount;

  document.querySelectorAll('#legendBar [data-cnt-prog]').forEach(el => {
    const pid = el.getAttribute('data-cnt-prog');
    el.innerText = countsById[pid] || 0;
  });

  const summaryBadge = document.getElementById('monthSummaryBadge');
  if (summaryBadge) {
    summaryBadge.innerHTML = `<i class="bi bi-calendar2-week text-primary"></i> รวม ${totalCount} คิว (${activeDays} วัน)`;
  }

  const currentFilter = document.getElementById('programSelect').value;
  document.querySelectorAll('#legendBar .legend-chip').forEach(chip => {
    chip.classList.toggle('active', chip.getAttribute('data-program') === currentFilter);
  });
}

function applyProgramFilterAndRender() {
  const pickerVal = document.getElementById('monthPicker').value;
  if (!pickerVal) return;
  const [year, month] = pickerVal.split('-').map(Number);
  const programName = document.getElementById('programSelect').value;

  document.getElementById('printTitle').innerText =
    `ผังคิว: ${programName} • ประจำเดือน ${MONTHS_TH[month - 1]} ${year + 543}`;

  filteredMonthData = {};
  for (const dateKey in allMonthData) {
    const matched = (allMonthData[dateKey] || []).filter(it => matchProgramFilter(it.fullProgram || '', programName));
    if (matched.length > 0) filteredMonthData[dateKey] = matched;
  }

  updateLegendCountsAndState();
  renderGrid(year, month);
}

function onProgramFilterChange() {
  // กรองทันทีจากข้อมูลในเครื่อง (0ms ไม่ต้องรอ Server)
  applyProgramFilterAndRender();
}

function selectLegendProgram(programName) {
  const sel = document.getElementById('programSelect');
  if (sel.value === programName && programName !== 'รวมทุกรายการ') {
    sel.value = 'รวมทุกรายการ';
  } else {
    sel.value = programName;
  }
  applyProgramFilterAndRender();
}

function setPickerMonthValue(yyyyMm) {
  if (!yyyyMm || !yyyyMm.includes('-')) return;
  const picker = document.getElementById('monthPicker');
  picker.value = yyyyMm;
  const [y, m] = yyyyMm.split('-').map(Number);
  popoverYear = y;
  const lbl = document.getElementById('thaiMonthLabel');
  if (lbl) lbl.innerText = `${MONTHS_TH[m - 1]} ${y + 543}`;
}

function toggleThaiMonthPopover(event) {
  if (event) event.stopPropagation();
  const pop = document.getElementById('thaiMonthPopover');
  const btn = document.getElementById('thaiMonthPickerBtn');
  const isOpen = !pop.classList.contains('d-none');
  if (isOpen) {
    closeThaiMonthPopover();
  } else {
    const val = document.getElementById('monthPicker').value;
    if (val) popoverYear = parseInt(val.split('-')[0], 10);
    renderThaiMonthPopover();
    pop.classList.remove('d-none');
    if (btn) btn.setAttribute('aria-expanded', 'true');
  }
}

function closeThaiMonthPopover() {
  const pop = document.getElementById('thaiMonthPopover');
  const btn = document.getElementById('thaiMonthPickerBtn');
  if (pop) pop.classList.add('d-none');
  if (btn) btn.setAttribute('aria-expanded', 'false');
}

function stepPopoverYear(delta) {
  popoverYear += delta;
  renderThaiMonthPopover();
}

function renderThaiMonthPopover() {
  const yrLabel = document.getElementById('thaiPopoverYearLabel');
  const grid = document.getElementById('thaiPopoverMonthGrid');
  if (!yrLabel || !grid) return;

  yrLabel.innerText = `พ.ศ. ${popoverYear + 543}`;
  const currentVal = document.getElementById('monthPicker').value || '';
  const [selY, selM] = currentVal.split('-').map(Number);
  const now = new Date();
  const curY = now.getFullYear();
  const curM = now.getMonth() + 1;

  grid.innerHTML = MONTHS_TH_SHORT.map((mLabel, idx) => {
    const mNum = idx + 1;
    const isActive = (popoverYear === selY && mNum === selM);
    const isCurrent = (popoverYear === curY && mNum === curM);
    return `<button type="button" class="thai-month-cell ${isActive ? 'active' : ''} ${isCurrent ? 'is-current-month' : ''}" onclick="pickThaiMonth(${popoverYear}, ${mNum})">${mLabel}</button>`;
  }).join('');
}

function pickThaiMonth(year, month) {
  const newVal = year + '-' + String(month).padStart(2, '0');
  const changed = document.getElementById('monthPicker').value !== newVal;
  setPickerMonthValue(newVal);
  closeThaiMonthPopover();
  if (changed) loadCalendar();
}

function pickTodayMonth() {
  const now = new Date();
  pickThaiMonth(now.getFullYear(), now.getMonth() + 1);
}

function stepMonth(delta) {
  const picker = document.getElementById('monthPicker');
  if (!picker.value) return;
  const [y, m] = picker.value.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  setPickerMonthValue(d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'));
  closeThaiMonthPopover();
  loadCalendar();
}

function renderSkeletonLoader() {
  let gridHtml = [];
  for (let i = 0; i < 21; i++) {
    gridHtml.push('<div class="skeleton-card"></div>');
  }
  document.getElementById('calendarGrid').innerHTML = gridHtml.join('');

  let agendaHtml = [];
  for (let i = 0; i < 6; i++) {
    agendaHtml.push('<div class="skeleton-agenda"></div>');
  }
  document.getElementById('mobileAgendaList').innerHTML = agendaHtml.join('');
}

function silentRefreshCalendar() {
  const pickerVal = document.getElementById('monthPicker').value;
  if (!pickerVal) return;
  const [year, month] = pickerVal.split('-');
  const previewHostName = (typeof portalState !== 'undefined' && portalState.previewAsMc && typeof getEffectiveMcName === 'function')
    ? getEffectiveMcName()
    : '';
  callGasApi('getMonthQueue', { year, month, programFilter: 'รวมทุกรายการ', previewHostName })
    .then(res => {
      if (!res || res.success === false) return;
      allMonthData = res.queue || {};
      hostOptions = res.hosts || [];
      guestsHistory = res.guestsHistory || [];
      allSearchIndex = res.searchIndex || [];
      syncProgramsFromResponse(res);
      renderSentangSegmentOptions();
      applyProgramFilterAndRender();
      if (typeof syncPortalBundleFromResponse === 'function') {
        syncPortalBundleFromResponse(res);
      }
    })
    .catch(() => {});
}

function loadCalendar(showRefreshToast = false) {
  const pickerVal = document.getElementById('monthPicker').value;
  if (!pickerVal) return;
  const [year, month] = pickerVal.split('-');
  const programName = document.getElementById('programSelect').value;
  const previewHostName = (typeof portalState !== 'undefined' && portalState.previewAsMc && typeof getEffectiveMcName === 'function')
    ? getEffectiveMcName()
    : '';

  document.getElementById('printTitle').innerText =
    `ผังคิว: ${programName} • ประจำเดือน ${MONTHS_TH[parseInt(month, 10) - 1]} ${parseInt(year, 10) + 543}`;

  renderSkeletonLoader();

  callGasApi('getMonthQueue', { year, month, programFilter: 'รวมทุกรายการ', previewHostName })
    .then(res => {
      if (res && res.success === false) {
        throw new Error(res.message || 'ไม่สามารถโหลดข้อมูลได้');
      }
      allMonthData = res.queue || {};
      hostOptions = res.hosts || [];
      guestsHistory = res.guestsHistory || [];
      allSearchIndex = res.searchIndex || [];
      syncProgramsFromResponse(res);
      renderSentangSegmentOptions();
      applyProgramFilterAndRender();
      if (typeof syncPortalBundleFromResponse === 'function') {
        syncPortalBundleFromResponse(res);
      }
      if (showRefreshToast) showToast('อัปเดตข้อมูลล่าสุดแล้ว', 'info');
    })
    .catch(err => {
      if (err && err.authRequired) return;
      const errHtml = `<div class="text-center p-5 text-danger" style="grid-column: span 7;">
        <i class="bi bi-wifi-off fs-2 d-block mb-2"></i>
        โหลดข้อมูลไม่สำเร็จ: ${escapeHtml(err.message)}
        <div class="mt-3"><button class="btn btn-sm btn-modern btn-modern-primary" onclick="loadCalendar()">ลองใหม่อีกครั้ง</button></div>
      </div>`;
      document.getElementById('calendarGrid').innerHTML = errHtml;
      document.getElementById('mobileAgendaList').innerHTML = errHtml;
    });
}

function getProgramStyleClass(fullProg) {
  const cfg = findProgramConfigByFullName(fullProg);
  if (cfg) return getProgramColorPreset(cfg.colorKey).cls;
  if (fullProg.includes('บุปพเปตพลี')) return 'prog-color-fuchsia';
  if (fullProg.includes('ถวายภัตตาหาร')) return 'prog-color-blue';
  if (fullProg.includes('เส้นทางบุญ')) return 'prog-color-emerald';
  if (fullProg.includes('ผู้ออกแบบชีวิต')) return 'prog-color-orange';
  if (fullProg.includes('สู้ต่อไป')) return 'prog-color-red';
  if (fullProg.startsWith('[พิเศษ]')) return 'prog-color-amber';
  return 'prog-color-slate';
}

function resolveAccurateGuestMeta(it, progCfg) {
  const full = (it && it.fullProgram) ? it.fullProgram.toString().trim() : '';
  const isGuestProg = !!(
    (progCfg && progCfg.formType === 'guest') ||
    full.includes('ผู้ออกแบบชีวิต') ||
    full.includes('สู้ต่อไป')
  );

  let parsedGuest = '';
  let parsedEpisode = '';
  if (isGuestProg) {
    let stripped = full
      .replace(/^\[(พิเศษ|เทป|สด)\]\s*/, '')
      .replace(/\s*\d{1,2}:\d{2}\s*-\s*\d{1,2}:\d{2}$/, '')
      .trim();
    const progName = progCfg ? progCfg.name : (stripped.startsWith('สู้ต่อไป') ? 'สู้ต่อไป' : 'ผู้ออกแบบชีวิต');
    if (progName && stripped.startsWith(progName)) {
      stripped = stripped.slice(progName.length).replace(/^\s*:\s*/, '').trim();
    } else if (stripped.includes(' : ')) {
      stripped = stripped.split(' : ').slice(1).join(' : ').trim();
    }
    const m = stripped.match(/^(.*?)\s*\(([^()]*)\)$/);
    if (m) {
      parsedGuest = m[1].trim();
      parsedEpisode = m[2].trim();
    } else {
      parsedGuest = stripped;
    }
  }

  const rawGuest = (it && it.guestName) ? it.guestName.toString().trim() : '';
  const rawEpisode = (it && it.episodeTitle) ? it.episodeTitle.toString().trim() : '';

  // ตรวจสอบว่าข้อมูลวิทยากรจาก Episodes_Guests ตรงกับแถวรายการนี้จริงหรือไม่ (ป้องกันสลับวิทยากรเมื่อวันเดียวกันมีหลายตอน)
  const hasEmbeddedGuest = full.includes(' : ');
  const guestMatchesFull = rawGuest && full.includes(rawGuest);

  if (guestMatchesFull) {
    return { isGuestProg, guestName: rawGuest, episodeTitle: rawEpisode || parsedEpisode };
  }
  if (isGuestProg && (parsedGuest || parsedEpisode)) {
    return { isGuestProg, guestName: parsedGuest, episodeTitle: parsedEpisode };
  }
  if (hasEmbeddedGuest && rawGuest && !guestMatchesFull) {
    return { isGuestProg, guestName: parsedGuest, episodeTitle: parsedEpisode };
  }
  return { isGuestProg, guestName: rawGuest, episodeTitle: rawEpisode };
}

function isQueueItemTape(it, dateStr, progCfg) {
  const full = (it && it.fullProgram) ? it.fullProgram.toString().trim() : '';
  const cfg = progCfg || findProgramConfigByFullName(full);

  // 1. ระบุชัดเจนว่าเป็นเทป/VTR ในชื่อรายการ (รวมข้อมูลเก่าเช่น "[บันทึกเทป] VTR เส้นทางบุญ")
  if (/^\[(บันทึกเทป|เทป)\]/i.test(full) || full.includes('บันทึกเทป') || /\bVTR\b/i.test(full)) {
    return true;
  }
  // 2. รายการพิเศษเป็นถ่ายทอดสดเสมอ
  if (full.startsWith('[พิเศษ]')) {
    return false;
  }
  // 3. อ้างอิงตามรูปแบบออกอากาศของรายการ (รองรับข้อมูลเก่าที่ไม่ได้ใส่แท็ก [เทป])
  if (cfg) {
    if (cfg.broadcastMode === 'tape') return true;
    if (cfg.broadcastMode === 'sunday_live') {
      if (dateStr && /^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
        const [y, m, d] = dateStr.split('-').map(Number);
        const isSunday = new Date(y, m - 1, d).getDay() === 0;
        return !isSunday; // อาทิตย์ = สด (LIVE), จันทร์-เสาร์ = บันทึกเทป
      }
      return !full.startsWith('[สด]');
    }
    if (cfg.broadcastMode === 'live') return false;
  }
  if (full.startsWith('[สด]')) return false;
  return full.includes('เทป');
}

function parseQueueDisplayMeta(it, dateStr = '') {
  const fullProg = it.fullProgram || '';
  const progCfg = findProgramConfigByFullName(fullProg);
  const cls = getProgramStyleClass(fullProg);
  const isTape = isQueueItemTape(it, dateStr, progCfg);
  const isSpecial = fullProg.startsWith('[พิเศษ]') || (progCfg && progCfg.formType === 'special');

  let typeLabel = 'สด';
  if (isTape) typeLabel = 'บันทึกเทป';
  else if (isSpecial) typeLabel = 'รายการพิเศษ';

  let rawTitle = fullProg.replace(/^\[(พิเศษ|บันทึกเทป|เทป|สด)\]\s*/, '');
  let timeText = '';
  const timeMatch = rawTitle.match(/\s*(\d{1,2}:\d{2}\s*-\s*\d{1,2}:\d{2})$/);
  if (timeMatch) {
    timeText = timeMatch[1].replace(/\s+/g, '');
    rawTitle = rawTitle.replace(timeMatch[0], '').trim();
  } else if (progCfg && progCfg.formType === 'fixed_time' && progCfg.defaultStart && progCfg.defaultEnd) {
    timeText = `${normalizeTimeHHMM(progCfg.defaultStart, '10:05')}-${normalizeTimeHHMM(progCfg.defaultEnd, '12:30')}`;
  } else if (rawTitle.includes('บุปพเปตพลี')) {
    timeText = '10:05-12:30';
  } else if (rawTitle.includes('ถวายภัตตาหาร')) {
    timeText = '10:30-12:30';
  } else if (it.startTime && it.endTime) {
    timeText = `${normalizeTimeHHMM(it.startTime, '09:00')}-${normalizeTimeHHMM(it.endTime, '11:00')}`;
  }

  let mainProgTitle = rawTitle;
  let detailLine = '';
  if (rawTitle.includes(' : ')) {
    const parts = rawTitle.split(' : ');
    mainProgTitle = parts[0].trim();
    detailLine = parts.slice(1).join(' : ').trim();
  } else {
    const parenMatch = rawTitle.match(/^(.*?)\s*\((.*)\)$/);
    if (parenMatch && parenMatch[1]) {
      mainProgTitle = parenMatch[1].trim();
      detailLine = parenMatch[2].trim();
    }
  }

  // รายการพิเศษ: นำชื่อช่วงต่อท้ายชื่องานเลย (เช่น "รายการพิเศษเนื่องในวันมาฆบูชา ช่วงสรุปงานบุญ")
  const cardTitle = (isSpecial && detailLine) ? `${mainProgTitle} ${detailLine}` : mainProgTitle;

  return { cls, isTape, typeLabel, isSpecial, mainProgTitle, cardTitle, detailLine, timeText, progCfg };
}

function createProgramPillHtml(dateStr, it, itemKey, showAddSessionBtn = false) {
  const { cls, isTape, isSpecial, cardTitle, detailLine, timeText } = parseQueueDisplayMeta(it, dateStr);
  const canDrag = !isViewerRole();
  const clipClass = isTape ? 'clip-none' : 'clip-live';
  const clipLabel = isTape ? 'บันทึกเทป' : 'รายการถ่ายทอดสด';
  const liveClipHtml = isTape
    ? ''
    : '<div class="prog-type-clip" aria-label="รายการถ่ายทอดสด"><span class="prog-live-label">LIVE</span></div>';

  const timeBadgeHtml = timeText
    ? `<span class="prog-time-tag">${escapeHtml(timeText)}</span>`
    : '';
  const fieldBadgeHtml = it.locationType === 'field'
    ? '<span class="ev-loc-badge-field" style="font-size:0.64rem; padding:2px 6px;">🚐 ภาคสนาม</span>'
    : '';

  const addSessionBtnHtml = (showAddSessionBtn && !isViewerRole())
    ? `<button type="button" class="btn-add-session" onclick="event.stopPropagation(); openAddSpecialSessionByKey('${escapeHtml(dateStr)}', '${escapeHtml(itemKey)}')" title="เพิ่มช่วงต่อในงานพิเศษนี้">
        <i class="bi bi-plus-lg"></i> เพิ่มช่วง
      </button>`
    : '';

  // แสดงชื่อพิธีกรบนการ์ดรายการเสมอ (เฉพาะ "พิธีถวายภัตตาหารเป็นสังฆทาน" ถ้าไม่มีพิธีกรให้ขึ้น "เปิดเทป")
  const detailExportHtml = (detailLine && !isSpecial)
    ? `<div class="mt-1 opacity-75" style="font-size:0.74rem;">${escapeHtml(detailLine)}</div>`
    : '';
  const mcList = [it.host1, it.host2].filter(x => x && x !== '-' && x !== 'ไม่มีคิวพิธีกร').join(', ');
  const isFoodOfferingProg = (it.fullProgram || '').includes('ถวายภัตตาหาร');
  let hostLineHtml = '';
  if (mcList) {
    hostLineHtml = `<div class="prog-host-line" title="${escapeHtml(mcList)}"><i class="bi bi-mic-fill"></i><span>${escapeHtml(mcList)}</span></div>`;
  } else if (isFoodOfferingProg) {
    hostLineHtml = '<div class="prog-host-line prog-host-tape"><i class="bi bi-collection-play-fill"></i><span>เปิดเทป</span></div>';
  }

  const dragAttrs = canDrag
    ? `draggable="true" ondragstart="onQueueDragStart(event, '${escapeHtml(dateStr)}', '${escapeHtml(itemKey)}')" ondragend="onQueueDragEnd(event)" ontouchstart="onPillTouchStart(event, '${escapeHtml(dateStr)}', '${escapeHtml(itemKey)}')" ontouchmove="onPillTouchMove(event)" ontouchend="onPillTouchEnd(event)" ontouchcancel="cancelTouchDrag()"`
    : '';

  return `<div class="prog-pill ${cls} ${clipClass}" ${dragAttrs} onclick="event.stopPropagation(); onProgramPillClick('${escapeHtml(dateStr)}', '${escapeHtml(itemKey)}')" title="${clipLabel} • คลิกเพื่อดูรายละเอียด${canDrag ? ' (หรือลากเพื่อย้ายวัน)' : ''}">
    <div class="prog-pill-body">
      <div class="prog-header-wrap">
        <span class="prog-title-main">${escapeHtml(cardTitle)}</span>
        <div class="prog-time-row">
          ${timeBadgeHtml}
          ${fieldBadgeHtml}
          ${addSessionBtnHtml}
        </div>
      </div>
      ${hostLineHtml}
      <div class="prog-export-meta">
        ${detailExportHtml}
      </div>
    </div>
    ${liveClipHtml}
  </div>`;
}

function renderGrid(year, month) {
  const grid = document.getElementById('calendarGrid');
  const agenda = document.getElementById('mobileAgendaList');
  renderedItemsLookup = {};

  const firstDay = new Date(year, month - 1, 1).getDay();
  const daysInMonth = new Date(year, month, 0).getDate();
  const now = new Date();
  const todayStr = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
  const viewer = isViewerRole();

  const gridChunks = [];
  const agendaChunks = [];

  for (let i = 0; i < firstDay; i++) {
    gridChunks.push('<div class="day-card empty-slot"></div>');
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = year + '-' + String(month).padStart(2, '0') + '-' + String(day).padStart(2, '0');
    const rawItems = filteredMonthData[dateStr] || [];
    const items = [...rawItems].sort((a, b) => timeToMinutes(a.startTime || '09:00') - timeToMinutes(b.startTime || '09:00'));

    const isToday = (dateStr === todayStr);
    const dowIndex = new Date(year, month - 1, day).getDay();
    const isWeekend = (dowIndex === 0 || dowIndex === 6);
    const isTodayClass = isToday ? 'is-today' : '';
    const weekendClass = isWeekend ? 'is-weekend' : '';
    const todayBadge = isToday ? '<span class="today-dot ms-1">วันนี้</span>' : '';
    const dowColor = dowIndex === 0 ? 'text-danger' : (dowIndex === 6 ? 'text-primary' : '');
    const wp = getThaiWanPhraInfo(dateStr);
    const wpDesktopHtml = wp
      ? `<div class="wan-phra-desktop-pill" title="วันพระ ${escapeHtml(wp.fullText)}${wp.holiday ? ' (' + escapeHtml(wp.holiday) + ')' : ''}">
          <span class="wan-phra-dot"></span>
          <span>วันพระ</span>
          <span class="opacity-75">${escapeHtml(wp.holiday || wp.shortPhase)}</span>
        </div>`
      : '';
    const wpMobileHtml = wp
      ? `<div class="wan-phra-mobile-wrap" title="วันพระ ${escapeHtml(wp.fullText)}${wp.holiday ? ' (' + escapeHtml(wp.holiday) + ')' : ''}">
          <span class="wan-phra-badge">วันพระ</span>
          <span class="wan-phra-phase">${escapeHtml(wp.holiday ? wp.holiday.replace(/^วัน/, '') : wp.shortPhase)}</span>
        </div>`
      : '';

    // หา index สุดท้ายของแต่ละชื่องานพิเศษในวันนั้น เพื่อแสดงปุ่ม "+ เพิ่มช่วง" เฉพาะการ์ดช่วงล่าสุดใบเดียว
    const lastSpecialIdxByEvent = {};
    items.forEach((it, idx) => {
      const meta = parseQueueDisplayMeta(it);
      if (meta.isSpecial) {
        lastSpecialIdxByEvent[meta.mainProgTitle] = idx;
      }
    });

    const pillsHtml = items.map((it, idx) => {
      const key = `${dateStr}_${idx}`;
      renderedItemsLookup[key] = it;
      const meta = parseQueueDisplayMeta(it);
      const showAddSession = meta.isSpecial && lastSpecialIdxByEvent[meta.mainProgTitle] === idx;
      return createProgramPillHtml(dateStr, it, key, showAddSession);
    }).join('');

    const dayClickAttr = viewer ? '' : `onclick="openAddQueueModal('${dateStr}')"`;
    const dropAttrs = viewer
      ? ''
      : `data-drop-date="${dateStr}" ondragover="onDayDragOver(event)" ondragleave="onDayDragLeave(event)" ondrop="onDayDrop(event, '${dateStr}')"`;

    const addBtnDesktop = viewer ? '' : `
      <button type="button" class="btn-day-icon" onclick="event.stopPropagation(); openAddQueueModal('${dateStr}')" title="เพิ่มรายการใหม่ในวันที่ ${day}">
        <i class="bi bi-plus"></i>
      </button>`;
    const addBtnMobile = viewer ? '' : `
      <button type="button" class="btn btn-sm btn-light border py-0 px-2 small text-primary fw-semibold" style="font-size:0.76rem;" onclick="openAddQueueModal('${dateStr}')">
        <i class="bi bi-plus-lg"></i> เพิ่ม
      </button>`;
    const copyBtnMobile = items.length > 0 ? `
      <button type="button" class="btn btn-sm btn-light border py-0 px-2 small text-success fw-semibold" style="font-size:0.76rem;" onclick="exportDailyText('${dateStr}')" title="คัดลอกข้อความหมายงานส่ง LINE/SMS">
        <i class="bi bi-clipboard"></i> คัดลอกหมายงาน
      </button>` : '';

    gridChunks.push(`
      <div class="day-card ${isTodayClass} ${weekendClass} ${wp ? 'is-wan-phra' : ''}" id="daycard_${dateStr}" ${dayClickAttr} ${dropAttrs}>
        <div class="day-number">
          <div><span class="${dowColor}">${day}</span>${todayBadge}</div>
          <div class="d-flex align-items-center gap-1">
            ${items.length > 0 ? `<button type="button" class="btn-day-icon btn-day-copy" onclick="event.stopPropagation(); exportDailyText('${dateStr}')" title="คัดลอกข้อความหมายงานวันที่ ${day}">
              <i class="bi bi-clipboard"></i>
            </button>` : ''}
            ${addBtnDesktop}
          </div>
        </div>
        ${wpDesktopHtml}
        ${pillsHtml}
      </div>`);

    const emptyAgendaMsg = viewer
      ? '<div class="text-muted small py-1">ไม่มีคิวงาน</div>'
      : `<div class="text-muted small py-1" style="cursor:pointer;" onclick="openAddQueueModal('${dateStr}')">ว่าง (แตะเพิ่มรายการ)</div>`;

    agendaChunks.push(`
      <div class="agenda-card ${isTodayClass} ${wp ? 'is-wan-phra' : ''}" id="agenda_${dateStr}" data-drop-date="${dateStr}">
        <div class="agenda-date-col">
          <div class="agenda-date-box">
            <span class="agenda-dow ${dowColor}">${DAYS_TH_SHORT[dowIndex]}</span>
            <span class="agenda-dom">${day}</span>
          </div>
          ${wpMobileHtml}
        </div>
        <div class="agenda-content">
          <div class="d-flex justify-content-between align-items-center mb-1">
            <div>${isToday ? '<span class="today-dot">วันนี้</span>' : ''}</div>
            <div class="d-flex align-items-center gap-1">
              ${copyBtnMobile}
              ${addBtnMobile}
            </div>
          </div>
          ${pillsHtml || emptyAgendaMsg}
        </div>
      </div>`);
  }

  grid.innerHTML = gridChunks.join('');
  agenda.innerHTML = agendaChunks.join('');

  applyMainCalendarViewUI(year, month);

  if (pendingHighlightDate) {
    const target = pendingHighlightDate;
    pendingHighlightDate = '';
    setTimeout(() => scrollToSpecificDate(target), 220);
  } else if (mainCalViewMode !== 'mini') {
    const todayEl = document.getElementById('agenda_' + todayStr);
    if (todayEl && window.innerWidth <= 768) {
      setTimeout(() => todayEl.scrollIntoView({ behavior: 'smooth', block: 'center' }), 260);
    }
  }
}

function toggleMainCalendarViewMode() {
  mainCalViewMode = (mainCalViewMode === 'mini') ? 'default' : 'mini';
  try { localStorage.setItem('mc_queue_cal_view_mode', mainCalViewMode); } catch (e) {}
  const pickerVal = document.getElementById('monthPicker').value;
  if (pickerVal) {
    const [y, m] = pickerVal.split('-').map(Number);
    applyMainCalendarViewUI(y, m);
  }
}

function selectMainMiniCalDate(dateStr) {
  mainMiniSelectedDate = dateStr;
  const pickerVal = document.getElementById('monthPicker').value;
  if (pickerVal) {
    const [y, m] = pickerVal.split('-').map(Number);
    renderMainMiniCalendar(y, m);
  }
}

function applyMainCalendarViewUI(year, month) {
  const cap = document.getElementById('captureArea');
  const miniBox = document.getElementById('mainMiniCalendarView');
  const btn = document.getElementById('btnToggleMainCalView');
  const lbl = document.getElementById('lblToggleMainCalView');
  const isMini = (mainCalViewMode === 'mini');

  if (cap) cap.classList.toggle('mini-cal-mode', isMini);
  if (miniBox) miniBox.classList.toggle('d-none', !isMini);
  if (btn) btn.classList.toggle('is-view-active', isMini);
  if (lbl) lbl.innerText = isMini ? 'มุมมองปฏิทินย่อ' : 'มุมมองวาระงาน';

  if (isMini) {
    renderMainMiniCalendar(year, month);
  }
}

function renderMainMiniCalendar(year, month) {
  const miniBox = document.getElementById('mainMiniCalendarView');
  if (!miniBox) return;
  const ymPrefix = `${year}-${String(month).padStart(2, '0')}`;
  const monthLabel = `${MONTHS_TH[month - 1]} ${year + 543}`;
  const firstDow = new Date(year, month - 1, 1).getDay();
  const daysInMonth = new Date(year, month, 0).getDate();
  const now = new Date();
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const viewer = isViewerRole();

  // เลือกวันเริ่มต้นอัตโนมัติ (วันนี้ถ้าอยู่ในเดือนนี้, ไม่งั้นวันแรกที่มีคิว, ไม่งั้นวันที่ 1)
  if (!mainMiniSelectedDate || !mainMiniSelectedDate.startsWith(ymPrefix + '-')) {
    if (todayStr.startsWith(ymPrefix + '-')) {
      mainMiniSelectedDate = todayStr;
    } else {
      const firstWithQ = Object.keys(filteredMonthData).filter(k => k.startsWith(ymPrefix + '-')).sort()[0];
      mainMiniSelectedDate = firstWithQ || `${ymPrefix}-01`;
    }
  }

  let totalMonthQueues = 0;
  for (const k in filteredMonthData) {
    if (k.startsWith(ymPrefix + '-')) totalMonthQueues += (filteredMonthData[k] || []).length;
  }

  const dows = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];
  let cellsHtml = '';
  for (let i = 0; i < firstDow; i++) cellsHtml += '<div></div>';
  for (let d = 1; d <= daysInMonth; d++) {
    const dStr = `${ymPrefix}-${String(d).padStart(2, '0')}`;
    const dayItems = filteredMonthData[dStr] || [];
    const hasQ = dayItems.length > 0;
    const isSel = (dStr === mainMiniSelectedDate);
    const isToday = (dStr === todayStr);
    const wp = getThaiWanPhraInfo(dStr);

    let cls = 'mc-mini-cell';
    if (isSel) cls += ' is-selected';
    else if (isToday) cls += ' is-today-ring';
    if (hasQ) cls += ' has-queue';

    const dots = [];
    if (hasQ) dots.push('<span class="mc-mini-dot mc-dot-normal"></span>');
    if (wp) dots.push('<span class="mc-mini-dot mc-dot-field"></span>');
    const dotsHtml = `<span class="mc-mini-dots-row">${dots.join('')}</span>`;

    cellsHtml += `<div class="${cls}" style="cursor:pointer;" onclick="selectMainMiniCalDate('${dStr}')"><span>${d}</span>${dotsHtml}</div>`;
  }

  // สร้างลิสต์การ์ดงานของวันที่เลือก
  const selItems = [...(filteredMonthData[mainMiniSelectedDate] || [])].sort(
    (a, b) => timeToMinutes(a.startTime || '09:00') - timeToMinutes(b.startTime || '09:00')
  );
  const lastSpecialIdxByEvent = {};
  selItems.forEach((it, idx) => {
    const meta = parseQueueDisplayMeta(it, mainMiniSelectedDate);
    if (meta.isSpecial) lastSpecialIdxByEvent[meta.mainProgTitle] = idx;
  });
  const selPillsHtml = selItems.map((it, idx) => {
    const key = `${mainMiniSelectedDate}_${idx}`;
    renderedItemsLookup[key] = it;
    const meta = parseQueueDisplayMeta(it, mainMiniSelectedDate);
    const showAddSession = meta.isSpecial && lastSpecialIdxByEvent[meta.mainProgTitle] === idx;
    return createProgramPillHtml(mainMiniSelectedDate, it, key, showAddSession);
  }).join('');

  const wpInfo = getThaiWanPhraInfo(mainMiniSelectedDate);
  const wpBadge = wpInfo
    ? `<span class="badge rounded-pill bg-warning bg-opacity-25 text-dark border border-warning ms-1">วันพระ (${escapeHtml(wpInfo.holiday || wpInfo.shortPhase)})</span>`
    : '';

  miniBox.innerHTML = `
    <div class="mc-mini-cal-card mb-3">
      <div class="d-flex justify-content-between align-items-center mb-2.5">
        <button type="button" class="btn btn-sm btn-light border rounded-3 px-2.5" onclick="stepMonth(-1)">
          <i class="bi bi-chevron-left"></i>
        </button>
        <div class="fw-bold text-dark">
          ${escapeHtml(monthLabel)}
          <span class="badge rounded-pill bg-primary bg-opacity-10 text-primary ms-1">${totalMonthQueues} คิว</span>
        </div>
        <button type="button" class="btn btn-sm btn-light border rounded-3 px-2.5" onclick="stepMonth(1)">
          <i class="bi bi-chevron-right"></i>
        </button>
      </div>
      <div class="mc-mini-dow-grid">
        ${dows.map((w, i) => `<div class="${i === 0 ? 'text-danger' : (i === 6 ? 'text-primary' : '')}">${w}</div>`).join('')}
      </div>
      <div class="mc-mini-days-grid">${cellsHtml}</div>
      <div class="d-flex justify-content-center align-items-center flex-wrap gap-3 mt-2.5 pt-2 border-top text-muted" style="font-size:0.73rem;">
        <span class="d-inline-flex align-items-center gap-1"><span style="width:10px;height:10px;border-radius:3px;background:#2563eb;display:inline-block;"></span>วันที่เลือก</span>
        <span class="d-inline-flex align-items-center gap-1"><span class="mc-mini-dot mc-dot-normal m-0"></span>มีคิวงาน</span>
        <span class="d-inline-flex align-items-center gap-1"><span class="mc-mini-dot mc-dot-field m-0"></span>วันพระ</span>
      </div>
    </div>

    <div class="bg-white rounded-4 border shadow-sm p-3">
      <div class="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-2.5 pb-2 border-bottom">
        <div class="fw-bold text-dark small">
          ${escapeHtml(formatThaiFullDate(mainMiniSelectedDate))}${wpBadge}
        </div>
        <div class="d-flex align-items-center gap-1.5">
          ${selItems.length > 0 ? `<button type="button" class="btn btn-sm btn-light border py-1 px-2.5 small text-success fw-semibold" onclick="exportDailyText('${mainMiniSelectedDate}')"><i class="bi bi-clipboard me-1"></i>คัดลอกหมายงาน</button>` : ''}
          ${viewer ? '' : `<button type="button" class="btn btn-sm btn-primary py-1 px-2.5 small fw-semibold" onclick="openAddQueueModal('${mainMiniSelectedDate}')"><i class="bi bi-plus-lg me-1"></i>เพิ่มคิว</button>`}
        </div>
      </div>
      ${selPillsHtml || `<div class="text-center text-muted py-4 small">${viewer ? 'ไม่มีคิวงานในวันนี้' : 'ยังไม่มีคิวงานในวันนี้ — กดปุ่ม "+ เพิ่มคิว" ด้านบนได้เลยครับ'}</div>`}
    </div>`;
}

// ============================================================================
// 5. DAILY EXPORT TEXT & CLIPBOARD
// ============================================================================

function exportDailyText(dateStr) {
  const items = filteredMonthData[dateStr] || [];
  const [yyyy, mm, dd] = dateStr.split('-').map(Number);
  const dObj = new Date(yyyy, mm - 1, dd);
  const headerTitle = `ตารางงานสตูดิโอ${DAYS_TH[dObj.getDay()]}ที่ ${dd} ${MONTHS_TH[mm - 1]} ${yyyy + 543}`;

  if (items.length === 0) {
    copyTextToClipboard(`${headerTitle}\nไม่มีคิวงานในสตูดิโอ`, `คัดลอกข้อมูลวันที่ ${dd} ${MONTHS_TH[mm - 1]} แล้ว`);
    return;
  }

  const sorted = [...items].sort((a, b) => timeToMinutes(a.startTime || '09:00') - timeToMinutes(b.startTime || '09:00'));

  const blocks = sorted.map((it, idx) => {
    const rawProg = it.fullProgram || '';
    const progCfg = findProgramConfigByFullName(rawProg);
    const isTape = isQueueItemTape(it, dateStr, progCfg);
    const typeLabel = isTape ? 'บันทึกเทป' : 'สด';

    let sTime = it.startTime || '09:00';
    let eTime = it.endTime || '11:00';
    if (progCfg && progCfg.formType === 'fixed_time' && progCfg.defaultStart && progCfg.defaultEnd) {
      sTime = progCfg.defaultStart; eTime = progCfg.defaultEnd;
    } else if (rawProg.includes('บุปพเปตพลี')) { sTime = '10:05'; eTime = '12:30'; }
    else if (rawProg.includes('ถวายภัตตาหาร')) { sTime = '10:30'; eTime = '12:30'; }
    const timeRange = `${sTime} - ${eTime} น.`;

    let cleanTitle = rawProg
      .replace(/^\[(สด|บันทึกเทป|เทป|พิเศษ)\]\s*/, '')
      .replace(/\s*\d{1,2}:\d{2}\s*-\s*\d{1,2}:\d{2}$/, '')
      .trim();

    const guestMeta = resolveAccurateGuestMeta(it, progCfg);
    if (guestMeta.isGuestProg && (guestMeta.guestName || guestMeta.episodeTitle)) {
      cleanTitle = progCfg ? progCfg.name : (cleanTitle.startsWith('สู้ต่อไป') ? 'สู้ต่อไป' : 'ผู้ออกแบบชีวิต');
    }

    const lines = [
      `${idx + 1}) งาน: ${cleanTitle} (${typeLabel})`,
      `เวลา: ${timeRange}`,
      it.locationType === 'field' ? 'สถานที่: ภาคสนาม (นอกสถานที่)' : 'สถานที่: สตูดิโอ'
    ];

    const details = [];
    if (guestMeta.guestName) details.push(`วิทยากร: ${guestMeta.guestName}`);
    if (guestMeta.episodeTitle) details.push(`ชื่อตอน: ${guestMeta.episodeTitle}`);

    const h1 = (it.host1 && it.host1 !== '-' && it.host1 !== 'ไม่มีคิวพิธีกร') ? it.host1 : '';
    const h2 = (it.host2 && it.host2 !== '-' && it.host2 !== 'ไม่มีคิวพิธีกร') ? it.host2 : '';
    if (h1 || h2) {
      details.push(`พิธีกร 1: ${h1 || '-'}`);
      details.push(`พิธีกร 2: ${h2 || '-'}`);
    } else {
      details.push('รูปแบบ: เปิดเทป');
    }

    if (it.note) details.push(`หมายเหตุ: ${it.note}`);
    lines.push(`รายละเอียด:\n${details.join('\n')}`);
    return lines.join('\n');
  });

  const finalText = `${headerTitle}\n\n` + blocks.join('\n\n');
  copyTextToClipboard(finalText, `คัดลอกหมายงานวันที่ ${dd} ${MONTHS_TH[mm - 1]} แล้ว`);
}

function copyTextToClipboard(text, successLabel) {
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(text)
      .then(() => showToast(successLabel))
      .catch(() => fallbackCopyText(text, successLabel));
  } else {
    fallbackCopyText(text, successLabel);
  }
}

function fallbackCopyText(text, successLabel) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.left = '-9999px';
  document.body.appendChild(ta);
  ta.focus();
  ta.select();
  try {
    document.execCommand('copy');
    showToast(successLabel);
  } catch (e) {
    showToast('คัดลอกอัตโนมัติไม่ได้ กรุณาลองใหม่', 'warning');
  }
  document.body.removeChild(ta);
}

// ============================================================================
// 6. SMART FINDER & NAVIGATION
// ============================================================================

function openSmartFinder() {
  document.getElementById('navTabSearch').classList.add('active');
  smartFinderModal.show();
  setTimeout(() => {
    document.getElementById('sfSearchInput').focus();
    runSmartFinder();
  }, 220);
}

function clearSmartFinder() {
  document.getElementById('sfSearchInput').value = '';
  document.getElementById('sfDateJump').value = '';
  runSmartFinder();
}

function jumpToDateFromFinder() {
  const val = document.getElementById('sfDateJump').value;
  if (!val) return;
  smartFinderModal.hide();
  navigateToDate(val);
}

function navigateToDate(dateStr) {
  const [yyyy, mm] = dateStr.split('-');
  const targetMonth = `${yyyy}-${mm}`;
  const picker = document.getElementById('monthPicker');

  if (picker.value !== targetMonth) {
    pendingHighlightDate = dateStr;
    setPickerMonthValue(targetMonth);
    document.getElementById('programSelect').value = 'รวมทุกรายการ';
    loadCalendar();
  } else {
    if (document.getElementById('programSelect').value !== 'รวมทุกรายการ') {
      document.getElementById('programSelect').value = 'รวมทุกรายการ';
      applyProgramFilterAndRender();
    }
    scrollToSpecificDate(dateStr);
  }
}

function scrollToSpecificDate(dateStr) {
  if (mainCalViewMode === 'mini') {
    selectMainMiniCalDate(dateStr);
    const miniBox = document.getElementById('mainMiniCalendarView');
    if (miniBox) miniBox.scrollIntoView({ behavior: 'smooth', block: 'start' });
    return;
  }
  const mobileEl = document.getElementById('agenda_' + dateStr);
  const targetEl = (mobileEl && window.innerWidth <= 768) ? mobileEl : document.getElementById('daycard_' + dateStr);
  if (targetEl) {
    targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    targetEl.style.transition = 'box-shadow 0.3s ease';
    targetEl.style.boxShadow = '0 0 0 3px #f59e0b';
    setTimeout(() => { targetEl.style.boxShadow = ''; }, 1800);
  }
}

function runSmartFinder() {
  const q = document.getElementById('sfSearchInput').value.trim().toLowerCase();
  const countEl = document.getElementById('sfResultCount');
  const listEl = document.getElementById('sfResultsList');

  if (!q) {
    countEl.innerText = 'พิมพ์คำค้นหาด้านบน (เช่น ชื่อวิทยากร, พิธีกร, ชื่อรายการ) หรือเลือกวันที่เพื่อข้ามไปดูทันที';
    listEl.innerHTML = '';
    return;
  }

  const matches = allSearchIndex.filter(it => {
    const thaiDate = formatThaiShortDate(it.dateStr).toLowerCase();
    const haystack = [
      it.dateStr, thaiDate, it.fullProgram, it.host1, it.host2, it.guestName, it.episodeTitle, it.note
    ].join(' ').toLowerCase();
    return haystack.includes(q);
  });

  matches.sort((a, b) => b.dateStr.localeCompare(a.dateStr));

  if (matches.length === 0) {
    countEl.innerText = `ไม่พบรายการที่ตรงกับ "${q}"`;
    listEl.innerHTML = '<div class="text-center text-muted py-4 bg-white rounded-3 border">ลองค้นด้วยคำสั้นๆ เช่น ชื่อเล่นพิธีกร หรือชื่อวิทยากร</div>';
    return;
  }

  countEl.innerText = `พบทั้งหมด ${matches.length} รายการ (แตะเพื่อเปิดดูในตาราง)`;
  listEl.innerHTML = matches.slice(0, 40).map(it => {
    const mc = [it.host1, it.host2].filter(x => x && x !== '-' && x !== 'ไม่มีคิวพิธีกร').join(', ');
    return `
      <div class="sf-result-card" onclick="smartFinderModal.hide(); navigateToDate('${escapeHtml(it.dateStr)}');">
        <div class="d-flex justify-content-between align-items-center mb-1">
          <span class="badge bg-primary bg-opacity-10 text-primary fw-semibold">${escapeHtml(formatThaiShortDate(it.dateStr))}</span>
          <span class="small text-muted"><i class="bi bi-arrow-right-circle"></i> ไปที่วันนี้</span>
        </div>
        <div class="fw-bold text-dark">${escapeHtml(it.fullProgram)}</div>
        ${it.guestName ? `<div class="small text-dark mt-1"><i class="bi bi-person-fill text-warning me-1"></i>วิทยากร: ${escapeHtml(it.guestName)}${it.episodeTitle ? ' (' + escapeHtml(it.episodeTitle) + ')' : ''}</div>` : ''}
        ${mc ? `<div class="small text-muted mt-1"><i class="bi bi-mic-fill me-1"></i>พิธีกร: ${escapeHtml(mc)}</div>` : ''}
      </div>`;
  }).join('');
}

function goToToday() {
  directoryModal.hide();
  smartFinderModal.hide();

  const now = new Date();
  const currentMonthVal = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
  const todayStr = currentMonthVal + '-' + String(now.getDate()).padStart(2, '0');
  const picker = document.getElementById('monthPicker');

  if (picker.value !== currentMonthVal) {
    pendingHighlightDate = todayStr;
    setPickerMonthValue(currentMonthVal);
    loadCalendar();
  } else {
    scrollToSpecificDate(todayStr);
  }
}

// ============================================================================
// 6.5 QUEUE DETAIL POPUP, DRAG & DROP, AND MOVE DATE
// ============================================================================

function onProgramPillClick(dateStr, itemKey) {
  if (touchDragState.justDragged) {
    touchDragState.justDragged = false;
    return;
  }
  openQueueDetailModalByKey(dateStr, itemKey);
}

function openQueueDetailModalByKey(dateStr, itemKey) {
  const it = renderedItemsLookup[itemKey];
  if (!it) return;

  activeDetailContext = { dateStr, itemKey, item: it };
  const { cls, isTape, typeLabel, isSpecial, mainProgTitle, cardTitle, detailLine, timeText, progCfg } = parseQueueDisplayMeta(it, dateStr);
  const viewer = isViewerRole();

  document.getElementById('qdDateSubtitle').innerText = formatThaiFullDateWithWanPhra(dateStr);

  // แถบสถานะรายการด้านบน (รายการถ่ายทอดสด / รายการบันทึกเทป)
  const typeBanner = document.getElementById('qdTypeBanner');
  if (isTape) {
    typeBanner.innerText = 'รายการบันทึกเทป';
    typeBanner.className = 'qd-type-banner qd-banner-tape mb-3';
  } else if (typeLabel === 'รายการพิเศษ') {
    typeBanner.innerText = 'รายการพิเศษ (ถ่ายทอดสด)';
    typeBanner.className = 'qd-type-banner qd-banner-live mb-3';
  } else {
    typeBanner.innerText = 'รายการถ่ายทอดสด';
    typeBanner.className = 'qd-type-banner qd-banner-live mb-3';
  }

  const hero = document.getElementById('qdHeroCard');
  hero.className = `qd-hero-card mb-3 ${cls}`;

  document.getElementById('qdProgramTitle').innerText = cardTitle;
  document.querySelector('#qdTimeBadge span').innerText = timeText ? `${timeText} น.` : 'ไม่ระบุเวลา';
  const locBadgeEl = document.getElementById('qdLocationBadge');
  if (locBadgeEl) {
    locBadgeEl.classList.toggle('d-none', it.locationType !== 'field');
  }

  const scriptBlockEl = document.getElementById('qdScriptBlock');
  if (scriptBlockEl) {
    const hasScript = !!(it.scriptName || it.scriptUrl || it.scriptContent);
    if (hasScript) {
      scriptBlockEl.innerHTML = `
        <button type="button" class="mc-script-btn" onclick="queueDetailModal.hide(); setTimeout(() => openQueueScriptViewer('${escapeHtml(dateStr)}', '${escapeHtml(String(it.rowIdx))}'), 180);">
          <i class="bi bi-file-earmark-text-fill"></i> เปิดดู / ดาวน์โหลดบทรายการ (${escapeHtml(it.scriptName || 'สคริปต์')})
        </button>`;
      scriptBlockEl.classList.remove('d-none');
    } else {
      scriptBlockEl.innerHTML = '';
      scriptBlockEl.classList.add('d-none');
    }
  }

  // รายละเอียดทั้งหมดวางรวมในการ์ดรายการ (ซ่อนหัวข้อซ้ำหากแสดงในชื่อรายการหรือชื่อวิทยากรแล้ว)
  let hasAnyMeta = false;
  const guestMeta = resolveAccurateGuestMeta(it, progCfg);
  const hasGuestInfo = !!(guestMeta.guestName || guestMeta.episodeTitle);

  const subEl = document.getElementById('qdProgramSubtitle');
  const showSubtitle = detailLine && !isSpecial && !hasGuestInfo;
  if (showSubtitle) {
    subEl.innerText = detailLine;
    subEl.classList.remove('d-none');
    hasAnyMeta = true;
  } else {
    subEl.classList.add('d-none');
  }

  const guestBlock = document.getElementById('qdGuestBlock');
  const epEl = document.getElementById('qdEpisodeTitle');
  if (hasGuestInfo) {
    document.getElementById('qdGuestName').innerText = guestMeta.guestName ? `วิทยากร: ${guestMeta.guestName}` : '';
    if (guestMeta.episodeTitle) {
      epEl.innerText = `ตอน: ${guestMeta.episodeTitle}`;
      epEl.classList.remove('d-none');
    } else {
      epEl.classList.add('d-none');
    }
    guestBlock.classList.remove('d-none');
    hasAnyMeta = true;
  } else {
    guestBlock.classList.add('d-none');
  }

  const noteBlock = document.getElementById('qdNoteBlock');
  if (it.note) {
    document.getElementById('qdNoteText').innerText = it.note;
    noteBlock.classList.remove('d-none');
    hasAnyMeta = true;
  } else {
    noteBlock.classList.add('d-none');
  }

  document.getElementById('qdMetaDetails').classList.toggle('d-none', !hasAnyMeta);

  // Hosts with clean circular call icon button
  const hostsBox = document.getElementById('qdHostsContainer');
  const h1 = (it.host1 && it.host1 !== '-' && it.host1 !== 'ไม่มีคิวพิธีกร') ? it.host1 : '';
  const h2 = (it.host2 && it.host2 !== '-' && it.host2 !== 'ไม่มีคิวพิธีกร') ? it.host2 : '';
  const hostRows = [];

  [[1, h1, it.host1Status, it.host1Reason], [2, h2, it.host2Status, it.host2Reason]].forEach(([, name, st, rsn]) => {
    if (!name) return;
    const info = findHostInfo(name);
    const phone = info ? formatDisplayPhone(info.phone) : '-';
    const phoneBtn = (phone && phone !== '-')
      ? `<a href="${escapeHtml(cleanTelHref(phone))}" class="qd-call-btn" aria-label="โทรหา ${escapeHtml(name)}" title="โทรหา ${escapeHtml(name)} (${escapeHtml(phone)})"><i class="bi bi-telephone-fill"></i></a>`
      : '';
    let stBadge = '';
    if (isSpecial) {
      if (st === 'confirmed') stBadge = '<span class="confirm-chip confirm-chip-ok">✓ ยืนยันแล้ว</span>';
      else stBadge = '<span class="confirm-chip confirm-chip-pending">⏳ รอยืนยัน</span>';
    }
    hostRows.push(`
      <div class="qd-host-row">
        <div class="d-flex align-items-center gap-2 min-w-0 flex-wrap">
          <div class="qd-host-name text-truncate">${escapeHtml(name)}</div>
          ${stBadge}
        </div>
        ${phoneBtn}
      </div>`);
  });

  if (hostRows.length === 0) {
    hostsBox.innerHTML = '<div class="qd-detail-value text-muted"><i class="bi bi-collection-play me-1"></i>เปิดเทป / ไม่มีคิวพิธีกร</div>';
  } else {
    hostsBox.innerHTML = hostRows.join('');
  }

  // Updated By
  const updBlock = document.getElementById('qdUpdatedByBlock');
  if (it.updatedBy) {
    document.getElementById('qdUpdatedByText').innerText = it.updatedBy;
    updBlock.classList.remove('d-none');
  } else {
    updBlock.classList.add('d-none');
  }

  document.getElementById('btnQdAddSession').classList.toggle('d-none', viewer || !isSpecial);
  document.getElementById('btnQdEdit').classList.toggle('d-none', viewer);
  document.getElementById('btnQdMove').classList.toggle('d-none', viewer);

  queueDetailModal.show();
}

function openAddSpecialSessionByKey(dateStr, itemKey) {
  const it = renderedItemsLookup[itemKey];
  if (!it) return;
  const meta = parseQueueDisplayMeta(it);
  openAddSpecialSession(dateStr, meta.mainProgTitle, it.endTime || '12:00');
}

function openAddSpecialSessionFromDetail() {
  if (!activeDetailContext) return;
  const { dateStr, item } = activeDetailContext;
  const meta = parseQueueDisplayMeta(item);
  queueDetailModal.hide();
  setTimeout(() => openAddSpecialSession(dateStr, meta.mainProgTitle, item.endTime || '12:00'), 180);
}

function openAddSpecialSession(dateStr, eventName, prevEndTime) {
  openAddQueueModal(dateStr);
  const specialProg = getActivePrograms().find(p => p.formType === 'special') ||
    programsConfig.find(p => p.formType === 'special') ||
    { name: 'รายการพิเศษ' };
  renderQaCategoryOptions(specialProg.name);
  const catSelect = document.getElementById('qaCategorySelect');
  catSelect.value = specialProg.name;
  onQaCategoryChange(false);

  document.getElementById('qaModalTitle').innerHTML =
    '<i class="bi bi-plus-circle me-2"></i>เพิ่มช่วงรายการพิเศษ';
  document.getElementById('qaEventName').value = eventName || '';
  document.getElementById('qaSessionName').value = '';

  // ตั้งเวลาเริ่มต่อจากช่วงก่อนหน้าอัตโนมัติ (ปรับแก้เองได้)
  let startMin = timeToMinutes(prevEndTime || '12:00');
  if (startMin >= 23 * 60) startMin = 21 * 60;
  let endMin = Math.min(startMin + 120, 23 * 60 + 30);
  const fmt = mins => String(Math.floor(mins / 60)).padStart(2, '0') + ':' + String(mins % 60).padStart(2, '0');
  document.getElementById('qaStartTime').value = fmt(startMin);
  document.getElementById('qaEndTime').value = fmt(endMin);

  updateLiveConflictBanner();
  setTimeout(() => {
    const sesEl = document.getElementById('qaSessionName');
    if (sesEl) sesEl.focus();
  }, 260);
}

function openEditQueueFromDetail() {
  if (!activeDetailContext) return;
  const { dateStr, itemKey } = activeDetailContext;
  queueDetailModal.hide();
  setTimeout(() => openEditQueueModalByKey(dateStr, itemKey), 180);
}

function openMoveDateFromDetail() {
  if (!activeDetailContext) return;
  const { dateStr, item } = activeDetailContext;
  queueDetailModal.hide();
  setTimeout(() => openMoveDateModal(dateStr, item, dateStr), 180);
}

function detectMoveConflicts(item, targetDateStr, fromDateStr) {
  if (!targetDateStr || targetDateStr === fromDateStr) return [];
  const existing = allMonthData[targetDateStr] || [];
  const itemCfg = findProgramConfigByFullName(item.fullProgram || '');
  let sStr = item.startTime || '09:00';
  let eStr = item.endTime || '11:00';
  if (itemCfg && itemCfg.formType === 'fixed_time' && itemCfg.defaultStart && itemCfg.defaultEnd) {
    sStr = itemCfg.defaultStart; eStr = itemCfg.defaultEnd;
  } else if ((item.fullProgram || '').includes('บุปพเปตพลี')) { sStr = '10:05'; eStr = '12:30'; }
  else if ((item.fullProgram || '').includes('ถวายภัตตาหาร')) { sStr = '10:30'; eStr = '12:30'; }

  const sMin = timeToMinutes(sStr);
  const eMin = timeToMinutes(eStr);
  const conflicts = [];

  existing.forEach(it => {
    const itCfg = findProgramConfigByFullName(it.fullProgram || '');
    let itStart = it.startTime || '09:00';
    let itEnd = it.endTime || '11:00';
    if (itCfg && itCfg.formType === 'fixed_time' && itCfg.defaultStart && itCfg.defaultEnd) {
      itStart = itCfg.defaultStart; itEnd = itCfg.defaultEnd;
    } else if ((it.fullProgram || '').includes('บุปพเปตพลี')) { itStart = '10:05'; itEnd = '12:30'; }
    else if ((it.fullProgram || '').includes('ถวายภัตตาหาร')) { itStart = '10:30'; itEnd = '12:30'; }

    if (sMin < timeToMinutes(itEnd) && eMin > timeToMinutes(itStart)) {
      const hostOverlap = [];
      if (item.host1 && (item.host1 === it.host1 || item.host1 === it.host2)) hostOverlap.push(item.host1);
      if (item.host2 && (item.host2 === it.host1 || item.host2 === it.host2)) hostOverlap.push(item.host2);
      const itemLoc = item.locationType || 'studio';
      const itLoc = it.locationType || 'studio';
      // อนุญาตให้ทีมสตูดิโอและทีมภาคสนามออกอากาศคู่ขนานกันได้ ยกเว้นใช้พิธีกรคนเดียวกันซ้ำ
      if (itemLoc !== itLoc && hostOverlap.length === 0) return;

      let msg = `${it.fullProgram} (${itStart}-${itEnd})`;
      if (hostOverlap.length > 0) msg += ` [พิธีกรซ้ำ: ${hostOverlap.join(', ')}]`;
      conflicts.push(msg);
    }
  });
  return conflicts;
}

function openMoveDateModal(fromDateStr, item, presetTargetDate) {
  if (isViewerRole() || !item) return;
  activeMoveContext = { fromDateStr, item };
  const { mainProgTitle, timeText } = parseQueueDisplayMeta(item);

  document.getElementById('mdProgramTitle').innerText = mainProgTitle;
  document.getElementById('mdTimeRange').innerText = timeText ? `${timeText} น.` : 'เวลาเดิม';
  document.getElementById('mdFromDateLabel').innerText = formatThaiShortDate(fromDateStr);

  const dateInput = document.getElementById('mdTargetDate');
  dateInput.value = presetTargetDate || fromDateStr;
  onMoveTargetDateChange();

  const btn = document.getElementById('btnConfirmMoveDate');
  btn.disabled = false;
  btn.innerHTML = '<i class="bi bi-check2-circle"></i> ยืนยันย้ายวัน';

  moveDateModal.show();
}

function onMoveTargetDateChange() {
  if (!activeMoveContext) return;
  const targetVal = document.getElementById('mdTargetDate').value;
  const labelEl = document.getElementById('mdTargetDateThai');
  const warnBox = document.getElementById('mdConflictWarning');

  if (!targetVal) {
    labelEl.innerText = '';
    warnBox.classList.add('d-none');
    return;
  }

  labelEl.innerText = formatThaiFullDate(targetVal);

  if (targetVal === activeMoveContext.fromDateStr) {
    warnBox.innerHTML = '<i class="bi bi-info-circle me-1"></i>กรุณาเลือกวันที่ใหม่ที่ต่างจากวันเดิม';
    warnBox.classList.remove('d-none');
    return;
  }

  const conflicts = detectMoveConflicts(activeMoveContext.item, targetVal, activeMoveContext.fromDateStr);
  if (conflicts.length > 0) {
    warnBox.innerHTML = '<div class="fw-bold mb-1"><i class="bi bi-exclamation-triangle-fill me-1"></i>พบช่วงเวลาทับซ้อนในวันปลายทาง:</div>' +
      conflicts.map(c => `<div>• ${escapeHtml(c)}</div>`).join('');
    warnBox.classList.remove('d-none');
  } else {
    warnBox.classList.add('d-none');
  }
}

function confirmMoveQueueDate() {
  if (isMovingQueue || !activeMoveContext) return;
  const toDateStr = document.getElementById('mdTargetDate').value;
  const { fromDateStr, item } = activeMoveContext;

  if (!toDateStr) {
    showToast('กรุณาเลือกวันที่ปลายทาง', 'warning');
    return;
  }
  if (toDateStr === fromDateStr) {
    showToast('วันที่ปลายทางต้องไม่ซ้ำกับวันเดิม', 'warning');
    return;
  }

  const conflicts = detectMoveConflicts(item, toDateStr, fromDateStr);
  if (conflicts.length > 0) {
    showToast('เวลาปลายทางทับซ้อนกับรายการอื่น กรุณาเลือกวันอื่น', 'warning');
    return;
  }

  isMovingQueue = true;
  const btn = document.getElementById('btnConfirmMoveDate');
  btn.disabled = true;
  btn.innerHTML = '<span class="spinner-border spinner-border-sm"></span> กำลังย้ายวัน...';

  const payload = {
    fromDateStr,
    toDateStr,
    rowIdx: item.rowIdx,
    fullProgramName: item.fullProgram,
    eventId: item.eventId || '',
    guestName: item.guestName || '',
    startTime: item.startTime || '',
    endTime: item.endTime || ''
  };

  callGasApi('moveQueueDate', { payload })
    .then(res => {
      isMovingQueue = false;
      if (res && res.success) {
        moveDateModal.hide();
        showToast(res.message || `ย้ายไปวันที่ ${formatThaiShortDate(toDateStr)} แล้ว`);
        const [toY, toM] = toDateStr.split('-');
        const targetMonth = `${toY}-${toM}`;
        pendingHighlightDate = toDateStr;
        if (document.getElementById('monthPicker').value !== targetMonth) {
          setPickerMonthValue(targetMonth);
        }
        loadCalendar();
      } else {
        btn.disabled = false;
        btn.innerHTML = '<i class="bi bi-check2-circle"></i> ยืนยันย้ายวัน';
        showToast((res && res.message) ? res.message : 'ย้ายวันไม่สำเร็จ', 'error');
      }
    })
    .catch(err => {
      isMovingQueue = false;
      btn.disabled = false;
      btn.innerHTML = '<i class="bi bi-check2-circle"></i> ยืนยันย้ายวัน';
      if (err && err.authRequired) return;
      showToast('ย้ายวันไม่สำเร็จ: ' + err.message, 'error');
    });
}

// Desktop HTML5 Drag & Drop
function onQueueDragStart(event, fromDateStr, itemKey) {
  if (isViewerRole()) {
    event.preventDefault();
    return;
  }
  activeDragContext = { fromDateStr, itemKey };
  event.dataTransfer.effectAllowed = 'move';
  event.dataTransfer.setData('text/plain', itemKey);
  event.currentTarget.classList.add('is-dragging');
}

function onQueueDragEnd(event) {
  event.currentTarget.classList.remove('is-dragging');
  document.querySelectorAll('.drop-target-active').forEach(el => el.classList.remove('drop-target-active'));
  activeDragContext = null;
}

function onDayDragOver(event) {
  if (!activeDragContext) return;
  event.preventDefault();
  event.dataTransfer.dropEffect = 'move';
  event.currentTarget.classList.add('drop-target-active');
}

function onDayDragLeave(event) {
  if (!event.currentTarget.contains(event.relatedTarget)) {
    event.currentTarget.classList.remove('drop-target-active');
  }
}

function onDayDrop(event, toDateStr) {
  event.preventDefault();
  event.currentTarget.classList.remove('drop-target-active');
  if (!activeDragContext) return;

  const { fromDateStr, itemKey } = activeDragContext;
  activeDragContext = null;
  if (fromDateStr === toDateStr) return;

  const item = renderedItemsLookup[itemKey];
  if (item) {
    openMoveDateModal(fromDateStr, item, toDateStr);
  }
}

// Mobile Touch Long-Press Drag & Drop (กดค้าง ~420ms เพื่อลากย้ายวันบน iPhone)
function onPillTouchStart(event, fromDateStr, itemKey) {
  if (isViewerRole() || event.touches.length !== 1) return;
  cancelTouchDrag();
  const touch = event.touches[0];
  const pillEl = event.currentTarget;

  touchDragState.fromDateStr = fromDateStr;
  touchDragState.itemKey = itemKey;
  touchDragState.startX = touch.clientX;
  touchDragState.startY = touch.clientY;

  touchDragState.timer = setTimeout(() => {
    const item = renderedItemsLookup[itemKey];
    if (!item) return;
    touchDragState.active = true;
    touchDragState.justDragged = true;
    if (navigator.vibrate) {
      try { navigator.vibrate(25); } catch (e) {}
    }

    const { cls, mainProgTitle, timeText } = parseQueueDisplayMeta(item);
    const ghost = document.createElement('div');
    ghost.className = `touch-drag-ghost ${cls}`;
    ghost.style.left = `${touchDragState.startX}px`;
    ghost.style.top = `${touchDragState.startY}px`;
    ghost.innerHTML = `<div class="fw-bold">${escapeHtml(mainProgTitle)}</div>${timeText ? `<div class="small mt-1">${escapeHtml(timeText)}</div>` : ''}<div class="small opacity-75 mt-1"><i class="bi bi-arrows-move me-1"></i>ลากไปวางวันที่ต้องการ</div>`;
    document.body.appendChild(ghost);
    touchDragState.ghostEl = ghost;
    pillEl.classList.add('is-dragging');
    showToast('ลากไปวางบนวันที่ต้องการย้าย', 'info');
  }, 420);
}

function onPillTouchMove(event) {
  if (!touchDragState.timer && !touchDragState.active) return;
  const touch = event.touches[0];
  if (!touch) return;

  if (!touchDragState.active) {
    // ถ้าผู้ใช้เลื่อนหน้าจอปกติ ยกเลิก timer ทันทีเพื่อไม่ให้กวนการสโครล
    if (Math.hypot(touch.clientX - touchDragState.startX, touch.clientY - touchDragState.startY) > 10) {
      clearTimeout(touchDragState.timer);
      touchDragState.timer = null;
    }
    return;
  }

  event.preventDefault();
  if (touchDragState.ghostEl) {
    touchDragState.ghostEl.style.left = `${touch.clientX}px`;
    touchDragState.ghostEl.style.top = `${touch.clientY}px`;
  }

  // Auto-scroll เมื่อลากใกล้ขอบบนหรือขอบล่างหน้าจอ
  const margin = 90;
  if (touch.clientY < margin) window.scrollBy(0, -14);
  else if (touch.clientY > window.innerHeight - margin) window.scrollBy(0, 14);

  const elUnder = document.elementFromPoint(touch.clientX, touch.clientY);
  const cardUnder = elUnder ? elUnder.closest('[data-drop-date]') : null;

  if (touchDragState.currentTargetEl && touchDragState.currentTargetEl !== cardUnder) {
    touchDragState.currentTargetEl.classList.remove('drop-target-active');
  }
  touchDragState.currentTargetEl = cardUnder;
  if (cardUnder) cardUnder.classList.add('drop-target-active');
}

function onPillTouchEnd() {
  if (touchDragState.timer) {
    clearTimeout(touchDragState.timer);
    touchDragState.timer = null;
  }
  if (!touchDragState.active) return;

  const targetEl = touchDragState.currentTargetEl;
  const fromDateStr = touchDragState.fromDateStr;
  const itemKey = touchDragState.itemKey;
  cancelTouchDrag(true);

  if (targetEl) {
    const toDateStr = targetEl.getAttribute('data-drop-date');
    if (toDateStr && toDateStr !== fromDateStr) {
      const item = renderedItemsLookup[itemKey];
      if (item) openMoveDateModal(fromDateStr, item, toDateStr);
    }
  }
}

function cancelTouchDrag(keepJustDragged = false) {
  if (touchDragState.timer) {
    clearTimeout(touchDragState.timer);
    touchDragState.timer = null;
  }
  if (touchDragState.ghostEl) {
    touchDragState.ghostEl.remove();
    touchDragState.ghostEl = null;
  }
  if (touchDragState.currentTargetEl) {
    touchDragState.currentTargetEl.classList.remove('drop-target-active');
    touchDragState.currentTargetEl = null;
  }
  document.querySelectorAll('.prog-pill.is-dragging').forEach(el => el.classList.remove('is-dragging'));
  touchDragState.active = false;
  if (!keepJustDragged) {
    touchDragState.justDragged = false;
  } else {
    setTimeout(() => { touchDragState.justDragged = false; }, 250);
  }
}

// ============================================================================
// 7. QUEUE ADD / EDIT / DELETE (DOUBLE-SUBMIT & CONFLICT SAFE)
// ============================================================================

function findHostInfo(nameStr) {
  if (!nameStr) return null;
  const clean = nameStr.trim();
  // จับคู่ชื่อเต็ม/displayName ก่อน เพื่อป้องกันชื่อจริงซ้ำกันแล้วดึงเบอร์ผิดคน
  let exact = hostOptions.find(h => h.displayName === clean || h.name === clean);
  if (exact) return exact;
  let prefix = hostOptions.find(h => clean.startsWith(h.name + ' ') || h.name.startsWith(clean + ' '));
  if (prefix) return prefix;
  const firstMatches = hostOptions.filter(h => h.firstName === clean);
  return firstMatches.length === 1 ? firstMatches[0] : null;
}

function displayContact(boxId, hostInfo) {
  const box = document.getElementById(boxId);
  if (!box) return;
  const dispPhone = hostInfo ? formatDisplayPhone(hostInfo.phone) : '-';
  if (hostInfo && dispPhone && dispPhone !== '-') {
    box.innerHTML = `<i class="bi bi-telephone-fill me-1"></i> <a href="${escapeHtml(cleanTelHref(dispPhone))}" class="fw-bold text-primary text-decoration-none">${escapeHtml(dispPhone)}</a>`;
    box.style.display = 'block';
  } else {
    box.style.display = 'none';
    box.innerHTML = '';
  }
}

function buildHostDropdownOptions(excludeName, selectedName, emptyLabel) {
  let html = `<option value="">${escapeHtml(emptyLabel)}</option>`;
  hostOptions.forEach(h => {
    if (h.status === 'Retire' && h.name !== selectedName) return;
    if (h.name === excludeName) return;

    const isSelected = (h.name === selectedName) ? 'selected' : '';
    const safeName = escapeHtml(h.name);
    if (h.status === 'Rest' && h.name !== selectedName) {
      html += `<option value="${safeName}" disabled style="background-color: #fffbeb; color: #92400e;">[Rest] ${safeName}</option>`;
    } else {
      html += `<option value="${safeName}" ${isSelected}>${safeName}</option>`;
    }
  });
  return html;
}

function resetQueueSaveButton(isEdit) {
  const btn = document.getElementById('btnQaSave');
  btn.disabled = false;
  btn.innerHTML = isEdit
    ? '<i class="bi bi-check2-circle"></i><span>บันทึกการแก้ไข</span>'
    : '<i class="bi bi-check2-circle"></i><span>บันทึก & Sync</span>';
}

function openAddQueueModal(dateStr) {
  if (isViewerRole()) {
    showToast('บัญชีของคุณมีสิทธิ์ดูข้อมูลอย่างเดียว', 'warning');
    return;
  }

  isSubmittingQueue = false;
  document.getElementById('qaDate').value = dateStr;
  document.getElementById('qaEditRowIdx').value = '';
  document.getElementById('qaOldProgramName').value = '';
  document.getElementById('qaOldGuestName').value = '';
  document.getElementById('qaOldEventId').value = '';
  document.getElementById('qaRequestId').value = generateRequestId();

  document.getElementById('qaModalTitle').innerHTML =
    '<i class="bi bi-plus-circle me-2"></i>เพิ่มรายการใหม่';
  document.getElementById('qaDateSubtitle').innerText = formatThaiFullDateWithWanPhra(dateStr);
  document.getElementById('qaCategoryGroup').classList.remove('d-none');
  document.getElementById('btnQaDelete').classList.add('d-none');
  document.getElementById('qaUpdatedByInfo').classList.add('d-none');
  document.getElementById('qaConflictWarning').classList.add('d-none');
  document.getElementById('btnQaSave').classList.remove('d-none');
  resetQueueSaveButton(false);

  document.getElementById('qaGuestName').value = '';
  document.getElementById('qaEpisodeTitle').value = '';
  document.getElementById('guestHistoryAlert').classList.add('d-none');
  document.getElementById('qaEventName').value = '';
  document.getElementById('qaSessionName').value = '';
  document.getElementById('qaStartTime').value = '14:00';
  document.getElementById('qaEndTime').value = '16:00';
  document.getElementById('qaLocationType').value = 'studio';
  document.getElementById('qaNote').value = '';
  document.getElementById('qaScriptName').value = '';
  document.getElementById('qaScriptUrl').value = '';
  document.getElementById('qaScriptContent').value = '';
  const scriptFileInput = document.getElementById('qaScriptFileInput');
  if (scriptFileInput) scriptFileInput.value = '';

  renderQaCategoryOptions();
  const filterVal = document.getElementById('programSelect').value;
  const catSelect = document.getElementById('qaCategorySelect');
  catSelect.value = (filterVal && filterVal !== 'รวมทุกรายการ' && getActivePrograms().some(p => p.name === filterVal)) ? filterVal : '';
  onQaCategoryChange(false);

  window._isQaPopulating = true;
  document.getElementById('qaHost1').innerHTML = buildHostDropdownOptions('', '', '-- เปิดเทป / ไม่มี --');
  document.getElementById('qaHost2').innerHTML = buildHostDropdownOptions('', '', '-- เปิดเทป / ไม่มี --');
  window._isQaPopulating = false;

  updateLiveConflictBanner();
  qaModal.show();
}

function openEditQueueModalByKey(dateStr, itemKey) {
  const it = renderedItemsLookup[itemKey];
  if (!it) return;

  isSubmittingQueue = false;
  const full = it.fullProgram || '';
  const viewer = isViewerRole();

  document.getElementById('qaDate').value = dateStr;
  document.getElementById('qaEditRowIdx').value = it.rowIdx || '';
  document.getElementById('qaOldProgramName').value = full;
  document.getElementById('qaOldGuestName').value = it.guestName || '';
  document.getElementById('qaOldEventId').value = it.eventId || '';
  document.getElementById('qaRequestId').value = generateRequestId();

  document.getElementById('qaModalTitle').innerHTML =
    `<i class="bi bi-pencil-square me-2"></i>${viewer ? 'รายละเอียดคิวงาน' : 'แก้ไขรายการ'}`;
  document.getElementById('qaDateSubtitle').innerText = formatThaiFullDateWithWanPhra(dateStr);
  // ใช้รูปแบบฟอร์มเดียวกับหน้าเพิ่มรายการ (แสดง Dropdown เลือกรายการพร้อมค่าเดิมค้างไว้)
  document.getElementById('qaCategoryGroup').classList.remove('d-none');
  document.getElementById('btnQaDelete').classList.toggle('d-none', viewer);
  document.getElementById('btnQaSave').classList.toggle('d-none', viewer);
  resetQueueSaveButton(true);

  if (it.updatedBy) {
    document.getElementById('qaUpdatedByText').innerText = it.updatedBy;
    document.getElementById('qaUpdatedByInfo').classList.remove('d-none');
  } else {
    document.getElementById('qaUpdatedByInfo').classList.add('d-none');
  }

  const matchedProg = findProgramConfigByFullName(full);
  const resolvedCat = matchedProg
    ? matchedProg.name
    : (full.startsWith('[เทป]') ? 'บันทึกเทปอื่นๆ' : 'รายการพิเศษ');
  renderQaCategoryOptions(resolvedCat);
  const catSelect = document.getElementById('qaCategorySelect');
  catSelect.value = resolvedCat;

  onQaCategoryChange(true);

  const formType = matchedProg ? matchedProg.formType : (resolvedCat === 'บันทึกเทปอื่นๆ' ? 'tape_other' : 'special');
  document.getElementById('qaStartTime').value = it.startTime || (matchedProg ? matchedProg.defaultStart : '14:00') || '14:00';
  document.getElementById('qaEndTime').value = it.endTime || (matchedProg ? matchedProg.defaultEnd : '16:00') || '16:00';
  document.getElementById('qaLocationType').value = it.locationType === 'field' ? 'field' : 'studio';
  document.getElementById('qaNote').value = it.note || '';
  document.getElementById('qaScriptName').value = it.scriptName || '';
  document.getElementById('qaScriptUrl').value = it.scriptUrl || '';
  document.getElementById('qaScriptContent').value = it.scriptContent || '';
  const scriptFileInput = document.getElementById('qaScriptFileInput');
  if (scriptFileInput) scriptFileInput.value = '';
  document.getElementById('guestHistoryAlert').classList.add('d-none');
  document.getElementById('qaGuestName').value = '';
  document.getElementById('qaEpisodeTitle').value = '';
  document.getElementById('qaEventName').value = '';
  document.getElementById('qaSessionName').value = '';

  if (formType === 'guest') {
    const gm = resolveAccurateGuestMeta(it, matchedProg);
    document.getElementById('qaGuestName').value = gm.guestName || '';
    document.getElementById('qaEpisodeTitle').value = gm.episodeTitle || '';
    document.getElementById('qaOldGuestName').value = gm.guestName || '';
  } else if (formType === 'segments') {
    let stripped = full
      .replace(/^\[(พิเศษ|เทป|สด)\]\s*/, '')
      .replace(/\s*\d{1,2}:\d{2}-\d{1,2}:\d{2}$/, '')
      .trim();
    if (stripped.startsWith(resolvedCat)) {
      stripped = stripped.slice(resolvedCat.length).trim();
    }
    if (stripped.startsWith('(') && stripped.endsWith(')')) {
      stripped = stripped.slice(1, -1).trim();
    }
    setSentangSegmentValue(stripped, resolvedCat);
  } else if (formType === 'tape_other' || formType === 'special') {
    let stripped = full.replace(/^\[(พิเศษ|เทป|สด)\]\s*/, '').replace(/\s*\d{1,2}:\d{2}-\d{1,2}:\d{2}$/, '').trim();
    const m = stripped.match(/^(.*?)\s*\((.*?)\)$/);
    if (m && m[1]) {
      document.getElementById('qaEventName').value = m[1].trim();
      document.getElementById('qaSessionName').value = m[2].trim();
    } else if (stripped.startsWith('(') && stripped.endsWith(')')) {
      document.getElementById('qaEventName').value = stripped.slice(1, -1).trim();
      document.getElementById('qaSessionName').value = '';
    } else {
      document.getElementById('qaEventName').value = stripped;
      document.getElementById('qaSessionName').value = '';
    }
  }

  window._isQaPopulating = true;
  const h1Match = findHostInfo(it.host1);
  const h2Match = findHostInfo(it.host2);
  const val1 = h1Match ? h1Match.name : (it.host1 || '');
  const val2 = h2Match ? h2Match.name : (it.host2 || '');
  document.getElementById('qaHost1').innerHTML = buildHostDropdownOptions(val2, val1, '-- เปิดเทป / ไม่มี --');
  document.getElementById('qaHost2').innerHTML = buildHostDropdownOptions(val1, val2, '-- เปิดเทป / ไม่มี --');
  document.getElementById('qaHost1').value = val1;
  document.getElementById('qaHost2').value = val2;
  window._isQaPopulating = false;

  updateLiveConflictBanner();
  qaModal.show();
}

function getSegmentsForProgram(programName) {
  const key = (programName || 'เส้นทางบุญ').trim();
  if (programSegmentsMap && Array.isArray(programSegmentsMap[key]) && programSegmentsMap[key].length > 0) {
    return programSegmentsMap[key];
  }
  if (key === 'เส้นทางบุญ') {
    return (sentangSegments && sentangSegments.length > 0) ? sentangSegments : DEFAULT_SENTANG_SEGMENTS;
  }
  return [];
}

function onSentangSegmentChange() {
  const val = document.getElementById('qaSentangSegment').value;
  const otherWrap = document.getElementById('qaSentangOtherWrap');
  const otherInput = document.getElementById('qaSentangOther');
  if (val === 'อื่นๆ') {
    otherWrap.classList.remove('d-none');
    setTimeout(() => otherInput.focus(), 60);
  } else {
    otherWrap.classList.add('d-none');
    otherInput.value = '';
  }
}

function renderSentangSegmentOptions(selectedVal, programName) {
  const sel = document.getElementById('qaSentangSegment');
  if (!sel) return;
  const targetProg = programName || document.getElementById('qaCategorySelect').value || 'เส้นทางบุญ';
  const activeList = getSegmentsForProgram(targetProg);
  const prevVal = selectedVal !== undefined ? selectedVal : sel.value;

  sel.innerHTML = activeList
    .map(name => `<option value="${escapeHtml(name)}">${escapeHtml(name)}</option>`)
    .join('') + '<option value="อื่นๆ">อื่นๆ (ระบุเอง)</option>';

  if (prevVal && (activeList.includes(prevVal) || prevVal === 'อื่นๆ')) {
    sel.value = prevVal;
  } else {
    sel.value = activeList[0] || 'อื่นๆ';
  }
}

function setSentangSegmentValue(savedVal, programName) {
  const targetProg = programName || document.getElementById('qaCategorySelect').value || 'เส้นทางบุญ';
  const activeList = getSegmentsForProgram(targetProg);
  renderSentangSegmentOptions(undefined, targetProg);
  const sel = document.getElementById('qaSentangSegment');
  const otherWrap = document.getElementById('qaSentangOtherWrap');
  const otherInput = document.getElementById('qaSentangOther');
  const clean = (savedVal || '').trim();

  if (clean && activeList.includes(clean)) {
    sel.value = clean;
    otherWrap.classList.add('d-none');
    otherInput.value = '';
  } else if (!clean && activeList.length > 0) {
    sel.value = activeList[0];
    otherWrap.classList.add('d-none');
    otherInput.value = '';
  } else {
    sel.value = 'อื่นๆ';
    otherWrap.classList.remove('d-none');
    otherInput.value = (clean === 'อื่นๆ') ? '' : clean;
  }
}

function getSelectedSentangSegment() {
  const val = document.getElementById('qaSentangSegment').value;
  if (val === 'อื่นๆ') {
    return document.getElementById('qaSentangOther').value.trim();
  }
  return val;
}

function onQaCategoryChange(preserveTime = false) {
  const cat = document.getElementById('qaCategorySelect').value;
  const progCfg = getProgramByName(cat);
  const formType = progCfg ? progCfg.formType : (
    cat === 'พิธีบุปพเปตพลี' || cat === 'พิธีถวายภัตตาหารเป็นสังฆทาน' ? 'fixed_time' :
    cat === 'เส้นทางบุญ' ? 'segments' :
    (cat === 'ผู้ออกแบบชีวิต' || cat === 'สู้ต่อไป') ? 'guest' :
    cat === 'บันทึกเทปอื่นๆ' ? 'tape_other' :
    cat === 'รายการพิเศษ' ? 'special' : (cat ? 'general' : '')
  );

  const sentangSec = document.getElementById('qaSentangSection');
  const guestSec = document.getElementById('qaGuestSection');
  const nameSec = document.getElementById('qaNameSection');
  const sesCol = document.getElementById('qaSesCol');
  const timeSec = document.getElementById('qaTimeSection');
  const evtLabel = document.getElementById('qaEvtLabel');

  sentangSec.classList.add('d-none');
  guestSec.classList.add('d-none');
  nameSec.classList.add('d-none');
  sesCol.classList.remove('d-none');
  timeSec.classList.add('d-none');

  if (!cat) return;

  const defStart = (progCfg && progCfg.defaultStart) || '14:00';
  const defEnd = (progCfg && progCfg.defaultEnd) || '16:00';

  if (formType === 'fixed_time') {
    if (!preserveTime) {
      document.getElementById('qaStartTime').value = defStart;
      document.getElementById('qaEndTime').value = defEnd;
    }
  } else if (formType === 'guest') {
    guestSec.classList.remove('d-none');
    timeSec.classList.remove('d-none');
    if (!preserveTime) {
      document.getElementById('qaStartTime').value = defStart;
      document.getElementById('qaEndTime').value = defEnd;
    }
  } else if (formType === 'segments') {
    sentangSec.classList.remove('d-none');
    timeSec.classList.remove('d-none');
    if (!preserveTime) {
      setSentangSegmentValue('', cat);
      document.getElementById('qaStartTime').value = defStart;
      document.getElementById('qaEndTime').value = defEnd;
    } else {
      renderSentangSegmentOptions(undefined, cat);
    }
  } else if (formType === 'tape_other' || formType === 'special') {
    nameSec.classList.remove('d-none');
    evtLabel.innerText = 'ชื่องาน / ชื่อรายการ';
    timeSec.classList.remove('d-none');
    if (!preserveTime) {
      document.getElementById('qaStartTime').value = defStart;
      document.getElementById('qaEndTime').value = defEnd;
    }
  } else {
    // general program
    timeSec.classList.remove('d-none');
    if (!preserveTime) {
      document.getElementById('qaStartTime').value = defStart;
      document.getElementById('qaEndTime').value = defEnd;
    }
  }
}

function onQaStartTimeChange() {
  const cat = document.getElementById('qaCategorySelect').value;
  const progCfg = getProgramByName(cat);
  if ((progCfg && progCfg.formType === 'guest') || cat === 'ผู้ออกแบบชีวิต' || cat === 'สู้ต่อไป') {
    const sVal = document.getElementById('qaStartTime').value;
    if (sVal) {
      const [hh, mm] = sVal.split(':').map(Number);
      const endH = (hh + 2) % 24;
      document.getElementById('qaEndTime').value = String(endH).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
    }
  }
}

function checkGuestHistory() {
  const q = document.getElementById('qaGuestName').value.trim().toLowerCase();
  const alertBox = document.getElementById('guestHistoryAlert');
  if (q.length < 2) {
    alertBox.classList.add('d-none');
    alertBox.innerHTML = '';
    return;
  }

  const matches = guestsHistory.filter(g => g.guestName && g.guestName.toLowerCase().includes(q));
  if (matches.length === 0) {
    alertBox.innerHTML = '<div class="small text-success"><i class="bi bi-check-circle me-1"></i>ไม่พบประวัติซ้ำในระบบ (แขกรับเชิญใหม่)</div>';
    alertBox.classList.remove('d-none');
    return;
  }

  const itemsHtml = matches.slice(0, 4).map((m, i) => `
    <div class="d-flex justify-content-between align-items-center py-1 border-bottom border-warning border-opacity-25 gap-2">
      <div class="small">
        <strong>${escapeHtml(m.guestName)}</strong> <span class="text-muted">(${escapeHtml(m.program)} &bull; ${escapeHtml(formatThaiShortDate(m.date))})</span>
        ${m.episodeTitle ? `<div class="text-muted" style="font-size:0.75rem;">ตอน: ${escapeHtml(m.episodeTitle)} &bull; พิธีกร: ${escapeHtml(m.hosts || '-')}</div>` : ''}
      </div>
      <button type="button" class="btn btn-sm btn-light border py-0 px-2 small flex-shrink-0" style="font-size:0.72rem;" data-guest-pick="${i}" onclick="pickGuestFromHistory(${i})">ใช้ชื่อนี้</button>
    </div>`).join('');

  window._guestHistoryMatches = matches.slice(0, 4);
  alertBox.innerHTML = `
    <div class="p-2 rounded-3 bg-warning bg-opacity-10 border border-warning border-opacity-50">
      <div class="small fw-bold text-dark mb-1"><i class="bi bi-clock-history text-warning me-1"></i>พบประวัติเคยออกรายการแล้ว (${matches.length} ครั้ง):</div>
      ${itemsHtml}
    </div>`;
  alertBox.classList.remove('d-none');
}

function pickGuestFromHistory(idx) {
  const m = window._guestHistoryMatches && window._guestHistoryMatches[idx];
  if (!m) return;
  document.getElementById('qaGuestName').value = m.guestName;
  document.getElementById('guestHistoryAlert').classList.add('d-none');
}

function updateQaHostOptions() {
  if (window._isQaPopulating) return;
  const s1 = document.getElementById('qaHost1');
  const s2 = document.getElementById('qaHost2');
  const v1 = s1.value;
  const v2 = s2.value;
  s2.innerHTML = buildHostDropdownOptions(v1, v2, '-- เปิดเทป / ไม่มี --');
  s1.innerHTML = buildHostDropdownOptions(v2, v1, '-- เปิดเทป / ไม่มี --');
  if (v2 && v2 !== v1) s2.value = v2;
  if (v1 && v1 !== v2) s1.value = v1;
}

function detectQueueConflicts() {
  const dateStr = document.getElementById('qaDate').value;
  const cat = document.getElementById('qaCategorySelect').value;
  const editRowIdx = document.getElementById('qaEditRowIdx').value;
  if (!dateStr || !cat) return [];

  const progCfg = getProgramByName(cat);
  let newStart = document.getElementById('qaStartTime').value;
  let newEnd = document.getElementById('qaEndTime').value;
  if (progCfg && progCfg.formType === 'fixed_time') {
    newStart = progCfg.defaultStart || '10:05';
    newEnd = progCfg.defaultEnd || '12:30';
  } else if (cat === 'พิธีบุปพเปตพลี') { newStart = '10:05'; newEnd = '12:30'; }
  else if (cat === 'พิธีถวายภัตตาหารเป็นสังฆทาน') { newStart = '10:30'; newEnd = '12:30'; }

  const sMin = timeToMinutes(newStart);
  const eMin = timeToMinutes(newEnd);
  if (eMin <= sMin) return [];

  // ตรวจชนกับ "ทุกรายการ" ในวันนั้น (allMonthData) แม้จะกำลังเปิดฟิลเตอร์รายการเดียวอยู่ก็ตาม
  const existingItems = allMonthData[dateStr] || [];
  const h1 = document.getElementById('qaHost1').value;
  const h2 = document.getElementById('qaHost2').value;
  const newLocType = (document.getElementById('qaLocationType') && document.getElementById('qaLocationType').value) || 'studio';
  const conflicts = [];

  existingItems.forEach(it => {
    if (editRowIdx && it.rowIdx && it.rowIdx.toString() === editRowIdx.toString()) return;

    const itCfg = findProgramConfigByFullName(it.fullProgram || '');
    let itStart = it.startTime || '09:00';
    let itEnd = it.endTime || '11:00';
    if (itCfg && itCfg.formType === 'fixed_time' && itCfg.defaultStart && itCfg.defaultEnd) {
      itStart = itCfg.defaultStart; itEnd = itCfg.defaultEnd;
    } else if (it.fullProgram.includes('บุปพเปตพลี')) { itStart = '10:05'; itEnd = '12:30'; }
    else if (it.fullProgram.includes('ถวายภัตตาหาร')) { itStart = '10:30'; itEnd = '12:30'; }

    const isTimeOverlap = (sMin < timeToMinutes(itEnd)) && (eMin > timeToMinutes(itStart));
    if (isTimeOverlap) {
      const hostOverlap = [];
      if (h1 && (h1 === it.host1 || h1 === it.host2)) hostOverlap.push(h1);
      if (h2 && (h2 === it.host1 || h2 === it.host2)) hostOverlap.push(h2);

      // แยก 2 โหมดคู่ขนาน: หากเป็น "สตูดิโอ" คู่กับ "ภาคสนาม" จะไม่บล็อกเวลากัน ยกเว้นจัดพิธีกรคนเดียวกันซ้ำ!
      const itLocType = it.locationType || 'studio';
      if (newLocType !== itLocType && hostOverlap.length === 0) return;

      let detailMsg = `${it.fullProgram} (${itStart}-${itEnd})`;
      if (hostOverlap.length > 0) detailMsg += ` [พิธีกรซ้ำ: ${hostOverlap.join(', ')}]`;
      conflicts.push(detailMsg);
    }
  });
  return conflicts;
}

function updateLiveConflictBanner() {
  const banner = document.getElementById('qaConflictWarning');
  const conflicts = detectQueueConflicts();
  if (conflicts.length > 0) {
    banner.innerHTML = `<div class="fw-bold mb-1"><i class="bi bi-exclamation-triangle-fill me-1"></i>พบช่วงเวลาทับซ้อน:</div>` +
      conflicts.map(c => `<div>• ${escapeHtml(c)}</div>`).join('');
    banner.classList.remove('d-none');
  } else {
    banner.classList.add('d-none');
  }
}

function submitUniversalQueue() {
  // 🛡️ ป้องกันการกดปุ่มบันทึกซ้ำ (Double-tap / Double-click)
  if (isSubmittingQueue) return;

  const dateStr = document.getElementById('qaDate').value;
  const cat = document.getElementById('qaCategorySelect').value;
  const editRowIdx = document.getElementById('qaEditRowIdx').value;

  if (!cat) {
    showToast('กรุณาเลือกรายการที่ต้องการจัดก่อน', 'warning');
    return;
  }

  const progCfg = getProgramByName(cat);
  const formType = progCfg ? progCfg.formType : (
    cat === 'พิธีบุปพเปตพลี' || cat === 'พิธีถวายภัตตาหารเป็นสังฆทาน' ? 'fixed_time' :
    cat === 'เส้นทางบุญ' ? 'segments' :
    (cat === 'ผู้ออกแบบชีวิต' || cat === 'สู้ต่อไป') ? 'guest' :
    cat === 'บันทึกเทปอื่นๆ' ? 'tape_other' :
    cat === 'รายการพิเศษ' ? 'special' : 'general'
  );

  let evtName = document.getElementById('qaEventName').value;
  if (formType === 'segments') {
    evtName = getSelectedSentangSegment();
    if (!evtName) {
      showToast('กรุณาระบุชื่อช่วงหรือกิจกรรมพิเศษ', 'warning');
      return;
    }
  } else if ((formType === 'tape_other' || formType === 'special') && !evtName.trim()) {
    showToast('กรุณาระบุชื่องานหรือชื่อรายการ', 'warning');
    return;
  }

  let newStart = document.getElementById('qaStartTime').value;
  let newEnd = document.getElementById('qaEndTime').value;
  if (formType === 'fixed_time') {
    newStart = (progCfg && progCfg.defaultStart) || (cat === 'พิธีบุปพเปตพลี' ? '10:05' : '10:30');
    newEnd = (progCfg && progCfg.defaultEnd) || '12:30';
  }

  if (timeToMinutes(newEnd) <= timeToMinutes(newStart)) {
    showToast('เวลาจบต้องมากกว่าเวลาเริ่ม', 'warning');
    return;
  }

  const conflicts = detectQueueConflicts();
  if (conflicts.length > 0) {
    updateLiveConflictBanner();
    showToast('ช่วงเวลาทับกับรายการที่มีอยู่ กรุณาเลือกเวลาใหม่', 'warning');
    return;
  }

  const payload = {
    dateStr,
    categoryType: cat,
    evtName,
    sesName: document.getElementById('qaSessionName').value,
    guestName: document.getElementById('qaGuestName').value,
    episodeTitle: document.getElementById('qaEpisodeTitle').value,
    sTime: newStart,
    eTime: newEnd,
    host1: document.getElementById('qaHost1').value,
    host2: document.getElementById('qaHost2').value,
    locationType: document.getElementById('qaLocationType').value || 'studio',
    details: document.getElementById('qaNote').value,
    scriptName: document.getElementById('qaScriptName').value.trim(),
    scriptUrl: document.getElementById('qaScriptUrl').value.trim(),
    scriptContent: document.getElementById('qaScriptContent').value.trim(),
    editRowIdx,
    oldProgramName: document.getElementById('qaOldProgramName').value,
    oldGuestName: document.getElementById('qaOldGuestName').value,
    oldEventId: document.getElementById('qaOldEventId').value,
    requestId: document.getElementById('qaRequestId').value || generateRequestId()
  };

  isSubmittingQueue = true;
  const saveBtn = document.getElementById('btnQaSave');
  saveBtn.disabled = true;
  saveBtn.innerHTML = '<span class="spinner-border spinner-border-sm"></span><span>กำลังบันทึก...</span>';

  callGasApi('saveUniversalQueue', { payload })
    .then(res => {
      isSubmittingQueue = false;
      if (res && res.success) {
        qaModal.hide();
        showToast(res.message || 'บันทึกคิวเรียบร้อยแล้ว');
        loadCalendar();
      } else {
        resetQueueSaveButton(!!editRowIdx);
        showToast((res && res.message) ? res.message : 'บันทึกไม่สำเร็จ', 'error');
      }
    })
    .catch(err => {
      isSubmittingQueue = false;
      resetQueueSaveButton(!!editRowIdx);
      if (err && err.authRequired) return;
      showToast('บันทึกไม่สำเร็จ: ' + err.message, 'error');
    });
}

function requestDeleteSelectedQueue() {
  const oldProg = document.getElementById('qaOldProgramName').value;
  openConfirmDialog(
    'ยืนยันการลบคิวงาน',
    `ต้องการลบรายการ "${oldProg}" และลบออกจาก Google Calendar ใช่หรือไม่?`,
    'ลบรายการ',
    executeDeleteSelectedQueue
  );
}

function executeDeleteSelectedQueue() {
  if (isSubmittingQueue) return;
  const dateStr = document.getElementById('qaDate').value;
  const rowIdx = document.getElementById('qaEditRowIdx').value;
  const oldProg = document.getElementById('qaOldProgramName').value;
  const oldGuest = document.getElementById('qaOldGuestName').value;
  const oldEventId = document.getElementById('qaOldEventId').value;

  isSubmittingQueue = true;
  qaModal.hide();
  renderSkeletonLoader();

  callGasApi('deleteQueueByRow', {
    dateStr,
    rowIdx,
    fullProgramName: oldProg,
    guestName: oldGuest,
    eventId: oldEventId
  })
    .then(res => {
      isSubmittingQueue = false;
      if (res && res.success) {
        showToast(res.message || 'ลบรายการเรียบร้อยแล้ว');
      } else {
        showToast((res && res.message) ? res.message : 'ลบรายการไม่สำเร็จ', 'error');
      }
      loadCalendar();
    })
    .catch(err => {
      isSubmittingQueue = false;
      if (err && err.authRequired) return;
      showToast('ลบรายการไม่สำเร็จ: ' + err.message, 'error');
      loadCalendar();
    });
}

// ============================================================================
// 8. HOST DIRECTORY, PROFILE & PHOTO CROPPER
// ============================================================================

function onRoleStatusChange() {
  const val = document.getElementById('hRoleStatus').value;
  const otherWrap = document.getElementById('hRoleStatusOtherWrap');
  if (val === 'อื่นๆ') {
    otherWrap.classList.remove('d-none');
  } else {
    otherWrap.classList.add('d-none');
    document.getElementById('hRoleStatusOther').value = '';
  }
}

function getSelectedRoleStatus() {
  const val = document.getElementById('hRoleStatus').value;
  if (val === 'อื่นๆ') {
    const otherTxt = document.getElementById('hRoleStatusOther').value.trim();
    return otherTxt ? otherTxt : 'อื่นๆ';
  }
  return val;
}

function setRoleStatusValue(savedVal) {
  const sel = document.getElementById('hRoleStatus');
  const otherWrap = document.getElementById('hRoleStatusOtherWrap');
  const otherInput = document.getElementById('hRoleStatusOther');

  if (!savedVal) {
    sel.value = '';
    otherWrap.classList.add('d-none');
    otherInput.value = '';
  } else if (STANDARD_ROLE_STATUSES.includes(savedVal)) {
    sel.value = savedVal;
    otherWrap.classList.add('d-none');
    otherInput.value = '';
  } else {
    sel.value = 'อื่นๆ';
    otherWrap.classList.remove('d-none');
    otherInput.value = (savedVal === 'อื่นๆ') ? '' : savedVal;
  }
}

function triggerPhotoInput(idx) {
  const input = document.getElementById('inputPhoto' + idx);
  if (!input) return;
  input.value = '';
  input.click();
}

function setPhotoBoxVisual(idx, imgUrl) {
  const box = document.getElementById('boxPhoto' + idx);
  const lbl = document.getElementById('lblPhoto' + idx);
  const rmBtn = document.getElementById('btnRemovePhoto' + idx);
  if (!box) return;

  let imgEl = box.querySelector('img.photo-preview-img');
  box.style.backgroundImage = 'none';

  if (imgUrl) {
    if (!imgEl) {
      imgEl = document.createElement('img');
      imgEl.className = 'photo-preview-img';
      imgEl.alt = `รูปที่ ${idx + 1}`;
      imgEl.referrerPolicy = 'no-referrer';
      imgEl.onerror = function () { this.src = NO_PHOTO_SVG; };
      box.appendChild(imgEl);
    }
    imgEl.src = imgUrl;
    lbl.style.display = 'none';
    rmBtn.classList.remove('d-none');
  } else {
    if (imgEl) imgEl.remove();
    lbl.style.display = 'block';
    rmBtn.classList.add('d-none');
  }
}

function removePhotoSlot(idx) {
  tempBase64Photos[idx] = '';
  document.getElementById('inputPhoto' + idx).value = '';
  setPhotoBoxVisual(idx, '');
}

function previewImage(idx) {
  const fileInput = document.getElementById('inputPhoto' + idx);
  const file = fileInput.files[0];
  if (!file) return;

  currentCropSlotIdx = idx;
  const reader = new FileReader();
  reader.onload = function (e) {
    const imgEl = document.getElementById('cropperTargetImg');
    imgEl.src = e.target.result;

    const modalEl = document.getElementById('cropImageModal');
    if (!cropModalInstance) {
      cropModalInstance = new bootstrap.Modal(modalEl);
    }

    const onShown = () => {
      if (cropperInstance) cropperInstance.destroy();
      cropperInstance = new Cropper(imgEl, {
        aspectRatio: 1,
        viewMode: 1,
        dragMode: 'move',
        autoCropArea: 0.9,
        restore: false,
        guides: true,
        center: true,
        highlight: false,
        cropBoxMovable: true,
        cropBoxResizable: true,
        toggleDragModeOnDblclick: false
      });
    };
    modalEl.addEventListener('shown.bs.modal', onShown, { once: true });
    cropModalInstance.show();
  };
  reader.readAsDataURL(file);
}

function cropperAction(action, val) {
  if (!cropperInstance) return;
  if (action === 'zoom') cropperInstance.zoom(val);
  else if (action === 'rotate') cropperInstance.rotate(val);
  else if (action === 'reset') cropperInstance.reset();
}

function restoreAddHostModalScroll() {
  setTimeout(() => {
    const addModalEl = document.getElementById('addHostModal');
    if (addModalEl && addModalEl.classList.contains('show')) {
      document.body.classList.add('modal-open');
    }
  }, 220);
}

function cancelCropImage() {
  if (cropperInstance) {
    cropperInstance.destroy();
    cropperInstance = null;
  }
  document.getElementById('inputPhoto' + currentCropSlotIdx).value = '';
  if (cropModalInstance) cropModalInstance.hide();
  restoreAddHostModalScroll();
}

function confirmCropImage() {
  if (!cropperInstance) return;
  const canvas = cropperInstance.getCroppedCanvas({
    width: 600,
    height: 600,
    imageSmoothingEnabled: true,
    imageSmoothingQuality: 'high'
  });

  const croppedDataUrl = canvas.toDataURL('image/jpeg', 0.82);
  tempBase64Photos[currentCropSlotIdx] = croppedDataUrl;
  setPhotoBoxVisual(currentCropSlotIdx, croppedDataUrl);

  cropperInstance.destroy();
  cropperInstance = null;
  if (cropModalInstance) cropModalInstance.hide();
  restoreAddHostModalScroll();
}

function resetPhotoBoxes() {
  tempBase64Photos = ['', '', ''];
  for (let i = 0; i < 3; i++) {
    setPhotoBoxVisual(i, '');
    document.getElementById('inputPhoto' + i).value = '';
  }
  document.getElementById('mainRadio0').checked = true;
}

function openHostDirectory() {
  document.getElementById('navTabDirectory').classList.add('active');
  filterHostDirectory();
  directoryModal.show();
}

function setDirStatusFilter(status) {
  activeDirStatusFilter = status;
  document.querySelectorAll('#dirStatusFilterBar .dir-status-pill').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-status') === status);
  });
  filterHostDirectory();
}

function filterHostDirectory() {
  const q = document.getElementById('searchHostInput').value.trim().toLowerCase();
  const filtered = hostOptions.filter(h => {
    if (activeDirStatusFilter !== 'ALL' && (h.status || 'Ready') !== activeDirStatusFilter) {
      return false;
    }
    if (!q) return true;
    const searchableText = [
      h.name, h.nickname, formatDisplayPhone(h.phone), h.status, h.roleStatus, h.age,
      h.education, h.workExp, h.ordination, h.department, h.programDuty, h.address
    ].join(' ').toLowerCase();
    return searchableText.includes(q);
  });
  renderHostTable(filtered);
}

function renderHostTable(list) {
  const tbody = document.getElementById('hostTableBody');
  const mCards = document.getElementById('mobileHostCards');
  const countEl = document.getElementById('dirResultCount');

  if (countEl) countEl.innerText = `แสดง ${list.length} / ${hostOptions.length} ท่าน`;

  if (!list || list.length === 0) {
    if (tbody) tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted py-4">ไม่พบข้อมูลรายชื่อ</td></tr>';
    mCards.innerHTML = '<div class="text-center text-muted py-4 bg-white rounded-4 border" style="grid-column: 1 / -1;">ไม่พบข้อมูลรายชื่อ</div>';
    return;
  }

  const cardChunks = [];

  list.forEach(h => {
    const st = (h.status === 'Rest' || h.status === 'Retire') ? h.status : 'Ready';
    const stLabel = st.toUpperCase();
    const dispPhone = formatDisplayPhone(h.phone);
    const hasPhone = dispPhone && dispPhone !== '-';
    const telLink = cleanTelHref(dispPhone);
    const safeName = escapeHtml(h.name);
    const safeNick = escapeHtml(h.nickname || '-');
    const safePhone = escapeHtml(dispPhone);

    const photoHtml = h.photoCover
      ? `<img src="${escapeHtml(h.photoCover)}" alt="${safeName}" class="m-host-photo-img" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src='${NO_PHOTO_SVG}';">`
      : '<div class="m-host-photo-placeholder"><i class="bi bi-person-fill"></i></div>';

    const phoneHtml = hasPhone
      ? `<a href="${escapeHtml(telLink)}" class="m-host-phone" onclick="event.stopPropagation()" title="โทรหา ${safeName}"><i class="bi bi-telephone-fill"></i><span>${safePhone}</span></a>`
      : '<div class="m-host-phone text-muted" style="cursor:default;"><i class="bi bi-telephone"></i><span>-</span></div>';

    cardChunks.push(`
      <div class="m-host-card host-clip-${st}" onclick="openViewProfileModal(${h.rowIdx})" title="แตะเพื่อดูประวัติพิธีกร (${st})">
        <div class="m-host-card-body">
          <div class="m-host-photo-wrap">
            ${photoHtml}
          </div>
          <div class="m-host-info">
            <div class="m-host-name text-truncate">${safeName}</div>
            <div class="m-host-nick text-truncate">ชื่อเล่น: ${safeNick}</div>
            ${phoneHtml}
          </div>
        </div>
        <div class="m-host-status-clip" aria-label="สถานะ ${st}">
          <span class="m-host-status-label">${stLabel}</span>
        </div>
      </div>`);
  });

  if (tbody) tbody.innerHTML = '';
  mCards.innerHTML = cardChunks.join('');
}

function onQuickStatusChange(rowIdx, selectEl) {
  const newStatus = selectEl.value;
  const hostName = selectEl.getAttribute('data-host-name') || '';
  selectEl.disabled = true;

  selectEl.className = `form-select form-select-sm select-status-${newStatus}`;
  const nameBar = document.getElementById(`nameBar_${rowIdx}`);
  if (nameBar) {
    nameBar.className = `status-bar-${newStatus} d-flex align-items-center flex-wrap gap-1`;
  }

  callGasApi('updateHostStatus', { rowIdx, newStatus, hostName })
    .then(res => {
      selectEl.disabled = false;
      if (res && res.success) {
        hostOptions = res.hosts || hostOptions;
        filterHostDirectory(); // คงคำค้นและตัวกรองสถานะเดิมไว้!
        showToast(`เปลี่ยนสถานะ ${hostName || 'พิธีกร'} เป็น ${newStatus} แล้ว`);
      } else {
        showToast('บันทึกสถานะไม่สำเร็จ: ' + (res ? res.message : ''), 'error');
        filterHostDirectory();
      }
    })
    .catch(err => {
      selectEl.disabled = false;
      if (err && err.authRequired) return;
      showToast('เกิดข้อผิดพลาด: ' + err.message, 'error');
      filterHostDirectory();
    });
}

function openViewProfileModal(rowIdx) {
  directoryModal.hide();
  document.getElementById('vpSearchInput').value = '';
  document.getElementById('vpSearchResults').classList.add('d-none');

  currentProfileIndex = hostOptions.findIndex(h => h.rowIdx === rowIdx);
  loadProfileByIndex(currentProfileIndex);
  viewProfileModal.show();
}

function openEditHostFromProfile() {
  if (isViewerRole()) return;
  const target = hostOptions[currentProfileIndex];
  if (!target) return;
  viewProfileModal.hide();
  setTimeout(() => openEditHostModal(target.rowIdx), 180);
}

function loadProfileByIndex(idx) {
  if (idx < 0 || idx >= hostOptions.length) return;
  currentProfileIndex = idx;
  const target = hostOptions[idx];

  document.getElementById('btnVpPrev').disabled = (currentProfileIndex === 0);
  document.getElementById('btnVpNext').disabled = (currentProfileIndex === hostOptions.length - 1);
  document.getElementById('vpIndexIndicator').innerText = `${currentProfileIndex + 1}/${hostOptions.length}`;
  const btnVpEdit = document.getElementById('btnVpEdit');
  if (btnVpEdit) btnVpEdit.classList.toggle('d-none', isViewerRole());
  document.getElementById('vpLoadingOverlay').classList.remove('d-none');

  callGasApi('getHostDetail', { rowIdx: target.rowIdx })
    .then(res => {
      document.getElementById('vpLoadingOverlay').classList.add('d-none');
      if (res && res.success) {
        const d = res.data;
        const dispPhone = formatDisplayPhone(d.phone);
        document.getElementById('vpFullName').innerText = ((d.fname || '') + ' ' + (d.lname || '')).trim();

        const stBadge = document.getElementById('vpStatusBadge');
        if (d.status === 'Rest') {
          stBadge.className = 'badge rounded-pill bg-warning bg-opacity-25 text-dark border border-warning';
          stBadge.innerText = 'Rest';
        } else if (d.status === 'Retire') {
          stBadge.className = 'badge rounded-pill bg-info bg-opacity-25 text-dark border border-info';
          stBadge.innerText = 'Retire';
        } else {
          stBadge.className = 'badge rounded-pill bg-success bg-opacity-10 text-success border border-success border-opacity-25';
          stBadge.innerText = 'Ready';
        }

        const roleBadge = document.getElementById('vpRoleStatusBadge');
        if (d.roleStatus && isNaN(d.roleStatus)) {
          roleBadge.innerText = d.roleStatus;
          roleBadge.classList.remove('d-none');
        } else {
          roleBadge.classList.add('d-none');
        }

        let sevaYears = '-';
        if (d.joinDate) {
          const jYear = parseInt(d.joinDate.split('-')[0], 10);
          if (!isNaN(jYear)) {
            const diff = new Date().getFullYear() - jYear;
            sevaYears = diff >= 0 ? diff.toString() : '-';
          }
        }

        document.getElementById('vpNickname').innerText = d.nick || '-';
        document.getElementById('vpAge').innerText = d.age || '-';
        document.getElementById('vpSevaYears').innerText = sevaYears;
        document.getElementById('vpPhone').innerText = dispPhone;
        document.getElementById('vpPhone').href = cleanTelHref(dispPhone);
        document.getElementById('vpLine').innerText = formatDisplayPhone(d.lineId);
        document.getElementById('vpFacebook').innerText = d.facebook || '-';
        window._activeProfileMagicKey = d.magicKey || '';
        window._activeProfileHostRowIdx = d.rowIdx;
        const magicBox = document.getElementById('vpMagicLinkBox');
        if (magicBox) {
          const canShareLink = currentUser && (currentUser.role === 'Admin' || currentUser.role === 'Editor') && !!d.magicKey;
          magicBox.classList.toggle('d-none', !canShareLink);
        }
        document.getElementById('vpAddress').innerText = d.address || '-';
        document.getElementById('vpEducation').innerText = d.education || '-';
        document.getElementById('vpWorkExp').innerText = d.workExp || '-';
        document.getElementById('vpOrdination').innerText = d.ordination || '-';
        document.getElementById('vpPrograms').innerText = d.programs || '-';
        document.getElementById('vpDepartment').innerText = d.department || '-';
        document.getElementById('vpReferrer').innerText = d.referrer || '-';

        const mainImg = document.getElementById('vpMainPhoto');
        mainImg.referrerPolicy = 'no-referrer';
        mainImg.onerror = () => { mainImg.src = NO_PHOTO_SVG; };
        const thumbsDiv = document.getElementById('vpThumbs');
        thumbsDiv.innerHTML = '';

        const validPhotos = (d.photos || []).filter(p => p);
        if (validPhotos.length > 0) {
          const activeUrl = d.photoCover || validPhotos[0];
          mainImg.src = activeUrl;
          validPhotos.forEach(p => {
            const thumb = document.createElement('img');
            thumb.src = p;
            thumb.referrerPolicy = 'no-referrer';
            thumb.style.width = '68px';
            thumb.style.height = '68px';
            thumb.style.objectFit = 'cover';
            thumb.style.borderRadius = '12px';
            thumb.style.cursor = 'pointer';
            thumb.className = (p === activeUrl) ? 'border border-3 border-primary shadow-sm' : 'border border-2 opacity-75';
            thumb.onclick = () => {
              mainImg.src = p;
              Array.from(thumbsDiv.children).forEach(el => {
                el.className = 'border border-2 opacity-75';
              });
              thumb.className = 'border border-3 border-primary shadow-sm';
            };
            thumbsDiv.appendChild(thumb);
          });
        } else {
          mainImg.src = NO_PHOTO_SVG;
        }
      }
    })
    .catch(err => {
      document.getElementById('vpLoadingOverlay').classList.add('d-none');
      if (err && err.authRequired) return;
      showToast('โหลดประวัติพิธีกรไม่สำเร็จ', 'error');
    });
}

function navProfile(direction) {
  const nextIdx = currentProfileIndex + direction;
  if (nextIdx >= 0 && nextIdx < hostOptions.length) {
    loadProfileByIndex(nextIdx);
  }
}

function onVpSearchInput() {
  const q = document.getElementById('vpSearchInput').value.trim().toLowerCase();
  const resBox = document.getElementById('vpSearchResults');
  if (!q) {
    resBox.classList.add('d-none');
    resBox.innerHTML = '';
    return;
  }

  const matches = [];
  hostOptions.forEach((h, idx) => {
    const dispPhone = formatDisplayPhone(h.phone);
    let matchedReason = '';
    if (h.name.toLowerCase().includes(q) || (h.nickname && h.nickname.toLowerCase().includes(q))) {
      matchedReason = h.roleStatus ? `สถานภาพ: ${h.roleStatus}` : '';
    } else if (h.roleStatus && h.roleStatus.toLowerCase().includes(q)) {
      matchedReason = `สถานภาพ: ${h.roleStatus}`;
    } else if (h.age && h.age.toString() === q) {
      matchedReason = `อายุ ${h.age} ปี`;
    } else if (h.education && h.education.toLowerCase().includes(q)) {
      matchedReason = `การศึกษา: ${h.education}`;
    } else if (h.ordination && h.ordination.toLowerCase().includes(q)) {
      matchedReason = `อบรม/บวช: ${h.ordination}`;
    } else if (h.programDuty && h.programDuty.toLowerCase().includes(q)) {
      matchedReason = `รายการ: ${h.programDuty}`;
    } else if (h.department && h.department.toLowerCase().includes(q)) {
      matchedReason = `สังกัด: ${h.department}`;
    } else if (h.workExp && h.workExp.toLowerCase().includes(q)) {
      matchedReason = `งาน: ${h.workExp}`;
    } else if (h.address && h.address.toLowerCase().includes(q)) {
      matchedReason = `ที่อยู่: ${h.address}`;
    } else if (dispPhone && dispPhone.includes(q)) {
      matchedReason = `โทร: ${dispPhone}`;
    } else {
      return;
    }
    matches.push({ host: h, index: idx, reason: matchedReason });
  });

  if (matches.length === 0) {
    resBox.innerHTML = `<div class="list-group-item small text-muted text-center py-2">ไม่พบข้อมูลที่ตรงกับ "${escapeHtml(q)}"</div>`;
  } else {
    resBox.innerHTML = `<div class="list-group-item bg-light small fw-bold text-primary py-1 px-3">พบทั้งหมด ${matches.length} ท่าน</div>` +
      matches.map(item => `
        <a href="javascript:void(0)" class="list-group-item list-group-item-action py-2 px-3" onclick="selectProfileFromSearch(${item.index})">
          <div class="d-flex justify-content-between align-items-center">
            <strong class="small text-dark">${escapeHtml(item.host.name)} ${item.host.nickname ? '(' + escapeHtml(item.host.nickname) + ')' : ''}</strong>
            <span class="badge bg-light text-muted border" style="font-size: 0.7rem;">อายุ ${escapeHtml(item.host.age)}</span>
          </div>
          ${item.reason ? `<div class="text-muted text-truncate mt-1" style="font-size: 0.75rem;"><i class="bi bi-check2 text-success"></i> ${escapeHtml(item.reason)}</div>` : ''}
        </a>`).join('');
  }
  resBox.classList.remove('d-none');
}

function selectProfileFromSearch(idx) {
  document.getElementById('vpSearchInput').value = '';
  document.getElementById('vpSearchResults').classList.add('d-none');
  loadProfileByIndex(idx);
}

function backToDirectory() {
  viewProfileModal.hide();
  openHostDirectory();
}

function openAddHostModal() {
  if (isViewerRole()) return;
  isSubmittingHost = false;
  directoryModal.hide();
  document.getElementById('hostRegForm').reset();
  document.getElementById('editRowIdx').value = '';
  document.getElementById('hStatus').value = 'Ready';
  setRoleStatusValue('');
  resetPhotoBoxes();
  document.getElementById('hostFormModalTitle').innerHTML = '<i class="bi bi-person-plus me-2"></i>ฟอร์มลงทะเบียนประวัติพิธีกร';
  const btn = document.getElementById('btnSubmitAddHost');
  btn.disabled = false;
  btn.innerHTML = '<i class="bi bi-check2-circle"></i><span>บันทึกระเบียนพิธีกร</span>';
  addHostModal.show();
}

function openEditHostModal(rowIdx) {
  if (currentUser && currentUser.role === 'Viewer') return;
  if (currentUser && currentUser.role === 'MC' && Number(rowIdx) !== Number(currentUser.hostRowIdx)) {
    showToast('สามารถแก้ไขได้เฉพาะข้อมูลโปรไฟล์ของคุณเองเท่านั้น', 'warning');
    return;
  }
  isSubmittingHost = false;
  directoryModal.hide();
  document.getElementById('hostRegForm').reset();
  resetPhotoBoxes();
  document.getElementById('editRowIdx').value = rowIdx;
  document.getElementById('hostFormModalTitle').innerHTML = '<i class="bi bi-pencil-square me-2"></i>แก้ไขประวัติพิธีกร';
  const btn = document.getElementById('btnSubmitAddHost');
  btn.innerHTML = '<span class="spinner-border spinner-border-sm"></span><span>กำลังดึงข้อมูล...</span>';
  btn.disabled = true;
  addHostModal.show();

  callGasApi('getHostDetail', { rowIdx })
    .then(res => {
      btn.disabled = false;
      btn.innerHTML = '<i class="bi bi-check2-circle"></i><span>บันทึกการแก้ไข</span>';
      if (res && res.success) {
        const d = res.data;
        document.getElementById('hFname').value = d.fname;
        document.getElementById('hLname').value = d.lname;
        document.getElementById('hNick').value = d.nick;
        document.getElementById('hSex').value = d.sex;
        document.getElementById('hStatus').value = d.status || 'Ready';
        setRoleStatusValue(d.roleStatus || '');
        document.getElementById('hBirthDate').value = d.birthDate;
        document.getElementById('hPhone').value = formatDisplayPhone(d.phone);
        document.getElementById('hLineId').value = formatDisplayPhone(d.lineId);
        document.getElementById('hFacebook').value = d.facebook;
        document.getElementById('hAddress').value = d.address;
        document.getElementById('hEducation').value = d.education;
        document.getElementById('hWorkExp').value = d.workExp;
        document.getElementById('hOrdination').value = d.ordination;
        document.getElementById('hJoinDate').value = d.joinDate;
        document.getElementById('hDepartment').value = d.department;
        document.getElementById('hReferrer').value = d.referrer;
        document.getElementById('hPrograms').value = d.programs;

        if (d.photos && d.photos.length > 0) {
          d.photos.forEach((pUrl, idx) => {
            if (pUrl && idx < 3) {
              tempBase64Photos[idx] = pUrl;
              setPhotoBoxVisual(idx, pUrl);
            }
          });
        }
        const radio = document.getElementById('mainRadio' + (d.mainIndex || 0));
        if (radio) radio.checked = true;
      } else {
        showToast('ไม่สามารถดึงข้อมูลได้: ' + (res ? res.message : ''), 'error');
      }
    })
    .catch(err => {
      btn.disabled = false;
      btn.innerHTML = '<i class="bi bi-check2-circle"></i> บันทึกการแก้ไข';
      if (err && err.authRequired) return;
      showToast('ดึงข้อมูลไม่สำเร็จ: ' + err.message, 'error');
    });
}

function submitFullHostForm() {
  if (isSubmittingHost) return;

  const fname = document.getElementById('hFname').value.trim();
  const nick = document.getElementById('hNick').value.trim();
  const birthDate = document.getElementById('hBirthDate').value;
  const editRowIdx = document.getElementById('editRowIdx').value;

  if (!editRowIdx && (!fname || !nick || !birthDate)) {
    showToast('กรุณาระบุ ชื่อจริง, ชื่อเล่น และวันเดือนปีเกิด ให้ครบถ้วน', 'warning');
    return;
  }
  if (editRowIdx && !fname) {
    showToast('กรุณาระบุชื่อจริงของพิธีกร', 'warning');
    return;
  }

  const checkedRadio = document.querySelector('input[name="mainPhotoRadio"]:checked');
  const mainPhotoIdx = checkedRadio ? checkedRadio.value : 0;

  const formObj = {
    fname,
    lname: document.getElementById('hLname').value.trim(),
    nick,
    sex: document.getElementById('hSex').value,
    status: document.getElementById('hStatus').value,
    roleStatus: getSelectedRoleStatus(),
    birthDate,
    phone: document.getElementById('hPhone').value.trim(),
    lineId: document.getElementById('hLineId').value.trim(),
    facebook: document.getElementById('hFacebook').value.trim(),
    address: document.getElementById('hAddress').value.trim(),
    education: document.getElementById('hEducation').value.trim(),
    workExp: document.getElementById('hWorkExp').value.trim(),
    ordination: document.getElementById('hOrdination').value.trim(),
    joinDate: document.getElementById('hJoinDate').value,
    department: document.getElementById('hDepartment').value.trim(),
    referrer: document.getElementById('hReferrer').value.trim(),
    programs: document.getElementById('hPrograms').value.trim(),
    photoFiles: tempBase64Photos,
    mainPhotoIndex: mainPhotoIdx
  };

  isSubmittingHost = true;
  const btn = document.getElementById('btnSubmitAddHost');
  btn.disabled = true;
  btn.innerHTML = '<span class="spinner-border spinner-border-sm"></span><span>กำลังบันทึก...</span>';

  const actionName = editRowIdx ? 'updateHostData' : 'addNewHostFull';
  const params = editRowIdx ? { rowIdx: parseInt(editRowIdx, 10), formObj } : { formObj };

  callGasApi(actionName, params)
    .then(res => {
      isSubmittingHost = false;
      btn.disabled = false;
      btn.innerHTML = '<i class="bi bi-check2-circle"></i><span>บันทึกระเบียนพิธีกร</span>';
      if (res && res.success) {
        showToast(res.message || 'บันทึกข้อมูลพิธีกรเรียบร้อยแล้ว');
        addHostModal.hide();
        hostOptions = res.hosts || [];
        if (typeof isEffectiveMcView === 'function' && isEffectiveMcView()) {
          if (typeof renderMcPortal === 'function') renderMcPortal();
        } else {
          openHostDirectory();
        }
      } else {
        showToast('เกิดข้อผิดพลาด: ' + (res ? res.message : 'ไม่ได้รับผลตอบกลับ'), 'error');
      }
    })
    .catch(err => {
      isSubmittingHost = false;
      btn.disabled = false;
      btn.innerHTML = '<i class="bi bi-check2-circle"></i><span>บันทึกระเบียนพิธีกร</span>';
      if (err && err.authRequired) return;
      showToast('ส่งข้อมูลไม่สำเร็จ: ' + err.message, 'error');
    });
}

// ============================================================================
// 9. ACTIVITY LOGS & ADMIN TEAM MANAGEMENT
// ============================================================================

function formatActionBadge(action) {
  const map = {
    ADD_QUEUE: { label: 'เพิ่มคิว', cls: 'bg-success bg-opacity-10 text-success' },
    EDIT_QUEUE: { label: 'แก้ไขคิว', cls: 'bg-primary bg-opacity-10 text-primary' },
    MOVE_QUEUE: { label: 'ย้ายวันคิว', cls: 'bg-info bg-opacity-10 text-info' },
    DELETE_QUEUE: { label: 'ลบคิว', cls: 'bg-danger bg-opacity-10 text-danger' },
    CONFIRM_QUEUE: { label: 'ยืนยันรับคิว', cls: 'bg-success bg-opacity-10 text-success' },
    DECLINE_QUEUE: { label: 'แจ้งติดภารกิจ', cls: 'bg-danger bg-opacity-10 text-danger' },
    ADD_HOST: { label: 'เพิ่มพิธีกร', cls: 'bg-success bg-opacity-10 text-success' },
    UPDATE_HOST: { label: 'แก้ประวัติ', cls: 'bg-info bg-opacity-10 text-info' },
    UPDATE_HOST_STATUS: { label: 'เปลี่ยนสถานะ', cls: 'bg-warning bg-opacity-25 text-dark' },
    REGISTER_MC: { label: 'MC ลงทะเบียน', cls: 'bg-info bg-opacity-10 text-info' },
    EVENT_SIGNUP: { label: 'ลงชื่ออีเวนต์', cls: 'bg-primary bg-opacity-10 text-primary' },
    EVENT_UNSIGN: { label: 'ถอนชื่ออีเวนต์', cls: 'bg-secondary bg-opacity-10 text-secondary' },
    SYNC_EVENT_QUEUE: { label: 'Sync อีเวนต์', cls: 'bg-success bg-opacity-10 text-success' },
    POST_NEWS: { label: 'ส่งประกาศ', cls: 'bg-warning bg-opacity-25 text-dark' },
    ADD_USER: { label: 'เพิ่มทีมงาน', cls: 'bg-success bg-opacity-10 text-success' },
    UPDATE_USER: { label: 'แก้สิทธิ์ทีมงาน', cls: 'bg-primary bg-opacity-10 text-primary' },
    DELETE_USER: { label: 'ลบทีมงาน', cls: 'bg-danger bg-opacity-10 text-danger' },
    UPDATE_PROGRAMS: { label: 'จัดการรายการ', cls: 'bg-warning bg-opacity-25 text-dark' },
    UPDATE_SEGMENTS: { label: 'ตั้งค่าช่วงรายการ', cls: 'bg-warning bg-opacity-25 text-dark' }
  };
  const info = map[action] || { label: action || '-', cls: 'bg-secondary bg-opacity-10 text-secondary' };
  return `<span class="badge rounded-pill ${info.cls}">${escapeHtml(info.label)}</span>`;
}

function openActivityLogModal() {
  const body = document.getElementById('activityLogBody');
  body.innerHTML = '<div class="text-center py-5"><div class="spinner-border text-primary mb-2"></div><div class="small text-muted">กำลังโหลดประวัติการแก้ไข...</div></div>';
  activityLogModal.show();

  callGasApi('getActivityLogs', { limit: 60 })
    .then(res => {
      if (!res || !res.success) {
        body.innerHTML = `<div class="text-center text-danger py-4">${escapeHtml((res && res.message) || 'โหลดประวัติไม่สำเร็จ')}</div>`;
        return;
      }
      const logs = res.logs || [];
      if (logs.length === 0) {
        body.innerHTML = '<div class="text-center text-muted py-5 bg-white rounded-4 border">ยังไม่มีประวัติการแก้ไขในระบบ</div>';
        return;
      }

      body.innerHTML = logs.map(log => `
        <div class="bg-white rounded-3 border p-3 mb-2 shadow-sm">
          <div class="d-flex justify-content-between align-items-center flex-wrap gap-1 mb-1">
            <div class="d-flex align-items-center gap-2">
              ${formatActionBadge(log.action)}
              <strong class="small text-dark">${escapeHtml(log.name || log.email)}</strong>
              <span class="text-muted" style="font-size:0.74rem;">(${escapeHtml(log.email)})</span>
            </div>
            <span class="text-muted" style="font-size:0.74rem;"><i class="bi bi-clock me-1"></i>${escapeHtml(log.timestamp)}</span>
          </div>
          <div class="fw-semibold text-dark small">${escapeHtml(log.subject)}${log.targetDate ? ` <span class="badge bg-light text-dark border ms-1">${escapeHtml(formatThaiShortDate(log.targetDate))}</span>` : ''}</div>
          ${log.details ? `<div class="text-muted small mt-1">${escapeHtml(log.details)}</div>` : ''}
        </div>`).join('');
    })
    .catch(err => {
      if (err && err.authRequired) return;
      body.innerHTML = `<div class="text-center text-danger py-4">เกิดข้อผิดพลาด: ${escapeHtml(err.message)}</div>`;
    });
}

function openTeamUsersModal() {
  if (!currentUser || currentUser.role !== 'Admin') return;
  resetTeamUserForm();
  document.getElementById('teamUsersList').innerHTML =
    '<div class="text-center py-4"><div class="spinner-border text-primary"></div></div>';
  teamUsersModal.show();

  callGasApi('getTeamUsers', {})
    .then(res => {
      if (res && res.success) {
        teamUsersCache = res.users || [];
        renderTeamUsersList(teamUsersCache);
      } else {
        showToast((res && res.message) || 'โหลดรายชื่อทีมงานไม่สำเร็จ', 'error');
      }
    })
    .catch(err => {
      if (err && err.authRequired) return;
      showToast('เกิดข้อผิดพลาด: ' + err.message, 'error');
    });
}

function resetTeamUserForm() {
  document.getElementById('teamUserForm').reset();
  document.getElementById('tuEmail').readOnly = false;
  document.getElementById('tuActive').checked = true;
  if (typeof onTuRoleChange === 'function') onTuRoleChange();
}

function editTeamUser(idx) {
  const u = teamUsersCache[idx];
  if (!u) return;
  document.getElementById('tuEmail').value = u.email;
  document.getElementById('tuEmail').readOnly = true;
  document.getElementById('tuName').value = u.name;
  document.getElementById('tuRole').value = u.role;
  if (typeof onTuRoleChange === 'function') onTuRoleChange();
  if (u.role === 'MC' && document.getElementById('tuHostSelect')) {
    document.getElementById('tuHostSelect').value = u.hostName || u.name || '';
  }
  document.getElementById('tuPasscode').value = '';
  document.getElementById('tuActive').checked = u.active;
  document.getElementById('tuName').focus();
}

function renderTeamUsersList(users) {
  const box = document.getElementById('teamUsersList');
  if (!users || users.length === 0) {
    box.innerHTML = '<div class="text-center text-muted py-4 bg-white rounded-3 border">ยังไม่มีรายชื่อทีมงาน</div>';
    return;
  }

  box.innerHTML = users.map((u, idx) => {
    const isMe = currentUser && u.email.toLowerCase() === currentUser.email.toLowerCase();
    const roleCls = u.role === 'Admin'
      ? 'bg-success bg-opacity-10 text-success'
      : (u.role === 'MC'
        ? 'bg-info bg-opacity-10 text-info'
        : (u.role === 'Viewer' ? 'bg-secondary bg-opacity-10 text-secondary' : 'bg-primary bg-opacity-10 text-primary'));
    const activeBadge = u.active
      ? '<span class="badge bg-success bg-opacity-10 text-success">ใช้งานอยู่</span>'
      : '<span class="badge bg-danger bg-opacity-10 text-danger">ระงับแล้ว</span>';

    return `
      <div class="bg-white rounded-3 border p-3 d-flex justify-content-between align-items-center flex-wrap gap-2">
        <div>
          <div class="d-flex align-items-center flex-wrap gap-2">
            <strong class="text-dark">${escapeHtml(u.name)}</strong>
            <span class="badge rounded-pill ${roleCls}">${escapeHtml(u.role === 'MC' ? 'MC (พิธีกร)' : u.role)}</span>
            ${activeBadge}
            ${u.hasPasscode ? '<span class="badge bg-light text-dark border"><i class="bi bi-key"></i> มี PIN</span>' : ''}
          </div>
          <div class="small text-muted mt-1">${escapeHtml(u.email)}${u.hostName ? ` &bull; ผูกชื่อ: ${escapeHtml(u.hostName)}` : ''}${u.lastLogin ? ` &bull; ล่าสุด: ${escapeHtml(u.lastLogin)}` : ''}</div>
        </div>
        <div class="d-flex gap-1">
          <button type="button" class="btn btn-sm btn-modern btn-modern-light" onclick="editTeamUser(${idx})">
            <i class="bi bi-pencil"></i> แก้ไข
          </button>
          ${isMe ? '' : `<button type="button" class="btn btn-sm btn-modern btn-outline-danger" onclick="requestDeleteTeamUser('${escapeHtml(u.email)}')">
            <i class="bi bi-trash3"></i>
          </button>`}
        </div>
      </div>`;
  }).join('');
}

function submitTeamUser(event) {
  event.preventDefault();
  const btn = document.getElementById('btnSaveTeamUser');
  btn.disabled = true;
  btn.innerHTML = '<span class="spinner-border spinner-border-sm"></span>';

  const selectedRole = document.getElementById('tuRole').value;
  const hostLinkEl = document.getElementById('tuHostSelect');
  const userObj = {
    email: document.getElementById('tuEmail').value.trim(),
    name: document.getElementById('tuName').value.trim(),
    role: selectedRole,
    hostName: (selectedRole === 'MC' && hostLinkEl) ? hostLinkEl.value : '',
    passcode: document.getElementById('tuPasscode').value.trim(),
    active: document.getElementById('tuActive').checked
  };

  callGasApi('saveTeamUser', { userObj })
    .then(res => {
      btn.disabled = false;
      btn.innerHTML = '<i class="bi bi-check2"></i> บันทึกผู้ใช้';
      if (res && res.success) {
        teamUsersCache = res.users || [];
        renderTeamUsersList(teamUsersCache);
        resetTeamUserForm();
        showToast('บันทึกข้อมูลทีมงานเรียบร้อยแล้ว');
      } else {
        showToast((res && res.message) || 'บันทึกไม่สำเร็จ', 'error');
      }
    })
    .catch(err => {
      btn.disabled = false;
      btn.innerHTML = '<i class="bi bi-check2"></i> บันทึกผู้ใช้';
      if (err && err.authRequired) return;
      showToast('เกิดข้อผิดพลาด: ' + err.message, 'error');
    });
}

function requestDeleteTeamUser(targetEmail) {
  openConfirmDialog(
    'ยืนยันการลบสิทธิ์ทีมงาน',
    `ต้องการลบอีเมล "${targetEmail}" ออกจากรายชื่อทีมงานใช่หรือไม่?`,
    'ลบสิทธิ์',
    () => {
      callGasApi('deleteTeamUser', { targetEmail })
        .then(res => {
          if (res && res.success) {
            teamUsersCache = res.users || [];
            renderTeamUsersList(teamUsersCache);
            showToast('ลบสิทธิ์ผู้ใช้เรียบร้อยแล้ว');
          } else {
            showToast((res && res.message) || 'ลบไม่สำเร็จ', 'error');
          }
        })
        .catch(err => {
          if (err && err.authRequired) return;
          showToast('เกิดข้อผิดพลาด: ' + err.message, 'error');
        });
    }
  );
}

// ============================================================================
// 9.5 DYNAMIC PROGRAM MANAGER & SUB-SEGMENTS SETTINGS (Admin Only)
// ============================================================================

const PM_BROADCAST_LABELS = {
  live: { text: 'ถ่ายทอดสด (LIVE)', cls: 'chip-live', icon: 'bi-broadcast' },
  tape: { text: 'บันทึกเทป', cls: 'chip-tape', icon: 'bi-film' },
  sunday_live: { text: 'สดเฉพาะอาทิตย์ (จ-ส เทป)', cls: 'chip-sun', icon: 'bi-calendar-event' }
};

const PM_FORM_LABELS = {
  general: 'ทั่วไป',
  fixed_time: 'ล็อกเวลาตายตัว',
  guest: 'มีวิทยากร/ชื่อตอน',
  segments: 'มีช่วงรายการ',
  tape_other: 'บันทึกเทปอิสระ',
  special: 'งานพิเศษหลายช่วง'
};

function showProgramManagerView(view) {
  const listView = document.getElementById('pmListView');
  const editorView = document.getElementById('pmEditorView');
  const segView = document.getElementById('pmSegmentsView');
  const fList = document.getElementById('pmFooterList');
  const fEditor = document.getElementById('pmFooterEditor');
  const fSeg = document.getElementById('pmFooterSegments');
  const titleEl = document.getElementById('pmModalTitle');
  const subEl = document.getElementById('pmModalSubtitle');

  listView.classList.toggle('d-none', view !== 'list');
  editorView.classList.toggle('d-none', view !== 'editor');
  segView.classList.toggle('d-none', view !== 'segments');

  fList.classList.toggle('d-none', view !== 'list');
  fEditor.classList.toggle('d-none', view !== 'editor');
  fSeg.classList.toggle('d-none', view !== 'segments');

  if (view === 'list') {
    titleEl.innerHTML = '<i class="bi bi-collection-play-fill me-2"></i>จัดการรายการ (Programs)';
    subEl.innerText = 'เพิ่ม แก้ไข สี รูปแบบ ปิดใช้งาน หรือลบรายการ (เฉพาะ Admin)';
  } else if (view === 'editor') {
    const isEdit = parseInt(document.getElementById('pmEditIndex').value, 10) >= 0;
    titleEl.innerHTML = `<i class="bi bi-${isEdit ? 'pencil-square' : 'plus-circle'} me-2"></i>${isEdit ? 'แก้ไขรายการ' : 'เพิ่มรายการใหม่'}`;
    subEl.innerText = 'กำหนดชื่อ สีประจำรายการ รูปแบบออกอากาศ และรูปแบบฟอร์ม';
  } else if (view === 'segments') {
    titleEl.innerHTML = '<i class="bi bi-sliders me-2"></i>ตั้งค่าช่วงรายการ';
    subEl.innerText = `รายการ ${activeSegmentsProgramName} (เพิ่ม / เปลี่ยนชื่อ / จัดลำดับ / เปิด-ปิด)`;
    const badge = document.getElementById('pmSegmentsProgramBadge');
    if (badge) badge.innerText = activeSegmentsProgramName;
    const backBtn = document.getElementById('btnBackFromSegments');
    if (backBtn) backBtn.classList.toggle('d-none', returnToQaAfterSettings);
  }
}

function openProgramSettingsModal(fromQueueForm = false) {
  if (!currentUser || currentUser.role !== 'Admin') {
    showToast('สิทธิ์การจัดการรายการเฉพาะ Admin เท่านั้น', 'warning');
    return;
  }

  returnToQaAfterSettings = !!fromQueueForm;
  if (fromQueueForm) {
    qaModal.hide();
  }

  showProgramManagerView('list');
  document.getElementById('programsManagerList').innerHTML =
    '<div class="text-center py-4"><div class="spinner-border text-primary"></div></div>';
  programSettingsModal.show();

  callGasApi('getProgramsConfig', {})
    .then(res => {
      if (res && res.success && Array.isArray(res.programs) && res.programs.length > 0) {
        programsDraft = res.programs.map((p, idx) => ({
          ...p,
          defaultStart: normalizeTimeHHMM(p.defaultStart, '14:00'),
          defaultEnd: normalizeTimeHHMM(p.defaultEnd, '16:00'),
          order: idx + 1
        }));
      } else {
        programsDraft = programsConfig.map((p, idx) => ({ ...p, order: idx + 1 }));
      }
      renderProgramsManagerList();
    })
    .catch(err => {
      if (err && err.authRequired) return;
      programsDraft = programsConfig.map((p, idx) => ({ ...p, order: idx + 1 }));
      renderProgramsManagerList();
      showToast('โหลดข้อมูลล่าสุดไม่สำเร็จ ใช้ข้อมูลในเครื่องแทน', 'warning');
    });
}

function openCurrentProgramSegmentsModal() {
  if (!currentUser || currentUser.role !== 'Admin') {
    showToast('สิทธิ์การตั้งค่าช่วงรายการเฉพาะ Admin เท่านั้น', 'warning');
    return;
  }
  const cat = document.getElementById('qaCategorySelect').value || 'เส้นทางบุญ';
  returnToQaAfterSettings = true;
  qaModal.hide();
  programSettingsModal.show();
  openSegmentsForProgram(cat);
}

function countHistoricalQueuesForProgram(prog) {
  if (!prog || !Array.isArray(allSearchIndex)) return 0;
  let cnt = 0;
  allSearchIndex.forEach(it => {
    const matched = findProgramConfigByFullName(it.fullProgram || '');
    if (matched && (matched.id === prog.id || matched.name === prog.name)) cnt++;
  });
  return cnt;
}

function renderProgramsManagerList() {
  const listEl = document.getElementById('programsManagerList');
  if (!listEl) return;
  if (!programsDraft || programsDraft.length === 0) {
    listEl.innerHTML = '<div class="text-center text-muted py-4 bg-white rounded-4 border">ยังไม่มีรายการ กดปุ่ม "+ เพิ่มรายการใหม่" ด้านบน</div>';
    return;
  }

  listEl.innerHTML = programsDraft.map((p, idx) => {
    const preset = getProgramColorPreset(p.colorKey);
    const bMeta = PM_BROADCAST_LABELS[p.broadcastMode] || PM_BROADCAST_LABELS.live;
    const fLabel = PM_FORM_LABELS[p.formType] || 'ทั่วไป';
    const isAct = p.active !== false;
    const timeLabel = `${p.defaultStart || '14:00'}-${p.defaultEnd || '16:00'}`;
    const calLabel = p.calendarTarget === 'sentang' ? 'ปฏิทินเส้นทางบุญ' : 'ปฏิทินหลัก';
    const segBtn = p.formType === 'segments'
      ? `<button type="button" class="btn btn-sm btn-outline-success fw-semibold" onclick="openSegmentsForProgram('${escapeHtml(p.name)}')" title="จัดการช่วงย่อยใน Dropdown">
          <i class="bi bi-sliders me-1"></i>ตั้งค่าช่วง
        </button>`
      : '';

    return `
      <div class="pm-card ${isAct ? '' : 'is-inactive'}" style="--pm-accent:${preset.dot};">
        <div class="d-flex justify-content-between align-items-start gap-2">
          <div class="min-w-0">
            <div class="d-flex align-items-center gap-2 flex-wrap">
              <span class="legend-dot" style="background:${preset.dot}; width:11px; height:11px;"></span>
              <span class="fw-bold text-dark">${escapeHtml(p.name)}</span>
              ${p.shortName && p.shortName !== p.name ? `<span class="small text-muted">(${escapeHtml(p.shortName)})</span>` : ''}
              <span class="badge rounded-pill ${isAct ? 'bg-success bg-opacity-10 text-success' : 'bg-secondary bg-opacity-10 text-secondary'}" style="font-size:0.7rem;">
                ${isAct ? 'เปิดใช้งาน' : 'ปิดใช้งาน'}
              </span>
            </div>
            <div class="d-flex flex-wrap gap-1 mt-2">
              <span class="pm-meta-chip ${bMeta.cls}"><i class="bi ${bMeta.icon}"></i>${bMeta.text}</span>
              <span class="pm-meta-chip"><i class="bi bi-ui-checks-grid"></i>${fLabel}</span>
              <span class="pm-meta-chip"><i class="bi bi-clock"></i>${escapeHtml(timeLabel)}</span>
              <span class="pm-meta-chip"><i class="bi bi-calendar3"></i>${calLabel}</span>
            </div>
          </div>
          <div class="form-check form-switch m-0 flex-shrink-0" title="${isAct ? 'ปิดใช้งานชั่วคราว' : 'เปิดใช้งาน'}">
            <input class="form-check-input" type="checkbox" id="pmToggle_${idx}" ${isAct ? 'checked' : ''} onchange="toggleProgramActive(${idx}, this.checked)">
          </div>
        </div>

        <div class="d-flex justify-content-between align-items-center flex-wrap gap-2 pt-2 border-top">
          <div class="d-flex align-items-center gap-1 flex-wrap">
            <button type="button" class="btn btn-sm btn-light border fw-semibold" onclick="openProgramEditor(${idx})">
              <i class="bi bi-pencil-square text-primary me-1"></i>แก้ไข
            </button>
            ${segBtn}
          </div>
          <div class="d-flex align-items-center gap-1">
            <button type="button" class="btn btn-sm btn-light border" ${idx === 0 ? 'disabled' : ''} onclick="moveProgramOrder(${idx}, -1)" title="เลื่อนขึ้น">
              <i class="bi bi-arrow-up"></i>
            </button>
            <button type="button" class="btn btn-sm btn-light border" ${idx === programsDraft.length - 1 ? 'disabled' : ''} onclick="moveProgramOrder(${idx}, 1)" title="เลื่อนลง">
              <i class="bi bi-arrow-down"></i>
            </button>
            <button type="button" class="btn btn-sm btn-outline-danger" onclick="requestDeleteProgram(${idx})" title="ลบรายการนี้">
              <i class="bi bi-trash3"></i>
            </button>
          </div>
        </div>
      </div>`;
  }).join('');
}

function renderPmColorSwatches(selectedKey) {
  const grid = document.getElementById('pmColorSwatchGrid');
  if (!grid) return;
  document.getElementById('pmColorKey').value = selectedKey || 'indigo';
  grid.innerHTML = PROGRAM_COLOR_PRESETS.map(c => `
    <button type="button" class="pm-color-swatch ${c.cls} ${c.key === selectedKey ? 'selected' : ''}" onclick="selectPmColor('${c.key}')">
      <span class="swatch-dot"></span>
      <span class="text-truncate">${c.label}</span>
    </button>`).join('');
}

function selectPmColor(colorKey) {
  renderPmColorSwatches(colorKey);
}

function onPmFormTypeChange() {
  const ft = document.getElementById('pmFormType').value;
  const bSel = document.getElementById('pmBroadcastMode');
  if (ft === 'tape_other') bSel.value = 'tape';
  else if (ft === 'special') bSel.value = 'live';
}

function openProgramEditor(idx) {
  const isEdit = idx >= 0 && programsDraft[idx];
  const p = isEdit ? programsDraft[idx] : {
    id: '',
    name: '',
    shortName: '',
    colorKey: 'indigo',
    broadcastMode: 'live',
    formType: 'general',
    defaultStart: '14:00',
    defaultEnd: '16:00',
    calendarTarget: 'main',
    active: true
  };

  document.getElementById('pmEditIndex').value = isEdit ? String(idx) : '-1';
  document.getElementById('pmEditId').value = p.id || '';
  document.getElementById('pmName').value = p.name || '';
  document.getElementById('pmShortName').value = (p.shortName && p.shortName !== p.name) ? p.shortName : '';
  document.getElementById('pmBroadcastMode').value = p.broadcastMode || 'live';
  document.getElementById('pmFormType').value = p.formType || 'general';
  document.getElementById('pmDefaultStart').value = p.defaultStart || '14:00';
  document.getElementById('pmDefaultEnd').value = p.defaultEnd || '16:00';
  document.getElementById('pmCalendarTarget').value = p.calendarTarget || 'main';
  document.getElementById('pmActive').checked = p.active !== false;
  document.getElementById('pmEditorModeBadge').innerText = isEdit ? `แก้ไข: ${p.name}` : 'เพิ่มรายการใหม่';

  renderPmColorSwatches(p.colorKey || 'indigo');
  showProgramManagerView('editor');
  setTimeout(() => document.getElementById('pmName').focus(), 120);
}

function saveProgramEditorDraft(event) {
  if (event) event.preventDefault();
  const idx = parseInt(document.getElementById('pmEditIndex').value, 10);
  const name = document.getElementById('pmName').value.trim();
  const shortName = document.getElementById('pmShortName').value.trim() || name;
  const colorKey = document.getElementById('pmColorKey').value || 'indigo';
  const broadcastMode = document.getElementById('pmBroadcastMode').value || 'live';
  const formType = document.getElementById('pmFormType').value || 'general';
  const defaultStart = document.getElementById('pmDefaultStart').value || '14:00';
  const defaultEnd = document.getElementById('pmDefaultEnd').value || '16:00';
  const calendarTarget = document.getElementById('pmCalendarTarget').value || 'main';
  const active = document.getElementById('pmActive').checked;

  if (!name) {
    showToast('กรุณากรอกชื่อรายการ', 'warning');
    document.getElementById('pmName').focus();
    return;
  }
  if (name === 'รวมทุกรายการ') {
    showToast('ไม่สามารถใช้ชื่อ "รวมทุกรายการ" ได้', 'warning');
    return;
  }
  const dup = programsDraft.findIndex((x, i) => i !== idx && x.name.trim().toLowerCase() === name.toLowerCase());
  if (dup >= 0) {
    showToast(`มีรายการชื่อ "${name}" อยู่ในระบบแล้ว`, 'warning');
    return;
  }
  if (timeToMinutes(defaultEnd) <= timeToMinutes(defaultStart)) {
    showToast('เวลาจบตั้งต้นต้องมากกว่าเวลาเริ่ม', 'warning');
    return;
  }

  const nextList = programsDraft.map(x => ({ ...x }));
  const rec = {
    id: (idx >= 0 && nextList[idx] ? nextList[idx].id : '') || ('prog_' + Date.now().toString(36)),
    name,
    shortName,
    colorKey,
    broadcastMode,
    formType,
    defaultStart,
    defaultEnd,
    calendarTarget,
    active,
    order: idx >= 0 ? idx + 1 : nextList.length + 1
  };

  if (idx >= 0 && nextList[idx]) {
    nextList[idx] = rec;
  } else {
    nextList.push(rec);
  }

  if (!nextList.some(x => x.active !== false)) {
    showToast('ต้องเปิดใช้งานอย่างน้อย 1 รายการ', 'warning');
    return;
  }

  const btn = document.getElementById('btnSaveProgramEditor');
  btn.disabled = true;
  btn.innerHTML = '<span class="spinner-border spinner-border-sm"></span><span>กำลังบันทึก...</span>';

  persistProgramsConfigToServer(nextList, idx >= 0 ? `อัปเดตรายการ "${name}" แล้ว` : `เพิ่มรายการ "${name}" เรียบร้อยแล้ว`)
    .then(ok => {
      btn.disabled = false;
      btn.innerHTML = '<i class="bi bi-check2-circle"></i><span>บันทึกรายการ</span>';
      if (ok) {
        showProgramManagerView('list');
      }
    });
}

function toggleProgramActive(idx, isChecked) {
  if (!programsDraft[idx]) return;
  const nextList = programsDraft.map((p, i) => i === idx ? { ...p, active: !!isChecked } : { ...p });
  if (!nextList.some(p => p.active !== false)) {
    showToast('ต้องเปิดใช้งานอย่างน้อย 1 รายการ', 'warning');
    renderProgramsManagerList();
    return;
  }
  const msg = isChecked
    ? `เปิดใช้งานรายการ "${programsDraft[idx].name}" แล้ว`
    : `ปิดใช้งานรายการ "${programsDraft[idx].name}" แล้ว (คิวเก่ายังอยู่ครบ)`;
  persistProgramsConfigToServer(nextList, msg);
}

function moveProgramOrder(idx, delta) {
  const target = idx + delta;
  if (target < 0 || target >= programsDraft.length) return;
  const nextList = programsDraft.map(p => ({ ...p }));
  const tmp = nextList[idx];
  nextList[idx] = nextList[target];
  nextList[target] = tmp;
  persistProgramsConfigToServer(nextList, 'อัปเดตลำดับรายการเรียบร้อยแล้ว');
}

function requestDeleteProgram(idx) {
  const prog = programsDraft[idx];
  if (!prog) return;
  if (programsDraft.length <= 1) {
    showToast('ต้องเหลือรายการอย่างน้อย 1 รายการในระบบ', 'warning');
    return;
  }
  const histCount = countHistoricalQueuesForProgram(prog);
  const warnText = histCount > 0
    ? `รายการ "${prog.name}" มีประวัติคิวอยู่ ${histCount} รายการ — แนะนำให้ใช้สวิตช์ "ปิดใช้งาน" เพื่อเก็บสีและข้อมูลเดิมไว้ แต่หากต้องการลบถาวรก็สามารถยืนยันได้ครับ`
    : `ต้องการลบรายการ "${prog.name}" ออกจากระบบใช่หรือไม่?`;

  openConfirmDialog(
    'ยืนยันการลบรายการ',
    warnText,
    'ลบรายการ',
    () => {
      const nextList = programsDraft.filter((_, i) => i !== idx);
      if (!nextList.some(p => p.active !== false)) {
        nextList[0].active = true;
      }
      persistProgramsConfigToServer(nextList, `ลบรายการ "${prog.name}" เรียบร้อยแล้ว`);
    }
  );
}

function persistProgramsConfigToServer(nextList, successMsg) {
  const ordered = nextList.map((p, i) => ({ ...p, order: i + 1 }));
  return callGasApi('saveProgramsConfig', { programs: ordered })
    .then(res => {
      if (res && res.success) {
        const rawProgs = Array.isArray(res.programs) ? res.programs : ordered;
        programsConfig = rawProgs.map((p, i) => ({
          ...p,
          defaultStart: normalizeTimeHHMM(p.defaultStart, '14:00'),
          defaultEnd: normalizeTimeHHMM(p.defaultEnd, '16:00'),
          order: p.order || (i + 1)
        }));
        programsDraft = programsConfig.map(p => ({ ...p }));
        renderProgramFilterDropdown();
        renderLegendBarChips();
        renderQaCategoryOptions();
        applyProgramFilterAndRender();
        renderProgramsManagerList();
        showToast(successMsg || res.message || 'บันทึกการตั้งค่ารายการเรียบร้อยแล้ว');
        return true;
      } else {
        showToast((res && res.message) || 'บันทึกไม่สำเร็จ', 'error');
        renderProgramsManagerList();
        return false;
      }
    })
    .catch(err => {
      if (err && err.authRequired) return false;
      showToast('เกิดข้อผิดพลาด: ' + err.message, 'error');
      renderProgramsManagerList();
      return false;
    });
}

// --- Sub-Segments Manager (ใช้ได้กับทุกรายการที่เป็น formType === 'segments') ---

function openSegmentsForProgram(progName) {
  activeSegmentsProgramName = (progName || 'เส้นทางบุญ').trim();
  showProgramManagerView('segments');
  document.getElementById('newSegmentInput').value = '';
  document.getElementById('segmentsDraftList').innerHTML =
    '<div class="text-center py-4"><div class="spinner-border text-primary"></div></div>';

  callGasApi('getProgramSegments', { programName: activeSegmentsProgramName })
    .then(res => {
      if (res && res.success && Array.isArray(res.segments)) {
        segmentsDraft = res.segments.map((s, idx) => ({
          name: s.name || '',
          active: s.active !== false,
          order: idx + 1
        }));
      } else {
        const localList = getSegmentsForProgram(activeSegmentsProgramName);
        segmentsDraft = localList.map((name, idx) => ({ name, active: true, order: idx + 1 }));
      }
      renderSegmentsDraftList();
    })
    .catch(err => {
      if (err && err.authRequired) return;
      const localList = getSegmentsForProgram(activeSegmentsProgramName);
      segmentsDraft = localList.map((name, idx) => ({ name, active: true, order: idx + 1 }));
      renderSegmentsDraftList();
      showToast('โหลดช่วงรายการไม่สำเร็จ ใช้ค่าล่าสุดในเครื่องแทน', 'warning');
    });
}

function cancelSegmentsView() {
  if (returnToQaAfterSettings) {
    programSettingsModal.hide();
  } else {
    showProgramManagerView('list');
  }
}

function renderSegmentsDraftList() {
  const listEl = document.getElementById('segmentsDraftList');
  if (!segmentsDraft || segmentsDraft.length === 0) {
    listEl.innerHTML = '<div class="text-center text-muted py-4 bg-white rounded-4 border">ยังไม่มีช่วงรายการ กรุณาเพิ่มด้านบน</div>';
    return;
  }

  listEl.innerHTML = segmentsDraft.map((seg, idx) => `
    <div class="segment-draft-row ${seg.active ? '' : 'is-inactive'}">
      <div class="d-flex align-items-center gap-2">
        <span class="badge bg-light text-muted border rounded-pill px-2">${idx + 1}</span>
        <input type="text" class="form-control form-control-modern segment-name-input bg-white" value="${escapeHtml(seg.name)}" oninput="updateSegmentDraftName(${idx}, this.value)" placeholder="ชื่อช่วงรายการ">
      </div>
      <div class="d-flex justify-content-between align-items-center flex-wrap gap-2">
        <div class="form-check form-switch m-0">
          <input class="form-check-input" type="checkbox" id="segActive_${idx}" ${seg.active ? 'checked' : ''} onchange="toggleSegmentDraftActive(${idx}, this.checked)">
          <label class="form-check-label small fw-semibold ${seg.active ? 'text-success' : 'text-muted'}" for="segActive_${idx}">
            ${seg.active ? 'เปิดใช้งาน' : 'ยกเลิกชั่วคราว'}
          </label>
        </div>
        <div class="d-flex align-items-center gap-1">
          <button type="button" class="btn btn-sm btn-light border" ${idx === 0 ? 'disabled' : ''} onclick="moveSegmentDraft(${idx}, -1)" title="เลื่อนขึ้น">
            <i class="bi bi-arrow-up"></i>
          </button>
          <button type="button" class="btn btn-sm btn-light border" ${idx === segmentsDraft.length - 1 ? 'disabled' : ''} onclick="moveSegmentDraft(${idx}, 1)" title="เลื่อนลง">
            <i class="bi bi-arrow-down"></i>
          </button>
          <button type="button" class="btn btn-sm btn-outline-danger" onclick="removeSegmentDraft(${idx})" title="ลบช่วงนี้">
            <i class="bi bi-trash3"></i>
          </button>
        </div>
      </div>
    </div>`).join('');
}

function addSegmentDraft(event) {
  event.preventDefault();
  const input = document.getElementById('newSegmentInput');
  const name = input.value.trim();
  if (!name) return;
  if (name === 'อื่นๆ') {
    showToast('ตัวเลือก "อื่นๆ" มีอยู่ในระบบอัตโนมัติแล้ว', 'warning');
    return;
  }
  if (segmentsDraft.some(s => s.name.trim().toLowerCase() === name.toLowerCase())) {
    showToast('มีชื่อช่วงรายการนี้อยู่แล้ว', 'warning');
    return;
  }
  segmentsDraft.push({ name, active: true, order: segmentsDraft.length + 1 });
  input.value = '';
  renderSegmentsDraftList();
}

function updateSegmentDraftName(idx, value) {
  if (segmentsDraft[idx]) {
    segmentsDraft[idx].name = value;
  }
}

function toggleSegmentDraftActive(idx, isChecked) {
  if (!segmentsDraft[idx]) return;
  segmentsDraft[idx].active = !!isChecked;
  renderSegmentsDraftList();
}

function moveSegmentDraft(idx, delta) {
  const next = idx + delta;
  if (next < 0 || next >= segmentsDraft.length) return;
  const tmp = segmentsDraft[idx];
  segmentsDraft[idx] = segmentsDraft[next];
  segmentsDraft[next] = tmp;
  renderSegmentsDraftList();
}

function removeSegmentDraft(idx) {
  if (segmentsDraft.length <= 1) {
    showToast('ต้องเหลือช่วงรายการอย่างน้อย 1 รายการ', 'warning');
    return;
  }
  segmentsDraft.splice(idx, 1);
  renderSegmentsDraftList();
}

function saveProgramSegmentsToServer() {
  const cleaned = segmentsDraft
    .map((s, idx) => ({ name: (s.name || '').trim(), active: s.active !== false, order: idx + 1 }))
    .filter(s => s.name && s.name !== 'อื่นๆ');

  if (cleaned.filter(s => s.active).length === 0) {
    showToast('กรุณาเปิดใช้งานช่วงรายการอย่างน้อย 1 รายการ', 'warning');
    return;
  }

  const btn = document.getElementById('btnSaveSegments');
  btn.disabled = true;
  btn.innerHTML = '<span class="spinner-border spinner-border-sm"></span><span>กำลังบันทึก...</span>';

  callGasApi('saveProgramSegments', { programName: activeSegmentsProgramName, segments: cleaned })
    .then(res => {
      btn.disabled = false;
      btn.innerHTML = '<i class="bi bi-check2-circle"></i><span>บันทึกช่วงรายการ</span>';
      if (res && res.success) {
        const activeList = (res.activeNames && res.activeNames.length > 0)
          ? res.activeNames
          : cleaned.filter(s => s.active).map(s => s.name);
        programSegmentsMap[activeSegmentsProgramName] = activeList;
        if (activeSegmentsProgramName === 'เส้นทางบุญ') {
          sentangSegments = activeList;
        }
        renderSentangSegmentOptions(undefined, activeSegmentsProgramName);
        showToast(res.message || 'บันทึกการตั้งค่าช่วงรายการเรียบร้อยแล้ว');
        if (returnToQaAfterSettings) {
          programSettingsModal.hide();
        } else {
          showProgramManagerView('list');
        }
      } else {
        showToast((res && res.message) || 'บันทึกไม่สำเร็จ', 'error');
      }
    })
    .catch(err => {
      btn.disabled = false;
      btn.innerHTML = '<i class="bi bi-check2-circle"></i><span>บันทึกช่วงรายการ</span>';
      if (err && err.authRequired) return;
      showToast('เกิดข้อผิดพลาด: ' + err.message, 'error');
    });
}

// ============================================================================
// 10. EXPORT CALENDAR AS IMAGE (DESKTOP + MOBILE SAFE)
// ============================================================================

function downloadAsImage() {
  const captureEl = document.getElementById('captureArea');
  const printTitleEl = document.getElementById('printTitle');
  const desktopBtn = document.getElementById('btnSaveImg');
  const mobileBtn = document.getElementById('btnMobileSaveImg');

  const origDesktopHtml = desktopBtn.innerHTML;
  const origMobileHtml = mobileBtn.innerHTML;

  desktopBtn.disabled = true;
  mobileBtn.disabled = true;
  desktopBtn.innerHTML = '<span class="spinner-border spinner-border-sm"></span> กำลังสร้างรูป...';
  mobileBtn.innerHTML = '<span class="spinner-border spinner-border-sm"></span><span>กำลังสร้าง...</span>';

  printTitleEl.style.display = 'block';
  captureEl.classList.add('capture-mode');

  const cleanup = () => {
    printTitleEl.style.display = 'none';
    captureEl.classList.remove('capture-mode');
    desktopBtn.innerHTML = origDesktopHtml;
    mobileBtn.innerHTML = origMobileHtml;
    desktopBtn.disabled = false;
    mobileBtn.disabled = false;
  };

  const monthTag = document.getElementById('monthPicker').value || 'calendar';
  const fileName = `MC_Queue_${monthTag}.png`;

  html2canvas(captureEl, { scale: 2, useCORS: true })
    .then(canvas => {
      cleanup();
      canvas.toBlob(blob => {
        if (!blob) {
          showToast('สร้างไฟล์รูปภาพไม่สำเร็จ', 'error');
          return;
        }
        const f = new File([blob], fileName, { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [f] })) {
          navigator.share({ files: [f], title: 'คิวพิธีกร' }).catch(() => {});
        } else {
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.download = fileName;
          link.href = url;
          link.click();
          setTimeout(() => URL.revokeObjectURL(url), 5000);
          showToast('บันทึกรูปภาพตารางคิวเรียบร้อยแล้ว');
        }
      }, 'image/png');
    })
    .catch(err => {
      cleanup();
      showToast('สร้างรูปภาพไม่สำเร็จ: ' + err.message, 'error');
    });
}
