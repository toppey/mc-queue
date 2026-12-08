// ============================================================================
// MC Queue — Studio Hub & MC Portal Module (v3.0)
// - MC Role View (My Schedule + Mini Calendar + Script Viewer + Confirm/Decline)
// - 1-Month Event Campaign (2-Color Studio vs Field + Blind 1-Button Sign-up + Admin Board)
// - Station Announcements (Broadcast + Attachment + Read Receipts)
// - In-App Notification Center + Queue Reminders
// - Studio & Personal Analytics Dashboard
// ============================================================================

const portalState = {
  previewAsMc: false,
  previewHostName: '',
  mcTab: 'schedule',      // 'schedule' | 'events' | 'news' | 'stats'
  mcStatsScope: 'year',   // 'month' | 'year'
  teamStatsScope: 'month',// 'month' | 'year'
  eventCampaign: {
    id: 'evt_default',
    name: 'ธรรมยาตราปีที่ 15 (1–31 ม.ค. 70)',
    deadline: '',
    overview: '',
    visibleToMc: false,
    slots: []
  },
  announcements: [],
  notifications: [],
  studioContact: {
    name: 'ทีมจัดคิวสตูดิโอ DMC',
    phone: '081-234-5678'
  },
  totalActiveHosts: 1,
  eventWeekFilter: 'ALL',
  eventLocFilter: 'ALL',
  eventActFilter: 'ALL',
  eventSelectedDate: '',      // 'YYYY-MM-DD' | 'ALL' (empty = auto-pick first slot date)
  eventCalMonth: '',          // 'YYYY-MM'
  eventHideConfirmed: true,
  adminTrackerFilter: 'ALL',
  adminRosterFilter: 'ALL',
  adminRosterWeek: 'ALL',
  adminRosterLoc: 'ALL',
  adminRosterAct: 'ALL',
  adminRosterSelectedDate: '',// 'YYYY-MM-DD' | 'ALL'
  adminRosterCalMonth: '',    // 'YYYY-MM'
  adminRosterSearch: '',
  adminEventSubView: 'board', // 'board' | 'settings' | 'editSlot' | 'bulkSlot'
  editingSlotId: null,
  pendingDeclineCtx: null,
  seenNotifIds: new Set(),
  notifBaselineReady: false,
  lastQueueSig: '',
  lastPortalSig: '',
  pollTimerId: null,
  isPolling: false
};

let notificationsModal = null;
let scriptViewerModal = null;
let declineQueueModal = null;
let confirmTrackerModal = null;
let eventRosterModal = null;
let newsBroadcastModal = null;
let studioStatsModal = null;
let studioContactModal = null;

// ============================================================================
// 1. INITIALIZATION & SYNC HOOKS
// ============================================================================

window.addEventListener('DOMContentLoaded', () => {
  const initModal = id => {
    const el = document.getElementById(id);
    return el ? new bootstrap.Modal(el) : null;
  };
  notificationsModal = initModal('notificationsModal');
  scriptViewerModal = initModal('scriptViewerModal');
  declineQueueModal = initModal('declineQueueModal');
  confirmTrackerModal = initModal('confirmTrackerModal');
  eventRosterModal = initModal('eventRosterModal');
  newsBroadcastModal = initModal('newsBroadcastModal');
  studioStatsModal = initModal('studioStatsModal');
  studioContactModal = initModal('studioContactModal');

  const demoQuickLogin = document.getElementById('demoQuickLoginBox');
  if (demoQuickLogin && typeof IS_LOCAL_DEMO !== 'undefined' && IS_LOCAL_DEMO) {
    demoQuickLogin.classList.remove('d-none');
  }

  startPortalAutoSync();
});

function isAnyInputModalOpen() {
  const inputModalIds = [
    'queueActionModal', 'addHostModal', 'newsBroadcastModal',
    'programSettingsModal', 'studioContactModal', 'teamUsersModal',
    'moveDateModal', 'cropImageModal'
  ];
  return inputModalIds.some(id => {
    const el = document.getElementById(id);
    return el && el.classList.contains('show');
  });
}

function startPortalAutoSync() {
  if (portalState.pollTimerId) clearInterval(portalState.pollTimerId);
  // Local Demo = 5 วินาที (ทดสอบสดๆ ระหว่างคอมฯ-มือถือได้ทันใจ), Production = 25 วินาที
  const intervalMs = (typeof IS_LOCAL_DEMO !== 'undefined' && IS_LOCAL_DEMO) ? 5000 : 25000;
  portalState.pollTimerId = setInterval(() => {
    if (document.hidden) return;
    if (!currentUser || !getStoredToken()) return;
    if (portalState.isPolling) return;
    if (isAnyInputModalOpen()) return;
    runBackgroundPortalSync();
  }, intervalMs);
}

function runBackgroundPortalSync() {
  const pickerVal = document.getElementById('monthPicker') && document.getElementById('monthPicker').value;
  if (!pickerVal) return;
  const [year, month] = pickerVal.split('-');
  const previewHostName = portalState.previewAsMc ? getEffectiveMcName() : '';
  portalState.isPolling = true;

  callGasApi('getMonthQueue', { year, month, programFilter: 'รวมทุกรายการ', previewHostName })
    .then(res => {
      portalState.isPolling = false;
      if (!res || res.success === false) return;

      const newQueueSig = JSON.stringify(res.queue || {});
      const newPortalSig = JSON.stringify({
        ev: res.eventCampaign || null,
        ann: res.announcements || [],
        nt: res.notifications || [],
        sc: res.studioContact || null
      });

      const queueChanged = newQueueSig !== portalState.lastQueueSig;
      const portalChanged = newPortalSig !== portalState.lastPortalSig;

      if (queueChanged) {
        allMonthData = res.queue || {};
        hostOptions = res.hosts || hostOptions;
        guestsHistory = res.guestsHistory || guestsHistory;
        allSearchIndex = res.searchIndex || allSearchIndex;
        portalState.lastQueueSig = newQueueSig;
        if (!isEffectiveMcView()) {
          applyProgramFilterAndRender();
        }
      }

      if (queueChanged || portalChanged) {
        portalState.lastPortalSig = newPortalSig;
        syncPortalBundleFromResponse(res);
        // อัปเดตหน้าต่างที่เปิดค้างอยู่แบบสดๆ โดยไม่กระตุก
        if (document.getElementById('confirmTrackerModal') && document.getElementById('confirmTrackerModal').classList.contains('show')) {
          renderConfirmTrackerBody();
        }
        if (document.getElementById('eventRosterModal') && document.getElementById('eventRosterModal').classList.contains('show') && portalState.adminEventSubView === 'board') {
          renderEventRosterBody();
        }
        if (document.getElementById('notificationsModal') && document.getElementById('notificationsModal').classList.contains('show')) {
          renderNotificationsListOnly();
        }
      }
    })
    .catch(() => {
      portalState.isPolling = false;
    });
}

function isRealMcUser() {
  return !!(currentUser && currentUser.role === 'MC');
}

function isEffectiveMcView() {
  return isRealMcUser() || portalState.previewAsMc;
}

function getEffectiveMcName() {
  if (isRealMcUser()) {
    return (currentUser.hostName || currentUser.name || '').trim();
  }
  if (portalState.previewAsMc && portalState.previewHostName) {
    return portalState.previewHostName.trim();
  }
  const firstReady = hostOptions.find(h => h.status !== 'Retire') || hostOptions[0];
  return firstReady ? firstReady.name : '';
}

function doesHostMatchQueueSlot(slotHostStr, targetMcName) {
  if (!slotHostStr || !targetMcName) return false;
  const a = slotHostStr.trim();
  const b = targetMcName.trim();
  if (a === b) return true;
  if (a.startsWith(b + ' ') || b.startsWith(a + ' ')) return true;
  const hInfo = findHostInfo(a);
  return !!(hInfo && hInfo.name === b);
}

function doesQueueRequireConfirm(it, dateStr = '') {
  if (!it) return false;
  const meta = parseQueueDisplayMeta(it, dateStr);
  return !!meta.isSpecial;
}

function syncPortalBundleFromResponse(res) {
  if (!res) return;
  if (res.eventCampaign && typeof res.eventCampaign === 'object') {
    portalState.eventCampaign = {
      id: res.eventCampaign.id || 'evt_default',
      name: res.eventCampaign.name || 'อีเวนต์พิเศษ',
      deadline: res.eventCampaign.deadline || '',
      overview: res.eventCampaign.overview || '',
      visibleToMc: !!res.eventCampaign.visibleToMc,
      slots: Array.isArray(res.eventCampaign.slots) ? res.eventCampaign.slots : []
    };
  }
  if (res.studioContact && typeof res.studioContact === 'object') {
    portalState.studioContact = {
      name: res.studioContact.name || 'ทีมจัดคิวสตูดิโอ DMC',
      phone: res.studioContact.phone || '081-234-5678'
    };
  }
  if (Array.isArray(res.announcements)) {
    portalState.announcements = res.announcements;
  }
  if (Array.isArray(res.notifications)) {
    const incoming = res.notifications;
    if (!portalState.notifBaselineReady) {
      incoming.forEach(n => portalState.seenNotifIds.add(n.id));
      portalState.notifBaselineReady = true;
    } else {
      const brandNew = incoming.filter(n => n.unread && !portalState.seenNotifIds.has(n.id));
      incoming.forEach(n => portalState.seenNotifIds.add(n.id));
      if (brandNew.length > 0) {
        const latest = brandNew[0];
        showToast(`🔔 ${latest.title}`, 'info');
        const bellBtn = document.querySelector('.notif-bell-btn');
        if (bellBtn) {
          bellBtn.classList.remove('bell-ringing');
          void bellBtn.offsetWidth;
          bellBtn.classList.add('bell-ringing');
        }
      }
    }
    portalState.notifications = incoming;
  }
  if (res.queue) {
    portalState.lastQueueSig = JSON.stringify(res.queue);
  }
  portalState.lastPortalSig = JSON.stringify({
    ev: portalState.eventCampaign || null,
    ann: portalState.announcements || [],
    nt: portalState.notifications || [],
    sc: portalState.studioContact || null
  });
  if (res.totalActiveHosts) {
    portalState.totalActiveHosts = res.totalActiveHosts;
  }

  if (!portalState.previewHostName && hostOptions.length > 0) {
    const firstH = hostOptions.find(h => h.status !== 'Retire') || hostOptions[0];
    if (firstH) portalState.previewHostName = firstH.name;
  }

  if (!portalState.eventCampaign.visibleToMc && portalState.mcTab === 'events') {
    portalState.mcTab = 'schedule';
  }

  applyPortalLayoutAndBadges();
}

function applyPortalLayoutAndBadges() {
  const mcMode = isEffectiveMcView();
  const topToolbar = document.querySelector('.top-toolbar');
  const controlsRow = document.querySelector('.toolbar-controls-row');
  const scrollArea = document.querySelector('.scroll-content-area');
  const teamBottomNav = document.querySelector('.mobile-bottom-nav');
  const mcView = document.getElementById('mcPortalView');
  const mcBottomNav = document.getElementById('mcPortalBottomNav');
  const hubBar = document.getElementById('studioHubBar');
  const desktopTeamBtns = document.querySelectorAll('.team-only-toolbar-btn');
  const menuSwitchMc = document.getElementById('menuPreviewMcItem');
  const menuLogsItem = document.getElementById('menuActivityLogsItem');

  if (topToolbar) topToolbar.classList.toggle('mc-mode-toolbar', mcMode);
  if (controlsRow) controlsRow.classList.toggle('d-none', mcMode);
  if (scrollArea) scrollArea.classList.toggle('d-none', mcMode);
  if (teamBottomNav) teamBottomNav.classList.toggle('d-none', mcMode);
  desktopTeamBtns.forEach(el => el.classList.toggle('d-none', mcMode));
  if (menuLogsItem) menuLogsItem.classList.toggle('d-none', isRealMcUser());

  if (mcView) mcView.classList.toggle('d-none', !mcMode);
  if (mcBottomNav) mcBottomNav.classList.toggle('d-none', !mcMode);

  const canManageHub = currentUser && (currentUser.role === 'Admin' || currentUser.role === 'Editor');
  if (hubBar) hubBar.classList.toggle('d-none', mcMode || !canManageHub);
  if (menuSwitchMc) menuSwitchMc.classList.toggle('d-none', isRealMcUser());
  const menuContactItem = document.getElementById('menuStudioContactItem');
  if (menuContactItem) menuContactItem.classList.toggle('d-none', !canManageHub);

  const brandTitle = document.querySelector('.app-brand-title');
  if (brandTitle) {
    brandTitle.innerText = mcMode ? 'พอร์ทัลพิธีกร' : 'จัดคิว MC';
  }

  renderNotifBellBadge();
  renderStudioHubCounts();

  if (mcMode) {
    renderMcPortal();
  }
}

function togglePreviewMcMode(enable) {
  if (isRealMcUser()) return;
  portalState.previewAsMc = enable !== undefined ? !!enable : !portalState.previewAsMc;
  if (portalState.previewAsMc && !portalState.previewHostName && hostOptions.length > 0) {
    portalState.previewHostName = hostOptions[0].name;
  }
  portalState.notifBaselineReady = false;
  portalState.seenNotifIds.clear();
  applyPortalLayoutAndBadges();
  runBackgroundPortalSync();
}

function onChangePreviewHost(newHostName) {
  portalState.previewHostName = newHostName;
  portalState.notifBaselineReady = false;
  portalState.seenNotifIds.clear();
  renderMcPortal();
  runBackgroundPortalSync();
}

function refreshPortalNotificationsForActiveView() {
  runBackgroundPortalSync();
}

// ============================================================================
// 2. MC HOST+BIRTH LOGIN, MAGIC LINK & QUICK DEMO LOGIN
// ============================================================================

let mcLoginHostsLoaded = false;

function loadMcLoginHostDropdown(forceReload = false) {
  const sel = document.getElementById('mcLoginHostSelect');
  if (!sel) return;
  if (mcLoginHostsLoaded && !forceReload && sel.options.length > 1) return;
  sel.innerHTML = '<option value="">กำลังโหลดรายชื่อพิธีกร...</option>';
  callGasApi('getPublicHostsForLogin', {})
    .then(res => {
      const list = (res && res.hosts) || [];
      if (list.length === 0) {
        sel.innerHTML = '<option value="">ไม่พบรายชื่อพิธีกร กรุณาลองใหม่</option>';
        return;
      }
      mcLoginHostsLoaded = true;
      sel.innerHTML = '<option value="">-- แตะเพื่อเลือกชื่อของคุณ --</option>' +
        list.map(h => `<option value="${h.rowIdx}">${escapeHtml(h.displayName || h.name)}</option>`).join('');
    })
    .catch(() => {
      sel.innerHTML = '<option value="">โหลดรายชื่อไม่สำเร็จ กรุณารีเฟรชหน้าเว็บ</option>';
    });
}

function switchAuthLoginTab(tab) {
  const isMc = (tab === 'mc');
  const mcForm = document.getElementById('mcPhoneLoginForm');
  const teamForm = document.getElementById('loginForm');
  const btnMc = document.getElementById('authTabMc');
  const btnTeam = document.getElementById('authTabTeam');
  if (mcForm) mcForm.classList.toggle('d-none', !isMc);
  if (teamForm) teamForm.classList.toggle('d-none', isMc);
  if (btnMc) btnMc.className = `btn btn-sm flex-grow-1 fw-bold rounded-2 ${isMc ? 'btn-primary' : 'btn-light text-secondary'}`;
  if (btnTeam) btnTeam.className = `btn btn-sm flex-grow-1 fw-bold rounded-2 ${!isMc ? 'btn-primary' : 'btn-light text-secondary'}`;
  const mcErr = document.getElementById('mcLoginErrorAlert');
  const tmErr = document.getElementById('loginErrorAlert');
  if (mcErr) mcErr.classList.add('d-none');
  if (tmErr) tmErr.classList.add('d-none');
  if (isMc) loadMcLoginHostDropdown();
  setTimeout(() => {
    const inp = document.getElementById(isMc ? 'mcLoginHostSelect' : 'loginEmailInput');
    if (inp) inp.focus();
  }, 60);
}

async function handleMcPhoneLogin(event) {
  event.preventDefault();
  const hostRowIdx = document.getElementById('mcLoginHostSelect').value;
  const birthDDMM = document.getElementById('mcLoginBirth').value.trim();
  const errBox = document.getElementById('mcLoginErrorAlert');
  const btn = document.getElementById('btnMcPhoneLogin');

  errBox.classList.add('d-none');
  if (!hostRowIdx) {
    errBox.innerText = 'กรุณาเลือกชื่อของคุณจากรายการก่อน';
    errBox.classList.remove('d-none');
    return;
  }

  btn.disabled = true;
  btn.innerHTML = '<span class="spinner-border spinner-border-sm"></span> กำลังตรวจสอบ...';

  try {
    const res = await callGasApi('loginMcWithHostBirth', { hostRowIdx: parseInt(hostRowIdx, 10), birthDDMM });
    if (res && res.success && res.token) {
      portalState.previewAsMc = false;
      portalState.previewHostName = '';
      portalState.notifBaselineReady = false;
      portalState.seenNotifIds.clear();
      saveSession(res.token, res.user);
      applyUserUI();
      hideLoginOverlay();
      showToast(res.message || `ยินดีต้อนรับคุณ ${res.user.name}`);
      loadCalendar();
    } else {
      errBox.innerText = (res && res.message) || 'เข้าสู่ระบบไม่สำเร็จ';
      errBox.classList.remove('d-none');
    }
  } catch (err) {
    errBox.innerText = 'เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ: ' + err.message;
    errBox.classList.remove('d-none');
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="bi bi-box-arrow-in-right"></i> เข้าสู่ระบบพิธีกร';
  }
}

async function tryMagicLinkAutoLogin() {
  const params = new URLSearchParams(window.location.search);
  const magicKey = (params.get('mc') || '').trim();
  if (!magicKey) return false;

  try {
    const res = await callGasApi('loginWithMagicKey', { magicKey });
    if (res && res.success && res.token) {
      portalState.previewAsMc = false;
      portalState.previewHostName = '';
      portalState.notifBaselineReady = false;
      portalState.seenNotifIds.clear();
      saveSession(res.token, res.user);
      // ล้างพารามิเตอร์ ?mc=... ออกจากแถบ URL เพื่อความสะอาดและปลอดภัย
      params.delete('mc');
      const cleanQs = params.toString();
      const cleanUrl = window.location.pathname + (cleanQs ? '?' + cleanQs : '');
      window.history.replaceState({}, document.title, cleanUrl);
      applyUserUI();
      hideLoginOverlay();
      showToast(res.message || `ยินดีต้อนรับคุณ ${res.user.name}`);
      loadCalendar();
      return true;
    } else {
      showLoginOverlay((res && res.message) || 'ลิงก์เข้าสู่ระบบไม่ถูกต้องหรือหมดอายุ');
      return true;
    }
  } catch (err) {
    showLoginOverlay('เข้าสู่ระบบผ่านลิงก์ไม่สำเร็จ: ' + err.message);
    return true;
  }
}

function quickDemoMcHost(hostRowIdx, birthDDMM) {
  switchAuthLoginTab('mc');
  const sel = document.getElementById('mcLoginHostSelect');
  if (sel) sel.value = String(hostRowIdx);
  document.getElementById('mcLoginBirth').value = birthDDMM;
  document.getElementById('mcPhoneLoginForm').requestSubmit();
}

function quickDemoLogin(email) {
  switchAuthLoginTab('team');
  document.getElementById('loginEmailInput').value = email;
  document.getElementById('loginPasscodeInput').value = '';
  document.getElementById('loginForm').requestSubmit();
}

function copyHostMagicLink() {
  const mkey = window._activeProfileMagicKey || '';
  if (!mkey) {
    showToast('ไม่พบลิงก์ส่วนตัวของพิธีกรท่านนี้', 'warning');
    return;
  }
  const baseUrl = window.location.origin + window.location.pathname;
  const demoPart = (typeof IS_LOCAL_DEMO !== 'undefined' && IS_LOCAL_DEMO) ? 'demo=1&' : '';
  const fullLink = `${baseUrl}?${demoPart}mc=${encodeURIComponent(mkey)}`;
  copyTextToClipboard(fullLink, 'คัดลอกลิงก์ส่วนตัวส่ง LINE แล้ว ✓');
}

function resetCurrentHostMagicLink() {
  const rowIdx = window._activeProfileHostRowIdx;
  if (!rowIdx) return;
  openConfirmDialog(
    'สร้างลิงก์ส่วนตัวใหม่',
    'ลิงก์เดิมที่เคยส่งไปจะใช้งานไม่ได้ทันที และระบบจะสร้างลิงก์ใหม่ให้แทน ยืนยันหรือไม่?',
    'สร้างลิงก์ใหม่',
    () => {
      callGasApi('resetHostMagicKey', { rowIdx })
        .then(res => {
          if (res && res.success && res.magicKey) {
            window._activeProfileMagicKey = res.magicKey;
            copyHostMagicLink();
            showToast(res.message || 'สร้างและคัดลอกลิงก์ใหม่แล้ว');
          } else {
            showToast((res && res.message) || 'สร้างลิงก์ใหม่ไม่สำเร็จ', 'error');
          }
        })
        .catch(err => showToast('เกิดข้อผิดพลาด: ' + err.message, 'error'));
    }
  );
}

// ============================================================================
// 3. NOTIFICATIONS BELL & DRAWER
// ============================================================================

function renderNotifBellBadge() {
  const unread = (portalState.notifications || []).filter(n => n.unread).length;
  const dot = document.getElementById('notifBadgeDot');
  if (!dot) return;
  dot.innerText = unread > 99 ? '99+' : String(unread);
  dot.classList.toggle('d-none', unread === 0);
}

function inferNotifLinkType(n) {
  if (n && n.linkType) return n.linkType;
  const hay = `${(n && n.title) || ''} ${(n && n.body) || ''}`;
  if (hay.includes('ธรรมยาตรา') || hay.includes('อีเวนต์') || hay.includes('ลงชื่อ')) return 'event';
  if (hay.includes('ประกาศ') || hay.includes('ข่าวสาร') || hay.includes('📢')) return 'news';
  if (hay.includes('ยืนยันรับคิวแล้ว') || hay.includes('ติดภารกิจ')) return 'tracker';
  return 'queue';
}

function renderNotificationsListOnly() {
  const listEl = document.getElementById('notificationsListBody');
  if (!listEl) return;
  const items = portalState.notifications || [];
  if (items.length === 0) {
    listEl.innerHTML = '<div class="text-center text-muted py-5 bg-white rounded-4 border">ยังไม่มีการแจ้งเตือนใหม่</div>';
  } else {
    listEl.innerHTML = items.map((n, idx) => `
      <div class="notif-item-card p-3 rounded-4 border ${n.unread ? 'bg-primary bg-opacity-10 border-primary border-opacity-25' : 'bg-white'}" onclick="handleNotificationClick(${idx})">
        <div class="d-flex justify-content-between align-items-start gap-2">
          <div class="fw-bold text-dark small">
            ${n.unread ? '<span class="badge bg-primary me-1" style="font-size:0.65rem;">ใหม่</span>' : ''}${escapeHtml(n.title)}
          </div>
          <span class="text-muted flex-shrink-0" style="font-size:0.72rem;">${escapeHtml(n.createdAt || '')}</span>
        </div>
        <div class="d-flex justify-content-between align-items-end gap-2 mt-1">
          <div class="small text-secondary">${escapeHtml(n.body || '')}</div>
          <i class="bi bi-chevron-right text-primary flex-shrink-0 small"></i>
        </div>
      </div>`).join('');
  }
}

function openNotificationsModal() {
  renderNotificationsListOnly();
  notificationsModal.show();
  runBackgroundPortalSync();
}

function handleNotificationClick(idx) {
  const n = (portalState.notifications || [])[idx];
  if (!n) return;
  const ltype = inferNotifLinkType(n);
  notificationsModal.hide();

  const previewHostName = portalState.previewAsMc ? getEffectiveMcName() : '';
  if (n.unread) {
    callGasApi('markNotificationsRead', { previewHostName })
      .then(res => {
        if (res && res.success) {
          portalState.notifications = res.notifications || [];
          renderNotifBellBadge();
        }
      })
      .catch(() => {});
  }

  setTimeout(() => {
    if (isEffectiveMcView()) {
      if (ltype === 'event' && portalState.eventCampaign && portalState.eventCampaign.visibleToMc) {
        switchMcPortalTab('events');
      } else if (ltype === 'news') {
        switchMcPortalTab('news');
      } else {
        switchMcPortalTab('schedule');
        if (n.targetDate && /^\d{4}-\d{2}-\d{2}$/.test(n.targetDate)) {
          const targetMonth = n.targetDate.slice(0, 7);
          if (document.getElementById('monthPicker').value !== targetMonth) {
            setPickerMonthValue(targetMonth);
            loadCalendar();
          }
        }
      }
    } else {
      if (ltype === 'tracker') openConfirmTrackerModal();
      else if (ltype === 'event') openEventRosterModal();
      else if (ltype === 'news') openNewsBroadcastModal();
      else if (n.targetDate && /^\d{4}-\d{2}-\d{2}$/.test(n.targetDate)) navigateToDate(n.targetDate);
      else openConfirmTrackerModal();
    }
  }, 180);
}

function markAllMyNotificationsRead() {
  const previewHostName = portalState.previewAsMc ? getEffectiveMcName() : '';
  callGasApi('markNotificationsRead', { previewHostName })
    .then(res => {
      if (res && res.success) {
        portalState.notifications = res.notifications || [];
        renderNotifBellBadge();
        openNotificationsModal();
        showToast('ทำเครื่องหมายว่าอ่านทั้งหมดแล้ว');
      }
    })
    .catch(() => {});
}

// ============================================================================
// 4. MC PORTAL VIEW (4 TABS: SCHEDULE, EVENTS, NEWS, STATS)
// ============================================================================

function switchMcPortalTab(tab) {
  portalState.mcTab = tab;
  renderMcPortal();
}

function renderMcPortal() {
  const viewEl = document.getElementById('mcPortalView');
  const navInner = document.getElementById('mcPortalNavInner');
  if (!viewEl || !navInner) return;

  const mcName = getEffectiveMcName();
  const evVisible = !!(portalState.eventCampaign && portalState.eventCampaign.visibleToMc);
  if (!evVisible && portalState.mcTab === 'events') {
    portalState.mcTab = 'schedule';
  }

  // Render Bottom Nav (3 tabs normally, 4 tabs when Event Campaign is active!)
  const tabs = [
    { id: 'schedule', label: 'คิวของฉัน', icon: 'bi-calendar2-check' },
    ...(evVisible ? [{ id: 'events', label: 'ลงคิวธรรมยาตรา ปีที่ 15', icon: 'bi-hand-index-thumb', dot: true }] : []),
    { id: 'news', label: 'ข่าวสาร', icon: 'bi-megaphone' },
    { id: 'stats', label: 'ฉัน/ประวัติ', icon: 'bi-person-circle' }
  ];
  navInner.style.gridTemplateColumns = `repeat(${tabs.length}, minmax(0, 1fr))`;
  navInner.innerHTML = tabs.map(t => `
    <button type="button" class="mc-nav-btn ${portalState.mcTab === t.id ? 'active' : ''}" onclick="switchMcPortalTab('${t.id}')">
      <i class="bi ${t.icon}"></i>
      <span>${t.label}</span>
      ${t.dot && portalState.mcTab !== t.id ? '<span class="mc-nav-dot"></span>' : ''}
    </button>`).join('');

  // Optional Admin Preview Switcher Banner
  let previewBannerHtml = '';
  if (portalState.previewAsMc && !isRealMcUser()) {
    const opts = hostOptions
      .filter(h => h.status !== 'Retire')
      .map(h => `<option value="${escapeHtml(h.name)}" ${h.name === mcName ? 'selected' : ''}>${escapeHtml(h.displayName || h.name)}</option>`)
      .join('');
    previewBannerHtml = `
      <div class="mc-preview-banner">
        <div class="d-flex align-items-center gap-2 flex-wrap">
          <span class="badge bg-warning text-dark"><i class="bi bi-eye-fill me-1"></i>โหมดจำลองมุมมองพิธีกร</span>
          <select class="mc-preview-select" onchange="onChangePreviewHost(this.value)">${opts}</select>
        </div>
        <button type="button" class="btn btn-sm btn-light fw-bold rounded-pill px-3" onclick="togglePreviewMcMode(false)">
          <i class="bi bi-arrow-left me-1"></i>กลับมุมมองทีมงาน
        </button>
      </div>`;
  }

  let bodyHtml = '';
  if (portalState.mcTab === 'schedule') bodyHtml = renderMcScheduleTab(mcName);
  else if (portalState.mcTab === 'events') bodyHtml = renderMcEventsTab(mcName);
  else if (portalState.mcTab === 'news') bodyHtml = renderMcNewsTab(mcName);
  else bodyHtml = renderMcStatsTab(mcName);

  viewEl.innerHTML = `<div class="mc-portal-container">${previewBannerHtml}${bodyHtml}</div>`;
}

function getMyQueueStatusOnItem(it, mcName) {
  if (doesHostMatchQueueSlot(it.host1, mcName)) {
    return { slot: 1, status: it.host1Status || 'pending', reason: it.host1Reason || '' };
  }
  if (doesHostMatchQueueSlot(it.host2, mcName)) {
    return { slot: 2, status: it.host2Status || 'pending', reason: it.host2Reason || '' };
  }
  return { slot: 0, status: 'pending', reason: '' };
}

function renderMcScheduleTab(mcName) {
  const pickerVal = document.getElementById('monthPicker').value;
  if (!pickerVal) return '';
  const [year, month] = pickerVal.split('-').map(Number);
  const monthLabel = `${MONTHS_TH[month - 1]} ${year + 543}`;

  // Collect all queues belonging to this MC in the selected month
  const myItems = [];
  const qByDay = {};
  const sortedDates = Object.keys(allMonthData || {}).sort();
  sortedDates.forEach(dStr => {
    (allMonthData[dStr] || []).forEach(it => {
      if (doesHostMatchQueueSlot(it.host1, mcName) || doesHostMatchQueueSlot(it.host2, mcName)) {
        const reqConfirm = doesQueueRequireConfirm(it, dStr);
        const mySt = getMyQueueStatusOnItem(it, mcName);
        const entry = {
          dateStr: dStr,
          day: parseInt(dStr.split('-')[2], 10),
          item: it,
          requiresConfirm: reqConfirm,
          myStatus: reqConfirm ? mySt.status : 'normal',
          myReason: mySt.reason
        };
        myItems.push(entry);
        if (!qByDay[entry.day]) qByDay[entry.day] = entry;
        else if (entry.requiresConfirm && entry.myStatus === 'pending') qByDay[entry.day] = entry;
      }
    });
  });

  // Pinned announcement banner
  const pinnedAnn = (portalState.announcements || []).find(a => a.pinned) || (portalState.announcements || [])[0];
  const pinnedHtml = pinnedAnn ? `
    <div class="mc-pinned-news-bar mb-3" onclick="switchMcPortalTab('news')">
      <div class="min-w-0 d-flex align-items-center gap-2">
        <span class="badge rounded-pill bg-warning text-dark flex-shrink-0">📢 ${escapeHtml(pinnedAnn.tag || 'ข่าวสาร')}</span>
        <span class="fw-bold text-dark small text-truncate">${escapeHtml(pinnedAnn.title)}</span>
      </div>
      <i class="bi bi-chevron-right text-warning fw-bold flex-shrink-0"></i>
    </div>` : '';

  // Hybrid Mini Month Calendar (Today highlighted in solid blue, NO Wan Phra clutter!)
  const firstDow = new Date(year, month - 1, 1).getDay();
  const daysInMonth = new Date(year, month, 0).getDate();
  const now = new Date();
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const dows = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];

  let cellsHtml = '';
  for (let i = 0; i < firstDow; i++) cellsHtml += '<div></div>';
  for (let d = 1; d <= daysInMonth; d++) {
    const dStr = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const isToday = (dStr === todayStr);
    const qEntry = qByDay[d];
    let cellCls = 'mc-mini-cell';
    let subHtml = '<span style="height:6px;"></span>';
    let clickAttr = '';

    const getDotCls = qe => {
      if (!qe.requiresConfirm) return 'mc-dot-normal';
      if (qe.myStatus === 'confirmed') return 'mc-dot-confirmed';
      if (qe.myStatus === 'declined') return 'mc-dot-declined';
      return 'mc-dot-pending';
    };

    if (isToday && qEntry) {
      cellCls += ' is-today has-queue';
      subHtml = `<span class="mc-mini-dot ${getDotCls(qEntry)}"></span>`;
      clickAttr = `onclick="jumpToMcQueueCard('${qEntry.dateStr}_${qEntry.item.rowIdx}')"`;
    } else if (isToday) {
      cellCls += ' is-today';
      subHtml = '<span class="mc-mini-today-sub">วันนี้</span>';
    } else if (qEntry) {
      cellCls += ' has-queue';
      subHtml = `<span class="mc-mini-dot ${getDotCls(qEntry)}"></span>`;
      clickAttr = `onclick="jumpToMcQueueCard('${qEntry.dateStr}_${qEntry.item.rowIdx}')"`;
    }

    cellsHtml += `<div class="${cellCls}" ${clickAttr}><span>${d}</span>${subHtml}</div>`;
  }

  const miniCalHtml = `
    <div class="mc-mini-cal-card mb-3">
      <div class="d-flex justify-content-between align-items-center mb-3">
        <button type="button" class="btn btn-sm btn-light border rounded-3 px-2.5" onclick="stepMonth(-1)">
          <i class="bi bi-chevron-left"></i>
        </button>
        <div class="fw-bold text-dark">
          ${escapeHtml(monthLabel)}
          <span class="badge rounded-pill bg-primary bg-opacity-10 text-primary ms-1">${myItems.length} คิว</span>
        </div>
        <button type="button" class="btn btn-sm btn-light border rounded-3 px-2.5" onclick="stepMonth(1)">
          <i class="bi bi-chevron-right"></i>
        </button>
      </div>
      <div class="mc-mini-dow-grid">
        ${dows.map((w, i) => `<div class="${i === 0 ? 'text-danger' : (i === 6 ? 'text-primary' : '')}">${w}</div>`).join('')}
      </div>
      <div class="mc-mini-days-grid">${cellsHtml}</div>
      <div class="d-flex justify-content-center align-items-center flex-wrap gap-3 mt-3 pt-2 border-top text-muted" style="font-size:0.73rem;">
        <span class="d-inline-flex align-items-center gap-1"><span style="width:10px;height:10px;border-radius:3px;background:#2563eb;display:inline-block;"></span>วันนี้</span>
        <span class="d-inline-flex align-items-center gap-1"><span class="mc-mini-dot mc-dot-normal m-0"></span>คิวปกติ</span>
        <span class="d-inline-flex align-items-center gap-1"><span class="mc-mini-dot mc-dot-confirmed m-0"></span>ยืนยันพิเศษ</span>
        <span class="d-inline-flex align-items-center gap-1"><span class="mc-mini-dot mc-dot-pending m-0"></span>รอยืนยันพิเศษ</span>
      </div>
    </div>`;

  // Queue Cards List
  let cardsHtml = '';
  if (myItems.length === 0) {
    cardsHtml = `
      <div class="bg-white rounded-4 border p-5 text-center text-muted">
        <i class="bi bi-calendar2-x fs-2 d-block mb-2 opacity-50"></i>
        ไม่มีคิวงานของคุณในเดือน${escapeHtml(monthLabel)}
      </div>`;
  } else {
    cardsHtml = myItems.map(({ dateStr, item, requiresConfirm, myStatus }) => {
      const meta = parseQueueDisplayMeta(item, dateStr);
      const clipClass = meta.isTape ? 'clip-none' : 'clip-live';
      const liveClip = meta.isTape ? '' : '<div class="prog-type-clip"><span class="prog-live-label">LIVE</span></div>';
      const coHost = doesHostMatchQueueSlot(item.host1, mcName) ? item.host2 : item.host1;
      const isField = item.locationType === 'field';
      const hasScript = !!(item.scriptName || item.scriptUrl || item.scriptContent);

      // การยืนยันรับคิวใช้เฉพาะอีเวนต์ / รายการพิเศษเท่านั้น (รายการปกติไม่ต้องกดคอนเฟิร์มไปมา)
      let stChip = '';
      if (requiresConfirm) {
        if (myStatus === 'confirmed') stChip = '<span class="confirm-chip confirm-chip-ok">✓ ยืนยันแล้ว</span>';
        else stChip = '<span class="confirm-chip confirm-chip-pending">⏳ รอยืนยันคิวพิเศษ</span>';
      }

      const scriptBtnHtml = hasScript
        ? `<button type="button" class="mc-script-btn" onclick="openQueueScriptViewer('${escapeHtml(dateStr)}', '${escapeHtml(String(item.rowIdx))}')">
            <i class="bi bi-file-earmark-text-fill"></i> เปิดดูบทรายการ
          </button>`
        : '<span class="text-muted" style="font-size:0.75rem;">ยังไม่มีไฟล์บท</span>';

      let actionsHtml = '';
      if (requiresConfirm && myStatus !== 'confirmed') {
        actionsHtml = `<div class="row g-2 pt-2 mt-2 border-top">
            <div class="col-6">
              <button type="button" class="btn btn-modern btn-success w-100 fw-bold text-white" onclick="confirmMyQueueDirect('${escapeHtml(dateStr)}', '${escapeHtml(String(item.rowIdx))}')">
                <i class="bi bi-check2-circle"></i> ยืนยันรับคิว
              </button>
            </div>
            <div class="col-6">
              <button type="button" class="btn btn-modern btn-modern-light w-100 fw-semibold text-danger border" onclick="openDeclineQueueModal('${escapeHtml(dateStr)}', '${escapeHtml(String(item.rowIdx))}', '${escapeHtml(meta.cardTitle)}')">
                <i class="bi bi-telephone-fill"></i> ยกเลิก / โทรแจ้ง
              </button>
            </div>
          </div>`;
      } else {
        const leftTxt = requiresConfirm ? 'ยืนยันรับคิวเรียบร้อยแล้ว' : '';
        actionsHtml = `<div class="d-flex justify-content-between align-items-center pt-2 mt-2 border-top small">
            <span class="text-muted" style="font-size:0.78rem;">${leftTxt}</span>
            <button type="button" class="btn btn-sm btn-link text-danger text-decoration-none p-0 fw-semibold" onclick="openDeclineQueueModal('${escapeHtml(dateStr)}', '${escapeHtml(String(item.rowIdx))}', '${escapeHtml(meta.cardTitle)}')">
              <i class="bi bi-telephone-fill me-1"></i>ติดภารกิจ / โทรแจ้งทีมงาน
            </button>
          </div>`;
      }

      return `
        <div class="mc-q-card mb-2.5" id="mc_qcard_${escapeHtml(dateStr)}_${escapeHtml(String(item.rowIdx))}">
          <div class="d-flex justify-content-between align-items-center gap-2 mb-2">
            <div class="d-flex align-items-center gap-2 flex-wrap">
              <span class="fw-bold text-dark small">${escapeHtml(formatThaiFullDate(dateStr))}</span>
              ${isField ? '<span class="ev-loc-badge-field">🚐 ภาคสนาม</span>' : ''}
            </div>
            ${stChip}
          </div>

          <div class="prog-pill ${meta.cls} ${clipClass}" style="cursor:default;">
            <div class="prog-pill-body">
              <div class="prog-header-wrap">
                <span class="prog-title-main">${escapeHtml(meta.cardTitle)}</span>
                <div class="prog-time-row">
                  ${meta.timeText ? `<span class="prog-time-tag">${escapeHtml(meta.timeText)} น.</span>` : ''}
                  ${coHost ? `<span class="small opacity-75">คู่กับ: ${escapeHtml(coHost)}</span>` : ''}
                </div>
              </div>
              ${meta.detailLine && !meta.isSpecial ? `<div class="small mt-1 opacity-85">${escapeHtml(meta.detailLine)}</div>` : ''}
            </div>
            ${liveClip}
          </div>

          <div class="d-flex justify-content-between align-items-center flex-wrap gap-2 mt-2">
            <div class="small text-secondary">${item.note ? '📝 ' + escapeHtml(item.note) : ''}</div>
            ${scriptBtnHtml}
          </div>

          ${actionsHtml}
        </div>`;
    }).join('<div class="mb-2"></div>');
  }

  return `
    ${pinnedHtml}
    ${miniCalHtml}
    <div class="small fw-bold text-secondary mb-2 px-1">คิวงานของคุณในเดือน${escapeHtml(monthLabel)}</div>
    ${cardsHtml}`;
}

function jumpToMcQueueCard(cardKey) {
  const el = document.getElementById('mc_qcard_' + cardKey);
  if (!el) return;
  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  el.classList.add('highlight-pulse');
  setTimeout(() => el.classList.remove('highlight-pulse'), 1500);
}

function confirmMyQueueDirect(dateStr, rowIdx) {
  const mcName = getEffectiveMcName();
  callGasApi('respondQueueConfirm', { dateStr, rowIdx, mcName, status: 'confirmed', reason: '' })
    .then(res => {
      if (res && res.success) {
        showToast(res.message || 'ยืนยันรับคิวเรียบร้อยแล้ว ✓');
        silentRefreshCalendar();
      } else {
        showToast((res && res.message) || 'บันทึกไม่สำเร็จ', 'error');
      }
    })
    .catch(err => showToast('เกิดข้อผิดพลาด: ' + err.message, 'error'));
}

function openDeclineQueueModal(dateStr, rowIdx, title) {
  portalState.pendingDeclineCtx = { dateStr, rowIdx, title };
  document.getElementById('dqProgramLabel').innerText = `${title} (${formatThaiShortDate(dateStr)})`;
  const contact = portalState.studioContact || { name: 'ทีมจัดคิวสตูดิโอ DMC', phone: '081-234-5678' };
  document.getElementById('dqTeamContactName').innerText = contact.name || 'ทีมจัดคิวสตูดิโอ DMC';
  document.getElementById('dqTeamContactPhone').innerText = formatDisplayPhone(contact.phone || '-');
  const callBtn = document.getElementById('btnCallTeamToCancel');
  if (callBtn) {
    callBtn.href = cleanTelHref(contact.phone || '');
    callBtn.innerHTML = `<i class="bi bi-telephone-fill me-1"></i> โทรแจ้งทีมงาน (${escapeHtml(formatDisplayPhone(contact.phone || '-'))})`;
  }
  declineQueueModal.show();
}

function openStudioContactModal() {
  const contact = portalState.studioContact || { name: 'ทีมจัดคิวสตูดิโอ DMC', phone: '081-234-5678' };
  document.getElementById('scNameInput').value = contact.name || '';
  document.getElementById('scPhoneInput').value = contact.phone || '';
  studioContactModal.show();
}

function submitStudioContact(e) {
  e.preventDefault();
  const name = document.getElementById('scNameInput').value.trim();
  const phone = document.getElementById('scPhoneInput').value.trim();
  if (!phone) return;
  const btn = document.getElementById('btnSaveStudioContact');
  btn.disabled = true;

  callGasApi('saveStudioContact', { contact: { name, phone } })
    .then(res => {
      btn.disabled = false;
      if (res && res.success) {
        portalState.studioContact = res.studioContact || { name, phone };
        studioContactModal.hide();
        showToast(res.message || 'บันทึกเบอร์ติดต่อทีมงานเรียบร้อยแล้ว');
        if (document.getElementById('confirmTrackerModal').classList.contains('show')) {
          renderConfirmTrackerBody();
        }
      } else {
        showToast((res && res.message) || 'บันทึกไม่สำเร็จ', 'error');
      }
    })
    .catch(err => {
      btn.disabled = false;
      showToast('เกิดข้อผิดพลาด: ' + err.message, 'error');
    });
}

function openQueueScriptViewer(dateStr, rowIdx) {
  const list = allMonthData[dateStr] || [];
  const item = list.find(x => String(x.rowIdx) === String(rowIdx));
  if (!item) return;

  const meta = parseQueueDisplayMeta(item, dateStr);
  document.getElementById('svModalTitle').innerText = meta.cardTitle;
  document.getElementById('svFileName').innerText = item.scriptName || 'บทรายการ';
  const contentBox = document.getElementById('svContentBox');
  const dlBtn = document.getElementById('btnSvDownload');

  if (item.scriptContent) {
    contentBox.innerText = item.scriptContent;
    contentBox.classList.remove('d-none');
  } else if (item.scriptUrl) {
    contentBox.innerText = 'คลิกปุ่มด้านล่างเพื่อเปิดอ่านหรือดาวน์โหลดไฟล์บทรายการจากลิงก์ที่แนบไว้ครับ';
    contentBox.classList.remove('d-none');
  } else {
    contentBox.innerText = 'แนบชื่อไฟล์: ' + (item.scriptName || '-');
  }

  dlBtn.onclick = () => {
    if (item.scriptUrl && item.scriptUrl.startsWith('http')) {
      window.open(item.scriptUrl, '_blank', 'noopener');
    } else {
      const blob = new Blob([item.scriptContent || item.scriptName || ''], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = (item.scriptName || 'script.txt').replace(/\.pdf$/i, '.txt');
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 3000);
      showToast('ดาวน์โหลดบทรายการแล้ว');
    }
  };

  scriptViewerModal.show();
}

// --- Tab 2: 1-Month Event Sign-Up (2-Color Studio vs Field + Blind 1-Button) ---

function getSlotWeekCode(dateStr) {
  if (!dateStr || !dateStr.includes('-')) return 'W1';
  const day = parseInt(dateStr.split('-')[2], 10) || 1;
  return 'W' + Math.min(5, Math.ceil(day / 7));
}

function findPersonOverlapWarningForSlot(slot, mcName) {
  const sMin = timeToMinutes(slot.startTime || '06:00');
  const eMin = timeToMinutes(slot.endTime || '08:00');
  const ev = portalState.eventCampaign;

  // 1. Check other event slots on the same day already signed up by this MC
  const otherSlot = (ev.slots || []).find(o => {
    if (o.id === slot.id || o.dateStr !== slot.dateStr) return false;
    if (!(o.volunteers || []).includes(mcName)) return false;
    return sMin < timeToMinutes(o.endTime || '08:00') && eMin > timeToMinutes(o.startTime || '06:00');
  });
  if (otherSlot) {
    const tLabel = otherSlot.locType === 'field' ? 'ภาคสนาม' : 'สตูดิโอ';
    return `เวลาทับกับรอบ${tLabel} (${otherSlot.startTime}-${otherSlot.endTime} น.) ที่คุณลงชื่อไว้แล้ว`;
  }

  // 2. Check regular queues of this MC on that exact date
  const regQueue = (allSearchIndex || []).find(q => {
    if (q.dateStr !== slot.dateStr) return false;
    if (!doesHostMatchQueueSlot(q.host1, mcName) && !doesHostMatchQueueSlot(q.host2, mcName)) return false;
    const qs = q.startTime || '09:00';
    const qe = q.endTime || '11:00';
    return sMin < timeToMinutes(qe) && eMin > timeToMinutes(qs);
  });
  if (regQueue) {
    return `ชนคิวงานหลักของคุณ: ${regQueue.fullProgram}`;
  }
  return '';
}

function renderEventMiniCalendarHtml({ slots, calMonth, selectedDate, mode, mcName, onStepMonthFn, onPickDateFn }) {
  const firstSlotDate = (slots.find(s => s.dateStr && /^\d{4}-\d{2}-\d{2}$/.test(s.dateStr)) || {}).dateStr || '2027-01-02';
  const activeYm = (calMonth && /^\d{4}-\d{2}$/.test(calMonth)) ? calMonth : firstSlotDate.slice(0, 7);
  const [year, month] = activeYm.split('-').map(Number);
  const monthLabel = `${MONTHS_TH[month - 1]} ${year + 543}`;

  // Group slots by day of this month
  const byDay = {};
  slots.forEach(s => {
    if (!s.dateStr || !s.dateStr.startsWith(activeYm + '-')) return;
    const d = parseInt(s.dateStr.split('-')[2], 10);
    if (!byDay[d]) byDay[d] = [];
    byDay[d].push(s);
  });

  const monthSlotsCount = Object.values(byDay).reduce((acc, arr) => acc + arr.length, 0);
  const firstDow = new Date(year, month - 1, 1).getDay();
  const daysInMonth = new Date(year, month, 0).getDate();
  const dows = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];

  let cellsHtml = '';
  for (let i = 0; i < firstDow; i++) cellsHtml += '<div></div>';
  for (let d = 1; d <= daysInMonth; d++) {
    const dStr = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const daySlots = byDay[d] || [];
    const hasSlots = daySlots.length > 0;
    const isSelected = (selectedDate === dStr);

    let cellCls = 'mc-mini-cell';
    if (isSelected) cellCls += ' is-selected';
    if (hasSlots) cellCls += ' has-queue';

    let dotsHtml = '<span class="mc-mini-dots-row"></span>';
    if (hasSlots) {
      if (mode === 'admin') {
        const hasEmpty = daySlots.some(s => !(s.volunteers || []).length && !(s.assigned || []).length);
        const hasWait = daySlots.some(s => (s.volunteers || []).length > 0 && !(s.assigned || []).length);
        const dotCls = hasEmpty ? 'mc-dot-declined' : (hasWait ? 'mc-dot-pending' : 'mc-dot-confirmed');
        dotsHtml = `<span class="mc-mini-dots-row"><span class="mc-mini-dot ${dotCls}"></span></span>`;
      } else {
        const iSigned = daySlots.some(s => (s.volunteers || []).includes(mcName));
        const hasStudio = daySlots.some(s => s.locType !== 'field');
        const hasField = daySlots.some(s => s.locType === 'field');
        const dots = [];
        if (iSigned) dots.push('<span class="mc-mini-dot mc-dot-confirmed"></span>');
        if (hasStudio) dots.push('<span class="mc-mini-dot mc-dot-normal"></span>');
        if (hasField) dots.push('<span class="mc-mini-dot mc-dot-field"></span>');
        dotsHtml = `<span class="mc-mini-dots-row">${dots.slice(0, 3).join('')}</span>`;
      }
    }

    const clickAttr = hasSlots ? `onclick="${onPickDateFn}('${dStr}')"` : '';
    cellsHtml += `<div class="${cellCls}" ${clickAttr}><span>${d}</span>${dotsHtml}</div>`;
  }

  const legendHtml = mode === 'admin'
    ? `<span class="d-inline-flex align-items-center gap-1"><span class="mc-mini-dot mc-dot-declined m-0"></span>ขาดคน</span>
       <span class="d-inline-flex align-items-center gap-1"><span class="mc-mini-dot mc-dot-pending m-0"></span>รอจัด</span>
       <span class="d-inline-flex align-items-center gap-1"><span class="mc-mini-dot mc-dot-confirmed m-0"></span>จัดครบแล้ว</span>`
    : `<span class="d-inline-flex align-items-center gap-1"><span class="mc-mini-dot mc-dot-normal m-0"></span>สตูดิโอ</span>
       <span class="d-inline-flex align-items-center gap-1"><span class="mc-mini-dot mc-dot-field m-0"></span>ภาคสนาม</span>
       <span class="d-inline-flex align-items-center gap-1"><span class="mc-mini-dot mc-dot-confirmed m-0"></span>ลงชื่อแล้ว</span>`;

  return `
    <div class="mc-mini-cal-card mb-2.5">
      <div class="d-flex justify-content-between align-items-center mb-2.5">
        <button type="button" class="btn btn-sm btn-light border rounded-3 px-2.5" onclick="${onStepMonthFn}(-1)">
          <i class="bi bi-chevron-left"></i>
        </button>
        <div class="fw-bold text-dark">
          ${escapeHtml(monthLabel)}
          <span class="badge rounded-pill bg-primary bg-opacity-10 text-primary ms-1">${monthSlotsCount} รอบ</span>
        </div>
        <button type="button" class="btn btn-sm btn-light border rounded-3 px-2.5" onclick="${onStepMonthFn}(1)">
          <i class="bi bi-chevron-right"></i>
        </button>
      </div>
      <div class="mc-mini-dow-grid">
        ${dows.map((w, i) => `<div class="${i === 0 ? 'text-danger' : (i === 6 ? 'text-primary' : '')}">${w}</div>`).join('')}
      </div>
      <div class="mc-mini-days-grid">${cellsHtml}</div>
      <div class="d-flex justify-content-between align-items-center flex-wrap gap-2 mt-2.5 pt-2 border-top text-muted" style="font-size:0.73rem;">
        <div class="d-flex align-items-center gap-3 flex-wrap">${legendHtml}</div>
        <button type="button" class="btn btn-sm btn-link text-decoration-none p-0 fw-bold ${selectedDate === 'ALL' ? 'text-dark' : 'text-primary'}" onclick="${onPickDateFn}('ALL')">
          ${selectedDate === 'ALL' ? 'กำลังดูทั้งเดือน' : `ดูทั้งเดือน (${slots.length})`}
        </button>
      </div>
    </div>`;
}

function stepMcEventCalMonth(delta) {
  const slots = (portalState.eventCampaign && portalState.eventCampaign.slots) || [];
  const baseYm = portalState.eventCalMonth || ((slots[0] && slots[0].dateStr) ? slots[0].dateStr.slice(0, 7) : '2027-01');
  const [y, m] = baseYm.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  portalState.eventCalMonth = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  renderMcPortal();
}

function selectMcEventDate(dStr) {
  portalState.eventSelectedDate = (portalState.eventSelectedDate === dStr && dStr !== 'ALL') ? 'ALL' : dStr;
  renderMcPortal();
}

function stepAdminRosterCalMonth(delta) {
  const slots = (portalState.eventCampaign && portalState.eventCampaign.slots) || [];
  const baseYm = portalState.adminRosterCalMonth || ((slots[0] && slots[0].dateStr) ? slots[0].dateStr.slice(0, 7) : '2027-01');
  const [y, m] = baseYm.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  portalState.adminRosterCalMonth = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  renderEventRosterBody();
}

function selectAdminRosterDate(dStr) {
  portalState.adminRosterSelectedDate = (portalState.adminRosterSelectedDate === dStr && dStr !== 'ALL') ? 'ALL' : dStr;
  renderEventRosterBody();
}

function renderMcEventsTab(mcName) {
  const ev = portalState.eventCampaign;
  const allSlots = ev.slots || [];
  const confirmedCount = allSlots.filter(s => s.isConfirmedInMaster).length;
  const openSlots = allSlots.filter(s => !s.isConfirmedInMaster);
  const baseSlots = portalState.eventHideConfirmed ? openSlots : allSlots;
  const mySignedCount = openSlots.filter(s => (s.volunteers || []).includes(mcName)).length;

  const actOptions = ['ถวายภัตตาหาร', 'เดินธรรมยาตรา', 'ตักบาตร', 'จุดประทีป', 'สังฆทาน'];
  const calFilteredSlots = baseSlots.filter(s => {
    if (portalState.eventLocFilter !== 'ALL' && s.locType !== portalState.eventLocFilter) return false;
    if (portalState.eventActFilter !== 'ALL' && !(s.session || '').includes(portalState.eventActFilter)) return false;
    return true;
  });

  // Auto-pick first available date so MC immediately sees that day's slots cleanly under the mini calendar
  if (!portalState.eventSelectedDate || (portalState.eventSelectedDate !== 'ALL' && !calFilteredSlots.some(s => s.dateStr === portalState.eventSelectedDate))) {
    portalState.eventSelectedDate = calFilteredSlots.length > 0 ? calFilteredSlots[0].dateStr : 'ALL';
  }
  if (!portalState.eventCalMonth && calFilteredSlots.length > 0) {
    portalState.eventCalMonth = calFilteredSlots[0].dateStr.slice(0, 7);
  }

  const miniCalHtml = renderEventMiniCalendarHtml({
    slots: calFilteredSlots,
    calMonth: portalState.eventCalMonth,
    selectedDate: portalState.eventSelectedDate,
    mode: 'mc',
    mcName,
    onStepMonthFn: 'stepMcEventCalMonth',
    onPickDateFn: 'selectMcEventDate'
  });

  const filtered = portalState.eventSelectedDate === 'ALL'
    ? calFilteredSlots
    : calFilteredSlots.filter(s => s.dateStr === portalState.eventSelectedDate);

  const selectedDayHeading = portalState.eventSelectedDate === 'ALL'
    ? `งานทั้งหมดในเดือนนี้ (${filtered.length} รอบ)`
    : `งานทั้งหมดของ${formatThaiFullDate(portalState.eventSelectedDate)} (${filtered.length} รอบ)`;

  const slotsHtml = filtered.length === 0
    ? '<div class="bg-white rounded-4 border p-5 text-center text-muted small">ไม่มีรอบงานที่เปิดรับลงชื่อในวันที่/หมวดที่เลือก</div>'
    : filtered.map(s => {
        const isField = s.locType === 'field';
        const isSigned = (s.volunteers || []).includes(mcName);
        const isFinalized = !!s.isConfirmedInMaster;
        const overlapWarn = (!isSigned && !isFinalized) ? findPersonOverlapWarningForSlot(s, mcName) : '';
        const locBadge = isField
          ? '<span class="ev-loc-badge-field">🚐 ภาคสนาม (รวมเดินทาง)</span>'
          : '<span class="ev-loc-badge-studio">🎙️ สตูดิโอ</span>';

        const actionBtnHtml = isFinalized
          ? '<div class="w-100 mt-2 py-2 text-center small fw-bold text-success bg-success bg-opacity-10 rounded-3 border border-success border-opacity-25">✓ จัดลงตารางและยืนยันพิธีกรครบแล้ว</div>'
          : `<button type="button" class="btn w-100 mt-2 fw-bold rounded-3 ${isSigned ? 'btn-success text-white' : 'btn-light border text-dark'}" onclick="handleMcEventSlotAction('${escapeHtml(s.id)}', ${isSigned})">
              ${isSigned ? '✓ ลงชื่อทำหน้าที่แล้ว (แตะเพื่อยกเลิก)' : '+ ลงชื่อทำหน้าที่'}
            </button>`;

        return `
          <div class="ev-slot-card ${isField ? 'ev-slot-field' : 'ev-slot-studio'} ${isSigned && !isFinalized ? 'ev-slot-signed' : ''} ${isFinalized ? 'opacity-75' : ''} mb-2.5">
            <div class="d-flex justify-content-between align-items-center gap-2 flex-wrap mb-2">
              ${locBadge}
              ${isFinalized ? '<span class="badge rounded-pill bg-secondary">ปิดรับแล้ว</span>' : (isSigned ? '<span class="badge rounded-pill bg-success">✓ ลงชื่อทำหน้าที่แล้ว</span>' : '')}
            </div>

            <div class="fw-bold small ${isField ? 'text-warning-emphasis' : 'text-primary-emphasis'}">
              ${escapeHtml(formatThaiFullDate(s.dateStr))}
              &bull;
              <span class="badge bg-white text-dark border fw-bold">${escapeHtml(s.startTime)}-${escapeHtml(s.endTime)} น.</span>
              ${s.airTime ? `<span class="text-muted ms-1">(${escapeHtml(s.airTime)})</span>` : ''}
            </div>

            <div class="fw-bold text-dark mt-1" style="font-size:1rem;">${escapeHtml(s.session)}</div>

            ${s.detail ? `<div class="p-2 rounded-3 bg-white bg-opacity-85 border small text-secondary mt-2">${escapeHtml(s.detail)}</div>` : ''}

            ${overlapWarn ? `<div class="alert alert-danger py-1.5 px-2.5 small rounded-3 mt-2 mb-0">⚠️ ${escapeHtml(overlapWarn)}</div>` : ''}

            ${actionBtnHtml}
          </div>`;
      }).join('<div class="mb-2"></div>');

  const hideToggleHtml = confirmedCount > 0 ? `
    <div class="d-flex justify-content-between align-items-center small text-muted bg-white rounded-3 border px-3 py-2 mb-2">
      <span>${portalState.eventHideConfirmed ? `ซ่อนรอบที่ยืนยันครบแล้ว (${confirmedCount} รอบ)` : `กำลังแสดงครบทุกรอบ (รวมที่ปิดรับแล้ว ${confirmedCount} รอบ)`}</span>
      <button type="button" class="btn btn-sm btn-link text-decoration-none p-0 fw-bold" onclick="portalState.eventHideConfirmed = !portalState.eventHideConfirmed; renderMcPortal();">
        ${portalState.eventHideConfirmed ? 'ดูครบทุกรอบ' : 'ซ่อนรอบที่ปิดรับ'}
      </button>
    </div>` : '';

  return `
    <div class="bg-white rounded-4 border p-3.5 shadow-sm mb-2.5">
      <div class="d-flex justify-content-between align-items-center gap-2 flex-wrap">
        <span class="badge rounded-pill bg-primary bg-opacity-10 text-primary">อีเวนต์พิเศษ</span>
        ${ev.deadline ? `<span class="small fw-bold text-danger">${escapeHtml(ev.deadline)}</span>` : ''}
      </div>
      <h5 class="fw-bold text-dark mt-2 mb-1">${escapeHtml(ev.name)}</h5>
      ${ev.overview ? `<div class="p-2.5 rounded-3 bg-light border small text-secondary mt-2">${escapeHtml(ev.overview)}</div>` : ''}
      <div class="d-flex justify-content-between align-items-center small text-muted mt-2 pt-2 border-top">
        <div>
          <span class="fw-bold text-primary me-2">🟦 สตูดิโอ</span>
          <span class="fw-bold text-warning-emphasis">🟧 ภาคสนาม</span>
        </div>
        <span>เปิดรับอยู่ <strong class="text-primary">${openSlots.length}</strong> รอบ &bull; ลงชื่อแล้ว <strong class="text-success">${mySignedCount}</strong></span>
      </div>
    </div>

    ${hideToggleHtml}

    <div class="row g-1.5 mb-2">
      <div class="col-4">
        <button type="button" class="btn btn-sm w-100 fw-bold rounded-3 ${portalState.eventLocFilter === 'ALL' ? 'btn-dark' : 'btn-white bg-white border'}" onclick="portalState.eventLocFilter='ALL'; renderMcPortal();">ทั้งหมด</button>
      </div>
      <div class="col-4">
        <button type="button" class="btn btn-sm w-100 fw-bold rounded-3 ${portalState.eventLocFilter === 'studio' ? 'btn-primary' : 'bg-white border text-primary'}" onclick="portalState.eventLocFilter='studio'; renderMcPortal();">🎙️ สตูดิโอ</button>
      </div>
      <div class="col-4">
        <button type="button" class="btn btn-sm w-100 fw-bold rounded-3 ${portalState.eventLocFilter === 'field' ? 'btn-warning text-dark' : 'bg-white border text-warning-emphasis'}" onclick="portalState.eventLocFilter='field'; renderMcPortal();">🚐 ภาคสนาม</button>
      </div>
    </div>

    <div class="portal-chip-bar mb-2.5">
      <button type="button" class="portal-filter-chip ${portalState.eventActFilter === 'ALL' ? 'active' : ''}" onclick="portalState.eventActFilter='ALL'; renderMcPortal();">ทุกกิจกรรม</button>
      ${actOptions.map(a => {
        const cnt = baseSlots.filter(s => (portalState.eventLocFilter === 'ALL' || s.locType === portalState.eventLocFilter) && (s.session || '').includes(a)).length;
        return `<button type="button" class="portal-filter-chip ${portalState.eventActFilter === a ? 'active' : ''}" onclick="portalState.eventActFilter=(portalState.eventActFilter==='${a}'?'ALL':'${a}'); renderMcPortal();">${a} (${cnt})</button>`;
      }).join('')}
    </div>

    ${miniCalHtml}

    <div class="small fw-bold text-secondary mb-2 px-1">${escapeHtml(selectedDayHeading)}</div>
    ${slotsHtml}`;
}

function handleMcEventSlotAction(slotId, currentlySigned) {
  const mcName = getEffectiveMcName();
  const doToggle = () => {
    callGasApi('toggleEventSignup', { slotId, mcName })
      .then(res => {
        if (res && res.success) {
          portalState.eventCampaign = res.eventCampaign || portalState.eventCampaign;
          showToast(res.message || 'บันทึกเรียบร้อยแล้ว');
          renderMcPortal();
        } else {
          showToast((res && res.message) || 'ดำเนินการไม่สำเร็จ', 'error');
        }
      })
      .catch(err => showToast('เกิดข้อผิดพลาด: ' + err.message, 'error'));
  };

  if (currentlySigned) {
    openConfirmDialog(
      'ยืนยันการยกเลิกลงชื่อ',
      'ต้องการลบชื่อของคุณออกจากรายชื่อผู้สะดวกในรอบนี้ใช่หรือไม่?',
      'ยืนยันยกเลิกลงชื่อ',
      doToggle
    );
  } else {
    doToggle();
  }
}

// --- Tab 3: Station News & Announcements ---

function renderMcNewsTab(mcName) {
  const list = portalState.announcements || [];
  if (list.length === 0) {
    return '<div class="bg-white rounded-4 border p-5 text-center text-muted">ยังไม่มีข่าวสารประชาสัมพันธ์</div>';
  }

  return `
    <div class="small fw-bold text-secondary mb-2 px-1">ข่าวสารและประกาศจากสถานี DMC</div>
    ${list.map(a => {
      const isRead = (a.readBy || []).includes(mcName);
      const badgeCls = a.tag === 'สำคัญ' ? 'bg-warning text-dark' : 'bg-primary bg-opacity-10 text-primary';
      return `
        <div class="bg-white rounded-4 border ${a.pinned ? 'border-warning' : ''} p-3.5 shadow-sm mb-2.5">
          <div class="d-flex justify-content-between align-items-center gap-2 mb-1">
            <span class="badge rounded-pill ${badgeCls}">${escapeHtml(a.tag || 'ข่าวสาร')}</span>
            <span class="text-muted" style="font-size:0.74rem;">${escapeHtml(a.createdAt || '')}</span>
          </div>
          <h6 class="fw-bold text-dark mt-1 mb-1">${escapeHtml(a.title)}</h6>
          <div class="small text-secondary" style="white-space:pre-line;">${escapeHtml(a.body)}</div>
          ${(a.attachmentName || a.attachmentUrl) ? `
            <div class="mt-2">
              <a href="${escapeHtml(a.attachmentUrl || '#')}" ${a.attachmentUrl ? 'target="_blank" rel="noopener"' : 'onclick="event.preventDefault(); showToast(\'ไฟล์ตัวอย่าง: \' + this.innerText);"'} class="mc-script-btn">
                <i class="bi bi-paperclip"></i> ${escapeHtml(a.attachmentName || a.attachmentUrl)}
              </a>
            </div>` : ''}
          <div class="d-flex justify-content-between align-items-center mt-3 pt-2 border-top small">
            <span class="text-muted" style="font-size:0.75rem;">โดย ${escapeHtml(a.author || 'ทีมจัดคิว')}</span>
            ${isRead
              ? '<span class="text-success fw-bold"><i class="bi bi-check2-all"></i> รับทราบแล้ว</span>'
              : `<button type="button" class="btn btn-sm btn-success fw-bold rounded-pill px-3" onclick="ackNewsItem('${escapeHtml(a.id)}')">กดรับทราบ</button>`}
          </div>
        </div>`;
    }).join('<div class="mb-2"></div>')}`;
}

function ackNewsItem(annId) {
  const mcName = getEffectiveMcName();
  callGasApi('ackAnnouncement', { annId, mcName })
    .then(res => {
      if (res && res.success) {
        portalState.announcements = res.announcements || portalState.announcements;
        showToast('บันทึกรับทราบประกาศแล้ว ✓');
        renderMcPortal();
      }
    })
    .catch(() => {});
}

// --- Tab 4: Personal Profile & Recent 10 Queues ---

function renderMcStatsTab(mcName) {
  const hostInfo = findHostInfo(mcName);
  const fullName = hostInfo ? hostInfo.name : mcName;
  const nickname = (hostInfo && hostInfo.nickname) ? hostInfo.nickname : '';

  const recentAll = (allSearchIndex || [])
    .filter(q => doesHostMatchQueueSlot(q.host1, mcName) || doesHostMatchQueueSlot(q.host2, mcName))
    .sort((a, b) => (b.dateStr || '').localeCompare(a.dateStr || ''))
    .slice(0, 10);

  return `
    <div class="bg-white rounded-4 border p-3.5 shadow-sm mb-3 d-flex align-items-center gap-3">
      ${hostInfo && hostInfo.photoCover
        ? `<img src="${escapeHtml(hostInfo.photoCover)}" class="rounded-4 border flex-shrink-0" style="width:62px;height:62px;object-fit:cover;" referrerpolicy="no-referrer">`
        : `<div class="rounded-4 bg-primary text-white fw-bold d-flex align-items-center justify-content-center fs-4 flex-shrink-0" style="width:62px;height:62px;">${escapeHtml((fullName || 'M').charAt(0))}</div>`}
      <div class="min-w-0">
        <div class="fw-bold text-dark fs-5 text-truncate">${escapeHtml(fullName)}</div>
        ${nickname ? `<div class="small text-muted mt-0.5">ชื่อเล่น: <strong class="text-dark">${escapeHtml(nickname)}</strong></div>` : ''}
      </div>
    </div>

    <div class="bg-white rounded-4 border p-3.5 shadow-sm">
      <div class="d-flex justify-content-between align-items-center mb-2">
        <div class="fw-bold text-dark small"><i class="bi bi-clock-history text-primary me-1"></i>ประวัติคิวล่าสุดของคุณ</div>
        <span class="badge rounded-pill bg-light text-secondary border">${recentAll.length} รายการล่าสุด</span>
      </div>
      ${recentAll.length === 0 ? '<div class="small text-muted py-3 text-center">ยังไม่มีประวัติคิว</div>' : recentAll.map(q => {
        const meta = parseQueueDisplayMeta(q, q.dateStr);
        return `
          <div class="d-flex justify-content-between align-items-center py-2 border-bottom small">
            <div class="text-truncate pe-2">
              <span class="fw-bold text-primary me-1">${escapeHtml(formatThaiShortDate(q.dateStr))}</span>
              <span class="text-dark">${escapeHtml(meta.cardTitle)}</span>
            </div>
            <span class="text-muted flex-shrink-0" style="font-size:0.75rem;">${escapeHtml(meta.timeText || q.startTime || '')}</span>
          </div>`;
      }).join('')}
    </div>`;
}

// ============================================================================
// 5. ADMIN / EDITOR STUDIO HUB MODALS (TRACKER, EVENT ROSTER, NEWS, STATS)
// ============================================================================

function renderStudioHubCounts() {
  // นับเฉพาะคิวงานพิเศษ ([พิเศษ]) ที่ยังรอยืนยัน
  let pendingCnt = 0;
  for (const dStr in allMonthData) {
    (allMonthData[dStr] || []).forEach(it => {
      if (!doesQueueRequireConfirm(it, dStr)) return;
      if ((it.host1 && (it.host1Status || 'pending') !== 'confirmed') || (it.host2 && (it.host2Status || 'pending') !== 'confirmed')) {
        pendingCnt++;
      }
    });
  }
  const badge = document.getElementById('hubConfirmCountBadge');
  if (badge) {
    badge.innerText = String(pendingCnt);
    badge.classList.toggle('d-none', pendingCnt === 0);
  }

  // นับจำนวนรอบอีเวนต์ที่ยังไม่ได้จัดพิธีกรลงคิว
  const evLabel = document.getElementById('hubEventShortLabel');
  const evBadge = document.getElementById('hubEventCountBadge');
  if (portalState.eventCampaign) {
    if (evLabel) {
      const rawName = (portalState.eventCampaign.name || 'ธรรมยาตรา').trim();
      evLabel.innerText = rawName.includes('ธรรมยาตรา') ? 'ธรรมยาตรา' : rawName.split(/\s|\(/)[0].slice(0, 12);
    }
    if (evBadge) {
      const slots = portalState.eventCampaign.slots || [];
      const unassignedCnt = slots.filter(s => !(s.assigned || []).length).length;
      evBadge.innerText = String(unassignedCnt);
      evBadge.classList.toggle('d-none', !portalState.eventCampaign.visibleToMc || unassignedCnt === 0);
    }
  }

  // จำนวนข่าวสารที่เผยแพร่อยู่
  const newsBadge = document.getElementById('hubNewsCountBadge');
  if (newsBadge) {
    const annCnt = (portalState.announcements || []).length;
    newsBadge.innerText = String(annCnt);
    newsBadge.classList.toggle('d-none', annCnt === 0);
  }
}

// --- 5.1 Confirm Tracker Modal (Special Events Only) ---

function openConfirmTrackerModal() {
  renderConfirmTrackerBody();
  confirmTrackerModal.show();
}

function renderConfirmTrackerBody() {
  const body = document.getElementById('confirmTrackerBody');
  if (!body) return;

  const flat = [];
  Object.keys(allMonthData || {}).sort().forEach(dStr => {
    (allMonthData[dStr] || []).forEach((it, idx) => {
      if (!doesQueueRequireConfirm(it, dStr)) return;
      if (!it.host1 && !it.host2) return;
      const h1St = it.host1 ? (it.host1Status || 'pending') : 'confirmed';
      const h2St = it.host2 ? (it.host2Status || 'pending') : 'confirmed';
      const hasPending = h1St !== 'confirmed' || h2St !== 'confirmed';
      const allOk = !hasPending;
      flat.push({ dStr, it, idx, hasPending, allOk });
    });
  });

  const cntPending = flat.filter(x => x.hasPending).length;
  const cntOk = flat.filter(x => x.allOk).length;
  const contact = portalState.studioContact || { name: 'ทีมจัดคิวสตูดิโอ DMC', phone: '081-234-5678' };

  const filtered = flat.filter(x => {
    if (portalState.adminTrackerFilter === 'pending') return x.hasPending;
    if (portalState.adminTrackerFilter === 'confirmed') return x.allOk;
    return true;
  });

  const chipForHost = (name, st) => {
    if (!name) return '';
    if (st === 'confirmed') return `<span class="confirm-chip confirm-chip-ok">✓ ${escapeHtml(name)}</span>`;
    return `<span class="confirm-chip confirm-chip-pending">⏳ ${escapeHtml(name)}</span>`;
  };

  body.innerHTML = `
    <div class="bg-white rounded-4 border p-2.5 px-3 shadow-sm mb-3 d-flex justify-content-between align-items-center flex-wrap gap-2 small">
      <div>
        <i class="bi bi-telephone-inbound-fill text-success me-1"></i>
        <span class="text-muted">เบอร์แจ้งยกเลิกคิว:</span>
        <strong class="text-dark ms-1">${escapeHtml(contact.name)} (${escapeHtml(formatDisplayPhone(contact.phone))})</strong>
      </div>
      <button type="button" class="btn btn-sm btn-light border rounded-pill px-2.5 fw-semibold" onclick="openStudioContactModal()">
        <i class="bi bi-pencil me-1"></i>เปลี่ยนเบอร์โทร
      </button>
    </div>

    <div class="portal-chip-bar mb-3">
      ${[
        ['ALL', `งานพิเศษทั้งหมด (${flat.length})`],
        ['pending', `⏳ รอยืนยัน (${cntPending})`],
        ['confirmed', `✓ ยืนยันครบ (${cntOk})`]
      ].map(([k, lbl]) => `
        <button type="button" class="portal-filter-chip ${portalState.adminTrackerFilter === k ? 'active' : ''}" onclick="portalState.adminTrackerFilter='${k}'; renderConfirmTrackerBody();">${lbl}</button>
      `).join('')}
    </div>

    ${filtered.length === 0 ? '<div class="bg-white rounded-4 border p-5 text-center text-muted">ยังไม่มีคิวงานพิเศษในเดือนนี้ (คิวรายการปกติไม่ต้องกดยืนยัน)</div>' : filtered.map(({ dStr, it, hasPending }) => {
      const meta = parseQueueDisplayMeta(it, dStr);
      const hasScript = !!(it.scriptName || it.scriptUrl || it.scriptContent);
      return `
        <div class="bg-white rounded-4 border p-3 shadow-sm mb-2">
          <div class="d-flex justify-content-between align-items-center flex-wrap gap-2">
            <span class="small fw-bold text-primary">${escapeHtml(formatThaiShortDate(dStr))} &bull; ${escapeHtml(meta.timeText || '')} น.</span>
            <span class="badge ${hasScript ? 'bg-primary bg-opacity-10 text-primary' : 'bg-light text-muted border'}">${hasScript ? '📄 แนบบทแล้ว' : 'ยังไม่แนบบท'}</span>
          </div>
          <div class="fw-bold text-dark mt-1">${escapeHtml(meta.cardTitle)}</div>
          <div class="d-flex flex-wrap gap-1.5 mt-2">
            ${chipForHost(it.host1, it.host1Status || 'pending')}
            ${chipForHost(it.host2, it.host2Status || 'pending')}
          </div>
          ${hasPending ? `
            <div class="mt-2 pt-2 border-top d-flex justify-content-end">
              <button type="button" class="btn btn-sm btn-outline-primary rounded-pill px-3 fw-semibold" onclick="sendQueueReminderToMc('${escapeHtml(dStr)}', '${escapeHtml(String(it.rowIdx))}')">
                🔔 ส่งแจ้งเตือนยืนยันคิว
              </button>
            </div>` : ''}
        </div>`;
    }).join('')}`;
}

function sendQueueReminderToMc(dateStr, rowIdx) {
  callGasApi('sendQueueReminder', { dateStr, rowIdx })
    .then(res => {
      if (res && res.success) showToast(res.message || 'ส่งแจ้งเตือนแล้ว');
      else showToast((res && res.message) || 'ส่งไม่สำเร็จ', 'error');
    })
    .catch(err => showToast('เกิดข้อผิดพลาด: ' + err.message, 'error'));
}

// --- 5.2 Event Roster Modal (1-Month Campaign Manager & Assignment Board) ---

function openEventRosterModal() {
  portalState.adminEventSubView = 'board';
  renderEventRosterBody();
  eventRosterModal.show();
}

function renderEventRosterBody() {
  const body = document.getElementById('eventRosterBody');
  if (!body) return;
  const ev = portalState.eventCampaign;
  const slots = ev.slots || [];

  // Subview: Campaign Settings
  if (portalState.adminEventSubView === 'settings') {
    body.innerHTML = `
      <div class="mb-2">
        <button type="button" class="btn btn-sm btn-light border rounded-3 fw-semibold" onclick="portalState.adminEventSubView='board'; renderEventRosterBody();">
          <i class="bi bi-arrow-left me-1"></i>กลับกระดานจัดคิวอีเวนต์
        </button>
      </div>
      <form class="bg-white rounded-4 border p-3.5 shadow-sm" onsubmit="submitEventCampaignSettings(event)">
        <h6 class="fw-bold text-primary mb-3">ตั้งค่าแคมเปญอีเวนต์ 1 เดือน</h6>
        <div class="mb-2.5">
          <label class="form-label small fw-semibold text-muted">ชื่อแคมเปญ / อีเวนต์</label>
          <input type="text" id="evSetName" class="form-control form-control-modern" value="${escapeHtml(ev.name)}" required>
        </div>
        <div class="mb-2.5">
          <label class="form-label small fw-semibold text-muted">ข้อความกำหนดปิดรับลงชื่อ</label>
          <input type="text" id="evSetDeadline" class="form-control form-control-modern" value="${escapeHtml(ev.deadline || '')}" placeholder="เช่น ปิดรับลงชื่อ 20 ธ.ค. 69">
        </div>
        <div class="mb-3">
          <label class="form-label small fw-semibold text-muted">คำอธิบายภาพรวม (การเดินทาง / ที่พักค้างคืน / การแต่งกาย)</label>
          <textarea id="evSetOverview" rows="3" class="form-control form-control-modern">${escapeHtml(ev.overview || '')}</textarea>
        </div>
        <button type="submit" class="btn btn-modern btn-modern-primary w-100">บันทึกข้อมูลอีเวนต์</button>
      </form>`;
    return;
  }

  // Subview: Edit Single Event Slot
  if (portalState.adminEventSubView === 'editSlot') {
    const slot = slots.find(x => x.id === portalState.editingSlotId);
    if (!slot) {
      portalState.adminEventSubView = 'board';
    } else {
      const isField = slot.locType === 'field';
      const stdActs = isField
        ? ['ถวายภัตตาหาร', 'เดินธรรมยาตรา', 'ตักบาตร', 'จุดประทีป']
        : ['ถวายภัตตาหาร', 'เดินธรรมยาตรา', 'ตักบาตร', 'จุดประทีป', 'สังฆทาน'];
      const isCustomAct = !stdActs.includes(slot.session);
      body.innerHTML = `
        <div class="mb-2">
          <button type="button" class="btn btn-sm btn-light border rounded-3 fw-semibold" onclick="portalState.adminEventSubView='board'; renderEventRosterBody();">
            <i class="bi bi-arrow-left me-1"></i>กลับกระดานจัดคิวอีเวนต์
          </button>
        </div>
        <form class="bg-white rounded-4 border p-3.5 shadow-sm" onsubmit="submitEditEventSlot(event)">
          <h6 class="fw-bold text-primary mb-3"><i class="bi bi-pencil-square me-1"></i>แก้ไขรอบงานธรรมยาตรา</h6>
          <div class="mb-2.5">
            <label class="form-label small fw-semibold text-muted" for="evEditDate">วันที่</label>
            <input type="date" id="evEditDate" class="form-control form-control-modern" value="${escapeHtml(slot.dateStr || '')}" required>
          </div>
          <div class="mb-2.5">
            <label class="form-label small fw-semibold text-muted" for="evEditLoc">ประเภททีม (แยกสีการ์ด)</label>
            <select id="evEditLoc" class="form-select form-select-modern fw-semibold" onchange="onEvEditLocChange()">
              <option value="studio" ${!isField ? 'selected' : ''}>🎙️ สตูดิโอ (โทนฟ้า — ห้องส่งสถานี)</option>
              <option value="field" ${isField ? 'selected' : ''}>🚐 ภาคสนาม (โทนส้ม — เดินทางไปพื้นที่จริง)</option>
            </select>
          </div>
          <div class="mb-2.5">
            <label class="form-label small fw-semibold text-muted" for="evEditActivity">กิจกรรมหลัก</label>
            <select id="evEditActivity" class="form-select form-select-modern fw-semibold" onchange="onEvEditActivityChange()" required>
              ${stdActs.map(a => `<option value="${a}" ${slot.session === a ? 'selected' : ''}>${a}</option>`).join('')}
              <option value="__other__" ${isCustomAct ? 'selected' : ''}>อื่นๆ (ระบุเอง)</option>
            </select>
          </div>
          <div class="mb-2.5 ${isCustomAct ? '' : 'd-none'}" id="evEditActivityOtherWrap">
            <label class="form-label small fw-semibold text-muted" for="evEditSessionOther">ระบุชื่อกิจกรรม <span class="text-danger">*</span></label>
            <input type="text" id="evEditSessionOther" class="form-control form-control-modern" value="${isCustomAct ? escapeHtml(slot.session || '') : ''}" ${isCustomAct ? 'required' : ''} placeholder="พิมพ์ชื่อกิจกรรม...">
          </div>
          <div class="row g-2 mb-2.5">
            <div class="col-6">
              <label class="form-label small fw-semibold text-muted" for="evEditSTime">${isField ? 'เวลาเริ่ม / นัดรถออก' : 'เวลาเริ่ม'}</label>
              <input type="time" id="evEditSTime" class="form-control form-control-modern" value="${escapeHtml(slot.startTime || '06:20')}" required>
            </div>
            <div class="col-6">
              <label class="form-label small fw-semibold text-muted" for="evEditETime">${isField ? 'เวลาจบ / กลับถึง' : 'เวลาจบ'}</label>
              <input type="time" id="evEditETime" class="form-control form-control-modern" value="${escapeHtml(slot.endTime || '07:30')}" required>
            </div>
          </div>
          <div class="mb-3">
            <label class="form-label small fw-semibold text-muted" for="evEditDetail">รายละเอียดเพิ่มเติม</label>
            <textarea id="evEditDetail" rows="3" class="form-control form-control-modern" placeholder="สถานที่ / เส้นทาง / จุดนัดรถ / หมายเหตุ...">${escapeHtml(slot.detail || '')}</textarea>
          </div>
          <button type="submit" id="btnSaveEditEventSlot" class="btn btn-modern btn-modern-primary w-100">
            <i class="bi bi-check2-circle"></i> บันทึกการแก้ไขรอบงาน
          </button>
        </form>`;
      return;
    }
  }

  // Subview: Bulk Slot Generator
  if (portalState.adminEventSubView === 'bulkSlot') {
    const pickerVal = document.getElementById('monthPicker').value || '2027-01';
    body.innerHTML = `
      <div class="mb-2">
        <button type="button" class="btn btn-sm btn-light border rounded-3 fw-semibold" onclick="portalState.adminEventSubView='board'; renderEventRosterBody();">
          <i class="bi bi-arrow-left me-1"></i>กลับกระดานจัดคิวอีเวนต์
        </button>
      </div>
      <form class="bg-white rounded-4 border p-3.5 shadow-sm" onsubmit="submitEventBulkSlots(event)">
        <h6 class="fw-bold text-primary mb-3"><i class="bi bi-plus-circle-fill me-1"></i>เพิ่มรอบงานธรรมยาตรา</h6>
        <div class="row g-2 mb-2.5">
          <div class="col-6">
            <label class="form-label small fw-semibold text-muted">วันเริ่มต้น</label>
            <input type="date" id="evBulkStart" class="form-control form-control-modern" value="${pickerVal}-01" onchange="onEvBulkStartChange(this.value)" required>
          </div>
          <div class="col-6">
            <label class="form-label small fw-semibold text-muted">วันสิ้นสุด</label>
            <input type="date" id="evBulkEnd" class="form-control form-control-modern" value="${pickerVal}-01" required>
          </div>
        </div>
        <div class="mb-2.5">
          <label class="form-label small fw-semibold text-muted" for="evBulkLoc">ประเภททีม (แยกสีการ์ด)</label>
          <select id="evBulkLoc" class="form-select form-select-modern fw-semibold" onchange="onEvBulkLocChange()">
            <option value="studio">🎙️ สตูดิโอ (โทนฟ้า — ห้องส่งสถานี)</option>
            <option value="field">🚐 ภาคสนาม (โทนส้ม — เดินทางไปพื้นที่จริง)</option>
          </select>
        </div>
        <div class="mb-2.5">
          <label class="form-label small fw-semibold text-muted" for="evBulkActivity">กิจกรรมหลัก</label>
          <select id="evBulkActivity" class="form-select form-select-modern fw-semibold" onchange="onEvBulkActivityChange()" required>
            <option value="ถวายภัตตาหาร">ถวายภัตตาหาร</option>
            <option value="เดินธรรมยาตรา">เดินธรรมยาตรา</option>
            <option value="ตักบาตร">ตักบาตร</option>
            <option value="จุดประทีป">จุดประทีป</option>
            <option value="สังฆทาน">สังฆทาน</option>
            <option value="__other__">อื่นๆ (ระบุเอง)</option>
          </select>
        </div>
        <div class="mb-2.5 d-none" id="evBulkActivityOtherWrap">
          <label class="form-label small fw-semibold text-muted" for="evBulkSessionOther">ระบุชื่อกิจกรรม <span class="text-danger">*</span></label>
          <input type="text" id="evBulkSessionOther" class="form-control form-control-modern" placeholder="พิมพ์ชื่อกิจกรรม...">
        </div>
        <div class="row g-2 mb-2.5">
          <div class="col-6">
            <label class="form-label small fw-semibold text-muted" id="evBulkSTimeLabel" for="evBulkSTime">เวลาเริ่ม</label>
            <input type="time" id="evBulkSTime" class="form-control form-control-modern" value="06:00" required>
          </div>
          <div class="col-6">
            <label class="form-label small fw-semibold text-muted" id="evBulkETimeLabel" for="evBulkETime">เวลาจบ</label>
            <input type="time" id="evBulkETime" class="form-control form-control-modern" value="07:30" required>
          </div>
        </div>
        <div class="mb-3">
          <label class="form-label small fw-semibold text-muted" for="evBulkDetail">รายละเอียดเพิ่มเติม</label>
          <textarea id="evBulkDetail" rows="2" class="form-control form-control-modern" placeholder="เช่น สตูดิโอ DMC 1, สแตนด์บายก่อน 30 นาที, ชุดขาวสุภาพ..."></textarea>
        </div>
        <button type="submit" class="btn btn-modern btn-modern-primary w-100">สร้างรอบงานตามช่วงวันที่</button>
      </form>`;
    return;
  }

  // Main Board View
  const shiftCounts = {};
  slots.forEach(s => (s.assigned || []).forEach(m => { shiftCounts[m] = (shiftCounts[m] || 0) + 1; }));

  const emptyCnt = slots.filter(s => !(s.volunteers || []).length && !(s.assigned || []).length).length;
  const waitCnt = slots.filter(s => (s.volunteers || []).length > 0 && !(s.assigned || []).length).length;
  const doneCnt = slots.filter(s => (s.assigned || []).length > 0).length;
  const actOptions = ['ถวายภัตตาหาร', 'เดินธรรมยาตรา', 'ตักบาตร', 'จุดประทีป', 'สังฆทาน'];
  const qText = portalState.adminRosterSearch.trim().toLowerCase();

  const calFiltered = slots.filter(s => {
    if (portalState.adminRosterLoc !== 'ALL' && s.locType !== portalState.adminRosterLoc) return false;
    if (portalState.adminRosterAct !== 'ALL' && !(s.session || '').includes(portalState.adminRosterAct)) return false;
    if (portalState.adminRosterFilter === 'empty' && ((s.volunteers || []).length !== 0 || (s.assigned || []).length !== 0)) return false;
    if (portalState.adminRosterFilter === 'waiting' && !((s.volunteers || []).length > 0 && (s.assigned || []).length === 0)) return false;
    if (portalState.adminRosterFilter === 'done' && (s.assigned || []).length === 0) return false;
    if (qText) {
      const hay = `${s.dateStr} ${s.session} ${(s.volunteers || []).join(' ')} ${(s.assigned || []).join(' ')}`.toLowerCase();
      if (!hay.includes(qText)) return false;
    }
    return true;
  });

  if (!portalState.adminRosterSelectedDate || (portalState.adminRosterSelectedDate !== 'ALL' && !calFiltered.some(s => s.dateStr === portalState.adminRosterSelectedDate))) {
    portalState.adminRosterSelectedDate = (qText || calFiltered.length === 0) ? 'ALL' : calFiltered[0].dateStr;
  }
  if (!portalState.adminRosterCalMonth && calFiltered.length > 0) {
    portalState.adminRosterCalMonth = calFiltered[0].dateStr.slice(0, 7);
  }

  const adminMiniCalHtml = renderEventMiniCalendarHtml({
    slots: calFiltered,
    calMonth: portalState.adminRosterCalMonth,
    selectedDate: portalState.adminRosterSelectedDate,
    mode: 'admin',
    mcName: '',
    onStepMonthFn: 'stepAdminRosterCalMonth',
    onPickDateFn: 'selectAdminRosterDate'
  });

  const filtered = portalState.adminRosterSelectedDate === 'ALL'
    ? calFiltered
    : calFiltered.filter(s => s.dateStr === portalState.adminRosterSelectedDate);

  const adminDayHeading = portalState.adminRosterSelectedDate === 'ALL'
    ? `แสดงทุกรอบตามตัวกรอง (${filtered.length} รอบ)`
    : `งานทั้งหมดของ${formatThaiFullDate(portalState.adminRosterSelectedDate)} (${filtered.length} รอบ)`;

  body.innerHTML = `
    <!-- Visibility Switch + Action Buttons -->
    <div class="bg-white rounded-4 border p-3 shadow-sm mb-3 d-flex justify-content-between align-items-center flex-wrap gap-2">
      <div>
        <div class="fw-bold text-dark">${escapeHtml(ev.name)}</div>
        <div class="small ${ev.visibleToMc ? 'text-success fw-semibold' : 'text-muted'}">
          ${ev.visibleToMc ? '● กำลังเปิดให้พิธีกรเห็นแท็บ "ลงคิวธรรมยาตรา ปีที่ 15" บนมือถือ' : '○ ปิดซ่อนแท็บอีเวนต์อยู่ (ช่วงปกติ 11 เดือน)'}
        </div>
      </div>
      <div class="d-flex align-items-center gap-2 flex-wrap">
        <button type="button" class="btn btn-sm fw-bold rounded-pill px-3 ${ev.visibleToMc ? 'btn-success' : 'btn-secondary'}" onclick="toggleEventVisibleToMc()">
          ${ev.visibleToMc ? 'เปิดแสดงฝั่ง MC อยู่' : 'ปิดซ่อนอยู่ (กดเพื่อเปิด)'}
        </button>
        <button type="button" class="btn btn-sm btn-light border rounded-pill px-3 fw-semibold" onclick="portalState.adminEventSubView='settings'; renderEventRosterBody();">
          <i class="bi bi-gear"></i> ตั้งค่างาน
        </button>
        <button type="button" class="btn btn-sm btn-outline-primary rounded-pill px-3 fw-semibold" onclick="portalState.adminEventSubView='bulkSlot'; renderEventRosterBody();">
          <i class="bi bi-plus-circle"></i> เพิ่มรอบงาน
        </button>
      </div>
    </div>

    <!-- Search + Multi-Filters -->
    <div class="mb-2.5 d-flex flex-column gap-2">
      <input type="text" class="form-control form-control-modern bg-white" placeholder="🔍 ค้นหาชื่อพิธีกร หรือชื่อกิจกรรม..." value="${escapeHtml(portalState.adminRosterSearch)}" oninput="portalState.adminRosterSearch=this.value; portalState.adminRosterSelectedDate='ALL'; renderEventRosterBody();">
      <div class="portal-chip-bar">
        ${[
          ['ALL', `ทั้งหมด (${slots.length})`],
          ['empty', `🔴 ขาดคน (${emptyCnt})`],
          ['waiting', `🟡 รอจัด (${waitCnt})`],
          ['done', `🟢 จัดแล้ว (${doneCnt})`]
        ].map(([k, lbl]) => `<button type="button" class="portal-filter-chip ${portalState.adminRosterFilter === k ? 'active' : ''}" onclick="portalState.adminRosterFilter='${k}'; renderEventRosterBody();">${lbl}</button>`).join('')}
      </div>
      <div class="portal-chip-bar">
        <button type="button" class="portal-filter-chip ${portalState.adminRosterLoc === 'ALL' ? 'active' : ''}" onclick="portalState.adminRosterLoc='ALL'; renderEventRosterBody();">ทุกประเภท</button>
        <button type="button" class="portal-filter-chip ${portalState.adminRosterLoc === 'studio' ? 'active' : ''}" onclick="portalState.adminRosterLoc='studio'; renderEventRosterBody();">🎙️ สตูดิโอ</button>
        <button type="button" class="portal-filter-chip ${portalState.adminRosterLoc === 'field' ? 'active-amber' : ''}" onclick="portalState.adminRosterLoc='field'; renderEventRosterBody();">🚐 ภาคสนาม</button>
      </div>
      <div class="portal-chip-bar">
        <button type="button" class="portal-filter-chip ${portalState.adminRosterAct === 'ALL' ? 'active' : ''}" onclick="portalState.adminRosterAct='ALL'; renderEventRosterBody();">ทุกกิจกรรม</button>
        ${actOptions.map(a => `<button type="button" class="portal-filter-chip ${portalState.adminRosterAct === a ? 'active' : ''}" onclick="portalState.adminRosterAct=(portalState.adminRosterAct==='${a}'?'ALL':'${a}'); renderEventRosterBody();">${a}</button>`).join('')}
      </div>
    </div>

    <!-- Mini Calendar Overview (Tap any date to view & assign that day's slots below) -->
    ${adminMiniCalHtml}

    <div class="small fw-bold text-secondary mb-2 px-1">${escapeHtml(adminDayHeading)}</div>

    <!-- Slots Board -->
    ${filtered.length === 0 ? '<div class="bg-white rounded-4 border p-5 text-center text-muted">ไม่พบรอบงานตามตัวกรอง</div>' : filtered.map(s => {
      const isField = s.locType === 'field';
      const vols = s.volunteers || [];
      const assigned = s.assigned || [];
      const stBadge = assigned.length > 0
        ? `<span class="badge rounded-pill bg-success">🟢 จัดแล้ว (${assigned.length})</span>`
        : (vols.length > 0
          ? `<span class="badge rounded-pill bg-warning text-dark">🟡 ผู้ลงชื่อ ${vols.length} คน</span>`
          : '<span class="badge rounded-pill bg-danger">🔴 ยังไม่มีผู้ลงชื่อ</span>');

      return `
        <div class="ev-slot-card ${isField ? 'ev-slot-field' : 'ev-slot-studio'} mb-2.5">
          <div class="d-flex justify-content-between align-items-center flex-wrap gap-2">
            <div class="d-flex align-items-center gap-2 flex-wrap">
              ${isField ? '<span class="ev-loc-badge-field">🚐 ภาคสนาม</span>' : '<span class="ev-loc-badge-studio">🎙️ สตูดิโอ</span>'}
              <span class="fw-bold small text-dark">${escapeHtml(formatThaiShortDate(s.dateStr))} &bull; ${escapeHtml(s.startTime)}-${escapeHtml(s.endTime)} น.</span>
            </div>
            <div class="d-flex align-items-center gap-1">
              ${stBadge}
              <button type="button" class="btn btn-sm btn-link text-primary p-0 ms-1" title="แก้ไขรอบนี้" onclick="openEditEventSlot('${escapeHtml(s.id)}')"><i class="bi bi-pencil-square"></i></button>
              <button type="button" class="btn btn-sm btn-link text-danger p-0 ms-1" title="ลบรอบนี้" onclick="removeEventSlotById('${escapeHtml(s.id)}')"><i class="bi bi-trash3"></i></button>
            </div>
          </div>
          <div class="fw-bold text-dark mt-1">${escapeHtml(s.session)}</div>
          ${s.detail ? `<div class="small text-secondary mt-1">${escapeHtml(s.detail)}</div>` : ''}

          <div class="mt-2 pt-2 border-top">
            ${assigned.length > 0 ? `
              <div class="mb-2">
                <div class="small fw-bold text-success mb-1"><i class="bi bi-check-circle-fill me-1"></i>จัดตัวจริงแล้ว (แตะ ✕ เพื่อยกเลิก):</div>
                <div class="d-flex flex-wrap gap-1.5 align-items-center">
                  ${assigned.map(a => {
                    const cnt = shiftCounts[a] || 0;
                    return `<button type="button" class="btn btn-sm btn-success text-white rounded-pill fw-bold d-inline-flex align-items-center gap-1" onclick="toggleAssignHostOnSlot('${escapeHtml(s.id)}', '${escapeHtml(a)}')" title="แตะเพื่อยกเลิก ${escapeHtml(a)}">
                      <span>✓ ${escapeHtml(a)} (${cnt})</span>
                      <i class="bi bi-x-circle-fill opacity-75"></i>
                    </button>`;
                  }).join('')}
                </div>
              </div>` : ''}

            <div class="text-muted mb-1" style="font-size:0.74rem;">${vols.filter(v => !assigned.includes(v)).length > 0 ? 'ผู้ลงชื่อสะดวกเพิ่มเติม (แตะชื่อเพื่อจัดตัวจริง):' : 'เลือกจัดพิธีกรเพิ่ม (สูงสุดรอบละ 2 ท่าน):'}</div>
            <div class="d-flex flex-wrap gap-1.5 align-items-center">
              ${vols.filter(v => !assigned.includes(v)).map(v => {
                const cnt = shiftCounts[v] || 0;
                return `<button type="button" class="btn btn-sm rounded-pill fw-bold btn-white bg-white border text-dark" onclick="toggleAssignHostOnSlot('${escapeHtml(s.id)}', '${escapeHtml(v)}')">+ ${escapeHtml(v)} (${cnt})</button>`;
              }).join('')}
              ${assigned.length < 2 ? `
                <select class="form-select form-select-sm d-inline-block w-auto rounded-pill" onchange="if(this.value){ toggleAssignHostOnSlot('${escapeHtml(s.id)}', this.value); this.value=''; }">
                  <option value="">+ เลือกพิธีกรเพิ่ม...</option>
                  ${hostOptions.filter(h => h.status !== 'Retire' && !assigned.includes(h.name)).map(h => `<option value="${escapeHtml(h.name)}">${escapeHtml(h.name)} (${shiftCounts[h.name] || 0})</option>`).join('')}
                </select>` : '<span class="small text-muted">(ครบ 2 ท่านแล้ว)</span>'}
            </div>
          </div>
        </div>`;
    }).join('')}`;
}

function toggleEventVisibleToMc() {
  const nextVal = !portalState.eventCampaign.visibleToMc;
  callGasApi('saveEventCampaign', { campaign: { visibleToMc: nextVal } })
    .then(res => {
      if (res && res.success) {
        portalState.eventCampaign = res.eventCampaign;
        renderStudioHubCounts();
        renderEventRosterBody();
        showToast(nextVal ? 'เปิดแท็บอีเวนต์ให้พิธีกรเห็นแล้ว ✓' : 'ซ่อนแท็บอีเวนต์จากหน้าพิธีกรแล้ว');
      }
    });
}

function submitEventCampaignSettings(e) {
  e.preventDefault();
  const campaign = {
    name: document.getElementById('evSetName').value.trim(),
    deadline: document.getElementById('evSetDeadline').value.trim(),
    overview: document.getElementById('evSetOverview').value.trim(),
    visibleToMc: portalState.eventCampaign.visibleToMc
  };
  callGasApi('saveEventCampaign', { campaign })
    .then(res => {
      if (res && res.success) {
        portalState.eventCampaign = res.eventCampaign;
        portalState.adminEventSubView = 'board';
        renderEventRosterBody();
        showToast('บันทึกข้อมูลแคมเปญอีเวนต์แล้ว');
      }
    });
}

function openEditEventSlot(slotId) {
  portalState.editingSlotId = slotId;
  portalState.adminEventSubView = 'editSlot';
  renderEventRosterBody();
}

function onEvEditLocChange() {
  const loc = document.getElementById('evEditLoc').value;
  const actSel = document.getElementById('evEditActivity');
  if (!actSel) return;
  const prev = actSel.value;
  const acts = loc === 'field'
    ? ['ถวายภัตตาหาร', 'เดินธรรมยาตรา', 'ตักบาตร', 'จุดประทีป']
    : ['ถวายภัตตาหาร', 'เดินธรรมยาตรา', 'ตักบาตร', 'จุดประทีป', 'สังฆทาน'];
  actSel.innerHTML = acts.map(a => `<option value="${a}">${a}</option>`).join('') + '<option value="__other__">อื่นๆ (ระบุเอง)</option>';
  if (acts.includes(prev) || prev === '__other__') actSel.value = prev;
  onEvEditActivityChange();
}

function onEvEditActivityChange() {
  const act = document.getElementById('evEditActivity').value;
  const wrap = document.getElementById('evEditActivityOtherWrap');
  const inp = document.getElementById('evEditSessionOther');
  if (!wrap) return;
  const isOther = (act === '__other__');
  wrap.classList.toggle('d-none', !isOther);
  if (inp) {
    inp.required = isOther;
    if (isOther) setTimeout(() => inp.focus(), 60);
  }
}

function submitEditEventSlot(e) {
  e.preventDefault();
  const actVal = document.getElementById('evEditActivity').value;
  const session = actVal === '__other__'
    ? document.getElementById('evEditSessionOther').value.trim()
    : actVal;
  if (!session) {
    showToast('กรุณาระบุชื่อกิจกรรม', 'warning');
    return;
  }
  const slot = {
    id: portalState.editingSlotId,
    dateStr: document.getElementById('evEditDate').value,
    locType: document.getElementById('evEditLoc').value,
    session,
    startTime: document.getElementById('evEditSTime').value,
    endTime: document.getElementById('evEditETime').value,
    airTime: '',
    detail: document.getElementById('evEditDetail').value.trim()
  };
  const btn = document.getElementById('btnSaveEditEventSlot');
  if (btn) btn.disabled = true;

  callGasApi('saveEventSlot', { slot })
    .then(res => {
      if (btn) btn.disabled = false;
      if (res && res.success) {
        portalState.eventCampaign = res.eventCampaign;
        portalState.adminEventSubView = 'board';
        renderStudioHubCounts();
        renderEventRosterBody();
        showToast(res.message || 'แก้ไขรอบงานเรียบร้อยแล้ว ✓');
      } else {
        showToast((res && res.message) || 'แก้ไขไม่สำเร็จ', 'error');
      }
    })
    .catch(err => {
      if (btn) btn.disabled = false;
      showToast('เกิดข้อผิดพลาด: ' + err.message, 'error');
    });
}

function onEvBulkStartChange(val) {
  const endEl = document.getElementById('evBulkEnd');
  if (!endEl || !val) return;
  endEl.value = val;
  endEl.min = val;
}

function onEvBulkLocChange() {
  const loc = document.getElementById('evBulkLoc').value;
  const sLbl = document.getElementById('evBulkSTimeLabel');
  const eLbl = document.getElementById('evBulkETimeLabel');
  const detEl = document.getElementById('evBulkDetail');
  const actSel = document.getElementById('evBulkActivity');
  if (actSel) {
    const prev = actSel.value;
    const acts = loc === 'field'
      ? ['ถวายภัตตาหาร', 'เดินธรรมยาตรา', 'ตักบาตร', 'จุดประทีป']
      : ['ถวายภัตตาหาร', 'เดินธรรมยาตรา', 'ตักบาตร', 'จุดประทีป', 'สังฆทาน'];
    actSel.innerHTML = acts.map(a => `<option value="${a}">${a}</option>`).join('') + '<option value="__other__">อื่นๆ (ระบุเอง)</option>';
    if (acts.includes(prev) || prev === '__other__') actSel.value = prev;
    onEvBulkActivityChange();
  }
  if (loc === 'field') {
    if (sLbl) sLbl.innerText = 'เวลาเริ่ม / นัดรถออก';
    if (eLbl) eLbl.innerText = 'เวลาจบ / กลับถึง';
    if (detEl) detEl.placeholder = 'เช่น รถตู้ออกตี 4 หน้าสถานี, อนุสรณ์สถาน จ.สุพรรณบุรี, เวลาออนแอร์ 06:00-07:30, มีที่พักค้างคืน...';
  } else {
    if (sLbl) sLbl.innerText = 'เวลาเริ่ม';
    if (eLbl) eLbl.innerText = 'เวลาจบ';
    if (detEl) detEl.placeholder = 'เช่น สตูดิโอ DMC 1, สแตนด์บายก่อน 30 นาที, ชุดขาวสุภาพ...';
  }
}

function onEvBulkActivityChange() {
  const act = document.getElementById('evBulkActivity').value;
  const wrap = document.getElementById('evBulkActivityOtherWrap');
  const inp = document.getElementById('evBulkSessionOther');
  if (!wrap) return;
  const isOther = (act === '__other__');
  wrap.classList.toggle('d-none', !isOther);
  if (inp) {
    inp.required = isOther;
    if (isOther) setTimeout(() => inp.focus(), 60);
    else inp.value = '';
  }
}

function submitEventBulkSlots(e) {
  e.preventDefault();
  const actVal = document.getElementById('evBulkActivity').value;
  const session = actVal === '__other__'
    ? document.getElementById('evBulkSessionOther').value.trim()
    : actVal;
  if (!session) {
    showToast('กรุณาระบุชื่อกิจกรรม', 'warning');
    return;
  }
  const bulk = {
    startDate: document.getElementById('evBulkStart').value,
    endDate: document.getElementById('evBulkEnd').value,
    locType: document.getElementById('evBulkLoc').value,
    session,
    startTime: document.getElementById('evBulkSTime').value,
    endTime: document.getElementById('evBulkETime').value,
    airTime: '',
    detail: document.getElementById('evBulkDetail').value.trim(),
    daysOfWeek: [0, 1, 2, 3, 4, 5, 6]
  };
  callGasApi('addEventSlotsBulk', { bulk })
    .then(res => {
      if (res && res.success) {
        portalState.eventCampaign = res.eventCampaign;
        portalState.adminEventSubView = 'board';
        renderStudioHubCounts();
        renderEventRosterBody();
        showToast(res.message || 'เพิ่มรอบงานแล้ว');
      } else {
        showToast((res && res.message) || 'เพิ่มไม่สำเร็จ', 'error');
      }
    });
}

function removeEventSlotById(slotId) {
  openConfirmDialog('ยืนยันการลบรอบงาน', 'ต้องการลบรอบงานนี้ (รวมถึงคิวที่ Sync ลงตารางหลักแล้ว) ใช่หรือไม่?', 'ลบรอบงาน', () => {
    callGasApi('deleteEventSlot', { slotId })
      .then(res => {
        if (res && res.success) {
          portalState.eventCampaign = res.eventCampaign;
          renderStudioHubCounts();
          renderEventRosterBody();
          silentRefreshCalendar();
          showToast(res.message || 'ลบรอบงานแล้ว');
        }
      });
  });
}

function toggleAssignHostOnSlot(slotId, mcName) {
  callGasApi('assignEventSlotHost', { slotId, mcName })
    .then(res => {
      if (res && res.success) {
        portalState.eventCampaign = res.eventCampaign;
        renderStudioHubCounts();
        renderEventRosterBody();
      } else {
        showToast((res && res.message) || 'เลือกไม่สำเร็จ', 'warning');
      }
    });
}

function syncAssignedEventSlotsToMaster() {
  callGasApi('syncEventToMasterQueue', {})
    .then(res => {
      if (res && res.success) {
        portalState.eventCampaign = res.eventCampaign;
        showToast(res.message || 'Sync เข้าตารางหลักเรียบร้อยแล้ว');
        loadCalendar();
        renderEventRosterBody();
      } else {
        showToast((res && res.message) || 'Sync ไม่สำเร็จ', 'error');
      }
    });
}

// --- 5.3 News Broadcast Modal ---

function openNewsBroadcastModal() {
  renderNewsBroadcastList();
  newsBroadcastModal.show();
}

function submitNewAnnouncement(e) {
  e.preventDefault();
  const title = document.getElementById('nbTitle').value.trim();
  const body = document.getElementById('nbBody').value.trim();
  const tag = document.getElementById('nbTag').value;
  const attachmentName = document.getElementById('nbAttachName').value.trim();
  const attachmentUrl = document.getElementById('nbAttachUrl').value.trim();
  if (!title || !body) return;

  callGasApi('saveAnnouncement', {
    announcement: { title, body, tag, pinned: tag === 'สำคัญ', attachmentName, attachmentUrl }
  }).then(res => {
    if (res && res.success) {
      portalState.announcements = res.announcements || [];
      document.getElementById('newsBroadcastForm').reset();
      renderStudioHubCounts();
      renderNewsBroadcastList();
      runBackgroundPortalSync();
      showToast(res.message || 'ส่งประกาศข่าวสารแล้ว');
    } else {
      showToast((res && res.message) || 'ส่งไม่สำเร็จ', 'error');
    }
  });
}

function deleteNewsById(annId) {
  callGasApi('deleteAnnouncement', { annId })
    .then(res => {
      if (res && res.success) {
        portalState.announcements = res.announcements || [];
        renderStudioHubCounts();
        renderNewsBroadcastList();
        showToast('ลบประกาศแล้ว');
      }
    });
}

function renderNewsBroadcastList() {
  const el = document.getElementById('newsBroadcastList');
  if (!el) return;
  const list = portalState.announcements || [];
  const totalMc = portalState.totalActiveHosts || 1;

  el.innerHTML = list.length === 0
    ? '<div class="text-center text-muted py-4 bg-white rounded-4 border">ยังไม่มีประกาศข่าวสาร</div>'
    : list.map(a => `
        <div class="bg-white rounded-4 border p-3 shadow-sm">
          <div class="d-flex justify-content-between align-items-center gap-2">
            <div class="d-flex align-items-center gap-2 min-w-0">
              <span class="badge rounded-pill ${a.tag === 'สำคัญ' ? 'bg-warning text-dark' : 'bg-primary bg-opacity-10 text-primary'}">${escapeHtml(a.tag)}</span>
              <span class="fw-bold text-dark text-truncate">${escapeHtml(a.title)}</span>
            </div>
            <div class="d-flex align-items-center gap-2 flex-shrink-0">
              <span class="badge rounded-pill bg-success bg-opacity-10 text-success">รับทราบแล้ว ${(a.readBy || []).length}/${totalMc}</span>
              <button type="button" class="btn btn-sm btn-link text-danger p-0" onclick="deleteNewsById('${escapeHtml(a.id)}')"><i class="bi bi-trash3"></i></button>
            </div>
          </div>
          <div class="small text-secondary mt-1">${escapeHtml(a.body)}</div>
        </div>`).join('');
}

// --- 5.4 Studio Analytics Modal ---

function openStudioStatsModal() {
  renderStudioStatsBody();
  studioStatsModal.show();
}

function renderStudioStatsBody() {
  const el = document.getElementById('studioStatsBody');
  if (!el) return;
  const pickerVal = document.getElementById('monthPicker').value || '2026-12';
  const [selY, selM] = pickerVal.split('-');
  const isYear = portalState.teamStatsScope === 'year';
  const prefix = isYear ? `${selY}-` : `${selY}-${selM}-`;

  const rows = (allSearchIndex || []).filter(q => (q.dateStr || '').startsWith(prefix));
  const mcCounts = {};
  const progCounts = {};
  let totalSlots = 0, confirmedSlots = 0;

  rows.forEach(q => {
    const cfg = findProgramConfigByFullName(q.fullProgram || '');
    const pName = cfg ? cfg.name : 'รายการอื่นๆ';
    progCounts[pName] = (progCounts[pName] || 0) + 1;

    [
      [q.host1, q.host1Status],
      [q.host2, q.host2Status]
    ].forEach(([h, st]) => {
      if (h && h !== '-' && h !== 'ไม่มีคิวพิธีกร') {
        mcCounts[h] = (mcCounts[h] || 0) + 1;
        totalSlots++;
        if (st === 'confirmed') confirmedSlots++;
      }
    });
  });

  const mcSorted = Object.entries(mcCounts).sort((a, b) => b[1] - a[1]);
  const maxMc = mcSorted.length > 0 ? mcSorted[0][1] : 1;
  const progSorted = Object.entries(progCounts).sort((a, b) => b[1] - a[1]);
  const maxProg = progSorted.length > 0 ? progSorted[0][1] : 1;
  const confirmRate = totalSlots > 0 ? Math.round((confirmedSlots / totalSlots) * 100) : 100;

  el.innerHTML = `
    <div class="bg-white rounded-4 border p-1.5 d-flex gap-1 mb-3">
      <button type="button" class="btn btn-sm flex-grow-1 fw-bold rounded-3 ${!isYear ? 'btn-primary' : 'btn-light text-secondary'}" onclick="portalState.teamStatsScope='month'; renderStudioStatsBody();">
        ประจำเดือน ${MONTHS_TH[parseInt(selM, 10) - 1]} ${parseInt(selY, 10) + 543}
      </button>
      <button type="button" class="btn btn-sm flex-grow-1 fw-bold rounded-3 ${isYear ? 'btn-primary' : 'btn-light text-secondary'}" onclick="portalState.teamStatsScope='year'; renderStudioStatsBody();">
        ภาพรวมทั้งปี ${parseInt(selY, 10) + 543}
      </button>
    </div>

    <div class="row g-2.5 mb-3">
      <div class="col-6">
        <div class="bg-white rounded-4 border p-3 shadow-sm text-center">
          <div class="small text-muted">จำนวนคิวทั้งหมด</div>
          <div class="fs-3 fw-bold text-primary">${rows.length}</div>
        </div>
      </div>
      <div class="col-6">
        <div class="bg-white rounded-4 border p-3 shadow-sm text-center">
          <div class="small text-muted">อัตราการยืนยันรับคิว</div>
          <div class="fs-3 fw-bold text-success">${confirmRate}%</div>
        </div>
      </div>
    </div>

    <div class="row g-3">
      <div class="col-md-6">
        <div class="bg-white rounded-4 border p-3.5 shadow-sm h-100">
          <div class="fw-bold text-dark small mb-3"><i class="bi bi-people-fill text-primary me-1"></i>สมดุลภาระงานรายพิธีกร (ช่วยกระจายงาน)</div>
          ${mcSorted.length === 0 ? '<div class="small text-muted">ไม่มีข้อมูล</div>' : mcSorted.map(([name, cnt]) => `
            <div class="mb-2.5">
              <div class="d-flex justify-content-between small mb-1">
                <span class="fw-semibold text-dark text-truncate pe-2">${escapeHtml(name)}</span>
                <span class="fw-bold text-primary flex-shrink-0">${cnt} คิว</span>
              </div>
              <div class="stat-bar-track">
                <div class="stat-bar-fill" style="width:${Math.round((cnt / maxMc) * 100)}%; background:#2563eb;"></div>
              </div>
            </div>`).join('')}
        </div>
      </div>
      <div class="col-md-6">
        <div class="bg-white rounded-4 border p-3.5 shadow-sm h-100">
          <div class="fw-bold text-dark small mb-3"><i class="bi bi-broadcast text-success me-1"></i>สัดส่วนแยกตามรายการ</div>
          ${progSorted.length === 0 ? '<div class="small text-muted">ไม่มีข้อมูล</div>' : progSorted.map(([pName, cnt]) => {
            const cfg = getProgramByName(pName);
            const dot = cfg ? getProgramColorPreset(cfg.colorKey).dot : '#10b981';
            return `
              <div class="mb-2.5">
                <div class="d-flex justify-content-between small mb-1">
                  <span class="fw-semibold text-dark text-truncate pe-2">${escapeHtml(pName)}</span>
                  <span class="fw-bold flex-shrink-0">${cnt} คิว</span>
                </div>
                <div class="stat-bar-track">
                  <div class="stat-bar-fill" style="width:${Math.round((cnt / maxProg) * 100)}%; background:${dot};"></div>
                </div>
              </div>`;
          }).join('')}
        </div>
      </div>
    </div>`;
}

// ============================================================================
// 6. SCRIPT FILE UPLOAD HELPER FOR QUEUE FORM
// ============================================================================

function onQaScriptFilePicked(inputEl) {
  const file = inputEl.files && inputEl.files[0];
  if (!file) return;
  document.getElementById('qaScriptName').value = file.name;
  if (file.type.startsWith('text/') || file.name.endsWith('.txt') || file.name.endsWith('.md')) {
    const reader = new FileReader();
    reader.onload = e => {
      document.getElementById('qaScriptContent').value = e.target.result || '';
    };
    reader.readAsText(file);
  } else {
    document.getElementById('qaScriptContent').value = `ไฟล์บทรายการที่แนบ: ${file.name} (${Math.round(file.size / 1024)} KB)`;
  }
  showToast(`แนบไฟล์ "${file.name}" แล้ว`);
}

function onTuRoleChange() {
  const role = document.getElementById('tuRole').value;
  const hostWrap = document.getElementById('tuHostLinkWrap');
  if (!hostWrap) return;
  hostWrap.classList.toggle('d-none', role !== 'MC');
  if (role === 'MC') {
    const sel = document.getElementById('tuHostSelect');
    sel.innerHTML = '<option value="">-- ผูกกับชื่อในสมุดรายชื่อพิธีกร --</option>' +
      hostOptions.map(h => `<option value="${escapeHtml(h.name)}">${escapeHtml(h.displayName || h.name)}</option>`).join('');
  }
}
