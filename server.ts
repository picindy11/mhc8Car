import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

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

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  app.get('/api/ptt-fuel-prices', async (req, res) => {
    const forceRefresh = req.query.refresh === '1' || req.query.refresh === 'true';
    const data = await fetchPttFuelPrices(forceRefresh);
    res.setHeader('Cache-Control', 'no-store');
    res.json(data);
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
