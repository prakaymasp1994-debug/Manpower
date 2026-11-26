import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_INITIAL_HOST = 'script.google.com';
const ALLOWED_REDIRECT_HOSTS = new Set([
  'script.google.com',
  'script.googleusercontent.com',
]);
const MAX_REDIRECTS = 5;
const FETCH_TIMEOUT_MS = 15000;
const MAX_RESPONSE_BYTES = 5 * 1024 * 1024;

interface NormalizedEmployee {
  id: string;
  level: string;
  position: string;
  employeeId: string;
  name: string;
  department: string;
  section: string;
  channel: string;
  subChannel: string;
  affiliation: string;
}

function normalizeHeaderKey(key: string): string {
  return key
    .toLowerCase()
    .replace(/[\s_\-()]/g, '')
    .trim();
}

const FIELD_ALIASES: Record<keyof Omit<NormalizedEmployee, 'id'>, string[]> = {
  level: ['level', 'ระดับ', 'ระดับตำแหน่ง', 'lvl'],
  position: ['ตำแหน่ง', 'position', 'jobtitle', 'title', 'role'],
  employeeId: ['รหัสพนักงาน', 'รหัส', 'employeeid', 'empid', 'staffid', 'code', 'id'],
  name: ['รายชื่อพนักงาน', 'ชื่อนามสกุล', 'ชื่อพนักงาน', 'ชื่อสกุล', 'ชื่อ', 'name', 'fullname', 'employeename'],
  department: ['แผนก', 'department', 'dept'],
  section: ['ส่วนงาน', 'section', 'division', 'team', 'group'],
  channel: ['ช่องทางหลักchannel', 'ช่องทางหลัก', 'channel', 'mainchannel'],
  subChannel: ['ช่องทางย่อย', 'subchannel', 'sub'],
  affiliation: ['สังกัด', 'affiliation', 'company', 'branch', 'site', 'organization', 'org', 'vendor'],
};

function pickField(record: Record<string, unknown>, aliases: string[]): string {
  const entries = Object.entries(record);
  for (const alias of aliases) {
    for (const [k, v] of entries) {
      if (normalizeHeaderKey(k) === alias) {
        if (v === null || v === undefined) return '';
        return String(v).trim();
      }
    }
  }
  return '';
}

function extractRawRows(payload: unknown): Record<string, unknown>[] {
  if (Array.isArray(payload)) {
    if (payload.length > 0 && Array.isArray(payload[0])) {
      // 2D array: first row is headers
      const headers = (payload[0] as unknown[]).map((h) => String(h ?? '').trim());
      return payload.slice(1).map((row) => {
        const arr = Array.isArray(row) ? row : [];
        const obj: Record<string, unknown> = {};
        headers.forEach((header, idx) => {
          if (header) obj[header] = arr[idx] ?? '';
        });
        return obj;
      });
    }
    return payload.filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'));
  }

  if (payload && typeof payload === 'object') {
    const obj = payload as Record<string, unknown>;
    const candidateKeys = ['data', 'employees', 'rows', 'items', 'records', 'result', 'values'];
    for (const key of candidateKeys) {
      if (Array.isArray(obj[key])) {
        return extractRawRows(obj[key]);
      }
    }
  }

  return [];
}

function normalizeEmployees(payload: unknown): NormalizedEmployee[] {
  const rawRows = extractRawRows(payload);
  const employees: NormalizedEmployee[] = [];

  rawRows.forEach((row, index) => {
    const employeeId = pickField(row, FIELD_ALIASES.employeeId);
    const name = pickField(row, FIELD_ALIASES.name);
    const position = pickField(row, FIELD_ALIASES.position);
    const level = pickField(row, FIELD_ALIASES.level);
    const department = pickField(row, FIELD_ALIASES.department);
    const section = pickField(row, FIELD_ALIASES.section);
    const channel = pickField(row, FIELD_ALIASES.channel);
    const subChannel = pickField(row, FIELD_ALIASES.subChannel);
    const affiliation = pickField(row, FIELD_ALIASES.affiliation);

    // Skip completely empty rows
    if (!employeeId && !name && !position) {
      return;
    }

    const fallbackId = employeeId || `ROW-${String(index + 1).padStart(3, '0')}`;
    employees.push({
      id: `${fallbackId}-${index}`,
      level: level || '-',
      position: position || '-',
      employeeId: fallbackId,
      name: name || 'ไม่ระบุชื่อ',
      department: department || '-',
      section: section || '-',
      channel: channel || '-',
      subChannel: subChannel || '-',
      affiliation: affiliation || '-',
    });
  });

  return employees;
}

function validateAppsScriptUrl(rawUrl: string): URL {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error('รูปแบบ URL ไม่ถูกต้อง กรุณากรอก URL ของ Google Apps Script ให้ครบถ้วน');
  }

  if (parsed.protocol !== 'https:') {
    throw new Error('รองรับเฉพาะการเชื่อมต่อแบบ HTTPS เท่านั้น');
  }

  if (parsed.hostname.toLowerCase() !== ALLOWED_INITIAL_HOST) {
    throw new Error('URL ต้องเป็นโดเมน script.google.com ของ Google Apps Script เท่านั้น');
  }

  if (!parsed.pathname.startsWith('/macros/s/')) {
    throw new Error('URL ของ Google Apps Script Web App ต้องขึ้นต้นด้วย https://script.google.com/macros/s/...');
  }

  if (parsed.username || parsed.password) {
    throw new Error('รูปแบบ URL ไม่ปลอดภัย');
  }

  return parsed;
}

async function fetchAppsScriptSafely(targetUrl: URL): Promise<{ status: number; text: string; contentType: string }> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    let currentUrl = targetUrl.toString();

    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      const response = await fetch(currentUrl, {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          Accept: 'application/json, text/plain;q=0.9',
          'User-Agent': 'ATC-Manpower-Control-Tower/1.0',
        },
      });

      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get('location');
        if (!location) {
          throw new Error('Google Apps Script ส่ง redirect ที่ไม่สมบูรณ์');
        }
        const nextUrl = new URL(location, currentUrl);
        if (nextUrl.protocol !== 'https:' || !ALLOWED_REDIRECT_HOSTS.has(nextUrl.hostname.toLowerCase())) {
          throw new Error('ตรวจพบการเปลี่ยนเส้นทางไปยังโดเมนที่ไม่ได้รับอนุญาต');
        }
        currentUrl = nextUrl.toString();
        continue;
      }

      const contentLength = Number(response.headers.get('content-length') || '0');
      if (contentLength > MAX_RESPONSE_BYTES) {
        throw new Error('ขนาดข้อมูลจาก Google Sheet เกินขีดจำกัด (5MB)');
      }

      const buffer = await response.arrayBuffer();
      if (buffer.byteLength > MAX_RESPONSE_BYTES) {
        throw new Error('ขนาดข้อมูลจาก Google Sheet เกินขีดจำกัด (5MB)');
      }

      const text = new TextDecoder('utf-8').decode(buffer);
      return {
        status: response.status,
        text,
        contentType: response.headers.get('content-type') || '',
      };
    }

    throw new Error('มีการเปลี่ยนเส้นทาง (redirect) มากเกินไป');
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error('หมดเวลาการเชื่อมต่อกับ Google Apps Script (เกิน 15 วินาที)');
    }
    throw err;
  } finally {
    clearTimeout(timeout);
  }
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT || 3000);

  app.use(express.json({ limit: '256kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.post('/api/sync-sheet', async (req, res) => {
    try {
      const body = req.body as { scriptUrl?: unknown; secretKey?: unknown } | undefined;
      const rawUrl = typeof body?.scriptUrl === 'string' ? body.scriptUrl.trim() : '';
      const rawKey = typeof body?.secretKey === 'string' ? body.secretKey.trim() : '';

      if (!rawUrl || rawUrl.length > 2048) {
        res.status(400).json({ error: 'กรุณากรอก URL ของ Google Apps Script' });
        return;
      }

      if (rawKey.length > 512) {
        res.status(400).json({ error: 'Secret Key ยาวเกินกำหนด' });
        return;
      }

      const validatedUrl = validateAppsScriptUrl(rawUrl);

      if (rawKey) {
        validatedUrl.searchParams.set('key', rawKey);
      }

      const { status, text } = await fetchAppsScriptSafely(validatedUrl);

      if (status === 401 || status === 403) {
        res.status(401).json({
          error: 'ไม่ได้รับอนุญาตให้เข้าถึงข้อมูล กรุณาตรวจสอบ Secret Key หรือสิทธิ์การ Deploy Web App (Anyone)',
        });
        return;
      }

      if (status < 200 || status >= 300) {
        res.status(502).json({
          error: `Google Apps Script ตอบกลับด้วยรหัสสถานะ ${status}`,
        });
        return;
      }

      let parsedJson: unknown;
      try {
        parsedJson = JSON.parse(text);
      } catch {
        res.status(502).json({
          error:
            'ข้อมูลที่ได้รับไม่ใช่ JSON กรุณาตรวจสอบว่า Deploy Web App ตั้งค่า "Who has access" เป็น "Anyone" และคืนค่าแบบ ContentService JSON',
        });
        return;
      }

      if (parsedJson && typeof parsedJson === 'object' && !Array.isArray(parsedJson)) {
        const obj = parsedJson as Record<string, unknown>;
        if (typeof obj.error === 'string' && obj.error.trim()) {
          res.status(401).json({ error: `Apps Script แจ้งข้อผิดพลาด: ${obj.error.trim()}` });
          return;
        }
        if (obj.ok === false && typeof obj.message === 'string') {
          res.status(401).json({ error: `Apps Script แจ้งข้อผิดพลาด: ${obj.message}` });
          return;
        }
      }

      const employees = normalizeEmployees(parsedJson);
      if (employees.length === 0) {
        res.status(422).json({
          error:
            'เชื่อมต่อสำเร็จแต่ไม่พบรายชื่อพนักงาน กรุณาตรวจสอบชื่อหัวคอลัมน์ใน Google Sheet ให้ตรงกับโครงสร้างที่กำหนด',
        });
        return;
      }

      res.json({
        employees,
        count: employees.length,
        syncedAt: new Date().toISOString(),
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'เกิดข้อผิดพลาดในการเชื่อมต่อ Google Sheet';
      res.status(400).json({ error: message });
    }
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

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ATC Manpower Control Tower running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
