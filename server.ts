import crypto from 'crypto';
import express from 'express';
import { GoogleGenAI } from '@google/genai';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type UserRole = 'super_admin' | 'vehicle_admin' | 'driver' | 'user';
type DriverType = 'main' | 'reserve' | 'none';

interface UserPermissions {
  dispatch: boolean;
  approve: boolean;
  reports: boolean;
  staff: boolean;
  announcement: boolean;
  drive: boolean;
}

interface SessionClaims {
  id: string;
  username: string;
  displayName: string;
  role: UserRole;
  driverType: DriverType;
  permissions: UserPermissions;
  iat: number;
  exp: number;
}

const SESSION_SIGNING_KEY = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

function normalizeRole(raw: unknown): UserRole {
  if (raw === 'super_admin' || raw === 'vehicle_admin' || raw === 'driver' || raw === 'user') {
    return raw;
  }
  return 'user';
}

function getDefaultPermissionsForRole(role: UserRole): UserPermissions {
  if (role === 'super_admin') {
    return { dispatch: true, approve: true, reports: true, staff: true, announcement: true, drive: false };
  }
  if (role === 'vehicle_admin') {
    return { dispatch: true, approve: true, reports: true, staff: true, announcement: true, drive: false };
  }
  if (role === 'driver') {
    return { dispatch: false, approve: false, reports: false, staff: false, announcement: false, drive: true };
  }
  return { dispatch: false, approve: false, reports: false, staff: false, announcement: false, drive: false };
}

function normalizePermissions(role: UserRole, rawPerms: unknown): UserPermissions {
  const defaults = getDefaultPermissionsForRole(role);
  if (role === 'super_admin') {
    return { ...defaults };
  }
  if (!rawPerms || typeof rawPerms !== 'object') {
    return defaults;
  }
  const src = rawPerms as Record<string, unknown>;
  return {
    dispatch: typeof src.dispatch === 'boolean' ? src.dispatch : defaults.dispatch,
    approve: typeof src.approve === 'boolean' ? src.approve : defaults.approve,
    reports: typeof src.reports === 'boolean' ? src.reports : defaults.reports,
    staff: typeof src.staff === 'boolean' ? src.staff : defaults.staff,
    announcement: typeof src.announcement === 'boolean' ? src.announcement : defaults.announcement,
    drive: typeof src.drive === 'boolean' ? src.drive : defaults.drive,
  };
}

function stripThaiPrefix(fullName: string): string {
  return String(fullName || '')
    .replace(/^(นางสาว|นาง|นาย|ดร\.|พญ\.|นพ\.|ว่าที่ร้อยตรี)\s*/g, '')
    .trim();
}

function signSessionToken(claims: SessionClaims): string {
  const payloadB64 = Buffer.from(JSON.stringify(claims), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SIGNING_KEY).update(payloadB64).digest('base64url');
  return `${payloadB64}.${sig}`;
}

function verifySessionToken(authHeader: unknown): SessionClaims | null {
  if (typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice(7).trim();
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return null;
  const payloadB64 = token.slice(0, dotIdx);
  const sigB64 = token.slice(dotIdx + 1);
  if (!payloadB64 || !sigB64) return null;

  const expectedSig = crypto.createHmac('sha256', SESSION_SIGNING_KEY).update(payloadB64).digest('base64url');
  const sigBuf = Buffer.from(sigB64, 'utf8');
  const expBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as SessionClaims;
    if (!parsed || typeof parsed.exp !== 'number' || Date.now() > parsed.exp) {
      return null;
    }
    const role = normalizeRole(parsed.role);
    return {
      ...parsed,
      role,
      permissions: normalizePermissions(role, parsed.permissions),
    };
  } catch {
    return null;
  }
}

export interface PttFuelPriceItem {
  name: string;
  category: string;
  price: number;
  unit: string;
}

export interface PttFuelPricePayload {
  brand: string;
  sourceUrl: string;
  updatedLabel: string;
  fetchedAt: string;
  isFallback: boolean;
  items: PttFuelPriceItem[];
}

const KAPOOK_GASPRICE_URL = 'https://gasprice.kapook.com/';
const CACHE_TTL_MS = 15 * 60 * 1000;
const FORCE_REFRESH_COOLDOWN_MS = 10 * 1000;

let cachedPayload: PttFuelPricePayload | null = null;
let cachedAtMs = 0;

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/<!--[\s\S]*?-->/g, '')
    .trim();
}

function parseKapookPttHtml(html: string): PttFuelPricePayload {
  const h2UpdatedMatch = html.match(/<h2[^>]*>\s*อัปเดตราคาน้ำมันล่าสุด([\s\S]*?)<\/h2>/i);
  const updatedLabel = h2UpdatedMatch
    ? decodeHtmlEntities(h2UpdatedMatch[1].replace(/<[^>]+>/g, ''))
    : 'วันนี้';

  const startIdx = html.indexOf('id="brand-ptt"');
  if (startIdx === -1) {
    throw new Error('PTT section not found in upstream page');
  }
  const endIdx = html.indexOf('</section>', startIdx);
  const pttSection = endIdx > startIdx ? html.slice(startIdx, endIdx) : html.slice(startIdx, startIdx + 12000);

  const items: PttFuelPriceItem[] = [];
  const liRegex = /<li>([\s\S]*?)<\/li>/g;
  let match: RegExpExecArray | null;

  while ((match = liRegex.exec(pttSection)) !== null) {
    const block = match[1];
    const pMatches = Array.from(block.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)).map((m) =>
      decodeHtmlEntities(m[1].replace(/<[^>]+>/g, ''))
    );
    const spanMatch = block.match(/<span[^>]*>([\s\S]*?)<\/span>/);
    const category = spanMatch ? decodeHtmlEntities(spanMatch[1].replace(/<[^>]+>/g, '')) : '';

    if (pMatches.length >= 2) {
      const name = pMatches[0];
      const priceNum = parseFloat(pMatches[1].replace(/,/g, ''));
      const unit = pMatches[2] || 'บาท/ลิตร';
      if (name && Number.isFinite(priceNum) && priceNum > 0) {
        items.push({
          name,
          category,
          price: priceNum,
          unit,
        });
      }
    }
  }

  if (items.length === 0) {
    throw new Error('No PTT fuel items parsed');
  }

  return {
    brand: 'ปตท. (PTT)',
    sourceUrl: 'https://gasprice.kapook.com/#brand-ptt',
    updatedLabel,
    fetchedAt: new Date().toISOString(),
    isFallback: false,
    items,
  };
}

async function fetchPttFuelPrices(forceRefresh = false): Promise<PttFuelPricePayload> {
  const now = Date.now();
  if (cachedPayload) {
    const age = now - cachedAtMs;
    if (!forceRefresh && age < CACHE_TTL_MS) {
      return cachedPayload;
    }
    if (forceRefresh && age < FORCE_REFRESH_COOLDOWN_MS) {
      return cachedPayload;
    }
  }

  try {
    const response = await fetch(KAPOOK_GASPRICE_URL, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; MHC8VehicleSystem/1.0)',
        Accept: 'text/html,application/xhtml+xml',
      },
      signal: AbortSignal.timeout(8000),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const html = await response.text();
    const parsed = parseKapookPttHtml(html);
    cachedPayload = parsed;
    cachedAtMs = now;
    return parsed;
  } catch (error) {
    console.error('PTT fuel price fetch error:', error);
    if (cachedPayload) {
      return {
        ...cachedPayload,
        isFallback: true,
      };
    }
    return {
      brand: 'ปตท. (PTT)',
      sourceUrl: 'https://gasprice.kapook.com/#brand-ptt',
      updatedLabel: 'ข้อมูลสำรองล่าสุด',
      fetchedAt: new Date().toISOString(),
      isFallback: true,
      items: [
        { name: 'ดีเซล B7', category: 'ดีเซล', price: 38.64, unit: 'บาท/ลิตร' },
        { name: 'ดีเซลพรีเมียม', category: 'พรีเมียม', price: 49.05, unit: 'บาท/ลิตร' },
        { name: 'ดีเซล B20', category: 'ดีเซล', price: 32.20, unit: 'บาท/ลิตร' },
        { name: 'แก๊สโซฮอล์ 95', category: 'แก๊สโซฮอล์', price: 38.19, unit: 'บาท/ลิตร' },
        { name: 'แก๊สโซฮอล์ 91', category: 'แก๊สโซฮอล์', price: 37.82, unit: 'บาท/ลิตร' },
        { name: 'แก๊สโซฮอล์ E20', category: 'แก๊สโซฮอล์', price: 29.60, unit: 'บาท/ลิตร' },
        { name: 'แก๊สโซฮอล์ E85', category: 'แก๊สโซฮอล์', price: 31.38, unit: 'บาท/ลิตร' },
        { name: 'เบนซิน 95', category: 'เบนซิน', price: 47.68, unit: 'บาท/ลิตร' },
        { name: 'แก๊สโซฮอล์ 95 พรีเมียม', category: 'พรีเมียม', price: 47.05, unit: 'บาท/ลิตร' },
        { name: 'แก๊สโซฮอล์ 99 พรีเมียม', category: 'พรีเมียม', price: 49.05, unit: 'บาท/ลิตร' },
        { name: 'แก๊ส NGV', category: 'NGV', price: 21.00, unit: 'บาท/กก.' },
      ],
    };
  }
}

const THAI_MONTHS_SERVER = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม',
];

let geminiClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = String(process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  if (!geminiClient) {
    geminiClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' }, timeout: 15000 },
    });
  }
  return geminiClient;
}

function getBangkokTodayIso(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Bangkok',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function formatDualDateLabel(isoDateStr: string): string {
  const clean = String(isoDateStr || '').split('T')[0].trim();
  const match = clean.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return clean;
  const yearAd = parseInt(match[1], 10);
  const monthIdx = Math.max(0, Math.min(11, parseInt(match[2], 10) - 1));
  const day = parseInt(match[3], 10);
  const yearBe = yearAd > 2400 ? yearAd : yearAd + 543;
  return `${day} ${THAI_MONTHS_SERVER[monthIdx]} พ.ศ. ${yearBe} (${clean})`;
}

interface NewsRssItem {
  title: string;
  url: string;
  source: string;
  pubDate: string;
  category: 'traffic' | 'accident' | 'fuel';
}

function cleanRssText(raw: string): string {
  return decodeHtmlEntities(String(raw || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/<[^>]+>/g, ''))
    .replace(/\s+/g, ' ')
    .trim();
}

async function fetchGoogleNewsRss(
  query: string,
  category: NewsRssItem['category'],
  limit = 6
): Promise<NewsRssItem[]> {
  try {
    const url = `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=th&gl=TH&ceid=TH:th`;
    const resp = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; MHC8VehicleSystem/1.0)' },
      signal: AbortSignal.timeout(6000),
    });
    if (!resp.ok) return [];
    const xml = await resp.text();
    const items: NewsRssItem[] = [];
    const itemRegex = /<item>([\s\S]*?)<\/item>/g;
    let m: RegExpExecArray | null;
    while ((m = itemRegex.exec(xml)) !== null && items.length < limit) {
      const block = m[1];
      const title = cleanRssText(block.match(/<title>([\s\S]*?)<\/title>/)?.[1] || '');
      const link = cleanRssText(block.match(/<link>([\s\S]*?)<\/link>/)?.[1] || '');
      const pubDate = cleanRssText(block.match(/<pubDate>([\s\S]*?)<\/pubDate>/)?.[1] || '');
      const source = cleanRssText(block.match(/<source[^>]*>([\s\S]*?)<\/source>/)?.[1] || '');
      if (title && /^https?:\/\//i.test(link)) {
        items.push({ title, url: link, source, pubDate, category });
      }
    }
    return items;
  } catch (err) {
    console.warn(`RSS fetch warning (${category}):`, err instanceof Error ? err.message : err);
    return [];
  }
}

const THAI_PROVINCE_COORDS: Array<{ keywords: string[]; label: string; lat: number; lng: number }> = [
  { keywords: ['อุดรธานี', 'อุดร'], label: 'จ.อุดรธานี', lat: 17.4138, lng: 102.7872 },
  { keywords: ['หนองคาย'], label: 'จ.หนองคาย', lat: 17.8783, lng: 102.7413 },
  { keywords: ['เลย'], label: 'จ.เลย', lat: 17.486, lng: 101.7223 },
  { keywords: ['หนองบัวลำภู'], label: 'จ.หนองบัวลำภู', lat: 17.2218, lng: 102.426 },
  { keywords: ['บึงกาฬ'], label: 'จ.บึงกาฬ', lat: 18.3609, lng: 103.6464 },
  { keywords: ['สกลนคร'], label: 'จ.สกลนคร', lat: 17.1546, lng: 104.1348 },
  { keywords: ['นครพนม'], label: 'จ.นครพนม', lat: 17.392, lng: 104.7695 },
  { keywords: ['ขอนแก่น'], label: 'จ.ขอนแก่น', lat: 16.4322, lng: 102.8236 },
  { keywords: ['กาฬสินธุ์'], label: 'จ.กาฬสินธุ์', lat: 16.4314, lng: 103.5059 },
  { keywords: ['มหาสารคาม'], label: 'จ.มหาสารคาม', lat: 16.1851, lng: 103.3026 },
  { keywords: ['ร้อยเอ็ด'], label: 'จ.ร้อยเอ็ด', lat: 16.0538, lng: 103.652 },
  { keywords: ['มุกดาหาร'], label: 'จ.มุกดาหาร', lat: 16.5425, lng: 104.7209 },
  { keywords: ['นครราชสีมา', 'โคราช'], label: 'จ.นครราชสีมา', lat: 14.9799, lng: 102.0978 },
  { keywords: ['อุบลราชธานี', 'อุบล'], label: 'จ.อุบลราชธานี', lat: 15.2287, lng: 104.8564 },
  { keywords: ['บุรีรัมย์'], label: 'จ.บุรีรัมย์', lat: 14.993, lng: 103.1029 },
  { keywords: ['สุรินทร์'], label: 'จ.สุรินทร์', lat: 14.8829, lng: 103.4937 },
  { keywords: ['ศรีสะเกษ'], label: 'จ.ศรีสะเกษ', lat: 15.1186, lng: 104.322 },
  { keywords: ['ชัยภูมิ'], label: 'จ.ชัยภูมิ', lat: 15.8068, lng: 102.0315 },
  { keywords: ['กรุงเทพ', 'กทม', 'นนทบุรี', 'ปทุมธานี', 'กระทรวงสาธารณสุข'], label: 'กรุงเทพฯ/ปริมณฑล', lat: 13.8505, lng: 100.528 },
  { keywords: ['เชียงใหม่'], label: 'จ.เชียงใหม่', lat: 18.7883, lng: 98.9853 },
  { keywords: ['ชลบุรี', 'พัทยา', 'ระยอง'], label: 'ภาคตะวันออก', lat: 13.3611, lng: 100.9847 },
  { keywords: ['พิษณุโลก'], label: 'จ.พิษณุโลก', lat: 16.8211, lng: 100.2659 },
];

function describeWeatherCodeThai(code: number): string {
  if (code === 0) return 'ท้องฟ้าแจ่มใส';
  if (code === 1 || code === 2) return 'มีเมฆบางส่วน';
  if (code === 3) return 'เมฆมาก';
  if (code === 45 || code === 48) return 'มีหมอก/ทัศนวิสัยลดลง';
  if (code >= 51 && code <= 57) return 'ฝนปรอย/ละอองฝน';
  if (code >= 61 && code <= 67) return 'ฝนตก';
  if (code >= 80 && code <= 82) return 'ฝนฟ้าคะนอง/ฝนตกหนักเป็นแห่งๆ';
  if (code >= 95) return 'พายุฝนฟ้าคะนอง';
  return 'อากาศปกติ';
}

async function fetchSinglePointWeather(label: string, lat: number, lng: number): Promise<string> {
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,precipitation,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia%2FBangkok&forecast_days=3`;
    const resp = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!resp.ok) return '';
    const d = (await resp.json()) as {
      current?: { temperature_2m?: number; precipitation?: number; weather_code?: number; wind_speed_10m?: number };
      daily?: { temperature_2m_max?: number[]; temperature_2m_min?: number[]; precipitation_probability_max?: number[] };
    };
    const cur = d.current;
    if (!cur) return '';
    const desc = describeWeatherCodeThai(Number(cur.weather_code ?? 0));
    const tempNow = typeof cur.temperature_2m === 'number' ? `${cur.temperature_2m.toFixed(1)}°C` : '-';
    const tMax = typeof d.daily?.temperature_2m_max?.[0] === 'number' ? `${d.daily.temperature_2m_max[0].toFixed(0)}°C` : '-';
    const tMin = typeof d.daily?.temperature_2m_min?.[0] === 'number' ? `${d.daily.temperature_2m_min[0].toFixed(0)}°C` : '-';
    const rainProb = typeof d.daily?.precipitation_probability_max?.[0] === 'number' ? `${d.daily.precipitation_probability_max[0]}%` : '0%';
    const wind = typeof cur.wind_speed_10m === 'number' ? `${cur.wind_speed_10m.toFixed(0)} กม./ชม.` : '-';
    return `${label}: ${desc} อุณหภูมิ ${tempNow} (ต่ำสุด-สูงสุด ${tMin}–${tMax}) โอกาสฝน ${rainProb} ลม ${wind}`;
  } catch {
    return '';
  }
}

async function fetchRouteWeatherSummary(destination = ''): Promise<string> {
  const originCoord = THAI_PROVINCE_COORDS[0];
  const matchedDest = THAI_PROVINCE_COORDS.find((p) =>
    p.keywords.some((kw) => destination.includes(kw))
  );
  const promises = [fetchSinglePointWeather('ต้นทาง (จ.อุดรธานี)', originCoord.lat, originCoord.lng)];
  if (matchedDest && matchedDest.label !== originCoord.label) {
    promises.push(fetchSinglePointWeather(`ปลายทาง (${matchedDest.label})`, matchedDest.lat, matchedDest.lng));
  }
  const results = (await Promise.all(promises)).filter(Boolean);
  return results.join('\n');
}

interface ParsedDriverAdvisory {
  riskLevel: 'ปกติ' | 'ควรระวัง' | 'แจ้งเตือนสำคัญ';
  routeCorridor: string;
  trafficClosures: string;
  accidentsHazards: string;
  fuelNewsSummary: string;
  floodWeather: string;
  driverTips: string;
  rawText: string;
}

function extractTaggedBlock(raw: string, tag: string, nextTags: string[]): string {
  const escapedNext = nextTags.map((t) => `\\[${t}\\]`).join('|');
  const pattern = escapedNext
    ? new RegExp(`\\[${tag}\\]\\s*:?\\s*([\\s\\S]*?)(?=${escapedNext}|$)`, 'i')
    : new RegExp(`\\[${tag}\\]\\s*:?\\s*([\\s\\S]*)$`, 'i');
  const m = raw.match(pattern);
  return m ? m[1].trim() : '';
}

function parseDriverAdvisoryResponse(rawText: string): ParsedDriverAdvisory {
  const tags = [
    'RISK_LEVEL',
    'ROUTE_CORRIDOR',
    'TRAFFIC_CLOSURES',
    'ACCIDENTS_HAZARDS',
    'FUEL_NEWS',
    'FLOOD_WEATHER',
    'DRIVER_TIPS',
  ];

  const riskRaw = extractTaggedBlock(rawText, tags[0], tags.slice(1));
  let riskLevel: ParsedDriverAdvisory['riskLevel'] = 'ปกติ';
  if (riskRaw.includes('แจ้งเตือนสำคัญ')) {
    riskLevel = 'แจ้งเตือนสำคัญ';
  } else if (riskRaw.includes('ควรระวัง')) {
    riskLevel = 'ควรระวัง';
  }

  return {
    riskLevel,
    routeCorridor: extractTaggedBlock(rawText, tags[1], tags.slice(2)),
    trafficClosures: extractTaggedBlock(rawText, tags[2], tags.slice(3)),
    accidentsHazards: extractTaggedBlock(rawText, tags[3], tags.slice(4)),
    fuelNewsSummary: extractTaggedBlock(rawText, tags[4], tags.slice(5)),
    floodWeather: extractTaggedBlock(rawText, tags[5], tags.slice(6)),
    driverTips: extractTaggedBlock(rawText, tags[6], []),
    rawText: rawText.trim(),
  };
}

function formatPttSummaryLine(ptt: PttFuelPricePayload): string {
  const pickNames = ['ดีเซล B7', 'ดีเซลพรีเมียม', 'แก๊สโซฮอล์ 95', 'แก๊สโซฮอล์ 91', 'แก๊สโซฮอล์ E20'];
  const picked = pickNames
    .map((n) => ptt.items.find((it) => it.name === n))
    .filter((it): it is PttFuelPriceItem => Boolean(it));
  if (picked.length === 0) return '';
  return picked.map((it) => `${it.name} ${it.price.toFixed(2)} บ./ล.`).join(' | ');
}

function buildAdvisoryFromLiveFeedsOnly(params: {
  destination: string;
  trafficNews: NewsRssItem[];
  accidentNews: NewsRssItem[];
  fuelNews: NewsRssItem[];
  ptt: PttFuelPricePayload;
  weatherSummary: string;
}): ParsedDriverAdvisory {
  const { destination, trafficNews, accidentNews, fuelNews, ptt, weatherSummary } = params;
  const pttLine = formatPttSummaryLine(ptt);
  const trafficLines =
    trafficNews.length > 0
      ? trafficNews.slice(0, 4).map((n) => `• ${n.title}`).join('\n')
      : 'ไม่พบข่าวปิดถนนหรือเหตุจราจรผิดปกติจากแหล่งข่าวล่าสุดในขณะนี้';
  const accidentLines =
    accidentNews.length > 0
      ? accidentNews.slice(0, 4).map((n) => `• ${n.title}`).join('\n')
      : 'ยังไม่มีรายงานอุบัติเหตุรุนแรงบนเส้นทางหลักในฟีดข่าวล่าสุด';
  const fuelLines = [
    pttLine ? `ราคา ปตท. ปัจจุบัน (${ptt.updatedLabel}): ${pttLine}` : '',
    ...fuelNews.slice(0, 3).map((n) => `• ${n.title}`),
  ]
    .filter(Boolean)
    .join('\n');

  const hasUrgent = [...trafficNews, ...accidentNews].some((n) =>
    /ปิดถนน|พลิกคว่ำ|ขวางทุกช่องทาง|น้ำท่วม|รถชน|ติดขัดหนัก|เลี่ยงเส้นทาง/.test(n.title)
  );

  return {
    riskLevel: hasUrgent ? 'ควรระวัง' : 'ปกติ',
    routeCorridor: `พื้นที่ตรวจสอบ: ${destination} (ศูนย์สุขภาพจิตที่ 8 จ.อุดรธานี)`,
    trafficClosures: trafficLines,
    accidentsHazards: accidentLines,
    fuelNewsSummary: fuelLines || 'ตรวจสอบราคาน้ำมัน ปตท. ล่าสุดได้ในแท็บคำนวณน้ำมัน',
    floodWeather: weatherSummary || 'ไม่สามารถเชื่อมต่อข้อมูลสภาพอากาศได้ในขณะนี้',
    driverTips:
      '• ตรวจสอบระดับน้ำมันเชื้อเพลิง (ดีเซล B7) ลมยาง และเบรกก่อนออกปฏิบัติงาน\n' +
      '• เผื่อเวลาเดินทางและติดตามจุดซ่อมสร้างทางหรือทางเบี่ยงบนทางหลวงหมายเลข 2, 22, 201 และ 24',
    rawText: `${trafficLines}\n\n${accidentLines}\n\n${fuelLines}`,
  };
}

interface DailyBriefingCacheEntry {
  dateKey: string;
  fetchedAtMs: number;
  payload: Record<string, unknown>;
}

const DAILY_BRIEFING_TTL_MS = 15 * 60 * 1000;
let dailyBriefingCache: DailyBriefingCacheEntry | null = null;

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  app.post('/api/auth/session', (req, res) => {
    const body = req.body || {};
    const id = String(body.id || '').trim().slice(0, 128);
    const username = String(body.username || '').trim().slice(0, 64);
    const displayName = String(body.displayName || '').trim().slice(0, 200);
    if (!id || !username || !displayName) {
      res.status(400).json({ error: 'Invalid session payload' });
      return;
    }
    const role = normalizeRole(body.role);
    const driverType: DriverType =
      body.driverType === 'main' || body.driverType === 'reserve' ? body.driverType : role === 'driver' ? 'main' : 'none';
    const permissions = normalizePermissions(role, body.permissions);
    const now = Date.now();
    const claims: SessionClaims = {
      id,
      username,
      displayName,
      role,
      driverType,
      permissions,
      iat: now,
      exp: now + SESSION_TTL_MS,
    };
    const token = signSessionToken(claims);
    res.setHeader('Cache-Control', 'no-store');
    res.json({ token, session: claims });
  });

  app.get('/api/auth/session', (req, res) => {
    const claims = verifySessionToken(req.headers.authorization);
    res.setHeader('Cache-Control', 'no-store');
    if (!claims) {
      res.status(401).json({ authenticated: false });
      return;
    }
    res.json({ authenticated: true, session: claims });
  });

  app.post('/api/rbac/authorize', (req, res) => {
    const claims = verifySessionToken(req.headers.authorization);
    res.setHeader('Cache-Control', 'no-store');
    if (!claims) {
      res.status(401).json({ allowed: false, reason: 'กรุณาเข้าสู่ระบบก่อนดำเนินการ' });
      return;
    }

    const body = req.body || {};
    const action = String(body.action || '').trim();
    const targetRequester = String(body.targetRequester || '').trim();
    const targetDriver = String(body.targetDriver || '').trim();
    const bookingStatus = String(body.bookingStatus || 'pending').trim();
    const isSameRequester = Boolean(
      targetRequester && stripThaiPrefix(targetRequester) === stripThaiPrefix(claims.displayName)
    );
    const isAssignedDriver = Boolean(
      targetDriver && stripThaiPrefix(targetDriver) === stripThaiPrefix(claims.displayName)
    );
    const isSuper = claims.role === 'super_admin';
    const isSupervisor = isSuper || claims.role === 'vehicle_admin';
    const p = claims.permissions;

    let allowed = false;
    let effectiveStatus: string | undefined;
    let reason = 'สิทธิ์ของคุณไม่รองรับการดำเนินการนี้';

    switch (action) {
      case 'booking.create':
        allowed = true;
        effectiveStatus = isSupervisor ? undefined : 'pending';
        break;
      case 'booking.createForOther':
        allowed = isSupervisor || p.dispatch;
        break;
      case 'booking.edit':
        allowed = isSupervisor || p.dispatch || (isSameRequester && bookingStatus === 'pending');
        if (!allowed && isSameRequester && bookingStatus !== 'pending') {
          reason = 'ไม่สามารถแก้ไขคำขอที่จัดรถหรืออนุมัติแล้วได้';
        }
        break;
      case 'booking.delete':
        allowed = isSupervisor || p.dispatch || (isSameRequester && bookingStatus === 'pending');
        if (!allowed && isSameRequester && bookingStatus !== 'pending') {
          reason = 'ไม่สามารถยกเลิกคำขอที่จัดรถหรืออนุมัติแล้วได้';
        }
        break;
      case 'booking.dispatch':
        allowed = isSuper || p.dispatch;
        effectiveStatus = 'pending_director';
        break;
      case 'booking.approve':
      case 'booking.reject':
        allowed = isSuper || p.approve;
        effectiveStatus = action === 'booking.approve' ? 'approved' : 'rejected';
        break;
      case 'booking.closeTrip':
        allowed = isSuper || p.dispatch || p.reports || ((claims.role === 'driver' || p.drive) && isAssignedDriver);
        effectiveStatus = 'completed';
        break;
      case 'myJobs.view':
        allowed = isSuper || isSupervisor || claims.role === 'driver' || p.drive;
        break;
      case 'announcement.edit':
        allowed = isSuper || p.announcement;
        break;
      case 'report.form3':
        allowed =
          isSupervisor ||
          p.reports ||
          isSameRequester ||
          ((claims.role === 'driver' || p.drive) && isAssignedDriver);
        break;
      case 'report.logbook':
      case 'report.form4':
        allowed = isSuper || p.reports || claims.role === 'driver' || p.drive;
        break;
      case 'report.annual':
        allowed = isSuper || p.reports;
        break;
      case 'staff.manage':
      case 'officials.manage':
        allowed = isSuper || p.staff;
        break;
      case 'telegram.manage':
      case 'users.manage':
        allowed = isSuper;
        reason = 'เฉพาะ Super Admin เท่านั้นที่สามารถเข้าถึงเมนูนี้ได้';
        break;
      default:
        allowed = false;
    }

    if (!allowed) {
      res.status(403).json({ allowed: false, reason, role: claims.role });
      return;
    }

    res.json({
      allowed: true,
      role: claims.role,
      permissions: claims.permissions,
      effectiveStatus,
    });
  });

  app.get('/api/ptt-fuel-prices', async (req, res) => {
    const forceRefresh = req.query.refresh === '1' || req.query.refresh === 'true';
    const data = await fetchPttFuelPrices(forceRefresh);
    res.setHeader('Cache-Control', 'no-store');
    res.json(data);
  });

  app.get('/api/driver-daily-briefing', async (req, res) => {
    const claims = verifySessionToken(req.headers.authorization);
    res.setHeader('Cache-Control', 'no-store');
    if (!claims) {
      res.status(401).json({ error: 'กรุณาเข้าสู่ระบบก่อนดูรายงานเหตุการณ์ประจำวันค่ะ' });
      return;
    }

    const isAllowed =
      claims.role === 'super_admin' ||
      claims.role === 'vehicle_admin' ||
      claims.role === 'driver' ||
      claims.permissions.drive;
    if (!isAllowed) {
      res.status(403).json({ error: 'ฟีเจอร์รายงานเหตุการณ์นี้สงวนสิทธิ์สำหรับพนักงานขับรถและเจ้าหน้าที่งานยานพาหนะค่ะ' });
      return;
    }

    const forceRefresh = req.query.refresh === '1' || req.query.refresh === 'true';
    const todayIso = getBangkokTodayIso();
    const nowMs = Date.now();
    if (
      !forceRefresh &&
      dailyBriefingCache &&
      dailyBriefingCache.dateKey === todayIso &&
      nowMs - dailyBriefingCache.fetchedAtMs < DAILY_BRIEFING_TTL_MS
    ) {
      res.json(dailyBriefingCache.payload);
      return;
    }

    const [trafficNews, accidentNews, fuelNews, ptt, weatherSummary] = await Promise.all([
      fetchGoogleNewsRss('(จราจร OR ปิดถนน OR ซ่อมถนน OR น้ำท่วม) (อุดรธานี OR หนองคาย OR เลย OR ขอนแก่น OR สกลนคร OR นครพนม OR อีสาน OR ทางหลวง)', 'traffic', 6),
      fetchGoogleNewsRss('(อุบัติเหตุ OR รถชน OR พลิกคว่ำ) (ทางหลวง OR อีสาน OR อุดรธานี OR ขอนแก่น OR หนองคาย OR เลย)', 'accident', 5),
      fetchGoogleNewsRss('(ราคาน้ำมัน OR ปตท OR บางจาก) (ขึ้น OR ลง OR ปรับราคา OR วันนี้ OR พรุ่งนี้)', 'fuel', 5),
      fetchPttFuelPrices(forceRefresh),
      fetchRouteWeatherSummary('อุดรธานี ขอนแก่น หนองคาย เลย'),
    ]);

    const pttLine = formatPttSummaryLine(ptt);
    const todayLabel = formatDualDateLabel(todayIso);
    const allNews = [...trafficNews, ...accidentNews, ...fuelNews];
    const citations = allNews.slice(0, 12).map((n) => ({
      url: n.url,
      title: n.title,
      source: n.source,
      category: n.category,
      pubDate: n.pubDate,
    }));

    const ai = getGeminiClient();
    let parsed: ParsedDriverAdvisory | null = null;
    let aiEnhanced = false;

    if (ai) {
      const promptInput =
        `สรุปรายงานสถานการณ์ประจำวันสำหรับพนักงานขับรถ ศูนย์สุขภาพจิตที่ 8 อุดรธานี\n` +
        `วันที่รายงาน: ${todayLabel}\n\n` +
        `[ข้อมูลสภาพอากาศจริง Open-Meteo]\n${weatherSummary || 'ไม่มีข้อมูล'}\n\n` +
        `[ราคาน้ำมัน ปตท. ปัจจุบัน (${ptt.updatedLabel})]\n${pttLine || 'ไม่มีข้อมูล'}\n\n` +
        `[หัวข้อข่าวจราจร / ทางปิด / น้ำท่วมล่าสุด]\n` +
        (trafficNews.length > 0 ? trafficNews.map((n, i) => `${i + 1}. ${n.title} (${n.pubDate})`).join('\n') : 'ไม่พบข่าวล่าสุด') +
        `\n\n[หัวข้อข่าวอุบัติเหตุล่าสุด]\n` +
        (accidentNews.length > 0 ? accidentNews.map((n, i) => `${i + 1}. ${n.title} (${n.pubDate})`).join('\n') : 'ไม่พบข่าวล่าสุด') +
        `\n\n[หัวข้อข่าวราคาน้ำมันขึ้น-ลงล่าสุด]\n` +
        (fuelNews.length > 0 ? fuelNews.map((n, i) => `${i + 1}. ${n.title} (${n.pubDate})`).join('\n') : 'ไม่พบข่าวล่าสุด') +
        `\n\nกรุณาสรุปเป็นภาษาไทยที่กระชับ อ่านง่าย จากข้อมูลจริงด้านบนเท่านั้น (ห้ามแต่งเหตุการณ์เพิ่ม) โดยใช้หัวข้อแท็กต่อไปนี้ครบทุกข้อ:\n` +
        `[RISK_LEVEL]: เลือก 1 คำจาก ปกติ | ควรระวัง | แจ้งเตือนสำคัญ\n` +
        `[ROUTE_CORRIDOR]: สรุปภาพรวมสถานการณ์เดินรถพื้นที่ จ.อุดรธานี และเขตสุขภาพที่ 8 วันนี้สั้นๆ 1-2 ประโยค\n` +
        `[TRAFFIC_CLOSURES]: สรุปสภาพจราจร งานซ่อมสร้างถนน ทางปิด/เบี่ยงจราจรที่พบในข่าววันนี้\n` +
        `[ACCIDENTS_HAZARDS]: สรุปเหตุการณ์อุบัติเหตุและจุดเฝ้าระวังที่พบในข่าววันนี้\n` +
        `[FUEL_NEWS]: สรุปข่าวราคาน้ำมันขึ้นหรือลง (เบนซิน/ดีเซล) และระบุราคาน้ำมัน ปตท. วันนี้ให้คนขับทราบ\n` +
        `[FLOOD_WEATHER]: สรุปสภาพอากาศ อุณหภูมิ โอกาสฝน และสถานการณ์น้ำท่วมวันนี้\n` +
        `[DRIVER_TIPS]: ข้อแนะนำสั้นๆ 2-3 ข้อสำหรับการออกปฏิบัติงานวันนี้`;

      try {
        const interaction = await ai.interactions.create({
          model: 'gemini-3.5-flash-lite',
          system_instruction:
            'คุณคือผู้ช่วยสรุปข่าวการเดินทางสำหรับพนักงานขับรถราชการ ศูนย์สุขภาพจิตที่ 8 อุดรธานี ' +
            'สรุปเฉพาะข้อเท็จจริงจากข้อมูลข่าวจริง สภาพอากาศ และราคาน้ำมันที่ให้ไว้ ห้ามสมมติเหตุการณ์เพิ่มเติม',
          input: promptInput,
          store: false,
        });
        const outputText = String(interaction.output_text || '').trim();
        if (outputText) {
          parsed = parseDriverAdvisoryResponse(outputText);
          aiEnhanced = true;
        }
      } catch (aiErr) {
        console.warn('Daily briefing Gemini fallback to direct live feeds:', aiErr instanceof Error ? aiErr.message : aiErr);
      }
    }

    if (!parsed) {
      if (allNews.length === 0 && !weatherSummary && !pttLine) {
        res.status(502).json({ error: 'ไม่สามารถดึงข้อมูลข่าวสารจราจร อากาศ และราคาน้ำมันวันนี้ได้ในขณะนี้ค่ะ' });
        return;
      }
      parsed = buildAdvisoryFromLiveFeedsOnly({
        destination: 'จ.อุดรธานี และพื้นที่เขตสุขภาพที่ 8 / ทางหลวงสายหลัก',
        trafficNews,
        accidentNews,
        fuelNews,
        ptt,
        weatherSummary,
      });
    }

    const dieselB7 = ptt.items.find((i) => i.name === 'ดีเซล B7');
    const gas95 = ptt.items.find((i) => i.name === 'แก๊สโซฮอล์ 95');

    const payload = {
      mode: 'daily',
      destination: 'จ.อุดรธานี และเขตสุขภาพที่ 8 (รายงานประจำวันนี้)',
      startDate: todayIso,
      endDate: todayIso,
      dateRangeLabel: todayLabel,
      checkedAt: new Date().toISOString(),
      aiEnhanced,
      weatherSummary,
      pttHighlights: {
        updatedLabel: ptt.updatedLabel,
        dieselB7: dieselB7 ? dieselB7.price : null,
        gasohol95: gas95 ? gas95.price : null,
      },
      ...parsed,
      citations,
    };

    dailyBriefingCache = {
      dateKey: todayIso,
      fetchedAtMs: nowMs,
      payload,
    };

    res.json(payload);
  });

  app.post('/api/driver-advisory', async (req, res) => {
    const claims = verifySessionToken(req.headers.authorization);
    res.setHeader('Cache-Control', 'no-store');
    if (!claims) {
      res.status(401).json({ error: 'กรุณาเข้าสู่ระบบก่อนใช้งานระบบแนะนำเส้นทางสำหรับพนักงานขับรถค่ะ' });
      return;
    }

    const isAllowed =
      claims.role === 'super_admin' ||
      claims.role === 'vehicle_admin' ||
      claims.role === 'driver' ||
      claims.permissions.drive;
    if (!isAllowed) {
      res.status(403).json({ error: 'ฟีเจอร์ไกด์แนะนำเส้นทางนี้สงวนสิทธิ์สำหรับพนักงานขับรถและเจ้าหน้าที่งานยานพาหนะค่ะ' });
      return;
    }

    const body = req.body || {};
    const destination = String(body.destination || '').trim().slice(0, 250);
    const startDate = String(body.startDate || '').trim().slice(0, 32);
    const endDate = String(body.endDate || startDate).trim().slice(0, 32);
    const purpose = String(body.purpose || '').trim().slice(0, 200);
    const vehicle = String(body.vehicle || '').trim().slice(0, 120);

    if (destination.length < 2) {
      res.status(400).json({ error: 'กรุณาระบุสถานที่ปลายทางให้ชัดเจนอย่างน้อย 2 ตัวอักษรค่ะ' });
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate)) {
      res.status(400).json({ error: 'กรุณาระบุวันที่เดินทางในรูปแบบที่ถูกต้อง (YYYY-MM-DD) ค่ะ' });
      return;
    }

    const matchedProv = THAI_PROVINCE_COORDS.find((p) => p.keywords.some((kw) => destination.includes(kw)));
    const searchLocKeyword = matchedProv ? matchedProv.keywords[0] : destination.split(/\s+/)[0] || destination;

    const [destTrafficNews, fallbackRegionNews, accidentNews, fuelNews, ptt, weatherSummary] = await Promise.all([
      fetchGoogleNewsRss(`"${searchLocKeyword}" (จราจร OR ปิดถนน OR ซ่อมถนน OR อุบัติเหตุ OR น้ำท่วม)`, 'traffic', 5),
      fetchGoogleNewsRss('(จราจร OR ปิดถนน OR ทางหลวง) (อุดรธานี OR หนองคาย OR เลย OR ขอนแก่น OR สกลนคร OR อีสาน)', 'traffic', 4),
      fetchGoogleNewsRss(`("${searchLocKeyword}" OR อีสาน OR ทางหลวง) (อุบัติเหตุ OR รถชน OR พลิกคว่ำ)`, 'accident', 4),
      fetchGoogleNewsRss('(ราคาน้ำมัน OR ปตท OR บางจาก) (ขึ้น OR ลง OR วันนี้ OR พรุ่งนี้)', 'fuel', 3),
      fetchPttFuelPrices(false),
      fetchRouteWeatherSummary(destination),
    ]);

    const combinedTrafficMap = new Map<string, NewsRssItem>();
    [...destTrafficNews, ...fallbackRegionNews].forEach((n) => {
      if (!combinedTrafficMap.has(n.url)) combinedTrafficMap.set(n.url, n);
    });
    const trafficNews = Array.from(combinedTrafficMap.values()).slice(0, 6);
    const allNews = [...trafficNews, ...accidentNews, ...fuelNews];
    const citations = allNews.slice(0, 10).map((n) => ({
      url: n.url,
      title: n.title,
      source: n.source,
      category: n.category,
      pubDate: n.pubDate,
    }));

    const startLabel = formatDualDateLabel(startDate);
    const endLabel = endDate && endDate !== startDate ? formatDualDateLabel(endDate) : '';
    const dateRangeLabel = endLabel ? `${startLabel} ถึง ${endLabel}` : startLabel;
    const todayIso = getBangkokTodayIso();
    const pttLine = formatPttSummaryLine(ptt);

    const ai = getGeminiClient();
    let parsed: ParsedDriverAdvisory | null = null;
    let aiEnhanced = false;

    if (ai) {
      const promptInput =
        `ข้อมูลทริปเดินทางไปราชการ:\n` +
        `- ต้นทาง: ศูนย์สุขภาพจิตที่ 8 จังหวัดอุดรธานี\n` +
        `- ปลายทาง: ${destination}\n` +
        `- วันที่เดินทางของทริป: ${dateRangeLabel} (วันที่ตรวจสอบวันนี้: ${formatDualDateLabel(todayIso)})\n` +
        (vehicle ? `- รถยนต์ราชการ: ${vehicle}\n` : '') +
        (purpose ? `- ภารกิจ: ${purpose}\n` : '') +
        `\n[สภาพอากาศจริง Open-Meteo]\n${weatherSummary || 'ไม่มีข้อมูล'}\n\n` +
        `[ราคาน้ำมัน ปตท. ล่าสุด (${ptt.updatedLabel})]\n${pttLine || 'ไม่มีข้อมูล'}\n\n` +
        `[ข่าวจราจร/ทางปิด/เหตุการณ์ที่ค้นพบ]\n` +
        (trafficNews.length > 0 ? trafficNews.map((n, i) => `${i + 1}. ${n.title} (${n.pubDate})`).join('\n') : 'ไม่พบข่าวปิดทางเฉพาะจุดในฟีดข่าวล่าสุด') +
        `\n\n[ข่าวอุบัติเหตุที่ค้นพบ]\n` +
        (accidentNews.length > 0 ? accidentNews.map((n, i) => `${i + 1}. ${n.title} (${n.pubDate})`).join('\n') : 'ไม่พบข่าวอุบัติเหตุเฉพาะจุดในฟีดข่าวล่าสุด') +
        `\n\n[ข่าวราคาน้ำมันขึ้น-ลง]\n` +
        (fuelNews.length > 0 ? fuelNews.map((n, i) => `${i + 1}. ${n.title} (${n.pubDate})`).join('\n') : 'ไม่พบข่าวปรับราคาเพิ่มเติม') +
        `\n\nโปรดสรุปคำแนะนำเป็นภาษาไทยสำหรับพนักงานขับรถโดยอ้างอิงเฉพาะข้อมูลจริงข้างต้นและความรู้ทางหลวงไทยสายหลัก (เช่น ทล.2 มิตรภาพ, ทล.22, ทล.201, ทล.210, ทล.24) ห้ามแต่งเหตุการณ์ปลอม โดยใช้แท็กต่อไปนี้ครบทุกข้อ:\n` +
        `[RISK_LEVEL]: เลือก 1 คำจาก ปกติ | ควรระวัง | แจ้งเตือนสำคัญ\n` +
        `[ROUTE_CORRIDOR]: เส้นทางหลวงหลักจาก จ.อุดรธานี ไป ${destination} และระยะเวลาเดินทางโดยประมาณ\n` +
        `[TRAFFIC_CLOSURES]: สรุปข่าวจราจร ทางปิด ซ่อมถนน หรือจุดรถหนาแน่นจากข่าวที่พบ (หากไม่พบเหตุปิดทางบนเส้นทางนี้ ให้ระบุชัดเจนว่าไม่พบรายงานปิดทางในข่าวล่าสุด)\n` +
        `[ACCIDENTS_HAZARDS]: สรุปข่าวอุบัติเหตุและจุดเสี่ยงบนเส้นทาง\n` +
        `[FUEL_NEWS]: สรุปข่าวราคาน้ำมันขึ้น-ลง และราคา ปตท. ดีเซล B7 ล่าสุด\n` +
        `[FLOOD_WEATHER]: สรุปสภาพอากาศต้นทาง–ปลายทางและสถานการณ์น้ำท่วม\n` +
        `[DRIVER_TIPS]: ข้อแนะนำเชิงปฏิบัติ 3 ข้อสำหรับพนักงานขับรถ`;

      try {
        const interaction = await ai.interactions.create({
          model: 'gemini-3.5-flash-lite',
          system_instruction:
            'คุณคือผู้ช่วยวางแผนการเดินทางและศูนย์ข้อมูลความปลอดภัยทางถนนสำหรับพนักงานขับรถราชการ ศูนย์สุขภาพจิตที่ 8 อุดรธานี ' +
            'สรุปจากข้อมูลข่าวจริง สภาพอากาศ และราคาน้ำมันที่ได้รับ ห้ามแต่งหรือสมมติเหตุการณ์ที่ไม่พบในข่าว',
          input: promptInput,
          store: false,
        });

        const outputText = String(interaction.output_text || '').trim();
        if (outputText) {
          parsed = parseDriverAdvisoryResponse(outputText);
          aiEnhanced = true;
        }
      } catch (aiErr) {
        console.warn('Driver advisory Gemini fallback to direct live feeds:', aiErr instanceof Error ? aiErr.message : aiErr);
      }
    }

    if (!parsed) {
      if (allNews.length === 0 && !weatherSummary && !pttLine) {
        res.status(502).json({
          error: 'ไม่สามารถค้นหาข้อมูลเส้นทางและเหตุการณ์ล่าสุดได้ในขณะนี้ กรุณาลองใหม่อีกครั้งค่ะ',
        });
        return;
      }
      parsed = buildAdvisoryFromLiveFeedsOnly({
        destination,
        trafficNews,
        accidentNews,
        fuelNews,
        ptt,
        weatherSummary,
      });
    }

    const dieselB7 = ptt.items.find((i) => i.name === 'ดีเซล B7');
    const gas95 = ptt.items.find((i) => i.name === 'แก๊สโซฮอล์ 95');

    res.json({
      mode: 'route',
      destination,
      startDate,
      endDate,
      dateRangeLabel,
      checkedAt: new Date().toISOString(),
      aiEnhanced,
      weatherSummary,
      pttHighlights: {
        updatedLabel: ptt.updatedLabel,
        dieselB7: dieselB7 ? dieselB7.price : null,
        gasohol95: gas95 ? gas95.price : null,
      },
      ...parsed,
      citations,
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`MHC8 Vehicle System server listening on http://0.0.0.0:${port}`);
  });
}

void startServer();
