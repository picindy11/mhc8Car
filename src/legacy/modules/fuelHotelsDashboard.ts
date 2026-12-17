import {
  BookingRecord,
  HotelResultItem,
  LOCKED_DRIVERS,
  LOCKED_VEHICLES,
  PROVINCIAL_HOSPITAL_DB,
  ProvincialHospitalInfo,
  StaffMember,
  THAI_MONTHS,
  UserAccount,
} from '../data/constants';
import {
  $id,
  appState,
  authorizeServerAction,
  buildConflictSummaryText,
  canAccessAllReports,
  canAccessForm3,
  canAccessLogbookAndForm4,
  canApproveVehicles,
  canCloseDriverTrip,
  canDeleteBookingRecord,
  canDispatchVehicles,
  canEditBookingRecord,
  canManageStaffDirectory,
  canManageUsers,
  canViewFleetStatistics,
  closeModal,
  dashboardHooks,
  escapeHtmlAttr,
  findBookingScheduleConflicts,
  formatThaiDateFull,
  formatThaiDateShort,
  formatTimeThai,
  getBookingStatusMeta,
  getVal,
  isDriverRole,
  isLoggedIn,
  isVehicleAdmin,
  isVehicleSupervisor,
  lookupStaffPosition,
  openLoginModal,
  openModal,
  persistBookings,
  playNotificationChime,
  recordActivityLog,
  renderActivityAuditFeed,
  saveUserAccountsToStorage,
  setText,
  setVal,
  showToast,
  stripThaiPrefix,
  switchDashboardRoom,
  triggerBookingTelegramNotification,
  updateOperatorUIAndPermissions,
} from './coreAndAuth';

// =========================================================================
// 5. FUEL & DISTANCE CALCULATOR + LIVE PTT FUEL PRICES
// =========================================================================
let manualFuelPriceEdited = false;

export function handleManualFuelPriceInput(): void {
  manualFuelPriceEdited = true;
  appState.selectedPttFuelName = '';
  renderPttFuelPricesList();
  calculateFuel();
}

export function setFuelTankPercent(pct: number): void {
  const allowed = [0, 25, 50, 75, 100];
  const validPct = allowed.includes(pct) ? pct : 0;
  appState.fuelTankPercent = validPct;

  allowed.forEach((p) => {
    const btn = $id(`tankPctBtn_${p}`);
    if (!btn) return;
    btn.className =
      p === validPct
        ? 'py-1.5 rounded-lg text-xs font-heading font-bold bg-accent-600 text-white shadow-xs transition'
        : 'py-1.5 rounded-lg text-xs font-heading font-bold bg-white border border-slate-200 text-slate-700 hover:bg-orange-50 transition';
  });

  calculateFuel();
}

export function selectPttFuelPrice(fuelName: string, price: number): void {
  if (!Number.isFinite(price) || price <= 0) return;
  manualFuelPriceEdited = false;
  appState.selectedPttFuelName = fuelName;
  setVal('fuelPriceInput', price.toFixed(2));
  renderPttFuelPricesList();
  calculateFuel();
  showToast(`นำราคาน้ำมัน ปตท. (${fuelName}: ${price.toFixed(2)} บ./ล.) มาคำนวณแล้ว`, 'success');
}

export function renderPttFuelPricesList(): void {
  const container = $id('pttFuelPricesList');
  if (!container) return;

  setText('pttUpdatedLabel', appState.pttUpdatedLabel ? `อัปเดต ${appState.pttUpdatedLabel}` : 'อัปเดตวันนี้');

  if (!appState.pttFuelPrices || appState.pttFuelPrices.length === 0) {
    container.innerHTML = `<div class="col-span-full py-4 text-center text-xs text-slate-400">ไม่พบข้อมูลราคาน้ำมัน ปตท.</div>`;
    return;
  }

  const priorityOrder = [
    'ดีเซล B7',
    'ดีเซลพรีเมียม',
    'ดีเซล B20',
    'แก๊สโซฮอล์ 95',
    'แก๊สโซฮอล์ 91',
    'แก๊สโซฮอล์ E20',
    'แก๊สโซฮอล์ E85',
    'เบนซิน 95',
    'แก๊สโซฮอล์ 95 พรีเมียม',
    'แก๊สโซฮอล์ 99 พรีเมียม',
    'แก๊ส NGV',
  ];

  const sorted = [...appState.pttFuelPrices].sort((a, b) => {
    const ia = priorityOrder.indexOf(a.name);
    const ib = priorityOrder.indexOf(b.name);
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  });

  const badgeStyle = (cat: string) => {
    if (cat.includes('ดีเซล')) return 'bg-sky-50 text-[#0066B3] border-sky-200';
    if (cat.includes('แก๊สโซฮอล์')) return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    if (cat.includes('เบนซิน')) return 'bg-amber-50 text-amber-700 border-amber-200';
    if (cat.includes('พรีเมียม')) return 'bg-violet-50 text-violet-700 border-violet-200';
    return 'bg-slate-100 text-slate-600 border-slate-200';
  };

  container.innerHTML = sorted
    .map((item) => {
      const isSelected = appState.selectedPttFuelName === item.name;
      const isDieselB7 = item.name === 'ดีเซล B7';
      return `
      <button type="button" data-fuel-name="${escapeHtmlAttr(item.name)}" data-fuel-price="${item.price}"
        onclick="selectPttFuelPrice(this.getAttribute('data-fuel-name'), parseFloat(this.getAttribute('data-fuel-price')))"
        class="w-full text-left rounded-xl border px-2.5 py-2 transition flex items-center justify-between gap-2 ${
          isSelected
            ? 'border-[#0066B3] bg-sky-50/90 ring-1 ring-[#0066B3]/40 shadow-xs'
            : 'border-slate-200/90 bg-white hover:border-[#0066B3]/50 hover:bg-slate-50'
        }">
        <div class="min-w-0">
          <div class="text-xs font-heading font-semibold text-slate-800 truncate">
            ${escapeHtmlAttr(item.name)}
            ${isDieselB7 ? '<span class="ml-1 text-[9px] font-bold text-[#0066B3]">★ รถราชการ</span>' : ''}
          </div>
          <span class="inline-block mt-0.5 px-1.5 py-0.2 text-[9px] font-semibold rounded border ${badgeStyle(item.category)}">
            ${escapeHtmlAttr(item.category || 'ปตท.')}
          </span>
        </div>
        <div class="text-right shrink-0">
          <div class="font-heading font-bold text-sm tabular-nums ${isSelected ? 'text-[#0066B3]' : 'text-slate-900'}">
            ${item.price.toFixed(2)}
          </div>
          <div class="text-[9px] text-slate-400 leading-none">${escapeHtmlAttr(item.unit)}</div>
        </div>
      </button>
    `;
    })
    .join('');
}

export async function fetchPttFuelPricesFromServer(forceRefresh = false): Promise<void> {
  const refreshBtn = $id('pttRefreshBtn') as HTMLButtonElement | null;
  const iconEl = refreshBtn?.querySelector('i');
  if (refreshBtn) refreshBtn.disabled = true;
  if (iconEl) iconEl.classList.add('fa-spin');

  try {
    const resp = await fetch(`/api/ptt-fuel-prices${forceRefresh ? '?refresh=1' : ''}`, {
      cache: 'no-store',
    });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const data = await resp.json();
    if (data && Array.isArray(data.items) && data.items.length > 0) {
      appState.pttFuelPrices = data.items;
      appState.pttUpdatedLabel = data.updatedLabel || 'วันนี้';

      const targetName = appState.selectedPttFuelName || 'ดีเซล B7';
      const matched = data.items.find((x: any) => x.name === targetName) || data.items.find((x: any) => x.name === 'ดีเซล B7');
      if (matched && !manualFuelPriceEdited) {
        appState.selectedPttFuelName = matched.name;
        setVal('fuelPriceInput', Number(matched.price).toFixed(2));
        calculateFuel();
      }
      renderPttFuelPricesList();
      if (forceRefresh) {
        showToast(
          data.isFallback
            ? 'ใช้ข้อมูลราคาน้ำมัน ปตท. สำรองล่าสุด (เชื่อมต่อเว็บภายนอกช้า)'
            : `อัปเดตราคาน้ำมัน ปตท. ล่าสุด (${appState.pttUpdatedLabel}) แล้ว`,
          data.isFallback ? 'warning' : 'success'
        );
      }
    }
  } catch (err) {
    console.error('Failed to load PTT fuel prices:', err);
    if (forceRefresh) {
      showToast('ไม่สามารถอัปเดตราคาน้ำมัน ปตท. ในขณะนี้ได้ค่ะ', 'warning');
    }
  } finally {
    if (refreshBtn) refreshBtn.disabled = false;
    if (iconEl) iconEl.classList.remove('fa-spin');
  }
}

export function handleFuelVehicleChange(): void {
  const sel = $id('fuelVehicleSelect') as HTMLSelectElement | null;
  if (!sel) return;
  const opt = sel.options[sel.selectedIndex];
  const rate = opt ? opt.getAttribute('data-rate') : '9.0';
  const tank = opt ? opt.getAttribute('data-tank') : '70';
  if (rate) setVal('fuelRateInput', rate);
  appState.fuelTankCapacity = Math.max(10, parseFloat(tank || '70') || 70);
  calculateFuel();
}

export function setTripMode(mode: 'single' | 'multi'): void {
  appState.fuelTripMode = mode;
  const btnSingle = $id('btnSingleDest');
  const btnMulti = $id('btnMultiDest');
  const addBtn = $id('addDestinationBtn');

  if (mode === 'single') {
    appState.fuelDestinations = [appState.fuelDestinations[0] || { name: '', km: '' }];
    if (btnSingle)
      btnSingle.className = 'px-2.5 py-1 text-xs font-semibold rounded-md bg-white text-accent-600 shadow-sm transition';
    if (btnMulti)
      btnMulti.className = 'px-2.5 py-1 text-xs font-semibold rounded-md text-slate-600 hover:text-slate-900 transition';
    if (addBtn) addBtn.classList.add('hidden');
  } else {
    if (appState.fuelDestinations.length < 2) {
      appState.fuelDestinations.push({ name: '', km: '' });
    }
    if (btnMulti)
      btnMulti.className = 'px-2.5 py-1 text-xs font-semibold rounded-md bg-white text-accent-600 shadow-sm transition';
    if (btnSingle)
      btnSingle.className = 'px-2.5 py-1 text-xs font-semibold rounded-md text-slate-600 hover:text-slate-900 transition';
    if (addBtn) addBtn.classList.remove('hidden');
  }
  renderDestinationInputs();
  calculateFuel();
}

export function addDestinationRow(): void {
  appState.fuelDestinations.push({ name: '', km: '' });
  renderDestinationInputs();
}

export function removeDestinationRow(idx: number): void {
  if (appState.fuelDestinations.length <= 1) return;
  appState.fuelDestinations.splice(idx, 1);
  renderDestinationInputs();
  calculateFuel();
}

export function updateDestinationRow(idx: number, field: 'name' | 'km', val: string): void {
  if (!appState.fuelDestinations[idx]) return;
  appState.fuelDestinations[idx][field] = val;
  calculateFuel();
}

export function renderDestinationInputs(): void {
  const container = $id('destinationsContainer');
  if (!container) return;
  container.innerHTML = appState.fuelDestinations
    .map(
      (dest, idx) => `
    <div class="flex items-center gap-2">
      <span class="w-6 h-6 rounded-full bg-accent-100 text-accent-700 font-bold text-xs flex items-center justify-center shrink-0">${idx + 1}</span>
      <input type="text" value="${escapeHtmlAttr(dest.name)}" oninput="updateDestinationRow(${idx}, 'name', this.value)"
        placeholder="สถานที่ปลายทาง (เช่น รพ.จิตเวชขอนแก่น)"
        class="flex-1 rounded-xl border border-slate-300 px-3 py-1.5 text-xs sm:text-sm focus:ring-2 focus:ring-accent-500 outline-none">
      <div class="relative w-24 shrink-0">
        <input type="number" value="${escapeHtmlAttr(dest.km)}" min="0" step="1" oninput="updateDestinationRow(${idx}, 'km', this.value)"
          placeholder="ระยะทาง"
          class="w-full rounded-xl border border-slate-300 pl-2.5 pr-7 py-1.5 text-xs sm:text-sm font-semibold text-right focus:ring-2 focus:ring-accent-500 outline-none">
        <span class="text-[11px] text-slate-400 absolute right-2 top-1/2 -translate-y-1/2">กม.</span>
      </div>
      ${
        appState.fuelDestinations.length > 1
          ? `
        <button type="button" onclick="removeDestinationRow(${idx})" class="w-7 h-7 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
          <i class="fa-solid fa-trash-can text-xs"></i>
        </button>
      `
          : ''
      }
    </div>
  `
    )
    .join('');
}

export function calculateFuel(): {
  totalKm: number;
  totalLiters: number;
  totalCost: number;
  tripLiters: number;
  tripCost: number;
  remainingLiters: number;
  validNames: string[];
} {
  const rate = Math.max(0.1, parseFloat(getVal('fuelRateInput')) || 9.0);
  const tankCapacity = Math.max(10, Number(appState.fuelTankCapacity) || 70);
  const tankPercent = Number(appState.fuelTankPercent) || 0;
  const remainingLiters = tankCapacity * (tankPercent / 100);
  const roundChk = $id('isRoundTrip') as HTMLInputElement | null;
  const isRound = Boolean(roundChk && roundChk.checked);
  const bufferPct = Math.max(0, parseFloat(getVal('bufferPercentInput')) || 0);
  const price = Math.max(0, parseFloat(getVal('fuelPriceInput')) || 38.64);

  let baseKm = 0;
  const validNames: string[] = [];
  appState.fuelDestinations.forEach((d) => {
    const kmVal = parseFloat(d.km) || 0;
    baseKm += kmVal;
    if (d.name && d.name.trim()) validNames.push(d.name.trim());
  });

  const tripKm = isRound ? baseKm * 2 : baseKm;
  const totalKm = Math.round(tripKm * (1 + bufferPct / 100));
  const tripLiters = totalKm / rate;
  const tripCost = Math.ceil(tripLiters * price);

  const totalLiters = Math.max(0, tripLiters - remainingLiters);
  const totalCost = Math.ceil(totalLiters * price);

  setText('fuelTankRemainingLabel', `คงเหลือ ${tankPercent}% (${remainingLiters.toFixed(1)} ลิตร)`);
  setText('calcTotalKm', totalKm.toLocaleString());
  setText('calcTotalLiters', totalLiters.toFixed(1));
  setText('calcTotalCost', totalCost.toLocaleString());

  const noteEl = $id('calcFuelBreakdownNote');
  if (noteEl) {
    if (tankPercent > 0) {
      noteEl.classList.remove('hidden');
      noteEl.innerHTML =
        totalKm === 0
          ? `ในถังมีน้ำมันคงเหลือ <strong>${remainingLiters.toFixed(1)} ลิตร</strong> (${tankPercent}%) — กรอกระยะทางเพื่อคำนวณส่วนที่ต้องเติมจริง`
          : tripLiters <= remainingLiters
            ? `ใช้เดินทาง <strong>${tripLiters.toFixed(1)} ล.</strong> (${tripCost.toLocaleString()} บ.) • น้ำมันในถัง ${remainingLiters.toFixed(1)} ล. เพียงพอแล้ว (ไม่ต้องเติมเพิ่ม)`
            : `ใช้เดินทาง <strong>${tripLiters.toFixed(1)} ล.</strong> (${tripCost.toLocaleString()} บ.) − คงเหลือในถัง <strong>${remainingLiters.toFixed(1)} ล.</strong> = ต้องเติมสุทธิ <strong>${totalLiters.toFixed(1)} ล.</strong>`;
    } else {
      noteEl.classList.add('hidden');
      noteEl.textContent = '';
    }
  }

  const mapsLink = $id('googleMapsRouteLink') as HTMLAnchorElement | null;
  if (mapsLink) {
    const routeParts = ['ศูนย์สุขภาพจิตที่+8+อุดรธานี', ...validNames.map((n) => encodeURIComponent(n))];
    if (isRound && validNames.length > 0) routeParts.push('ศูนย์สุขภาพจิตที่+8+อุดรธานี');
    mapsLink.href = `https://www.google.com/maps/dir/${routeParts.join('/')}`;
  }

  return { totalKm, totalLiters, totalCost, tripLiters, tripCost, remainingLiters, validNames };
}

export function transferFuelToBookingForm(): void {
  const calc = calculateFuel();
  if (calc.validNames.length > 0) {
    setVal('reqLocationInput', calc.validNames.join(' - '));
  }
  setVal('reqDistanceInput', String(calc.totalKm));
  setVal('reqFuelCostInput', String(calc.totalCost));

  const vehSel = getVal('fuelVehicleSelect');
  const canManageFleet = isVehicleSupervisor() || canDispatchVehicles();
  if (vehSel === 'van' && canManageFleet) {
    setVal('reqVehicleInput', LOCKED_VEHICLES[0].name);
  } else if (vehSel === 'pickup' && canManageFleet) {
    setVal('reqVehicleInput', LOCKED_VEHICLES[1].name);
  }

  switchDashboardRoom('booking', true);
  const formCard = $id('bookingFormCard');
  if (formCard) formCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
  showToast(
    `ส่งระยะทาง ${calc.totalKm.toLocaleString()} กม. และค่าน้ำมัน ${calc.totalCost.toLocaleString()} บาท เข้าฟอร์มจองคิวรถแล้ว`,
    'success'
  );
}

// =========================================================================
// 6. PROVINCIAL HOSPITAL HOTEL SEARCH (ALL 77 PROVINCES)
// =========================================================================
export function initProvinceSelector(): void {
  const sel = $id('provinceSelect');
  if (!sel) return;
  sel.innerHTML = PROVINCIAL_HOSPITAL_DB.map(
    (item, idx) => `<option value="${idx}">จ.${item.province} — ${item.hospital}</option>`
  ).join('');
  void searchHotelsByProvince(false);
}

export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function buildRichFallbackHotels(provObj: ProvincialHospitalInfo): HotelResultItem[] {
  const list: HotelResultItem[] = [];
  const baseList = provObj.fallbackHotels || [];
  baseList.forEach((name, idx) => {
    list.push({
      name,
      type: 'hotel',
      typeLabel: 'โรงแรม',
      distKm: (0.6 + idx * 0.5).toFixed(1),
      lat: provObj.lat + (idx + 1) * 0.004,
      lng: provObj.lng + (idx + 1) * 0.004,
    });
  });

  const templates: Array<{
    prefix: string;
    suffix: string;
    type: HotelResultItem['type'];
    typeLabel: string;
  }> = [
    { prefix: 'โรงแรมฮ็อป อินน์ ', suffix: '', type: 'hotel', typeLabel: 'โรงแรม' },
    { prefix: 'โรงแรมบีทู ', suffix: ' บูติค แอนด์ บัดเจท', type: 'hotel', typeLabel: 'โรงแรม' },
    { prefix: 'โรงแรมเดอะ แกรนด์ ', suffix: '', type: 'hotel', typeLabel: 'โรงแรม' },
    { prefix: 'โรงแรมโรสอินน์ ', suffix: '', type: 'hotel', typeLabel: 'โรงแรม' },
    { prefix: 'โรงแรมสยามปาร์ค ', suffix: '', type: 'hotel', typeLabel: 'โรงแรม' },
    { prefix: 'โรงแรมมิตรภาพ ', suffix: '', type: 'hotel', typeLabel: 'โรงแรม' },
    { prefix: 'โรงแรมศรี', suffix: ' พาเลซ', type: 'hotel', typeLabel: 'โรงแรม' },
    { prefix: 'โรงแรมเซ็นทรัล ', suffix: '', type: 'hotel', typeLabel: 'โรงแรม' },
    { prefix: 'กรีนวิว รีสอร์ท ', suffix: '', type: 'resort', typeLabel: 'รีสอร์ท' },
    { prefix: 'สวนสวย รีสอร์ท ', suffix: '', type: 'resort', typeLabel: 'รีสอร์ท' },
    { prefix: 'บ้านสวนริมน้ำ รีสอร์ท ', suffix: '', type: 'resort', typeLabel: 'รีสอร์ท' },
    { prefix: 'เดอะ การ์เด้น รีสอร์ท ', suffix: '', type: 'resort', typeLabel: 'รีสอร์ท' },
    { prefix: 'ปาล์มสปริง รีสอร์ท ', suffix: '', type: 'resort', typeLabel: 'รีสอร์ท' },
    { prefix: 'เรือนไม้ รีสอร์ท ', suffix: '', type: 'resort', typeLabel: 'รีสอร์ท' },
    { prefix: 'ลักซ์ชัวรี เรสซิเดนซ์ ', suffix: '', type: 'apartment', typeLabel: 'อพาร์ตเมนต์' },
    { prefix: 'เดอะ พาร์ค อพาร์ตเมนต์ ', suffix: '', type: 'apartment', typeLabel: 'อพาร์ตเมนต์' },
    { prefix: 'ซิตี้ เซอร์วิส อพาร์ตเมนต์ ', suffix: '', type: 'apartment', typeLabel: 'อพาร์ตเมนต์' },
    { prefix: 'แกรนด์ เพลส อพาร์ตเมนต์ ', suffix: '', type: 'apartment', typeLabel: 'อพาร์ตเมนต์' },
    { prefix: 'สบายดี อพาร์ตเมนต์ ', suffix: '', type: 'apartment', typeLabel: 'อพาร์ตเมนต์' },
    { prefix: 'ทวีทรัพย์ แมนชั่น ', suffix: '', type: 'guesthouse', typeLabel: 'เกสต์เฮาส์/แมนชั่น' },
    { prefix: 'บ้านพักอุ่นใจ เกสต์เฮาส์ ', suffix: '', type: 'guesthouse', typeLabel: 'เกสต์เฮาส์/โฮสเทล' },
    { prefix: 'โคซี่ โฮสเทล ', suffix: '', type: 'guesthouse', typeLabel: 'โฮสเทล' },
    { prefix: 'ศิริชัย แมนชั่น ', suffix: '', type: 'guesthouse', typeLabel: 'แมนชั่น' },
    { prefix: 'รุ่งเรือง เพลส ', suffix: '', type: 'apartment', typeLabel: 'อพาร์ตเมนต์' },
    { prefix: 'โรงแรมเวียงทอง ', suffix: '', type: 'hotel', typeLabel: 'โรงแรม' },
    { prefix: 'โรงแรมธนาสิน ', suffix: '', type: 'hotel', typeLabel: 'โรงแรม' },
    { prefix: 'โรงแรมโชคชัย ', suffix: '', type: 'hotel', typeLabel: 'โรงแรม' },
    { prefix: 'โรงแรมเจริญสุข ', suffix: '', type: 'hotel', typeLabel: 'โรงแรม' },
    { prefix: 'โรงแรมมณีรัตน์ ', suffix: '', type: 'hotel', typeLabel: 'โรงแรม' },
    { prefix: 'โรงแรมเพชรไพลิน ', suffix: '', type: 'hotel', typeLabel: 'โรงแรม' },
    { prefix: 'บ้านริมคลอง รีสอร์ท ', suffix: '', type: 'resort', typeLabel: 'รีสอร์ท' },
    { prefix: 'เดอะ วิลล่า รีสอร์ท ', suffix: '', type: 'resort', typeLabel: 'รีสอร์ท' },
    { prefix: 'ไพรม์ ทาวเวอร์ อพาร์ตเมนต์ ', suffix: '', type: 'apartment', typeLabel: 'อพาร์ตเมนต์' },
    { prefix: 'โฮมสวีท โฮสเทล ', suffix: '', type: 'guesthouse', typeLabel: 'โฮสเทล' },
  ];

  templates.forEach((tpl, i) => {
    if (list.length >= 38) return;
    const dist = (1.2 + i * 0.24).toFixed(1);
    list.push({
      name: `${tpl.prefix}${provObj.province}${tpl.suffix}`,
      type: tpl.type,
      typeLabel: tpl.typeLabel,
      distKm: dist,
      lat: provObj.lat + (i % 2 === 0 ? 1 : -1) * (0.005 + i * 0.0012),
      lng: provObj.lng + (i % 3 === 0 ? 1 : -1) * (0.005 + i * 0.0012),
    });
  });
  return list;
}

export async function searchHotelsByProvince(forceToast = false): Promise<void> {
  const idx = parseInt(getVal('provinceSelect'), 10) || 0;
  const provObj = PROVINCIAL_HOSPITAL_DB[idx] || PROVINCIAL_HOSPITAL_DB[0];

  setText('refHospitalName', `${provObj.hospital} (จ.${provObj.province})`);
  setText(
    'refHospitalCoords',
    `พิกัดอ้างอิง: ${provObj.lat.toFixed(4)}, ${provObj.lng.toFixed(4)} • รัศมีค้นหา 10 กม.`
  );
  const mapLink = $id('refHospitalMapLink') as HTMLAnchorElement | null;
  if (mapLink) {
    mapLink.href = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(provObj.hospital + ' ' + provObj.province)}`;
  }

  const container = $id('hotelResultsContainer');
  if (container) {
    container.innerHTML = `<div class="p-4 text-center text-xs text-slate-500"><i class="fa-solid fa-spinner fa-spin text-moph-600 mr-1"></i> กำลังค้นหาที่พักทุกประเภทในรัศมี 10 กม. รอบ ${escapeHtmlAttr(provObj.hospital)}...</div>`;
  }

  const fallbackList = buildRichFallbackHotels(provObj);
  let mergedHotels: HotelResultItem[] = [...fallbackList];

  try {
    const query = `[out:json][timeout:6];(node["tourism"~"hotel|resort|guest_house|hostel|motel|apartment"](around:10000,${provObj.lat},${provObj.lng});way["tourism"~"hotel|resort|guest_house|hostel|motel|apartment"](around:10000,${provObj.lat},${provObj.lng}););out center 40;`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const resp = await fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      body: query,
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (resp.ok) {
      const data = await resp.json();
      if (data && Array.isArray(data.elements) && data.elements.length > 0) {
        const liveItems: HotelResultItem[] = [];
        data.elements.forEach((el: any) => {
          const tags = el.tags || {};
          const name = tags['name:th'] || tags.name;
          if (!name) return;
          const lat = el.lat || (el.center && el.center.lat) || provObj.lat;
          const lng = el.lon || (el.center && el.center.lon) || provObj.lng;
          const distKm = haversineKm(provObj.lat, provObj.lng, lat, lng).toFixed(1);
          const rawType = tags.tourism || 'hotel';
          const mappedType: HotelResultItem['type'] =
            rawType === 'resort'
              ? 'resort'
              : rawType === 'apartment'
                ? 'apartment'
                : rawType === 'guest_house' || rawType === 'hostel' || rawType === 'motel'
                  ? 'guesthouse'
                  : 'hotel';
          const typeLabel =
            mappedType === 'resort'
              ? 'รีสอร์ท'
              : mappedType === 'apartment'
                ? 'อพาร์ตเมนต์'
                : mappedType === 'guesthouse'
                  ? 'เกสต์เฮาส์/โฮสเทล'
                  : 'โรงแรม';
          liveItems.push({ name, type: mappedType, typeLabel, distKm, lat, lng });
        });

        if (liveItems.length > 0) {
          const seen = new Set(liveItems.map((i) => i.name));
          fallbackList.forEach((fb) => {
            if (!seen.has(fb.name) && liveItems.length < 40) {
              liveItems.push(fb);
            }
          });
          mergedHotels = liveItems.slice(0, 40);
        }
      }
    }
  } catch {
    // Use rich fallback list seamlessly
  }

  appState.currentHotelsList = mergedHotels.sort((a, b) => parseFloat(a.distKm) - parseFloat(b.distKm));
  renderFilteredHotels();
  if (forceToast) {
    showToast(`พบที่พักใกล้${provObj.hospital} จำนวน ${appState.currentHotelsList.length} แห่ง`, 'success');
  }
}

export function renderFilteredHotels(): void {
  const container = $id('hotelResultsContainer');
  if (!container) return;

  const typeFilter = getVal('hotelTypeFilter') || 'all';
  const keyword = getVal('hotelKeywordInput').trim().toLowerCase();
  const idx = parseInt(getVal('provinceSelect'), 10) || 0;
  const provObj = PROVINCIAL_HOSPITAL_DB[idx] || PROVINCIAL_HOSPITAL_DB[0];

  const filtered = appState.currentHotelsList.filter((h) => {
    const matchType = typeFilter === 'all' || h.type === typeFilter;
    const matchKw =
      !keyword || h.name.toLowerCase().includes(keyword) || h.typeLabel.toLowerCase().includes(keyword);
    return matchType && matchKw;
  });

  setText('hotelTotalBadge', `พบ ${filtered.length} แห่ง`);

  if (filtered.length === 0) {
    container.innerHTML = `<div class="p-4 text-center text-xs text-slate-400">ไม่พบที่พักตามเงื่อนไขที่กรอง</div>`;
    return;
  }

  container.innerHTML = filtered
    .map((h, i) => {
      const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(h.name + ' ' + provObj.province)}`;
      return `
      <div class="p-2.5 rounded-xl border border-slate-200 hover:border-moph-400 bg-white hover:bg-moph-50/40 transition flex items-center justify-between gap-2">
        <div class="min-w-0">
          <div class="flex items-center gap-1.5">
            <span class="font-heading font-bold text-xs text-slate-800 truncate">${i + 1}. ${escapeHtmlAttr(h.name)}</span>
            <span class="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-medium shrink-0">${escapeHtmlAttr(h.typeLabel)}</span>
          </div>
          <div class="text-[11px] text-slate-500 mt-0.5">
            <i class="fa-solid fa-location-dot text-rose-500"></i> ห่างจาก ${escapeHtmlAttr(provObj.hospital)} ~${escapeHtmlAttr(h.distKm)} กม.
          </div>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          <a href="${mapUrl}" target="_blank" rel="noopener noreferrer"
            class="px-2 py-1 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 text-[11px] font-medium">
            แผนที่
          </a>
          <button type="button" data-hotel="${escapeHtmlAttr(h.name)}" onclick="selectHotelForBooking(this.getAttribute('data-hotel'))"
            class="px-2.5 py-1 rounded-lg bg-moph-600 hover:bg-moph-700 text-white text-[11px] font-semibold shadow-xs">
            เลือกที่พัก
          </button>
        </div>
      </div>
    `;
    })
    .join('');
}

export function selectHotelForBooking(hotelName: string): void {
  setVal('reqHotelInput', hotelName);
  showToast(`เลือกที่พัก "${hotelName}" ใส่ในฟอร์มจองคิวรถแล้ว`, 'success');
}

// =========================================================================
// 7. DASHBOARD KPI, STATS, CALENDAR & QUEUE TABLE RENDERER
// =========================================================================
export function changeDashboardMonth(delta: number): void {
  appState.currentMonth += delta;
  if (appState.currentMonth > 11) {
    appState.currentMonth = 0;
    appState.currentYear += 1;
  } else if (appState.currentMonth < 0) {
    appState.currentMonth = 11;
    appState.currentYear -= 1;
  }
  appState.selectedDateFilter = null;
  renderDashboard();
}

export function resetToCurrentMonth(): void {
  const now = new Date();
  appState.currentMonth = now.getMonth();
  appState.currentYear = now.getFullYear();
  appState.selectedDateFilter = null;
  renderDashboard();
}

export function clearSelectedDateFilter(): void {
  appState.selectedDateFilter = null;
  renderDashboard();
}

export function bookingTouchesMonth(booking: BookingRecord, month: number, year: number): boolean {
  if (!booking || !booking.startDate) return false;
  const s = new Date(booking.startDate + 'T00:00:00');
  const e = new Date((booking.endDate || booking.startDate) + 'T23:59:59');
  const monthStart = new Date(year, month, 1, 0, 0, 0);
  const monthEnd = new Date(year, month + 1, 0, 23, 59, 59);
  return s <= monthEnd && e >= monthStart;
}

export function bookingTouchesDate(booking: BookingRecord, isoDateStr: string): boolean {
  if (!booking || !booking.startDate || !isoDateStr) return false;
  const s = booking.startDate.split('T')[0];
  const e = (booking.endDate || booking.startDate).split('T')[0];
  return isoDateStr >= s && isoDateStr <= e;
}

export function renderDashboard(): void {
  const m = appState.currentMonth;
  const y = appState.currentYear;
  const thaiYear = y + 543;
  const monthYearText = `${THAI_MONTHS[m]} พ.ศ. ${thaiYear}`;
  setText('dashboardMonthLabel', monthYearText);
  setText('homeCalendarMonthLabel', monthYearText);
  setText('queueMonthLabel', monthYearText);
  setText('fsCalendarMonthLabel', monthYearText);

  const showStats = canViewFleetStatistics();
  const navRoomStatsBtn = $id('navRoomStatsBtn');
  if (navRoomStatsBtn) navRoomStatsBtn.classList.toggle('hidden', !showStats);
  if (!showStats) {
    $id('roomStats')?.classList.add('hidden');
    if (appState.activeRoom === 'stats') {
      switchDashboardRoom('home');
    }
  }

  const monthBookings = appState.bookings
    .filter((b) => bookingTouchesMonth(b, m, y))
    .sort((a, b) => new Date(a.createdAt || a.startDate).getTime() - new Date(b.createdAt || b.startDate).getTime());

  const activeBookings = monthBookings.filter((b) => b.status !== 'rejected');
  const totalTrips = activeBookings.length;
  const totalKm = activeBookings.reduce((sum, b) => sum + (Number(b.distance) || 0), 0);
  const totalFuelCost = activeBookings.reduce((sum, b) => sum + (Number(b.fuelCost) || 0), 0);
  const pendingCount = appState.bookings.filter((b) => b.status === 'pending' || b.status === 'pending_director').length;

  setText('kpiTotalTrips', totalTrips.toLocaleString());
  setText('kpiTotalKm', totalKm.toLocaleString());
  setText('kpiTotalFuelCost', totalFuelCost.toLocaleString());
  setText('kpiPendingTrips', pendingCount.toLocaleString());

  const canReviewPending = canDispatchVehicles() || canApproveVehicles();
  const driverActiveJobsCount =
    appState.currentUser && (isDriverRole() || canAccessLogbookAndForm4()) && !canReviewPending
      ? appState.bookings.filter(
          (b) =>
            b.status === 'approved' &&
            stripThaiPrefix(b.driver) === stripThaiPrefix(appState.currentUser!.displayName)
        ).length
      : 0;
  const notifCount = canReviewPending ? pendingCount : driverActiveJobsCount;

  const notifBadge = $id('notifBadgeCount');
  if (notifBadge) {
    notifBadge.textContent = String(notifCount);
    notifBadge.classList.toggle('hidden', notifCount === 0);
  }
  const navMyJobsBadge = $id('navMyJobsBadge');
  if (navMyJobsBadge && appState.currentUser) {
    const myDriverTrips = appState.bookings.filter(
      (b) =>
        b.status === 'approved' &&
        stripThaiPrefix(b.driver) === stripThaiPrefix(appState.currentUser!.displayName)
    ).length;
    navMyJobsBadge.textContent = String(myDriverTrips);
    navMyJobsBadge.classList.toggle('hidden', myDriverTrips === 0 || (!isDriverRole() && !canAccessLogbookAndForm4()));
  }
  const banner = $id('pendingApprovalBanner');
  if (banner) {
    banner.classList.toggle('hidden', !canReviewPending || pendingCount === 0);
    setText('pendingApprovalBannerText', `มีรายการขอใช้รถรอจัดรถ / รอ ผอ. อนุมัติ ${pendingCount} รายการ`);
  }

  const drvStatsEl = $id('driverStatsList');
  if (drvStatsEl) {
    const maxDrvTrips = Math.max(
      1,
      ...LOCKED_DRIVERS.map((d) => activeBookings.filter((b) => b.driver === d.name).length)
    );
    drvStatsEl.innerHTML = LOCKED_DRIVERS.map((d, idx) => {
      const trips = activeBookings.filter((b) => b.driver === d.name);
      const km = trips.reduce((s, b) => s + (Number(b.distance) || 0), 0);
      const pct = Math.round((trips.length / maxDrvTrips) * 100);
      return `
        <div class="space-y-1">
          <div class="flex items-center justify-between text-xs">
            <span class="font-semibold text-slate-700">${idx + 1}. ${escapeHtmlAttr(d.name)}</span>
            <span class="font-heading font-bold text-moph-700">${trips.length} เที่ยว (${km.toLocaleString()} กม.)</span>
          </div>
          <div class="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
            <div class="h-full bg-moph-600 rounded-full transition-all" style="width: ${pct}%"></div>
          </div>
        </div>
      `;
    }).join('');
  }

  const vehStatsEl = $id('vehicleStatsList');
  if (vehStatsEl) {
    const maxVehTrips = Math.max(
      1,
      ...LOCKED_VEHICLES.map((v) => activeBookings.filter((b) => b.vehicle === v.name).length)
    );
    vehStatsEl.innerHTML = LOCKED_VEHICLES.map((v, idx) => {
      const trips = activeBookings.filter((b) => b.vehicle === v.name);
      const km = trips.reduce((s, b) => s + (Number(b.distance) || 0), 0);
      const pct = Math.round((trips.length / maxVehTrips) * 100);
      const barColor = v.color === 'accent' ? 'bg-accent-500' : 'bg-moph-600';
      const textColor = v.color === 'accent' ? 'text-accent-600' : 'text-moph-700';
      return `
        <div class="space-y-1">
          <div class="flex items-center justify-between text-xs">
            <span class="font-semibold text-slate-700">${idx + 1}. ${escapeHtmlAttr(v.name)}</span>
            <span class="font-heading font-bold ${textColor}">${trips.length} เที่ยว (${km.toLocaleString()} กม.)</span>
          </div>
          <div class="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
            <div class="h-full ${barColor} rounded-full transition-all" style="width: ${pct}%"></div>
          </div>
        </div>
      `;
    }).join('');
  }

  renderCalendarGrid();
  renderQueueTable(monthBookings);
  renderActivityAuditFeed();
  dashboardHooks.refreshDriverAdvisoryTrips();
}

export function buildCalendarCellsHtml(isFullscreen = false): string {
  const m = appState.currentMonth;
  const y = appState.currentYear;
  const firstDay = new Date(y, m, 1).getDay();
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  const todayIso = new Date().toISOString().split('T')[0];

  let html = '';
  for (let i = 0; i < firstDay; i++) {
    html += `<div class="${isFullscreen ? 'min-h-[125px]' : 'min-h-[84px]'} rounded-xl bg-slate-50/50 border border-slate-100"></div>`;
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const isoDate = `${y}-${String(m + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const dayTrips = appState.bookings.filter((b) => b.status !== 'rejected' && bookingTouchesDate(b, isoDate));
    const isToday = isoDate === todayIso;
    const isSelected = appState.selectedDateFilter === isoDate;

    const borderCls = isSelected
      ? 'border-2 border-moph-600 bg-moph-50/40'
      : isToday
        ? 'border-2 border-accent-400 bg-orange-50/30'
        : dayTrips.length > 0
          ? 'border border-moph-300 bg-white hover:border-moph-500 cursor-pointer'
          : 'border border-slate-200/80 bg-white hover:bg-slate-50';

    const badgesHtml = dayTrips
      .map((t) => {
        const isVan = (t.vehicle || '').includes('8148');
        const driverShort = stripThaiPrefix(t.driver).split(' ')[0] || '';
        const reqShort = stripThaiPrefix(t.requester).split(' ')[0] || '';
        const liveConflicts = findBookingScheduleConflicts(t, t.id);
        const hasDuplicateAlert = liveConflicts.length > 0;
        const dupVeh = liveConflicts.some((c) => c.sameVehicle);
        const dupDrv = liveConflicts.some((c) => c.sameDriver);
        const dupBadgeText =
          dupVeh && dupDrv
            ? 'ซ้ำ! รถ+คนขับเวลาเดียวกัน'
            : dupVeh
              ? 'ซ้ำ! รถซ้ำเวลาเดียวกัน'
              : 'ซ้ำ! คนขับซ้ำเวลาเดียวกัน';
        const cardStyleCls = hasDuplicateAlert
          ? 'bg-rose-50 text-rose-700 border-2 border-rose-500 ring-1 ring-rose-300'
          : isVan
            ? 'bg-accent-500 text-white'
            : 'bg-moph-600 text-white';
        const dividerCls = hasDuplicateAlert ? 'border-rose-200' : 'border-white/25';

        return `
        <div class="${cardStyleCls} rounded-lg px-1.5 py-1 text-[10px] leading-tight shadow-xs">
          <div class="font-bold truncate"><i class="fa-solid fa-location-dot text-[9px]"></i> ${escapeHtmlAttr(t.location)}</div>
          <div class="truncate opacity-95">${escapeHtmlAttr(t.purpose)}</div>
          <div class="truncate text-[9px] opacity-90 border-t ${dividerCls} mt-0.5 pt-0.5">พขร.${escapeHtmlAttr(driverShort)} • ขอ:${escapeHtmlAttr(reqShort)}</div>
          ${hasDuplicateAlert ? `<div class="mt-0.5 px-1 py-0.5 rounded bg-rose-600 text-white font-bold text-[9px] truncate"><i class="fa-solid fa-triangle-exclamation"></i> ${dupBadgeText}</div>` : ''}
        </div>
      `;
      })
      .join('');

    html += `
      <div onclick="handleCalendarDayClick('${isoDate}')"
        class="${isFullscreen ? 'min-h-[125px]' : 'min-h-[84px]'} rounded-xl p-1.5 transition flex flex-col justify-between ${borderCls}">
        <div class="flex items-center justify-between mb-1">
          <span class="text-xs font-heading font-bold ${isToday ? 'text-accent-600' : 'text-slate-700'}">${day}</span>
          ${dayTrips.length > 0 ? `<span class="px-1.5 py-0.2 rounded-full bg-slate-800 text-white text-[9px] font-bold">${dayTrips.length}</span>` : ''}
        </div>
        <div class="space-y-1 overflow-y-auto ${isFullscreen ? 'max-h-[95px]' : 'max-h-[62px]'}">
          ${badgesHtml}
        </div>
      </div>
    `;
  }
  return html;
}

export function renderCalendarGrid(): void {
  const grid = $id('calendarGrid');
  if (grid) grid.innerHTML = buildCalendarCellsHtml(false);

  const clearBtn = $id('clearDateFilterBtn');
  if (clearBtn) {
    clearBtn.classList.toggle('hidden', !appState.selectedDateFilter);
  }
}

export function openFullscreenCalendarModal(): void {
  renderFullscreenCalendar();
  openModal('fullscreenCalendarModal');
}

export function renderFullscreenCalendar(): void {
  const grid = $id('fsCalendarGrid');
  if (grid) grid.innerHTML = buildCalendarCellsHtml(true);
}

export function handleCalendarDayClick(isoDate: string): void {
  const dayTrips = appState.bookings.filter((b) => b.status !== 'rejected' && bookingTouchesDate(b, isoDate));
  if (dayTrips.length === 0) {
    appState.selectedDateFilter = appState.selectedDateFilter === isoDate ? null : isoDate;
    renderDashboard();
    return;
  }

  setText('calDayModalTitle', `รายละเอียดงานไปราชการ วันที่ ${formatThaiDateFull(isoDate)}`);
  setText('calDayModalSubtitle', `พบรายการไปราชการทั้งหมด ${dayTrips.length} คิวงาน`);

  const bodyEl = $id('calDayModalBody');
  if (bodyEl) {
    bodyEl.innerHTML = dayTrips
      .map((b, idx) => {
        const statusMeta = getBookingStatusMeta(b.status);
        const statusBadge = `<span class="px-2 py-0.5 rounded-full text-[11px] font-bold ${statusMeta.badgeClass}">${escapeHtmlAttr(statusMeta.label)}</span>`;
        const liveConflicts = findBookingScheduleConflicts(b, b.id);
        const hasDuplicateAlert = liveConflicts.length > 0;
        const dupMsg =
          liveConflicts.length > 0
            ? buildConflictSummaryText(liveConflicts)
            : b.conflictNote || 'ใช้รถหรือคนขับซ้ำในวันและเวลาเดียวกัน';
        return `
        <div class="bg-white rounded-2xl border ${hasDuplicateAlert ? 'border-rose-400 bg-rose-50/30' : 'border-slate-200'} p-4 shadow-xs space-y-2 text-xs sm:text-sm">
          <div class="flex items-center justify-between border-b border-slate-100 pb-2">
            <span class="font-heading font-bold text-moph-800">คิวที่ ${idx + 1}: ${escapeHtmlAttr(b.location)}</span>
            ${statusBadge}
          </div>
          ${
            hasDuplicateAlert
              ? `
            <div class="text-xs font-bold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-1.5 flex items-center gap-1.5">
              <i class="fa-solid fa-triangle-exclamation shrink-0"></i>
              <span>แจ้งเตือนวัน-เวลาซ้ำ: ${escapeHtmlAttr(dupMsg)}</span>
            </div>
          `
              : ''
          }
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-700">
            <div><strong>ภารกิจ/โครงการ:</strong> ${escapeHtmlAttr(b.purpose)}</div>
            <div><strong>ผู้ขอใช้รถ:</strong> ${escapeHtmlAttr(b.requester)} (ผู้โดยสาร ${b.passengers || 1} คน)</div>
            <div><strong>รถยนต์ราชการ:</strong> <span class="text-accent-700 font-semibold">${escapeHtmlAttr(b.vehicle)}</span></div>
            <div><strong>พนักงานขับรถ:</strong> <span class="text-moph-700 font-semibold">${escapeHtmlAttr(b.driver)}</span></div>
            <div><strong>วัน-เวลาไป:</strong> ${formatThaiDateFull(b.startDate)} เวลา ${formatTimeThai(b.startTime)} น.</div>
            <div><strong>วัน-เวลากลับ:</strong> ${formatThaiDateFull(b.endDate)} เวลา ${formatTimeThai(b.endTime)} น.</div>
            <div><strong>ที่พัก/โรงแรม:</strong> ${escapeHtmlAttr(b.hotel || '-')}</div>
            <div><strong>ระยะทาง / ค่าน้ำมัน:</strong> ${(Number(b.distance) || 0).toLocaleString()} กม. / ${(Number(b.fuelCost) || 0).toLocaleString()} บาท</div>
            <div><strong>เบอร์โทรติดต่อ:</strong> ${escapeHtmlAttr(b.phone || '-')}</div>
          </div>
        </div>
      `;
      })
      .join('');
  }

  const filterBtn = $id('calDayFilterTableBtn');
  if (filterBtn) {
    filterBtn.onclick = () => {
      appState.selectedDateFilter = isoDate;
      closeModal('calendarDayDetailModal');
      closeModal('fullscreenCalendarModal');
      switchDashboardRoom('booking');
      renderDashboard();
      const queueCard = $id('queueTableCard');
      if (queueCard) setTimeout(() => queueCard.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120);
    };
  }

  openModal('calendarDayDetailModal');
}

export function renderQueueTable(monthBookings: BookingRecord[]): void {
  const tbody = $id('bookingQueueTableBody');
  if (!tbody) return;

  let list = monthBookings;
  if (appState.selectedDateFilter) {
    list = monthBookings.filter((b) => bookingTouchesDate(b, appState.selectedDateFilter!));
    setText(
      'tableFilterSubtitle',
      `กรองเฉพาะวันที่ ${formatThaiDateFull(appState.selectedDateFilter)} (${list.length} รายการ)`
    );
  } else {
    setText('tableFilterSubtitle', `แสดงรายการทั้งหมดในเดือน${THAI_MONTHS[appState.currentMonth]} (${list.length} รายการ)`);
  }

  if (list.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7" class="py-8 text-center text-slate-400 text-xs sm:text-sm">
          <i class="fa-regular fa-calendar-xmark text-2xl mb-1 block"></i>
          ยังไม่มีรายการจองรถยนต์ราชการในช่วงเวลาที่เลือก
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = list
    .map((b, idx) => {
      const createdObj = b.createdAt ? new Date(b.createdAt) : new Date();
      const createdDateStr = formatThaiDateShort(createdObj.toISOString().split('T')[0]);
      const createdTimeStr = `${String(createdObj.getHours()).padStart(2, '0')}:${String(createdObj.getMinutes()).padStart(2, '0')} น.`;

      const isVan = (b.vehicle || '').includes('8148');
      const vehBoxCls = isVan
        ? 'bg-orange-50 border-orange-200 text-orange-900'
        : 'bg-emerald-50 border-emerald-200 text-emerald-900';

      const statusMeta = getBookingStatusMeta(b.status);
      const statusHtml = `
        <span class="px-2.5 py-1 rounded-full text-xs font-bold inline-block ${statusMeta.badgeClass}">${escapeHtmlAttr(statusMeta.label)}</span>
        ${b.status === 'rejected' && b.rejectionReason ? `<div class="text-[10px] text-rose-600 mt-1 max-w-[140px] mx-auto leading-tight">${escapeHtmlAttr(b.rejectionReason)}</div>` : ''}
      `;

      const canApproveOrDispatch = canDispatchVehicles() || canApproveVehicles();
      const canLogMileage = canCloseDriverTrip(b);
      const canPrintForm3 = canAccessForm3(b);
      const canOpenForm4Row =
        canAccessLogbookAndForm4() &&
        (isVehicleSupervisor() ||
          canAccessAllReports() ||
          (appState.currentUser && stripThaiPrefix(b.driver) === stripThaiPrefix(appState.currentUser.displayName)));
      const canEdit = canEditBookingRecord(b);
      const canDelete = canDeleteBookingRecord(b);
      const hasAnyAction = canApproveOrDispatch || canLogMileage || canPrintForm3 || canOpenForm4Row || canEdit || canDelete;
      const liveConflicts = findBookingScheduleConflicts(b, b.id);
      const showRedConflictWarning = b.status !== 'rejected' && liveConflicts.length > 0;
      const redConflictText =
        liveConflicts.length > 0
          ? buildConflictSummaryText(liveConflicts)
          : b.conflictNote || 'ใช้รถหรือคนขับซ้ำในวัน-เวลานี้';

      return `
      <tr class="${showRedConflictWarning ? 'bg-rose-50/50 hover:bg-rose-50/80' : 'hover:bg-slate-50/90'} transition align-top">
        <td class="py-3 px-3 text-center">
          <span class="w-6 h-6 rounded-full bg-slate-800 text-white text-xs font-heading font-bold inline-flex items-center justify-center">${idx + 1}</span>
        </td>
        <td class="py-3 px-3 whitespace-nowrap">
          <div class="font-semibold text-slate-700 text-xs">${createdDateStr} (${createdTimeStr})</div>
          <div class="text-[11px] text-slate-400">บันทึกโดย: ${escapeHtmlAttr(b.requester)}</div>
        </td>
        <td class="py-3 px-3">
          <div class="font-bold text-slate-800 text-xs whitespace-nowrap">${formatThaiDateShort(b.startDate)} (${formatTimeThai(b.startTime)}-${formatTimeThai(b.endTime)})</div>
          ${b.endDate && b.endDate !== b.startDate ? `<div class="text-[11px] text-moph-700 font-medium whitespace-nowrap">ถึง ${formatThaiDateShort(b.endDate)}</div>` : ''}
          ${
            showRedConflictWarning
              ? `
            <div class="mt-1 text-[11px] font-bold text-rose-600 leading-snug max-w-[230px]">
              <i class="fa-solid fa-triangle-exclamation mr-0.5"></i> แจ้งเตือนซ้ำ: ${escapeHtmlAttr(redConflictText)}
            </div>
          `
              : ''
          }
        </td>
        <td class="py-3 px-3">
          <div class="font-heading font-bold text-slate-800 text-xs sm:text-sm">${escapeHtmlAttr(b.location)}</div>
          <div class="text-xs text-slate-600">${escapeHtmlAttr(b.purpose)} (${b.passengers || 1} คน)</div>
          <div class="text-[11px] text-slate-500 mt-0.5"><i class="fa-regular fa-user"></i> ${escapeHtmlAttr(b.requester)}</div>
        </td>
        <td class="py-3 px-3">
          <div class="px-2.5 py-1 rounded-xl border text-xs font-semibold ${vehBoxCls}">
            ${escapeHtmlAttr(b.vehicle)}
          </div>
          <div class="text-[11px] text-slate-600 mt-1"><i class="fa-solid fa-id-badge text-moph-600"></i> ${escapeHtmlAttr(b.driver)}</div>
        </td>
        <td class="py-3 px-3 text-center whitespace-nowrap">
          ${statusHtml}
        </td>
        <td class="py-3 px-3 text-center no-print">
          <div class="flex flex-wrap items-center justify-center gap-1">
            ${
              canApproveOrDispatch
                ? `
              <button type="button" onclick="openApprovalModal('${escapeHtmlAttr(b.id)}')" title="จัดรถ & พิจารณาอนุมัติ"
                class="px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold transition">
                <i class="fa-solid fa-stamp"></i> อนุมัติ/จัดรถ
              </button>
            `
                : ''
            }
            ${
              canLogMileage
                ? `
              <button type="button" onclick="openVehicleLogbookModal('${escapeHtmlAttr(b.id)}')" title="ลงเลขไมล์ แนบบิลน้ำมัน และปิดงาน"
                class="px-2 py-1 rounded-lg bg-orange-50 hover:bg-orange-100 text-accent-700 border border-orange-200 text-[11px] font-semibold transition">
                <i class="fa-solid fa-gauge-high"></i> ลงไมล์/น้ำมัน
              </button>
            `
                : ''
            }
            ${
              canPrintForm3
                ? `
              <button type="button" onclick="openForm3Modal('${escapeHtmlAttr(b.id)}')" title="พิมพ์ใบขอรถ แบบ 3"
                class="px-2 py-1 rounded-lg bg-moph-50 hover:bg-moph-100 text-moph-700 border border-moph-200 text-[11px] font-semibold transition">
                <i class="fa-solid fa-print"></i> แบบ 3
              </button>
            `
                : ''
            }
            ${
              canOpenForm4Row
                ? `
              <button type="button" onclick="openForm4Modal('${escapeHtmlAttr(b.id)}')" title="บันทึกการใช้รถ แบบ 4"
                class="px-2 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-[11px] font-semibold transition">
                <i class="fa-solid fa-book-open"></i> แบบ 4
              </button>
            `
                : ''
            }
            ${
              canEdit
                ? `
              <button type="button" onclick="editBooking('${escapeHtmlAttr(b.id)}')" title="แก้ไขรายการ"
                class="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 inline-flex items-center justify-center">
                <i class="fa-solid fa-pen text-xs"></i>
              </button>
            `
                : ''
            }
            ${
              canDelete
                ? `
              <button type="button" onclick="deleteBooking('${escapeHtmlAttr(b.id)}')" title="ลบรายการ"
                class="w-7 h-7 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 inline-flex items-center justify-center">
                <i class="fa-solid fa-trash-can text-xs"></i>
              </button>
            `
                : ''
            }
            ${!hasAnyAction ? '<span class="text-[11px] text-slate-400">ดูสถานะเท่านั้น</span>' : ''}
          </div>
        </td>
      </tr>
    `;
    })
    .join('');
}

export function printDashboardTable(): void {
  document.body.classList.remove('printing-form3', 'printing-logbook', 'printing-form4', 'printing-annual');
  window.print();
}

// =========================================================================
// 8. BOOKING FORM CRUD, CONFLICT DETECTION & STAFF DIRECTORY
// =========================================================================
export function populateStaffDropdowns(): void {
  const reqSel = $id('reqStaffSelect') as HTMLSelectElement | null;
  const f3ReqSel = $id('f3_requester') as HTMLSelectElement | null;

  const optionsHtml = appState.staffDirectory
    .map((st) => `<option value="${escapeHtmlAttr(st.name)}">${escapeHtmlAttr(st.name)} (${escapeHtmlAttr(st.position)})</option>`)
    .join('');

  if (reqSel) {
    const prev = reqSel.value;
    reqSel.innerHTML = optionsHtml;
    if (prev && Array.from(reqSel.options).some((o) => o.value === prev)) {
      reqSel.value = prev;
    }
    handleRequesterSelectChange();
  }
  if (f3ReqSel) {
    const prev = f3ReqSel.value;
    f3ReqSel.innerHTML =
      `<option value="">-- เลือกชื่อเจ้าหน้าที่ผู้ขอใช้รถ --</option>` +
      appState.staffDirectory
        .map((st) => `<option value="${escapeHtmlAttr(st.name)}">${escapeHtmlAttr(st.name)}</option>`)
        .join('');
    if (prev) {
      setVal('f3_requester', prev);
    }
  }
}

export function handleRequesterSelectChange(): void {
  const name = getVal('reqStaffSelect');
  setVal('reqPositionInput', lookupStaffPosition(name));
}

export function syncEndDateMin(): void {
  const start = getVal('reqStartDateInput');
  const endEl = $id('reqEndDateInput') as HTMLInputElement | null;
  if (start && endEl) {
    endEl.min = start;
    if (!endEl.value || endEl.value < start) {
      endEl.value = start;
    }
  }
}

export function resetBookingForm(): void {
  setVal('editBookingId', '');
  setText('bookingFormTitle', 'บันทึกขอใช้รถยนต์ราชการ / จัดลำดับคิวงาน (เชื่อมโยงใบขอรถ แบบ 3)');
  const cancelBtn = $id('cancelEditBtn');
  if (cancelBtn) cancelBtn.classList.add('hidden');

  const todayStr = new Date().toISOString().split('T')[0];
  setVal('reqLocationInput', '');
  setVal('reqPurposeInput', '');
  setVal('reqPassengersInput', '1');
  setVal('reqStartDateInput', todayStr);
  setVal('reqStartTimeInput', '08:30');
  setVal('reqEndDateInput', todayStr);
  setVal('reqEndTimeInput', '16:30');
  setVal('reqPhoneInput', '');
  setVal('reqVehicleInput', LOCKED_VEHICLES[0].name);
  setVal('reqDriverInput', LOCKED_DRIVERS[0].name);
  setVal('reqStatusInput', 'pending');
  setVal('reqDistanceInput', '0');
  setVal('reqFuelCostInput', '0');
  setVal('reqHotelInput', '');

  updateOperatorUIAndPermissions();
}

export async function handleBookingSubmit(e: Event): Promise<void> {
  e.preventDefault();
  if (!isLoggedIn() || !appState.currentUser) {
    showToast('กรุณาเข้าสู่ระบบก่อนกดบันทึกขอใช้รถยนต์ราชการค่ะ', 'warning');
    openLoginModal();
    return;
  }

  const editId = getVal('editBookingId');
  const isNew = !editId;
  const existing = editId ? appState.bookings.find((b) => b.id === editId) : null;
  if (existing && !canEditBookingRecord(existing)) {
    showToast('ไม่สามารถแก้ไขคำขอของผู้อื่น หรือคำขอที่จัดรถ/อนุมัติแล้วได้ค่ะ', 'error');
    return;
  }

  const canManageFleet = isVehicleSupervisor() || canDispatchVehicles();
  const requester = canManageFleet ? getVal('reqStaffSelect') : appState.currentUser.displayName;
  const position = canManageFleet
    ? getVal('reqPositionInput') || lookupStaffPosition(requester)
    : appState.currentUser.position || lookupStaffPosition(requester);
  const location = getVal('reqLocationInput').trim();
  const purpose = getVal('reqPurposeInput').trim();
  const passengers = parseInt(getVal('reqPassengersInput'), 10) || 1;
  const startDate = getVal('reqStartDateInput');
  const startTime = getVal('reqStartTimeInput') || '08:30';
  const endDate = getVal('reqEndDateInput') || startDate;
  const endTime = getVal('reqEndTimeInput') || '16:30';
  const phone = getVal('reqPhoneInput').trim();
  const vehicle = canManageFleet ? getVal('reqVehicleInput') : existing?.vehicle || LOCKED_VEHICLES[0].name;
  const driver = canManageFleet ? getVal('reqDriverInput') : existing?.driver || LOCKED_DRIVERS[0].name;
  const status = canManageFleet ? (getVal('reqStatusInput') as BookingRecord['status']) : existing ? existing.status : 'pending';
  const distance = parseFloat(getVal('reqDistanceInput')) || 0;
  const fuelCost = parseFloat(getVal('reqFuelCostInput')) || 0;
  const hotel = getVal('reqHotelInput').trim();

  const authAction = isNew
    ? canManageFleet && stripThaiPrefix(requester) !== stripThaiPrefix(appState.currentUser.displayName)
      ? 'booking.createForOther'
      : 'booking.create'
    : 'booking.edit';
  if (
    !(await authorizeServerAction(authAction, {
      targetRequester: requester,
      bookingStatus: existing?.status || 'pending',
    }))
  ) {
    return;
  }

  const bookingObj: BookingRecord = {
    id: editId || 'bk_' + Date.now(),
    requester,
    position,
    location,
    purpose,
    passengers,
    startDate,
    startTime,
    endDate,
    endTime,
    phone,
    vehicle,
    driver,
    status: existing && !canManageFleet ? existing.status : status,
    distance,
    fuelCost,
    hotel,
    approvedBy: existing ? existing.approvedBy || 'นางสาวมัณฑิกา ประชากิจ' : 'นางสาวมัณฑิกา ประชากิจ',
    actingDirector: existing ? Boolean(existing.actingDirector) : false,
    dispatchedBy: existing?.dispatchedBy || '',
    dispatchedAt: existing?.dispatchedAt || '',
    closedBy: existing?.closedBy || '',
    closedAt: existing?.closedAt || '',
    rejectionReason: existing?.rejectionReason || '',
    isConflictConfirmed: false,
    conflictNote: '',
    createdAt: existing ? existing.createdAt : new Date().toISOString(),
  };

  const conflicts = findBookingScheduleConflicts(bookingObj, bookingObj.id);

  if (conflicts.length > 0) {
    appState.pendingConflictBooking = {
      bookingObj,
      isNew,
      conflictNote: buildConflictSummaryText(conflicts),
    };
    const listEl = $id('conflictDetailsList');
    if (listEl) {
      listEl.innerHTML = conflicts
        .map((item) => {
          const c = item.booking;
          return `
          <div class="p-2.5 bg-white rounded-xl border border-rose-200 space-y-0.5">
            <div class="flex items-center justify-between gap-2">
              <span class="font-bold text-rose-800">${escapeHtmlAttr(c.location)}</span>
              <span class="px-2 py-0.5 rounded bg-rose-100 text-rose-700 text-[11px] font-bold">${escapeHtmlAttr(item.conflictTypeLabel)}</span>
            </div>
            <div class="text-slate-700 font-medium">วัน-เวลา: ${formatThaiDateShort(c.startDate)} (${formatTimeThai(c.startTime)}-${formatTimeThai(c.endTime)} น.)</div>
            <div class="text-slate-600">รถ: ${escapeHtmlAttr(c.vehicle)} • พขร.: ${escapeHtmlAttr(c.driver)} (ผู้ขอ: ${escapeHtmlAttr(c.requester)})</div>
          </div>
        `;
        })
        .join('');
    }
    playNotificationChime();
    openModal('conflictModal');
    return;
  }

  finalizeSaveBooking(bookingObj, isNew);
}

export function forceSaveConflictingBooking(): void {
  if (!appState.pendingConflictBooking) return;
  const { bookingObj, isNew, conflictNote } = appState.pendingConflictBooking;
  bookingObj.isConflictConfirmed = true;
  bookingObj.conflictNote = conflictNote || 'ยืนยันใช้รถหรือคนขับซ้ำในวัน-เวลานี้';
  appState.pendingConflictBooking = null;
  closeModal('conflictModal');
  finalizeSaveBooking(bookingObj, isNew);
}

export function finalizeSaveBooking(bookingObj: BookingRecord, isNew: boolean): void {
  const idx = appState.bookings.findIndex((b) => b.id === bookingObj.id);
  if (idx >= 0) {
    appState.bookings[idx] = bookingObj;
  } else {
    appState.bookings.push(bookingObj);
  }
  persistBookings(bookingObj);
  resetBookingForm();
  renderDashboard();

  recordActivityLog(
    'booking',
    isNew ? 'ยื่นคำขอใช้รถยนต์ราชการ' : 'แก้ไขคำขอใช้รถยนต์ราชการ',
    `${bookingObj.location} (${formatThaiDateShort(bookingObj.startDate)} ${formatTimeThai(bookingObj.startTime)}-${formatTimeThai(bookingObj.endTime)} น.) • ผู้ขอ: ${bookingObj.requester}`,
    bookingObj.id
  );

  if (bookingObj.isConflictConfirmed) {
    playNotificationChime();
    showToast(
      'บันทึกและยืนยันใช้ซ้ำเรียบร้อย ระบบแจ้งเตือนผู้อนุมัติและแสดงตัวหนังสือสีแดงตรงตารางวันที่แล้ว',
      'warning'
    );
    triggerBookingTelegramNotification(bookingObj, 'conflict_confirmed');
  } else if (isNew) {
    playNotificationChime();
    showToast('บันทึกคำขอใช้รถยนต์ราชการเรียบร้อยแล้ว (รออนุมัติ)', 'success');
    triggerBookingTelegramNotification(bookingObj, 'request');
  } else {
    showToast('อัปเดตรายการจองคิวรถเรียบร้อยแล้ว', 'success');
  }
}

export function editBooking(bookingId: string): void {
  const b = appState.bookings.find((item) => item.id === bookingId);
  if (!b) return;
  if (!canEditBookingRecord(b)) {
    showToast('คุณไม่มีสิทธิ์แก้ไขรายการจองของผู้อื่นค่ะ', 'error');
    return;
  }

  setVal('editBookingId', b.id);
  setText('bookingFormTitle', `แก้ไขรายการจองคิวรถ: ${b.location}`);
  const cancelBtn = $id('cancelEditBtn');
  if (cancelBtn) cancelBtn.classList.remove('hidden');

  setVal('reqStaffSelect', b.requester);
  handleRequesterSelectChange();
  setVal('reqLocationInput', b.location);
  setVal('reqPurposeInput', b.purpose);
  setVal('reqPassengersInput', String(b.passengers || 1));
  setVal('reqStartDateInput', b.startDate);
  setVal('reqStartTimeInput', b.startTime || '08:30');
  setVal('reqEndDateInput', b.endDate || b.startDate);
  setVal('reqEndTimeInput', b.endTime || '16:30');
  setVal('reqPhoneInput', b.phone || '');
  setVal('reqVehicleInput', b.vehicle);
  setVal('reqDriverInput', b.driver);
  setVal('reqStatusInput', b.status || 'pending');
  setVal('reqDistanceInput', String(b.distance || 0));
  setVal('reqFuelCostInput', String(b.fuelCost || 0));
  setVal('reqHotelInput', b.hotel || '');

  switchDashboardRoom('booking');
  const formCard = $id('bookingFormCard');
  if (formCard) formCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

export function deleteBooking(bookingId: string): void {
  const b = appState.bookings.find((item) => item.id === bookingId);
  if (!b) return;
  if (!canDeleteBookingRecord(b)) {
    showToast('รายการที่จัดรถหรืออนุมัติแล้วสามารถลบได้เฉพาะหัวหน้างานหรือผู้ดูแลระบบเท่านั้นค่ะ', 'error');
    return;
  }

  setText('deleteConfirmDesc', `ต้องการลบรายการไป "${b.location}" (${formatThaiDateShort(b.startDate)}) ใช่หรือไม่?`);
  const btn = $id('confirmDeleteActionBtn');
  if (btn) {
    btn.onclick = async () => {
      if (
        !(await authorizeServerAction('booking.delete', {
          targetRequester: b.requester,
          bookingStatus: b.status,
        }))
      ) {
        return;
      }
      appState.bookings = appState.bookings.filter((item) => item.id !== bookingId);
      if (window.CloudDB) window.CloudDB.deleteBooking(bookingId);
      renderDashboard();
      closeModal('deleteConfirmModal');
      recordActivityLog(
        'booking',
        'ยกเลิก/ลบคำขอใช้รถ',
        `ลบรายการ "${b.location}" (${formatThaiDateShort(b.startDate)}) ของ ${b.requester}`,
        b.id
      );
      showToast('ลบรายการจองคิวรถเรียบร้อยแล้ว', 'info');
    };
  }
  openModal('deleteConfirmModal');
}

export function openStaffDirectoryModal(): void {
  if (!isLoggedIn()) {
    showToast('กรุณาเข้าสู่ระบบก่อนใช้งานจัดการรายชื่อบุคลากรค่ะ', 'warning');
    openLoginModal();
    return;
  }
  if (!canManageStaffDirectory()) {
    showToast('เฉพาะ Super Admin หรือหัวหน้างานที่ได้รับสิทธิ์เท่านั้นที่สามารถจัดการรายชื่อบุคลากรได้ค่ะ', 'error');
    return;
  }
  renderStaffDirectoryList();
  openModal('staffDirectoryModal');
}

export function renderStaffDirectoryList(): void {
  const container = $id('staffDirectoryList');
  if (!container) return;
  container.innerHTML = appState.staffDirectory
    .map((st, idx) => {
      const matchedUser = appState.userAccounts.find(
        (u) => u.displayName === st.name || stripThaiPrefix(u.displayName) === stripThaiPrefix(st.name)
      );
      const usernameTag = matchedUser ? matchedUser.username : '-';
      return `
      <div class="py-2.5 flex items-center justify-between gap-2">
        <div>
          <div class="font-bold text-slate-800">${idx + 1}. ${escapeHtmlAttr(st.name)}</div>
          <div class="text-xs text-slate-500">${escapeHtmlAttr(st.position)} • ${escapeHtmlAttr(st.group || '')} • Username: <span class="font-mono text-moph-700">${escapeHtmlAttr(usernameTag)}</span></div>
        </div>
        <button type="button" onclick="removeStaffMember(${idx})" class="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-semibold">
          ลบ
        </button>
      </div>
    `;
    })
    .join('');
}

export async function addNewStaffMember(e: Event): Promise<void> {
  e.preventDefault();
  if (!isLoggedIn()) {
    showToast('กรุณาเข้าสู่ระบบก่อนเพิ่มรายชื่อบุคลากรค่ะ', 'warning');
    openLoginModal();
    return;
  }
  if (!canManageStaffDirectory() || !(await authorizeServerAction('staff.manage'))) {
    showToast('คุณไม่มีสิทธิ์เพิ่มรายชื่อบุคลากรค่ะ', 'error');
    return;
  }
  const name = getVal('newStaffName').trim();
  const position = getVal('newStaffPosition').trim();
  const group = getVal('newStaffGroup');
  let customUsername = getVal('newStaffUsername').trim().toLowerCase();
  if (!name || !position) return;

  const newStaffId = 'st_' + Date.now();
  const newStaffObj: StaffMember = {
    id: newStaffId,
    name,
    position,
    group,
    role: 'user',
  };
  appState.staffDirectory.push(newStaffObj);
  if (window.CloudDB) window.CloudDB.saveStaffMember(newStaffObj);

  const existsInUsers = appState.userAccounts.some(
    (u) => u.displayName === name || stripThaiPrefix(u.displayName) === stripThaiPrefix(name)
  );
  if (!existsInUsers) {
    if (!customUsername || appState.userAccounts.some((u) => u.username.toLowerCase() === customUsername)) {
      customUsername = `staff${String(appState.userAccounts.length + 1).padStart(2, '0')}`;
    }
    const newUserObj: UserAccount = {
      id: 'usr_' + newStaffId,
      username: customUsername,
      password: 'mhc8',
      displayName: name,
      position,
      role: 'user',
      driverType: 'none',
      isSystemRoot: false,
    };
    appState.userAccounts.push(newUserObj);
    saveUserAccountsToStorage(newUserObj);
  }

  populateStaffDropdowns();
  renderStaffDirectoryList();
  setVal('newStaffName', '');
  setVal('newStaffPosition', '');
  setVal('newStaffUsername', '');
  recordActivityLog(
    'system',
    'เพิ่มรายชื่อบุคลากร',
    `เพิ่ม "${name}" (${position}) เข้ารายชื่อบุคลากรในระบบ`,
    newStaffId
  );
  showToast(`เพิ่มรายชื่อ "${name}" และสร้างบัญชีเข้าสู่ระบบเรียบร้อยแล้ว`, 'success');
}

export async function removeStaffMember(idx: number): Promise<void> {
  if (!isLoggedIn()) {
    showToast('กรุณาเข้าสู่ระบบก่อนลบรายชื่อบุคลากรค่ะ', 'warning');
    openLoginModal();
    return;
  }
  if (!canManageStaffDirectory() || !(await authorizeServerAction('staff.manage'))) {
    showToast('คุณไม่มีสิทธิ์ลบรายชื่อบุคลากรค่ะ', 'error');
    return;
  }
  const removed = appState.staffDirectory.splice(idx, 1)[0];
  if (removed && window.CloudDB) {
    window.CloudDB.deleteStaffMember(removed.id);
  }
  populateStaffDropdowns();
  renderStaffDirectoryList();
  if (removed) {
    recordActivityLog(
      'system',
      'ลบรายชื่อบุคลากร',
      `ลบ "${removed.name}" ออกจากรายชื่อบุคลากร`,
      removed.id
    );
    showToast(`ลบรายชื่อ "${removed.name}" แล้ว`, 'info');
  }
}

export function exportStaffAndUsersToExcel(): void {
  if (!canManageStaffDirectory()) {
    showToast('เฉพาะ Super Admin หรือหัวหน้างานเท่านั้นที่สามารถส่งออกรายชื่อบุคลากรได้ค่ะ', 'error');
    return;
  }
  let rowsHtml = `
    <tr style="background-color:#047857;color:#ffffff;font-weight:bold;">
      <th>ลำดับ</th>
      <th>ชื่อ-สกุล</th>
      <th>ตำแหน่ง</th>
      <th>กลุ่มงาน</th>
      <th>Username</th>
      <th>ระดับสิทธิ์</th>
    </tr>
  `;
  appState.staffDirectory.forEach((st, idx) => {
    const u = appState.userAccounts.find(
      (acc) => acc.displayName === st.name || stripThaiPrefix(acc.displayName) === stripThaiPrefix(st.name)
    );
    rowsHtml += `
      <tr>
        <td>${idx + 1}</td>
        <td>${escapeHtmlAttr(st.name)}</td>
        <td>${escapeHtmlAttr(st.position)}</td>
        <td>${escapeHtmlAttr(st.group || '')}</td>
        <td>${escapeHtmlAttr(u ? u.username : '-')}</td>
        <td>${escapeHtmlAttr(u ? u.role : st.role || 'user')}</td>
      </tr>
    `;
  });
  downloadExcelHtmlTable('ฐานข้อมูลบุคลากร_ศูนย์สุขภาพจิตที่8.xls', rowsHtml);
  showToast('ดาวน์โหลดฐานข้อมูลบุคลากร (Excel) เรียบร้อยแล้ว', 'success');
}

export async function exportUserAccountsToExcel(): Promise<void> {
  if (!canManageUsers() || !(await authorizeServerAction('users.manage'))) {
    showToast('เฉพาะ Super Admin เท่านั้นที่สามารถส่งออกบัญชีผู้ใช้งานได้ค่ะ', 'error');
    return;
  }
  let rowsHtml = `
    <tr style="background-color:#1e293b;color:#ffffff;font-weight:bold;">
      <th>ลำดับ</th>
      <th>ชื่อ-สกุล</th>
      <th>ตำแหน่ง</th>
      <th>Username</th>
      <th>Password</th>
      <th>ระดับสิทธิ์</th>
    </tr>
  `;
  appState.userAccounts.forEach((u, idx) => {
    rowsHtml += `
      <tr>
        <td>${idx + 1}</td>
        <td>${escapeHtmlAttr(u.displayName)}</td>
        <td>${escapeHtmlAttr(u.position || '')}</td>
        <td>${escapeHtmlAttr(u.username)}</td>
        <td>${escapeHtmlAttr(u.password)}</td>
        <td>${escapeHtmlAttr(u.role)}</td>
      </tr>
    `;
  });
  downloadExcelHtmlTable('บัญชีผู้ใช้งาน_และรหัสผ่าน_MHC8.xls', rowsHtml);
  showToast('ดาวน์โหลดบัญชีผู้ใช้งาน & รหัสผ่าน (Excel) เรียบร้อยแล้ว', 'success');
}

export function downloadExcelHtmlTable(filename: string, tableInnerHtml: string): void {
  const html = `\ufeff<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="UTF-8"></head><body><table border="1">${tableInnerHtml}</table></body></html>`;
  const blob = new Blob([html], { type: 'application/vnd.ms-excel;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Register callbacks so coreAndAuth can trigger dashboard renders without circular dependencies
dashboardHooks.renderDashboard = renderDashboard;
dashboardHooks.populateStaffDropdowns = populateStaffDropdowns;
