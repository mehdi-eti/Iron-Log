import crypto from 'node:crypto';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { getDb } from './db';
import { AI_PROVIDER_META_MAP, isValidAiProviderType } from '@/lib/ai-providers-meta';
import type { AiProviderConfigPublic, AiProviderType } from '@/types/ironlog';

interface RawAiProviderRow {
  id: number;
  label: string;
  provider: string;
  model: string;
  base_url: string;
  api_key_enc: string;
  masked_key: string;
  is_active: number;
  last_test_status: string;
  last_test_message: string;
  created_at: string;
  updated_at: string;
}

export interface DecryptedAiProviderSecret {
  id: number;
  label: string;
  provider: AiProviderType;
  model: string;
  baseUrl: string;
  apiKey: string;
}

export class AiProviderError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

const globalForKey = globalThis as unknown as {
  __ironlogMasterKey?: Buffer;
};

function getMasterKey(): Buffer {
  if (globalForKey.__ironlogMasterKey) {
    return globalForKey.__ironlogMasterKey;
  }

  const envSecret = process.env.AI_KEYS_ENCRYPTION_SECRET?.trim();
  if (envSecret) {
    const derived = crypto.createHash('sha256').update(envSecret).digest();
    globalForKey.__ironlogMasterKey = derived;
    return derived;
  }

  const dataDir = path.resolve(process.env.IRONLOG_DATA_DIR || path.join(process.cwd(), 'data'));
  fs.mkdirSync(dataDir, { recursive: true });
  const keyPath = path.join(dataDir, '.ironlog_key');

  let hexKey = '';
  if (fs.existsSync(keyPath)) {
    hexKey = fs.readFileSync(keyPath, 'utf8').trim();
  }

  if (!/^[a-f0-9]{64}$/i.test(hexKey)) {
    hexKey = crypto.randomBytes(32).toString('hex');
    fs.writeFileSync(keyPath, hexKey, { mode: 0o600 });
  } else {
    try {
      fs.chmodSync(keyPath, 0o600);
    } catch {
      // Ignore chmod error on unsupported filesystems
    }
  }

  const buf = Buffer.from(hexKey, 'hex');
  globalForKey.__ironlogMasterKey = buf;
  return buf;
}

function encryptSecret(plaintext: string): string {
  const key = getMasterKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `v1:${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}

function decryptSecret(payload: string): string {
  const parts = payload.split(':');
  if (parts.length !== 4 || parts[0] !== 'v1') {
    throw new AiProviderError('فرمت کلید رمزنگاری‌شده معتبر نیست.', 500);
  }
  const [, ivHex, tagHex, dataHex] = parts;
  const key = getMasterKey();
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(ivHex, 'hex'));
  decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataHex, 'hex')),
    decipher.final(),
  ]);
  return decrypted.toString('utf8');
}

export function maskApiKey(rawKey: string): string {
  const trimmed = rawKey.trim();
  if (trimmed.length <= 6) {
    return '••••••';
  }
  if (trimmed.length <= 10) {
    return `${trimmed.slice(0, 2)}••••${trimmed.slice(-2)}`;
  }
  return `${trimmed.slice(0, 5)}••••••${trimmed.slice(-4)}`;
}

function isPrivateOrBlockedIp(ip: string): boolean {
  const normalized = ip.replace(/^\[|\]$/g, '').toLowerCase();
  const ipType = net.isIP(normalized);
  if (ipType === 4) {
    const octets = normalized.split('.').map(Number);
    const [a, b] = octets;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    return false;
  }
  if (ipType === 6) {
    if (normalized === '::1' || normalized === '::') return true;
    if (normalized.startsWith('fe80:')) return true;
    if (normalized.startsWith('fc') || normalized.startsWith('fd')) return true;
    if (normalized.startsWith('::ffff:')) {
      return isPrivateOrBlockedIp(normalized.slice('::ffff:'.length));
    }
  }
  return false;
}

export function validateCustomBaseUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    throw new AiProviderError('برای سرویس سفارشی، وارد کردن آدرس Base URL الزامی است.', 400);
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new AiProviderError('آدرس Base URL معتبر نیست. مثال: https://api.example.com/v1', 400);
  }

  if (parsed.protocol !== 'https:') {
    throw new AiProviderError('برای امنیت اتصال، آدرس Base URL باید حتماً با https:// شروع شود.', 400);
  }
  if (parsed.username || parsed.password) {
    throw new AiProviderError('آدرس Base URL نباید شامل نام کاربری یا رمز عبور باشد.', 400);
  }

  const host = parsed.hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    isPrivateOrBlockedIp(host)
  ) {
    throw new AiProviderError('آدرس‌های داخلی یا لوکال مجاز نیستند.', 400);
  }

  return trimmed.replace(/\/+$/, '');
}

function normalizeTestStatus(status: string): AiProviderConfigPublic['last_test_status'] {
  if (status === 'ok' || status === 'error') return status;
  return 'untested';
}

function toPublicConfig(row: RawAiProviderRow): AiProviderConfigPublic {
  const provider: AiProviderType = isValidAiProviderType(row.provider) ? row.provider : 'gemini';
  return {
    id: row.id,
    label: row.label,
    provider,
    model: row.model,
    base_url: row.base_url,
    masked_key: row.masked_key,
    is_active: Boolean(row.is_active),
    last_test_status: normalizeTestStatus(row.last_test_status),
    last_test_message: row.last_test_message,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export function listPublicAiProviders(): AiProviderConfigPublic[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT id, label, provider, model, base_url, masked_key, is_active,
              last_test_status, last_test_message, created_at, updated_at
       FROM ai_providers
       ORDER BY is_active DESC, id DESC`
    )
    .all() as Omit<RawAiProviderRow, 'api_key_enc'>[];

  return rows.map((row) => toPublicConfig({ ...row, api_key_enc: '' }));
}

export function getActiveAiProviderSecret(): DecryptedAiProviderSecret | null {
  const db = getDb();
  const row = db
    .prepare('SELECT * FROM ai_providers WHERE is_active = 1 ORDER BY id DESC LIMIT 1')
    .get() as RawAiProviderRow | undefined;

  if (!row || !isValidAiProviderType(row.provider)) {
    return null;
  }

  const meta = AI_PROVIDER_META_MAP[row.provider];
  return {
    id: row.id,
    label: row.label,
    provider: row.provider,
    model: row.model || meta.defaultModel,
    baseUrl: row.provider === 'custom_openai' ? row.base_url : meta.defaultBaseUrl,
    apiKey: decryptSecret(row.api_key_enc),
  };
}

export function getAiProviderSecretById(id: number): DecryptedAiProviderSecret | null {
  const db = getDb();
  const row = db
    .prepare('SELECT * FROM ai_providers WHERE id = ?')
    .get(id) as RawAiProviderRow | undefined;

  if (!row || !isValidAiProviderType(row.provider)) {
    return null;
  }

  const meta = AI_PROVIDER_META_MAP[row.provider];
  return {
    id: row.id,
    label: row.label,
    provider: row.provider,
    model: row.model || meta.defaultModel,
    baseUrl: row.provider === 'custom_openai' ? row.base_url : meta.defaultBaseUrl,
    apiKey: decryptSecret(row.api_key_enc),
  };
}

export interface CreateAiProviderInput {
  label?: string;
  provider: string;
  model?: string;
  base_url?: string;
  api_key: string;
  is_active?: boolean;
}

export function createAiProvider(input: CreateAiProviderInput): AiProviderConfigPublic {
  if (!isValidAiProviderType(input.provider)) {
    throw new AiProviderError('سرویس هوش مصنوعی انتخاب‌شده معتبر نیست.', 400);
  }
  const meta = AI_PROVIDER_META_MAP[input.provider];

  const rawKey = typeof input.api_key === 'string' ? input.api_key.trim() : '';
  if (rawKey.length < 8 || rawKey.length > 512) {
    throw new AiProviderError('لطفاً یک کلید API معتبر وارد کنید.', 400);
  }

  const model = (typeof input.model === 'string' ? input.model.trim() : '') || meta.defaultModel;
  if (model.length > 120) {
    throw new AiProviderError('نام مدل بیش از حد طولانی است.', 400);
  }

  const label = (typeof input.label === 'string' ? input.label.trim() : '') || meta.name;
  const baseUrl =
    input.provider === 'custom_openai'
      ? validateCustomBaseUrl(input.base_url ?? '')
      : meta.defaultBaseUrl;

  const encrypted = encryptSecret(rawKey);
  const masked = maskApiKey(rawKey);
  const shouldActivate = input.is_active !== false;

  const db = getDb();
  const createdId = db.transaction(() => {
    if (shouldActivate) {
      db.prepare('UPDATE ai_providers SET is_active = 0').run();
    }
    const res = db
      .prepare(
        `INSERT INTO ai_providers (
          label, provider, model, base_url, api_key_enc, masked_key, is_active, last_test_status, last_test_message
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 'untested', '')`
      )
      .run(label, input.provider, model, baseUrl, encrypted, masked, shouldActivate ? 1 : 0);
    return Number(res.lastInsertRowid);
  })();

  const created = db
    .prepare(
      `SELECT id, label, provider, model, base_url, masked_key, is_active,
              last_test_status, last_test_message, created_at, updated_at
       FROM ai_providers WHERE id = ?`
    )
    .get(createdId) as Omit<RawAiProviderRow, 'api_key_enc'>;

  return toPublicConfig({ ...created, api_key_enc: '' });
}

export interface UpdateAiProviderInput {
  label?: string;
  provider?: string;
  model?: string;
  base_url?: string;
  api_key?: string;
  is_active?: boolean;
}

export function updateAiProvider(id: number, input: UpdateAiProviderInput): AiProviderConfigPublic {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM ai_providers WHERE id = ?').get(id) as
    | RawAiProviderRow
    | undefined;
  if (!existing) {
    throw new AiProviderError('کلید مورد نظر پیدا نشد.', 404);
  }

  const nextProvider: AiProviderType =
    input.provider !== undefined
      ? isValidAiProviderType(input.provider)
        ? input.provider
        : (() => {
            throw new AiProviderError('سرویس هوش مصنوعی انتخاب‌شده معتبر نیست.', 400);
          })()
      : isValidAiProviderType(existing.provider)
      ? existing.provider
      : 'gemini';

  const meta = AI_PROVIDER_META_MAP[nextProvider];
  const nextLabel =
    input.label !== undefined ? input.label.trim() || meta.name : existing.label;
  const nextModel =
    input.model !== undefined ? input.model.trim() || meta.defaultModel : existing.model;
  const nextBaseUrl =
    nextProvider === 'custom_openai'
      ? validateCustomBaseUrl(input.base_url !== undefined ? input.base_url : existing.base_url)
      : meta.defaultBaseUrl;

  let nextEnc = existing.api_key_enc;
  let nextMasked = existing.masked_key;
  let credentialsChanged =
    nextProvider !== existing.provider ||
    nextModel !== existing.model ||
    nextBaseUrl !== existing.base_url;

  if (typeof input.api_key === 'string' && input.api_key.trim().length > 0) {
    const trimmedKey = input.api_key.trim();
    if (trimmedKey.length < 8 || trimmedKey.length > 512) {
      throw new AiProviderError('کلید API واردشده معتبر نیست.', 400);
    }
    nextEnc = encryptSecret(trimmedKey);
    nextMasked = maskApiKey(trimmedKey);
    credentialsChanged = true;
  }

  const nextActive =
    typeof input.is_active === 'boolean' ? input.is_active : Boolean(existing.is_active);

  db.transaction(() => {
    if (nextActive) {
      db.prepare('UPDATE ai_providers SET is_active = 0').run();
    }
    db.prepare(
      `UPDATE ai_providers
       SET label = ?,
           provider = ?,
           model = ?,
           base_url = ?,
           api_key_enc = ?,
           masked_key = ?,
           is_active = ?,
           last_test_status = ?,
           last_test_message = ?,
           updated_at = datetime('now')
       WHERE id = ?`
    ).run(
      nextLabel,
      nextProvider,
      nextModel,
      nextBaseUrl,
      nextEnc,
      nextMasked,
      nextActive ? 1 : 0,
      credentialsChanged ? 'untested' : existing.last_test_status,
      credentialsChanged ? '' : existing.last_test_message,
      id
    );
  })();

  const updated = db
    .prepare(
      `SELECT id, label, provider, model, base_url, masked_key, is_active,
              last_test_status, last_test_message, created_at, updated_at
       FROM ai_providers WHERE id = ?`
    )
    .get(id) as Omit<RawAiProviderRow, 'api_key_enc'>;

  return toPublicConfig({ ...updated, api_key_enc: '' });
}

export function activateAiProvider(id: number, active: boolean): AiProviderConfigPublic {
  const db = getDb();
  const existing = db.prepare('SELECT id FROM ai_providers WHERE id = ?').get(id) as
    | { id: number }
    | undefined;
  if (!existing) {
    throw new AiProviderError('کلید مورد نظر پیدا نشد.', 404);
  }

  db.transaction(() => {
    if (active) {
      db.prepare('UPDATE ai_providers SET is_active = 0').run();
      db.prepare(
        "UPDATE ai_providers SET is_active = 1, updated_at = datetime('now') WHERE id = ?"
      ).run(id);
    } else {
      db.prepare(
        "UPDATE ai_providers SET is_active = 0, updated_at = datetime('now') WHERE id = ?"
      ).run(id);
    }
  })();

  const updated = db
    .prepare(
      `SELECT id, label, provider, model, base_url, masked_key, is_active,
              last_test_status, last_test_message, created_at, updated_at
       FROM ai_providers WHERE id = ?`
    )
    .get(id) as Omit<RawAiProviderRow, 'api_key_enc'>;

  return toPublicConfig({ ...updated, api_key_enc: '' });
}

export function deleteAiProvider(id: number): void {
  const db = getDb();
  const res = db.prepare('DELETE FROM ai_providers WHERE id = ?').run(id);
  if (res.changes === 0) {
    throw new AiProviderError('کلید مورد نظر پیدا نشد.', 404);
  }
}

export function updateProviderTestResult(
  id: number,
  status: 'ok' | 'error',
  message: string
): void {
  const db = getDb();
  db.prepare(
    `UPDATE ai_providers
     SET last_test_status = ?, last_test_message = ?, updated_at = datetime('now')
     WHERE id = ?`
  ).run(status, message.slice(0, 300), id);
}
