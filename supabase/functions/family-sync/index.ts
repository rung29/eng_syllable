const bucket = 'eng_syllable';
const maxSnapshotBytes = 512 * 1024;
const encoder = new TextEncoder();
const codePattern = /^[a-f0-9]{64}$/;
const idPattern = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Cache-Control': 'no-store'
};

type MapData = Record<string, unknown>;
type Snapshot = { profiles: MapData; best: MapData };
type Revision = { version: number; id: string; snapshot: Snapshot };

class RequestError extends Error {
  constructor(readonly status: number, readonly code: string) { super(code); }
}

const reply = (data: unknown, status = 200) => Response.json(data, { status, headers: cors });

function object(value: unknown): value is MapData {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function validSnapshot(value: unknown): value is Snapshot {
  return object(value) && Object.keys(value).length === 2 && object(value.profiles) && object(value.best) &&
    encoder.encode(JSON.stringify(value)).byteLength <= maxSnapshotBytes;
}

async function readPayload(request: Request): Promise<MapData> {
  if (!request.headers.get('Content-Type')?.startsWith('application/json') || !request.body) {
    throw new RequestError(415, 'json_required');
  }
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let bytes = 0;
  let text = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    bytes += value.byteLength;
    if (bytes > maxSnapshotBytes + 1024) {
      await reader.cancel();
      throw new RequestError(413, 'too_large');
    }
    text += decoder.decode(value, { stream: true });
  }
  try {
    const value = JSON.parse(text + decoder.decode());
    if (object(value)) return value;
  } catch {
    // Return the same error for invalid JSON and invalid payload shapes.
  }
  throw new RequestError(400, 'invalid_request');
}

function storageRequest(path: string, init: RequestInit = {}) {
  const url = Deno.env.get('SUPABASE_URL');
  const keys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}');
  const key = keys.default || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !key) throw new Error('Storage configuration is missing');
  const headers = new Headers(init.headers);
  headers.set('apikey', key);
  if (key.startsWith('eyJ')) headers.set('Authorization', 'Bearer ' + key);
  return fetch(url + '/storage/v1/' + path, { ...init, headers });
}

const versionFile = (version: number) => String(version).padStart(16, '0') + '.json';

async function readRevision(folder: string, version: number): Promise<Revision | null> {
  const response = await storageRequest('object/authenticated/' + bucket + '/' + folder + '/' + versionFile(version));
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    if (response.status === 404 || error.code === 'NoSuchKey') return null;
    throw new Error('Storage read failed');
  }
  const revision = await response.json();
  if (revision.version !== version || !idPattern.test(revision.id) || !validSnapshot(revision.snapshot)) {
    throw new Error('Invalid stored revision');
  }
  return revision;
}

async function latestRevision(folder: string): Promise<Revision | null> {
  const response = await storageRequest('object/list/' + bucket, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prefix: folder, limit: 1, sortBy: { column: 'name', order: 'desc' } })
  });
  if (!response.ok) throw new Error('Storage listing failed');
  const [latest] = await response.json();
  if (!latest) return null;
  if (!/^\d{16}\.json$/.test(latest.name)) throw new Error('Invalid revision name');
  const revision = await readRevision(folder, Number(latest.name.slice(0, -5)));
  if (!revision) throw new Error('Published revision missing');
  return revision;
}

async function appendRevision(folder: string, revision: Revision): Promise<Response> {
  const response = await storageRequest('object/' + bucket + '/' + folder + '/' + versionFile(revision.version), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-upsert': 'false', 'Cache-Control': 'max-age=0' },
    body: JSON.stringify(revision)
  });
  if (response.ok) return reply(revision);
  const winner = await readRevision(folder, revision.version);
  if (winner?.id === revision.id) return reply(winner);
  if (winner) return reply(await latestRevision(folder) ?? winner, 409);
  throw new Error('Storage append failed');
}

Deno.serve(async (request: Request) => {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (request.method !== 'POST') return reply({ error: 'method_not_allowed' }, 405);
  try {
    const { action, code, id, version, snapshot } = await readPayload(request);
    if (typeof code !== 'string' || !codePattern.test(code) ||
        !['create', 'load', 'save'].includes(String(action))) throw new RequestError(400, 'invalid_request');
    const digest = await crypto.subtle.digest('SHA-256', encoder.encode(code));
    const hash = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
    const folder = 'family-sync-v1/' + hash;
    if (action === 'load') {
      const latest = await latestRevision(folder);
      return latest ? reply(latest) : reply({ error: 'family_missing' }, 404);
    }
    if (typeof id !== 'string' || !idPattern.test(id) || !validSnapshot(snapshot)) {
      throw new RequestError(400, 'invalid_revision');
    }
    if (action === 'create') {
      return await appendRevision(folder, { version: 1, id, snapshot });
    }
    if (typeof version !== 'number' || !Number.isSafeInteger(version) || version < 1 || version >= Number.MAX_SAFE_INTEGER) {
      throw new RequestError(400, 'invalid_version');
    }
    const latest = await latestRevision(folder);
    if (!latest) return reply({ error: 'family_missing' }, 404);
    if (version !== latest.version) {
      const attempted = version < latest.version ? await readRevision(folder, version + 1) : null;
      return reply(latest, attempted?.id === id ? 200 : 409);
    }
    return await appendRevision(folder, { version: version + 1, id, snapshot });
  } catch (error) {
    if (error instanceof RequestError) return reply({ error: error.code }, error.status);
    return reply({ error: 'storage_unavailable' }, 503);
  }
});
