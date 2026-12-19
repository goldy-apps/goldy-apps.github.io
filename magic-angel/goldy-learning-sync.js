/* Account-scoped storage for the game's existing synchronous save APIs. */
(() => {
  'use strict';

  const {isKey, mergeSave, matchKey, catalogKey, catalogCheckpoint, protectCatalogRaw} = window.GoldyLearningMerge;
  const raw = window.localStorage;
  const prefix = 'goldy-cloud-v2:'; // New unified-account test namespace; old records remain isolated.
  const activeKey = prefix + 'active';
  const claimKey = prefix + 'legacy-owner';
  const sequesterKey = prefix + 'legacy-private';
  const deviceKey = prefix + 'device';
  const homeKey = 'word-match-home-preview-v1';
  const voiceFields = new Set(['sound', 'accent', 'voiceChoice', 'voiceSpeed', 'azureVoice', 'azureChineseVoice']);
  const voiceKey = prefix + 'device-voice-settings';
  const guestPrefix = prefix + 'guest:';
  const sdkUrl = 'https://www.gstatic.com/firebasejs/11.10.0/';
  const parse = value => {
    try { return JSON.parse(value); } catch { return null; }
  };
  const nativeKeys = () => Array.from({length: raw.length}, (_, index) => raw.key(index));
  try{raw.setItem(sequesterKey,'1')}catch{}
  const account = raw.getItem(activeKey) || '';
  const storagePrefix = account ? prefix + 'u:' + account + ':' : null;
  const page = location.pathname.split('/').pop() || 'index.html';
  const passive = ['index.html', 'legacy-home.html', 'learning-stats.html'].includes(page);
  let valid = true;
  let netState = account ? 'connecting' : 'guest';
  let firebase, connecting, cloud, unsub, retryTimer, flushTimer, authorizedUser = null;
  let flushing = false;
  let refreshPending = false;
  let retryDelay = 3000;
  let receivedServer = false;
  let openingCloud = false;
  let moduleLoadFailed = false;
  const view = new Map();
  const latestHeads = new Map();

  const scope = () => raw.getItem(activeKey) || '';
  const authorized = () => valid && Boolean(account) && scope() === account &&
    firebase?.auth.currentUser?.uid === account && authorizedUser?.uid === account;
  const getRecord = key => parse(raw.getItem(storagePrefix + key)) || {
    value: null, base: null, revision: 0, dirty: false
  };
  const persist = (key, record) => raw.setItem(storagePrefix + key, JSON.stringify(record));
  const accountKeys = () => nativeKeys().filter(key => key.startsWith(storagePrefix))
    .map(key => key.slice(storagePrefix.length)).filter(isKey);
  if (account) {
    for (const key of accountKeys()) {
      const value = getRecord(key).value;
      if (value !== null) view.set(key, value);
    }
  }

  function status(next) {
    netState = next;
    window.dispatchEvent(new Event('goldy-learning-sync-status'));
  }

  function notice(message = '已同步其他设备的进度 · 点击刷新') {
    refreshPending = true;
    if (!document.body || document.getElementById('goldy-sync-refresh')) return;
    const button = document.createElement('button');
    button.id = 'goldy-sync-refresh';
    button.type = 'button';
    button.textContent = message;
    button.style.cssText = 'position:fixed;z-index:9999;top:calc(env(safe-area-inset-top, 0px) + 6px);left:50%;transform:translateX(-50%);max-width:95vw;padding:6px 12px;border:1px solid #8d70a9;border-radius:8px;background:#fff;color:#39234f;font:13px system-ui';
    button.addEventListener('click', () => reloadPage());
    document.body.append(button);
  }

  function updateView(key, value) {
    if (value === (view.get(key) ?? null)) return;
    if (!passive) {
      notice();
      return;
    }
    if (value === null) view.delete(key);
    else view.set(key, value);
    window.dispatchEvent(new StorageEvent('storage', {key, newValue: value}));
  }

  function reloadPage() {
    try {
      if (document.querySelector('.wm-account')) sessionStorage.setItem(prefix + 'resume-account', '1');
    } catch {}
    location.reload();
  }

  function changeAccount(uid) {
    if (uid === account && scope() === account) return;
    // Stop reads/writes from the old page immediately, before any async handler runs.
    valid = false;
    unsub?.();
    clearTimeout(flushTimer);
    clearTimeout(retryTimer);
    if (uid) {
      raw.setItem(sequesterKey, '1');
      raw.setItem(activeKey, uid);
    } else raw.removeItem(activeKey);
    reloadPage();
  }

  function notifyLocalFailure(error) {
    status('local-error');
    console.warn('Goldy learning save could not be stored locally:', error.name || 'storage-error');
  }

  const guestKey = key => raw.getItem(sequesterKey) ? guestPrefix + key : key;
  const voiceSettings = () => parse(raw.getItem(voiceKey)) ||
    Object.fromEntries(Object.entries(parse(raw.getItem(homeKey)) || {}).filter(([key]) => voiceFields.has(key)));
  const withoutVoice = value => value === null ? null :
    JSON.stringify(Object.fromEntries(Object.entries(parse(value) || {}).filter(([key]) => !voiceFields.has(key))));
  function readKey(key) {
    key = String(key);
    if (!isKey(key)) return raw.getItem(key);
    if (!valid || scope() !== account) return null;
    const value = account ? (view.get(key) ?? null) : raw.getItem(guestKey(key));
    if (matchKey?.(key)) {
      const mirror = catalogKey(key);
      const checkpoint = account ? (view.get(mirror) ?? null) : raw.getItem(guestKey(mirror));
      return protectCatalogRaw(value,checkpoint);
    }
    if (key !== homeKey) return value;
    const voice = voiceSettings();
    return value === null && !Object.keys(voice).length ? null : JSON.stringify({...parse(value), ...voice});
  }

  function writeKey(key, value) {
    key = String(key);
    if (!isKey(key)) {
      if (value === null) raw.removeItem(key);
      else raw.setItem(key, value);
      return;
    }
    if (!valid || scope() !== account) throw new Error('goldy/account-changed');
    try {
      if (matchKey?.(key) && value !== null) {
        const mirror=catalogKey(key);
        const previous=readKey(mirror);
        const next=catalogCheckpoint(value,previous);
        if (next!==previous) writeKey(mirror,next);
      }
      if (key === homeKey && value !== null) {
        const voice = {...voiceSettings()};
        for (const [field, setting] of Object.entries(parse(value) || {})) {
          if (voiceFields.has(field)) voice[field] = setting;
        }
        raw.setItem(voiceKey, JSON.stringify(voice));
        value = withoutVoice(value);
      }
      if (!account) {
        if (value === null) raw.removeItem(guestKey(key));
        else raw.setItem(guestKey(key), value);
        return;
      }
      const before = view.get(key) ?? null;
      if (before === value) return;
      const saved = getRecord(key);
      const merged = mergeSave(key, before, value, saved.value);
      if (merged !== saved.value) {
        const base = saved.dirty ? saved.base : saved.value;
        const flight = saved.flight && Object.hasOwn(saved.flight, 'value') ? saved.flight :
          saved.flight && {...saved.flight, value: saved.value};
        persist(key, {...saved, base, value: merged, flight, dirty: Boolean(flight) || merged !== base});
        scheduleFlush();
      }
      if (value === null) view.delete(key);
      else view.set(key, value);
    } catch (error) {
      notifyLocalFailure(error);
      throw error;
    }
  }

  // Firebase's auth keys and voice/device settings still use native storage.
  // The game uses getItem/setItem/removeItem and key()/length to read its saves.
  function visibleKeys() {
    const keys = nativeKeys().filter(key => !key.startsWith(prefix) && !isKey(key));
    if (!valid || scope() !== account) return keys;
    if (account) return keys.concat([...view.keys()]);
    const guest = nativeKeys().filter(key => key.startsWith(guestPrefix))
      .map(key => key.slice(guestPrefix.length));
    return keys.concat(raw.getItem(sequesterKey) ? guest : nativeKeys().filter(isKey));
  }
  const storage = new Proxy(raw, {
    get(target, property) {
      if (property === 'getItem') return readKey;
      if (property === 'setItem') return (key, value) => writeKey(key, String(value));
      if (property === 'removeItem') return key => writeKey(key, null);
      if (property === 'key') return index => visibleKeys()[index] ?? null;
      if (property === 'length') return visibleKeys().length;
      const value = Reflect.get(target, property, target);
      return typeof value === 'function' ? value.bind(target) : value;
    }
  });
  Object.defineProperty(window, 'localStorage', {configurable: true, get: () => storage});

  function scheduleFlush(delay = 2500) {
    if (!account || !valid || !cloud || !receivedServer || flushTimer || retryTimer || flushing) return;
    status(navigator.onLine ? 'pending' : 'offline');
    flushTimer = setTimeout(() => {
      flushTimer = undefined;
      void flush();
    }, delay);
  }

  function retry(task) {
    if (retryTimer || !valid) return;
    retryTimer = setTimeout(() => {
      retryTimer = undefined;
      task();
    }, retryDelay);
    retryDelay = Math.min(retryDelay * 2, 60000);
  }

  function errorState(error) {
    if (!valid) return;
    if (!navigator.onLine || ['unavailable', 'deadline-exceeded'].includes(error.code)) status('offline');
    else if (['permission-denied', 'failed-precondition', 'not-found'].includes(error.code)) status('config-error');
    else status('error');
  }

  function installRemote(key, entry) {
    if (!authorized()) return;
    const saved = getRecord(key);
    if (saved.dirty || saved.flight || saved.revision >= entry.revision) return;
    persist(key, {value: entry.value, revision: entry.revision, dirty: false});
    updateView(key, entry.value);
  }

  async function applyRemote(entry) {
    const saved = getRecord(entry.key);
    if (saved.dirty || saved.revision >= entry.revision) return;
    const full = entry.chunks ? await cloud.load(entry.key) : entry;
    installRemote(entry.key, full);
  }

  async function remoteSnapshot(entries) {
    if (!authorized()) return;
    try {
      receivedServer = true;
      retryDelay = 3000;
      for (const entry of entries) {
        if (!isKey(entry.key)) continue;
        if ((latestHeads.get(entry.key)?.revision ?? 0) <= entry.revision) latestHeads.set(entry.key, entry);
        await applyRemote(latestHeads.get(entry.key));
      }
      if (!authorized()) return;
      if (accountKeys().some(key => getRecord(key).dirty)) scheduleFlush();
      else status('synced');
    } catch (error) {
      errorState(error);
      retry(() => void remoteSnapshot(entries));
    }
  }

  async function sendPending() {
    let device = raw.getItem(deviceKey);
    if (!device) {
      device = crypto.randomUUID();
      raw.setItem(deviceKey, device);
    }
    for (const key of accountKeys()) {
      if (!authorized() || !navigator.onLine) return;
      const saved = getRecord(key);
      if (!saved.dirty) continue;
      const receipt = saved.flight || {
        id: crypto.randomUUID(), importing: Boolean(saved.importing || !saved.revision)
      };
      const flight = {...receipt, base: saved.base ?? null,
        value: Object.hasOwn(receipt, 'value') ? receipt.value : saved.value};
      if (!saved.flight) persist(key, {...saved, flight: receipt});
      const committed = await cloud.update(key, device, flight, mergeSave, authorized);
      if (!authorized()) return;
      const latest = getRecord(key);
      if (latest.flight?.id !== flight.id) continue;
      const value = mergeSave(key, flight.value, latest.value, committed.value);
      const dirty = value !== committed.value;
      persist(key, {revision: committed.revision, value, dirty, ...(dirty ? {base: committed.value} : {})});
      updateView(key, value);
      const head = latestHeads.get(key);
      if (head && head.revision > committed.revision) await applyRemote(head);
    }
  }

  async function flush() {
    if (!authorized() || flushing || !navigator.onLine || !receivedServer) return;
    flushing = true;
    try {
      // Serialize durable outbox processing across tabs where Web Locks is available.
      if (navigator.locks) await navigator.locks.request(storagePrefix, sendPending);
      else await sendPending();
      if (authorized()) {
        retryDelay = 3000;
        const dirty = accountKeys().some(key => getRecord(key).dirty);
        status(!navigator.onLine ? 'offline' : dirty ? 'pending' : 'synced');
      }
    } catch (error) {
      errorState(error);
      retry(() => scheduleFlush(0));
    } finally {
      flushing = false;
      if (authorized() && navigator.onLine && !retryTimer && accountKeys().some(key => getRecord(key).dirty)) scheduleFlush();
    }
  }

  async function openCloud() {
    if (!authorized() || openingCloud || unsub) return;
    openingCloud = true;
    try {
      const {learningCloud} = await import('./goldy-firestore.js?v=20261202-1955');
      if (!authorized()) return;
      cloud = learningCloud(firebase.app, account);
      unsub = cloud.listen(entries => void remoteSnapshot(entries), error => {
        unsub?.();
        unsub = undefined;
        receivedServer = false;
        errorState(error);
        retry(() => void openCloud());
      });
    } catch (error) {
      moduleLoadFailed ||= error instanceof TypeError;
      errorState(error);
      retry(() => void openCloud());
    } finally {
      openingCloud = false;
    }
  }

  async function connect() {
    if (firebase) return firebase;
    if (connecting) return connecting;
    connecting = (async () => {
      try {
        const [{firebaseConfig,goldyFirebaseAppName}, {initializeApp, getApps}, sdk] = await Promise.all([
          import('./firebase-config.js?v=20261215-1332'),
          import(sdkUrl + 'firebase-app.js'),
          import(sdkUrl + 'firebase-auth.js')
        ]);
        const app = getApps().find(a=>a.name===goldyFirebaseAppName) || initializeApp(firebaseConfig,goldyFirebaseAppName);
        const auth = sdk.getAuth(app);
        firebase = {app, auth, sdk};
        const onUser = user => {
          if(window.GoldyAccount?.busy)return;
          const dialog=document.getElementById('goldy-coachmark');
          if((user?.uid||'')!==account&&dialog&&!dialog.hidden&&dialog.dataset.accountView){try{sessionStorage.setItem('goldy.english.resume-shared-account','1')}catch{}}
          authorizedUser = user;
          if ((user?.uid || '') !== account) changeAccount(user?.uid || '');
          else if (user) {
            status(navigator.onLine ? 'connecting' : 'offline');
            void openCloud();
          }
        };
        sdk.onAuthStateChanged(auth,onUser);
        window.addEventListener('goldy:account-settled',()=>onUser(auth.currentUser));
        return firebase;
      } catch (error) {
        moduleLoadFailed ||= error instanceof TypeError;
        errorState(error);
        retry(() => { void connect().catch(() => {}); });
        throw error;
      }
    })();
    try { return await connecting; } finally { connecting = undefined; }
  }

  function legacyAvailable() {
    return false; // Test reset authorized; do not import legacy data into the new account.
  }

  function legacyValue(key, value) {
    if (key === homeKey) return withoutVoice(value);
    if (!key.startsWith('wm-study-order-')) return value;
    const save = parse(value);
    if (!save?.learned) return value;
    save.learnedDays ||= {};
    for (const [item, stamp] of Object.entries(save.learned)) {
      if (!Number.isFinite(stamp) || stamp <= 0 || save.learnedDays[item]) continue;
      save.learnedDays[item] = calendarDay(new Date(stamp));
    }
    return JSON.stringify(save);
  }

  function calendarDay(date) {
    return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'),
      String(date.getDate()).padStart(2, '0')].join('-');
  }

  function importLegacy() {
    if (!legacyAvailable()) return;
    try {
      // Claim before copying. The original unscoped bytes remain for recovery and
      // cannot be imported into a different Firebase UID from this browser.
      raw.setItem(claimKey, account);
      for (const key of nativeKeys().filter(isKey)) {
        const saved = getRecord(key);
        const legacy = legacyValue(key, raw.getItem(key));
        const value = mergeSave(key, null, legacy, saved.value, true);
        if (value === saved.value) continue;
        const flight = saved.flight && Object.hasOwn(saved.flight, 'value') ? saved.flight :
          saved.flight && {...saved.flight, value: saved.value};
        persist(key, {...saved, value, dirty: true, importing: true, flight,
          base: saved.dirty ? saved.base ?? null : saved.value});
      }
      raw.setItem(storagePrefix + 'legacy-imported', '1');
      scheduleFlush(0);
      reloadPage();
    } catch (error) {
      notifyLocalFailure(error);
      throw error;
    }
  }

  window.addEventListener('storage', event => {
    if (event.key === activeKey && scope() !== account) {
      valid = false;
      unsub?.();
      reloadPage();
    } else if (account && valid && event.key?.startsWith(storagePrefix)) {
      const key = event.key.slice(storagePrefix.length);
      if (!isKey(key)) return;
      const saved = getRecord(key);
      updateView(key, saved.value);
      if (saved.dirty) scheduleFlush();
    }
  });
  window.addEventListener('online', () => {
    if (moduleLoadFailed && account && !unsub) {
      notice('网络已恢复 · 点击重连学习同步');
    }
    if (!firebase) void connect().catch(() => {});
    else if (authorized() && !unsub) void openCloud();
    else scheduleFlush(0);
  });
  document.addEventListener('DOMContentLoaded', () => { if (refreshPending) notice(); });
  window.addEventListener('offline', () => { if (account) status('offline'); });
  window.addEventListener('pageshow', event => {
    if (scope() !== account || (event.persisted && refreshPending)) reloadPage();
    else if (account && event.persisted) scheduleFlush(0);
  });
  window.GoldyLearningSync = {
    connect, legacyAvailable, importLegacy, calendarDay,
    isCurrentAccount: uid => valid && Boolean(uid) && uid === account && uid === scope(),
    state: () => netState,
    resumeAccount() {
      const key = prefix + 'resume-account';
      try {
        const resume = sessionStorage.getItem(key) === '1';
        if (resume) sessionStorage.removeItem(key);
        return resume;
      } catch { return false; }
    }
  };
  void connect().catch(() => {});
})();
