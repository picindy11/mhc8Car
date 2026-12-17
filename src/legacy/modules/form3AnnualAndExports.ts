import {
  AnnualSummaryRecord,
  LOCKED_DRIVERS,
  LOCKED_VEHICLES,
  OfficialInfo,
} from '../data/constants';
import {
  startCloudAuthAndRealtimeSync,
  writeBookingDoc,
  writeVehicleLogDoc,
} from '../../firebase';
import * as core from './coreAndAuth';
import * as fuelDash from './fuelHotelsDashboard';
import * as logForm4 from './logbookAndForm4';
import { exportElementToImageFile, exportElementToPdfFile, exportElementToWordDoc } from './exportHelpers';

const {
  $id,
  announcementPopupSession,
  appState,
  authorizeServerAction,
  canAccessAllReports,
  canAccessAnnualSummary,
  canAccessForm3,
  canDispatchVehicles,
  canManageStaffDirectory,
  canOfficialActForDirector,
  cloudSyncState,
  ensureCoreSystemUsers,
  ensureDefaultOfficials,
  escapeHtmlAttr,
  formatThaiDateFull,
  formatThaiDateShort,
  formatTimeThai,
  formStateFlags,
  getAnnouncementSignature,
  getEffectivePermissions,
  getOfficialPosition,
  getVal,
  hasAcknowledgedCurrentAnnouncement,
  initInMemoryDefaults,
  isLoggedIn,
  isVehicleSupervisor,
  lookupStaffPosition,
  openAnnouncementPopup,
  openLoginModal,
  openModal,
  populateLoginDatalist,
  populateOfficialDropdowns,
  recordActivityLog,
  renderActivityAuditFeed,
  renderAnnouncementUI,
  renderUserAccountsTable,
  setText,
  setVal,
  showToast,
  stripThaiPrefix,
  switchDashboardRoom,
  syncAnnouncementPopupContent,
  syncServerRbacSession,
  syncStaffDirectoryWithUsers,
  updateCloudSyncUI,
  updateLiveClock,
  updateOperatorUIAndPermissions,
  updateTelegramStatusUI,
  zoomState,
} = core;

// =========================================================================
// 11. FORM 3 (แบบขออนุญาตใช้รถส่วนกลาง แบบ 3 — ตรงตามต้นฉบับ PDF 100%)
// =========================================================================
export function splitVehicleTypeAndPlate(fullVehicleName: string): { type: string; plate: string } {
  const raw = String(fullVehicleName || '').trim();
  if (!raw) return { type: '', plate: '' };

  const found = LOCKED_VEHICLES.find((v) => v.name === raw);
  if (found) return { type: found.type, plate: found.plate };

  const m = raw.match(/^(รถตู้|รถกระบะ|รถยนต์ส่วนกลาง|รถเก๋ง|รถบรรทุก|รถยนต์)\s*(.+)$/);
  if (m) {
    return { type: m[1].trim(), plate: m[2].trim() };
  }
  return { type: 'รถยนต์ราชการ', plate: raw };
}

export function lookupDriverPosition(driverName: string): string {
  const found = LOCKED_DRIVERS.find((d) => d.name === driverName);
  if (found) return found.position;
  return lookupStaffPosition(driverName);
}

export function populateForm3BookingSelector(selectedBookingId = ''): void {
  const sel = $id('f3_bookingSelector') as HTMLSelectElement | null;
  if (!sel) return;
  const sorted = [...appState.bookings]
    .filter((b) => b.status !== 'rejected' && canAccessForm3(b))
    .sort((a, b) => (b.startDate || '').localeCompare(a.startDate || ''));

  sel.innerHTML =
    `<option value="">-- เลือกรายการจากตารางคิวรถเพื่อดึงข้อมูล --</option>` +
    sorted
      .map(
        (b) =>
          `<option value="${escapeHtmlAttr(b.id)}">${formatThaiDateShort(b.startDate)} • ${escapeHtmlAttr(b.location)} (${escapeHtmlAttr(stripThaiPrefix(b.requester))})</option>`
      )
      .join('');
  if (selectedBookingId) sel.value = selectedBookingId;
}

export function formatForm3InputDateToThai(val: string): string {
  const raw = String(val || '').trim();
  if (!raw) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    return formatThaiDateFull(raw);
  }
  return raw;
}

export function openForm3Modal(bookingId = ''): void {
  if (!isLoggedIn()) {
    showToast('กรุณาเข้าสู่ระบบก่อนใช้งานใบขออนุญาตใช้รถส่วนกลาง (แบบ 3) ค่ะ', 'warning');
    openLoginModal();
    return;
  }
  if (bookingId) {
    const targetBooking = appState.bookings.find((item) => item.id === bookingId);
    if (targetBooking && !canAccessForm3(targetBooking)) {
      showToast('สิทธิ์ของคุณสามารถเปิดดู/พิมพ์เฉพาะใบขอรถของตนเองหรือทริปที่ได้รับมอบหมายเท่านั้นค่ะ', 'error');
      return;
    }
  }
  const canSelectAnyRequester = canDispatchVehicles() || isVehicleSupervisor() || canAccessAllReports();
  const officialMgrSec = $id('f3OfficialManagerSection');
  if (officialMgrSec) officialMgrSec.classList.toggle('hidden', !canManageStaffDirectory());

  formStateFlags.f3DispatcherManualOverride = false;
  fuelDash.populateStaffDropdowns();
  populateOfficialDropdowns();
  populateForm3BookingSelector(bookingId);
  const todayIso = new Date().toISOString().split('T')[0];
  const todayThai = formatThaiDateFull(todayIso);
  if (!getVal('f3_docDate')) setVal('f3_docDate', todayThai);
  if (!getVal('f3_approveDate')) setVal('f3_approveDate', getVal('f3_docDate') || todayThai);

  const reqSelect = $id('f3_requester') as HTMLSelectElement | null;
  if (bookingId) {
    handleForm3BookingSelect();
  } else {
    if (appState.currentUser && (!canSelectAnyRequester || !getVal('f3_requester'))) {
      setVal('f3_requester', appState.currentUser.displayName);
      setVal(
        'f3_position',
        appState.currentUser.position || lookupStaffPosition(appState.currentUser.displayName)
      );
    }
    if (reqSelect) reqSelect.disabled = !canSelectAnyRequester;
    if (!getVal('f3_startDate')) setVal('f3_startDate', todayIso);
    if (!getVal('f3_endDate')) setVal('f3_endDate', getVal('f3_startDate') || todayIso);
    syncForm3EndDateMin();
    setVal('f3_startTime', getVal('f3_startTime') || '08.30');
    setVal('f3_endTime', getVal('f3_endTime') || '16.30');
    if (!getVal('f3_vehicleType') || !getVal('f3_vehiclePlate')) {
      const splitVeh = splitVehicleTypeAndPlate(getVal('f3_vehicle') || LOCKED_VEHICLES[0].name);
      setVal('f3_vehicleType', splitVeh.type);
      setVal('f3_vehiclePlate', splitVeh.plate);
    }
    if (!getVal('f3_driverPos')) {
      setVal('f3_driverPos', lookupDriverPosition(getVal('f3_driver') || LOCKED_DRIVERS[0].name));
    }
  }
  handleForm3ApproverChange();
  renderForm3Preview();
  openModal('form3Modal');
  setTimeout(() => setForm3Zoom(zoomState.form3), 60);
}

export function previewCurrentFormAsForm3(): void {
  if (!isLoggedIn()) {
    showToast('กรุณาเข้าสู่ระบบก่อนพิมพ์ใบขออนุญาตใช้รถส่วนกลาง (แบบ 3) ค่ะ', 'warning');
    openLoginModal();
    return;
  }
  const canSelectAnyRequester = canDispatchVehicles() || isVehicleSupervisor() || canAccessAllReports();
  const officialMgrSec = $id('f3OfficialManagerSection');
  if (officialMgrSec) officialMgrSec.classList.toggle('hidden', !canManageStaffDirectory());

  formStateFlags.f3DispatcherManualOverride = false;
  fuelDash.populateStaffDropdowns();
  populateOfficialDropdowns();
  populateForm3BookingSelector('');
  const todayIso = new Date().toISOString().split('T')[0];
  const todayThai = formatThaiDateFull(todayIso);
  const requester =
    !canSelectAnyRequester && appState.currentUser
      ? appState.currentUser.displayName
      : getVal('reqStaffSelect');
  const fullVehicle = getVal('reqVehicleInput') || LOCKED_VEHICLES[0].name;
  const splitVeh = splitVehicleTypeAndPlate(fullVehicle);
  const driver = getVal('reqDriverInput') || LOCKED_DRIVERS[0].name;
  const startIso = (getVal('reqStartDateInput') || todayIso).split('T')[0];
  const endIso = (getVal('reqEndDateInput') || startIso).split('T')[0];

  setVal('f3_docDate', todayThai);
  setVal('f3_requester', requester);
  const reqSelect = $id('f3_requester') as HTMLSelectElement | null;
  if (reqSelect) reqSelect.disabled = !canSelectAnyRequester;
  setVal(
    'f3_position',
    (!canSelectAnyRequester && appState.currentUser?.position) ||
      getVal('reqPositionInput') ||
      lookupStaffPosition(requester)
  );
  setVal('f3_location', getVal('reqLocationInput'));
  setVal('f3_purpose', getVal('reqPurposeInput'));
  setVal('f3_passengers', getVal('reqPassengersInput') || '1');
  setVal('f3_startDate', startIso);
  setVal('f3_startTime', formatTimeThai(getVal('reqStartTimeInput') || '08:30'));
  setVal('f3_endDate', endIso);
  setVal('f3_endTime', formatTimeThai(getVal('reqEndTimeInput') || '16:30'));
  syncForm3EndDateMin();
  setVal('f3_phone', getVal('reqPhoneInput'));
  setVal('f3_vehicle', fullVehicle);
  setVal('f3_vehicleType', splitVeh.type);
  setVal('f3_vehiclePlate', splitVeh.plate);
  setVal('f3_driver', driver);
  setVal('f3_driverPos', lookupDriverPosition(driver));
  setVal('f3_approveDate', todayThai);

  const actChk = $id('f3_actingChk') as HTMLInputElement | null;
  if (actChk) actChk.checked = false;

  handleForm3ApproverChange();
  renderForm3Preview();
  openModal('form3Modal');
  setTimeout(() => setForm3Zoom(zoomState.form3), 60);
}

export function handleForm3BookingSelect(): void {
  const id = getVal('f3_bookingSelector');
  if (!id) return;
  const b = appState.bookings.find((item) => item.id === id);
  if (!b) return;
  if (!canAccessForm3(b)) {
    showToast('สิทธิ์ของคุณสามารถเปิดดู/พิมพ์เฉพาะใบขอรถของตนเองหรือทริปที่ได้รับมอบหมายเท่านั้นค่ะ', 'error');
    setVal('f3_bookingSelector', '');
    return;
  }

  const canSelectAnyRequester = canDispatchVehicles() || isVehicleSupervisor() || canAccessAllReports();
  formStateFlags.f3DispatcherManualOverride = false;
  fuelDash.populateStaffDropdowns();
  const createdIso = (b.createdAt || b.startDate || '').split('T')[0];
  const docDateThai = formatThaiDateFull(createdIso);
  const approveIso = b.approvedAt ? String(b.approvedAt).split('T')[0] : createdIso;
  const approveDateThai = formatThaiDateFull(approveIso);
  const fullVehicle = b.vehicle || LOCKED_VEHICLES[0].name;
  const splitVeh = splitVehicleTypeAndPlate(fullVehicle);
  const driver = b.driver || LOCKED_DRIVERS[0].name;
  const startIso = (b.startDate || '').split('T')[0];
  const endIso = (b.endDate || b.startDate || '').split('T')[0];

  setVal('f3_docDate', docDateThai);
  setVal('f3_requester', b.requester || '');
  const reqSelect = $id('f3_requester') as HTMLSelectElement | null;
  if (reqSelect) reqSelect.disabled = !canSelectAnyRequester;
  setVal('f3_position', b.position || lookupStaffPosition(b.requester));
  setVal('f3_location', b.location || '');
  setVal('f3_purpose', b.purpose || '');
  setVal('f3_passengers', String(b.passengers || 1));
  setVal('f3_startDate', startIso);
  setVal('f3_startTime', formatTimeThai(b.startTime || '08:30'));
  setVal('f3_endDate', endIso);
  setVal('f3_endTime', formatTimeThai(b.endTime || '16:30'));
  syncForm3EndDateMin();
  setVal('f3_phone', b.phone || '');
  setVal('f3_vehicle', fullVehicle);
  setVal('f3_vehicleType', splitVeh.type);
  setVal('f3_vehiclePlate', splitVeh.plate);
  setVal('f3_driver', driver);
  setVal('f3_driverPos', lookupDriverPosition(driver));
  setVal('f3_approveDate', approveDateThai);

  populateOfficialDropdowns();
  const matchedOff = core.getOfficialByName(b.approvedBy || '');
  const approverName = matchedOff ? matchedOff.name : 'นางสาวมัณฑิกา ประชากิจ';
  setVal('f3_approver', approverName);
  setVal('f3_dispatcherName', approverName);
  setVal('f3_dispatcherPos', getOfficialPosition(approverName));

  const shouldAct = canOfficialActForDirector(approverName) && Boolean(b.actingDirector);
  const actChk = $id('f3_actingChk') as HTMLInputElement | null;
  if (actChk) actChk.checked = shouldAct;
  const dispActChk = $id('f3_dispatcherActingChk') as HTMLInputElement | null;
  if (dispActChk) dispActChk.checked = shouldAct;

  handleForm3ApproverChange();
  renderForm3Preview();
}

export function handleForm3RequesterChange(): void {
  const name = getVal('f3_requester');
  if (!name) {
    setVal('f3_position', '');
    renderForm3Preview();
    return;
  }
  setVal('f3_position', lookupStaffPosition(name));
  renderForm3Preview();
}

export function syncForm3EndDateMin(): void {
  const start = getVal('f3_startDate');
  const endEl = $id('f3_endDate') as HTMLInputElement | null;
  if (start && endEl) {
    endEl.min = start;
    if (!endEl.value || endEl.value < start) {
      endEl.value = start;
    }
  }
}

export function handleForm3VehiclePresetChange(): void {
  const fullVehicle = getVal('f3_vehicle');
  const splitVeh = splitVehicleTypeAndPlate(fullVehicle);
  setVal('f3_vehicleType', splitVeh.type);
  setVal('f3_vehiclePlate', splitVeh.plate);
  renderForm3Preview();
}

export function handleForm3VehicleTypeOrPlateChange(changed: 'type' | 'plate'): void {
  if (changed === 'type') {
    const selectedType = getVal('f3_vehicleType');
    const matched = LOCKED_VEHICLES.find((v) => v.type === selectedType);
    if (matched) {
      setVal('f3_vehiclePlate', matched.plate);
      setVal('f3_vehicle', matched.name);
    }
  } else {
    const selectedPlate = getVal('f3_vehiclePlate');
    const matched = LOCKED_VEHICLES.find((v) => v.plate === selectedPlate);
    if (matched) {
      setVal('f3_vehicleType', matched.type);
      setVal('f3_vehicle', matched.name);
    }
  }
  renderForm3Preview();
}

export function handleForm3DriverChange(): void {
  const driver = getVal('f3_driver');
  setVal('f3_driverPos', lookupDriverPosition(driver));
  renderForm3Preview();
}

export function syncDispatcherActingControlVisibility(dispatcherName: string): void {
  const wrap = $id('f3_dispatcherActingWrap');
  const dispActChk = $id('f3_dispatcherActingChk') as HTMLInputElement | null;
  const canAct = canOfficialActForDirector(dispatcherName);
  if (wrap) wrap.classList.toggle('hidden', !canAct);
  if (dispActChk && !canAct) {
    dispActChk.checked = false;
  }
}

export function handleForm3DispatcherChange(): void {
  formStateFlags.f3DispatcherManualOverride = true;
  const dispatcherName = getVal('f3_dispatcherName') || 'นางสาวมัณฑิกา ประชากิจ';
  setVal('f3_dispatcherPos', getOfficialPosition(dispatcherName));
  syncDispatcherActingControlVisibility(dispatcherName);
  renderForm3Preview();
}

export function handleForm3ApproverChange(): void {
  const approver = getVal('f3_approver') || 'นางสาวมัณฑิกา ประชากิจ';
  const actChk = $id('f3_actingChk') as HTMLInputElement | null;
  if (actChk && !canOfficialActForDirector(approver)) {
    actChk.checked = false;
  }
  if (!formStateFlags.f3DispatcherManualOverride) {
    setVal('f3_dispatcherName', approver);
    setVal('f3_dispatcherPos', getOfficialPosition(approver));
    const dispActChk = $id('f3_dispatcherActingChk') as HTMLInputElement | null;
    if (dispActChk) {
      dispActChk.checked = Boolean(actChk && actChk.checked && canOfficialActForDirector(approver));
    }
  }
  syncDispatcherActingControlVisibility(getVal('f3_dispatcherName') || approver);
  renderForm3Preview();
}

export function toggleForm3OfficialManager(): void {
  const box = $id('f3OfficialManagerBox');
  const chev = $id('f3OfficialMgrChevron');
  if (!box) return;
  const willOpen = box.classList.contains('hidden');
  box.classList.toggle('hidden', !willOpen);
  if (chev) {
    chev.className = willOpen ? 'fa-solid fa-chevron-up text-[10px]' : 'fa-solid fa-chevron-down text-[10px]';
  }
}

export async function addForm3Official(): Promise<void> {
  if (!canManageStaffDirectory()) {
    showToast('เฉพาะ Super Admin หรือหัวหน้างาน/ผู้มีสิทธิ์จัดการบุคลากรเท่านั้นที่เพิ่มรายชื่อผู้มีอำนาจได้ค่ะ', 'error');
    return;
  }
  if (!(await authorizeServerAction('officials.manage'))) return;

  const name = getVal('f3NewOfficialName').trim();
  const position = getVal('f3NewOfficialPos').trim();
  const canActChk = $id('f3NewOfficialCanAct') as HTMLInputElement | null;
  if (!name || !position) {
    showToast('กรุณากรอกทั้งชื่อ-สกุล และตำแหน่งก่อนเพิ่มรายชื่อค่ะ', 'warning');
    return;
  }
  const existing = core.getOfficialByName(name);
  if (existing) {
    existing.position = position;
    existing.canActForDirector = Boolean(canActChk && canActChk.checked);
    if (window.CloudDB) window.CloudDB.saveOfficial(existing);
    populateOfficialDropdowns();
    setVal('f3_dispatcherName', existing.name);
    setVal('f3_dispatcherPos', existing.position);
    handleForm3DispatcherChange();
    recordActivityLog('system', 'อัปเดตรายชื่อผู้สั่งจ่ายรถ', `อัปเดต "${name}" (${position})`, existing.id);
    showToast(`อัปเดตตำแหน่งของ "${name}" เรียบร้อยแล้ว`, 'success');
  } else {
    const newOfficial: OfficialInfo = {
      id: 'off_' + Date.now(),
      name,
      position,
      canActForDirector: Boolean(canActChk && canActChk.checked),
      isDefault: false,
    };
    appState.authorizedOfficials.push(newOfficial);
    if (window.CloudDB) window.CloudDB.saveOfficial(newOfficial);
    populateOfficialDropdowns();
    setVal('f3_dispatcherName', newOfficial.name);
    setVal('f3_dispatcherPos', newOfficial.position);
    handleForm3DispatcherChange();
    recordActivityLog('system', 'เพิ่มรายชื่อผู้สั่งจ่ายรถ', `เพิ่ม "${name}" (${position})`, newOfficial.id);
    showToast(`เพิ่ม "${name}" เข้ารายชื่อผู้สั่งจ่ายรถและผู้อนุญาตแล้ว`, 'success');
  }
  setVal('f3NewOfficialName', '');
  setVal('f3NewOfficialPos', '');
}

export async function deleteForm3Official(officialId: string): Promise<void> {
  if (!canManageStaffDirectory()) {
    showToast('เฉพาะ Super Admin หรือหัวหน้างาน/ผู้มีสิทธิ์จัดการบุคลากรเท่านั้นที่ลบรายชื่อผู้มีอำนาจได้ค่ะ', 'error');
    return;
  }
  if (!(await authorizeServerAction('officials.manage'))) return;

  const idx = appState.authorizedOfficials.findIndex((o) => o.id === officialId);
  if (idx < 0) return;
  const target = appState.authorizedOfficials[idx];
  if (target.isDefault) {
    showToast('ไม่สามารถลบรายชื่อหลักของระบบได้ค่ะ', 'warning');
    return;
  }
  appState.authorizedOfficials.splice(idx, 1);
  if (window.CloudDB) window.CloudDB.deleteOfficial(officialId);
  populateOfficialDropdowns();
  handleForm3ApproverChange();
  recordActivityLog('system', 'ลบรายชื่อผู้สั่งจ่ายรถ', `ลบ "${target.name}" ออกจากรายชื่อผู้มีอำนาจ`, officialId);
  showToast(`ลบรายชื่อ "${target.name}" แล้ว`, 'info');
}

export function renderForm3Preview(): void {
  const blankChk = $id('f3_blankTemplateChk') as HTMLInputElement | null;
  const actChk = $id('f3_actingChk') as HTMLInputElement | null;
  const dispActChk = $id('f3_dispatcherActingChk') as HTMLInputElement | null;
  const isBlank = Boolean(blankChk && blankChk.checked);

  const docDate = getVal('f3_docDate').trim();
  const requester = getVal('f3_requester').trim();
  const position = getVal('f3_position').trim();
  const location = getVal('f3_location').trim();
  const purpose = getVal('f3_purpose').trim();
  const passengers = getVal('f3_passengers').trim();
  const startDate = formatForm3InputDateToThai(getVal('f3_startDate'));
  const startTime = getVal('f3_startTime').trim() || '08.30';
  const endDate = formatForm3InputDateToThai(getVal('f3_endDate'));
  const endTime = getVal('f3_endTime').trim() || '16.30';
  const phone = getVal('f3_phone').trim();

  const vehicleType = getVal('f3_vehicleType').trim();
  const vehiclePlate = getVal('f3_vehiclePlate').trim();
  const driver = getVal('f3_driver').trim();
  const driverPos = getVal('f3_driverPos').trim() || 'พนักงานบริการ';

  const approver = getVal('f3_approver') || 'นางสาวมัณฑิกา ประชากิจ';
  const approverPos = getOfficialPosition(approver);
  const approveDate = getVal('f3_approveDate').trim() || docDate;

  const dispatcherName = getVal('f3_dispatcherName').trim() || approver;
  const dispatcherPos = getVal('f3_dispatcherPos').trim() || getOfficialPosition(dispatcherName);

  const showActing = Boolean(actChk && actChk.checked && canOfficialActForDirector(approver));
  const actingEl = $id('p3_actingLine');
  const showDispatcherActing = Boolean(
    dispActChk && dispActChk.checked && canOfficialActForDirector(dispatcherName)
  );
  const dispActingEl = $id('p3_dispatcherActingLine');

  if (isBlank) {
    setText('p3_docDate', '.........................');
    setText('p3_requester', '\u00A0');
    setText('p3_position', '\u00A0');
    setText('p3_location', '\u00A0');
    setText('p3_purpose', '\u00A0');
    setText('p3_passengers', '\u00A0');
    setText('p3_startDateTime', '\u00A0');
    setText('p3_endDateTime', '\u00A0');
    setText('p3_phone', '\u00A0');

    setText('p3_requesterSign', '........................................');
    setText('p3_requesterPosSign', '\u00A0');
    setText('p3_requesterDateSign', '\u00A0');
    setText('p3_approverSign', '........................................');
    setText('p3_approverPosSign', '\u00A0');
    if (actingEl) actingEl.style.display = showActing ? 'block' : 'none';
    setText('p3_approveDate', '\u00A0');

    setText('p3_vehicleType', '\u00A0');
    setText('p3_vehiclePlate', '\u00A0');
    setText('p3_driver', '\u00A0');

    setText('p3_driverSign', '........................................');
    setText('p3_driverPosSign', '\u00A0');
    setText('p3_dispatcherSign', '........................................');
    setText('p3_dispatcherPosSign', '\u00A0');
    if (dispActingEl) dispActingEl.style.display = showDispatcherActing ? 'block' : 'none';
    return;
  }

  setText('p3_docDate', docDate || '.........................');
  setText('p3_requester', requester || '\u00A0');
  setText('p3_position', position || '\u00A0');
  setText('p3_location', location || '\u00A0');
  setText('p3_purpose', purpose || '\u00A0');
  setText('p3_passengers', passengers || '\u00A0');
  setText('p3_startDateTime', startDate ? `${startDate} เวลา ${startTime} น.` : '\u00A0');
  setText('p3_endDateTime', endDate ? `${endDate} เวลา ${endTime} น.` : '\u00A0');
  setText('p3_phone', phone || '\u00A0');

  setText('p3_requesterSign', requester || '........................................');
  setText('p3_requesterPosSign', position || '\u00A0');
  setText('p3_requesterDateSign', docDate || '\u00A0');
  setText('p3_approverSign', approver || '........................................');
  setText('p3_approverPosSign', approverPos || '\u00A0');
  if (actingEl) actingEl.style.display = showActing ? 'block' : 'none';
  setText('p3_approveDate', approveDate || '\u00A0');

  setText('p3_vehicleType', vehicleType || '\u00A0');
  setText('p3_vehiclePlate', vehiclePlate || '\u00A0');
  setText('p3_driver', driver || '\u00A0');

  setText('p3_driverSign', driver || '........................................');
  setText('p3_driverPosSign', driverPos || 'พนักงานบริการ');
  setText('p3_dispatcherSign', dispatcherName || '........................................');
  setText('p3_dispatcherPosSign', dispatcherPos || 'นักวิชาการสาธารณสุขชำนาญการ');
  if (dispActingEl) dispActingEl.style.display = showDispatcherActing ? 'block' : 'none';
}

export function setForm3Zoom(mode: string | number): void {
  zoomState.form3 = mode;
  const sheet = $id('form3PrintArea');
  const wrapper = $id('form3ScrollWrapper');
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
    const btn = $id(`f3ZoomBtn_${key}`);
    if (!btn) return;
    const isActive =
      (key === 'auto' && mode === 'auto') || (key === '0_8' && mode === 0.8) || (key === '1' && mode === 1);
    btn.className = isActive
      ? 'px-2 py-1 rounded-lg bg-moph-600 text-white font-semibold transition'
      : 'px-2 py-1 rounded-lg text-slate-300 hover:bg-slate-700 transition';
  });
}

export function exportForm3ToWord(): void {
  exportElementToWordDoc('form3PrintArea', 'แบบขออนุญาตใช้รถส่วนกลาง_แบบ3.doc', false);
}

export function exportForm3ToPDF(): void {
  void exportElementToPdfFile('form3PrintArea', 'แบบขออนุญาตใช้รถส่วนกลาง_แบบ3.pdf', false);
}

export function exportForm3ToImage(format: 'png' | 'jpeg' = 'png'): void {
  const ext = format === 'jpeg' ? 'jpg' : 'png';
  void exportElementToImageFile('form3PrintArea', `แบบขออนุญาตใช้รถส่วนกลาง_แบบ3.${ext}`, format);
}

export function printForm3Direct(): void {
  document.body.classList.remove('printing-logbook', 'printing-form4', 'printing-annual');
  document.body.classList.add('printing-form3');
  window.print();
  setTimeout(() => document.body.classList.remove('printing-form3'), 800);
}

// =========================================================================
// 12. THAI FISCAL YEAR & MONTHLY EXECUTIVE SUMMARY REPORT
// =========================================================================
interface FiscalPeriod {
  month: number;
  year: number;
  label: string;
  shortLabel: string;
}

export function getFiscalYearSequence(thaiFiscalYear: number): FiscalPeriod[] {
  const endAdYear = thaiFiscalYear - 543;
  const startAdYear = endAdYear - 1;
  return [
    { month: 9, year: startAdYear, label: `ตุลาคม ${startAdYear + 543}`, shortLabel: `ต.ค.${String(startAdYear + 543).slice(-2)}` },
    { month: 10, year: startAdYear, label: `พฤศจิกายน ${startAdYear + 543}`, shortLabel: `พ.ย.${String(startAdYear + 543).slice(-2)}` },
    { month: 11, year: startAdYear, label: `ธันวาคม ${startAdYear + 543}`, shortLabel: `ธ.ค.${String(startAdYear + 543).slice(-2)}` },
    { month: 0, year: endAdYear, label: `มกราคม ${endAdYear + 543}`, shortLabel: `ม.ค.${String(endAdYear + 543).slice(-2)}` },
    { month: 1, year: endAdYear, label: `กุมภาพันธ์ ${endAdYear + 543}`, shortLabel: `ก.พ.${String(endAdYear + 543).slice(-2)}` },
    { month: 2, year: endAdYear, label: `มีนาคม ${endAdYear + 543}`, shortLabel: `มี.ค.${String(endAdYear + 543).slice(-2)}` },
    { month: 3, year: endAdYear, label: `เมษายน ${endAdYear + 543}`, shortLabel: `เม.ย.${String(endAdYear + 543).slice(-2)}` },
    { month: 4, year: endAdYear, label: `พฤษภาคม ${endAdYear + 543}`, shortLabel: `พ.ค.${String(endAdYear + 543).slice(-2)}` },
    { month: 5, year: endAdYear, label: `มิถุนายน ${endAdYear + 543}`, shortLabel: `มิ.ย.${String(endAdYear + 543).slice(-2)}` },
    { month: 6, year: endAdYear, label: `กรกฎาคม ${endAdYear + 543}`, shortLabel: `ก.ค.${String(endAdYear + 543).slice(-2)}` },
    { month: 7, year: endAdYear, label: `สิงหาคม ${endAdYear + 543}`, shortLabel: `ส.ค.${String(endAdYear + 543).slice(-2)}` },
    { month: 8, year: endAdYear, label: `กันยายน ${endAdYear + 543}`, shortLabel: `ก.ย.${String(endAdYear + 543).slice(-2)}` },
  ];
}

export function initAnnualSummarySelectors(): void {
  const fySel = $id('annFiscalYearSelect') as HTMLSelectElement | null;
  if (fySel && fySel.options.length === 0) {
    const now = new Date();
    const curThaiFy = now.getFullYear() + 543 + (now.getMonth() >= 9 ? 1 : 0);
    const fyList = [curThaiFy - 1, curThaiFy, curThaiFy + 1];
    fySel.innerHTML = fyList
      .map((fy) => `<option value="${fy}">ปีงบประมาณ พ.ศ. ${fy} (1 ต.ค. ${fy - 1} – 30 ก.ย. ${fy})</option>`)
      .join('');
    fySel.value = String(curThaiFy);
  }
  populateAnnualFiscalMonths();
}

export function populateAnnualFiscalMonths(): void {
  const fy = parseInt(getVal('annFiscalYearSelect'), 10) || 2570;
  const seq = getFiscalYearSequence(fy);
  const mSel = $id('annFiscalMonthSelect') as HTMLSelectElement | null;
  if (!mSel) return;
  const prev = mSel.value;
  mSel.innerHTML = seq.map((item, idx) => `<option value="${idx}">${idx + 1}. เดือน${item.label}</option>`).join('');
  if (prev && Number(prev) < seq.length) {
    mSel.value = prev;
  } else {
    const matchIdx = seq.findIndex((s) => s.month === appState.currentMonth && s.year === appState.currentYear);
    mSel.value = String(matchIdx >= 0 ? matchIdx : 0);
  }
}

export function openAnnualSummaryModal(): void {
  if (!isLoggedIn()) {
    showToast('กรุณาเข้าสู่ระบบก่อนใช้งานรายงานสรุปประจำปีงบประมาณค่ะ', 'warning');
    openLoginModal();
    return;
  }
  if (!canAccessAnnualSummary()) {
    showToast('เฉพาะ Super Admin หรือหัวหน้างาน/ผู้มีสิทธิ์ดูรายงานเท่านั้นที่เปิดรายงานสรุปประจำปีได้ค่ะ', 'error');
    return;
  }
  initAnnualSummarySelectors();
  const key = `ann_${getVal('annFiscalYearSelect')}`;
  const saved = appState.annualSummaries && appState.annualSummaries[key];
  if (saved && saved.remarks) {
    setVal('annExecutiveRemarksInput', saved.remarks);
  }
  openModal('annualSummaryModal');
  renderAnnualSummaryPreview();
  setTimeout(() => setAnnualSummaryZoom(zoomState.annual), 60);
}

export function setAnnualReportMode(mode: 'year' | 'month'): void {
  appState.annualReportMode = mode;
  const yearBtn = $id('annModeBtn_year');
  const monthBtn = $id('annModeBtn_month');
  const monthWrap = $id('annMonthSelectorWrapper');

  if (yearBtn) {
    yearBtn.className =
      mode === 'year'
        ? 'py-2 px-2.5 rounded-lg bg-emerald-700 text-white font-heading font-semibold text-xs shadow-xs transition text-center'
        : 'py-2 px-2.5 rounded-lg text-slate-700 hover:bg-emerald-50 font-heading font-semibold text-xs transition text-center';
  }
  if (monthBtn) {
    monthBtn.className =
      mode === 'month'
        ? 'py-2 px-2.5 rounded-lg bg-emerald-700 text-white font-heading font-semibold text-xs shadow-xs transition text-center'
        : 'py-2 px-2.5 rounded-lg text-slate-700 hover:bg-emerald-50 font-heading font-semibold text-xs transition text-center';
  }
  if (monthWrap) {
    monthWrap.classList.toggle('hidden', mode !== 'month');
  }
  renderAnnualSummaryPreview();
}

export function handleAnnualFilterChange(): void {
  populateAnnualFiscalMonths();
  renderAnnualSummaryPreview();
}

export function computeIntegratedMetricsForPeriods(periods: FiscalPeriod[], vehFilter = 'all') {
  const periodSet = new Set(periods.map((p) => `${p.year}-${String(p.month + 1).padStart(2, '0')}`));

  const trips = appState.bookings.filter((b) => {
    if (b.status === 'rejected' || !b.startDate) return false;
    if (vehFilter !== 'all' && b.vehicle !== vehFilter) return false;
    const d = new Date(b.startDate);
    if (isNaN(d.getTime())) return false;
    const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    return periodSet.has(ym);
  });

  const logs = appState.vehicleLogs.filter((lg) => {
    if (!lg.departDate) return false;
    if (vehFilter !== 'all' && lg.vehicle !== vehFilter) return false;
    const d = new Date(lg.departDate);
    if (isNaN(d.getTime())) return false;
    const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    return periodSet.has(ym);
  });

  const linkedBookingIds = new Set(logs.map((l) => l.bookingId).filter(Boolean));
  let totalKm = logs.reduce((s, l) => s + (Number(l.distance) || 0), 0);
  let totalCost = logs.reduce((s, l) => s + (Number(l.fuelCost) || 0), 0);
  const totalLiters = logs.reduce((s, l) => s + (Number(l.fuelLiters) || 0), 0);

  trips.forEach((b) => {
    if (!linkedBookingIds.has(b.id)) {
      totalKm += Number(b.distance) || 0;
      totalCost += Number(b.fuelCost) || 0;
    }
  });

  return { trips, logs, totalKm, totalCost, totalLiters };
}

export function generateAutoExecutiveNarrative(): void {
  const fy = parseInt(getVal('annFiscalYearSelect'), 10) || 2570;
  const seq = getFiscalYearSequence(fy);
  const mode = appState.annualReportMode || 'year';
  const mIdx = parseInt(getVal('annFiscalMonthSelect'), 10) || 0;
  const activePeriods = mode === 'month' ? [seq[mIdx]] : seq;
  const vehFilter = getVal('annVehicleFilterSelect') || 'all';

  const data = computeIntegratedMetricsForPeriods(activePeriods, vehFilter);
  const periodText =
    mode === 'month'
      ? `ประจำเดือน${seq[mIdx].label}`
      : `ประจำปีงบประมาณ พ.ศ. ${fy} (ตุลาคม ${fy - 1} – กันยายน ${fy})`;

  const avgKm = data.trips.length > 0 ? Math.round(data.totalKm / data.trips.length) : 0;
  const narrative = `สรุปผลการดำเนินงานงานยานพาหนะ ศูนย์สุขภาพจิตที่ 8 อุดรธานี ${periodText} มีภารกิจไปราชการรวมทั้งสิ้น ${data.trips.length.toLocaleString()} เที่ยว ระยะทางปฏิบัติราชการรวม ${data.totalKm.toLocaleString()} กิโลเมตร (เฉลี่ย ${avgKm.toLocaleString()} กม./เที่ยว) ใช้น้ำมันเชื้อเพลิงรวม ${data.totalLiters.toFixed(2)} ลิตร เป็นงบประมาณค่าน้ำมันทั้งสิ้น ${data.totalCost.toLocaleString('th-TH', { minimumFractionDigits: 2 })} บาท ทั้งนี้ รถยนต์ราชการทั้ง 2 คัน และพนักงานขับรถทั้ง 3 นาย ได้ปฏิบัติหน้าที่สนับสนุนภารกิจของหน่วยงานอย่างเรียบร้อย ปลอดภัย และเป็นไปตามระเบียบสำนักนายกรัฐมนตรีว่าด้วยรถราชการ`;
  setVal('annExecutiveRemarksInput', narrative);
  renderAnnualSummaryPreview();
  showToast('สร้างคำบรรยายสรุปผลการดำเนินงานอัตโนมัติเรียบร้อยแล้ว', 'success');
}

export function renderAnnualSummaryPreview(): void {
  const fy = parseInt(getVal('annFiscalYearSelect'), 10) || 2570;
  const seq = getFiscalYearSequence(fy);
  const mode = appState.annualReportMode || 'year';
  const mIdx = parseInt(getVal('annFiscalMonthSelect'), 10) || 0;
  const activePeriods = mode === 'month' ? [seq[mIdx]] : seq;
  const vehFilter = getVal('annVehicleFilterSelect') || 'all';

  const data = computeIntegratedMetricsForPeriods(activePeriods, vehFilter);
  const approvedCount = data.trips.filter((t) => t.status === 'approved' || t.status === 'completed').length;

  if (mode === 'month') {
    setText('pAnn_docTag', `รายงานสรุปประจำเดือน${seq[mIdx].label}`);
    setText('pAnn_subTitle', `ประจำเดือน${seq[mIdx].label} (ปีงบประมาณ พ.ศ. ${fy})`);
  } else {
    setText('pAnn_docTag', `รายงานสรุปประจำปีงบประมาณ พ.ศ. ${fy}`);
    setText('pAnn_subTitle', `ประจำปีงบประมาณ พ.ศ. ${fy} (ตั้งแต่วันที่ 1 ตุลาคม ${fy - 1} ถึงวันที่ 30 กันยายน ${fy})`);
  }

  setText(
    'pAnn_vehicleScopeLine',
    `ขอบเขตข้อมูล: ${vehFilter === 'all' ? 'รวมรถยนต์ราชการทั้งหมด (รถตู้ 1 นง 8148 และ รถกระบะ 4กษ 7359)' : vehFilter} • บูรณาการข้อมูล แบบ 3, แบบ 4 และทะเบียนควบคุมน้ำมัน`
  );

  setText('pAnn_kpiTrips', `${data.trips.length.toLocaleString()} เที่ยว`);
  setText('pAnn_kpiApprovedSub', `อนุมัติ/เสร็จสิ้น ${approvedCount.toLocaleString()} เที่ยว`);
  setText('pAnn_kpiKm', `${data.totalKm.toLocaleString()} กม.`);
  const avgKm = data.trips.length > 0 ? Math.round(data.totalKm / data.trips.length) : 0;
  setText('pAnn_kpiAvgKmSub', `เฉลี่ย ${avgKm.toLocaleString()} กม./เที่ยว`);
  setText('pAnn_kpiLiters', `${data.totalLiters.toFixed(2)} ลิตร`);
  const efficiency = data.totalLiters > 0 ? (data.totalKm / data.totalLiters).toFixed(1) : '0.0';
  setText('pAnn_kpiEfficiencySub', `อัตราสิ้นเปลือง ${efficiency} กม./ลิตร`);
  setText(
    'pAnn_kpiCost',
    `${data.totalCost.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} บาท`
  );
  const costPerKm = data.totalKm > 0 ? (data.totalCost / data.totalKm).toFixed(2) : '0.00';
  setText('pAnn_kpiCostPerKmSub', `ต้นทุนเฉลี่ย ${costPerKm} บาท/กม.`);

  // Section 2
  const sec2Chk = $id('annSecBudgetChk') as HTMLInputElement | null;
  const showSec2 = Boolean(sec2Chk && sec2Chk.checked);
  const sec2Wrap = $id('pAnn_section2Wrapper');
  const sec2Content = $id('pAnn_section2Content');
  if (sec2Wrap) sec2Wrap.style.display = showSec2 ? 'block' : 'none';
  if (sec2Content && showSec2) {
    let sumTrips = 0;
    let sumKm = 0;
    let sumLiters = 0;
    let sumCost = 0;

    const rowsHtml = activePeriods
      .map((p, idx) => {
        const mData = computeIntegratedMetricsForPeriods([p], vehFilter);
        sumTrips += mData.trips.length;
        sumKm += mData.totalKm;
        sumLiters += mData.totalLiters;
        sumCost += mData.totalCost;
        return `
        <tr>
          <td style="border: 1px solid #1e293b; padding: 2.5px 4px; text-align: center;">${idx + 1}</td>
          <td style="border: 1px solid #1e293b; padding: 2.5px 5px; text-align: left;">เดือน${escapeHtmlAttr(p.label)}</td>
          <td style="border: 1px solid #1e293b; padding: 2.5px 4px; text-align: center;">${mData.trips.length}</td>
          <td style="border: 1px solid #1e293b; padding: 2.5px 4px; text-align: right;">${mData.totalKm.toLocaleString()}</td>
          <td style="border: 1px solid #1e293b; padding: 2.5px 4px; text-align: right;">${mData.totalLiters.toFixed(2)}</td>
          <td style="border: 1px solid #1e293b; padding: 2.5px 4px; text-align: right;">${mData.totalCost.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        </tr>
      `;
      })
      .join('');

    sec2Content.innerHTML = `
      <table style="width: 100%; border-collapse: collapse; font-size: 10pt; table-layout: fixed;">
        <thead>
          <tr style="background-color: #f1f5f9; font-weight: bold;">
            <th style="border: 1px solid #1e293b; padding: 3px 3px; text-align: center; width: 8%;">ลำดับ</th>
            <th style="border: 1px solid #1e293b; padding: 3px 5px; text-align: left; width: 32%;">เดือน / ปี พ.ศ.</th>
            <th style="border: 1px solid #1e293b; padding: 3px 4px; text-align: center; width: 13%;">จำนวนเที่ยว</th>
            <th style="border: 1px solid #1e293b; padding: 3px 4px; text-align: right; width: 15%;">ระยะทาง (กม.)</th>
            <th style="border: 1px solid #1e293b; padding: 3px 4px; text-align: right; width: 15%;">น้ำมัน (ลิตร)</th>
            <th style="border: 1px solid #1e293b; padding: 3px 4px; text-align: right; width: 17%;">ค่าน้ำมัน (บาท)</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
        <tfoot>
          <tr style="background-color: #ecfdf5; font-weight: bold;">
            <td colspan="2" style="border: 1px solid #1e293b; padding: 3px 5px; text-align: center;">รวมทั้งสิ้น</td>
            <td style="border: 1px solid #1e293b; padding: 3px 4px; text-align: center;">${sumTrips.toLocaleString()}</td>
            <td style="border: 1px solid #1e293b; padding: 3px 4px; text-align: right;">${sumKm.toLocaleString()}</td>
            <td style="border: 1px solid #1e293b; padding: 3px 4px; text-align: right;">${sumLiters.toFixed(2)}</td>
            <td style="border: 1px solid #1e293b; padding: 3px 4px; text-align: right;">${sumCost.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          </tr>
        </tfoot>
      </table>
    `;
  }

  // Section 3
  const sec3Chk = $id('annSecFleetChk') as HTMLInputElement | null;
  const showSec3 = Boolean(sec3Chk && sec3Chk.checked);
  const sec3Wrap = $id('pAnn_section3Wrapper');
  if (sec3Wrap) sec3Wrap.style.display = showSec3 ? 'block' : 'none';

  if (showSec3) {
    const vehTbody = $id('pAnn_vehicleTableBody');
    if (vehTbody) {
      vehTbody.innerHTML = LOCKED_VEHICLES.map((v) => {
        const vData = computeIntegratedMetricsForPeriods(activePeriods, v.name);
        return `
          <tr>
            <td style="border: 1px solid #1e293b; padding: 3px 4px;">${escapeHtmlAttr(v.name)}</td>
            <td style="border: 1px solid #1e293b; padding: 3px 2px; text-align: center;">${vData.trips.length}</td>
            <td style="border: 1px solid #1e293b; padding: 3px 3px; text-align: right;">${vData.totalKm.toLocaleString()}</td>
            <td style="border: 1px solid #1e293b; padding: 3px 3px; text-align: right;">${vData.totalCost.toLocaleString('th-TH', { minimumFractionDigits: 2 })}</td>
          </tr>
        `;
      }).join('');
    }

    const drvTbody = $id('pAnn_driverTableBody');
    if (drvTbody) {
      const totalAllDrvTrips = Math.max(1, data.trips.length);
      drvTbody.innerHTML = LOCKED_DRIVERS.map((d) => {
        const dTrips = data.trips.filter((t) => t.driver === d.name);
        const dKm = dTrips.reduce((s, t) => s + (Number(t.distance) || 0), 0);
        const pct = data.trips.length > 0 ? Math.round((dTrips.length / totalAllDrvTrips) * 100) : 0;
        return `
          <tr>
            <td style="border: 1px solid #1e293b; padding: 3px 4px;">${escapeHtmlAttr(d.name)}</td>
            <td style="border: 1px solid #1e293b; padding: 3px 2px; text-align: center;">${dTrips.length}</td>
            <td style="border: 1px solid #1e293b; padding: 3px 3px; text-align: right;">${dKm.toLocaleString()}</td>
            <td style="border: 1px solid #1e293b; padding: 3px 3px; text-align: right;">${pct}%</td>
          </tr>
        `;
      }).join('');
    }

    const matChk = $id('annSecDriverMatrixChk') as HTMLInputElement | null;
    const showMatrix = Boolean(matChk && matChk.checked);
    const matWrap = $id('pAnn_driverMatrixWrapper');
    const matContent = $id('pAnn_driverMatrixContent');
    if (matWrap) matWrap.style.display = showMatrix ? 'block' : 'none';
    if (matContent && showMatrix) {
      const headersHtml = activePeriods
        .map(
          (p) =>
            `<th style="border: 1px solid #1e293b; padding: 2px 1px; text-align: center; font-size: 8.5pt;">${escapeHtmlAttr(p.shortLabel)}</th>`
        )
        .join('');
      const bodyRows = LOCKED_DRIVERS.map((d) => {
        let rowTrips = 0;
        const cells = activePeriods
          .map((p) => {
            const pData = computeIntegratedMetricsForPeriods([p], vehFilter);
            const cnt = pData.trips.filter((t) => t.driver === d.name).length;
            rowTrips += cnt;
            return `<td style="border: 1px solid #1e293b; padding: 2px 1px; text-align: center; font-size: 9pt;">${cnt || '-'}</td>`;
          })
          .join('');
        return `
          <tr>
            <td style="border: 1px solid #1e293b; padding: 2px 4px; font-size: 9.5pt;">${escapeHtmlAttr(stripThaiPrefix(d.name))}</td>
            ${cells}
            <td style="border: 1px solid #1e293b; padding: 2px 2px; text-align: center; font-weight: bold; font-size: 9.5pt;">${rowTrips}</td>
          </tr>
        `;
      }).join('');

      matContent.innerHTML = `
        <table style="width: 100%; border-collapse: collapse; table-layout: fixed;">
          <thead>
            <tr style="background-color: #f8fafc; font-weight: bold;">
              <th style="border: 1px solid #1e293b; padding: 2px 4px; text-align: left; width: 22%; font-size: 9.5pt;">พนักงานขับรถ</th>
              ${headersHtml}
              <th style="border: 1px solid #1e293b; padding: 2px 2px; text-align: center; width: 9%; font-size: 9.5pt;">รวม</th>
            </tr>
          </thead>
          <tbody>${bodyRows}</tbody>
        </table>
      `;
    }
  }

  // Section 4
  const sec4Chk = $id('annSecTripsChk') as HTMLInputElement | null;
  const showSec4 = Boolean(sec4Chk && sec4Chk.checked);
  const sec4Wrap = $id('pAnn_section4Wrapper');
  const sec4Body = $id('pAnn_tripsTableBody');
  if (sec4Wrap) sec4Wrap.style.display = showSec4 ? 'block' : 'none';
  if (sec4Body && showSec4) {
    if (data.trips.length === 0) {
      sec4Body.innerHTML = `<tr><td colspan="6" style="border: 1px solid #1e293b; padding: 6px; text-align: center;">ไม่พบรายการเดินรถในช่วงเวลาที่เลือก</td></tr>`;
    } else {
      sec4Body.innerHTML = data.trips
        .map((t, idx) => {
          const lg = data.logs.find((l) => l.bookingId === t.id);
          const mileTxt = lg
            ? `${Number(lg.startMile || 0).toLocaleString()}-${Number(lg.endMile || 0).toLocaleString()} (${lg.distance || 0} กม.)`
            : `${Number(t.distance || 0).toLocaleString()} กม.`;
          const fuelTxt = lg
            ? `${Number(lg.fuelLiters || 0).toFixed(1)} ล. / ${Number(lg.fuelCost || 0).toLocaleString()} บ.`
            : `${Number(t.fuelCost || 0).toLocaleString()} บ.`;
          return `
          <tr>
            <td style="border: 1px solid #1e293b; padding: 2.5px 2px; text-align: center;">${idx + 1}</td>
            <td style="border: 1px solid #1e293b; padding: 2.5px 3px; text-align: center;">${formatThaiDateShort(t.startDate)}<br>${formatTimeThai(t.startTime)}-${formatTimeThai(t.endTime)}</td>
            <td style="border: 1px solid #1e293b; padding: 2.5px 4px;"><strong>${escapeHtmlAttr(t.location)}</strong><br>${escapeHtmlAttr(t.purpose)} (${escapeHtmlAttr(stripThaiPrefix(t.requester))})</td>
            <td style="border: 1px solid #1e293b; padding: 2.5px 3px;">${escapeHtmlAttr(t.vehicle.split(' ')[0])}<br>${escapeHtmlAttr(stripThaiPrefix(t.driver))}</td>
            <td style="border: 1px solid #1e293b; padding: 2.5px 3px; text-align: center;">${mileTxt}</td>
            <td style="border: 1px solid #1e293b; padding: 2.5px 3px; text-align: right;">${fuelTxt}</td>
          </tr>
        `;
        })
        .join('');
    }
  }

  const remarks = getVal('annExecutiveRemarksInput').trim();
  setText(
    'pAnn_remarksDisplay',
    remarks || 'การปฏิบัติงานด้านยานพาหนะเป็นไปด้วยความเรียบร้อย ปลอดภัย และสนับสนุนภารกิจของศูนย์สุขภาพจิตที่ 8 ได้ตามเป้าหมาย'
  );

  const todayThai = formatThaiDateFull(new Date().toISOString().split('T')[0]);
  setText('pAnn_preparerSign', getVal('annPreparerName') || 'นายอัศวเทวินทร์ ไพบูลย์');
  setText('pAnn_preparerPosSign', getVal('annPreparerPos') || 'พนักงานบริการ');
  setText('pAnn_reportDate1', todayThai);

  setText('pAnn_reviewerSign', getVal('annReviewerName') || 'นางสาวมัณฑิกา ประชากิจ');
  setText('pAnn_reviewerPosSign', getVal('annReviewerPos') || 'นักวิชาการสาธารณสุขชำนาญการ');
  setText('pAnn_reportDate2', todayThai);

  setText('pAnn_directorSign', getVal('annDirectorName') || 'นางอรัญญา สมัครไทย');
  setText('pAnn_directorPosSign', getVal('annDirectorPos') || 'ผู้อำนวยการศูนย์สุขภาพจิตที่ 8');
}

export async function saveAnnualSummaryToCloud(): Promise<void> {
  if (!isLoggedIn()) {
    showToast('กรุณาเข้าสู่ระบบก่อนบันทึกรายงานสรุปประจำปีงบประมาณค่ะ', 'warning');
    openLoginModal();
    return;
  }
  if (!canAccessAnnualSummary()) {
    showToast('เฉพาะ Super Admin หรือหัวหน้างาน/ผู้มีสิทธิ์ดูรายงานเท่านั้นที่บันทึกรายงานสรุปประจำปีได้ค่ะ', 'error');
    return;
  }
  if (!(await authorizeServerAction('report.annual'))) return;

  const fy = getVal('annFiscalYearSelect') || '2570';
  const key = `ann_${fy}`;
  const payload: AnnualSummaryRecord = {
    id: key,
    fiscalYear: fy,
    remarks: getVal('annExecutiveRemarksInput'),
    preparerName: getVal('annPreparerName'),
    reviewerName: getVal('annReviewerName'),
    directorName: getVal('annDirectorName'),
    updatedAt: new Date().toISOString(),
  };
  appState.annualSummaries[key] = payload;
  if (window.CloudDB && typeof window.CloudDB.saveAnnualSummary === 'function') {
    await window.CloudDB.saveAnnualSummary(payload);
  }
  recordActivityLog(
    'system',
    'บันทึกรายงานสรุปประจำปีงบประมาณ',
    `บันทึกรายงานสรุปปีงบประมาณ พ.ศ. ${fy}`,
    key
  );
  showToast('บันทึกรายงานสรุปประจำปีงบประมาณเรียบร้อยแล้ว', 'success');
}

export function setAnnualSummaryZoom(mode: string | number): void {
  zoomState.annual = mode;
  const sheet = $id('annualPrintArea');
  const wrapper = $id('annualScrollWrapper');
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
    const btn = $id(`annZoomBtn_${key}`);
    if (!btn) return;
    const isActive =
      (key === 'auto' && mode === 'auto') || (key === '0_8' && mode === 0.8) || (key === '1' && mode === 1);
    btn.className = isActive
      ? 'px-2 py-1 rounded-lg bg-emerald-600 text-white font-semibold transition'
      : 'px-2 py-1 rounded-lg text-slate-300 hover:bg-slate-700 transition';
  });
}

export function exportAnnualSummaryToWord(): void {
  const fy = getVal('annFiscalYearSelect') || '2570';
  exportElementToWordDoc('annualPrintArea', `รายงานสรุปงานยานพาหนะ_ปีงบประมาณ_${fy}.doc`, false);
}

export function exportAnnualSummaryToPDF(): void {
  const fy = getVal('annFiscalYearSelect') || '2570';
  void exportElementToPdfFile('annualPrintArea', `รายงานสรุปงานยานพาหนะ_ปีงบประมาณ_${fy}.pdf`, false);
}

export function exportAnnualSummaryToImage(format: 'png' | 'jpeg' = 'png'): void {
  const fy = getVal('annFiscalYearSelect') || '2570';
  const ext = format === 'jpeg' ? 'jpg' : 'png';
  void exportElementToImageFile('annualPrintArea', `รายงานสรุปงานยานพาหนะ_ปีงบประมาณ_${fy}.${ext}`, format);
}

export function printAnnualSummaryDirect(): void {
  document.body.classList.remove('printing-form3', 'printing-logbook', 'printing-form4');
  document.body.classList.add('printing-annual');
  window.print();
  setTimeout(() => document.body.classList.remove('printing-annual'), 800);
}

// =========================================================================
// 14. INITIAL SEEDING, GLOBAL HANDLER REGISTRATION & APP BOOTSTRAP
// =========================================================================
export function seedInitialDemoBookingsIfEmpty(): void {
  if (appState.bookings.length > 0) return;
  const now = new Date();
  const y = now.getFullYear();
  const mStr = String(now.getMonth() + 1).padStart(2, '0');
  const d1 = `${y}-${mStr}-05`;
  const d2 = `${y}-${mStr}-14`;

  appState.bookings = [
    {
      id: 'bk_demo_1',
      requester: 'นางสาวมาลินี พุทธมา',
      position: 'นักวิชาการสาธารณสุขปฏิบัติการ',
      location: 'สำนักงานสาธารณสุขจังหวัดหนองคาย',
      purpose: 'นิเทศติดตามงานสุขภาพจิตและยาเสพติดเขตสุขภาพที่ 8',
      passengers: 4,
      startDate: d1,
      startTime: '08:30',
      endDate: d1,
      endTime: '16:30',
      phone: '089-1234567',
      vehicle: LOCKED_VEHICLES[0].name,
      driver: LOCKED_DRIVERS[0].name,
      status: 'approved',
      distance: 132,
      fuelCost: 495,
      hotel: 'โรงแรมอัศวรรณ หนองคาย',
      approvedBy: 'นางสาวมัณฑิกา ประชากิจ',
      actingDirector: true,
      createdAt: new Date(y, now.getMonth(), 1, 9, 15).toISOString(),
    },
    {
      id: 'bk_demo_2',
      requester: 'นางสาวสุภาพร วงศ์ษา',
      position: 'นักจิตวิทยาคลินิกปฏิบัติการ',
      location: 'โรงพยาบาลเลย จังหวัดเลย',
      purpose: 'ประชุมเชิงปฏิบัติการพัฒนาเครือข่ายการให้การปรึกษา',
      passengers: 3,
      startDate: d2,
      startTime: '08:00',
      endDate: d2,
      endTime: '17:00',
      phone: '081-9876543',
      vehicle: LOCKED_VEHICLES[1].name,
      driver: LOCKED_DRIVERS[1].name,
      status: 'pending',
      distance: 310,
      fuelCost: 945,
      hotel: 'โรงแรมเลยพาเลซ',
      approvedBy: 'นางสาวมัณฑิกา ประชากิจ',
      actingDirector: true,
      createdAt: new Date(y, now.getMonth(), 3, 10, 40).toISOString(),
    },
  ];
  window.CloudDB.saveAll();
}

export function registerLegacyGlobals(): void {
  const globalHandlers: Record<string, any> = {
    ...core,
    ...fuelDash,
    ...logForm4,
    splitVehicleTypeAndPlate,
    lookupDriverPosition,
    populateForm3BookingSelector,
    openForm3Modal,
    previewCurrentFormAsForm3,
    handleForm3BookingSelect,
    handleForm3RequesterChange,
    syncForm3EndDateMin,
    handleForm3VehiclePresetChange,
    handleForm3VehicleTypeOrPlateChange,
    handleForm3DriverChange,
    handleForm3DispatcherChange,
    handleForm3ApproverChange,
    toggleForm3OfficialManager,
    addForm3Official,
    deleteForm3Official,
    renderForm3Preview,
    setForm3Zoom,
    exportForm3ToWord,
    exportForm3ToPDF,
    exportForm3ToImage,
    printForm3Direct,
    getFiscalYearSequence,
    initAnnualSummarySelectors,
    populateAnnualFiscalMonths,
    openAnnualSummaryModal,
    setAnnualReportMode,
    handleAnnualFilterChange,
    computeIntegratedMetricsForPeriods,
    generateAutoExecutiveNarrative,
    renderAnnualSummaryPreview,
    saveAnnualSummaryToCloud,
    setAnnualSummaryZoom,
    exportAnnualSummaryToWord,
    exportAnnualSummaryToPDF,
    exportAnnualSummaryToImage,
    printAnnualSummaryDirect,
    exportElementToWordDoc,
    exportElementToPdfFile,
    exportElementToImageFile,
  };

  Object.entries(globalHandlers).forEach(([key, fn]) => {
    window[key] = fn;
  });
}

function refreshAllOpenViewsFromCloud(): void {
  fuelDash.renderDashboard();
  renderActivityAuditFeed();
  const fsCal = $id('fullscreenCalendarModal');
  if (fsCal && !fsCal.classList.contains('hidden')) {
    fuelDash.renderFullscreenCalendar();
  }
  const myJobsModal = $id('myJobsModal');
  if (myJobsModal && !myJobsModal.classList.contains('hidden')) {
    logForm4.renderMyJobsModalContent();
  }
  const f3Modal = $id('form3Modal');
  if (f3Modal && !f3Modal.classList.contains('hidden')) {
    populateForm3BookingSelector(getVal('f3_bookingSelector'));
    populateOfficialDropdowns();
    renderForm3Preview();
  }
  const lbModal = $id('vehicleLogbookModal');
  if (lbModal && !lbModal.classList.contains('hidden')) {
    logForm4.populateLogBookingSelector(getVal('logBookingSelector'));
    logForm4.loadLogbookHeaderSettingsForSelection();
    logForm4.renderLogbookPreviewAndList();
  }
  const f4Modal = $id('form4Modal');
  if (f4Modal && !f4Modal.classList.contains('hidden')) {
    logForm4.loadForm4ForSelection();
  }
  const annModal = $id('annualSummaryModal');
  if (annModal && !annModal.classList.contains('hidden')) {
    renderAnnualSummaryPreview();
  }
}

export function initLegacyApp(): () => void {
  core.dashboardHooks.renderForm3Preview = renderForm3Preview;
  registerLegacyGlobals();
  updateLiveClock();
  const clockInterval = window.setInterval(updateLiveClock, 1000);

  const savedData = window.CloudDB.loadAll();
  if (savedData) {
    if (Array.isArray(savedData.userAccounts) && savedData.userAccounts.length > 0) {
      appState.userAccounts = savedData.userAccounts;
    }
    if (Array.isArray(savedData.staffDirectory) && savedData.staffDirectory.length > 0) {
      appState.staffDirectory = savedData.staffDirectory;
    }
    if (Array.isArray(savedData.authorizedOfficials) && savedData.authorizedOfficials.length > 0) {
      appState.authorizedOfficials = savedData.authorizedOfficials;
    }
    if (Array.isArray(savedData.bookings)) {
      appState.bookings = savedData.bookings;
    }
    if (Array.isArray(savedData.vehicleLogs)) {
      appState.vehicleLogs = savedData.vehicleLogs;
    }
    if (Array.isArray(savedData.activityLogs)) {
      appState.activityLogs = savedData.activityLogs;
    }
    if (savedData.logbookSettings) {
      appState.logbookSettings = savedData.logbookSettings;
    }
    if (savedData.form4Records) {
      appState.form4Records = savedData.form4Records;
    }
    if (savedData.annualSummaries) {
      appState.annualSummaries = savedData.annualSummaries;
    }
    if (savedData.announcement) {
      appState.announcement = { ...appState.announcement, ...savedData.announcement };
    }
    if (savedData.telegram) {
      appState.telegram = { ...appState.telegram, ...savedData.telegram };
    }
  } else {
    seedInitialDemoBookingsIfEmpty();
  }

  ensureCoreSystemUsers();
  ensureDefaultOfficials();
  syncStaffDirectoryWithUsers();
  initInMemoryDefaults();
  fuelDash.renderDestinationInputs();
  fuelDash.calculateFuel();
  void fuelDash.fetchPttFuelPricesFromServer(false);
  fuelDash.initProvinceSelector();
  fuelDash.resetBookingForm();
  updateTelegramStatusUI();
  switchDashboardRoom('home');
  renderActivityAuditFeed();

  const unsubCloud = startCloudAuthAndRealtimeSync({
    onAuthChanged: (user) => {
      if (!user) {
        updateCloudSyncUI('disconnected', '', false);
      }
    },
    onSyncStatusChanged: (status, detail, isAnonymous) => {
      updateCloudSyncUI(status, detail || '', Boolean(isAnonymous));
    },
    onSyncError: (msg) => {
      showToast(msg, 'warning');
    },
    onBookingsSnapshot: (items) => {
      let nextBookings = items;
      if (localStorage.getItem('mhc8_bookings_reconciled_v1') !== '1') {
        const cloudIds = new Set(items.map((b) => b.id));
        const localOnly = appState.bookings.filter(
          (b) => b && b.id && !b.id.startsWith('bk_demo_') && !cloudIds.has(b.id)
        );
        if (localOnly.length > 0) {
          localOnly.forEach((b) => {
            void writeBookingDoc(b).catch((err) => {
              console.warn('Reconcile local booking to cloud warning:', err);
            });
          });
          nextBookings = [...items, ...localOnly].sort((a, b) => {
            const ta = new Date(a.createdAt || a.startDate || 0).getTime() || 0;
            const tb = new Date(b.createdAt || b.startDate || 0).getTime() || 0;
            return ta - tb;
          });
        }
        try {
          localStorage.setItem('mhc8_bookings_reconciled_v1', '1');
        } catch {
          // ignore storage quota errors
        }
      }
      appState.bookings = nextBookings;
      window.CloudDB.saveAll();
      refreshAllOpenViewsFromCloud();
    },
    onVehicleLogsSnapshot: (items) => {
      let nextLogs = items;
      if (localStorage.getItem('mhc8_logs_reconciled_v1') !== '1') {
        const cloudIds = new Set(items.map((l) => l.id));
        const localOnly = appState.vehicleLogs.filter(
          (l) => l && l.id && !l.id.startsWith('lg_demo_') && !cloudIds.has(l.id)
        );
        if (localOnly.length > 0) {
          localOnly.forEach((l) => {
            void writeVehicleLogDoc(l).catch((err) => {
              console.warn('Reconcile local vehicle log to cloud warning:', err);
            });
          });
          nextLogs = [...items, ...localOnly];
        }
        try {
          localStorage.setItem('mhc8_logs_reconciled_v1', '1');
        } catch {
          // ignore storage quota errors
        }
      }
      appState.vehicleLogs = nextLogs;
      window.CloudDB.saveAll();
      refreshAllOpenViewsFromCloud();
    },
    onActivityLogsSnapshot: (items) => {
      appState.activityLogs = items;
      window.CloudDB.saveAll();
      renderActivityAuditFeed();
    },
    onLogbookSettingsSnapshot: (items) => {
      appState.logbookSettings = items;
      window.CloudDB.saveAll();
      if (!$id('vehicleLogbookModal')?.classList.contains('hidden')) {
        logForm4.loadLogbookHeaderSettingsForSelection();
        logForm4.renderLogbookPreviewAndList();
      }
    },
    onForm4RecordsSnapshot: (items) => {
      appState.form4Records = items;
      window.CloudDB.saveAll();
      if (!$id('form4Modal')?.classList.contains('hidden')) {
        logForm4.loadForm4ForSelection();
      }
    },
    onAnnualSummariesSnapshot: (items) => {
      appState.annualSummaries = items;
      window.CloudDB.saveAll();
      if (!$id('annualSummaryModal')?.classList.contains('hidden')) {
        renderAnnualSummaryPreview();
      }
    },
    onStaffDirectorySnapshot: (items) => {
      if (items.length > 0) {
        appState.staffDirectory = items;
      }
      fuelDash.populateStaffDropdowns();
      if (!$id('staffDirectoryModal')?.classList.contains('hidden')) {
        fuelDash.renderStaffDirectoryList();
      }
      window.CloudDB.saveAll();
    },
    onStaffAccountsSnapshot: (items) => {
      if (items.length > 0) {
        appState.userAccounts = items;
      }
      ensureCoreSystemUsers();
      populateLoginDatalist();
      if (appState.currentUser) {
        const refreshed = appState.userAccounts.find((u) => u.id === appState.currentUser?.id);
        if (refreshed) {
          appState.currentUser = { ...refreshed, permissions: getEffectivePermissions(refreshed) };
          void syncServerRbacSession(appState.currentUser);
          updateOperatorUIAndPermissions();
          fuelDash.renderDashboard();
          if (!$id('myJobsModal')?.classList.contains('hidden')) {
            logForm4.renderMyJobsModalContent();
          }
        }
      }
      if (!$id('userManagementModal')?.classList.contains('hidden')) {
        renderUserAccountsTable();
      }
      window.CloudDB.saveAll();
    },
    onAuthorizedOfficialsSnapshot: (items) => {
      if (items.length > 0) {
        appState.authorizedOfficials = items;
      }
      ensureDefaultOfficials();
      populateOfficialDropdowns();
      if (!$id('form3Modal')?.classList.contains('hidden')) {
        renderForm3Preview();
      }
      window.CloudDB.saveAll();
    },
    onAnnouncementSnapshot: (ann) => {
      appState.announcement = { ...appState.announcement, ...ann };
      renderAnnouncementUI();
      syncAnnouncementPopupContent();
      window.CloudDB.saveAll();
      const newSig = getAnnouncementSignature(appState.announcement);
      if (
        appState.announcement.active &&
        !hasAcknowledgedCurrentAnnouncement() &&
        newSig !== announcementPopupSession.shownSig
      ) {
        openAnnouncementPopup();
      }
    },
    onTelegramSnapshot: (tg) => {
      appState.telegram = { ...appState.telegram, ...tg };
      updateTelegramStatusUI();
      window.CloudDB.saveAll();
    },
    getSeedSnapshot: () => {
      ensureCoreSystemUsers();
      ensureDefaultOfficials();
      return {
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
    },
  });

  let popupTimer: number | undefined;
  if (appState.announcement && appState.announcement.active && !hasAcknowledgedCurrentAnnouncement()) {
    popupTimer = window.setTimeout(() => openAnnouncementPopup(), 450);
  }

  const handleResize = () => {
    const f3 = $id('form3Modal');
    const lb = $id('vehicleLogbookModal');
    const f4 = $id('form4Modal');
    const ann = $id('annualSummaryModal');
    if (f3 && !f3.classList.contains('hidden') && zoomState.form3 === 'auto') {
      setForm3Zoom('auto');
    }
    if (lb && !lb.classList.contains('hidden') && zoomState.logbook === 'auto') {
      logForm4.setLogbookZoom('auto');
    }
    if (f4 && !f4.classList.contains('hidden') && zoomState.form4 === 'auto') {
      logForm4.setForm4Zoom('auto');
    }
    if (ann && !ann.classList.contains('hidden') && zoomState.annual === 'auto') {
      setAnnualSummaryZoom('auto');
    }
  };
  window.addEventListener('resize', handleResize);

  return () => {
    void cloudSyncState;
    unsubCloud();
    window.clearInterval(clockInterval);
    if (popupTimer !== undefined) window.clearTimeout(popupTimer);
    window.removeEventListener('resize', handleResize);
  };
}
