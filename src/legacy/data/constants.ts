export interface DriverInfo {
  name: string;
  position: string;
  isDriverOnly: boolean;
}

export interface VehicleInfo {
  name: string;
  type: string;
  plate: string;
  color: 'accent' | 'moph';
}

export interface StaffMember {
  id: string;
  name: string;
  position: string;
  group: string;
  role: string;
}

export interface OfficialInfo {
  id: string;
  name: string;
  position: string;
  canActForDirector: boolean;
  isDefault: boolean;
}

export type UserRole = 'super_admin' | 'vehicle_admin' | 'driver' | 'user';
export type DriverType = 'main' | 'reserve' | 'none';
export type BookingStatus = 'pending' | 'pending_director' | 'approved' | 'completed' | 'rejected';
export type DashboardRoom = 'home' | 'booking' | 'stats' | 'fuel';
export type ActivityCategory = 'booking' | 'approval' | 'driver' | 'system';

export interface ActivityLogEntry {
  id: string;
  actorName: string;
  actorRole: UserRole | string;
  category: ActivityCategory;
  actionLabel: string;
  detail: string;
  targetId?: string;
  createdAt: string;
}

export interface UserPermissions {
  dispatch: boolean;
  approve: boolean;
  reports: boolean;
  staff: boolean;
  announcement: boolean;
  drive: boolean;
}

export interface UserAccount {
  id: string;
  username: string;
  password: string;
  displayName: string;
  position: string;
  role: UserRole | string;
  driverType?: DriverType;
  roleCustomized?: boolean;
  permissions?: UserPermissions;
  isSystemRoot: boolean;
}

export interface BookingRecord {
  id: string;
  requester: string;
  position: string;
  location: string;
  purpose: string;
  passengers: number;
  startDate: string;
  startTime: string;
  endDate: string;
  endTime: string;
  phone: string;
  vehicle: string;
  driver: string;
  status: BookingStatus | string;
  distance: number;
  fuelCost: number;
  hotel: string;
  dispatchedBy?: string;
  dispatchedAt?: string;
  approvedBy?: string;
  actingDirector?: boolean;
  approvedAt?: string;
  closedBy?: string;
  closedAt?: string;
  rejectionReason?: string;
  isConflictConfirmed?: boolean;
  conflictNote?: string;
  createdAt: string;
}

export interface FuelBillItem {
  liters: number;
  unitPrice: number;
  cost: number;
  receipt: string;
}

export interface VehicleLogEntry {
  id: string;
  bookingId: string;
  vehicle: string;
  driver: string;
  requester: string;
  destination: string;
  purpose: string;
  departDate: string;
  departTime: string;
  returnDate: string;
  returnTime: string;
  startMile: number;
  endMile: number;
  distance: number;
  budgetCategory: string;
  fuelType: string;
  bills: FuelBillItem[];
  fuelLiters: number;
  fuelCost: number;
  createdAt: string;
}

export interface LogbookHeaderSettings {
  id: string;
  docNo: string;
  docDate: string;
  projectName: string;
  budgetLimit: string;
  carriedForward: number;
  recorderName: string;
  recorderPos: string;
  reviewerName: string;
  reviewerPos: string;
  printDate: string;
  updatedAt: string;
}

export interface Form4Row {
  sourceId?: string;
  isoStartDate?: string;
  isoEndDate?: string;
  departDate: string;
  departTime: string;
  requester: string;
  destination: string;
  startMile: string;
  returnDate: string;
  returnTime: string;
  endMile: string;
  distance: string;
  driver: string;
  note: string;
}

export interface Form4Record {
  id: string;
  vehicleHeader: string;
  recorderName?: string;
  recorderPos?: string;
  rows: Form4Row[];
  updatedAt?: string;
}

export interface AnnualSummaryRecord {
  id: string;
  fiscalYear: string;
  remarks: string;
  preparerName: string;
  reviewerName: string;
  directorName: string;
  updatedAt: string;
}

export interface ProvincialHospitalInfo {
  province: string;
  hospital: string;
  lat: number;
  lng: number;
  fallbackHotels: string[];
}

export interface HotelResultItem {
  name: string;
  type: 'hotel' | 'resort' | 'apartment' | 'guesthouse';
  typeLabel: string;
  distKm: string;
  lat: number;
  lng: number;
}

export interface ConflictItem {
  booking: BookingRecord;
  sameVehicle: boolean;
  sameDriver: boolean;
  conflictTypeLabel: string;
}

export interface PendingConflictBooking {
  bookingObj: BookingRecord;
  isNew: boolean;
  conflictNote: string;
}

export interface AppState {
  activeRoom: DashboardRoom;
  activityFilter: 'all' | ActivityCategory;
  currentMonth: number;
  currentYear: number;
  selectedDateFilter: string | null;
  currentUser: UserAccount | null;
  userAccounts: UserAccount[];
  staffDirectory: StaffMember[];
  authorizedOfficials: OfficialInfo[];
  bookings: BookingRecord[];
  vehicleLogs: VehicleLogEntry[];
  activityLogs: ActivityLogEntry[];
  logbookSettings: Record<string, LogbookHeaderSettings>;
  activeLogbookDocType: 'bk06' | 'fuel_usage' | 'fuel_purchase' | string;
  form4Records: Record<string, Form4Record>;
  currentForm4Rows: Form4Row[];
  annualSummaries: Record<string, AnnualSummaryRecord>;
  annualReportMode: 'year' | 'month';
  pendingConflictBooking: PendingConflictBooking | null;
  fuelTripMode: 'single' | 'multi';
  fuelDestinations: Array<{ name: string; km: string }>;
  fuelTankPercent: number;
  fuelTankCapacity: number;
  selectedPttFuelName: string;
  pttUpdatedLabel: string;
  pttFuelPrices: Array<{ name: string; category: string; price: number; unit: string }>;
  currentHotelsList: HotelResultItem[];
  announcement: {
    title: string;
    body: string;
    image: string;
    active: boolean;
    updatedBy: string;
    updatedAt: string;
    updatedTimestamp?: number;
  };
  tempAnnImage: string;
  telegram: {
    botToken: string;
    chatIds: string;
    enabled: boolean;
    notifyOnRequest: boolean;
    notifyOnApprove: boolean;
  };
}

export const THAI_DAYS = ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์'];

export const THAI_MONTHS = [
  'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
  'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม',
];

export const THAI_MONTHS_SHORT = [
  'ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.',
  'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.',
];

export const ENGLISH_MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export const LOCKED_DRIVERS: DriverInfo[] = [
  { name: 'นายธีราวัฒน์ อาสนะ', position: 'พนักงานบริการ', isDriverOnly: false },
  { name: 'นายอัศวเทวินทร์ ไพบูลย์', position: 'พนักงานบริการ', isDriverOnly: false },
  { name: 'นายปฏิพัทธ์ สอนสุภาพ', position: 'พนักงานบริการ', isDriverOnly: true },
];

export const LOCKED_VEHICLES: VehicleInfo[] = [
  { name: 'รถตู้ 1 นง 8148 กรุงเทพมหานคร', type: 'รถตู้', plate: '1 นง 8148 กรุงเทพมหานคร', color: 'accent' },
  { name: 'รถกระบะ 4กษ 7359 กรุงเทพมหานคร', type: 'รถกระบะ', plate: '4กษ 7359 กรุงเทพมหานคร', color: 'moph' },
];

export const AUTHORIZED_OFFICIALS: Record<string, string> = {
  'นางสาวมัณฑิกา ประชากิจ': 'นักวิชาการสาธารณสุขชำนาญการ',
  'นางอรัญญา สมัครไทย': 'ผู้อำนวยการศูนย์สุขภาพจิตที่ 8',
};

export const DEFAULT_AUTHORIZED_OFFICIALS: OfficialInfo[] = [
  {
    id: 'off_manthika',
    name: 'นางสาวมัณฑิกา ประชากิจ',
    position: 'นักวิชาการสาธารณสุขชำนาญการ',
    canActForDirector: true,
    isDefault: true,
  },
  {
    id: 'off_aranya',
    name: 'นางอรัญญา สมัครไทย',
    position: 'ผู้อำนวยการศูนย์สุขภาพจิตที่ 8',
    canActForDirector: false,
    isDefault: true,
  },
];

export const DEFAULT_STAFF_DIRECTORY: StaffMember[] = [
  { id: 'st_01', name: 'นางอรัญญา สมัครไทย', position: 'ผู้อำนวยการศูนย์สุขภาพจิตที่ 8', group: 'ผู้บริหาร', role: 'vehicle_admin' },
  { id: 'st_02', name: 'นางสาวมัณฑิกา ประชากิจ', position: 'นักวิชาการสาธารณสุขชำนาญการ', group: 'กลุ่มงานอำนวยการ', role: 'vehicle_admin' },
  { id: 'st_03', name: 'นางสาวกิชชญา ภูวดิษฐ์เดชากุล', position: 'นักวิชาการคอมพิวเตอร์ปฏิบัติการ', group: 'กลุ่มงานอำนวยการ', role: 'vehicle_admin' },
  { id: 'st_04', name: 'นายปฏิพัทธ์ สอนสุภาพ', position: 'นักวิชาการเผยแพร่', group: 'กลุ่มงานอำนวยการ', role: 'driver' },
  { id: 'st_05', name: 'นายธีราวัฒน์ อาสนะ', position: 'พนักงานบริการ', group: 'กลุ่มงานอำนวยการ', role: 'driver' },
  { id: 'st_06', name: 'นายอัศวเทวินทร์ ไพบูลย์', position: 'พนักงานบริการ', group: 'กลุ่มงานอำนวยการ', role: 'driver' },
  { id: 'st_07', name: 'นางสาวมาลินี พุทธมา', position: 'นักวิชาการสาธารณสุขปฏิบัติการ', group: 'กลุ่มงานวิชาการสุขภาพจิต', role: 'user' },
  { id: 'st_08', name: 'นางสาวสุภาพร วงศ์ษา', position: 'นักจิตวิทยาคลินิกปฏิบัติการ', group: 'กลุ่มงานบริการปรึกษาด้านสุขภาพจิต', role: 'user' },
  { id: 'st_09', name: 'นายกิตติพงษ์ ศรีบุญเรือง', position: 'นักจัดการงานทั่วไปปฏิบัติการ', group: 'กลุ่มงานอำนวยการ', role: 'user' },
  { id: 'st_10', name: 'นางสาวปิยะธิดา คำแพง', position: 'นักวิชาการพัสดุปฏิบัติการ', group: 'กลุ่มงานอำนวยการ', role: 'user' },
  { id: 'st_11', name: 'นางสาวจิราภรณ์ โพธิ์ศรี', position: 'นักวิชาการเงินและบัญชีปฏิบัติการ', group: 'กลุ่มงานอำนวยการ', role: 'user' },
];

export const PROVINCIAL_HOSPITAL_DB: ProvincialHospitalInfo[] = [
  { province: 'อุดรธานี', hospital: 'โรงพยาบาลอุดรธานี', lat: 17.4156, lng: 102.7872, fallbackHotels: ['โรงแรมเซ็นทารา อุดร', 'โรงแรมประจักษ์ตรา ดีไซน์ โฮเทล', 'โรงแรมเจริญโฮเต็ล อุดรธานี', 'โรงแรมเดอะ พันนาราย โฮเทล'] },
  { province: 'กรุงเทพมหานคร', hospital: 'โรงพยาบาลราชวิถี', lat: 13.7649, lng: 100.5352, fallbackHotels: ['โรงแรมพูลแมน คิง เพาเวอร์ กรุงเทพ', 'โรงแรมเซ็นจูรี่ พาร์ค', 'โรงแรมวิคตอรี่ อนุสาวรีย์ชัยฯ', 'โรงแรมเดอะ สุโกศล'] },
  { province: 'ขอนแก่น', hospital: 'โรงพยาบาลขอนแก่น', lat: 16.4397, lng: 102.8358, fallbackHotels: ['โรงแรมพูลแมน ขอนแก่น ราชา ออคิด', 'โรงแรมอวานี ขอนแก่น โฮเทล', 'โรงแรมเจริญธานี ขอนแก่น', 'โรงแรมกลาเซียร์ ขอนแก่น'] },
  { province: 'หนองคาย', hospital: 'โรงพยาบาลหนองคาย', lat: 17.8783, lng: 102.7420, fallbackHotels: ['โรงแรมอัศวรรณ หนองคาย', 'โรงแรมรอยัล นาคารา หนองคาย', 'โรงแรมพันล้าน บูติค รีสอร์ท', 'โรงแรมแม่โขง รอยัล'] },
  { province: 'เลย', hospital: 'โรงพยาบาลเลย', lat: 17.4860, lng: 101.7223, fallbackHotels: ['โรงแรมเลยพาเลซ', 'โรงแรมภูหลวง เลย', 'โรงแรมใบบุญ แกรนด์ เลย', 'โรงแรมม้วนใจ๋'] },
  { province: 'สกลนคร', hospital: 'โรงพยาบาลสกลนคร', lat: 17.1664, lng: 104.1486, fallbackHotels: ['โรงแรมอิมพีเรียล สกลนคร', 'โรงแรมภูพานเพลส', 'โรงแรมพีซี แกรนด์ พาเลซ', 'โรงแรมโชคดีเพลส'] },
  { province: 'นครพนม', hospital: 'โรงพยาบาลนครพนม', lat: 17.4108, lng: 104.7786, fallbackHotels: ['โรงแรมฟอร์จูน ริเวอร์วิว นครพนม', 'โรงแรมเวลาดี นครพนม', 'โรงแรมไอโฮเทล นครพนม', 'โรงแรมเดอะ ริเวอร์'] },
  { province: 'หนองบัวลำภู', hospital: 'โรงพยาบาลหนองบัวลำภู', lat: 17.2041, lng: 102.4407, fallbackHotels: ['โรงแรมณัฐพงษ์ แกรนด์', 'โรงแรมรุ่งโรจน์ หนองบัวลำภู', 'โรงแรมวีระวรรณ เพลส', 'โรงแรมเดอะ ปาล์ม'] },
  { province: 'บึงกาฬ', hospital: 'โรงพยาบาลบึงกาฬ', lat: 18.3609, lng: 103.6464, fallbackHotels: ['โรงแรมเดอะวัน บึงกาฬ', 'โรงแรมบีเค เพลส', 'โรงแรมแม่โขง เฮอริเทจ', 'โรงแรมเซ็นจูรี่ แกรนด์'] },
  { province: 'นครราชสีมา', hospital: 'โรงพยาบาลมหาราชนครราชสีมา', lat: 14.9806, lng: 102.0978, fallbackHotels: ['โรงแรมเซ็นทารา โคราช', 'โรงแรมแคนทารี โคราช', 'โรงแรมดิ อิมพีเรียล โคราช', 'โรงแรมสีมาธานี'] },
  { province: 'อุบลราชธานี', hospital: 'โรงพยาบาลสรรพสิทธิประสงค์', lat: 15.2384, lng: 104.8487, fallbackHotels: ['โรงแรมสุนีย์ แกรนด์', 'โรงแรมเซ็นทารา อุบล', 'โรงแรมลายทอง', 'โรงแรมเดอะ รีเจ้นท์'] },
  { province: 'บุรีรัมย์', hospital: 'โรงพยาบาลบุรีรัมย์', lat: 14.9930, lng: 103.1029, fallbackHotels: ['โรงแรมอมารี บุรีรัมย์ ยูไนเต็ด', 'โรงแรมเครสโค บุรีรัมย์', 'โรงแรมเทพนคร', 'โรงแรมอัลวาเรซ'] },
  { province: 'สุรินทร์', hospital: 'โรงพยาบาลสุรินทร์', lat: 14.8818, lng: 103.4936, fallbackHotels: ['โรงแรมทองธารินทร์', 'โรงแรมสุรินทร์มาเจสติก', 'โรงแรมสลีปเวลล์ สุรินทร์', 'โรงแรมเดอะ เกรซ'] },
  { province: 'ศรีสะเกษ', hospital: 'โรงพยาบาลศรีสะเกษ', lat: 15.1186, lng: 104.3220, fallbackHotels: ['โรงแรมพรหมพิมาน', 'โรงแรมแกลเลอรี่ ดีไซน์', 'โรงแรมศรีลำดวน', 'โรงแรมบุญศิริ บูติค'] },
  { province: 'ร้อยเอ็ด', hospital: 'โรงพยาบาลร้อยเอ็ด', lat: 16.0538, lng: 103.6520, fallbackHotels: ['โรงแรมเพชรรัชต์ การ์เด้น', 'โรงแรมเอ็มแกรนด์ ร้อยเอ็ด', 'โรงแรมเดอะ เบด ร้อยเอ็ด', 'โรงแรมธนินทร กรีนปาร์ค'] },
  { province: 'มหาสารคาม', hospital: 'โรงพยาบาลมหาสารคาม', lat: 16.1851, lng: 103.3026, fallbackHotels: ['โรงแรมตักสิลา', 'โรงแรมวสุ มหาสารคาม', 'โรงแรมเอส-ตะวัน', 'โรงแรมนิวพัฒนา'] },
  { province: 'กาฬสินธุ์', hospital: 'โรงพยาบาลกาฬสินธุ์', lat: 16.4322, lng: 103.5061, fallbackHotels: ['โรงแรมริมปาว กาฬสินธุ์', 'โรงแรมไพบูลย์เพลส', 'โรงแรมเดอะ มาเจสติก', 'โรงแรมชฎาวิว'] },
  { province: 'ชัยภูมิ', hospital: 'โรงพยาบาลชัยภูมิ', lat: 15.8068, lng: 102.0315, fallbackHotels: ['โรงแรมสยามริเวอร์ รีสอร์ท', 'โรงแรมชัยภูมิปาร์ค', 'โรงแรมดีพร้อม', 'โรงแรมเลิศนิมิตร'] },
  { province: 'ยโสธร', hospital: 'โรงพยาบาลยโสธร', lat: 15.7926, lng: 104.1453, fallbackHotels: ['โรงแรมเจ.พี. เอ็มเมอรัลด์', 'โรงแรมเดอะ กรีนปาร์ค แกรนด์', 'โรงแรมเดอะ ริช ยโสธร', 'โรงแรมวิมานดิน'] },
  { province: 'อำนาจเจริญ', hospital: 'โรงพยาบาลอำนาจเจริญ', lat: 15.8657, lng: 104.6258, fallbackHotels: ['โรงแรมฝ้ายขิด', 'โรงแรมแอลเจ ดิ เอ็มเมอรัลด์', 'โรงแรมเดอะ วิลเลจ', 'โรงแรมมณีรัตน์'] },
  { province: 'มุกดาหาร', hospital: 'โรงพยาบาลมุกดาหาร', lat: 16.5453, lng: 104.7235, fallbackHotels: ['โรงแรมริเวอร์ฟร้อนท์ มุกดาหาร', 'โรงแรมพลอยพาเลซ', 'โรงแรมมุกดาหาร แกรนด์', 'โรงแรมฮ็อป อินน์ มุกดาหาร'] },
  { province: 'เชียงใหม่', hospital: 'โรงพยาบาลมหาราชนครเชียงใหม่', lat: 18.7894, lng: 98.9746, fallbackHotels: ['โรงแรมนิมมาน ไหม ดีไซน์', 'โรงแรมยู นิมมาน เชียงใหม่', 'โรงแรมโลตัส ปางสวนแก้ว', 'โรงแรมแคนทารี ฮิลส์'] },
  { province: 'เชียงราย', hospital: 'โรงพยาบาลเชียงรายประชานุเคราะห์', lat: 19.9072, lng: 99.8325, fallbackHotels: ['โรงแรมเดอะ เฮอริเทจ เชียงราย', 'โรงแรมดุสิต ไอส์แลนด์', 'โรงแรมเวียงอินทร์', 'โรงแรมวังคำ'] },
  { province: 'ลำปาง', hospital: 'โรงพยาบาลลำปาง', lat: 18.2888, lng: 99.4909, fallbackHotels: ['โรงแรมเวียงลคอร', 'โรงแรมเดอะ เซ็นทรัล เพลส', 'โรงแรมคิม ลำปาง', 'โรงแรมลำปางริเวอร์ลอดจ์'] },
  { province: 'ลำพูน', hospital: 'โรงพยาบาลลำพูน', lat: 18.5745, lng: 99.0087, fallbackHotels: ['โรงแรมแกรนด์ ปา ลำพูน', 'โรงแรมอีซี่ โฮเทล ลำพูน', 'โรงแรมคุ้มเวียงยอง', 'โรงแรมเดอะ พาร์ค ลำพูน'] },
  { province: 'แม่ฮ่องสอน', hospital: 'โรงพยาบาลศรีสังวาลย์', lat: 19.3020, lng: 97.9654, fallbackHotels: ['โรงแรมอิมพีเรียล แม่ฮ่องสอน', 'โรงแรมใบหยก ชาเล่ต์', 'โรงแรมเฟิร์น ริมธาร', 'โรงแรมพิมานปุระ'] },
  { province: 'น่าน', hospital: 'โรงพยาบาลน่าน', lat: 18.7756, lng: 100.7730, fallbackHotels: ['โรงแรมน่านตรึงใจ บูติค', 'โรงแรมเทวราช น่าน', 'โรงแรมเวียงแก้ว', 'โรงแรมน่านนิรันดร์'] },
  { province: 'พะเยา', hospital: 'โรงพยาบาลพะเยา', lat: 19.1665, lng: 99.9019, fallbackHotels: ['โรงแรมเอ็มทู โฮเทล วอเตอร์ไซด์', 'โรงแรมกว๊านพะเยา', 'โรงแรมพะเยา เกทเวย์', 'โรงแรมภูกลอง'] },
  { province: 'แพร่', hospital: 'โรงพยาบาลแพร่', lat: 18.1446, lng: 100.1403, fallbackHotels: ['โรงแรมแพร่นครา', 'โรงแรมแม่ยมพาเลซ', 'โรงแรมภูมิไทย การ์เด้น', 'โรงแรมอมรรักษ์'] },
  { province: 'อุตรดิตถ์', hospital: 'โรงพยาบาลอุตรดิตถ์', lat: 17.6201, lng: 100.0993, fallbackHotels: ['โรงแรมฟรายเดย์ อุตรดิตถ์', 'โรงแรมสีหราช', 'โรงแรมต้นทอง รีสอร์ท', 'โรงแรมอารยา'] },
  { province: 'พิษณุโลก', hospital: 'โรงพยาบาลพุทธชินราช พิษณุโลก', lat: 16.8211, lng: 100.2659, fallbackHotels: ['โรงแรมท็อปแลนด์ พิษณุโลก', 'โรงแรมดิ อิมพีเรียล โฮเทล แอนด์ คอนเวนชั่น', 'โรงแรมวังจันทน์ ริเวอร์วิว', 'โรงแรมเมย์ฟลาวเวอร์'] },
  { province: 'สุโขทัย', hospital: 'โรงพยาบาลสุโขทัย', lat: 17.0078, lng: 99.8230, fallbackHotels: ['โรงแรมสุโขทัย เทรเชอร์', 'โรงแรมไพลิน สุโขทัย', 'โรงแรมเลเจนด้า สุโขทัย', 'โรงแรมบ้านหมอ'] },
  { province: 'ตาก', hospital: 'โรงพยาบาลสมเด็จพระเจ้าตากสินมหาราช', lat: 16.8840, lng: 99.1258, fallbackHotels: ['โรงแรมเวียงตาก ริเวอร์ไซด์', 'โรงแรมตากอันดามัน', 'โรงแรมชากังราว', 'โรงแรมสวนสิน การ์เด้น'] },
  { province: 'กำแพงเพชร', hospital: 'โรงพยาบาลกำแพงเพชร', lat: 16.4828, lng: 99.5227, fallbackHotels: ['โรงแรมชากังราว ริเวอร์วิว', 'โรงแรมนวรัตน์ เฮอริเทจ', 'โรงแรมเพชรโฮเทล', 'โรงแรมพาราไดซ์'] },
  { province: 'พิจิตร', hospital: 'โรงพยาบาลพิจิตร', lat: 16.4429, lng: 100.3488, fallbackHotels: ['โรงแรมมีพรสวรรค์ แกรนด์', 'โรงแรมพิจิตรพลาซ่า', 'โรงแรมโอร่า บูติค', 'โรงแรมโรสอินน์'] },
  { province: 'เพชรบูรณ์', hospital: 'โรงพยาบาลเพชรบูรณ์', lat: 16.4190, lng: 101.1591, fallbackHotels: ['โรงแรมโฆษิตฮิลล์', 'โรงแรมเบลล์วิว เพชรบูรณ์', 'โรงแรมเอสอาร์ เรสซิเดนซ์', 'โรงแรมบูรพา'] },
  { province: 'นครสวรรค์', hospital: 'โรงพยาบาลสวรรค์ประชารักษ์', lat: 15.6930, lng: 100.1226, fallbackHotels: ['โรงแรมแกรนด์ ฮิลล์ รีสอร์ท แอนด์ สปา', 'โรงแรมเดอะ พาราดิโซ เจเค ดีไซน์', 'โรงแรมไม้หอม วิลล่า', 'โรงแรมพิมาน'] },
  { province: 'อุทัยธานี', hospital: 'โรงพยาบาลอุทัยธานี', lat: 15.3835, lng: 100.0246, fallbackHotels: ['โรงแรมอวตาร มิราเคิลส์', 'โรงแรมซีทูยู อุทัยธานี', 'โรงแรมอุทัยริเวอร์เลค', 'โรงแรมบ้านอิงน้ำ'] },
  { province: 'ชัยนาท', hospital: 'โรงพยาบาลชัยนาทนเรนทร', lat: 15.1852, lng: 100.1251, fallbackHotels: ['โรงแรมเจ้าพระยาธารา ริเวอร์ไซด์', 'โรงแรมแฟนตาซี รีสอร์ท', 'โรงแรมสุวรรณาริเวอร์ไซด์', 'โรงแรมชัยนาทธานี'] },
  { province: 'สิงห์บุรี', hospital: 'โรงพยาบาลสิงห์บุรี', lat: 14.8936, lng: 100.3967, fallbackHotels: ['โรงแรมไชยแสง พาเลซ', 'โรงแรมโกลเด้น ดราก้อน', 'โรงแรมแกรนด์ ลีโอ', 'โรงแรมเซ็นทรัล สิงห์บุรี'] },
  { province: 'ลพบุรี', hospital: 'โรงพยาบาลพระนารายณ์มหาราช', lat: 14.7995, lng: 100.6534, fallbackHotels: ['โรงแรมลพบุรี อินน์ รีสอร์ท', 'โรงแรมโอทู ลพบุรี', 'โรงแรมเบญจธารา บูติค', 'โรงแรมปาริชาติ'] },
  { province: 'อ่างทอง', hospital: 'โรงพยาบาลอ่างทอง', lat: 14.5896, lng: 100.4550, fallbackHotels: ['โรงแรมอ่างทอง', 'โรงแรมบัวหลวง อ่างทอง', 'โรงแรมซีแอล การ์เด้น', 'โรงแรมปทุมทอง'] },
  { province: 'พระนครศรีอยุธยา', hospital: 'โรงพยาบาลพระนครศรีอยุธยา', lat: 14.3532, lng: 100.5689, fallbackHotels: ['โรงแรมกรุงศรี ริเวอร์', 'โรงแรมคลาสสิค คามิโอ อยุธยา', 'โรงแรมแคนทารี อยุธยา', 'โรงแรมวรบุรี อยุธยา'] },
  { province: 'สระบุรี', hospital: 'โรงพยาบาลสระบุรี', lat: 14.5289, lng: 100.9101, fallbackHotels: ['โรงแรมเกี่ยวอัน สระบุรี', 'โรงแรมศุภาลัย ป่าสัก รีสอร์ท', 'โรงแรมเดอะ โซล รีสอร์ท', 'โรงแรมแกรนด์ วิลล่า'] },
  { province: 'ปทุมธานี', hospital: 'โรงพยาบาลปทุมธานี', lat: 14.0208, lng: 100.5250, fallbackHotels: ['โรงแรมโนโวเทล กรุงเทพ ฟิวเจอร์พาร์ค รังสิต', 'โรงแรมเอเชีย แอร์พอร์ต', 'โรงแรมทินิดี โฮเต็ล บางกอก กอล์ฟ คลับ', 'โรงแรมปทุมธานี เพลส'] },
  { province: 'นนทบุรี', hospital: 'โรงพยาบาลพระนั่งเกล้า', lat: 13.8621, lng: 100.4832, fallbackHotels: ['โรงแรมริชมอนด์ สไตลิช คอนเวนชั่น', 'โรงแรมแกรนด์ ริชมอนด์', 'โรงแรมอัณณา-นาวา ปากเกร็ด', 'โรงแรมเวสต์เกต เรสซิเดนซ์'] },
  { province: 'สมุทรปราการ', hospital: 'โรงพยาบาลสมุทรปราการ', lat: 13.5991, lng: 100.5998, fallbackHotels: ['โรงแรมโนโวเทล สุวรรณภูมิ', 'โรงแรมเมอเวนพิค สุขุมวิท 15', 'โรงแรมบลูฮิปโป', 'โรงแรมริมขอบฟ้า'] },
  { province: 'สมุทรสาคร', hospital: 'โรงพยาบาลสมุทรสาคร', lat: 13.5475, lng: 100.2744, fallbackHotels: ['โรงแรมแกรนด์ อินเตอร์ โฮเทล', 'โรงแรมเซ็นทรัล เพลส มหาชัย', 'โรงแรมท่าจีน ริเวอร์ไซด์', 'โรงแรมอารยารีสอร์ท'] },
  { province: 'สมุทรสงคราม', hospital: 'โรงพยาบาลสมเด็จพระพุทธเลิศหล้า', lat: 13.4098, lng: 100.0023, fallbackHotels: ['โรงแรมโคโค่ วิว', 'โรงแรมริเวอร์ตัน อัมพวา', 'โรงแรมชูชัยบุรี ศรีอัมพวา', 'โรงแรมบ้านอัมพวา'] },
  { province: 'นครปฐม', hospital: 'โรงพยาบาลนครปฐม', lat: 13.8199, lng: 100.0622, fallbackHotels: ['โรงแรมไมด้า แกรนด์ ทวารวดี นครปฐม', 'โรงแรมริเวอร์ นครปฐม', 'โรงแรมเทรนด์ นครปฐม', 'โรงแรมเวล นครปฐม'] },
  { province: 'สุพรรณบุรี', hospital: 'โรงพยาบาลเจ้าพระยายมราช', lat: 14.4745, lng: 100.1177, fallbackHotels: ['โรงแรมสองพันบุรี', 'โรงแรมวาสิฏฐี ซิตี้', 'โรงแรมศรีอู่ทอง แกรนด์', 'โรงแรมเลิศธานี'] },
  { province: 'กาญจนบุรี', hospital: 'โรงพยาบาลพหลพลพยุหเสนา', lat: 14.0228, lng: 99.5328, fallbackHotels: ['โรงแรมเฟลิกซ์ ริเวอร์แคว รีสอร์ท', 'โรงแรมเทวมันตร์ทรา รีสอร์ท', 'โรงแรมพีลูส กาญจนบุรี', 'โรงแรมกนกกาญจน์'] },
  { province: 'ราชบุรี', hospital: 'โรงพยาบาลราชบุรี', lat: 13.5283, lng: 99.8134, fallbackHotels: ['โรงแรมเวสเทิร์น แกรนด์ ราชบุรี', 'โรงแรมราชาบุระ ราชบุรี', 'โรงแรมแฮปปี้ โฮม', 'โรงแรมนำสิน'] },
  { province: 'เพชรบุรี', hospital: 'โรงพยาบาลพระจอมเกล้า จังหวัดเพชรบุรี', lat: 13.1119, lng: 99.9391, fallbackHotels: ['โรงแรมรอยัล ไดมอนด์ เพชรบุรี', 'โรงแรมซัน โฮเทล เพชรบุรี', 'โรงแรมรีเจ้นท์ ชะอำ', 'โรงแรมบ้านนันทวัน'] },
  { province: 'ประจวบคีรีขันธ์', hospital: 'โรงพยาบาลประจวบคีรีขันธ์', lat: 11.8124, lng: 99.7973, fallbackHotels: ['โรงแรมประจวบแกรนด์', 'โรงแรมหาดทอง', 'โรงแรมแอทที บูติค', 'โรงแรมอ่าวน้อย เบย์วิว'] },
  { province: 'ชลบุรี', hospital: 'โรงพยาบาลชลบุรี', lat: 13.3611, lng: 100.9847, fallbackHotels: ['โรงแรมรัตนชล', 'โรงแรมบางแสน เฮอริเทจ', 'โรงแรมเดอะ ไทด์ รีสอร์ท', 'โรงแรมเจ พาร์ค ชลบุรี'] },
  { province: 'ระยอง', hospital: 'โรงพยาบาลระยอง', lat: 12.6814, lng: 101.2816, fallbackHotels: ['โรงแรมสตาร์ คอนเวนชั่น ระยอง', 'โรงแรมโนโวเทล ระยอง สตาร์', 'โรงแรมคามิโอ แกรนด์ ระยอง', 'โรงแรมโกลเด้น ซิตี้ ระยอง'] },
  { province: 'จันทบุรี', hospital: 'โรงพยาบาลพระปกเกล้า จันทบุรี', lat: 12.6113, lng: 102.1039, fallbackHotels: ['โรงแรมเคพี แกรนด์ จันทบุรี', 'โรงแรมมณีจันท์ รีสอร์ท', 'โรงแรมบลู แรบบิท', 'โรงแรมนิว แทรเวิล ลอดจ์'] },
  { province: 'ตราด', hospital: 'โรงพยาบาลตราด', lat: 12.2428, lng: 102.5175, fallbackHotels: ['โรงแรมตราด ซิตี้', 'โรงแรมบ้านปู รีสอร์ท ตราด', 'โรงแรมเอวาด้า', 'โรงแรมโรงไม้ ตราด'] },
  { province: 'ฉะเชิงเทรา', hospital: 'โรงพยาบาลพุทธโสธร', lat: 13.6904, lng: 101.0780, fallbackHotels: ['โรงแรมซันธารา เวลเนส รีสอร์ท', 'โรงแรมแกรนด์ รอยัล พลาซ่า', 'โรงแรมเจเค ลิฟวิ่ง', 'โรงแรมสกายวิว'] },
  { province: 'ปราจีนบุรี', hospital: 'โรงพยาบาลเจ้าพระยาอภัยภูเบศร', lat: 14.0509, lng: 101.3716, fallbackHotels: ['โรงแรมทวาราวดี รีสอร์ท', 'โรงแรมแคนทารี 304', 'โรงแรมไอแอม ปราจีนบุรี', 'โรงแรมบ้านสวน'] },
  { province: 'นครนายก', hospital: 'โรงพยาบาลนครนายก', lat: 14.2069, lng: 101.2131, fallbackHotels: ['โรงแรมสีดารีสอร์ท', 'โรงแรมรอยัล ฮิลล์ กอล์ฟ รีสอร์ท', 'โรงแรมจันทรา รีสอร์ท', 'โรงแรมอิงธาร รีสอร์ท'] },
  { province: 'สระแก้ว', hospital: 'โรงพยาบาลสมเด็จพระยุพราชสระแก้ว', lat: 13.8240, lng: 102.0646, fallbackHotels: ['โรงแรมริเวอร์ รีสอร์ท แอนด์ สปา', 'โรงแรมฮ็อป อินน์ สระแก้ว', 'โรงแรมอินโดจีน', 'โรงแรมอรัญ เมอร์เมด'] },
  { province: 'ชุมพร', hospital: 'โรงพยาบาลชุมพรเขตรอุดมศักดิ์', lat: 10.4930, lng: 99.1800, fallbackHotels: ['โรงแรมนานาบุรี ชุมพร', 'โรงแรมลอฟท์ มาเนีย บูติค', 'โรงแรมชุมพร พาเลซ', 'โรงแรมแกรนด์ ปา ชุมพร'] },
  { province: 'ระนอง', hospital: 'โรงพยาบาลระนอง', lat: 9.9529, lng: 98.6085, fallbackHotels: ['โรงแรมทินิดี โฮเต็ล แอท ระนอง', 'โรงแรมเฮอริเทจ แกรนด์ ระนอง', 'โรงแรมน้ำใสเขาสวย', 'โรงแรมระนอง การ์เด้น'] },
  { province: 'สุราษฎร์ธานี', hospital: 'โรงพยาบาลสุราษฎร์ธานี', lat: 9.1382, lng: 99.3217, fallbackHotels: ['โรงแรมไดมอนด์ พลาซ่า สุราษฎร์ธานี', 'โรงแรมวังใต้', 'โรงแรมบรรจงบุรี', 'โรงแรมเอส.22'] },
  { province: 'พังงา', hospital: 'โรงพยาบาลพังงา', lat: 8.4501, lng: 98.5255, fallbackHotels: ['โรงแรมเลอ เอราวัณ พังงา', 'โรงแรมพังงา เบย์ รีสอร์ท', 'โรงแรมภูงา', 'โรงแรมรติมา'] },
  { province: 'ภูเก็ต', hospital: 'โรงพยาบาลวชิระภูเก็ต', lat: 7.8906, lng: 98.3820, fallbackHotels: ['โรงแรมรอยัล ภูเก็ต ซิตี้', 'โรงแรมโนโวเทล ภูเก็ต โภคีธรา', 'โรงแรมเพิร์ล ภูเก็ต', 'โรงแรมเดอะ พาโก้ ดีไซน์'] },
  { province: 'กระบี่', hospital: 'โรงพยาบาลกระบี่', lat: 8.0863, lng: 98.9063, fallbackHotels: ['โรงแรมมาริไทม์ ปาร์ค แอนด์ สปา', 'โรงแรมกระบี่ ฟรอนท์ เบย์', 'โรงแรมกระบี่ รอยัล', 'โรงแรมสยาม บูติค'] },
  { province: 'นครศรีธรรมราช', hospital: 'โรงพยาบาลมหาราชนครศรีธรรมราช', lat: 8.4304, lng: 99.9631, fallbackHotels: ['โรงแรมทวิน โลตัส นครศรีธรรมราช', 'โรงแรมแกรนด์ ฟอร์จูน นครศรีธรรมราช', 'โรงแรมราวดี', 'โรงแรมเดอะ ทีค'] },
  { province: 'ตรัง', hospital: 'โรงพยาบาลตรัง', lat: 7.5594, lng: 99.6110, fallbackHotels: ['โรงแรมเรือรัษฎา ตรัง', 'โรงแรมธรรมรินทร์ ธนา', 'โรงแรมเมซอง เดอ เชียร์', 'โรงแรมอีโค อินน์ ตรัง'] },
  { province: 'พัทลุง', hospital: 'โรงพยาบาลพัทลุง', lat: 7.6167, lng: 100.0740, fallbackHotels: ['โรงแรมชัยคณาธานี', 'โรงแรมศิวา รอยัล พัทลุง', 'โรงแรมเมอร์ริเดียน พัทลุง', 'โรงแรมโฮม อินน์'] },
  { province: 'สตูล', hospital: 'โรงพยาบาลสตูล', lat: 6.6238, lng: 100.0674, fallbackHotels: ['โรงแรมสินเกียรติ บุรี', 'โรงแรมเดอะ กลีม รีสอร์ท', 'โรงแรมสตูลธานี', 'โรงแรมพินนาเคิล วังใหม่'] },
  { province: 'สงขลา', hospital: 'โรงพยาบาลหาดใหญ่', lat: 7.0086, lng: 100.4747, fallbackHotels: ['โรงแรมเซ็นทารา หาดใหญ่', 'โรงแรมลี การ์เดนส์ พลาซ่า', 'โรงแรมคริสตัล หาดใหญ่', 'โรงแรมบีพี สมิหลา บีช'] },
  { province: 'ปัตตานี', hospital: 'โรงพยาบาลปัตตานี', lat: 6.8695, lng: 101.2505, fallbackHotels: ['โรงแรมซี.เอส. ปัตตานี', 'โรงแรมเซาท์เทิร์น วิว ปัตตานี', 'โรงแรมปาร์ค อินน์', 'โรงแรมไมอามี่ ปัตตานี'] },
  { province: 'ยะลา', hospital: 'โรงพยาบาลยะลา', lat: 6.5411, lng: 101.2804, fallbackHotels: ['โรงแรมปาร์ควิว ยะลา', 'โรงแรมยะลารามา', 'โรงแรมแกรนด์ พาเลซ ยะลา', 'โรงแรมเดอะ รูม'] },
  { province: 'นราธิวาส', hospital: 'โรงพยาบาลนราธิวาสราชนครินทร์', lat: 6.4255, lng: 101.8253, fallbackHotels: ['โรงแรมอิมพีเรียล นราธิวาส', 'โรงแรมตันหยง', 'โรงแรมนรา ไฮแลนด์', 'โรงแรมแกรนด์ การ์เด้น'] },
];
