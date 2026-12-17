import {
  BookingRecord,
  Form4Record,
  Form4Row,
  FuelBillItem,
  LOCKED_DRIVERS,
  LOCKED_VEHICLES,
  LogbookHeaderSettings,
  THAI_MONTHS,
  VehicleLogEntry,
} from '../data/constants';
import { normalizeLogbookKey } from '../../firebase';
import {
  $id,
  appState,
  authorizeServerAction,
  canAccessAllReports,
  canAccessLogbookAndForm4,
  canAccessMyJobs,
  canCloseDriverTrip,
  canDispatchVehicles,
  closeModal,
  dashboardHooks,
  escapeHtmlAttr,
  formatForm4DateByMode,
  formatThaiDateFull,
  formatThaiDateShort,
  formatTimeThai,
  formStateFlags,
  getBookingStatusMeta,
  getServerSessionBearerToken,
  getVal,
  hasPermission,
  isDriverRole,
  isLoggedIn,
  isVehicleSupervisor,
  lookupStaffPosition,
  openLoginModal,
  openModal,
  persistBookings,
  recordActivityLog,
  setText,
  setVal,
  showToast,
  stripThaiPrefix,
  syncServerRbacSession,
  updateOperatorUIAndPermissions,
  zoomState,
} from './coreAndAuth';
import { renderDashboard } from './fuelHotelsDashboard';
import { exportElementToImageFile, exportElementToPdfFile, exportElementToWordDoc } from './exportHelpers';

// =========================================================================
// 8B. DRIVER "MY JOBS" (งานของฉัน) WORKFLOW & TRIP CLOSURE
// =========================================================================
let myJobsFilterState: 'active' | 'completed' | 'all' = 'active';

export function openMyJobsModal(): void {
  if (!isLoggedIn() || !appState.currentUser) {
    showToast('กรุณาเข้าสู่ระบบก่อนเปิดเมนู "งานของฉัน" ค่ะ', 'warning');
    openLoginModal();
    return;
  }
  if (!canAccessMyJobs()) {
    showToast('เมนู "งานของฉัน" สงวนสิทธิ์สำหรับพนักงานขับรถ หัวหน้างาน และ Super Admin ค่ะ', 'error');
    return;
  }

  const isDriverFocused =
    (isDriverRole() || hasPermission('drive')) &&
    !isVehicleSupervisor() &&
    !canDispatchVehicles() &&
    !canAccessAllReports();

  const subtitleEl = $id('myJobsModalSubtitle');
  if (subtitleEl) {
    subtitleEl.textContent = isDriverFocused
      ? `แสดงเฉพาะทริปที่มอบหมายให้ ${appState.currentUser.displayName} — ลงเลขไมล์ แนบบิลน้ำมัน และปิดงานเมื่อกลับถึงศูนย์`
      : 'โหมดดูภาพรวมงานคนขับรถทั้งหมด (หัวหน้างาน / Super Admin)';
  }

  const filterWrap = $id('myJobsDriverFilterWrap');
  const filterSel = $id('myJobsDriverFilter') as HTMLSelectElement | null;
  if (filterWrap && filterSel) {
    filterWrap.classList.toggle('hidden', isDriverFocused);
    if (!isDriverFocused) {
      const prev = filterSel.value || 'all';
      filterSel.innerHTML =
        `<option value="all">พนักงานขับรถทุกคน</option>` +
        LOCKED_DRIVERS.map(
          (d) => `<option value="${escapeHtmlAttr(d.name)}">${escapeHtmlAttr(d.name)}</option>`
        ).join('');
      filterSel.value = prev;
    }
  }

  toggleModalAdvisoryPanel(false);
  switchMyJobsFilter(myJobsFilterState);
  openModal('myJobsModal');
}

export function switchMyJobsFilter(mode: 'active' | 'completed' | 'all'): void {
  myJobsFilterState = mode;
  (['active', 'completed', 'all'] as const).forEach((key) => {
    const btn = $id(`myJobsTab_${key}`);
    if (!btn) return;
    btn.className =
      key === mode
        ? 'px-3 py-1.5 rounded-lg bg-moph-600 text-white shadow-xs transition'
        : 'px-3 py-1.5 rounded-lg text-slate-600 hover:bg-slate-50 transition';
  });
  renderMyJobsModalContent();
}

export function renderMyJobsModalContent(): void {
  const container = $id('myJobsListContainer');
  if (!container || !appState.currentUser) return;

  const isDriverFocused =
    (isDriverRole() || hasPermission('drive')) &&
    !isVehicleSupervisor() &&
    !canDispatchVehicles() &&
    !canAccessAllReports();
  const canPerformDriverActions = isDriverRole() || hasPermission('drive');
  const selectedDriverFilter = isDriverFocused
    ? appState.currentUser.displayName
    : getVal('myJobsDriverFilter') || 'all';

  const jobs = appState.bookings
    .filter((b) => {
      if (b.status === 'rejected') return false;
      if (
        selectedDriverFilter !== 'all' &&
        stripThaiPrefix(b.driver) !== stripThaiPrefix(selectedDriverFilter)
      ) {
        return false;
      }
      if (myJobsFilterState === 'active') {
        return b.status === 'approved' || b.status === 'pending_director' || b.status === 'pending';
      }
      if (myJobsFilterState === 'completed') {
        return b.status === 'completed';
      }
      return true;
    })
    .sort((a, b) => (b.startDate || '').localeCompare(a.startDate || ''));

  if (jobs.length === 0) {
    container.innerHTML = `
      <div class="p-8 text-center bg-white rounded-2xl border border-slate-200 text-slate-400 text-xs sm:text-sm">
        <i class="fa-regular fa-calendar-check text-3xl mb-2 block text-slate-300"></i>
        ไม่มีทริปงานในช่วงสถานะที่เลือกในขณะนี้
      </div>
    `;
    return;
  }

  container.innerHTML = jobs
    .map((b) => {
      const meta = getBookingStatusMeta(b.status);
      const isOwnAssignedTrip =
        stripThaiPrefix(b.driver) === stripThaiPrefix(appState.currentUser!.displayName);
      const showDriverButtons = canPerformDriverActions && isOwnAssignedTrip;
      const linkedLog = appState.vehicleLogs.find((lg) => lg.bookingId === b.id);

      return `
      <div class="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-2.5 text-xs sm:text-sm">
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
          <div>
            <div class="font-heading font-bold text-slate-800 text-sm">${escapeHtmlAttr(b.location)}</div>
            <div class="text-xs text-slate-500">${escapeHtmlAttr(b.purpose)}</div>
          </div>
          <span class="px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 ${meta.badgeClass}">${escapeHtmlAttr(meta.label)}</span>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-slate-700">
          <div><strong>วันเดินทาง:</strong> ${formatThaiDateShort(b.startDate)} (${formatTimeThai(b.startTime)}-${formatTimeThai(b.endTime)} น.)</div>
          <div><strong>ผู้ขอใช้รถ:</strong> ${escapeHtmlAttr(b.requester)}</div>
          <div><strong>รถยนต์:</strong> <span class="text-accent-700 font-semibold">${escapeHtmlAttr(b.vehicle)}</span></div>
          <div><strong>พนักงานขับรถ:</strong> <span class="text-moph-700 font-semibold">${escapeHtmlAttr(b.driver)}</span></div>
          <div><strong>เลขไมล์ / ระยะทาง:</strong> ${linkedLog ? `${Number(linkedLog.startMile || 0).toLocaleString()} - ${Number(linkedLog.endMile || 0).toLocaleString()} (${Number(linkedLog.distance || 0).toLocaleString()} กม.)` : `${Number(b.distance || 0).toLocaleString()} กม.`}</div>
          <div><strong>ค่าน้ำมันที่บันทึก:</strong> ${(linkedLog ? Number(linkedLog.fuelCost || 0) : Number(b.fuelCost || 0)).toLocaleString('th-TH', { minimumFractionDigits: 2 })} บาท</div>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
          <span class="text-[11px] text-slate-400">
            ${
              showDriverButtons
                ? '<i class="fa-solid fa-circle-check text-teal-600"></i> ทริปที่มอบหมายให้คุณ'
                : '<i class="fa-regular fa-eye"></i> โหมดดูรายละเอียด'
            }
          </span>
          <div class="flex flex-wrap items-center gap-1.5">
            <button type="button" onclick="openDriverAdvisoryForTrip('${escapeHtmlAttr(b.id)}')"
              class="px-3 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 text-xs font-heading font-semibold transition">
              <i class="fa-solid fa-route"></i> เช็กเส้นทาง &amp; เหตุการณ์
            </button>
            <button type="button" onclick="closeModal('myJobsModal'); openForm3Modal('${escapeHtmlAttr(b.id)}');"
              class="px-3 py-1.5 rounded-xl bg-moph-50 hover:bg-moph-100 text-moph-700 border border-moph-200 text-xs font-heading font-semibold transition">
              <i class="fa-solid fa-file-lines"></i> ใบขอรถ แบบ 3
            </button>
            ${
              showDriverButtons
                ? `
              <button type="button" onclick="closeModal('myJobsModal'); openVehicleLogbookModal('${escapeHtmlAttr(b.id)}', 'fuel_usage');"
                class="px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-accent-700 border border-amber-200 text-xs font-heading font-semibold transition">
                <i class="fa-solid fa-gas-pump"></i> ลงไมล์ &amp; แนบบิลน้ำมัน
              </button>
              ${
                b.status === 'approved'
                  ? `
                <button type="button" onclick="quickCloseDriverTrip('${escapeHtmlAttr(b.id)}')"
                  class="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-heading font-semibold shadow-xs transition">
                  <i class="fa-solid fa-flag-checkered"></i> ปิดงาน (เสร็จสิ้นภารกิจ)
                </button>
              `
                  : ''
              }
            `
                : ''
            }
          </div>
        </div>
      </div>
    `;
    })
    .join('');
}

export async function quickCloseDriverTrip(bookingId: string): Promise<void> {
  const bk = appState.bookings.find((b) => b.id === bookingId);
  if (!bk || !appState.currentUser) return;
  if (!canCloseDriverTrip(bk) || !(await authorizeServerAction('booking.closeTrip', { targetDriver: bk.driver }))) {
    showToast('คุณสามารถปิดงานได้เฉพาะทริปที่ตนเองเป็นผู้ขับเท่านั้นค่ะ', 'error');
    return;
  }
  if (bk.status === 'completed') {
    showToast('ทริปนี้ปิดงานเรียบร้อยแล้วค่ะ', 'info');
    return;
  }
  if (bk.status !== 'approved') {
    showToast('สามารถปิดงานได้เฉพาะทริปที่ได้รับการอนุมัติแล้วเท่านั้นค่ะ', 'warning');
    return;
  }

  bk.status = 'completed';
  bk.closedBy = appState.currentUser.displayName;
  bk.closedAt = new Date().toISOString();
  persistBookings(bk);
  renderMyJobsModalContent();
  renderDashboard();
  updateOperatorUIAndPermissions();
  recordActivityLog(
    'driver',
    'ปิดงานทริปเดินทาง',
    `ปิดงานภารกิจ "${bk.location}" (${bk.vehicle}) เป็นเสร็จสิ้นภารกิจ`,
    bk.id
  );
  showToast(`ปิดงานภารกิจ "${bk.location}" เป็นเสร็จสิ้นภารกิจเรียบร้อยแล้ว`, 'success');
}

// =========================================================================
// 8C. AI-POWERED DAILY DRIVER BRIEFING & ROUTE EVENT ADVISORY GUIDE
// =========================================================================
interface DriverAdvisoryCitation {
  url: string;
  title: string;
  source?: string;
  category?: 'traffic' | 'accident' | 'fuel' | string;
  pubDate?: string;
}

interface DriverAdvisoryResponse {
  mode?: 'daily' | 'route';
  destination: string;
  startDate: string;
  endDate: string;
  dateRangeLabel: string;
  checkedAt: string;
  aiEnhanced?: boolean;
  weatherSummary?: string;
  pttHighlights?: {
    updatedLabel?: string;
    dieselB7?: number | null;
    gasohol95?: number | null;
  };
  riskLevel: string;
  routeCorridor: string;
  trafficClosures: string;
  accidentsHazards: string;
  fuelNewsSummary?: string;
  floodWeather: string;
  driverTips: string;
  rawText: string;
  citations?: DriverAdvisoryCitation[];
}

const dailyBriefingState: {
  inFlight: boolean;
  lastLoadedUserId: string;
  lastLoadedDateKey: string;
  customRouteMode: boolean;
  cachedDaily: DriverAdvisoryResponse | null;
} = {
  inFlight: false,
  lastLoadedUserId: '',
  lastLoadedDateKey: '',
  customRouteMode: false,
  cachedDaily: null,
};

function getDriverAdvisoryTripsPool(): BookingRecord[] {
  if (!isLoggedIn() || !appState.currentUser || !canAccessMyJobs()) return [];
  const driverFocused =
    (isDriverRole() || hasPermission('drive')) &&
    !isVehicleSupervisor() &&
    !canDispatchVehicles() &&
    !canAccessAllReports();
  const meClean = stripThaiPrefix(appState.currentUser.displayName);

  return [...appState.bookings]
    .filter((b) => {
      if (b.status === 'rejected' || b.status === 'completed') return false;
      if (driverFocused) {
        return stripThaiPrefix(b.driver) === meClean;
      }
      return true;
    })
    .sort((a, b) => (a.startDate || '').localeCompare(b.startDate || ''));
}

export function populateDriverHomeAdvisoryTrips(): void {
  const sel = $id('homeAdvTripSelect') as HTMLSelectElement | null;
  if (!sel) return;

  const trips = getDriverAdvisoryTripsPool();
  const prevVal = sel.value;

  sel.innerHTML =
    `<option value="">-- กำหนดปลายทาง/วันที่เอง --</option>` +
    trips
      .map((b) => {
        const drvShort = stripThaiPrefix(b.driver).split(' ')[0] || '';
        const drvPart = drvShort ? ` • พขร.${escapeHtmlAttr(drvShort)}` : '';
        return `<option value="${escapeHtmlAttr(b.id)}">${escapeHtmlAttr(formatThaiDateShort(b.startDate))} • ${escapeHtmlAttr(b.location)}${drvPart}</option>`;
      })
      .join('');

  if (prevVal && trips.some((b) => b.id === prevVal)) {
    sel.value = prevVal;
  }

  const destEl = $id('homeAdvDestInput') as HTMLInputElement | null;
  const dateEl = $id('homeAdvDateInput') as HTMLInputElement | null;
  const todayIso = new Date().toISOString().split('T')[0];

  if (dateEl && !dateEl.value) {
    const firstUpcoming = trips.find((b) => (b.startDate || '') >= todayIso) || trips[0];
    if (firstUpcoming) {
      dateEl.value = firstUpcoming.startDate || todayIso;
      if (destEl && !destEl.value.trim() && firstUpcoming.location) {
        destEl.value = firstUpcoming.location;
        sel.value = firstUpcoming.id;
      }
    } else {
      dateEl.value = todayIso;
    }
  }

  if (isLoggedIn() && appState.currentUser && canAccessMyJobs() && !dailyBriefingState.customRouteMode) {
    void loadDailyDriverBriefing(false);
  }
}

export function resetHomeAdvisoryToDaily(): void {
  dailyBriefingState.customRouteMode = false;
  const backBtn = $id('homeAdvBackDailyBtn');
  if (backBtn) backBtn.classList.add('hidden');
  if (dailyBriefingState.cachedDaily) {
    renderDriverAdvisoryResult('home', dailyBriefingState.cachedDaily);
  } else {
    void loadDailyDriverBriefing(false);
  }
}

export async function loadDailyDriverBriefing(forceRefresh = false): Promise<void> {
  if (!isLoggedIn() || !appState.currentUser || !canAccessMyJobs()) return;
  const todayKey = new Date().toISOString().split('T')[0];
  const userId = appState.currentUser.id;

  if (
    !forceRefresh &&
    dailyBriefingState.cachedDaily &&
    dailyBriefingState.lastLoadedUserId === userId &&
    dailyBriefingState.lastLoadedDateKey === todayKey
  ) {
    renderDriverAdvisoryResult('home', dailyBriefingState.cachedDaily);
    return;
  }
  if (dailyBriefingState.inFlight) return;
  if (!getServerSessionBearerToken()) return;

  dailyBriefingState.inFlight = true;
  if (forceRefresh) dailyBriefingState.customRouteMode = false;

  const refreshBtn = $id('homeAdvRefreshDailyBtn') as HTMLButtonElement | null;
  const iconEl = refreshBtn?.querySelector('i');
  if (refreshBtn) refreshBtn.disabled = true;
  if (iconEl) iconEl.classList.add('fa-spin');

  const resultBox = $id('homeAdvResultBox');
  if (resultBox && (!dailyBriefingState.cachedDaily || forceRefresh)) {
    resultBox.innerHTML = `
      <div class="p-4 text-center text-teal-800 space-y-1.5">
        <i class="fa-solid fa-tower-broadcast fa-beat text-xl text-teal-600"></i>
        <div class="font-heading font-semibold text-xs sm:text-sm">กำลังดึงรายงานเหตุการณ์ จราจร อุบัติเหตุ และข่าวราคาน้ำมันวันนี้...</div>
      </div>
    `;
  }

  try {
    const callDaily = async () =>
      fetch(`/api/driver-daily-briefing${forceRefresh ? '?refresh=1' : ''}`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${getServerSessionBearerToken()}`,
        },
        cache: 'no-store',
      });

    let resp = await callDaily();
    if (resp.status === 401) {
      await syncServerRbacSession(appState.currentUser);
      if (getServerSessionBearerToken()) {
        resp = await callDaily();
      }
    }

    const resData = await resp.json().catch(() => null);
    if (!resp.ok || !resData) {
      const errMsg =
        (resData && typeof resData.error === 'string' && resData.error) ||
        'ไม่สามารถโหลดรายงานเหตุการณ์ประจำวันนี้ได้ในขณะนี้ค่ะ';
      if (resultBox) {
        resultBox.innerHTML = `
          <div class="rounded-xl border border-rose-200 bg-rose-50 p-3 text-rose-700 text-xs flex items-center justify-between gap-2">
            <span><i class="fa-solid fa-circle-exclamation mr-1"></i> ${escapeHtmlAttr(errMsg)}</span>
            <button type="button" onclick="loadDailyDriverBriefing(true)" class="px-2.5 py-1 rounded-lg bg-white border border-rose-200 text-rose-700 font-semibold shrink-0">ลองใหม่</button>
          </div>
        `;
      }
      return;
    }

    dailyBriefingState.cachedDaily = resData as DriverAdvisoryResponse;
    dailyBriefingState.lastLoadedUserId = userId;
    dailyBriefingState.lastLoadedDateKey = todayKey;

    if (!dailyBriefingState.customRouteMode) {
      const backBtn = $id('homeAdvBackDailyBtn');
      if (backBtn) backBtn.classList.add('hidden');
      renderDriverAdvisoryResult('home', dailyBriefingState.cachedDaily);
    }
    if (forceRefresh) {
      showToast('อัปเดตรายงานจราจร อุบัติเหตุ และข่าวราคาน้ำมันวันนี้แล้วค่ะ', 'success');
    }
  } catch (err) {
    console.warn('Daily briefing load error:', err);
  } finally {
    dailyBriefingState.inFlight = false;
    if (refreshBtn) refreshBtn.disabled = false;
    if (iconEl) iconEl.classList.remove('fa-spin');
  }
}

export function handleAdvisoryTripPresetChange(scope: 'home' | 'modal'): void {
  const selId = scope === 'home' ? 'homeAdvTripSelect' : '';
  if (!selId) return;
  const bkId = getVal(selId);
  if (!bkId) return;
  const bk = appState.bookings.find((b) => b.id === bkId);
  if (!bk) return;

  const todayIso = new Date().toISOString().split('T')[0];
  setVal(`${scope}AdvDestInput`, bk.location || '');
  setVal(`${scope}AdvDateInput`, bk.startDate || todayIso);
}

export function toggleModalAdvisoryPanel(show?: boolean): void {
  const panel = $id('myJobsAdvisoryPanel');
  if (!panel) return;
  const shouldShow = typeof show === 'boolean' ? show : panel.classList.contains('hidden');
  panel.classList.toggle('hidden', !shouldShow);
}

export function openDriverAdvisoryForTrip(bookingId: string): void {
  const bk = appState.bookings.find((b) => b.id === bookingId);
  if (!bk) return;
  const todayIso = new Date().toISOString().split('T')[0];
  setVal('modalAdvDestInput', bk.location || '');
  setVal('modalAdvDateInput', bk.startDate || todayIso);
  const dateText =
    bk.endDate && bk.endDate !== bk.startDate
      ? `${formatThaiDateShort(bk.startDate)} - ${formatThaiDateShort(bk.endDate)}`
      : formatThaiDateShort(bk.startDate);
  setText('modalAdvMetaLabel', `ทริป ${dateText} • ${bk.purpose || bk.location}`);
  toggleModalAdvisoryPanel(true);
  void runDriverAdvisorySearch('modal', bk);
}

function formatAdvisoryTextHtml(text: string): string {
  return escapeHtmlAttr(String(text || '').trim()).replace(/\r?\n/g, '<br>');
}

function getAdvisoryRiskBadgeMeta(riskLevel: string): { label: string; cls: string; icon: string } {
  const val = String(riskLevel || '').trim();
  if (val.includes('แจ้งเตือนสำคัญ')) {
    return {
      label: 'แจ้งเตือนสำคัญ',
      cls: 'bg-rose-100 text-rose-700 border-rose-300',
      icon: 'fa-triangle-exclamation',
    };
  }
  if (val.includes('ควรระวัง')) {
    return {
      label: 'ควรระวัง',
      cls: 'bg-amber-100 text-amber-800 border-amber-300',
      icon: 'fa-circle-exclamation',
    };
  }
  return {
    label: val || 'ปกติ',
    cls: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    icon: 'fa-circle-check',
  };
}

function getCitationCatBadge(cat?: string): { label: string; cls: string } {
  if (cat === 'accident') return { label: 'อุบัติเหตุ', cls: 'bg-rose-50 text-rose-700 border-rose-200' };
  if (cat === 'fuel') return { label: 'ราคาน้ำมัน', cls: 'bg-orange-50 text-orange-700 border-orange-200' };
  return { label: 'จราจร/ทางปิด', cls: 'bg-sky-50 text-sky-700 border-sky-200' };
}

function renderDriverAdvisoryResult(scope: 'home' | 'modal', data: DriverAdvisoryResponse): void {
  const box = $id(`${scope}AdvResultBox`);
  if (!box) return;

  const risk = getAdvisoryRiskBadgeMeta(data.riskLevel);
  const checkedDate = data.checkedAt ? new Date(data.checkedAt) : new Date();
  const checkedLabel = Number.isNaN(checkedDate.getTime())
    ? ''
    : checkedDate.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }) + ' น.';

  const pttLineItems: string[] = [];
  if (data.pttHighlights?.dieselB7) {
    pttLineItems.push(`ดีเซล B7: <strong>${Number(data.pttHighlights.dieselB7).toFixed(2)}</strong> บ./ล.`);
  }
  if (data.pttHighlights?.gasohol95) {
    pttLineItems.push(`แก๊สโซฮอล์ 95: <strong>${Number(data.pttHighlights.gasohol95).toFixed(2)}</strong> บ./ล.`);
  }

  const sections = [
    {
      title: data.mode === 'daily' ? 'ภาพรวมเส้นทางวันนี้ (เขตสุขภาพที่ 8)' : 'เส้นทางหลัก & ระยะเวลาโดยประมาณ',
      icon: 'fa-road text-moph-600',
      bg: 'bg-white border-slate-200',
      body: data.routeCorridor,
    },
    {
      title: 'สภาพจราจร & ทางปิด / ซ่อมถนน',
      icon: 'fa-traffic-light text-amber-600',
      bg: 'bg-white border-amber-200',
      body: data.trafficClosures,
    },
    {
      title: 'ข่าวอุบัติเหตุ & จุดเสี่ยง',
      icon: 'fa-car-burst text-rose-600',
      bg: 'bg-white border-rose-200',
      body: data.accidentsHazards,
    },
    {
      title: 'ข่าวราคาน้ำมันขึ้น–ลง & ราคา ปตท.',
      icon: 'fa-gas-pump text-orange-600',
      bg: 'bg-white border-orange-200',
      body: data.fuelNewsSummary || '',
    },
    {
      title: 'สภาพอากาศ & น้ำท่วม',
      icon: 'fa-cloud-rain text-sky-600',
      bg: 'bg-white border-sky-200',
      body: data.floodWeather,
    },
  ].filter((sec) => Boolean(sec.body && sec.body.trim()));

  const validCitations = (data.citations || []).filter(
    (c) => c && typeof c.url === 'string' && /^https?:\/\//i.test(c.url.trim())
  );

  box.innerHTML = `
    <div class="space-y-3 text-xs">
      <div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200">
        <div class="space-y-0.5">
          <div class="font-heading font-bold text-slate-900 text-xs sm:text-sm flex flex-wrap items-center gap-1.5">
            <i class="fa-solid fa-location-dot text-teal-600"></i>
            <span>${escapeHtmlAttr(data.destination)}</span>
            ${
              data.mode === 'daily'
                ? '<span class="px-2 py-0.5 rounded-full bg-teal-100 text-teal-800 text-[10px] font-bold">รายงานอัตโนมัติวันนี้</span>'
                : ''
            }
          </div>
          <div class="text-[11px] text-slate-500">
            วันที่: <strong>${escapeHtmlAttr(data.dateRangeLabel || formatThaiDateShort(data.startDate))}</strong>
            ${checkedLabel ? ` • อัปเดตเวลา ${escapeHtmlAttr(checkedLabel)}` : ''}
          </div>
        </div>
        <div class="flex flex-wrap items-center gap-1.5">
          ${
            pttLineItems.length > 0
              ? `<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-sky-200 bg-sky-50 text-[#0066B3] text-[11px]">
                  <i class="fa-solid fa-gas-pump"></i> ปตท. ${pttLineItems.join(' • ')}
                </span>`
              : ''
          }
          <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border font-heading font-bold text-[11px] ${risk.cls}">
            <i class="fa-solid ${risk.icon}"></i> ระดับ: ${escapeHtmlAttr(risk.label)}
          </span>
        </div>
      </div>

      ${
        sections.length > 0
          ? `
        <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          ${sections
            .map(
              (sec, idx) => `
            <div class="rounded-xl border p-3 ${sec.bg} space-y-1 ${idx === sections.length - 1 && sections.length % 2 === 1 ? 'md:col-span-2' : ''}">
              <div class="font-heading font-bold text-slate-800 flex items-center gap-1.5">
                <i class="fa-solid ${sec.icon}"></i> ${escapeHtmlAttr(sec.title)}
              </div>
              <div class="text-slate-700 leading-relaxed">${formatAdvisoryTextHtml(sec.body)}</div>
            </div>
          `
            )
            .join('')}
        </div>
      `
          : `
        <div class="rounded-xl border border-slate-200 bg-white p-3 text-slate-700 leading-relaxed">
          ${formatAdvisoryTextHtml(data.rawText)}
        </div>
      `
      }

      ${
        data.driverTips && data.driverTips.trim()
          ? `
        <div class="rounded-xl border border-teal-200 bg-teal-50/80 p-3 space-y-1">
          <div class="font-heading font-bold text-teal-900 flex items-center gap-1.5">
            <i class="fa-solid fa-lightbulb text-amber-500"></i> คำแนะนำสำหรับพนักงานขับรถ
          </div>
          <div class="text-teal-950 leading-relaxed">${formatAdvisoryTextHtml(data.driverTips)}</div>
        </div>
      `
          : ''
      }

      ${
        validCitations.length > 0
          ? `
        <div class="pt-1 border-t border-slate-200/80 space-y-1.5">
          <div class="text-[11px] font-semibold text-slate-500">
            <i class="fa-solid fa-newspaper mr-1"></i> หัวข้อข่าวล่าสุด (คลิกเพื่ออ่านข่าวต้นฉบับ):
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            ${validCitations
              .slice(0, 6)
              .map((c) => {
                const catMeta = getCitationCatBadge(c.category);
                return `
              <a href="${escapeHtmlAttr(c.url.trim())}" target="_blank" rel="noopener noreferrer"
                class="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white hover:bg-teal-50 border border-slate-200 hover:border-teal-300 text-[11px] text-slate-700 hover:text-teal-800 transition">
                <span class="flex items-center gap-1.5 min-w-0">
                  <span class="px-1.5 py-0.5 rounded border text-[9px] font-bold shrink-0 ${catMeta.cls}">${catMeta.label}</span>
                  <span class="truncate font-medium">${escapeHtmlAttr(c.title || c.url)}</span>
                </span>
                <i class="fa-solid fa-arrow-up-right-from-square text-[9px] text-slate-400 shrink-0"></i>
              </a>
            `;
              })
              .join('')}
          </div>
        </div>
      `
          : ''
      }
    </div>
  `;
}

export async function runDriverAdvisorySearch(
  scope: 'home' | 'modal',
  bookingCtx?: BookingRecord
): Promise<void> {
  if (!isLoggedIn() || !appState.currentUser) {
    showToast('กรุณาเข้าสู่ระบบก่อนใช้งานไกด์แนะนำเส้นทางค่ะ', 'warning');
    openLoginModal();
    return;
  }
  if (!canAccessMyJobs()) {
    showToast('ฟีเจอร์ไกด์แนะนำเส้นทางสงวนสิทธิ์สำหรับพนักงานขับรถ หัวหน้างาน และ Super Admin ค่ะ', 'error');
    return;
  }

  const destination = getVal(`${scope}AdvDestInput`).trim();
  const startDate = getVal(`${scope}AdvDateInput`).trim();
  if (destination.length < 2) {
    showToast('กรุณาระบุสถานที่ปลายทางก่อนกดเช็กเส้นทางค่ะ', 'warning');
    return;
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate)) {
    showToast('กรุณาเลือกวันที่เดินทางให้ถูกต้องค่ะ', 'warning');
    return;
  }

  if (scope === 'home') {
    dailyBriefingState.customRouteMode = true;
    const backBtn = $id('homeAdvBackDailyBtn');
    if (backBtn) backBtn.classList.remove('hidden');
  }

  let matchedBooking = bookingCtx;
  if (!matchedBooking && scope === 'home') {
    const selectedId = getVal('homeAdvTripSelect');
    if (selectedId) {
      matchedBooking = appState.bookings.find((b) => b.id === selectedId);
    }
  }

  const btn = $id(`${scope}AdvCheckBtn`) as HTMLButtonElement | null;
  const resultBox = $id(`${scope}AdvResultBox`);
  const originalBtnHtml = btn ? btn.innerHTML : '';

  if (btn) {
    btn.disabled = true;
    btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> กำลังค้นหาเหตุการณ์...`;
  }
  if (resultBox) {
    resultBox.innerHTML = `
      <div class="p-4 text-center text-teal-800 space-y-1.5">
        <i class="fa-solid fa-route fa-beat text-xl text-teal-600"></i>
        <div class="font-heading font-semibold text-xs sm:text-sm">กำลังตรวจสอบข่าวจราจร ทางปิด อุบัติเหตุ ราคาน้ำมัน และสภาพอากาศปลายทาง...</div>
        <div class="text-[11px] text-slate-500">ปลายทาง: ${escapeHtmlAttr(destination)} • วันที่ ${escapeHtmlAttr(formatThaiDateShort(startDate))}</div>
      </div>
    `;
  }

  try {
    if (!getServerSessionBearerToken()) {
      await syncServerRbacSession(appState.currentUser);
    }
    const payloadBody = JSON.stringify({
      destination,
      startDate,
      endDate: matchedBooking?.endDate || startDate,
      purpose: matchedBooking?.purpose || '',
      vehicle: matchedBooking?.vehicle || '',
    });

    const callEndpoint = async () =>
      fetch('/api/driver-advisory', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${getServerSessionBearerToken()}`,
        },
        body: payloadBody,
      });

    let resp = await callEndpoint();
    if (resp.status === 401) {
      await syncServerRbacSession(appState.currentUser);
      if (getServerSessionBearerToken()) {
        resp = await callEndpoint();
      }
    }

    const resData = await resp.json().catch(() => null);
    if (!resp.ok || !resData) {
      const errMsg =
        (resData && typeof resData.error === 'string' && resData.error) ||
        'ไม่สามารถค้นหาข้อมูลเส้นทางและเหตุการณ์ล่าสุดได้ในขณะนี้ค่ะ';
      if (resultBox) {
        resultBox.innerHTML = `
          <div class="rounded-xl border border-rose-200 bg-rose-50 p-3 text-rose-700 text-xs flex items-start gap-2">
            <i class="fa-solid fa-circle-exclamation mt-0.5 shrink-0"></i>
            <span>${escapeHtmlAttr(errMsg)}</span>
          </div>
        `;
      }
      showToast(errMsg, 'error');
      return;
    }

    renderDriverAdvisoryResult(scope, resData as DriverAdvisoryResponse);
  } catch (err) {
    console.error('Driver advisory fetch error:', err);
    const errMsg = 'เชื่อมต่อเซิร์ฟเวอร์สำหรับค้นหาเหตุการณ์เส้นทางไม่สำเร็จ กรุณาลองใหม่อีกครั้งค่ะ';
    if (resultBox) {
      resultBox.innerHTML = `
        <div class="rounded-xl border border-rose-200 bg-rose-50 p-3 text-rose-700 text-xs flex items-start gap-2">
          <i class="fa-solid fa-triangle-exclamation mt-0.5 shrink-0"></i>
          <span>${escapeHtmlAttr(errMsg)}</span>
        </div>
      `;
    }
    showToast(errMsg, 'error');
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = originalBtnHtml;
    }
  }
}

dashboardHooks.refreshDriverAdvisoryTrips = populateDriverHomeAdvisoryTrips;

// =========================================================================
// 9. VEHICLE MILEAGE & FUEL CONTROL REGISTER (OFFICIAL A4 EXPORT)
// =========================================================================
export function persistVehicleLogs(singleLog: VehicleLogEntry | null = null): void {
  if (!window.CloudDB) return;
  if (singleLog) {
    window.CloudDB.saveVehicleLog(singleLog);
  } else {
    appState.vehicleLogs.forEach((item) => window.CloudDB.saveVehicleLog(item));
  }
}

export function convertNumberToThaiBahtText(amount: number | string): string {
  const num = Math.abs(parseFloat(String(amount)) || 0);
  if (num === 0) return 'ศูนย์บาทถ้วน';

  const thaiDigits = ['ศูนย์', 'หนึ่ง', 'สอง', 'สาม', 'สี่', 'ห้า', 'หก', 'เจ็ด', 'แปด', 'เก้า'];
  const thaiUnits = ['', 'สิบ', 'ร้อย', 'พัน', 'หมื่น', 'แสน', 'ล้าน'];

  function readIntGroup(nStr: string): string {
    let res = '';
    const len = nStr.length;
    for (let i = 0; i < len; i++) {
      const digit = parseInt(nStr[i], 10);
      const pos = len - 1 - i;
      if (digit === 0) continue;
      if (pos === 1 && digit === 1) {
        res += 'สิบ';
      } else if (pos === 1 && digit === 2) {
        res += 'ยี่สิบ';
      } else if (pos === 0 && digit === 1 && len > 1) {
        res += 'เอ็ด';
      } else {
        res += thaiDigits[digit] + thaiUnits[pos];
      }
    }
    return res;
  }

  function readFullInteger(intVal: number): string {
    if (intVal === 0) return '';
    const str = String(intVal);
    if (str.length <= 6) return readIntGroup(str);
    const head = str.slice(0, str.length - 6);
    const tail = str.slice(str.length - 6);
    return readFullInteger(parseInt(head, 10)) + 'ล้าน' + readIntGroup(tail);
  }

  const fixedStr = num.toFixed(2);
  const [intPartStr, decPartStr] = fixedStr.split('.');
  const intPart = parseInt(intPartStr, 10);
  const satangPart = parseInt(decPartStr, 10);

  let bahtText = intPart > 0 ? readFullInteger(intPart) + 'บาท' : '';
  if (satangPart === 0) {
    bahtText += 'ถ้วน';
  } else {
    bahtText += readFullInteger(satangPart) + 'สตางค์';
  }
  return bahtText;
}

export function switchLogbookDocumentType(docType: 'bk06' | 'fuel_usage' | 'fuel_purchase' | string): void {
  appState.activeLogbookDocType = docType;
  const sheets = ['bk06', 'fuel_usage', 'fuel_purchase'];
  sheets.forEach((key) => {
    const sheetEl = $id(`pLogSheet_${key}`);
    if (sheetEl) sheetEl.style.display = key === docType ? 'block' : 'none';

    const btnEl = $id(`logDocTypeBtn_${key}`);
    if (btnEl) {
      btnEl.className =
        key === docType
          ? 'py-2 px-1.5 rounded-lg bg-accent-600 text-white shadow transition text-center leading-tight'
          : 'py-2 px-1.5 rounded-lg bg-slate-700/80 text-slate-200 hover:bg-slate-700 transition text-center leading-tight';
    }
  });
  const quickBox = $id('bk06QuickHeaderBox');
  if (quickBox) {
    quickBox.classList.toggle('hidden', docType !== 'bk06');
  }
  renderLogbookPreviewAndList();
}

export function syncBk06QuickHeaderToMain(field: 'docNo' | 'docDate' | 'projectName', value: string): void {
  if (field === 'docNo') {
    setVal('logApprovalDocNo', value);
  } else if (field === 'docDate') {
    setVal('logApprovalDocDate', value);
  } else if (field === 'projectName') {
    setVal('logProjectNameInput', value);
  }
  renderLogbookPreviewAndList();
}

export function recalculateBk06InlineTable(evt?: Event): void {
  const tbody = $id('pBk06_tableBody');
  if (!tbody) return;
  const rows = tbody.querySelectorAll('tr');
  let grandTotal = 0;

  rows.forEach((tr) => {
    const cells = tr.querySelectorAll('td');
    if (cells.length < 6) return;
    const litersRaw = (cells[3].textContent || '').replace(/,/g, '').trim();
    const priceRaw = (cells[4].textContent || '').replace(/,/g, '').trim();
    const amountRaw = (cells[5].textContent || '').replace(/,/g, '').trim();

    const liters = parseFloat(litersRaw);
    const unitPrice = parseFloat(priceRaw);
    let rowAmount = parseFloat(amountRaw);

    const editedCell = evt && evt.target ? (evt.target as HTMLElement).closest('td') : null;
    const isEditingAmountDirectly = editedCell === cells[5];

    if (!isEditingAmountDirectly && !isNaN(liters) && !isNaN(unitPrice) && liters > 0 && unitPrice > 0) {
      rowAmount = liters * unitPrice;
      cells[5].textContent = rowAmount.toLocaleString('th-TH', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
    }

    if (!isNaN(rowAmount) && rowAmount > 0) {
      grandTotal += rowAmount;
    }
  });

  if (grandTotal > 0) {
    setText('pBk06_totalCost', grandTotal.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
    setText('pBk06_thaiBahtText', convertNumberToThaiBahtText(grandTotal));
  } else {
    setText('pBk06_totalCost', '\u00A0');
    setText('pBk06_thaiBahtText', '\u00A0');
  }
}

export function initLogbookMonthYearSelectors(): void {
  const mSel = $id('logFilterMonth') as HTMLSelectElement | null;
  const ySel = $id('logFilterYear') as HTMLSelectElement | null;
  if (mSel && mSel.options.length === 0) {
    mSel.innerHTML = THAI_MONTHS.map((name, idx) => `<option value="${idx}">${name}</option>`).join('');
  }
  if (ySel && ySel.options.length === 0) {
    const curY = new Date().getFullYear();
    const years = [curY - 1, curY, curY + 1];
    ySel.innerHTML = years.map((yr) => `<option value="${yr}">พ.ศ. ${yr + 543}</option>`).join('');
  }
  setVal('logFilterMonth', String(appState.currentMonth));
  setVal('logFilterYear', String(appState.currentYear));
}

export function switchLogbookLeftTab(tabName: 'entry' | 'header' | 'list'): void {
  const entryForm = $id('vehicleLogEntryForm');
  const headerPanel = $id('logbookHeaderSettingsPanel');
  const listPanel = $id('logbookSavedListPanel');
  if (entryForm) entryForm.classList.toggle('hidden', tabName !== 'entry');
  if (headerPanel) headerPanel.classList.toggle('hidden', tabName !== 'header');
  if (listPanel) listPanel.classList.toggle('hidden', tabName !== 'list');

  ['entry', 'header', 'list'].forEach((key) => {
    const btn = $id(`logTabBtn_${key}`);
    if (!btn) return;
    btn.className =
      key === tabName
        ? 'py-1.5 px-2 rounded-lg bg-accent-600 text-white shadow-xs transition text-center'
        : 'py-1.5 px-2 rounded-lg text-slate-700 hover:bg-white transition text-center';
  });
}

export function getLogbookHeaderStorageKey(): string {
  const m = getVal('logFilterMonth') || String(appState.currentMonth);
  const y = getVal('logFilterYear') || String(appState.currentYear);
  const budgetType = getVal('logFilterBudgetType') || 'all';
  return normalizeLogbookKey(`loghdr_${y}_${String(parseInt(m, 10) + 1).padStart(2, '0')}_${budgetType}`);
}

export function loadLogbookHeaderSettingsForSelection(): void {
  const key = getLogbookHeaderStorageKey();
  const m = getVal('logFilterMonth') || String(appState.currentMonth);
  const y = getVal('logFilterYear') || String(appState.currentYear);
  const budgetType = getVal('logFilterBudgetType') || 'all';
  const legacyKey = `loghdr_${y}_${String(parseInt(m, 10) + 1).padStart(2, '0')}_${budgetType}`;
  const saved = (appState.logbookSettings && (appState.logbookSettings[key] || appState.logbookSettings[legacyKey])) || null;
  const todayThai = formatThaiDateFull(new Date().toISOString().split('T')[0]);

  if (saved) {
    setVal('logApprovalDocNo', saved.docNo || '');
    setVal('logApprovalDocDate', saved.docDate || '');
    setVal('logProjectNameInput', saved.projectName || '');
    setVal('bk06QuickDocNo', saved.docNo || '');
    setVal('bk06QuickDocDate', saved.docDate || '');
    setVal('bk06QuickProjectName', saved.projectName || '');
    setVal('logApprovedBudgetLimit', saved.budgetLimit || '');
    setVal('logCarriedForwardBudget', saved.carriedForward !== undefined ? String(saved.carriedForward) : '0');
    setVal(
      'logRecorderNameInput',
      saved.recorderName ||
        (isLoggedIn() && appState.currentUser ? appState.currentUser.displayName : 'นายอัศวเทวินทร์ ไพบูลย์')
    );
    setVal(
      'logRecorderPosInput',
      saved.recorderPos ||
        (isLoggedIn() && appState.currentUser ? appState.currentUser.position || 'พนักงานบริการ' : 'พนักงานบริการ')
    );
    setVal('logReviewerNameInput', saved.reviewerName || 'นางสาวมัณฑิกา ประชากิจ');
    setVal('logReviewerPosInput', saved.reviewerPos || 'นักวิชาการสาธารณสุขชำนาญการ');
    setVal('logPrintDateInput', saved.printDate || todayThai);
  } else {
    setVal('logApprovalDocNo', '');
    setVal('logApprovalDocDate', '');
    setVal('logProjectNameInput', '');
    setVal('bk06QuickDocNo', '');
    setVal('bk06QuickDocDate', '');
    setVal('bk06QuickProjectName', '');
    setVal('logApprovedBudgetLimit', '');
    setVal('logCarriedForwardBudget', '0');
    setVal(
      'logRecorderNameInput',
      isLoggedIn() && appState.currentUser ? appState.currentUser.displayName : 'นายอัศวเทวินทร์ ไพบูลย์'
    );
    setVal(
      'logRecorderPosInput',
      isLoggedIn() && appState.currentUser
        ? appState.currentUser.position || lookupStaffPosition(appState.currentUser.displayName)
        : 'พนักงานบริการ'
    );
    setVal('logReviewerNameInput', 'นางสาวมัณฑิกา ประชากิจ');
    setVal('logReviewerPosInput', 'นักวิชาการสาธารณสุขชำนาญการ');
    setVal('logPrintDateInput', todayThai);
  }
}

export async function saveLogbookHeaderSettings(): Promise<void> {
  if (!isLoggedIn()) {
    showToast('กรุณาเข้าสู่ระบบก่อนบันทึกหัวกระดาษค่ะ', 'warning');
    openLoginModal();
    return;
  }
  if (!canAccessAllReports() && !isVehicleSupervisor()) {
    showToast('เฉพาะหัวหน้างานหรือผู้ได้รับสิทธิ์ทำรายงานเท่านั้นที่สามารถแก้ไขหัวกระดาษและผู้ลงนามรวมได้ค่ะ', 'error');
    return;
  }
  const key = getLogbookHeaderStorageKey();
  const payload: LogbookHeaderSettings = {
    id: key,
    docNo: getVal('logApprovalDocNo').trim(),
    docDate: getVal('logApprovalDocDate').trim(),
    projectName: getVal('logProjectNameInput').trim(),
    budgetLimit: getVal('logApprovedBudgetLimit').trim(),
    carriedForward: parseFloat(getVal('logCarriedForwardBudget')) || 0,
    recorderName: getVal('logRecorderNameInput').trim() || 'นายอัศวเทวินทร์ ไพบูลย์',
    recorderPos: getVal('logRecorderPosInput').trim() || 'พนักงานบริการ',
    reviewerName: getVal('logReviewerNameInput').trim() || 'นางสาวมัณฑิกา ประชากิจ',
    reviewerPos: getVal('logReviewerPosInput').trim() || 'นักวิชาการสาธารณสุขชำนาญการ',
    printDate: getVal('logPrintDateInput').trim(),
    updatedAt: new Date().toISOString(),
  };
  appState.logbookSettings[key] = payload;
  if (window.CloudDB && typeof window.CloudDB.saveLogbookSettings === 'function') {
    await window.CloudDB.saveLogbookSettings(payload);
  }
  renderLogbookPreviewAndList();
  recordActivityLog(
    'driver',
    'ตั้งค่าหัวกระดาษ บก.06',
    `บันทึกหัวกระดาษรายงานน้ำมัน (${payload.docNo || key})`,
    key
  );
  showToast('บันทึกค่าหัวกระดาษและผู้ลงนามเรียบร้อยแล้ว', 'success');
}

export function handleLogbookFilterChange(): void {
  loadLogbookHeaderSettingsForSelection();
  renderLogbookPreviewAndList();
}

export function populateLogBookingSelector(selectedBookingId = ''): void {
  const sel = $id('logBookingSelector') as HTMLSelectElement | null;
  if (!sel) return;
  const driverOnlyScope =
    appState.currentUser && !canAccessAllReports() && !isVehicleSupervisor() && !canDispatchVehicles();
  const sorted = [...appState.bookings]
    .filter((b) => {
      if (b.status === 'rejected') return false;
      if (driverOnlyScope) {
        return stripThaiPrefix(b.driver) === stripThaiPrefix(appState.currentUser!.displayName);
      }
      return true;
    })
    .sort((a, b) => (b.startDate || '').localeCompare(a.startDate || ''));

  sel.innerHTML =
    `<option value="">-- บันทึกอิสระ / เติมน้ำมันทั่วไป --</option>` +
    sorted
      .map(
        (b) =>
          `<option value="${escapeHtmlAttr(b.id)}">${formatThaiDateShort(b.startDate)} • ${escapeHtmlAttr(b.location)} (${escapeHtmlAttr(stripThaiPrefix(b.requester))})</option>`
      )
      .join('');
  if (selectedBookingId) sel.value = selectedBookingId;
}

export function openVehicleLogbookModal(linkedBookingId = '', defaultDocType = ''): void {
  if (!isLoggedIn() || !appState.currentUser) {
    showToast('กรุณาเข้าสู่ระบบก่อนใช้งานบันทึกไมล์/น้ำมัน และแบบ บก. 06 ค่ะ', 'warning');
    openLoginModal();
    return;
  }
  if (!canAccessLogbookAndForm4()) {
    showToast('เฉพาะ Super Admin หัวหน้างาน และพนักงานขับรถเท่านั้นที่สามารถเข้าใช้งานบันทึกไมล์และ บก.06 ได้ค่ะ', 'error');
    return;
  }
  const driverOnlyScope = !canAccessAllReports() && !isVehicleSupervisor() && !canDispatchVehicles();

  initLogbookMonthYearSelectors();
  populateLogBookingSelector(linkedBookingId);
  switchLogbookLeftTab('entry');
  resetLogbookEntryForm();

  const headerTabBtn = $id('logTabBtn_header');
  const quickSaveBtn = $id('bk06QuickHeaderSaveBtn');
  const driverInputEl = $id('logDriverInput') as HTMLSelectElement | null;
  if (headerTabBtn) headerTabBtn.classList.toggle('hidden', driverOnlyScope);
  if (quickSaveBtn) quickSaveBtn.classList.toggle('hidden', driverOnlyScope);
  if (driverInputEl) {
    if (driverOnlyScope) {
      setVal('logDriverInput', appState.currentUser.displayName);
      driverInputEl.disabled = true;
    } else {
      driverInputEl.disabled = false;
    }
  }

  if (linkedBookingId) {
    setVal('logBookingSelector', linkedBookingId);
    handleLogBookingSelectChange();
  }

  loadLogbookHeaderSettingsForSelection();
  const targetDocType = defaultDocType || (driverOnlyScope ? 'fuel_usage' : appState.activeLogbookDocType || 'bk06');
  switchLogbookDocumentType(targetDocType);

  openModal('vehicleLogbookModal');
  renderLogbookPreviewAndList();
  setTimeout(() => setLogbookZoom(zoomState.logbook), 60);
}

export function resetLogbookEntryForm(): void {
  setVal('logEntryId', '');
  setVal('logLinkedBookingId', '');
  setVal('logBookingSelector', '');
  const linkedBadge = $id('logLinkedBadge');
  if (linkedBadge) linkedBadge.classList.add('hidden');

  const todayStr = new Date().toISOString().split('T')[0];
  const driverOnlyScope =
    appState.currentUser && !canAccessAllReports() && !isVehicleSupervisor() && !canDispatchVehicles();
  setVal('logVehicleInput', LOCKED_VEHICLES[0].name);
  setVal(
    'logDriverInput',
    driverOnlyScope && appState.currentUser ? appState.currentUser.displayName : LOCKED_DRIVERS[0].name
  );
  setVal('logRequesterInput', isLoggedIn() && appState.currentUser ? appState.currentUser.displayName : '');
  setVal('logDestinationInput', '');
  setVal('logPurposeInput', '');
  setVal('logDepartDateInput', todayStr);
  setVal('logDepartTimeInput', '08:30');
  setVal('logReturnDateInput', todayStr);
  setVal('logReturnTimeInput', '16:30');
  setVal('logEndMileInput', '');
  setVal('logDistanceInput', '0');
  setVal('logBudgetCategoryInput', 'งบไปราชการ');
  setVal('logFuelTypeInput', 'ดีเซล B7');

  const billsContainer = $id('logFuelBillsContainer');
  if (billsContainer) billsContainer.innerHTML = '';
  addLogFuelBillRow('', '', '', '');
  autoFillLastOdometer(false);
}

export function handleLogBookingSelectChange(): void {
  const bkId = getVal('logBookingSelector');
  const badge = $id('logLinkedBadge');
  if (!bkId) {
    setVal('logLinkedBookingId', '');
    if (badge) badge.classList.add('hidden');
    return;
  }
  const bk = appState.bookings.find((b) => b.id === bkId);
  if (!bk) return;

  setVal('logLinkedBookingId', bk.id);
  if (badge) badge.classList.remove('hidden');
  setVal('logVehicleInput', bk.vehicle || LOCKED_VEHICLES[0].name);
  setVal('logDriverInput', bk.driver || LOCKED_DRIVERS[0].name);
  setVal('logRequesterInput', bk.requester || '');
  setVal('logDestinationInput', bk.location || '');
  setVal('logPurposeInput', bk.purpose || '');
  setVal('logDepartDateInput', bk.startDate || '');
  setVal('logDepartTimeInput', bk.startTime || '08:30');
  setVal('logReturnDateInput', bk.endDate || bk.startDate || '');
  setVal('logReturnTimeInput', bk.endTime || '16:30');

  autoFillLastOdometer(false);
  const startMile = parseFloat(getVal('logStartMileInput')) || 0;
  const estDist = Number(bk.distance) || 0;
  if (estDist > 0) {
    setVal('logEndMileInput', String(startMile + estDist));
    calcLogbookDistance();
  }
  if (Number(bk.fuelCost) > 0) {
    const billsContainer = $id('logFuelBillsContainer');
    if (billsContainer) billsContainer.innerHTML = '';
    const defaultPrice = parseFloat(getVal('fuelPriceInput')) || 33.5;
    const estLiters = (Number(bk.fuelCost) / defaultPrice).toFixed(2);
    addLogFuelBillRow(estLiters, defaultPrice.toFixed(2), String(bk.fuelCost), '');
  }
}

export function handleLogVehicleSelectChange(): void {
  autoFillLastOdometer(false);
}

export function autoFillLastOdometer(showFeedback = false): void {
  const veh = getVal('logVehicleInput');
  const currentEditId = getVal('logEntryId');
  const matchingLogs = appState.vehicleLogs
    .filter((lg) => lg.vehicle === veh && lg.id !== currentEditId && Number(lg.endMile) > 0)
    .sort((a, b) => (Number(b.endMile) || 0) - (Number(a.endMile) || 0));

  if (matchingLogs.length > 0) {
    const latestEnd = matchingLogs[0].endMile;
    setVal('logStartMileInput', String(latestEnd));
    calcLogbookDistance();
    if (showFeedback) {
      showToast(`ดึงเลขไมล์ล่าสุดของรถคันนี้ (${Number(latestEnd).toLocaleString()}) เรียบร้อยแล้ว`, 'info');
    }
  } else {
    setVal('logStartMileInput', '0');
    if (showFeedback) {
      showToast('ยังไม่มีประวัติเลขไมล์ก่อนหน้าของรถคันนี้ (ตั้งค่าเริ่มต้นเป็น 0)', 'info');
    }
  }
}

export function calcLogbookDistance(): void {
  const s = parseFloat(getVal('logStartMileInput')) || 0;
  const e = parseFloat(getVal('logEndMileInput')) || 0;
  const dist = Math.max(0, e - s);
  setVal('logDistanceInput', String(dist));
}

export function handleFuelBillFieldInput(inputEl: HTMLElement, changedField: 'liters' | 'unitPrice' | 'cost'): void {
  const row = inputEl.closest('.log-fuel-bill-row');
  if (!row) return;
  const litersEl = row.querySelector('.bill-liters') as HTMLInputElement;
  const priceEl = row.querySelector('.bill-unit-price') as HTMLInputElement;
  const costEl = row.querySelector('.bill-cost') as HTMLInputElement;

  const l = parseFloat(litersEl.value) || 0;
  const p = parseFloat(priceEl.value) || 0;
  const c = parseFloat(costEl.value) || 0;

  if (changedField === 'unitPrice' && l > 0 && p > 0) {
    costEl.value = (l * p).toFixed(2);
  } else if (changedField === 'liters') {
    if (p > 0 && l > 0) {
      costEl.value = (l * p).toFixed(2);
    } else if (c > 0 && l > 0) {
      priceEl.value = (c / l).toFixed(2);
    }
  } else if (changedField === 'cost' && l > 0 && c > 0) {
    priceEl.value = (c / l).toFixed(2);
  }
  recalcLogFuelBills();
}

export function addLogFuelBillRow(liters = '', unitPrice = '', cost = '', receipt = ''): void {
  const container = $id('logFuelBillsContainer');
  if (!container) return;

  let computedUnitPrice = unitPrice;
  if (!computedUnitPrice && parseFloat(liters) > 0 && parseFloat(cost) > 0) {
    computedUnitPrice = (parseFloat(cost) / parseFloat(liters)).toFixed(2);
  }

  const row = document.createElement('div');
  row.className = 'log-fuel-bill-row grid grid-cols-12 gap-1 items-center bg-white p-1.5 rounded-lg border border-orange-200';
  row.innerHTML = `
    <div class="col-span-3">
      <input type="number" step="0.01" min="0" value="${escapeHtmlAttr(liters)}" oninput="handleFuelBillFieldInput(this, 'liters')" placeholder="ลิตร"
        class="bill-liters w-full rounded border border-slate-300 px-1.5 py-1 text-xs font-mono text-right">
    </div>
    <div class="col-span-3">
      <input type="number" step="0.01" min="0" value="${escapeHtmlAttr(computedUnitPrice)}" oninput="handleFuelBillFieldInput(this, 'unitPrice')" placeholder="ราคา/ล."
        class="bill-unit-price w-full rounded border border-slate-300 px-1.5 py-1 text-xs font-mono text-right text-slate-700">
    </div>
    <div class="col-span-3">
      <input type="number" step="0.01" min="0" value="${escapeHtmlAttr(cost)}" oninput="handleFuelBillFieldInput(this, 'cost')" placeholder="รวม (บ.)"
        class="bill-cost w-full rounded border border-slate-300 px-1.5 py-1 text-xs font-mono text-right font-bold">
    </div>
    <div class="col-span-2">
      <input type="text" value="${escapeHtmlAttr(receipt)}" placeholder="เลขบิล"
        class="bill-receipt w-full rounded border border-slate-300 px-1.5 py-1 text-xs">
    </div>
    <div class="col-span-1 text-center">
      <button type="button" onclick="removeLogFuelBillRow(this)" class="text-rose-500 hover:text-rose-700 text-xs" title="ลบบิลนี้">
        <i class="fa-solid fa-xmark"></i>
      </button>
    </div>
  `;
  container.appendChild(row);
  recalcLogFuelBills();
}

export function removeLogFuelBillRow(btnEl: HTMLElement): void {
  const container = $id('logFuelBillsContainer');
  if (!container) return;
  if (container.querySelectorAll('.log-fuel-bill-row').length <= 1) {
    const row = btnEl.closest('.log-fuel-bill-row');
    if (row) {
      (row.querySelector('.bill-liters') as HTMLInputElement).value = '';
      (row.querySelector('.bill-unit-price') as HTMLInputElement).value = '';
      (row.querySelector('.bill-cost') as HTMLInputElement).value = '';
      (row.querySelector('.bill-receipt') as HTMLInputElement).value = '';
    }
  } else {
    btnEl.closest('.log-fuel-bill-row')?.remove();
  }
  recalcLogFuelBills();
}

export function recalcLogFuelBills(): void {
  const rows = document.querySelectorAll('#logFuelBillsContainer .log-fuel-bill-row');
  let totalLiters = 0;
  let totalCost = 0;
  rows.forEach((r) => {
    totalLiters += parseFloat((r.querySelector('.bill-liters') as HTMLInputElement)?.value || '0') || 0;
    totalCost += parseFloat((r.querySelector('.bill-cost') as HTMLInputElement)?.value || '0') || 0;
  });
  setText('logFuelBillCountText', String(rows.length));
  setText('logFuelTotalLitersDisplay', totalLiters.toFixed(2));
  setText(
    'logFuelTotalCostDisplay',
    totalCost.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  );
}

export async function saveVehicleLogEntry(e: Event): Promise<void> {
  e.preventDefault();
  if (!isLoggedIn() || !appState.currentUser) {
    showToast('กรุณาเข้าสู่ระบบก่อนบันทึกเลขไมล์และน้ำมันค่ะ', 'warning');
    openLoginModal();
    return;
  }
  if (!canAccessLogbookAndForm4()) {
    showToast('คุณไม่มีสิทธิ์บันทึกเลขไมล์และน้ำมันค่ะ', 'error');
    return;
  }
  const driverOnlyScope = !canAccessAllReports() && !isVehicleSupervisor() && !canDispatchVehicles();
  const entryId = getVal('logEntryId');
  const bookingId = getVal('logLinkedBookingId');
  const vehicle = getVal('logVehicleInput');
  const driver = driverOnlyScope ? appState.currentUser.displayName : getVal('logDriverInput');
  if (!(await authorizeServerAction('booking.closeTrip', { targetDriver: driver }))) {
    return;
  }
  const requester = getVal('logRequesterInput').trim();
  const destination = getVal('logDestinationInput').trim();
  const purpose = getVal('logPurposeInput').trim();
  const departDate = getVal('logDepartDateInput');
  const departTime = getVal('logDepartTimeInput') || '08:30';
  const returnDate = getVal('logReturnDateInput') || departDate;
  const returnTime = getVal('logReturnTimeInput') || '16:30';
  const startMile = parseFloat(getVal('logStartMileInput')) || 0;
  const endMileRaw = getVal('logEndMileInput').trim();
  const endMile = endMileRaw === '' ? startMile : parseFloat(endMileRaw) || 0;
  const distance = Math.max(0, endMile - startMile);
  const budgetCategory = getVal('logBudgetCategoryInput') || 'งบไปราชการ';
  const fuelType = getVal('logFuelTypeInput').trim() || 'ดีเซล B7';

  const bills: FuelBillItem[] = [];
  let fuelLiters = 0;
  let fuelCost = 0;
  document.querySelectorAll('#logFuelBillsContainer .log-fuel-bill-row').forEach((r) => {
    const l = parseFloat((r.querySelector('.bill-liters') as HTMLInputElement)?.value || '0') || 0;
    let uPrice = parseFloat((r.querySelector('.bill-unit-price') as HTMLInputElement)?.value || '0') || 0;
    const c = parseFloat((r.querySelector('.bill-cost') as HTMLInputElement)?.value || '0') || 0;
    const rec = ((r.querySelector('.bill-receipt') as HTMLInputElement)?.value || '').trim();
    if (uPrice === 0 && l > 0 && c > 0) {
      uPrice = Number((c / l).toFixed(2));
    }
    if (l > 0 || c > 0 || rec) {
      bills.push({ liters: l, unitPrice: uPrice, cost: c, receipt: rec });
      fuelLiters += l;
      fuelCost += c;
    }
  });

  const existingLog = entryId ? appState.vehicleLogs.find((item) => item.id === entryId) : null;

  const payload: VehicleLogEntry = {
    id: entryId || 'lg_' + Date.now(),
    bookingId,
    vehicle,
    driver,
    requester,
    destination,
    purpose,
    departDate,
    departTime,
    returnDate,
    returnTime,
    startMile,
    endMile,
    distance,
    budgetCategory,
    fuelType,
    bills,
    fuelLiters: Number(fuelLiters.toFixed(2)),
    fuelCost: Number(fuelCost.toFixed(2)),
    createdAt: existingLog?.createdAt || new Date().toISOString(),
  };

  const existingIdx = appState.vehicleLogs.findIndex((item) => item.id === payload.id);
  if (existingIdx >= 0) {
    appState.vehicleLogs[existingIdx] = payload;
  } else {
    appState.vehicleLogs.push(payload);
  }

  if (bookingId) {
    const bk = appState.bookings.find((b) => b.id === bookingId);
    if (bk) {
      bk.distance = distance;
      if (fuelCost > 0) bk.fuelCost = fuelCost;
      if (bk.status === 'approved') {
        bk.status = 'completed';
        bk.closedBy = appState.currentUser.displayName;
        bk.closedAt = new Date().toISOString();
      }
      persistBookings(bk);
    }
  }

  const dObj = new Date(payload.departDate);
  if (!isNaN(dObj.getTime())) {
    setVal('logFilterMonth', String(dObj.getMonth()));
    setVal('logFilterYear', String(dObj.getFullYear()));
  }

  persistVehicleLogs(payload);
  syncMileageLogToForm4(payload);
  populateLogBookingSelector('');
  resetLogbookEntryForm();
  renderLogbookPreviewAndList();
  renderDashboard();
  updateOperatorUIAndPermissions();
  recordActivityLog(
    'driver',
    entryId ? 'แก้ไขเลขไมล์และบิลน้ำมัน' : 'บันทึกเลขไมล์และบิลน้ำมัน',
    `${payload.destination || payload.vehicle} • เลขไมล์ ${payload.startMile.toLocaleString()}-${payload.endMile.toLocaleString()} (${payload.distance.toLocaleString()} กม.) • ค่าน้ำมัน ${payload.fuelCost.toLocaleString()} บ.`,
    payload.bookingId || payload.id
  );
  showToast(`บันทึกเลขไมล์ (${endMile.toLocaleString()}) และถ่ายโอนข้อมูลเข้าแบบฟอร์มเรียบร้อยแล้ว`, 'success');
}

export function openForm4FromLogbook(): void {
  const m = getVal('logFilterMonth') || String(appState.currentMonth);
  const y = getVal('logFilterYear') || String(appState.currentYear);
  const vehFilter = getVal('logFilterVehicle');
  closeModal('vehicleLogbookModal');
  openForm4Modal('');
  setVal('f4FilterMonth', m);
  setVal('f4FilterYear', y);
  if (vehFilter && vehFilter !== 'all') {
    setVal('f4FilterVehicle', vehFilter);
  }
  handleForm4VehicleFilterChange();
}

export function getFilteredVehicleLogsForSelection(): VehicleLogEntry[] {
  const m = parseInt(getVal('logFilterMonth'), 10);
  const y = parseInt(getVal('logFilterYear'), 10);
  const veh = getVal('logFilterVehicle') || 'all';
  const budgetType = getVal('logFilterBudgetType') || 'all';
  const driverOnlyScope =
    appState.currentUser && !canAccessAllReports() && !isVehicleSupervisor() && !canDispatchVehicles();

  return appState.vehicleLogs
    .filter((lg) => {
      if (driverOnlyScope && stripThaiPrefix(lg.driver) !== stripThaiPrefix(appState.currentUser!.displayName)) {
        return false;
      }
      const d = new Date(lg.departDate);
      if (isNaN(d.getTime())) return false;
      const matchMonth = d.getMonth() === m && d.getFullYear() === y;
      const matchVeh = veh === 'all' || lg.vehicle === veh;
      const matchBudget = budgetType === 'all' || (lg.budgetCategory || 'งบไปราชการ') === budgetType;
      return matchMonth && matchVeh && matchBudget;
    })
    .sort((a, b) => (a.departDate || '').localeCompare(b.departDate || ''));
}

export function renderLogbookPreviewAndList(): void {
  const m = parseInt(getVal('logFilterMonth'), 10);
  const y = parseInt(getVal('logFilterYear'), 10);
  const thaiYear = (isNaN(y) ? appState.currentYear : y) + 543;
  const monthName = THAI_MONTHS[isNaN(m) ? appState.currentMonth : m] || '';
  const vehFilter = getVal('logFilterVehicle') || 'all';
  const budgetFilter = getVal('logFilterBudgetType') || 'all';
  const blankChk = $id('logBlankTemplateChk') as HTMLInputElement | null;
  const isBlankTemplate = Boolean(blankChk && blankChk.checked);

  const logs = isBlankTemplate ? [] : getFilteredVehicleLogsForSelection();
  setText('logTabCountText', String(logs.length));
  setText('logMonthCountBadge', `${logs.length} รายการ`);

  const savedListEl = $id('logSavedEntriesList');
  if (savedListEl) {
    if (logs.length === 0) {
      savedListEl.innerHTML = `<div class="p-4 text-center text-slate-400 bg-slate-50 rounded-xl border border-slate-200">ยังไม่มีรายการบันทึกในเดือนนี้</div>`;
    } else {
      savedListEl.innerHTML = logs
        .map(
          (lg, idx) => `
        <div class="p-2.5 bg-white border border-slate-200 rounded-xl space-y-1">
          <div class="flex items-center justify-between gap-2">
            <span class="font-heading font-bold text-slate-800 truncate">${idx + 1}. ${escapeHtmlAttr(lg.destination)}</span>
            <span class="text-[11px] font-semibold text-accent-700 shrink-0">${formatThaiDateShort(lg.departDate)}</span>
          </div>
          <div class="text-[11px] text-slate-600">${escapeHtmlAttr(lg.vehicle)} • พขร.: ${escapeHtmlAttr(lg.driver)}</div>
          <div class="flex items-center justify-between text-[11px] pt-1 border-t border-slate-100">
            <span class="text-moph-700 font-mono">ไมล์: ${Number(lg.startMile || 0).toLocaleString()} - ${Number(lg.endMile || 0).toLocaleString()} (${Number(lg.distance || 0).toLocaleString()} กม.)</span>
            <span class="font-bold text-accent-600">${Number(lg.fuelCost || 0).toLocaleString('th-TH', { minimumFractionDigits: 2 })} บ.</span>
          </div>
          <div class="flex justify-end gap-1 pt-1">
            <button type="button" onclick="editVehicleLogEntry('${escapeHtmlAttr(lg.id)}')" class="px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold">แก้ไข</button>
            <button type="button" onclick="deleteVehicleLogEntry('${escapeHtmlAttr(lg.id)}')" class="px-2 py-0.5 rounded bg-rose-50 hover:bg-rose-100 text-rose-600 text-[11px] font-semibold">ลบ</button>
          </div>
        </div>
      `
        )
        .join('');
    }
  }

  const docNo = getVal('logApprovalDocNo').trim();
  const docDate = getVal('logApprovalDocDate').trim();
  const projectName = getVal('logProjectNameInput').trim();
  const budgetLimit = getVal('logApprovedBudgetLimit').trim();
  const carriedForward = parseFloat(getVal('logCarriedForwardBudget')) || 0;
  const recorderName = getVal('logRecorderNameInput').trim() || 'นายอัศวเทวินทร์ ไพบูลย์';
  const recorderPos = getVal('logRecorderPosInput').trim() || 'พนักงานบริการ';
  const reviewerName = getVal('logReviewerNameInput').trim() || 'นางสาวมัณฑิกา ประชากิจ';
  const reviewerPos = getVal('logReviewerPosInput').trim() || 'นักวิชาการสาธารณสุขชำนาญการ';
  const printDate = getVal('logPrintDateInput').trim() || formatThaiDateFull(new Date().toISOString().split('T')[0]);

  const billRows: Array<{
    log: VehicleLogEntry;
    liters: number;
    unitPrice: number;
    cost: number;
    receipt: string;
  }> = [];

  logs.forEach((lg) => {
    const bills =
      Array.isArray(lg.bills) && lg.bills.length > 0
        ? lg.bills
        : Number(lg.fuelCost) > 0 || Number(lg.fuelLiters) > 0
          ? [{ liters: lg.fuelLiters || 0, unitPrice: 0, cost: lg.fuelCost || 0, receipt: '' }]
          : [];
    bills.forEach((b) => {
      const liters = Number(b.liters) || 0;
      const cost = Number(b.cost) || 0;
      const unitPrice = Number(b.unitPrice) || (liters > 0 && cost > 0 ? cost / liters : 0);
      billRows.push({
        log: lg,
        liters,
        unitPrice,
        cost,
        receipt: b.receipt || '-',
      });
    });
  });

  // 1) Sheet 1: แบบ บก. 06
  setText('pBk06_docNo', isBlankTemplate ? '\u00A0' : docNo || '\u00A0');
  setText('pBk06_docDate', isBlankTemplate ? '\u00A0' : docDate || '\u00A0');
  setText('pBk06_projectName', isBlankTemplate ? '\u00A0' : projectName || '\u00A0');
  setText('pBk06_recorderName', recorderName);
  setText('pBk06_recorderPos', recorderPos);
  setText('pBk06_reviewerName', reviewerName);
  setText('pBk06_reviewerPos', reviewerPos);

  const bk06Body = $id('pBk06_tableBody');
  let bk06TotalCost = 0;
  if (bk06Body) {
    const minRows = Math.max(15, billRows.length);
    let html = '';
    for (let i = 0; i < minRows; i++) {
      const item = billRows[i];
      if (item) {
        bk06TotalCost += item.cost;
        const plateShort = (item.log.vehicle || '')
          .replace(/^(รถตู้|รถกระบะ)\s*/, '')
          .replace(/\s*กรุงเทพมหานคร$/, '')
          .trim();
        html += `
          <tr>
            <td contenteditable="true" style="border: 1px solid #000; padding: 4px 2px; text-align: center;">${i + 1}</td>
            <td contenteditable="true" style="border: 1px solid #000; padding: 4px 3px; text-align: center;">${formatThaiDateShort(item.log.departDate)}</td>
            <td contenteditable="true" style="border: 1px solid #000; padding: 4px 4px; text-align: left;">${escapeHtmlAttr(item.log.fuelType || 'ดีเซล B7')}${plateShort ? ` (${escapeHtmlAttr(plateShort)})` : ''}</td>
            <td contenteditable="true" style="border: 1px solid #000; padding: 4px 3px; text-align: right;">${item.liters > 0 ? item.liters.toFixed(2) : '-'}</td>
            <td contenteditable="true" style="border: 1px solid #000; padding: 4px 3px; text-align: right;">${item.unitPrice > 0 ? item.unitPrice.toFixed(2) : '-'}</td>
            <td contenteditable="true" style="border: 1px solid #000; padding: 4px 3px; text-align: right;">${item.cost > 0 ? item.cost.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '-'}</td>
            <td contenteditable="true" style="border: 1px solid #000; padding: 4px 3px; text-align: center; font-size: 11pt;">${escapeHtmlAttr(item.log.driver || '')}</td>
            <td contenteditable="true" style="border: 1px solid #000; padding: 4px 3px; text-align: left; font-size: 11pt;">${escapeHtmlAttr(item.log.destination)}</td>
          </tr>
        `;
      } else {
        html += `
          <tr style="height: 23px;">
            <td contenteditable="true" style="border: 1px solid #000; padding: 3px 2px; text-align: center;">&nbsp;</td>
            <td contenteditable="true" style="border: 1px solid #000; padding: 3px 3px;"></td>
            <td contenteditable="true" style="border: 1px solid #000; padding: 3px 4px;"></td>
            <td contenteditable="true" style="border: 1px solid #000; padding: 3px 3px;"></td>
            <td contenteditable="true" style="border: 1px solid #000; padding: 3px 3px;"></td>
            <td contenteditable="true" style="border: 1px solid #000; padding: 3px 3px;"></td>
            <td contenteditable="true" style="border: 1px solid #000; padding: 3px 3px;"></td>
            <td contenteditable="true" style="border: 1px solid #000; padding: 3px 3px;"></td>
          </tr>
        `;
      }
    }
    bk06Body.innerHTML = html;
  }
  if (bk06TotalCost > 0) {
    setText(
      'pBk06_totalCost',
      bk06TotalCost.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    );
    setText('pBk06_thaiBahtText', convertNumberToThaiBahtText(bk06TotalCost));
  } else {
    setText('pBk06_totalCost', '\u00A0');
    setText('pBk06_thaiBahtText', '\u00A0');
  }

  // 2) Sheet 2: ทะเบียนควบคุมการใช้น้ำมันเชื้อเพลิง
  const vehInfo = LOCKED_VEHICLES.find((v) => v.name === vehFilter);
  setText('pUsage_vehType', isBlankTemplate ? '\u00A0' : vehInfo ? vehInfo.type : 'รถยนต์ราชการ');
  setText('pUsage_vehPlate', isBlankTemplate ? '\u00A0' : vehInfo ? vehInfo.plate : 'ทุกหมายเลขทะเบียน');
  setText('pUsage_monthYear', isBlankTemplate ? '\u00A0' : `${monthName} ${thaiYear}`);
  setText('pUsage_recorderName', recorderName);
  setText('pUsage_recorderPos', recorderPos);
  setText('pUsage_reviewerName', reviewerName);
  setText('pUsage_reviewerPos', reviewerPos);

  const usageBody = $id('pUsage_tableBody');
  let usageTotalKm = 0;
  let usageTotalLiters = 0;
  let usageTotalCost = 0;
  if (usageBody) {
    const minRows = Math.max(16, logs.length);
    let html = '';
    for (let i = 0; i < minRows; i++) {
      const lg = logs[i];
      if (lg) {
        const dist = Number(lg.distance) || 0;
        const liters = Number(lg.fuelLiters) || 0;
        const cost = Number(lg.fuelCost) || 0;
        usageTotalKm += dist;
        usageTotalLiters += liters;
        usageTotalCost += cost;
        const receiptsStr = (lg.bills || []).map((b) => b.receipt).filter(Boolean).join(', ') || '-';
        const mileRange =
          lg.startMile || lg.endMile
            ? `${Number(lg.startMile || 0).toLocaleString()} - ${Number(lg.endMile || 0).toLocaleString()}`
            : '-';
        html += `
          <tr>
            <td contenteditable="true" style="border: 1px solid #000; padding: 4px 2px; text-align: center;">${i + 1}</td>
            <td contenteditable="true" style="border: 1px solid #000; padding: 4px 2px; text-align: center;">${formatThaiDateShort(lg.departDate)}</td>
            <td contenteditable="true" style="border: 1px solid #000; padding: 4px 2px; text-align: center;">${escapeHtmlAttr(receiptsStr)}</td>
            <td contenteditable="true" style="border: 1px solid #000; padding: 4px 2px; text-align: center; font-size: 9.5pt;">${mileRange}</td>
            <td contenteditable="true" style="border: 1px solid #000; padding: 4px 2px; text-align: right;">${dist > 0 ? dist.toLocaleString() : '-'}</td>
            <td contenteditable="true" style="border: 1px solid #000; padding: 4px 2px; text-align: right;">${liters > 0 ? liters.toFixed(2) : '-'}</td>
            <td contenteditable="true" style="border: 1px solid #000; padding: 4px 2px; text-align: right;">${cost > 0 ? cost.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '-'}</td>
            <td contenteditable="true" style="border: 1px solid #000; padding: 4px 3px; text-align: left;">${escapeHtmlAttr(lg.destination)}</td>
            <td contenteditable="true" style="border: 1px solid #000; padding: 4px 2px; text-align: center; font-size: 10pt;">${escapeHtmlAttr(lg.driver || '')}</td>
            <td contenteditable="true" style="border: 1px solid #000; padding: 4px 2px; text-align: left; font-size: 10pt;">${escapeHtmlAttr(lg.purpose || '')}</td>
          </tr>
        `;
      } else {
        html += `
          <tr style="height: 22px;">
            <td contenteditable="true" style="border: 1px solid #000; padding: 3px 2px;">&nbsp;</td>
            <td contenteditable="true" style="border: 1px solid #000; padding: 3px 2px;"></td>
            <td contenteditable="true" style="border: 1px solid #000; padding: 3px 2px;"></td>
            <td contenteditable="true" style="border: 1px solid #000; padding: 3px 2px;"></td>
            <td contenteditable="true" style="border: 1px solid #000; padding: 3px 2px;"></td>
            <td contenteditable="true" style="border: 1px solid #000; padding: 3px 2px;"></td>
            <td contenteditable="true" style="border: 1px solid #000; padding: 3px 2px;"></td>
            <td contenteditable="true" style="border: 1px solid #000; padding: 3px 3px;"></td>
            <td contenteditable="true" style="border: 1px solid #000; padding: 3px 2px;"></td>
            <td contenteditable="true" style="border: 1px solid #000; padding: 3px 2px;"></td>
          </tr>
        `;
      }
    }
    usageBody.innerHTML = html;
  }
  if (logs.length > 0) {
    setText('pUsage_totalKm', usageTotalKm > 0 ? usageTotalKm.toLocaleString() : '-');
    setText('pUsage_totalLiters', usageTotalLiters > 0 ? usageTotalLiters.toFixed(2) : '-');
    setText(
      'pUsage_totalCost',
      usageTotalCost > 0
        ? usageTotalCost.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
        : '-'
    );
  } else {
    setText('pUsage_totalKm', '\u00A0');
    setText('pUsage_totalLiters', '\u00A0');
    setText('pUsage_totalCost', '\u00A0');
  }

  // 3) Sheet 3: ทะเบียนควบคุมการจัดซื้อน้ำมันเชื้อเพลิง
  setText('pLogBudgetHeaderTitle', budgetFilter === 'all' ? 'รวมทุกหมวดงบประมาณ' : budgetFilter);
  setText('pLogMonthYear', `${monthName} พ.ศ. ${thaiYear}`);
  setText('pLogVehicleFilter', vehFilter === 'all' ? 'ทุกคัน' : vehFilter);
  setText('pLogApprovalDocNoDisplay', docNo || '..........................');
  setText('pLogApprovedBudgetDisplay', budgetLimit ? `${budgetLimit} บาท` : '..........................');
  setText('pLogRecorderName', recorderName);
  setText('pLogRecorderPos', recorderPos);
  setText('pLogReviewerName', reviewerName);
  setText('pLogReviewerPos', reviewerPos);
  setText('pLogPrintDate1', printDate);
  setText('pLogPrintDate2', printDate);

  const purchBody = $id('pLogTableBody');
  let purchTotalLiters = 0;
  let purchTotalCost = 0;
  let runningAccum = carriedForward;

  if (purchBody) {
    const minRows = Math.max(8, billRows.length);
    let html = '';
    for (let i = 0; i < minRows; i++) {
      const item = billRows[i];
      if (item) {
        purchTotalLiters += item.liters;
        purchTotalCost += item.cost;
        runningAccum += item.cost;
        html += `
          <tr>
            <td contenteditable="true" style="border: 1px solid #000; padding: 4px 2px; text-align: center;">${formatThaiDateShort(item.log.departDate)}</td>
            <td contenteditable="true" style="border: 1px solid #000; padding: 4px 2px; text-align: center;">${escapeHtmlAttr(item.receipt)}</td>
            <td contenteditable="true" style="border: 1px solid #000; padding: 4px 2px; text-align: left;">${escapeHtmlAttr(item.log.vehicle)}</td>
            <td contenteditable="true" style="border: 1px solid #000; padding: 4px 2px; text-align: center;">${escapeHtmlAttr(stripThaiPrefix(item.log.driver))}</td>
            <td contenteditable="true" style="border: 1px solid #000; padding: 4px 2px; text-align: center;">${escapeHtmlAttr(item.log.fuelType || 'ดีเซล')}</td>
            <td contenteditable="true" style="border: 1px solid #000; padding: 4px 2px; text-align: right;">${item.liters > 0 ? item.liters.toFixed(2) : '-'}</td>
            <td contenteditable="true" style="border: 1px solid #000; padding: 4px 2px; text-align: right;">${item.cost > 0 ? item.cost.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '-'}</td>
            <td contenteditable="true" style="border: 1px solid #000; padding: 4px 2px; text-align: right;">${runningAccum.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
            <td contenteditable="true" style="border: 1px solid #000; padding: 4px 2px; text-align: center;">${escapeHtmlAttr(stripThaiPrefix(recorderName).split(' ')[0] || '')}</td>
            <td contenteditable="true" style="border: 1px solid #000; padding: 4px 2px; text-align: left;">${escapeHtmlAttr(item.log.destination)}</td>
          </tr>
        `;
      } else {
        html += `
          <tr>
            <td contenteditable="true" style="border: 1px solid #000; padding: 4px 2px;">&nbsp;</td>
            <td contenteditable="true" style="border: 1px solid #000; padding: 4px 2px;"></td>
            <td contenteditable="true" style="border: 1px solid #000; padding: 4px 2px;"></td>
            <td contenteditable="true" style="border: 1px solid #000; padding: 4px 2px;"></td>
            <td contenteditable="true" style="border: 1px solid #000; padding: 4px 2px;"></td>
            <td contenteditable="true" style="border: 1px solid #000; padding: 4px 2px;"></td>
            <td contenteditable="true" style="border: 1px solid #000; padding: 4px 2px;"></td>
            <td contenteditable="true" style="border: 1px solid #000; padding: 4px 2px;"></td>
            <td contenteditable="true" style="border: 1px solid #000; padding: 4px 2px;"></td>
            <td contenteditable="true" style="border: 1px solid #000; padding: 4px 2px;"></td>
          </tr>
        `;
      }
    }
    purchBody.innerHTML = html;
  }
  setText('pLogTotalLiters', purchTotalLiters.toFixed(2));
  setText(
    'pLogTotalCost',
    purchTotalCost.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  );
  setText(
    'pLogTotalAccumulated',
    runningAccum.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  );
  setText('pLogTotalKm', usageTotalKm.toLocaleString());
}

export function canEditOrDeleteVehicleLog(lg: VehicleLogEntry): boolean {
  if (!isLoggedIn() || !appState.currentUser) return false;
  if (canAccessAllReports() || isVehicleSupervisor() || canDispatchVehicles()) return true;
  return stripThaiPrefix(lg.driver) === stripThaiPrefix(appState.currentUser.displayName);
}

export function editVehicleLogEntry(logId: string): void {
  const lg = appState.vehicleLogs.find((item) => item.id === logId);
  if (!lg) return;
  if (!canEditOrDeleteVehicleLog(lg)) {
    showToast('คุณสามารถแก้ไขบันทึกเลขไมล์และบิลน้ำมันได้เฉพาะทริปที่ตนเองขับเท่านั้นค่ะ', 'error');
    return;
  }
  switchLogbookLeftTab('entry');
  setVal('logEntryId', lg.id);
  setVal('logLinkedBookingId', lg.bookingId || '');
  setVal('logBookingSelector', lg.bookingId || '');
  const badge = $id('logLinkedBadge');
  if (badge) badge.classList.toggle('hidden', !lg.bookingId);

  setVal('logVehicleInput', lg.vehicle || LOCKED_VEHICLES[0].name);
  setVal('logDriverInput', lg.driver || LOCKED_DRIVERS[0].name);
  setVal('logRequesterInput', lg.requester || '');
  setVal('logDestinationInput', lg.destination || '');
  setVal('logPurposeInput', lg.purpose || '');
  setVal('logDepartDateInput', lg.departDate || '');
  setVal('logDepartTimeInput', lg.departTime || '08:30');
  setVal('logReturnDateInput', lg.returnDate || lg.departDate || '');
  setVal('logReturnTimeInput', lg.returnTime || '16:30');
  setVal('logStartMileInput', String(lg.startMile || 0));
  setVal('logEndMileInput', String(lg.endMile || ''));
  setVal('logDistanceInput', String(lg.distance || 0));
  setVal('logBudgetCategoryInput', lg.budgetCategory || 'งบไปราชการ');
  setVal('logFuelTypeInput', lg.fuelType || 'ดีเซล B7');

  const billsContainer = $id('logFuelBillsContainer');
  if (billsContainer) billsContainer.innerHTML = '';
  if (Array.isArray(lg.bills) && lg.bills.length > 0) {
    lg.bills.forEach((b) =>
      addLogFuelBillRow(
        b.liters ? String(b.liters) : '',
        b.unitPrice ? String(b.unitPrice) : '',
        b.cost ? String(b.cost) : '',
        b.receipt || ''
      )
    );
  } else {
    addLogFuelBillRow(
      lg.fuelLiters ? String(lg.fuelLiters) : '',
      '',
      lg.fuelCost ? String(lg.fuelCost) : '',
      ''
    );
  }
  showToast('โหลดข้อมูลเข้าฟอร์มแก้ไขด้านบนเรียบร้อยแล้ว', 'info');
}

export async function deleteVehicleLogEntry(logId: string): Promise<void> {
  const lg = appState.vehicleLogs.find((item) => item.id === logId);
  if (!lg) return;
  if (!canEditOrDeleteVehicleLog(lg)) {
    showToast('คุณสามารถลบบันทึกเลขไมล์และบิลน้ำมันได้เฉพาะทริปที่ตนเองขับเท่านั้นค่ะ', 'error');
    return;
  }
  if (!(await authorizeServerAction('booking.closeTrip', { targetDriver: lg.driver }))) return;
  appState.vehicleLogs = appState.vehicleLogs.filter((item) => item.id !== logId);
  if (window.CloudDB) window.CloudDB.deleteVehicleLog(logId);
  renderLogbookPreviewAndList();
  recordActivityLog(
    'driver',
    'ลบรายการบันทึกไมล์/น้ำมัน',
    `ลบรายการบันทึก "${lg.destination || lg.vehicle}" (${formatThaiDateShort(lg.departDate)})`,
    lg.bookingId || lg.id
  );
  showToast('ลบรายการบันทึกไมล์/น้ำมันเรียบร้อยแล้ว', 'info');
}

export function setLogbookZoom(mode: string | number): void {
  zoomState.logbook = mode;
  const sheet = $id('logbookPrintArea');
  const wrapper = $id('logbookScrollWrapper');
  if (!sheet || !wrapper) return;

  let scale = 1;
  if (mode === 'auto') {
    const availW = Math.max(320, wrapper.clientWidth - 48);
    const sheetW = 794;
    scale = Math.min(1, availW / sheetW);
  } else {
    scale = Number(mode) || 1;
  }
  sheet.style.transform = `scale(${scale})`;

  ['auto', '0_8', '1'].forEach((key) => {
    const btn = $id(`logZoomBtn_${key}`);
    if (!btn) return;
    const isActive =
      (key === 'auto' && mode === 'auto') || (key === '0_8' && mode === 0.8) || (key === '1' && mode === 1);
    btn.className = isActive
      ? 'px-2 py-1 rounded-lg bg-accent-600 text-white font-semibold transition'
      : 'px-2 py-1 rounded-lg text-slate-300 hover:bg-slate-700 transition';
  });
}

export function getActiveLogbookExportBaseName(): string {
  const docType = appState.activeLogbookDocType || 'bk06';
  const prefix =
    docType === 'bk06'
      ? 'แบบ_บก06_ขออนุมัติจัดซื้อน้ำมัน'
      : docType === 'fuel_usage'
        ? 'ทะเบียนควบคุมการใช้น้ำมันเชื้อเพลิง'
        : 'ทะเบียนควบคุมการจัดซื้อน้ำมันเชื้อเพลิง';
  const m = parseInt(getVal('logFilterMonth'), 10);
  const y = parseInt(getVal('logFilterYear'), 10);
  const mName = THAI_MONTHS[isNaN(m) ? appState.currentMonth : m] || '';
  const yThai = (isNaN(y) ? appState.currentYear : y) + 543;
  return `${prefix}_${mName}_${yThai}`;
}

export function exportLogbookToWord(): void {
  const activeSheetId = `pLogSheet_${appState.activeLogbookDocType || 'bk06'}`;
  exportElementToWordDoc(activeSheetId, `${getActiveLogbookExportBaseName()}.doc`, false);
}

export function exportLogbookToPDF(): void {
  void exportElementToPdfFile('logbookPrintArea', `${getActiveLogbookExportBaseName()}.pdf`, false);
}

export function exportLogbookToImage(format: 'png' | 'jpeg' = 'png'): void {
  const ext = format === 'jpeg' ? 'jpg' : 'png';
  void exportElementToImageFile('logbookPrintArea', `${getActiveLogbookExportBaseName()}.${ext}`, format);
}

export function printLogbookDirect(): void {
  document.body.classList.remove('printing-form3', 'printing-form4', 'printing-annual');
  document.body.classList.add('printing-logbook');
  window.print();
  setTimeout(() => document.body.classList.remove('printing-logbook'), 800);
}

// =========================================================================
// 10. FORM 4 (แบบบันทึกการใช้รถ — A4 LANDSCAPE 12 COLUMNS)
// =========================================================================
export function initForm4MonthYearSelectors(): void {
  const mSel = $id('f4FilterMonth') as HTMLSelectElement | null;
  const ySel = $id('f4FilterYear') as HTMLSelectElement | null;
  if (mSel && mSel.options.length === 0) {
    mSel.innerHTML = THAI_MONTHS.map((name, idx) => `<option value="${idx}">${name}</option>`).join('');
  }
  if (ySel && ySel.options.length === 0) {
    const curY = new Date().getFullYear();
    const years = [curY - 1, curY, curY + 1];
    ySel.innerHTML = years.map((yr) => `<option value="${yr}">พ.ศ. ${yr + 543}</option>`).join('');
  }
  setVal('f4FilterMonth', String(appState.currentMonth));
  setVal('f4FilterYear', String(appState.currentYear));
}

export function getForm4StorageKey(): string {
  const m = parseInt(getVal('f4FilterMonth'), 10);
  const y = parseInt(getVal('f4FilterYear'), 10);
  const veh = getVal('f4FilterVehicle') || LOCKED_VEHICLES[0].name;
  const plateSlug = veh.includes('8148') ? '8148' : '7359';
  return `f4_${isNaN(y) ? appState.currentYear : y}_${String((isNaN(m) ? appState.currentMonth : m) + 1).padStart(2, '0')}_${plateSlug}`;
}

export function populateForm4RecorderPresets(): void {
  const sel = $id('f4_recorderPresetSelect');
  if (!sel) return;
  sel.innerHTML =
    `<option value="">-- เลือกชื่อผู้บันทึกจากบุคลากร (หรือใช้ชื่อผู้ล็อกอินอัตโนมัติ) --</option>` +
    appState.staffDirectory
      .map(
        (st) =>
          `<option value="${escapeHtmlAttr(st.name)}">${escapeHtmlAttr(st.name)} (${escapeHtmlAttr(st.position)})</option>`
      )
      .join('');
}

export function useLoggedInUserForForm4Recorder(showFeedback = false): void {
  if (!isLoggedIn() || !appState.currentUser) {
    if (showFeedback) showToast('กรุณาเข้าสู่ระบบก่อนดึงชื่อผู้บันทึกอัตโนมัติค่ะ', 'warning');
    return;
  }
  formStateFlags.f4RecorderManualOverride = false;
  setVal('f4_recorderName', appState.currentUser.displayName);
  setVal(
    'f4_recorderPos',
    appState.currentUser.position || lookupStaffPosition(appState.currentUser.displayName)
  );
  renderForm4Preview();
  if (showFeedback) {
    showToast(`ใช้ชื่อ "${appState.currentUser.displayName}" เป็นผู้บันทึกในแบบ 4 แล้ว`, 'success');
  }
}

export function applyForm4RecorderPreset(): void {
  const name = getVal('f4_recorderPresetSelect');
  if (!name) return;
  formStateFlags.f4RecorderManualOverride = true;
  setVal('f4_recorderName', name);
  setVal('f4_recorderPos', lookupStaffPosition(name));
  renderForm4Preview();
}

export function markForm4RecorderManual(): void {
  formStateFlags.f4RecorderManualOverride = true;
}

export function buildForm4RowsFromSystemData(): Form4Row[] {
  const m = parseInt(getVal('f4FilterMonth'), 10);
  const y = parseInt(getVal('f4FilterYear'), 10);
  const veh = getVal('f4FilterVehicle') || LOCKED_VEHICLES[0].name;
  const dateMode = getVal('f4DateFormatSelect') || 'en';
  const driverOnlyScope =
    appState.currentUser && !canAccessAllReports() && !isVehicleSupervisor() && !canDispatchVehicles();

  const targetM = isNaN(m) ? appState.currentMonth : m;
  const targetY = isNaN(y) ? appState.currentYear : y;

  const monthBookings = appState.bookings
    .filter((b) => {
      if (b.status === 'rejected' || b.vehicle !== veh || !b.startDate) return false;
      if (driverOnlyScope && stripThaiPrefix(b.driver) !== stripThaiPrefix(appState.currentUser!.displayName)) {
        return false;
      }
      const s = new Date(b.startDate + 'T00:00:00');
      const e = new Date((b.endDate || b.startDate) + 'T23:59:59');
      const ms = new Date(targetY, targetM, 1, 0, 0, 0);
      const me = new Date(targetY, targetM + 1, 0, 23, 59, 59);
      return s <= me && e >= ms;
    })
    .sort((a, b) => (a.startDate || '').localeCompare(b.startDate || ''));

  const rows: Form4Row[] = [];
  const usedLogIds = new Set<string>();

  monthBookings.forEach((bk) => {
    const matchedLog = appState.vehicleLogs.find(
      (lg) =>
        lg.bookingId === bk.id ||
        (lg.vehicle === veh && lg.departDate === bk.startDate && stripThaiPrefix(lg.driver) === stripThaiPrefix(bk.driver))
    );
    if (matchedLog) usedLogIds.add(matchedLog.id);

    const startMile = matchedLog && matchedLog.startMile ? String(matchedLog.startMile) : '';
    const endMile = matchedLog && matchedLog.endMile ? String(matchedLog.endMile) : '';
    const dist =
      matchedLog && matchedLog.distance
        ? String(matchedLog.distance)
        : Number(bk.distance) > 0
          ? String(bk.distance)
          : '';

    rows.push({
      sourceId: bk.id,
      isoStartDate: bk.startDate,
      isoEndDate: bk.endDate || bk.startDate,
      departDate: formatForm4DateByMode(bk.startDate, dateMode),
      departTime: formatTimeThai(matchedLog ? matchedLog.departTime : bk.startTime),
      requester: bk.requester || '',
      destination: bk.location || '',
      startMile,
      returnDate: formatForm4DateByMode(matchedLog ? matchedLog.returnDate : bk.endDate || bk.startDate, dateMode),
      returnTime: formatTimeThai(matchedLog ? matchedLog.returnTime : bk.endTime),
      endMile,
      distance: dist,
      driver: bk.driver || '',
      note: bk.purpose || '',
    });
  });

  appState.vehicleLogs
    .filter((lg) => {
      if (usedLogIds.has(lg.id) || lg.vehicle !== veh) return false;
      if (driverOnlyScope && stripThaiPrefix(lg.driver) !== stripThaiPrefix(appState.currentUser!.displayName)) {
        return false;
      }
      const d = new Date(lg.departDate);
      return !isNaN(d.getTime()) && d.getMonth() === targetM && d.getFullYear() === targetY;
    })
    .forEach((lg) => {
      rows.push({
        sourceId: lg.id,
        isoStartDate: lg.departDate,
        isoEndDate: lg.returnDate || lg.departDate,
        departDate: formatForm4DateByMode(lg.departDate, dateMode),
        departTime: formatTimeThai(lg.departTime),
        requester: lg.requester || '',
        destination: lg.destination || '',
        startMile: lg.startMile ? String(lg.startMile) : '',
        returnDate: formatForm4DateByMode(lg.returnDate || lg.departDate, dateMode),
        returnTime: formatTimeThai(lg.returnTime),
        endMile: lg.endMile ? String(lg.endMile) : '',
        distance: lg.distance ? String(lg.distance) : '',
        driver: lg.driver || '',
        note: lg.purpose || '',
      });
    });

  return rows;
}

export function syncMileageLogToForm4(logPayload: VehicleLogEntry): void {
  if (!logPayload || !logPayload.departDate) return;
  const d = new Date(logPayload.departDate);
  if (isNaN(d.getTime())) return;
  const plateSlug = (logPayload.vehicle || '').includes('8148') ? '8148' : '7359';
  const key = `f4_${d.getFullYear()}_${String(d.getMonth() + 1).padStart(2, '0')}_${plateSlug}`;
  const dateMode = getVal('f4DateFormatSelect') || 'en';

  const existingDoc: Form4Record = appState.form4Records[key] || {
    id: key,
    vehicleHeader: `รถหมายเลขทะเบียน ${(logPayload.vehicle || '').replace(/^(รถตู้|รถกระบะ)\s*/, '')}`,
    rows: [],
  };

  const newRow: Form4Row = {
    sourceId: logPayload.bookingId || logPayload.id,
    isoStartDate: logPayload.departDate,
    isoEndDate: logPayload.returnDate || logPayload.departDate,
    departDate: formatForm4DateByMode(logPayload.departDate, dateMode),
    departTime: formatTimeThai(logPayload.departTime),
    requester: logPayload.requester || '',
    destination: logPayload.destination || '',
    startMile: logPayload.startMile ? String(logPayload.startMile) : '',
    returnDate: formatForm4DateByMode(logPayload.returnDate || logPayload.departDate, dateMode),
    returnTime: formatTimeThai(logPayload.returnTime),
    endMile: logPayload.endMile ? String(logPayload.endMile) : '',
    distance: logPayload.distance ? String(logPayload.distance) : '',
    driver: logPayload.driver || '',
    note: logPayload.purpose || '',
  };

  const matchIdx = existingDoc.rows.findIndex(
    (r) =>
      (r.sourceId && (r.sourceId === logPayload.bookingId || r.sourceId === logPayload.id)) ||
      (r.isoStartDate === logPayload.departDate && r.destination === logPayload.destination)
  );
  if (matchIdx >= 0) {
    existingDoc.rows[matchIdx] = { ...existingDoc.rows[matchIdx], ...newRow };
  } else {
    existingDoc.rows.push(newRow);
  }

  appState.form4Records[key] = existingDoc;
  if (window.CloudDB && typeof window.CloudDB.saveForm4Record === 'function') {
    window.CloudDB.saveForm4Record(existingDoc);
  }
}

export function openForm4Modal(bookingId = ''): void {
  if (!isLoggedIn()) {
    showToast('กรุณาเข้าสู่ระบบก่อนใช้งานแบบบันทึกการใช้รถ (แบบ 4) ค่ะ', 'warning');
    openLoginModal();
    return;
  }
  if (!canAccessLogbookAndForm4()) {
    showToast('เฉพาะ Super Admin หัวหน้างาน และพนักงานขับรถเท่านั้นที่สามารถเปิดแบบบันทึกการใช้รถ (แบบ 4) ได้ค่ะ', 'error');
    return;
  }
  initForm4MonthYearSelectors();
  populateForm4RecorderPresets();

  if (bookingId) {
    const bk = appState.bookings.find((b) => b.id === bookingId);
    if (bk) {
      const d = new Date(bk.startDate);
      if (!isNaN(d.getTime())) {
        setVal('f4FilterMonth', String(d.getMonth()));
        setVal('f4FilterYear', String(d.getFullYear()));
      }
      if (bk.vehicle) {
        setVal('f4FilterVehicle', bk.vehicle);
      }
    }
  }

  if (!formStateFlags.f4RecorderManualOverride && isLoggedIn() && appState.currentUser) {
    setVal('f4_recorderName', appState.currentUser.displayName);
    setVal(
      'f4_recorderPos',
      appState.currentUser.position || lookupStaffPosition(appState.currentUser.displayName)
    );
  }

  handleForm4VehicleFilterChange();
  openModal('form4Modal');
  setTimeout(() => setForm4Zoom(zoomState.form4), 60);
}

export function handleForm4VehicleFilterChange(): void {
  const veh = getVal('f4FilterVehicle') || LOCKED_VEHICLES[0].name;
  const vehObj = LOCKED_VEHICLES.find((v) => v.name === veh);
  setVal('f4_vehicleHeader', `รถหมายเลขทะเบียน ${vehObj ? vehObj.plate : veh}`);
  loadForm4ForSelection();
}

export function loadForm4ForSelection(): void {
  const key = getForm4StorageKey();
  const saved = appState.form4Records && appState.form4Records[key];
  const driverOnlyScope =
    appState.currentUser && !canAccessAllReports() && !isVehicleSupervisor() && !canDispatchVehicles();

  if (saved && Array.isArray(saved.rows) && saved.rows.length > 0 && !driverOnlyScope) {
    appState.currentForm4Rows = JSON.parse(JSON.stringify(saved.rows));
    if (saved.vehicleHeader) setVal('f4_vehicleHeader', saved.vehicleHeader);
    if (saved.recorderName && !formStateFlags.f4RecorderManualOverride) setVal('f4_recorderName', saved.recorderName);
    if (saved.recorderPos && !formStateFlags.f4RecorderManualOverride) setVal('f4_recorderPos', saved.recorderPos);
  } else {
    appState.currentForm4Rows = buildForm4RowsFromSystemData();
  }
  renderForm4RowsEditor();
  renderForm4Preview();
}

export function rebuildForm4FromSystemData(showFeedback = false): void {
  appState.currentForm4Rows = buildForm4RowsFromSystemData();
  renderForm4RowsEditor();
  renderForm4Preview();
  if (showFeedback) {
    showToast(`ดึงข้อมูลจากตารางคิวรถและเลขไมล์ใหม่แล้ว (${appState.currentForm4Rows.length} รายการ)`, 'success');
  }
}

export function reformatForm4DatesAndRender(): void {
  const mode = getVal('f4DateFormatSelect') || 'en';
  appState.currentForm4Rows.forEach((r) => {
    if (r.isoStartDate) r.departDate = formatForm4DateByMode(r.isoStartDate, mode);
    if (r.isoEndDate) r.returnDate = formatForm4DateByMode(r.isoEndDate, mode);
  });
  renderForm4RowsEditor();
  renderForm4Preview();
}

export function addForm4Row(): void {
  appState.currentForm4Rows.push({
    departDate: '',
    departTime: '08.30',
    requester: '',
    destination: '',
    startMile: '',
    returnDate: '',
    returnTime: '16.30',
    endMile: '',
    distance: '',
    driver: LOCKED_DRIVERS[0].name,
    note: '',
  });
  renderForm4RowsEditor();
  renderForm4Preview();
}

export function deleteForm4Row(idx: number): void {
  appState.currentForm4Rows.splice(idx, 1);
  renderForm4RowsEditor();
  renderForm4Preview();
}

export function updateForm4RowField(idx: number, field: keyof Form4Row, value: string): void {
  const row = appState.currentForm4Rows[idx];
  if (!row) return;
  (row as any)[field] = value;

  if (field === 'startMile' || field === 'endMile') {
    const s = parseFloat(row.startMile);
    const e = parseFloat(row.endMile);
    if (!isNaN(s) && !isNaN(e) && e >= s) {
      row.distance = String(e - s);
      const distInput = $id(`f4RowDist_${idx}`) as HTMLInputElement | null;
      if (distInput) distInput.value = row.distance;
    }
  }
  renderForm4Preview();
}

export function renderForm4RowsEditor(): void {
  const container = $id('f4RowsEditorContainer');
  setText('f4RowCountBadge', String(appState.currentForm4Rows.length));
  if (!container) return;

  if (appState.currentForm4Rows.length === 0) {
    container.innerHTML = `<div class="p-4 text-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-slate-200">ยังไม่มีรายการในตารางแบบ 4 กด "+ เพิ่มแถวรายการ" หรือ "ดึงจากคิวรถ & ไมล์ใหม่"</div>`;
    return;
  }

  container.innerHTML = appState.currentForm4Rows
    .map(
      (r, idx) => `
    <div class="p-2.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5 text-xs">
      <div class="flex items-center justify-between border-b border-slate-200 pb-1">
        <span class="font-heading font-bold text-indigo-800">แถวที่ ${idx + 1}</span>
        <button type="button" onclick="deleteForm4Row(${idx})" class="text-rose-500 hover:text-rose-700 text-[11px] font-semibold">
          <i class="fa-solid fa-trash-can"></i> ลบแถว
        </button>
      </div>
      <div class="grid grid-cols-2 gap-1.5">
        <input type="text" value="${escapeHtmlAttr(r.departDate)}" oninput="updateForm4RowField(${idx}, 'departDate', this.value)" placeholder="วันที่ออก" class="rounded border border-slate-300 px-2 py-1 bg-white">
        <input type="text" value="${escapeHtmlAttr(r.departTime)}" oninput="updateForm4RowField(${idx}, 'departTime', this.value)" placeholder="เวลาออก" class="rounded border border-slate-300 px-2 py-1 bg-white">
        <input type="text" value="${escapeHtmlAttr(r.requester)}" oninput="updateForm4RowField(${idx}, 'requester', this.value)" placeholder="ผู้ใช้รถ" class="rounded border border-slate-300 px-2 py-1 bg-white">
        <input type="text" value="${escapeHtmlAttr(r.destination)}" oninput="updateForm4RowField(${idx}, 'destination', this.value)" placeholder="สถานที่ไป" class="rounded border border-slate-300 px-2 py-1 bg-white">
        <input type="text" value="${escapeHtmlAttr(r.startMile)}" oninput="updateForm4RowField(${idx}, 'startMile', this.value)" placeholder="เลขไมล์ออก" class="rounded border border-slate-300 px-2 py-1 bg-white font-mono">
        <input type="text" value="${escapeHtmlAttr(r.endMile)}" oninput="updateForm4RowField(${idx}, 'endMile', this.value)" placeholder="เลขไมล์กลับ" class="rounded border border-slate-300 px-2 py-1 bg-white font-mono">
        <input type="text" value="${escapeHtmlAttr(r.returnDate)}" oninput="updateForm4RowField(${idx}, 'returnDate', this.value)" placeholder="วันที่กลับ" class="rounded border border-slate-300 px-2 py-1 bg-white">
        <input type="text" value="${escapeHtmlAttr(r.returnTime)}" oninput="updateForm4RowField(${idx}, 'returnTime', this.value)" placeholder="เวลากลับ" class="rounded border border-slate-300 px-2 py-1 bg-white">
        <input type="text" id="f4RowDist_${idx}" value="${escapeHtmlAttr(r.distance)}" oninput="updateForm4RowField(${idx}, 'distance', this.value)" placeholder="รวมระยะ (กม.)" class="rounded border border-indigo-200 px-2 py-1 bg-indigo-50/40 font-mono font-bold">
        <input type="text" value="${escapeHtmlAttr(r.driver)}" oninput="updateForm4RowField(${idx}, 'driver', this.value)" placeholder="พนักงานขับรถ" class="rounded border border-slate-300 px-2 py-1 bg-white">
      </div>
      <input type="text" value="${escapeHtmlAttr(r.note)}" oninput="updateForm4RowField(${idx}, 'note', this.value)" placeholder="หมายเหตุ / ภารกิจ" class="w-full rounded border border-slate-300 px-2 py-1 bg-white">
    </div>
  `
    )
    .join('');
}

export function renderForm4Preview(): void {
  setText('p4_formCode', getVal('f4_formCode') || 'แบบ 4');
  setText('p4_docTitle', getVal('f4_docTitle') || 'บันทึกการใช้รถ');
  setText('p4_vehicleHeader', getVal('f4_vehicleHeader') || '');
  setText('p4_recorderName', getVal('f4_recorderName') || 'นายอัศวเทวินทร์ ไพบูลย์');
  setText('p4_recorderPos', getVal('f4_recorderPos') || 'พนักงานบริการ');

  const showTotalChk = $id('f4_showTotalRowChk') as HTMLInputElement | null;
  const showRecChk = $id('f4_showRecorderChk') as HTMLInputElement | null;
  const showTotal = Boolean(showTotalChk && showTotalChk.checked);
  const showRec = Boolean(showRecChk && showRecChk.checked);
  const footEl = $id('p4_tableFoot');
  const recBlock = $id('p4_recorderFooterBlock');
  if (footEl) footEl.style.display = showTotal ? '' : 'none';
  if (recBlock) recBlock.style.display = showRec ? 'flex' : 'none';

  const tbody = $id('p4_tableBody');
  let totalKm = 0;
  if (tbody) {
    const minRows = Math.max(8, appState.currentForm4Rows.length);
    let html = '';
    for (let i = 0; i < minRows; i++) {
      const r = appState.currentForm4Rows[i];
      if (r) {
        const dVal = parseFloat(r.distance) || 0;
        totalKm += dVal;
        html += `
          <tr>
            <td contenteditable="true" style="text-align: center;">${i + 1}</td>
            <td contenteditable="true" style="text-align: center; white-space: pre-line;">${escapeHtmlAttr(r.departDate || '')}</td>
            <td contenteditable="true" style="text-align: center;">${escapeHtmlAttr(r.departTime || '')}</td>
            <td contenteditable="true" style="text-align: left;">${escapeHtmlAttr(r.requester || '')}</td>
            <td contenteditable="true" style="text-align: left;">${escapeHtmlAttr(r.destination || '')}</td>
            <td contenteditable="true" style="text-align: center;">${r.startMile ? Number(r.startMile).toLocaleString() : ''}</td>
            <td contenteditable="true" style="text-align: center; white-space: pre-line;">${escapeHtmlAttr(r.returnDate || '')}</td>
            <td contenteditable="true" style="text-align: center;">${escapeHtmlAttr(r.returnTime || '')}</td>
            <td contenteditable="true" style="text-align: center;">${r.endMile ? Number(r.endMile).toLocaleString() : ''}</td>
            <td contenteditable="true" style="text-align: center;">${dVal > 0 ? dVal.toLocaleString() : ''}</td>
            <td contenteditable="true" style="text-align: left;">${escapeHtmlAttr(r.driver || '')}</td>
            <td contenteditable="true" style="text-align: left;">${escapeHtmlAttr(r.note || '')}</td>
          </tr>
        `;
      } else {
        html += `
          <tr>
            <td contenteditable="true" style="text-align: center;">&nbsp;</td>
            <td contenteditable="true"></td>
            <td contenteditable="true"></td>
            <td contenteditable="true"></td>
            <td contenteditable="true"></td>
            <td contenteditable="true"></td>
            <td contenteditable="true"></td>
            <td contenteditable="true"></td>
            <td contenteditable="true"></td>
            <td contenteditable="true"></td>
            <td contenteditable="true"></td>
            <td contenteditable="true"></td>
          </tr>
        `;
      }
    }
    tbody.innerHTML = html;
  }
  setText('p4_totalDistanceCell', totalKm.toLocaleString());
}

export async function saveForm4ToCloud(): Promise<void> {
  if (!isLoggedIn()) {
    showToast('กรุณาเข้าสู่ระบบก่อนบันทึกแบบ 4 ค่ะ', 'warning');
    openLoginModal();
    return;
  }
  if (!canAccessAllReports() && !isVehicleSupervisor()) {
    showToast('เฉพาะหัวหน้างานหรือผู้ได้รับสิทธิ์ทำรายงานเท่านั้นที่สามารถบันทึกแบบ 4 ส่วนกลางได้ค่ะ (พขร. สามารถสั่งพิมพ์หรือส่งออกเฉพาะส่วนของตนได้)', 'warning');
    return;
  }
  const key = getForm4StorageKey();
  const docPayload: Form4Record = {
    id: key,
    vehicleHeader: getVal('f4_vehicleHeader'),
    recorderName: getVal('f4_recorderName'),
    recorderPos: getVal('f4_recorderPos'),
    rows: appState.currentForm4Rows,
    updatedAt: new Date().toISOString(),
  };
  appState.form4Records[key] = docPayload;
  if (window.CloudDB && typeof window.CloudDB.saveForm4Record === 'function') {
    await window.CloudDB.saveForm4Record(docPayload);
  }
  recordActivityLog(
    'driver',
    'บันทึกแบบ 4 ส่วนกลาง',
    `บันทึกแบบบันทึกการใช้รถ (${docPayload.vehicleHeader}) จำนวน ${docPayload.rows.length} แถว`,
    key
  );
  showToast('บันทึกแบบบันทึกการใช้รถ (แบบ 4) เรียบร้อยแล้ว', 'success');
}

export function setForm4Zoom(mode: string | number): void {
  zoomState.form4 = mode;
  const sheet = $id('form4PrintArea');
  const wrapper = $id('form4ScrollWrapper');
  if (!sheet || !wrapper) return;

  let scale = 1;
  if (mode === 'auto') {
    const availW = Math.max(320, wrapper.clientWidth - 48);
    const sheetW = 1122;
    scale = Math.min(1, availW / sheetW);
  } else {
    scale = Number(mode) || 1;
  }
  sheet.style.transform = `scale(${scale})`;

  ['auto', '0_75', '0_9', '1'].forEach((key) => {
    const btn = $id(`f4ZoomBtn_${key}`);
    if (!btn) return;
    const isActive =
      (key === 'auto' && mode === 'auto') ||
      (key === '0_75' && mode === 0.75) ||
      (key === '0_9' && mode === 0.9) ||
      (key === '1' && mode === 1);
    btn.className = isActive
      ? 'px-2 py-1 rounded-lg bg-indigo-600 text-white font-semibold transition'
      : 'px-2 py-1 rounded-lg text-slate-300 hover:bg-slate-700 transition';
  });
}

export function exportForm4ToWord(): void {
  exportElementToWordDoc('form4PrintArea', 'แบบบันทึกการใช้รถ_แบบ4.doc', true);
}

export function exportForm4ToPDF(): void {
  void exportElementToPdfFile('form4PrintArea', 'แบบบันทึกการใช้รถ_แบบ4.pdf', true);
}

export function exportForm4ToImage(format: 'png' | 'jpeg' = 'png'): void {
  const ext = format === 'jpeg' ? 'jpg' : 'png';
  void exportElementToImageFile('form4PrintArea', `แบบบันทึกการใช้รถ_แบบ4.${ext}`, format);
}

export function printForm4Direct(): void {
  document.body.classList.remove('printing-form3', 'printing-logbook', 'printing-annual');
  document.body.classList.add('printing-form4');
  window.print();
  setTimeout(() => document.body.classList.remove('printing-form4'), 800);
}
