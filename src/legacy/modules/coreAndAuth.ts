import {
  AppState,
  AUTHORIZED_OFFICIALS,
  BookingRecord,
  ConflictItem,
  DEFAULT_AUTHORIZED_OFFICIALS,
  DEFAULT_STAFF_DIRECTORY,
  LOCKED_DRIVERS,
  LOCKED_VEHICLES,
  OfficialInfo,
  THAI_DAYS,
  THAI_MONTHS,
  THAI_MONTHS_SHORT,
  ENGLISH_MONTHS,
  UserAccount,
} from '../data/constants';
import {
  CloudSyncStatus,
  deleteBookingDoc,
  deleteOfficialDoc,
  deleteStaffAccountDoc,
  deleteStaffMemberDoc,
  deleteVehicleLogDoc,
  getCloudSyncUid,
  signInCloudGoogle,
  signOutCloudGoogle,
  writeAnnouncementDoc,
  writeAnnualSummaryDoc,
  writeBookingDoc,
  writeForm4RecordDoc,
  writeLogbookSettingDoc,
  writeOfficialDoc,
  writeStaffAccountDoc,
  writeStaffMemberDoc,
  writeTelegramDoc,
  writeVehicleLogDoc,
} from '../../firebase';

declare global {
  interface Window {
    CloudDB: {
      STORAGE_KEY: string;
      loadAll: () => any;
      saveAll: () => boolean;
      saveUserAccount: (u?: any) => boolean;
      deleteUserAccount: (id?: string) => boolean;
      saveStaffMember: (s?: any) => boolean;
      deleteStaffMember: (id?: string) => boolean;
      saveOfficial: (o?: any) => boolean;
      deleteOfficial: (id?: string) => boolean;
      saveBooking: (b?: any) => boolean;
      deleteBooking: (id?: string) => boolean;
      saveVehicleLog: (l?: any) => boolean;
      deleteVehicleLog: (id?: string) => boolean;
      saveLogbookSettings: (s?: any) => boolean;
      saveForm4Record: (r?: any) => boolean;
      saveAnnualSummary: (a?: any) => boolean;
      saveAnnouncement: (a?: any) => Promise<boolean>;
      saveTelegram: (t?: any) => Promise<boolean>;
    };
    appState: AppState;
    DEFAULT_STAFF_DIRECTORY: typeof DEFAULT_STAFF_DIRECTORY;
    [key: string]: any;
  }
}

export const dashboardHooks: {
  renderDashboard: () => void;
  populateStaffDropdowns: () => void;
  renderForm3Preview: () => void;
} = {
  renderDashboard: () => {},
  populateStaffDropdowns: () => {},
  renderForm3Preview: () => {},
};

export const cloudSyncState = {
  connected: false,
  connecting: false,
  email: '',
  isAnonymous: false,
};

export const zoomState = {
  form3: 'auto' as string | number,
  logbook: 'auto' as string | number,
  form4: 'auto' as string | number,
  annual: 'auto' as string | number,
};

export const formStateFlags = {
  f4RecorderManualOverride: false,
  f3DispatcherManualOverride: false,
  isManualLoginInputMode: false,
};

export function createInitialAppState(): AppState {
  return {
    currentMonth: new Date().getMonth(),
    currentYear: new Date().getFullYear(),
    selectedDateFilter: null,
    currentUser: null,
    userAccounts: [],
    staffDirectory: [...DEFAULT_STAFF_DIRECTORY],
    authorizedOfficials: [...DEFAULT_AUTHORIZED_OFFICIALS],
    bookings: [],
    vehicleLogs: [],
    logbookSettings: {},
    activeLogbookDocType: 'bk06',
    form4Records: {},
    currentForm4Rows: [],
    annualSummaries: {},
    annualReportMode: 'year',
    pendingConflictBooking: null,
    fuelTripMode: 'single',
    fuelDestinations: [{ name: '', km: '' }],
    fuelTankPercent: 0,
    fuelTankCapacity: 70,
    selectedPttFuelName: 'ดีเซล B7',
    pttUpdatedLabel: 'กำลังอัปเดต...',
    pttFuelPrices: [],
    currentHotelsList: [],
    announcement: {
      title: 'แนวทางการขอใช้รถยนต์ราชการ ประจำปีงบประมาณ 2570',
      body: 'กรุณายื่นใบขออนุญาตใช้รถยนต์ราชการล่วงหน้าอย่างน้อย 3 วันทำการ พร้อมแนบกำหนดการ/หนังสือเชิญประชุม เพื่อให้เจ้าหน้าที่จัดลำดับคิวรถและพนักงานขับรถได้อย่างเหมาะสม',
      image: '',
      active: true,
      updatedBy: 'งานยานพาหนะ ศูนย์สุขภาพจิตที่ 8',
      updatedAt: '3 ธันวาคม 2569',
    },
    tempAnnImage: '',
    telegram: {
      botToken: '',
      chatIds: '',
      enabled: false,
      notifyOnRequest: true,
      notifyOnApprove: true,
    },
  };
}

export const appState: AppState = createInitialAppState();
window.appState = appState;
window.DEFAULT_STAFF_DIRECTORY = DEFAULT_STAFF_DIRECTORY;

// =========================================================================
// 1. DOM HELPERS & THAI/ENGLISH DATE FORMATTERS
// =========================================================================
export function $id(id: string): HTMLElement | null {
  return document.getElementById(id);
}

export function getVal(id: string): string {
  const el = $id(id) as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement | null;
  return el ? el.value : '';
}

export function sync24hSelectsFromValue(
  hiddenId: string,
  val: string,
  separator: ':' | '.' = ':'
): void {
  const clean = String(val || '')
    .replace(/\s*น\.?/g, '')
    .trim();
  const parts = clean.split(/[:.]/);
  const hhNum = Math.min(23, Math.max(0, parseInt(parts[0] || '8', 10) || 0));
  const mmNum = Math.min(59, Math.max(0, parseInt(parts[1] || '0', 10) || 0));
  const hh = String(hhNum).padStart(2, '0');
  const mm = String(mmNum).padStart(2, '0');

  const hSel = $id(`${hiddenId}Hour`) as HTMLSelectElement | null;
  const mSel = $id(`${hiddenId}Min`) as HTMLSelectElement | null;
  if (hSel) hSel.value = hh;
  if (mSel) mSel.value = mm;

  const hiddenEl = $id(hiddenId) as HTMLInputElement | null;
  if (hiddenEl) hiddenEl.value = `${hh}${separator}${mm}`;
}

export function sync24hTimeSelectToHidden(
  hiddenId: string,
  hourId: string,
  minId: string,
  separator: ':' | '.' = ':'
): void {
  const h = getVal(hourId) || '08';
  const m = getVal(minId) || '30';
  const el = $id(hiddenId) as HTMLInputElement | null;
  if (el) el.value = `${h}${separator}${m}`;
}

export function setVal(id: string, val: string): void {
  const el = $id(id) as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement | null;
  if (el) {
    if (el.tagName === 'SELECT') {
      const sel = el as HTMLSelectElement;
      const strVal = String(val ?? '');
      if (strVal && !Array.from(sel.options).some((o) => o.value === strVal)) {
        const opt = document.createElement('option');
        opt.value = strVal;
        opt.textContent = strVal;
        sel.appendChild(opt);
      }
      sel.value = strVal;
    } else {
      el.value = val;
    }
  }
  if (id === 'reqStartTimeInput' || id === 'reqEndTimeInput') {
    sync24hSelectsFromValue(id, val, ':');
  } else if (id === 'f3_startTime' || id === 'f3_endTime') {
    sync24hSelectsFromValue(id, val, '.');
  }
}

export function setText(id: string, text: string): void {
  const el = $id(id);
  if (el) el.textContent = text;
}

export function escapeHtmlAttr(str: unknown): string {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function stripThaiPrefix(fullName: string): string {
  return String(fullName || '')
    .replace(/^(นางสาว|นาง|นาย|ดร\.|พญ\.|นพ\.|ว่าที่ร้อยตรี)\s*/g, '')
    .trim();
}

export function lookupStaffPosition(name: string): string {
  const found = appState.staffDirectory.find(
    (s) => s.name === name || stripThaiPrefix(s.name) === stripThaiPrefix(name)
  );
  if (found) return found.position;
  if (AUTHORIZED_OFFICIALS[name]) return AUTHORIZED_OFFICIALS[name];
  return 'นักวิชาการสาธารณสุขปฏิบัติการ';
}

export function formatThaiDateFull(isoDateStr: string): string {
  if (!isoDateStr) return '-';
  const parts = String(isoDateStr).split('T')[0].split('-');
  if (parts.length !== 3) return isoDateStr;
  const y = parseInt(parts[0], 10);
  const m = parseInt(parts[1], 10) - 1;
  const d = parseInt(parts[2], 10);
  const thaiYear = y > 2400 ? y : y + 543;
  return `${d} ${THAI_MONTHS[m] || ''} ${thaiYear}`;
}

export function formatThaiDateShort(isoDateStr: string): string {
  if (!isoDateStr) return '-';
  const parts = String(isoDateStr).split('T')[0].split('-');
  if (parts.length !== 3) return isoDateStr;
  const y = parseInt(parts[0], 10);
  const m = parseInt(parts[1], 10) - 1;
  const d = parseInt(parts[2], 10);
  const thaiYear = String(y > 2400 ? y : y + 543).slice(-2);
  return `${d} ${THAI_MONTHS_SHORT[m] || ''} ${thaiYear}`;
}

export function formatEnglishDateSample(isoDateStr: string): string {
  if (!isoDateStr) return '';
  const clean = String(isoDateStr).split('T')[0];
  const parts = clean.split('-');
  if (parts.length !== 3) return isoDateStr;
  const yRaw = parseInt(parts[0], 10);
  const m = parseInt(parts[1], 10) - 1;
  const d = parseInt(parts[2], 10);
  const adYear = yRaw > 2400 ? yRaw - 543 : yRaw;
  return `${d} ${ENGLISH_MONTHS[m] || ''}\n${adYear}`;
}

export function formatForm4DateByMode(isoDateStr: string, mode = 'en'): string {
  if (!isoDateStr) return '';
  if (mode === 'th') {
    const parts = String(isoDateStr).split('T')[0].split('-');
    if (parts.length !== 3) return isoDateStr;
    const y = parseInt(parts[0], 10);
    const m = parseInt(parts[1], 10) - 1;
    const d = parseInt(parts[2], 10);
    const thaiYear = y > 2400 ? y : y + 543;
    return `${d} ${THAI_MONTHS[m] || ''}\n${thaiYear}`;
  }
  return formatEnglishDateSample(isoDateStr);
}

export function formatTimeThai(timeStr: string): string {
  if (!timeStr) return '08.30';
  return String(timeStr).replace(':', '.');
}

export function updateLiveClock(): void {
  const now = new Date();
  const dayName = THAI_DAYS[now.getDay()];
  const d = now.getDate();
  const mName = THAI_MONTHS[now.getMonth()];
  const yThai = now.getFullYear() + 543;
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');

  setText('liveDate', `วัน${dayName}ที่ ${d} ${mName} พ.ศ. ${yThai}`);
  setText('liveClock', `${hh}:${mm}:${ss} น.`);
}

// =========================================================================
// 1B. MODAL, TOAST, AUDIO & CLOUD STORAGE ENGINE
// =========================================================================
export function openModal(modalId: string): void {
  const el = $id(modalId);
  if (el) el.classList.remove('hidden');
}

export function closeModal(modalId: string): void {
  const el = $id(modalId);
  if (el) el.classList.add('hidden');
}

export function showToast(message: string, type: 'success' | 'error' | 'warning' | 'info' = 'info'): void {
  const container = $id('toastContainer');
  if (!container) return;

  const styles: Record<string, string> = {
    success: 'bg-emerald-700 text-white border-emerald-500',
    error: 'bg-rose-700 text-white border-rose-500',
    warning: 'bg-amber-600 text-white border-amber-400',
    info: 'bg-slate-800 text-white border-slate-600',
  };
  const icons: Record<string, string> = {
    success: 'fa-circle-check',
    error: 'fa-circle-exclamation',
    warning: 'fa-triangle-exclamation',
    info: 'fa-circle-info',
  };

  const toast = document.createElement('div');
  toast.className = `pointer-events-auto max-w-sm px-4 py-3 rounded-2xl border shadow-xl text-xs sm:text-sm font-medium flex items-start gap-2.5 transition-all duration-300 ${styles[type] || styles.info}`;
  toast.innerHTML = `
    <i class="fa-solid ${icons[type] || icons.info} mt-0.5 shrink-0"></i>
    <div class="leading-snug">${escapeHtmlAttr(message)}</div>
  `;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(8px)';
    setTimeout(() => toast.remove(), 300);
  }, 3800);
}

export function playNotificationChime(): void {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.26);
  } catch {
    // Ignore audio autoplay restriction
  }
}

let lastOfflineSyncWarnAt = 0;

function fireCloudSync(task: Promise<void>, label: string): void {
  if (!getCloudSyncUid()) {
    void task.catch(() => {});
    const now = Date.now();
    if (now - lastOfflineSyncWarnAt > 6000) {
      lastOfflineSyncWarnAt = now;
      showToast(
        `บันทึก "${label}" ในเครื่องนี้แล้ว แต่ยังไม่ได้เชื่อมต่อคลาวด์ — เครื่องอื่นจะยังไม่เห็น จนกว่าจะกดปุ่มเชื่อมต่อออนไลน์ด้านบนค่ะ`,
        'warning'
      );
    }
    return;
  }
  void task.catch((err) => {
    console.error(`Cloud sync error (${label}):`, err);
    showToast(`ซิงก์ข้อมูล (${label}) ไม่สำเร็จ กรุณาตรวจสอบสิทธิ์หรืออินเทอร์เน็ต`, 'warning');
  });
}

export const CloudDB = {
  STORAGE_KEY: 'mhc8_vehicle_system_v1',
  loadAll() {
    try {
      const raw = localStorage.getItem(this.STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch {
      return null;
    }
  },
  saveAll() {
    try {
      const snapshot = {
        userAccounts: appState.userAccounts,
        staffDirectory: appState.staffDirectory,
        authorizedOfficials: appState.authorizedOfficials,
        bookings: appState.bookings,
        vehicleLogs: appState.vehicleLogs,
        logbookSettings: appState.logbookSettings,
        form4Records: appState.form4Records,
        annualSummaries: appState.annualSummaries,
        announcement: appState.announcement,
        telegram: appState.telegram,
      };
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(snapshot));
      return true;
    } catch (e) {
      console.error('CloudDB.saveAll error:', e);
      return false;
    }
  },
  saveUserAccount(u?: UserAccount) {
    const ok = this.saveAll();
    if (u) fireCloudSync(writeStaffAccountDoc(u), 'บัญชีผู้ใช้งาน');
    return ok;
  },
  deleteUserAccount(id?: string) {
    const ok = this.saveAll();
    if (id) fireCloudSync(deleteStaffAccountDoc(id), 'ลบบัญชีผู้ใช้งาน');
    return ok;
  },
  saveStaffMember(s?: any) {
    const ok = this.saveAll();
    if (s) fireCloudSync(writeStaffMemberDoc(s), 'ข้อมูลบุคลากร');
    return ok;
  },
  deleteStaffMember(id?: string) {
    const ok = this.saveAll();
    if (id) fireCloudSync(deleteStaffMemberDoc(id), 'ลบข้อมูลบุคลากร');
    return ok;
  },
  saveOfficial(o?: OfficialInfo) {
    const ok = this.saveAll();
    if (o) fireCloudSync(writeOfficialDoc(o), 'ผู้สั่งจ่าย/ผู้อนุญาต');
    return ok;
  },
  deleteOfficial(id?: string) {
    const ok = this.saveAll();
    if (id) fireCloudSync(deleteOfficialDoc(id), 'ลบรายชื่อผู้สั่งจ่าย/ผู้อนุญาต');
    return ok;
  },
  saveBooking(b?: BookingRecord) {
    const ok = this.saveAll();
    if (b) fireCloudSync(writeBookingDoc(b), 'คิวขอใช้รถ');
    return ok;
  },
  deleteBooking(id?: string) {
    const ok = this.saveAll();
    if (id) fireCloudSync(deleteBookingDoc(id), 'ลบคิวขอใช้รถ');
    return ok;
  },
  saveVehicleLog(l?: any) {
    const ok = this.saveAll();
    if (l) fireCloudSync(writeVehicleLogDoc(l), 'เลขไมล์/น้ำมัน');
    return ok;
  },
  deleteVehicleLog(id?: string) {
    const ok = this.saveAll();
    if (id) fireCloudSync(deleteVehicleLogDoc(id), 'ลบเลขไมล์/น้ำมัน');
    return ok;
  },
  saveLogbookSettings(s?: any) {
    const ok = this.saveAll();
    if (s) fireCloudSync(writeLogbookSettingDoc(s), 'หัวกระดาษน้ำมัน');
    return ok;
  },
  saveForm4Record(r?: any) {
    const ok = this.saveAll();
    if (r) fireCloudSync(writeForm4RecordDoc(r), 'แบบ 4');
    return ok;
  },
  saveAnnualSummary(a?: any) {
    const ok = this.saveAll();
    if (a) fireCloudSync(writeAnnualSummaryDoc(a), 'สรุปประจำปี');
    return ok;
  },
  async saveAnnouncement(a?: any) {
    const ok = this.saveAll();
    if (getCloudSyncUid() && a) {
      try {
        await writeAnnouncementDoc(a);
      } catch (err) {
        console.error('saveAnnouncement cloud error:', err);
        return false;
      }
    }
    return ok;
  },
  async saveTelegram(t?: any) {
    const ok = this.saveAll();
    if (getCloudSyncUid() && t) {
      try {
        await writeTelegramDoc(t);
      } catch (err) {
        console.error('saveTelegram cloud error:', err);
        return false;
      }
    }
    return ok;
  },
};
window.CloudDB = CloudDB;

export function updateCloudSyncUI(
  statusOrConnected: boolean | CloudSyncStatus,
  email = '',
  isAnonymous = false
): void {
  const status: CloudSyncStatus =
    typeof statusOrConnected === 'boolean'
      ? statusOrConnected
        ? 'connected'
        : 'disconnected'
      : statusOrConnected;

  cloudSyncState.connected = status === 'connected';
  cloudSyncState.connecting = status === 'connecting';
  cloudSyncState.email = email || '';
  cloudSyncState.isAnonymous = Boolean(isAnonymous);

  const badge = $id('dbStatusBadge');
  const promptBanner = $id('cloudAuthPromptBanner');

  if (badge) {
    if (status === 'connected') {
      badge.className =
        'px-2.5 py-0.5 text-[11px] font-medium bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-full flex items-center gap-1.5 shrink-0 transition cursor-pointer';
      badge.innerHTML =
        '<span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span> ออนไลน์เรียลไทม์ (ซิงก์ทุกเครื่องแล้ว)';
      badge.title = email
        ? `เชื่อมต่อคลาวด์เรียลไทม์แล้ว (${email})`
        : 'เชื่อมต่อคลาวด์เรียลไทม์สำเร็จ';
    } else if (status === 'connecting') {
      badge.className =
        'px-2.5 py-0.5 text-[11px] font-medium bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 rounded-full flex items-center gap-1.5 shrink-0 transition cursor-pointer';
      badge.innerHTML =
        '<span class="w-2 h-2 rounded-full bg-sky-500 animate-pulse"></span> กำลังซิงก์ข้อมูลออนไลน์...';
      badge.title = 'กำลังเชื่อมต่อไปยังฐานข้อมูลกลางเรียลไทม์';
    } else {
      badge.className =
        'px-2.5 py-0.5 text-[11px] font-medium bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 rounded-full flex items-center gap-1.5 shrink-0 transition cursor-pointer';
      badge.innerHTML =
        '<span class="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span> คลิกเชื่อมต่อออนไลน์เรียลไทม์ (Google)';
      badge.title = 'คลิกเพื่อเชื่อมต่อ Google สำหรับซิงก์ข้อมูลเรียลไทม์ระหว่างทุกเครื่อง';
    }
  }
  if (promptBanner) {
    promptBanner.classList.toggle('hidden', status !== 'disconnected');
  }
}

export async function triggerCloudGoogleSignIn(): Promise<void> {
  try {
    const user = await signInCloudGoogle();
    if (user) {
      showToast(`เชื่อมต่อระบบออนไลน์เรียลไทม์สำเร็จ (${user.email || 'Google Account'})`, 'success');
    }
  } catch (err: any) {
    console.error('Google cloud sign-in error:', err);
    if (err?.code === 'auth/popup-closed-by-user') {
      showToast('ยกเลิกการเชื่อมต่อ Google ชั่วคราว สามารถคลิกเชื่อมต่อใหม่ได้ตลอดเวลาค่ะ', 'info');
    } else {
      showToast('ไม่สามารถเปิดหน้าต่างเข้าสู่ระบบ Google ได้ กรุณาอนุญาตป็อปอัพแล้วลองใหม่ค่ะ', 'error');
    }
  }
}

export async function triggerCloudGoogleSignOut(): Promise<void> {
  try {
    await signOutCloudGoogle();
    showToast('ตัดการเชื่อมต่อบัญชี Google แล้ว', 'info');
  } catch (err) {
    console.error('Google sign-out error:', err);
  }
}

export function handleCloudSyncBadgeClick(): void {
  if (cloudSyncState.connecting) {
    showToast('กำลังเชื่อมต่อระบบออนไลน์เรียลไทม์ กรุณารอสักครู่ค่ะ', 'info');
    return;
  }
  if (!cloudSyncState.connected) {
    void triggerCloudGoogleSignIn();
    return;
  }
  showToast(
    `ระบบออนไลน์เรียลไทม์ทำงานปกติ (${cloudSyncState.email || 'เชื่อมต่อแล้ว'}) — ทุกการแก้ไขซิงก์ทันทีทุกเครื่อง`,
    'success'
  );
}

export function ensureDefaultOfficials(): void {
  if (!Array.isArray(appState.authorizedOfficials) || appState.authorizedOfficials.length === 0) {
    appState.authorizedOfficials = [...DEFAULT_AUTHORIZED_OFFICIALS];
    return;
  }
  DEFAULT_AUTHORIZED_OFFICIALS.forEach((def) => {
    const exists = appState.authorizedOfficials.some(
      (o) => o.id === def.id || stripThaiPrefix(o.name) === stripThaiPrefix(def.name)
    );
    if (!exists) {
      appState.authorizedOfficials.unshift({ ...def });
    }
  });
}

export function getOfficialByName(name: string): OfficialInfo | undefined {
  ensureDefaultOfficials();
  return appState.authorizedOfficials.find(
    (o) => o.name === name || stripThaiPrefix(o.name) === stripThaiPrefix(name)
  );
}

export function getOfficialPosition(name: string): string {
  const found = getOfficialByName(name);
  if (found) return found.position;
  return AUTHORIZED_OFFICIALS[name] || 'นักวิชาการสาธารณสุขชำนาญการ';
}

export function canOfficialActForDirector(name: string): boolean {
  const found = getOfficialByName(name);
  if (found) return Boolean(found.canActForDirector);
  return stripThaiPrefix(name) !== stripThaiPrefix('นางอรัญญา สมัครไทย');
}

export function renderForm3OfficialsManagerList(): void {
  const listBox = $id('f3OfficialsListBox');
  if (!listBox) return;
  ensureDefaultOfficials();
  listBox.innerHTML = appState.authorizedOfficials
    .map(
      (off) => `
      <div class="flex items-center justify-between gap-2 bg-white border border-slate-200 rounded-lg px-2 py-1 text-[11px]">
        <div class="min-w-0">
          <div class="font-semibold text-slate-800 truncate">${escapeHtmlAttr(off.name)}</div>
          <div class="text-[10px] text-slate-500 truncate">${escapeHtmlAttr(off.position)}${off.canActForDirector ? ' • ปฏิบัติราชการแทนได้' : ''}</div>
        </div>
        ${
          off.isDefault
            ? '<span class="text-[10px] text-slate-400 shrink-0">ค่าเริ่มต้น</span>'
            : `<button type="button" onclick="deleteForm3Official('${escapeHtmlAttr(off.id)}')" class="text-rose-600 hover:text-rose-700 px-1.5 py-0.5 rounded bg-rose-50 shrink-0" title="ลบรายชื่อ"><i class="fa-solid fa-trash-can"></i></button>`
        }
      </div>
    `
    )
    .join('');
}

export function populateOfficialDropdowns(): void {
  ensureDefaultOfficials();
  const optsHtml = appState.authorizedOfficials
    .map(
      (o) =>
        `<option value="${escapeHtmlAttr(o.name)}">${escapeHtmlAttr(o.name)}</option>`
    )
    .join('');
  const optsWithPosHtml = appState.authorizedOfficials
    .map(
      (o) =>
        `<option value="${escapeHtmlAttr(o.name)}">${escapeHtmlAttr(o.name)} (${escapeHtmlAttr(o.position)})</option>`
    )
    .join('');

  ['f3_approver', 'f3_dispatcherName'].forEach((id) => {
    const sel = $id(id) as HTMLSelectElement | null;
    if (!sel) return;
    const prev = sel.value;
    sel.innerHTML = optsHtml;
    if (prev && appState.authorizedOfficials.some((o) => o.name === prev)) {
      sel.value = prev;
    } else {
      sel.value = appState.authorizedOfficials[0]?.name || 'นางสาวมัณฑิกา ประชากิจ';
    }
  });

  const modalSel = $id('appModalOfficialSelect') as HTMLSelectElement | null;
  if (modalSel) {
    const prev = modalSel.value;
    modalSel.innerHTML = optsWithPosHtml;
    if (prev && appState.authorizedOfficials.some((o) => o.name === prev)) {
      modalSel.value = prev;
    }
  }
  renderForm3OfficialsManagerList();
}

export function persistBookings(singleBooking: BookingRecord | null = null): void {
  if (!window.CloudDB) return;
  if (singleBooking) {
    window.CloudDB.saveBooking(singleBooking);
  } else {
    appState.bookings.forEach((item) => window.CloudDB.saveBooking(item));
  }
}

// =========================================================================
// 2. USER AUTHENTICATION & HIERARCHICAL PERMISSIONS
// =========================================================================
export function buildDefaultUserAccounts(): UserAccount[] {
  const accounts: UserAccount[] = [
    {
      id: 'usr_superadmin',
      username: 'dmhmhc08',
      password: 'mhc08',
      displayName: 'ผู้ดูแลระบบหลัก (Super Admin)',
      position: 'ผู้ดูแลระบบงานยานพาหนะ ศูนย์สุขภาพจิตที่ 8',
      role: 'super_admin',
      isSystemRoot: true,
    },
    {
      id: 'usr_admin_00',
      username: 'aranya',
      password: 'mhc8',
      displayName: 'นางอรัญญา สมัครไทย',
      position: 'ผู้อำนวยการศูนย์สุขภาพจิตที่ 8',
      role: 'vehicle_admin',
      isSystemRoot: false,
    },
    {
      id: 'usr_admin_01',
      username: 'manthika',
      password: 'mhc8',
      displayName: 'นางสาวมัณฑิกา ประชากิจ',
      position: 'นักวิชาการสาธารณสุขชำนาญการ',
      role: 'vehicle_admin',
      isSystemRoot: false,
    },
    {
      id: 'usr_admin_02',
      username: 'kitchaya',
      password: 'mhc8',
      displayName: 'นางสาวกิชชญา ภูวดิษฐ์เดชากุล',
      position: 'นักวิชาการคอมพิวเตอร์ปฏิบัติการ',
      role: 'vehicle_admin',
      isSystemRoot: false,
    },
    {
      id: 'usr_admin_03',
      username: 'patiphat',
      password: 'mhc8',
      displayName: 'นายปฏิพัทธ์ สอนสุภาพ',
      position: 'นักวิชาการเผยแพร่',
      role: 'vehicle_admin',
      isSystemRoot: false,
    },
    {
      id: 'usr_admin_04',
      username: 'theerawat',
      password: 'mhc8',
      displayName: 'นายธีราวัฒน์ อาสนะ',
      position: 'พนักงานบริการ',
      role: 'vehicle_admin',
      isSystemRoot: false,
    },
    {
      id: 'usr_admin_05',
      username: 'assawathewin',
      password: 'mhc8',
      displayName: 'นายอัศวเทวินทร์ ไพบูลย์',
      position: 'พนักงานบริการ',
      role: 'vehicle_admin',
      isSystemRoot: false,
    },
  ];

  DEFAULT_STAFF_DIRECTORY.forEach((st, idx) => {
    const exists = accounts.some(
      (u) => u.displayName === st.name || stripThaiPrefix(u.displayName) === stripThaiPrefix(st.name)
    );
    if (!exists) {
      accounts.push({
        id: 'usr_' + (st.id || idx),
        username: `staff${String(idx + 1).padStart(2, '0')}`,
        password: 'mhc8',
        displayName: st.name,
        position: st.position,
        role: st.role || 'user',
        isSystemRoot: false,
      });
    }
  });
  return accounts;
}

export function saveUserAccountsToStorage(singleUserObj: UserAccount | null = null): void {
  if (!window.CloudDB) return;
  if (singleUserObj) {
    window.CloudDB.saveUserAccount(singleUserObj);
  } else {
    appState.userAccounts.forEach((u) => window.CloudDB.saveUserAccount(u));
  }
}

export function syncStaffDirectoryWithUsers(): void {
  appState.staffDirectory.forEach((st, idx) => {
    if (st.name.startsWith('(รอเพิ่มชื่อ)')) return;
    const exists = appState.userAccounts.some(
      (u) => u.displayName === st.name || stripThaiPrefix(u.displayName) === stripThaiPrefix(st.name)
    );
    if (!exists) {
      const isVehicleAdminStaff = [
        'นางสาวมัณฑิกา ประชากิจ',
        'นางสาวกิชชญา ภูวดิษฐ์เดชากุล',
        'นายปฏิพัทธ์ สอนสุภาพ',
        'นายธีราวัฒน์ อาสนะ',
        'นายอัศวเทวินทร์ ไพบูลย์',
      ].includes(st.name);
      const newAcc: UserAccount = {
        id: 'usr_' + (st.id || idx),
        username: `staff${String(appState.userAccounts.length + 1).padStart(2, '0')}`,
        password: 'mhc8',
        displayName: st.name,
        position: st.position || 'บุคลากรศูนย์สุขภาพจิตที่ 8',
        role: isVehicleAdminStaff ? 'vehicle_admin' : st.role || 'user',
        isSystemRoot: false,
      };
      appState.userAccounts.push(newAcc);
      saveUserAccountsToStorage(newAcc);
    }
  });
}

export function ensureCoreSystemUsers(): void {
  if (!Array.isArray(appState.userAccounts) || appState.userAccounts.length === 0) {
    appState.userAccounts = buildDefaultUserAccounts();
    return;
  }

  const rootIdx = appState.userAccounts.findIndex(
    (u) => u.id === 'usr_superadmin' || String(u.username || '').toLowerCase() === 'dmhmhc08'
  );

  if (rootIdx === -1) {
    appState.userAccounts.unshift({
      id: 'usr_superadmin',
      username: 'dmhmhc08',
      password: 'mhc08',
      displayName: 'ผู้ดูแลระบบหลัก (Super Admin)',
      position: 'ผู้ดูแลระบบงานยานพาหนะ ศูนย์สุขภาพจิตที่ 8',
      role: 'super_admin',
      isSystemRoot: true,
    });
  } else {
    const existingRoot = appState.userAccounts[rootIdx];
    const normalizedRoot: UserAccount = {
      ...existingRoot,
      id: existingRoot.id || 'usr_superadmin',
      username: 'dmhmhc08',
      password: existingRoot.password || 'mhc08',
      displayName: existingRoot.displayName || 'ผู้ดูแลระบบหลัก (Super Admin)',
      position: existingRoot.position || 'ผู้ดูแลระบบงานยานพาหนะ ศูนย์สุขภาพจิตที่ 8',
      role: 'super_admin',
      isSystemRoot: true,
    };
    appState.userAccounts.splice(rootIdx, 1);
    appState.userAccounts.unshift(normalizedRoot);
  }
}

export function isLoggedIn(): boolean {
  return Boolean(appState.currentUser);
}

export function isSuperAdmin(): boolean {
  return Boolean(appState.currentUser && appState.currentUser.role === 'super_admin');
}

export function isVehicleAdmin(): boolean {
  return Boolean(
    appState.currentUser &&
      (appState.currentUser.role === 'vehicle_admin' || appState.currentUser.role === 'super_admin')
  );
}

export function canApproveVehicles(): boolean {
  return isVehicleAdmin();
}

export function canEditBookingRecord(booking: BookingRecord): boolean {
  if (!isLoggedIn() || !appState.currentUser) return false;
  if (isVehicleAdmin()) return true;
  return stripThaiPrefix(booking.requester) === stripThaiPrefix(appState.currentUser.displayName);
}

export function canDeleteBookingRecord(booking: BookingRecord): boolean {
  if (!isLoggedIn() || !appState.currentUser) return false;
  if (isVehicleAdmin()) return true;
  const isOwner = stripThaiPrefix(booking.requester) === stripThaiPrefix(appState.currentUser.displayName);
  return isOwner && booking.status === 'pending';
}

export function populateLoginDatalist(): void {
  ensureCoreSystemUsers();
  const selectEl = $id('loginUserSelect') as HTMLSelectElement | null;
  const datalistEl = $id('loginUsersDatalist');

  if (selectEl) {
    const prevVal = selectEl.value;
    const adminUsers = appState.userAccounts.filter(
      (u) => u.role === 'super_admin' || u.role === 'vehicle_admin'
    );
    const regularUsers = appState.userAccounts.filter(
      (u) => u.role !== 'super_admin' && u.role !== 'vehicle_admin'
    );

    const renderOpt = (u: UserAccount) => {
      const roleTag =
        u.role === 'super_admin'
          ? ` [${u.username} • แอดมินหลัก]`
          : u.role === 'vehicle_admin'
            ? ' [งานยานพาหนะ/ผู้บริหาร]'
            : '';
      return `<option value="${escapeHtmlAttr(u.username)}">${escapeHtmlAttr(u.displayName)}${roleTag}</option>`;
    };

    let html = `<option value="">-- กรุณาเลือกชื่อผู้ใช้งาน / บุคลากร --</option>`;
    if (adminUsers.length > 0) {
      html += `<optgroup label="ผู้ดูแลระบบ / ผู้บริหาร / งานยานพาหนะ">${adminUsers.map(renderOpt).join('')}</optgroup>`;
    }
    if (regularUsers.length > 0) {
      html += `<optgroup label="บุคลากรศูนย์สุขภาพจิตที่ 8">${regularUsers.map(renderOpt).join('')}</optgroup>`;
    }
    selectEl.innerHTML = html;
    if (prevVal) selectEl.value = prevVal;
  }

  if (datalistEl) {
    datalistEl.innerHTML = appState.userAccounts
      .map((u) => `<option value="${escapeHtmlAttr(u.username)}">${escapeHtmlAttr(u.displayName)}</option>`)
      .join('');
  }
}

export function toggleLoginInputMode(forceManual?: boolean): void {
  const selectWrap = $id('loginSelectWrapper');
  const manualWrap = $id('loginManualWrapper');
  const toggleBtn = $id('toggleLoginModeBtn');
  formStateFlags.isManualLoginInputMode =
    typeof forceManual === 'boolean' ? forceManual : !formStateFlags.isManualLoginInputMode;

  if (formStateFlags.isManualLoginInputMode) {
    if (selectWrap) selectWrap.classList.add('hidden');
    if (manualWrap) manualWrap.classList.remove('hidden');
    if (toggleBtn) toggleBtn.innerHTML = '<i class="fa-solid fa-list mr-0.5"></i> เลือกจากรายชื่อบุคลากร';
    const inputEl = $id('loginUsernameInput') as HTMLInputElement | null;
    if (inputEl) inputEl.focus();
  } else {
    if (selectWrap) selectWrap.classList.remove('hidden');
    if (manualWrap) manualWrap.classList.add('hidden');
    if (toggleBtn) toggleBtn.innerHTML = '<i class="fa-solid fa-keyboard mr-0.5"></i> พิมพ์ Username เอง';
    handleLoginUserSelectChange(false);
  }
}

export function handleLoginUserSelectChange(shouldFocusPwd = true): void {
  const selectedUsername = getVal('loginUserSelect');
  setVal('loginUsernameInput', selectedUsername || '');
  if (selectedUsername && shouldFocusPwd) {
    const pwdEl = $id('loginPasswordInput') as HTMLInputElement | null;
    if (pwdEl) pwdEl.focus();
  }
}

export function toggleLoginPasswordVisibility(): void {
  const pwdEl = $id('loginPasswordInput') as HTMLInputElement | null;
  const iconEl = $id('loginEyeIcon');
  if (!pwdEl) return;
  if (pwdEl.type === 'password') {
    pwdEl.type = 'text';
    if (iconEl) iconEl.className = 'fa-solid fa-eye-slash text-xs';
  } else {
    pwdEl.type = 'password';
    if (iconEl) iconEl.className = 'fa-solid fa-eye text-xs';
  }
}

export function toggleSelfPasswordBox(): void {
  const box = $id('selfChangePasswordBox');
  const chev = $id('selfPwdChevron');
  if (!box) return;
  const willOpen = box.classList.contains('hidden');
  box.classList.toggle('hidden', !willOpen);
  if (chev) {
    chev.className = willOpen ? 'fa-solid fa-chevron-up text-[10px]' : 'fa-solid fa-chevron-down text-[10px]';
  }
}

export function handleSelfChangePassword(): void {
  if (!isLoggedIn() || !appState.currentUser) return;
  const newPwd = getVal('selfNewPwdInput').trim();
  const confirmPwd = getVal('selfConfirmPwdInput').trim();
  if (!newPwd || newPwd.length < 4) {
    showToast('กรุณากำหนดรหัสผ่านใหม่อย่างน้อย 4 ตัวอักษรค่ะ', 'warning');
    return;
  }
  if (newPwd !== confirmPwd) {
    showToast('รหัสผ่านใหม่ทั้ง 2 ช่องไม่ตรงกัน กรุณาตรวจสอบอีกครั้งค่ะ', 'error');
    return;
  }
  const targetAcc = appState.userAccounts.find((u) => u.id === appState.currentUser?.id);
  if (targetAcc) {
    targetAcc.password = newPwd;
    appState.currentUser.password = newPwd;
    saveUserAccountsToStorage(targetAcc);
  }
  setVal('selfNewPwdInput', '');
  setVal('selfConfirmPwdInput', '');
  toggleSelfPasswordBox();
  showToast('เปลี่ยนรหัสผ่านส่วนตัวเรียบร้อยแล้ว', 'success');
}

export function restoreSavedUserSession(): void {
  try {
    ensureCoreSystemUsers();
    const savedId = localStorage.getItem('mhc8_saved_session_uid');
    if (!savedId) return;
    const matched = appState.userAccounts.find((u) => u.id === savedId);
    if (matched) {
      appState.currentUser = { ...matched };
      updateOperatorUIAndPermissions();
    }
  } catch {
    // Ignore storage access errors
  }
}

export function openLoginModal(): void {
  populateLoginDatalist();
  const loggedView = $id('loggedInSessionView');
  const formView = $id('loginFormView');

  if (isLoggedIn() && appState.currentUser) {
    if (loggedView) loggedView.classList.remove('hidden');
    if (formView) formView.classList.add('hidden');
    setText('sessionDisplayName', appState.currentUser.displayName);
    setText('sessionDisplayPos', appState.currentUser.position || 'บุคลากรศูนย์สุขภาพจิตที่ 8');

    const roleLabel = isSuperAdmin()
      ? 'ผู้ดูแลระบบหลัก (Super Admin)'
      : isVehicleAdmin()
        ? 'แอดมินยานพาหนะ (อนุมัติ/จัดรถ/แก้ไข-ลบได้ทั้งหมด)'
        : 'ผู้ใช้งานทั่วไป (ขอรถ/แก้ไขและลบของตนได้ก่อนอนุมัติ)';
    setText('sessionDisplayRoleBadge', roleLabel);

    const permSummary = isSuperAdmin()
      ? '• จัดการบัญชีผู้ใช้งาน รหัสผ่าน และกำหนดสิทธิ์ของบุคลากรทุกท่านได้\n• อนุมัติคำขอ จัดรถยนต์/คนขับ แก้ไข และลบรายการได้ทั้งหมด'
      : isVehicleAdmin()
        ? '• อนุมัติคำขอใช้รถ จัดรถยนต์ราชการ และสุ่ม/จัดพนักงานขับรถได้\n• แก้ไขข้อมูลและลบรายการจองคิวรถได้ทั้งหมด'
        : '• บันทึกขอใช้รถยนต์ราชการและพิมพ์ใบขอรถ (แบบ 3) ได้\n• แก้ไขรายละเอียดของตนเองได้ (ล็อคช่องรถและคนขับ) และลบได้เฉพาะก่อนอนุมัติ';
    const summaryEl = $id('sessionPermissionSummary');
    if (summaryEl) summaryEl.innerHTML = permSummary.replace(/\n/g, '<br>');

    const selfPwdBox = $id('selfChangePasswordBox');
    if (selfPwdBox) selfPwdBox.classList.add('hidden');

    const manageBtn = $id('sessionManageUsersBtn');
    if (manageBtn) manageBtn.classList.toggle('hidden', !isSuperAdmin());
  } else {
    if (loggedView) loggedView.classList.add('hidden');
    if (formView) formView.classList.remove('hidden');
    toggleLoginInputMode(false);
    setVal('loginPasswordInput', '');
  }
  openModal('loginModal');
}

export function handleLoginSubmit(e: Event): void {
  e.preventDefault();
  ensureCoreSystemUsers();

  const rawInput = (
    formStateFlags.isManualLoginInputMode
      ? getVal('loginUsernameInput')
      : getVal('loginUserSelect') || getVal('loginUsernameInput')
  ).trim();
  const password = getVal('loginPasswordInput').trim();
  if (!rawInput) {
    showToast('กรุณาเลือกรายชื่อบุคลากรหรือระบุ Username ก่อนเข้าสู่ระบบค่ะ', 'warning');
    return;
  }
  if (!password) {
    showToast('กรุณากรอกรหัสผ่านของท่านค่ะ', 'warning');
    return;
  }

  const matched = appState.userAccounts.find(
    (u) =>
      u.username.toLowerCase() === rawInput.toLowerCase() ||
      u.displayName === rawInput ||
      stripThaiPrefix(u.displayName) === stripThaiPrefix(rawInput)
  );

  if (!matched) {
    showToast('ไม่พบชื่อผู้ใช้งานนี้ในระบบ กรุณาตรวจสอบอีกครั้งค่ะ', 'error');
    return;
  }

  if (password !== matched.password) {
    showToast('รหัสผ่านไม่ถูกต้อง กรุณาลองใหม่อีกครั้งค่ะ', 'error');
    return;
  }

  appState.currentUser = { ...matched };
  formStateFlags.f4RecorderManualOverride = false;

  try {
    const rememberChk = $id('loginRememberChk') as HTMLInputElement | null;
    if (rememberChk && rememberChk.checked) {
      localStorage.setItem('mhc8_saved_session_uid', matched.id);
    } else {
      localStorage.removeItem('mhc8_saved_session_uid');
    }
  } catch {
    // Ignore storage errors
  }

  closeModal('loginModal');
  updateOperatorUIAndPermissions();
  dashboardHooks.renderDashboard();
  showToast(`เข้าสู่ระบบสำเร็จ: ${matched.displayName}`, 'success');
}

export function handleLogout(): void {
  appState.currentUser = null;
  try {
    localStorage.removeItem('mhc8_saved_session_uid');
  } catch {
    // Ignore storage errors
  }
  closeModal('loginModal');
  updateOperatorUIAndPermissions();
  dashboardHooks.renderDashboard();
  showToast('ออกจากระบบเรียบร้อยแล้ว', 'info');
}

export function updateOperatorUIAndPermissions(): void {
  const authBtn = $id('operatorAuthBtn');
  const avatarCircle = $id('operatorAvatarCircle');
  const roleBadge = $id('currentRoleBadge');
  const opDisplay = $id('currentOperatorDisplay');
  const superAdminBtn = $id('superAdminUsersBtn');
  const editAnnBtn = $id('editAnnouncementBtn');
  const loginBanner = $id('bookingLoginRequiredBanner');

  if (isLoggedIn() && appState.currentUser) {
    if (authBtn)
      authBtn.className =
        'flex items-center gap-2.5 bg-moph-50 hover:bg-moph-100/80 border border-moph-200 rounded-xl px-3 py-1.5 text-left transition shadow-sm';
    if (avatarCircle) {
      avatarCircle.className =
        'w-7 h-7 rounded-full bg-moph-600 text-white flex items-center justify-center text-xs shrink-0';
      avatarCircle.innerHTML = '<i class="fa-solid fa-user-check"></i>';
    }
    if (roleBadge) {
      roleBadge.textContent = isSuperAdmin()
        ? 'Super Admin'
        : isVehicleAdmin()
          ? 'แอดมินยานพาหนะ'
          : 'ผู้ใช้งานทั่วไป';
      roleBadge.className = 'px-1.5 py-0.5 text-[9px] font-bold rounded bg-moph-600 text-white leading-none';
    }
    if (opDisplay) {
      opDisplay.innerHTML = `${escapeHtmlAttr(appState.currentUser.displayName)} <i class="fa-solid fa-chevron-down text-[10px] text-moph-700 ml-0.5"></i>`;
    }
    if (superAdminBtn) superAdminBtn.classList.toggle('hidden', !isSuperAdmin());
    if (editAnnBtn) editAnnBtn.classList.toggle('hidden', !isVehicleAdmin());
    if (loginBanner) loginBanner.classList.add('hidden');
  } else {
    if (authBtn)
      authBtn.className =
        'flex items-center gap-2.5 bg-amber-50 hover:bg-amber-100/80 border border-amber-200 rounded-xl px-3 py-1.5 text-left transition shadow-sm';
    if (avatarCircle) {
      avatarCircle.className =
        'w-7 h-7 rounded-full bg-slate-500 text-white flex items-center justify-center text-xs shrink-0';
      avatarCircle.innerHTML = '<i class="fa-solid fa-lock"></i>';
    }
    if (roleBadge) {
      roleBadge.textContent = 'ยังไม่เข้าสู่ระบบ';
      roleBadge.className =
        'px-1.5 py-0.5 text-[9px] font-bold rounded bg-white text-slate-700 border border-amber-200 leading-none';
    }
    if (opDisplay) {
      opDisplay.innerHTML = `คลิกเพื่อเข้าสู่ระบบ <i class="fa-solid fa-right-to-bracket text-xs text-accent-600 ml-0.5"></i>`;
    }
    if (superAdminBtn) superAdminBtn.classList.add('hidden');
    if (editAnnBtn) editAnnBtn.classList.add('hidden');
    if (loginBanner) loginBanner.classList.remove('hidden');
  }

  const canManageFleet = isVehicleAdmin();
  const vehicleEl = $id('reqVehicleInput') as HTMLSelectElement | null;
  const driverEl = $id('reqDriverInput') as HTMLSelectElement | null;
  const statusEl = $id('reqStatusInput') as HTMLSelectElement | null;
  const randomBtn = $id('btnRandomDriverForm');
  const reqSelectEl = $id('reqStaffSelect') as HTMLSelectElement | null;

  if (vehicleEl) vehicleEl.disabled = !canManageFleet;
  if (driverEl) driverEl.disabled = !canManageFleet;
  if (statusEl) statusEl.disabled = !canManageFleet;
  if (randomBtn) randomBtn.classList.toggle('hidden', !canManageFleet);

  const vHint = $id('vehicleLockHint');
  const dHint = $id('driverLockHint');
  const aHint = $id('approvalLockHint');
  const rHint = $id('requesterLockHint');
  if (vHint) vHint.classList.toggle('hidden', canManageFleet);
  if (dHint) dHint.classList.toggle('hidden', canManageFleet);
  if (aHint) aHint.classList.toggle('hidden', canManageFleet);

  if (isLoggedIn() && appState.currentUser && !canManageFleet && reqSelectEl) {
    const matchedOpt = Array.from(reqSelectEl.options).find(
      (opt) => stripThaiPrefix(opt.value) === stripThaiPrefix(appState.currentUser!.displayName)
    );
    if (matchedOpt) {
      reqSelectEl.value = matchedOpt.value;
      setVal('reqPositionInput', lookupStaffPosition(matchedOpt.value));
      reqSelectEl.disabled = true;
      if (rHint) rHint.classList.remove('hidden');
    } else {
      reqSelectEl.disabled = false;
      if (rHint) rHint.classList.add('hidden');
    }
  } else if (reqSelectEl) {
    reqSelectEl.disabled = false;
    if (rHint) rHint.classList.add('hidden');
  }
}

export function openUserManagementModal(): void {
  if (!isSuperAdmin()) {
    showToast('เฉพาะผู้ดูแลระบบหลัก (dmhmhc08) เท่านั้นที่สามารถจัดการยูสเซอร์ได้ค่ะ', 'error');
    return;
  }
  renderUserAccountsTable();
  openModal('userManagementModal');
}

export function renderUserAccountsTable(): void {
  const tbody = $id('userAccountsTableBody');
  if (!tbody) return;
  tbody.innerHTML = appState.userAccounts
    .map(
      (u, idx) => `
    <tr class="hover:bg-slate-50">
      <td class="py-2 px-2.5">
        <div class="font-bold text-slate-800">${escapeHtmlAttr(u.displayName)}</div>
        <div class="text-[11px] text-slate-500">${escapeHtmlAttr(u.position || '')}</div>
      </td>
      <td class="py-2 px-2.5 font-mono font-semibold text-slate-700">${escapeHtmlAttr(u.username)}</td>
      <td class="py-2 px-2.5">
        <input type="text" id="usrPwd_${idx}" value="${escapeHtmlAttr(u.password)}"
          class="w-28 rounded border border-slate-300 px-2 py-1 text-xs font-mono bg-white">
      </td>
      <td class="py-2 px-2.5">
        <select id="usrRole_${idx}" ${u.isSystemRoot ? 'disabled' : ''}
          class="rounded border border-slate-300 px-2 py-1 text-xs bg-white">
          <option value="user" ${u.role === 'user' ? 'selected' : ''}>ยูสเซอร์ธรรมดา</option>
          <option value="vehicle_admin" ${u.role === 'vehicle_admin' ? 'selected' : ''}>แอดมินยานพาหนะ</option>
          <option value="super_admin" ${u.role === 'super_admin' ? 'selected' : ''}>แอดมินหลัก (Super Admin)</option>
        </select>
      </td>
      <td class="py-2 px-2.5 text-center space-x-1 whitespace-nowrap">
        <button type="button" onclick="saveUserAccountRow(${idx})" class="px-2.5 py-1 rounded bg-moph-600 hover:bg-moph-700 text-white text-[11px] font-semibold">
          บันทึก
        </button>
        ${
          u.isSystemRoot
            ? '<span class="text-[10px] text-slate-400 px-1">บัญชีหลัก</span>'
            : `
          <button type="button" onclick="deleteUserAccountRow(${idx})" class="px-2 py-1 rounded bg-rose-50 hover:bg-rose-100 text-rose-600 text-[11px] font-semibold">
            ลบ
          </button>
        `
        }
      </td>
    </tr>
  `
    )
    .join('');
}

export function saveUserAccountRow(idx: number): void {
  const u = appState.userAccounts[idx];
  if (!u) return;
  const newPwd = getVal(`usrPwd_${idx}`).trim();
  const newRole = getVal(`usrRole_${idx}`);
  if (newPwd) u.password = newPwd;
  if (!u.isSystemRoot && newRole) u.role = newRole;
  saveUserAccountsToStorage(u);
  populateLoginDatalist();
  showToast(`บันทึกข้อมูลบัญชี "${u.username}" เรียบร้อยแล้ว`, 'success');
}

export function deleteUserAccountRow(idx: number): void {
  const u = appState.userAccounts[idx];
  if (!u || u.isSystemRoot) return;
  appState.userAccounts.splice(idx, 1);
  if (window.CloudDB) window.CloudDB.deleteUserAccount(u.id);
  renderUserAccountsTable();
  populateLoginDatalist();
  showToast(`ลบบัญชี "${u.username}" แล้ว`, 'info');
}

export function addNewUserAccount(e: Event): void {
  e.preventDefault();
  const displayName = getVal('newUsrDisplayName').trim();
  const username = getVal('newUsrUsername').trim().toLowerCase();
  const password = getVal('newUsrPassword').trim();
  const role = getVal('newUsrRole');
  if (!displayName || !username || !password) return;

  if (appState.userAccounts.some((u) => u.username.toLowerCase() === username)) {
    showToast('Username นี้มีอยู่ในระบบแล้ว กรุณาใช้ชื่ออื่นค่ะ', 'error');
    return;
  }

  const createdAcc: UserAccount = {
    id: 'usr_' + Date.now(),
    username,
    password,
    displayName,
    position: lookupStaffPosition(displayName) || 'บุคลากรศูนย์สุขภาพจิตที่ 8',
    role,
    isSystemRoot: false,
  };
  appState.userAccounts.push(createdAcc);
  saveUserAccountsToStorage(createdAcc);
  renderUserAccountsTable();
  populateLoginDatalist();

  setVal('newUsrDisplayName', '');
  setVal('newUsrUsername', '');
  setVal('newUsrPassword', '');
  showToast(`เพิ่มบัญชี "${username}" สำเร็จแล้ว`, 'success');
}

export function initInMemoryDefaults(): void {
  ensureCoreSystemUsers();
  ensureDefaultOfficials();
  restoreSavedUserSession();
  renderAnnouncementUI();
  dashboardHooks.populateStaffDropdowns();
  populateOfficialDropdowns();
  populateLoginDatalist();
  dashboardHooks.renderDashboard();
}

// =========================================================================
// 3. APPROVAL DISPATCH, BALANCED DRIVER RANDOMIZER & NOTIFICATIONS
// =========================================================================
export function normalizeBookingTimeStr(raw: string | undefined, fallback: string): string {
  const clean = String(raw || '')
    .replace(/\s*น\.?/g, '')
    .trim();
  const m = clean.match(/^(\d{1,2})[:.](\d{2})$/);
  if (!m) return fallback;
  const hh = Math.min(23, Math.max(0, parseInt(m[1], 10)));
  const mm = Math.min(59, Math.max(0, parseInt(m[2], 10)));
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function parseBookingDateTimeRange(
  b: Pick<BookingRecord, 'startDate' | 'endDate' | 'startTime' | 'endTime'>
): { startMs: number; endMs: number } | null {
  const sDate = String(b.startDate || '').split('T')[0];
  const eDate = String(b.endDate || sDate).split('T')[0];
  const sTime = normalizeBookingTimeStr(b.startTime, '00:00');
  const eTime = normalizeBookingTimeStr(b.endTime, '23:59');

  const startMs = new Date(`${sDate}T${sTime}:00`).getTime();
  let endMs = new Date(`${eDate}T${eTime}:00`).getTime();
  if (isNaN(startMs)) return null;
  if (isNaN(endMs) || endMs <= startMs) {
    endMs = startMs + 60000;
  }
  return { startMs, endMs };
}

export function findBookingScheduleConflicts(
  targetBooking: Pick<BookingRecord, 'startDate' | 'endDate' | 'startTime' | 'endTime' | 'vehicle' | 'driver'>,
  excludeBookingId = ''
): ConflictItem[] {
  const targetRange = parseBookingDateTimeRange(targetBooking);
  if (!targetRange) return [];

  const results: ConflictItem[] = [];
  appState.bookings.forEach((other) => {
    if (!other || other.id === excludeBookingId || other.status === 'rejected') return;
    const otherRange = parseBookingDateTimeRange(other);
    if (!otherRange) return;

    const isTimeOverlapping = targetRange.startMs < otherRange.endMs && targetRange.endMs > otherRange.startMs;
    if (!isTimeOverlapping) return;

    const sameVehicle = Boolean(targetBooking.vehicle && other.vehicle === targetBooking.vehicle);
    const sameDriver = Boolean(targetBooking.driver && other.driver === targetBooking.driver);
    if (!sameVehicle && !sameDriver) return;

    const conflictTypeLabel =
      sameVehicle && sameDriver ? 'รถและคนขับซ้ำ' : sameVehicle ? 'รถซ้ำ' : 'คนขับรถซ้ำ';

    results.push({
      booking: other,
      sameVehicle,
      sameDriver,
      conflictTypeLabel,
    });
  });
  return results;
}

export function buildConflictSummaryText(conflicts: ConflictItem[]): string {
  if (!Array.isArray(conflicts) || conflicts.length === 0) return '';
  const hasVeh = conflicts.some((c) => c.sameVehicle);
  const hasDrv = conflicts.some((c) => c.sameDriver);
  const typeHead = hasVeh && hasDrv ? 'รถและคนขับซ้ำ' : hasVeh ? 'รถซ้ำ' : 'คนขับซ้ำ';
  const details = conflicts
    .map((c) => {
      const o = c.booking;
      return `${o.location} (${formatTimeThai(o.startTime)}-${formatTimeThai(o.endTime)} น.)`;
    })
    .join(', ');
  return `${typeHead} กับคิว: ${details}`;
}

export function getMonthlyDriverTripCounts(month: number, year: number): Record<string, number> {
  const counts: Record<string, number> = {};
  LOCKED_DRIVERS.forEach((d) => {
    counts[d.name] = 0;
  });

  appState.bookings.forEach((b) => {
    if (b.status === 'rejected') return;
    const dObj = new Date(b.startDate);
    if (!isNaN(dObj.getTime()) && dObj.getMonth() === month && dObj.getFullYear() === year) {
      if (counts[b.driver] !== undefined) {
        counts[b.driver] += 1;
      }
    }
  });
  return counts;
}

export function pickBalancedRandomDriver(
  targetDateStr: string,
  targetStartTime = '08:30',
  targetEndDateStr = '',
  targetEndTime = '16:30',
  excludeBookingId = ''
): { driverName: string; counts: Record<string, number>; minTrips: number } {
  const dObj = targetDateStr ? new Date(targetDateStr) : new Date(appState.currentYear, appState.currentMonth, 1);
  const m = !isNaN(dObj.getTime()) ? dObj.getMonth() : appState.currentMonth;
  const y = !isNaN(dObj.getTime()) ? dObj.getFullYear() : appState.currentYear;

  const counts = getMonthlyDriverTripCounts(m, y);
  // ยกเว้น นายปฏิพัทธ์ สอนสุภาพ จากการสุ่มอัตโนมัติ (เฉพาะกรณีสุ่ม)
  const eligibleDrivers = LOCKED_DRIVERS.filter((d) => d.name !== 'นายปฏิพัทธ์ สอนสุภาพ');

  let candidatePool = eligibleDrivers;
  if (targetDateStr) {
    const freeDrivers = eligibleDrivers.filter((d) => {
      const testConflicts = findBookingScheduleConflicts(
        {
          startDate: targetDateStr,
          startTime: targetStartTime,
          endDate: targetEndDateStr || targetDateStr,
          endTime: targetEndTime,
          vehicle: '',
          driver: d.name,
        },
        excludeBookingId
      );
      return testConflicts.length === 0;
    });
    if (freeDrivers.length > 0) {
      candidatePool = freeDrivers;
    }
  }

  let minTrips = Infinity;
  candidatePool.forEach((d) => {
    const c = counts[d.name] || 0;
    if (c < minTrips) minTrips = c;
  });

  const lowestPool = candidatePool.filter((d) => (counts[d.name] || 0) === minTrips);
  const chosen = lowestPool[Math.floor(Math.random() * lowestPool.length)];
  return {
    driverName: chosen.name,
    counts,
    minTrips,
  };
}

export function assignBalancedRandomDriverToForm(): void {
  const startDate = getVal('reqStartDateInput');
  const startTime = getVal('reqStartTimeInput') || '08:30';
  const endDate = getVal('reqEndDateInput') || startDate;
  const endTime = getVal('reqEndTimeInput') || '16:30';
  const editId = getVal('editBookingId');
  const res = pickBalancedRandomDriver(startDate, startTime, endDate, endTime, editId);
  setVal('reqDriverInput', res.driverName);
  showToast(
    `สุ่มคนขับแบบเฉลี่ยรอบ: "${res.driverName}" (ธีราวัฒน์ ${res.counts['นายธีราวัฒน์ อาสนะ'] || 0} รอบ / อัศวเทวินทร์ ${res.counts['นายอัศวเทวินทร์ ไพบูลย์'] || 0} รอบ — ยกเว้น นายปฏิพัทธ์)`,
    'info'
  );
}

export function checkApprovalModalLiveConflict(notifyImmediately = false): ConflictItem[] {
  const id = getVal('appModalBookingId');
  const b = appState.bookings.find((item) => item.id === id);
  const warnBox = $id('appModalConflictWarningBox');
  const detailsEl = $id('appModalConflictDetails');
  const confirmChk = $id('appModalConfirmDuplicateChk') as HTMLInputElement | null;
  if (!b || !warnBox || !detailsEl) return [];

  const testCandidate = {
    ...b,
    vehicle: getVal('appModalVehicleSelect'),
    driver: getVal('appModalDriverSelect'),
  };
  const conflicts = findBookingScheduleConflicts(testCandidate, b.id);

  if (conflicts.length === 0) {
    warnBox.classList.add('hidden');
    if (confirmChk) confirmChk.checked = false;
    return [];
  }

  const hasVeh = conflicts.some((c) => c.sameVehicle);
  const hasDrv = conflicts.some((c) => c.sameDriver);
  const specificHead =
    hasVeh && hasDrv
      ? 'รถซ้ำ และ พนักงานขับรถซ้ำ ในวันและเวลาเดียวกัน!'
      : hasVeh
        ? 'รถยนต์ซ้ำ ในวันและเวลาเดียวกัน!'
        : 'พนักงานขับรถซ้ำ ในวันและเวลาเดียวกัน!';
  setText('appModalConflictHeaderText', `แจ้งเตือนซ้ำทันที: พบ${specificHead}`);

  warnBox.classList.remove('hidden');
  if (confirmChk) {
    confirmChk.checked = b.status === 'approved' && Boolean(b.isConflictConfirmed);
  }
  detailsEl.innerHTML = conflicts
    .map((c) => {
      const o = c.booking;
      return `
      <div class="p-2 bg-white rounded-lg border border-rose-200 leading-snug">
        <div class="font-bold text-rose-700">[${escapeHtmlAttr(c.conflictTypeLabel)}] ${escapeHtmlAttr(o.location)}</div>
        <div class="text-slate-700">วัน-เวลา: ${formatThaiDateShort(o.startDate)} (${formatTimeThai(o.startTime)}-${formatTimeThai(o.endTime)} น.) • ผู้ขอ: ${escapeHtmlAttr(o.requester)}</div>
        <div class="text-slate-600">รถ: ${escapeHtmlAttr(o.vehicle)} • พขร.: ${escapeHtmlAttr(o.driver)}</div>
      </div>
    `;
    })
    .join('');

  if (notifyImmediately) {
    playNotificationChime();
    showToast(`แจ้งเตือนผู้อนุมัติ: พบ${specificHead} (${buildConflictSummaryText(conflicts)})`, 'error');
  }

  return conflicts;
}

export function openApprovalModal(bookingId: string): void {
  if (!isLoggedIn() || !appState.currentUser) {
    showToast('กรุณาเข้าสู่ระบบก่อนพิจารณาอนุมัติและจัดรถยนต์ราชการค่ะ', 'warning');
    openLoginModal();
    return;
  }
  if (!canApproveVehicles()) {
    showToast('เฉพาะผู้มีสิทธิ์อนุญาต/แอดมินยานพาหนะเท่านั้นที่สามารถกดอนุมัติและจัดรถได้ค่ะ', 'error');
    return;
  }

  const b = appState.bookings.find((item) => item.id === bookingId);
  if (!b) return;

  setVal('appModalBookingId', b.id);
  const summaryEl = $id('appModalSummaryBox');
  if (summaryEl) {
    summaryEl.innerHTML = `
      <div class="flex items-center justify-between border-b border-slate-200 pb-1.5">
        <span class="font-heading font-bold text-slate-800">ผู้ขอใช้รถ: ${escapeHtmlAttr(b.requester)}</span>
        <span class="px-2 py-0.5 rounded-full text-[11px] font-bold ${b.status === 'approved' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'}">
          ${b.status === 'approved' ? 'อนุมัติแล้ว' : 'รออนุมัติ'}
        </span>
      </div>
      <div><strong>สถานที่ไปราชการ:</strong> ${escapeHtmlAttr(b.location)}</div>
      <div><strong>ภารกิจ/โครงการ:</strong> ${escapeHtmlAttr(b.purpose)} (ผู้โดยสาร ${b.passengers || 1} คน)</div>
      <div><strong>วัน-เวลาเดินทาง:</strong> ${formatThaiDateFull(b.startDate)} (${formatTimeThai(b.startTime)} น.) ถึง ${formatThaiDateFull(b.endDate)} (${formatTimeThai(b.endTime)} น.)</div>
    `;
  }

  setVal('appModalVehicleSelect', b.vehicle || LOCKED_VEHICLES[0].name);

  const drvSelect = $id('appModalDriverSelect') as HTMLSelectElement | null;
  if (drvSelect) {
    drvSelect.innerHTML = LOCKED_DRIVERS.map(
      (d, i) =>
        `<option value="${escapeHtmlAttr(d.name)}">${i + 1}. ${escapeHtmlAttr(d.name)}${d.name === 'นายปฏิพัทธ์ สอนสุภาพ' ? ' (เลือกเองได้ / ไม่ร่วมสุ่ม)' : ''}</option>`
    ).join('');
    drvSelect.value = b.driver || LOCKED_DRIVERS[0].name;
  }

  const dObj = new Date(b.startDate);
  const m = !isNaN(dObj.getTime()) ? dObj.getMonth() : appState.currentMonth;
  const y = !isNaN(dObj.getTime()) ? dObj.getFullYear() : appState.currentYear;
  const counts = getMonthlyDriverTripCounts(m, y);
  const statsEl = $id('appModalDriverBalanceStats');
  if (statsEl) {
    statsEl.innerHTML = LOCKED_DRIVERS.map(
      (d) => `
      <div class="bg-white border border-indigo-100 rounded-xl p-2 text-center">
        <div class="font-semibold text-slate-700 truncate">${escapeHtmlAttr(d.name.replace(/^นาย/, ''))}</div>
        <div class="font-heading font-bold text-indigo-700 text-sm">${counts[d.name] || 0} รอบ</div>
        <div class="text-[10px] text-slate-400">${d.name === 'นายปฏิพัทธ์ สอนสุภาพ' ? 'ยกเว้นสุ่ม' : 'ร่วมเฉลี่ยรอบ'}</div>
      </div>
    `
    ).join('');
  }

  const resBanner = $id('appModalRandomResultBanner');
  if (resBanner) resBanner.classList.add('hidden');

  populateOfficialDropdowns();
  const officialSel = $id('appModalOfficialSelect') as HTMLSelectElement | null;
  if (officialSel) {
    if (b.approvedBy && getOfficialByName(b.approvedBy)) {
      officialSel.value = b.approvedBy;
    } else if (getOfficialByName(appState.currentUser.displayName)) {
      officialSel.value = appState.currentUser.displayName;
    } else {
      officialSel.value = appState.authorizedOfficials[0]?.name || 'นางสาวมัณฑิกา ประชากิจ';
    }
  }
  const actingChk = $id('appModalActingChk') as HTMLInputElement | null;
  if (actingChk) actingChk.checked = Boolean(b.actingDirector);
  toggleAppModalActingVisibility();
  checkApprovalModalLiveConflict(true);

  openModal('approvalDispatchModal');
}

export function runBalancedDriverRandomizerInModal(): void {
  const id = getVal('appModalBookingId');
  const b = appState.bookings.find((item) => item.id === id);
  const res = b
    ? pickBalancedRandomDriver(b.startDate, b.startTime, b.endDate, b.endTime, b.id)
    : pickBalancedRandomDriver('');
  setVal('appModalDriverSelect', res.driverName);
  checkApprovalModalLiveConflict(true);

  const resBanner = $id('appModalRandomResultBanner');
  if (resBanner) {
    resBanner.classList.remove('hidden');
    resBanner.innerHTML = `
      <i class="fa-solid fa-wand-magic-sparkles text-indigo-600"></i>
      ระบบสุ่มและเฉลี่ยรอบขับให้ <strong>${escapeHtmlAttr(res.driverName)}</strong>
      (สถิติเดือนนี้: นายธีราวัฒน์ ${res.counts['นายธีราวัฒน์ อาสนะ'] || 0} รอบ, นายอัศวเทวินทร์ ${res.counts['นายอัศวเทวินทร์ ไพบูลย์'] || 0} รอบ • ยกเว้น นายปฏิพัทธ์ สอนสุภาพ)
    `;
  }
}

export function clearRandomizerHint(): void {
  const resBanner = $id('appModalRandomResultBanner');
  if (resBanner) resBanner.classList.add('hidden');
}

export function toggleAppModalActingVisibility(): void {
  const official = getVal('appModalOfficialSelect');
  const box = $id('appModalActingBox');
  if (box) {
    box.classList.toggle('hidden', !canOfficialActForDirector(official));
  }
}

export function confirmApproveAndDispatch(): void {
  const id = getVal('appModalBookingId');
  const b = appState.bookings.find((item) => item.id === id);
  if (!b) return;

  const conflicts = checkApprovalModalLiveConflict();
  const confirmChk = $id('appModalConfirmDuplicateChk') as HTMLInputElement | null;
  if (conflicts.length > 0 && (!confirmChk || !confirmChk.checked)) {
    playNotificationChime();
    showToast(
      'แจ้งเตือนผู้อนุมัติและผู้จัดรถ: พบรถหรือคนขับซ้ำในวันและเวลานี้ กรุณาเปลี่ยนรถ/คนขับ หรือติ๊กยืนยันที่จะให้ซ้ำด้านบนค่ะ',
      'error'
    );
    return;
  }

  b.vehicle = getVal('appModalVehicleSelect');
  b.driver = getVal('appModalDriverSelect');
  b.approvedBy = getVal('appModalOfficialSelect');
  const actingChk = $id('appModalActingChk') as HTMLInputElement | null;
  b.actingDirector = Boolean(actingChk && actingChk.checked);
  b.status = 'approved';
  b.approvedAt = new Date().toISOString();

  if (conflicts.length > 0) {
    b.isConflictConfirmed = true;
    b.conflictNote = buildConflictSummaryText(conflicts);
  } else {
    b.isConflictConfirmed = false;
    b.conflictNote = '';
  }

  persistBookings(b);
  closeModal('approvalDispatchModal');
  dashboardHooks.renderDashboard();
  playNotificationChime();
  showToast(`อนุมัติและจัดรถให้ "${b.requester}" เรียบร้อยแล้ว`, 'success');
  triggerBookingTelegramNotification(b, b.isConflictConfirmed ? 'conflict_confirmed' : 'approve');
}

export function rejectBookingFromModal(): void {
  const id = getVal('appModalBookingId');
  const b = appState.bookings.find((item) => item.id === id);
  if (!b) return;

  b.status = 'rejected';
  b.isConflictConfirmed = false;
  b.conflictNote = '';
  b.approvedBy = getVal('appModalOfficialSelect');
  persistBookings(b);
  closeModal('approvalDispatchModal');
  dashboardHooks.renderDashboard();
  showToast(`บันทึกสถานะ "ไม่อนุมัติคำขอ" ของ ${b.requester} เรียบร้อยแล้ว`, 'info');
}

export function openFirstPendingApproval(): void {
  const firstPending = appState.bookings.find((b) => b.status === 'pending');
  if (!firstPending) {
    showToast('ไม่มีรายการขอใช้รถที่รออนุมัติในขณะนี้', 'info');
    return;
  }
  openApprovalModal(firstPending.id);
}

export function toggleNotificationDrawer(forceState?: boolean): void {
  const panel = $id('notifDropdownPanel');
  if (!panel) return;
  const shouldOpen = typeof forceState === 'boolean' ? forceState : panel.classList.contains('hidden');
  if (!shouldOpen) {
    panel.classList.add('hidden');
    return;
  }
  if (!isLoggedIn()) {
    showToast('กรุณาเข้าสู่ระบบก่อนดูการแจ้งเตือนคำขอใช้รถค่ะ', 'warning');
    openLoginModal();
    return;
  }

  const listEl = $id('notifDropdownList');
  const pendingList = appState.bookings
    .filter((b) => b.status === 'pending')
    .sort((a, b) => new Date(a.createdAt || a.startDate).getTime() - new Date(b.createdAt || b.startDate).getTime());

  if (listEl) {
    if (pendingList.length === 0) {
      listEl.innerHTML = `
        <div class="p-5 text-center text-slate-400">
          <i class="fa-regular fa-bell-slash text-xl mb-1 block"></i>
          ไม่มีรายการขอใช้รถที่รออนุมัติในขณะนี้
        </div>
      `;
    } else {
      listEl.innerHTML = pendingList
        .map(
          (b) => `
        <div onclick="toggleNotificationDrawer(false); openApprovalModal('${escapeHtmlAttr(b.id)}');"
          class="p-3 hover:bg-amber-50/70 cursor-pointer transition space-y-1">
          <div class="flex items-center justify-between gap-2">
            <span class="font-heading font-bold text-slate-800 truncate">${escapeHtmlAttr(b.location)}</span>
            <span class="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold shrink-0">รออนุมัติ</span>
          </div>
          <div class="text-slate-600 truncate">${escapeHtmlAttr(b.purpose)}</div>
          <div class="text-[11px] text-slate-500 flex items-center justify-between">
            <span>ผู้ขอ: ${escapeHtmlAttr(b.requester)}</span>
            <span>${formatThaiDateShort(b.startDate)}</span>
          </div>
        </div>
      `
        )
        .join('');
    }
  }
  panel.classList.remove('hidden');
}

// =========================================================================
// 4. ANNOUNCEMENT BOARD & TELEGRAM BOT NOTIFICATIONS
// =========================================================================
export function renderAnnouncementUI(): void {
  const ann = appState.announcement;
  setText('annTitleDisplay', ann.title || 'ประกาศจากงานยานพาหนะ');
  setText('annBodyDisplay', ann.body || '');
  setText('annUpdatedBy', `อัปเดตโดย: ${ann.updatedBy || 'งานยานพาหนะ ศูนย์สุขภาพจิตที่ 8'}`);
  setText('annUpdatedAt', ann.updatedAt || '-');

  const badge = $id('annStatusBadge');
  if (badge) {
    badge.textContent = ann.active ? 'เปิดแจ้งเตือนอัปเดต' : 'ปิดป็อปอัพอัตโนมัติ';
    badge.className = ann.active
      ? 'shrink-0 px-2 py-0.5 text-[11px] font-semibold rounded-full bg-emerald-100 text-emerald-700'
      : 'shrink-0 px-2 py-0.5 text-[11px] font-semibold rounded-full bg-slate-100 text-slate-600';
  }

  const imgWrap = $id('annImageWrapper');
  const imgEl = $id('annImageDisplay') as HTMLImageElement | null;
  if (ann.image && imgWrap && imgEl) {
    imgEl.src = ann.image;
    imgWrap.classList.remove('hidden');
  } else if (imgWrap) {
    imgWrap.classList.add('hidden');
    if (imgEl) imgEl.removeAttribute('src');
  }
}

export function syncAnnouncementPopupContent(): void {
  const ann = appState.announcement;
  setText('popupAnnTitle', ann.title || 'ประกาศจากงานยานพาหนะ');
  setText('popupAnnBody', ann.body || '');
  setText('popupAnnMeta', `อัปเดตโดย: ${ann.updatedBy || 'งานยานพาหนะ'} • ${ann.updatedAt || ''}`);
  const imgWrap = $id('popupAnnImageWrapper');
  const imgEl = $id('popupAnnImage') as HTMLImageElement | null;
  if (ann.image && imgWrap && imgEl) {
    imgEl.src = ann.image;
    imgWrap.classList.remove('hidden');
  } else if (imgWrap) {
    imgWrap.classList.add('hidden');
    if (imgEl) imgEl.removeAttribute('src');
  }
}

export const announcementPopupSession = {
  shownSig: '',
  dismissedSig: '',
};

export function openAnnouncementPopup(): void {
  syncAnnouncementPopupContent();
  announcementPopupSession.shownSig = getAnnouncementSignature(appState.announcement);
  openModal('announcementPopupModal');
}

export function getAnnouncementSignature(ann: AppState['announcement'] | null): string {
  if (!ann) return '';
  return `${ann.title || ''}|${ann.body || ''}|${ann.updatedAt || ''}|${ann.updatedTimestamp || ''}`;
}

export function hasAcknowledgedCurrentAnnouncement(): boolean {
  const sig = getAnnouncementSignature(appState.announcement);
  return Boolean(sig && announcementPopupSession.dismissedSig === sig);
}

export function acknowledgeAnnouncementPopup(): void {
  const sig = getAnnouncementSignature(appState.announcement);
  if (sig) {
    announcementPopupSession.dismissedSig = sig;
  }
  closeModal('announcementPopupModal');
}

export function openEditAnnouncementModal(): void {
  if (!isLoggedIn()) {
    showToast('กรุณาเข้าสู่ระบบด้วยบัญชีแอดมินหรือผู้ดูแลระบบก่อนแก้ไขประกาศค่ะ', 'warning');
    openLoginModal();
    return;
  }
  if (!isVehicleAdmin()) {
    showToast('เฉพาะระดับแอดมินหรือผู้ดูแลระบบเท่านั้นที่สามารถแก้ไขประกาศได้ค่ะ', 'error');
    return;
  }
  const ann = appState.announcement;
  setVal('editAnnTitleInput', ann.title || '');
  setVal('editAnnBodyInput', ann.body || '');
  appState.tempAnnImage = ann.image || '';
  const actChk = $id('editAnnActiveInput') as HTMLInputElement | null;
  if (actChk) actChk.checked = Boolean(ann.active);

  const statusEl = $id('editAnnImageStatus');
  if (statusEl) {
    statusEl.textContent = '';
    statusEl.classList.add('hidden');
  }

  const prevWrap = $id('editAnnPreviewWrapper');
  const prevImg = $id('editAnnPreviewImg') as HTMLImageElement | null;
  if (ann.image && prevWrap && prevImg) {
    prevImg.src = ann.image;
    prevWrap.classList.remove('hidden');
  } else if (prevWrap) {
    prevWrap.classList.add('hidden');
  }
  openModal('editAnnouncementModal');
}

export function compressImageFileToDataUrl(file: File, maxDimension = 1280, maxChars = 680000): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('ไม่สามารถอ่านไฟล์รูปภาพได้'));
    reader.onload = (ev) => {
      const img = new Image();
      img.onerror = () => reject(new Error('รูปแบบไฟล์รูปภาพไม่ถูกต้อง'));
      img.onload = () => {
        let width = img.naturalWidth || img.width;
        let height = img.naturalHeight || img.height;

        if (width > maxDimension || height > maxDimension) {
          const ratio = Math.min(maxDimension / width, maxDimension / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('ไม่สามารถประมวลผลรูปภาพได้'));
          return;
        }
        let quality = 0.82;
        let dataUrl = '';

        for (let attempt = 0; attempt < 6; attempt++) {
          canvas.width = width;
          canvas.height = height;
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);
          dataUrl = canvas.toDataURL('image/jpeg', quality);

          if (dataUrl.length <= maxChars) {
            break;
          }
          quality = Math.max(0.45, quality - 0.12);
          width = Math.round(width * 0.82);
          height = Math.round(height * 0.82);
        }

        if (dataUrl.length > 900000) {
          reject(new Error('ไฟล์รูปภาพมีขนาดใหญ่เกินไป กรุณาเลือกรูปที่เล็กลงค่ะ'));
        } else {
          resolve(dataUrl);
        }
      };
      img.src = String(ev.target?.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export async function handleAnnouncementImageUpload(e: Event): Promise<void> {
  const input = e.target as HTMLInputElement;
  const file = input.files && input.files[0];
  if (!file) return;

  const statusEl = $id('editAnnImageStatus');
  const submitBtn = $id('saveAnnSubmitBtn') as HTMLButtonElement | null;
  if (statusEl) {
    statusEl.textContent = 'กำลังปรับขนาดรูปภาพให้เหมาะสมสำหรับบันทึกออนไลน์...';
    statusEl.className = 'text-[11px] text-amber-600 font-medium mt-1';
    statusEl.classList.remove('hidden');
  }
  if (submitBtn) submitBtn.disabled = true;

  try {
    const compressedDataUrl = await compressImageFileToDataUrl(file);
    appState.tempAnnImage = compressedDataUrl;

    const prevWrap = $id('editAnnPreviewWrapper');
    const prevImg = $id('editAnnPreviewImg') as HTMLImageElement | null;
    if (prevImg) prevImg.src = compressedDataUrl;
    if (prevWrap) prevWrap.classList.remove('hidden');

    const sizeKb = Math.round((compressedDataUrl.length * 3) / 4 / 1024);
    if (statusEl) {
      statusEl.textContent = `พร้อมบันทึก (ปรับขนาดรูปภาพเรียบร้อย: ~${sizeKb} KB)`;
      statusEl.className = 'text-[11px] text-moph-700 font-medium mt-1';
    }
  } catch (err: any) {
    console.error('Image compression error:', err);
    setVal('editAnnFileInput', '');
    if (statusEl) {
      statusEl.textContent = err?.message || 'ไม่สามารถอัปโหลดรูปภาพนี้ได้';
      statusEl.className = 'text-[11px] text-rose-600 font-medium mt-1';
    }
    showToast(err?.message || 'ไม่สามารถอัปโหลดรูปภาพนี้ได้', 'error');
  } finally {
    if (submitBtn) submitBtn.disabled = false;
  }
}

export function removeAnnouncementImage(): void {
  appState.tempAnnImage = '';
  const prevWrap = $id('editAnnPreviewWrapper');
  if (prevWrap) prevWrap.classList.add('hidden');
  const statusEl = $id('editAnnImageStatus');
  if (statusEl) {
    statusEl.textContent = '';
    statusEl.classList.add('hidden');
  }
  setVal('editAnnFileInput', '');
}

export async function saveAnnouncement(e: Event): Promise<void> {
  e.preventDefault();
  if (!isLoggedIn()) {
    showToast('กรุณาเข้าสู่ระบบด้วยบัญชีแอดมินหรือผู้ดูแลระบบก่อนบันทึกประกาศค่ะ', 'warning');
    openLoginModal();
    return;
  }
  if (!isVehicleAdmin()) {
    showToast('เฉพาะระดับแอดมินหรือผู้ดูแลระบบเท่านั้นที่สามารถแก้ไขประกาศได้ค่ะ', 'error');
    return;
  }
  const submitBtn = $id('saveAnnSubmitBtn') as HTMLButtonElement | null;
  const origBtnHtml = submitBtn ? submitBtn.innerHTML : '';
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> กำลังบันทึก...';
  }

  try {
    const actChk = $id('editAnnActiveInput') as HTMLInputElement | null;
    const updatedAnn = {
      title: getVal('editAnnTitleInput').trim(),
      body: getVal('editAnnBodyInput').trim(),
      image: appState.tempAnnImage || '',
      active: Boolean(actChk && actChk.checked),
      updatedBy: isLoggedIn() && appState.currentUser ? appState.currentUser.displayName : 'งานยานพาหนะ ศูนย์สุขภาพจิตที่ 8',
      updatedAt: formatThaiDateFull(new Date().toISOString().split('T')[0]),
      updatedTimestamp: Date.now(),
    };

    appState.announcement = updatedAnn;
    renderAnnouncementUI();
    syncAnnouncementPopupContent();

    if (window.CloudDB && typeof window.CloudDB.saveAnnouncement === 'function') {
      const savedOk = await window.CloudDB.saveAnnouncement(updatedAnn);
      if (!savedOk) {
        throw new Error('บันทึกข้อมูลออนไลน์ไม่สำเร็จ (อาจเกิดจากขนาดรูปภาพใหญ่เกินกำหนด)');
      }
    }

    closeModal('editAnnouncementModal');
    showToast('บันทึกประกาศและรูปภาพลงระบบออนไลน์เรียบร้อยแล้ว', 'success');
  } catch (err: any) {
    console.error('saveAnnouncement failed:', err);
    showToast(err?.message || 'เกิดข้อผิดพลาดในการบันทึกประกาศ กรุณาลองใหม่อีกครั้งค่ะ', 'error');
  } finally {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.innerHTML = origBtnHtml || 'บันทึกประกาศ';
    }
  }
}

export function updateTelegramStatusUI(): void {
  const dot = $id('telegramStatusDot');
  if (!dot) return;
  const isReady = Boolean(
    appState.telegram && appState.telegram.enabled && appState.telegram.botToken && appState.telegram.chatIds
  );
  dot.className = isReady ? 'w-2 h-2 rounded-full bg-emerald-500 animate-pulse' : 'w-2 h-2 rounded-full bg-slate-400';
}

export function openTelegramSettingsModal(): void {
  if (!isLoggedIn()) {
    showToast('กรุณาเข้าสู่ระบบก่อนตั้งค่าการแจ้งเตือน Telegram ค่ะ', 'warning');
    openLoginModal();
    return;
  }
  const tg = appState.telegram;
  setVal('tgBotTokenInput', tg.botToken || '');
  setVal('tgChatIdInput', tg.chatIds || '');
  const enChk = $id('tgEnabledChk') as HTMLInputElement | null;
  const reqChk = $id('tgNotifyOnRequestChk') as HTMLInputElement | null;
  const appChk = $id('tgNotifyOnApproveChk') as HTMLInputElement | null;
  if (enChk) enChk.checked = Boolean(tg.enabled);
  if (reqChk) reqChk.checked = tg.notifyOnRequest !== false;
  if (appChk) appChk.checked = tg.notifyOnApprove !== false;
  openModal('telegramSettingsModal');
}

export async function detectTelegramChatId(): Promise<void> {
  const token = getVal('tgBotTokenInput').trim();
  if (!token) {
    showToast('กรุณากรอก Telegram Bot Token ก่อนดึง Chat ID ค่ะ', 'warning');
    return;
  }
  const hintEl = $id('tgDetectHint');
  if (hintEl) hintEl.textContent = 'กำลังตรวจสอบแชทล่าสุดจาก Telegram Bot...';

  try {
    const resp = await fetch(`https://api.telegram.org/bot${encodeURIComponent(token)}/getUpdates`);
    const data = await resp.json();
    if (!data || !data.ok) {
      throw new Error((data && data.description) || 'Bot Token ไม่ถูกต้อง');
    }
    const foundIds = new Set<string>();
    (data.result || []).forEach((upd: any) => {
      const chat =
        (upd.message && upd.message.chat) ||
        (upd.channel_post && upd.channel_post.chat) ||
        (upd.my_chat_member && upd.my_chat_member.chat);
      if (chat && chat.id !== undefined) {
        foundIds.add(String(chat.id));
      }
    });
    if (foundIds.size === 0) {
      if (hintEl) {
        hintEl.textContent =
          'ยังไม่พบข้อความทักแชทบอท กรุณากด Start ในแชทบอทหรือพิมพ์ข้อความในกลุ่มแล้วกดดึงอีกครั้งค่ะ';
      }
      showToast('ยังไม่พบ Chat ID ล่าสุด กรุณาทักแชทบอทก่อนค่ะ', 'warning');
      return;
    }
    const idsStr = Array.from(foundIds).join(', ');
    setVal('tgChatIdInput', idsStr);
    if (hintEl) hintEl.textContent = `ดึง Chat ID สำเร็จ: ${idsStr}`;
    showToast(`พบ Chat ID: ${idsStr}`, 'success');
  } catch (err: any) {
    console.error('detectTelegramChatId error:', err);
    if (hintEl) hintEl.textContent = `เกิดข้อผิดพลาด: ${err?.message || 'ไม่สามารถเชื่อมต่อ Telegram API ได้'}`;
    showToast('ไม่สามารถดึง Chat ID ได้ กรุณาตรวจสอบ Bot Token ค่ะ', 'error');
  }
}

export async function saveTelegramSettings(e: Event): Promise<void> {
  e.preventDefault();
  if (!isLoggedIn()) {
    showToast('กรุณาเข้าสู่ระบบก่อนบันทึกการตั้งค่า Telegram ค่ะ', 'warning');
    openLoginModal();
    return;
  }
  const enChk = $id('tgEnabledChk') as HTMLInputElement | null;
  const reqChk = $id('tgNotifyOnRequestChk') as HTMLInputElement | null;
  const appChk = $id('tgNotifyOnApproveChk') as HTMLInputElement | null;
  const tgPayload = {
    botToken: getVal('tgBotTokenInput').trim(),
    chatIds: getVal('tgChatIdInput').trim(),
    enabled: Boolean(enChk && enChk.checked),
    notifyOnRequest: Boolean(reqChk && reqChk.checked),
    notifyOnApprove: Boolean(appChk && appChk.checked),
  };
  appState.telegram = tgPayload;
  updateTelegramStatusUI();
  if (window.CloudDB && typeof window.CloudDB.saveTelegram === 'function') {
    await window.CloudDB.saveTelegram(tgPayload);
  }
  closeModal('telegramSettingsModal');
  showToast('บันทึกการตั้งค่าแจ้งเตือน Telegram เรียบร้อยแล้ว', 'success');
}

export async function sendTelegramRawMessage(htmlText: string): Promise<boolean> {
  const tg = appState.telegram;
  if (!tg.enabled || !tg.botToken || !tg.chatIds) return false;
  const chatList = tg.chatIds
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  let anySuccess = false;
  for (const chatId of chatList) {
    try {
      const resp = await fetch(`https://api.telegram.org/bot${encodeURIComponent(tg.botToken)}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text: htmlText,
          parse_mode: 'HTML',
        }),
      });
      const data = await resp.json();
      if (data && data.ok) anySuccess = true;
    } catch (err) {
      console.error('sendTelegramRawMessage error:', err);
    }
  }
  return anySuccess;
}

export async function testTelegramNotification(): Promise<void> {
  const tempToken = getVal('tgBotTokenInput').trim();
  const tempChats = getVal('tgChatIdInput').trim();
  if (!tempToken || !tempChats) {
    showToast('กรุณากรอก Bot Token และ Chat ID ก่อนทดสอบส่งข้อความค่ะ', 'warning');
    return;
  }
  const prevTg = { ...appState.telegram };
  appState.telegram = {
    ...prevTg,
    botToken: tempToken,
    chatIds: tempChats,
    enabled: true,
  };
  const ok = await sendTelegramRawMessage(
    '🚐 <b>ทดสอบระบบแจ้งเตือนงานยานพาหนะ</b>\nศูนย์สุขภาพจิตที่ 8 อุดรธานี เชื่อมต่อ Telegram Bot สำเร็จแล้ว!'
  );
  appState.telegram = prevTg;
  if (ok) {
    showToast('ส่งข้อความทดสอบเข้า Telegram สำเร็จแล้ว!', 'success');
  } else {
    showToast('ส่งข้อความทดสอบไม่สำเร็จ กรุณาตรวจสอบ Token หรือ Chat ID ค่ะ', 'error');
  }
}

export function triggerBookingTelegramNotification(
  booking: BookingRecord,
  eventType: 'request' | 'approve' | 'conflict_confirmed' = 'request'
): void {
  const tg = appState.telegram;
  if (!tg.enabled || !tg.botToken || !tg.chatIds) return;
  if (eventType === 'request' && tg.notifyOnRequest === false) return;
  if ((eventType === 'approve' || eventType === 'conflict_confirmed') && tg.notifyOnApprove === false) return;

  const header =
    eventType === 'approve'
      ? '✅ <b>อนุมัติและจัดรถยนต์ราชการแล้ว</b>'
      : eventType === 'conflict_confirmed'
        ? '⚠️ <b>แจ้งเตือน: ยืนยันจัดรถ/คนขับซ้ำช่วงเวลา</b>'
        : '🔔 <b>มีคำขออนุญาตใช้รถยนต์ราชการใหม่</b>';

  const lines = [
    header,
    `📍 <b>สถานที่:</b> ${booking.location}`,
    `📋 <b>ภารกิจ:</b> ${booking.purpose} (${booking.passengers || 1} คน)`,
    `📅 <b>เดินทาง:</b> ${formatThaiDateShort(booking.startDate)} (${formatTimeThai(booking.startTime)}-${formatTimeThai(booking.endTime)} น.)`,
    `👤 <b>ผู้ขอใช้รถ:</b> ${booking.requester}`,
    `🚐 <b>รถยนต์:</b> ${booking.vehicle}`,
    `🧑‍✈️ <b>พนักงานขับรถ:</b> ${booking.driver}`,
  ];
  if (booking.isConflictConfirmed && booking.conflictNote) {
    lines.push(`⚠️ <b>หมายเหตุซ้อนทับ:</b> ${booking.conflictNote}`);
  }
  void sendTelegramRawMessage(lines.join('\n'));
}
