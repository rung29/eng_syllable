const FAMILY_SYNC_URL = 'https://olbglokwiibzxpsyxiup.supabase.co/functions/v1/family-sync';
const FAMILY_SYNC_KEY = 'sb_publishable_mITU_eO2Ob-Pvg-8W5GUew_NP4I5CPu';
const FAMILY_LINK_KEY = 'eng_syllable.family_link.v1';
const FAMILY_CACHE_KEY = 'eng_syllable.family_cache.v1';
const FAMILY_PRACTICE_KEY = 'syllable_practice_best_v1';
const FAMILY_CODE = /^[a-f0-9]{64}$/;
const FAMILY_MAX_BYTES = 512 * 1024;

function familyObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function familyEqual(left, right) {
  if (left === right) return true;
  if ((!familyObject(left) || !familyObject(right)) &&
      (!Array.isArray(left) || !Array.isArray(right))) return false;
  const keys = Object.keys(left);
  return keys.length === Object.keys(right).length &&
    keys.every(key => Object.hasOwn(right, key) && familyEqual(left[key], right[key]));
}

function familyCounter(base = 0, local, remote) {
  return Math.min(Number.MAX_SAFE_INTEGER, Math.max(local, remote, local + remote - base));
}

function mergeFamilyValue(base, local, remote, path = []) {
  if (familyEqual(local, base)) return remote;
  if (familyEqual(remote, base)) return local;
  // Preserve progress if a concurrent update races with a deletion.
  if (local === undefined || remote === undefined) return local ?? remote;

  const field = path.at(-1);
  if (Number.isSafeInteger(local) && Number.isSafeInteger(remote)) {
    if (path[0] === 'profiles' && (field === 'totalScore' || field === 'helpCount')) {
      return familyCounter(base, local, remote);
    }
    if (path[0] === 'best' || ['highestBeltIndex', 'maxCombo', 'completedDay'].includes(field)) {
      return Math.max(local, remote);
    }
  }
  if (familyEqual(local, remote) && !familyObject(local)) return local;
  if (Array.isArray(local) && Array.isArray(remote)) {
    const combined = [...new Set([...local, ...remote])];
    return field === 'recent' ? combined.slice(0, 64) : combined;
  }
  if (!familyObject(local) || !familyObject(remote)) return local ?? remote;

  if (path.length === 5 && path[2] === 'dailyReview' && path[3] === 'entries') {
    const previousCount = base?.helpCount || 0;
    const localMiss = (local.helpCount || 0) > previousCount;
    const remoteMiss = (remote.helpCount || 0) > previousCount;
    const schedule = localMiss !== remoteMiss ? (localMiss ? local : remote)
      : (local.step > remote.step || (local.step === remote.step && local.due <= remote.due) ? local : remote);
    return {
      ...schedule,
      helpCount: familyCounter(previousCount, local.helpCount || 0, remote.helpCount || 0),
      helpCountIsMinimum: Boolean(local.helpCountIsMinimum || remote.helpCountIsMinimum)
    };
  }
  const merged = Object.create(null);
  for (const key of new Set([...Object.keys(local), ...Object.keys(remote)])) {
    const get = (object) => object && Object.hasOwn(object, key) ? object[key] : undefined;
    const value = mergeFamilyValue(get(base), get(local), get(remote), [...path, key]);
    if (value !== undefined) merged[key] = value;
  }
  if (path.length === 2 && path[0] === 'profiles') {
    merged.highestBeltBadge = (local.highestBeltIndex >= remote.highestBeltIndex ? local : remote).highestBeltBadge;
  }
  return merged;
}

function familyStoredJSON(key, fallback) {
  try {
    return JSON.parse(StorageManager.read(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

class FamilySync {
  code = StorageManager.read(FAMILY_LINK_KEY);
  cache = familyStoredJSON(FAMILY_CACHE_KEY, null);
  pending = null;
  timer = null;
  retryMs = 2000;
  status = '未連結';

  constructor() {
    if (FAMILY_CODE.test(this.code || '') && this.cache?.base && this.cache?.current) {
      StorageManager.family = this;
      this.status = '等待同步';
    } else {
      this.code = null;
      this.cache = null;
    }
  }

  handles(key) {
    return key === FAMILY_PRACTICE_KEY || Object.values(STORAGE_KEYS).includes(key);
  }

  read(key) {
    if (key === STORAGE_KEYS.PROFILES) return JSON.stringify(this.cache.current.profiles);
    if (key === FAMILY_PRACTICE_KEY) return JSON.stringify(this.cache.current.best);
    if (key === STORAGE_KEYS.ACTIVE_PLAYER) return this.cache.active;
    return null; // The leaderboard is derived from profiles.
  }

  write(key, value) {
    if (key === STORAGE_KEYS.LEADERBOARD) return;
    if (key === STORAGE_KEYS.ACTIVE_PLAYER) {
      this.cache.active = value;
      this.persist();
      return;
    }
    const field = key === STORAGE_KEYS.PROFILES ? 'profiles' : 'best';
    const data = JSON.parse(value) ?? {};
    if (familyEqual(data, this.cache.current[field])) return;
    this.cache.current = { ...this.cache.current, [field]: data };
    this.persist();
    this.setStatus('有紀錄待同步');
    if (!this.pending) this.schedule(350);
  }

  persist() {
    StorageManager.write(FAMILY_CACHE_KEY, JSON.stringify(this.cache));
  }

  setStatus(message, refresh = false) {
    this.status = message;
    window.dispatchEvent(new CustomEvent('family-sync-change', { detail: { refresh } }));
  }

  schedule(delay) {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.sync().catch(() => {}), delay);
  }

  async request(action, code, data = {}) {
    const response = await fetch(FAMILY_SYNC_URL, {
      method: 'POST',
      headers: { apikey: FAMILY_SYNC_KEY, 'Content-Type': 'application/json' },
      credentials: 'omit',
      cache: 'no-store',
      signal: AbortSignal.timeout(15000),
      body: JSON.stringify({ action, code, ...data })
    });
    const result = await response.json();
    if (response.status === 404 && result.error === 'family_missing') {
      throw new Error('找不到家庭紀錄，請確認同步碼。');
    }
    if (![200, 409].includes(response.status) || !Number.isSafeInteger(result.version) ||
        result.version < 1 || !familyObject(result.snapshot?.profiles) || !familyObject(result.snapshot.best)) {
      throw new Error('無法連線到家庭同步服務。');
    }
    return { ...result, conflict: response.status === 409 };
  }

  async connect(input, create = false) {
    if (this.code) return;
    const initial = create ? {
      profiles: StorageManager.getAllProfiles(),
      best: familyStoredJSON(FAMILY_PRACTICE_KEY, {})
    } : null;
    if (create && !this.creation) {
      const code = Array.from(crypto.getRandomValues(new Uint8Array(32)), byte => byte.toString(16).padStart(2, '0')).join('');
      this.creation = { code, id: crypto.randomUUID(), snapshot: initial };
    }
    const code = create ? this.creation.code : input.toLowerCase().replace(/\s|-/g, '');
    if (!FAMILY_CODE.test(code)) throw new Error('請輸入完整的家庭同步碼。');
    const result = create
      ? await this.request('create', code, { id: this.creation.id, snapshot: this.creation.snapshot })
      : await this.request('load', code);
    if (result.conflict) {
      this.creation = null;
      throw new Error('同步碼已存在，請重新建立。');
    }
    const current = create ? mergeFamilyValue(this.creation.snapshot, initial, result.snapshot) : result.snapshot;
    this.creation = null;
    this.code = code;
    this.cache = {
      version: result.version,
      base: result.snapshot,
      current,
      active: null,
      attempt: null
    };
    this.persist();
    StorageManager.write(FAMILY_LINK_KEY, code);
    StorageManager.family = this;
    this.setStatus('家庭紀錄已同步', true);
    if (!familyEqual(this.cache.base, current)) this.schedule(350);
  }

  async disconnect() {
    if (this.pending || this.cache.attempt || !familyEqual(this.cache.base, this.cache.current)) {
      await this.sync();
    }
    if (this.cache.attempt || !familyEqual(this.cache.base, this.cache.current)) {
      throw new Error('還有紀錄待回存，請連線後再中斷連結。');
    }
    clearTimeout(this.timer);
    StorageManager.family = null;
    StorageManager.write(FAMILY_LINK_KEY, '');
    StorageManager.write(FAMILY_CACHE_KEY, 'null');
    this.code = null;
    this.cache = null;
    this.setStatus('已中斷此裝置連結', true);
  }

  sync() {
    if (!this.code) return Promise.resolve();
    if (this.pending) return this.pending;
    clearTimeout(this.timer);
    this.setStatus('同步中…');
    this.pending = this.reconcile().then(() => {
      this.retryMs = 2000;
      this.setStatus('家庭紀錄已同步', true);
    }).catch(error => {
      this.setStatus('同步未完成，紀錄已保存在此裝置。');
      this.schedule(this.retryMs);
      this.retryMs = Math.min(this.retryMs * 2, 60000);
      throw error;
    }).finally(() => {
      this.pending = null;
    });
    return this.pending;
  }

  async reconcile() {
    if (!this.cache.attempt) {
      const latest = await this.request('load', this.code);
      this.apply(latest, this.cache.base);
    }
    for (let tries = 0; tries < 8; tries++) {
      if (!this.cache.attempt) {
        if (familyEqual(this.cache.base, this.cache.current)) return;
        if (new TextEncoder().encode(JSON.stringify(this.cache.current)).length > FAMILY_MAX_BYTES) {
          throw new Error('家庭紀錄已超過雲端同步大小上限。');
        }
        this.cache.attempt = {
          id: crypto.randomUUID(),
          version: this.cache.version,
          snapshot: this.cache.current
        };
        this.persist();
      }
      const attempt = this.cache.attempt;
      const result = await this.request('save', this.code, attempt);
      this.apply(result, result.conflict ? this.cache.base : attempt.snapshot);
    }
    if (!familyEqual(this.cache.base, this.cache.current)) throw new Error('家庭版本變更中，稍後再試。');
  }

  apply(result, previous) {
    this.cache.current = mergeFamilyValue(previous, this.cache.current, result.snapshot);
    this.cache.base = result.snapshot;
    this.cache.version = result.version;
    this.cache.attempt = null;
    this.persist();
  }
}

const familySync = new FamilySync();
