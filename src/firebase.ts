import { initializeApp } from 'firebase/app';
import {
  browserLocalPersistence,
  getAuth,
  GoogleAuthProvider,
  indexedDBLocalPersistence,
  onAuthStateChanged,
  setPersistence,
  signInAnonymously,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Unsubscribe,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import {
  ActivityLogEntry,
  AnnualSummaryRecord,
  AppState,
  BookingRecord,
  Form4Record,
  LogbookHeaderSettings,
  OfficialInfo,
  StaffMember,
  UserAccount,
  VehicleLogEntry,
} from './legacy/data/constants';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
void setPersistence(auth, indexedDBLocalPersistence)
  .catch(() => setPersistence(auth, browserLocalPersistence))
  .catch(() => {});
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
    return false;
  }
}

void testConnection();

export function toSafeFirestoreId(rawId: string, prefix = 'doc'): string {
  const mapped = String(rawId || '')
    .trim()
    .replace(/งบไปราชการ/g, 'trip')
    .replace(/งบโครงการ/g, 'project')
    .replace(/งบประมาณ/g, 'budget')
    .replace(/[^a-zA-Z0-9_\-]/g, '_');
  const cleaned = mapped.replace(/^_+|_+$/g, '').slice(0, 120);
  return cleaned.length > 0 ? cleaned : `${prefix}_${Date.now()}`;
}

function clampStr(val: unknown, maxLen: number): string {
  return String(val ?? '').slice(0, maxLen);
}

function clampNum(val: unknown, min = 0, max = 5000000): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, n));
}

export function normalizeLogbookKey(rawKey: string): string {
  return toSafeFirestoreId(rawKey, 'loghdr');
}

export async function signInCloudGoogle(): Promise<User | null> {
  const cred = await signInWithPopup(auth, googleProvider);
  return cred.user;
}

export async function signOutCloudGoogle(): Promise<void> {
  await signOut(auth);
}

export type CloudSyncStatus = 'connecting' | 'connected' | 'disconnected';

export interface CloudSyncCallbacks {
  onAuthChanged: (user: User | null) => void;
  onSyncStatusChanged?: (status: CloudSyncStatus, detail?: string, isAnonymous?: boolean) => void;
  onSyncError: (message: string, rawErr?: unknown) => void;
  onBookingsSnapshot: (items: BookingRecord[]) => void;
  onVehicleLogsSnapshot: (items: VehicleLogEntry[]) => void;
  onLogbookSettingsSnapshot: (items: Record<string, LogbookHeaderSettings>) => void;
  onForm4RecordsSnapshot: (items: Record<string, Form4Record>) => void;
  onAnnualSummariesSnapshot: (items: Record<string, AnnualSummaryRecord>) => void;
  onStaffDirectorySnapshot: (items: StaffMember[]) => void;
  onStaffAccountsSnapshot: (items: UserAccount[]) => void;
  onAuthorizedOfficialsSnapshot: (items: OfficialInfo[]) => void;
  onAnnouncementSnapshot: (ann: AppState['announcement']) => void;
  onTelegramSnapshot: (tg: AppState['telegram']) => void;
  onActivityLogsSnapshot?: (items: ActivityLogEntry[]) => void;
  getSeedSnapshot: () => {
    userAccounts: UserAccount[];
    staffDirectory: StaffMember[];
    authorizedOfficials: OfficialInfo[];
    bookings: BookingRecord[];
    vehicleLogs: VehicleLogEntry[];
    logbookSettings: Record<string, LogbookHeaderSettings>;
    form4Records: Record<string, Form4Record>;
    annualSummaries: Record<string, AnnualSummaryRecord>;
    announcement: AppState['announcement'];
    telegram: AppState['telegram'];
  };
}

let activeUnsubs: Unsubscribe[] = [];

export function stopCloudListeners(): void {
  activeUnsubs.forEach((unsub) => {
    try {
      unsub();
    } catch {
      // ignore cleanup error
    }
  });
  activeUnsubs = [];
}

function stripFirestoreMeta<T extends Record<string, any>>(data: T): T {
  const copy = { ...data };
  delete copy.orgCode;
  delete copy.updatedByUid;
  return copy;
}

async function seedInitialCloudDataIfNeeded(callbacks: CloudSyncCallbacks): Promise<void> {
  const uid = getCloudSyncUid();
  if (!uid) return;

  const seedRef = doc(db, 'appConfig', 'seedMeta');
  let seedExists = false;
  try {
    const snap = await getDoc(seedRef);
    seedExists = snap.exists();
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, 'appConfig/seedMeta');
  }

  if (seedExists) return;

  const seed = callbacks.getSeedSnapshot();
  const writes: Promise<void>[] = [];

  seed.staffDirectory.slice(0, 50).forEach((st) => {
    writes.push(writeStaffMemberDoc(st));
  });
  seed.userAccounts.slice(0, 50).forEach((acc) => {
    writes.push(writeStaffAccountDoc(acc));
  });
  seed.authorizedOfficials.slice(0, 30).forEach((off) => {
    writes.push(writeOfficialDoc(off));
  });
  seed.bookings.slice(0, 50).forEach((b) => {
    writes.push(writeBookingDoc(b));
  });
  seed.vehicleLogs.slice(0, 50).forEach((lg) => {
    writes.push(writeVehicleLogDoc(lg));
  });
  Object.values(seed.logbookSettings || {}).slice(0, 30).forEach((hdr) => {
    writes.push(writeLogbookSettingDoc(hdr));
  });
  Object.values(seed.form4Records || {}).slice(0, 30).forEach((f4) => {
    writes.push(writeForm4RecordDoc(f4));
  });
  Object.values(seed.annualSummaries || {}).slice(0, 20).forEach((annSum) => {
    writes.push(writeAnnualSummaryDoc(annSum));
  });
  writes.push(writeAnnouncementDoc(seed.announcement));
  writes.push(writeTelegramDoc(seed.telegram));

  const results = await Promise.allSettled(writes);
  const failedWrites = results.filter((r): r is PromiseRejectedResult => r.status === 'rejected');
  if (failedWrites.length > 0) {
    console.warn(`Initial cloud seed had ${failedWrites.length} partial write warning(s):`, failedWrites[0].reason);
  }

  try {
    await setDoc(seedRef, {
      orgCode: 'mhc8',
      id: 'seedMeta',
      seeded: true,
      updatedByUid: uid,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'appConfig/seedMeta');
  }
}

export function startCloudAuthAndRealtimeSync(callbacks: CloudSyncCallbacks): () => void {
  let authEpoch = 0;
  let attemptedAnonSignIn = false;

  const unsubAuth = onAuthStateChanged(auth, async (user) => {
    const myEpoch = ++authEpoch;
    stopCloudListeners();

    if (!user) {
      if (!attemptedAnonSignIn) {
        attemptedAnonSignIn = true;
        callbacks.onSyncStatusChanged?.('connecting', 'กำลังเชื่อมต่ออัตโนมัติ...', true);
        try {
          await signInAnonymously(auth);
          return;
        } catch (anonErr) {
          console.info('Automatic anonymous cloud sign-in not enabled; falling back to Google login.', anonErr);
        }
      }
      if (myEpoch !== authEpoch) return;
      callbacks.onAuthChanged(null);
      callbacks.onSyncStatusChanged?.('disconnected', '', false);
      return;
    }

    const sessionLabel = user.isAnonymous
      ? 'ซิงก์อัตโนมัติทุกเครื่อง'
      : user.email || 'Google Account';
    callbacks.onAuthChanged(user);
    callbacks.onSyncStatusChanged?.('connecting', sessionLabel, user.isAnonymous);

    try {
      await seedInitialCloudDataIfNeeded(callbacks);
    } catch (err) {
      console.warn('Initial cloud data check/seed failed; continuing with realtime listeners:', err);
    }

    if (myEpoch !== authEpoch) return;

    let primarySyncConfirmed = false;

    const listenCollection = (
      colName: string,
      maxDocs: number,
      onData: (docs: Record<string, any>[]) => void,
      isPrimary = false
    ) => {
      const q = query(collection(db, colName), where('orgCode', '==', 'mhc8'), limit(maxDocs));
      const unsub = onSnapshot(
        q,
        (snapshot) => {
          if (myEpoch !== authEpoch) return;
          const items = snapshot.docs.map((d) => stripFirestoreMeta(d.data()));
          if (isPrimary && !primarySyncConfirmed) {
            primarySyncConfirmed = true;
            callbacks.onSyncStatusChanged?.('connected', sessionLabel, user.isAnonymous);
          }
          onData(items);
        },
        (error) => {
          if (myEpoch !== authEpoch) return;
          callbacks.onSyncStatusChanged?.('disconnected', 'sync_error', user.isAnonymous);
          callbacks.onSyncError(`ซิงก์ข้อมูล ${colName} ไม่สำเร็จ`, error);
          handleFirestoreError(error, OperationType.LIST, colName);
        }
      );
      activeUnsubs.push(unsub);
    };

    listenCollection(
      'bookings',
      300,
      (items) => {
        const sorted = [...items].sort((a, b) => {
          const ta = new Date(a.createdAt || a.startDate || 0).getTime() || 0;
          const tb = new Date(b.createdAt || b.startDate || 0).getTime() || 0;
          return ta - tb;
        });
        callbacks.onBookingsSnapshot(sorted as BookingRecord[]);
      },
      true
    );

    listenCollection('vehicleLogs', 300, (items) => {
      const sorted = [...items].sort((a, b) => {
        const ta = new Date(a.createdAt || a.departDate || 0).getTime() || 0;
        const tb = new Date(b.createdAt || b.departDate || 0).getTime() || 0;
        return ta - tb;
      });
      callbacks.onVehicleLogsSnapshot(sorted as VehicleLogEntry[]);
    });

    listenCollection('logbookSettings', 120, (items) => {
      const map: Record<string, LogbookHeaderSettings> = {};
      items.forEach((it) => {
        if (it.id) map[it.id] = it as LogbookHeaderSettings;
      });
      callbacks.onLogbookSettingsSnapshot(map);
    });

    listenCollection('form4Records', 120, (items) => {
      const map: Record<string, Form4Record> = {};
      items.forEach((it) => {
        if (it.id) map[it.id] = it as Form4Record;
      });
      callbacks.onForm4RecordsSnapshot(map);
    });

    listenCollection('annualSummaries', 50, (items) => {
      const map: Record<string, AnnualSummaryRecord> = {};
      items.forEach((it) => {
        if (it.id) map[it.id] = it as AnnualSummaryRecord;
      });
      callbacks.onAnnualSummariesSnapshot(map);
    });

    listenCollection('staffDirectory', 150, (items) => {
      callbacks.onStaffDirectorySnapshot(items as StaffMember[]);
    });

    listenCollection('staffAccounts', 150, (items) => {
      callbacks.onStaffAccountsSnapshot(items as UserAccount[]);
    });

    listenCollection('authorizedOfficials', 50, (items) => {
      callbacks.onAuthorizedOfficialsSnapshot(items as OfficialInfo[]);
    });

    listenCollection('appConfig', 20, (items) => {
      items.forEach((it) => {
        if (it.id === 'announcement') {
          callbacks.onAnnouncementSnapshot({
            title: String(it.title || ''),
            body: String(it.body || ''),
            image: String(it.image || ''),
            active: Boolean(it.active),
            updatedBy: String(it.updatedBy || 'งานยานพาหนะ ศูนย์สุขภาพจิตที่ 8'),
            updatedAt: String(it.updatedAtStr || '-'),
            updatedTimestamp: Number(it.updatedTimestamp || 0),
          });
        } else if (it.id === 'telegram') {
          callbacks.onTelegramSnapshot({
            botToken: String(it.botToken || ''),
            chatIds: String(it.chatIds || ''),
            enabled: Boolean(it.enabled),
            notifyOnRequest: it.notifyOnRequest !== false,
            notifyOnApprove: it.notifyOnApprove !== false,
          });
        }
      });
    });

    listenCollection('activityLogs', 120, (items) => {
      const sorted = [...items].sort((a, b) => {
        const ta = new Date(a.createdAt || 0).getTime() || 0;
        const tb = new Date(b.createdAt || 0).getTime() || 0;
        return tb - ta;
      });
      callbacks.onActivityLogsSnapshot?.(sorted as ActivityLogEntry[]);
    });
  });

  return () => {
    authEpoch += 1;
    unsubAuth();
    stopCloudListeners();
  };
}

export function getCloudSyncUid(): string | null {
  return auth.currentUser?.uid || null;
}

function requireCloudSyncUid(): string {
  const uid = getCloudSyncUid();
  if (!uid) {
    throw new Error('NOT_AUTHENTICATED');
  }
  return uid;
}

export async function writeBookingDoc(b: BookingRecord): Promise<void> {
  const uid = requireCloudSyncUid();
  const safeId = toSafeFirestoreId(b.id, 'bk');
  const validStatus = ['pending', 'pending_director', 'approved', 'completed', 'rejected'].includes(b.status)
    ? b.status
    : 'pending';
  const payload = {
    orgCode: 'mhc8',
    id: safeId,
    requester: clampStr(b.requester || '-', 200),
    position: clampStr(b.position || '', 200),
    location: clampStr(b.location || '-', 500),
    purpose: clampStr(b.purpose || '-', 1000),
    passengers: clampNum(b.passengers, 1, 200),
    startDate: clampStr(b.startDate || '', 32),
    startTime: clampStr(b.startTime || '08:30', 16),
    endDate: clampStr(b.endDate || b.startDate || '', 32),
    endTime: clampStr(b.endTime || '16:30', 16),
    phone: clampStr(b.phone || '', 64),
    vehicle: clampStr(b.vehicle || '', 200),
    driver: clampStr(b.driver || '', 200),
    status: validStatus,
    distance: clampNum(b.distance, 0, 500000),
    fuelCost: clampNum(b.fuelCost, 0, 5000000),
    hotel: clampStr(b.hotel || '', 500),
    dispatchedBy: clampStr(b.dispatchedBy || '', 200),
    dispatchedAt: clampStr(b.dispatchedAt || '', 64),
    approvedBy: clampStr(b.approvedBy || '', 200),
    actingDirector: Boolean(b.actingDirector),
    approvedAt: clampStr(b.approvedAt || '', 64),
    closedBy: clampStr(b.closedBy || '', 200),
    closedAt: clampStr(b.closedAt || '', 64),
    rejectionReason: clampStr(b.rejectionReason || '', 1000),
    isConflictConfirmed: Boolean(b.isConflictConfirmed),
    conflictNote: clampStr(b.conflictNote || '', 1000),
    createdAt: clampStr(b.createdAt || new Date().toISOString(), 64),
    updatedByUid: uid,
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'bookings', safeId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `bookings/${safeId}`);
  }
}

export async function deleteBookingDoc(id: string): Promise<void> {
  const uid = requireCloudSyncUid();
  const safeId = toSafeFirestoreId(id, 'bk');
  try {
    await deleteDoc(doc(db, 'bookings', safeId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `bookings/${safeId}`);
  }
}

export async function writeVehicleLogDoc(l: VehicleLogEntry): Promise<void> {
  const uid = requireCloudSyncUid();
  const safeId = toSafeFirestoreId(l.id, 'lg');
  const cleanBills = Array.isArray(l.bills)
    ? l.bills.slice(0, 30).map((item) => ({
        liters: clampNum(item.liters, 0, 100000),
        unitPrice: clampNum(item.unitPrice, 0, 10000),
        cost: clampNum(item.cost, 0, 5000000),
        receipt: clampStr(item.receipt || '', 120),
      }))
    : [];
  const payload = {
    orgCode: 'mhc8',
    id: safeId,
    bookingId: clampStr(l.bookingId || '', 128),
    vehicle: clampStr(l.vehicle || '', 200),
    driver: clampStr(l.driver || '', 200),
    requester: clampStr(l.requester || '', 200),
    destination: clampStr(l.destination || '', 500),
    purpose: clampStr(l.purpose || '', 1000),
    departDate: clampStr(l.departDate || '', 32),
    departTime: clampStr(l.departTime || '08:30', 16),
    returnDate: clampStr(l.returnDate || l.departDate || '', 32),
    returnTime: clampStr(l.returnTime || '16:30', 16),
    startMile: clampNum(l.startMile, 0, 10000000),
    endMile: clampNum(l.endMile, 0, 10000000),
    distance: clampNum(l.distance, 0, 500000),
    budgetCategory: clampStr(l.budgetCategory || '', 100),
    fuelType: clampStr(l.fuelType || '', 100),
    bills: cleanBills,
    fuelLiters: clampNum(l.fuelLiters, 0, 100000),
    fuelCost: clampNum(l.fuelCost, 0, 5000000),
    createdAt: clampStr(l.createdAt || new Date().toISOString(), 64),
    updatedByUid: uid,
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'vehicleLogs', safeId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `vehicleLogs/${safeId}`);
  }
}

export async function deleteVehicleLogDoc(id: string): Promise<void> {
  const uid = requireCloudSyncUid();
  const safeId = toSafeFirestoreId(id, 'lg');
  try {
    await deleteDoc(doc(db, 'vehicleLogs', safeId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `vehicleLogs/${safeId}`);
  }
}

export async function writeLogbookSettingDoc(s: LogbookHeaderSettings): Promise<void> {
  const uid = requireCloudSyncUid();
  const safeId = normalizeLogbookKey(s.id);
  const payload = {
    orgCode: 'mhc8',
    id: safeId,
    docNo: clampStr(s.docNo || '', 200),
    docDate: clampStr(s.docDate || '', 100),
    projectName: clampStr(s.projectName || '', 500),
    budgetLimit: clampStr(s.budgetLimit || '', 100),
    carriedForward: clampNum(s.carriedForward, 0, 50000000),
    recorderName: clampStr(s.recorderName || '', 200),
    recorderPos: clampStr(s.recorderPos || '', 200),
    reviewerName: clampStr(s.reviewerName || '', 200),
    reviewerPos: clampStr(s.reviewerPos || '', 200),
    printDate: clampStr(s.printDate || '', 100),
    updatedByUid: uid,
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'logbookSettings', safeId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `logbookSettings/${safeId}`);
  }
}

export async function writeForm4RecordDoc(r: Form4Record): Promise<void> {
  const uid = requireCloudSyncUid();
  const safeId = toSafeFirestoreId(r.id, 'f4');
  const cleanRows = Array.isArray(r.rows) ? r.rows.slice(0, 100) : [];
  const payload = {
    orgCode: 'mhc8',
    id: safeId,
    vehicleHeader: clampStr(r.vehicleHeader || '', 300),
    recorderName: clampStr(r.recorderName || '', 200),
    recorderPos: clampStr(r.recorderPos || '', 200),
    rows: cleanRows,
    updatedByUid: uid,
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'form4Records', safeId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `form4Records/${safeId}`);
  }
}

export async function writeAnnualSummaryDoc(a: AnnualSummaryRecord): Promise<void> {
  const uid = requireCloudSyncUid();
  const safeId = toSafeFirestoreId(a.id, 'ann');
  const payload = {
    orgCode: 'mhc8',
    id: safeId,
    fiscalYear: clampStr(a.fiscalYear || '', 16),
    remarks: clampStr(a.remarks || '', 4000),
    preparerName: clampStr(a.preparerName || '', 200),
    reviewerName: clampStr(a.reviewerName || '', 200),
    directorName: clampStr(a.directorName || '', 200),
    updatedByUid: uid,
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'annualSummaries', safeId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `annualSummaries/${safeId}`);
  }
}

export async function writeStaffMemberDoc(s: StaffMember): Promise<void> {
  const uid = requireCloudSyncUid();
  const safeId = toSafeFirestoreId(s.id, 'st');
  const payload = {
    orgCode: 'mhc8',
    id: safeId,
    name: clampStr(s.name || '-', 200),
    position: clampStr(s.position || '', 200),
    group: clampStr(s.group || '', 200),
    role: clampStr(s.role || 'user', 50),
    updatedByUid: uid,
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'staffDirectory', safeId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `staffDirectory/${safeId}`);
  }
}

export async function deleteStaffMemberDoc(id: string): Promise<void> {
  const uid = requireCloudSyncUid();
  const safeId = toSafeFirestoreId(id, 'st');
  try {
    await deleteDoc(doc(db, 'staffDirectory', safeId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `staffDirectory/${safeId}`);
  }
}

export async function writeStaffAccountDoc(u: UserAccount): Promise<void> {
  const uid = requireCloudSyncUid();
  const safeId = toSafeFirestoreId(u.id, 'usr');
  const validRole = ['super_admin', 'vehicle_admin', 'driver', 'user'].includes(u.role)
    ? u.role
    : 'user';
  const validDriverType =
    u.driverType === 'main' || u.driverType === 'reserve' || u.driverType === 'none'
      ? u.driverType
      : validRole === 'driver'
        ? 'main'
        : 'none';
  const rawPerms = u.permissions;
  const normalizedPerms = {
    dispatch: Boolean(rawPerms ? rawPerms.dispatch : validRole === 'super_admin' || validRole === 'vehicle_admin'),
    approve: Boolean(rawPerms ? rawPerms.approve : validRole === 'super_admin' || validRole === 'vehicle_admin'),
    reports: Boolean(rawPerms ? rawPerms.reports : validRole === 'super_admin' || validRole === 'vehicle_admin'),
    staff: Boolean(rawPerms ? rawPerms.staff : validRole === 'super_admin' || validRole === 'vehicle_admin'),
    announcement: Boolean(rawPerms ? rawPerms.announcement : validRole === 'super_admin' || validRole === 'vehicle_admin'),
    drive: Boolean(rawPerms ? rawPerms.drive : validRole === 'driver'),
  };
  const payload = {
    orgCode: 'mhc8',
    id: safeId,
    username: clampStr(u.username || safeId, 64),
    password: clampStr(u.password || 'mhc8', 128),
    displayName: clampStr(u.displayName || u.username, 200),
    position: clampStr(u.position || '', 200),
    role: validRole,
    driverType: validDriverType,
    roleCustomized: Boolean(u.roleCustomized),
    permissions: normalizedPerms,
    isSystemRoot: Boolean(u.isSystemRoot),
    updatedByUid: uid,
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'staffAccounts', safeId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `staffAccounts/${safeId}`);
  }
}

export async function deleteStaffAccountDoc(id: string): Promise<void> {
  const uid = requireCloudSyncUid();
  const safeId = toSafeFirestoreId(id, 'usr');
  try {
    await deleteDoc(doc(db, 'staffAccounts', safeId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `staffAccounts/${safeId}`);
  }
}

export async function writeOfficialDoc(off: OfficialInfo): Promise<void> {
  const uid = requireCloudSyncUid();
  const safeId = toSafeFirestoreId(off.id, 'off');
  const payload = {
    orgCode: 'mhc8',
    id: safeId,
    name: clampStr(off.name || '-', 200),
    position: clampStr(off.position || '-', 200),
    canActForDirector: Boolean(off.canActForDirector),
    isDefault: Boolean(off.isDefault),
    updatedByUid: uid,
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'authorizedOfficials', safeId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `authorizedOfficials/${safeId}`);
  }
}

export async function deleteOfficialDoc(id: string): Promise<void> {
  const uid = requireCloudSyncUid();
  const safeId = toSafeFirestoreId(id, 'off');
  try {
    await deleteDoc(doc(db, 'authorizedOfficials', safeId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `authorizedOfficials/${safeId}`);
  }
}

export async function writeAnnouncementDoc(ann: AppState['announcement']): Promise<void> {
  const uid = requireCloudSyncUid();
  const payload = {
    orgCode: 'mhc8',
    id: 'announcement',
    title: clampStr(ann.title || '', 500),
    body: clampStr(ann.body || '', 5000),
    image: clampStr(ann.image || '', 950000),
    active: Boolean(ann.active),
    updatedBy: clampStr(ann.updatedBy || 'งานยานพาหนะ ศูนย์สุขภาพจิตที่ 8', 200),
    updatedAtStr: clampStr(ann.updatedAt || '', 100),
    updatedTimestamp: clampNum(ann.updatedTimestamp || Date.now(), 0, 9999999999999),
    updatedByUid: uid,
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'appConfig', 'announcement'), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'appConfig/announcement');
  }
}

export async function writeTelegramDoc(tg: AppState['telegram']): Promise<void> {
  const uid = requireCloudSyncUid();
  const payload = {
    orgCode: 'mhc8',
    id: 'telegram',
    botToken: clampStr(tg.botToken || '', 300),
    chatIds: clampStr(tg.chatIds || '', 500),
    enabled: Boolean(tg.enabled),
    notifyOnRequest: tg.notifyOnRequest !== false,
    notifyOnApprove: tg.notifyOnApprove !== false,
    updatedByUid: uid,
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'appConfig', 'telegram'), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'appConfig/telegram');
  }
}

export async function writeActivityLogDoc(entry: ActivityLogEntry): Promise<void> {
  const uid = requireCloudSyncUid();
  const safeId = toSafeFirestoreId(entry.id, 'act');
  const validCategory = ['booking', 'approval', 'driver', 'system'].includes(entry.category)
    ? entry.category
    : 'system';
  const payload = {
    orgCode: 'mhc8',
    id: safeId,
    actorName: clampStr(entry.actorName || 'ผู้ใช้งานระบบ', 200),
    actorRole: clampStr(entry.actorRole || 'user', 50),
    category: validCategory,
    actionLabel: clampStr(entry.actionLabel || 'ทำรายการในระบบ', 200),
    detail: clampStr(entry.detail || '', 1000),
    targetId: clampStr(entry.targetId || '', 128),
    createdAt: clampStr(entry.createdAt || new Date().toISOString(), 64),
    updatedByUid: uid,
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'activityLogs', safeId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `activityLogs/${safeId}`);
  }
}
