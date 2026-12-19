/* Shared playback settings for learning pages. Keeps speech synthesis and recorded input separate. */
(() => {
  'use strict';
  const displaySource = document.currentScript?.src;
  if (location.pathname.startsWith('/english/') && displaySource) {
    const root = new URL('shared/profile/current/', displaySource);
    const css = document.createElement('link'); css.rel='stylesheet'; css.href=new URL('goldy-display-settings.css?v=20261217-0642',root).href;document.head.append(css);
    const script=document.createElement('script');script.src=new URL('goldy-display-settings.js?v=20261217-0642',root).href;
    script.onload=()=>{const adapter=document.createElement('script');adapter.src=new URL('goldy-english-display-adapter.js?v=20261217-0642',displaySource).href;document.head.append(adapter)};
    document.head.append(script);
  }
  const accountOnly = document.currentScript?.hasAttribute('data-goldy-account-only') || false;
  const STORAGE_KEY = 'goldy-global-learning-settings-v1';
  const DEFAULT_SPEED = 1;
  const clampSpeed = value => Math.min(1.5, Math.max(0.5, Math.round(Number(value) * 10) / 10));

  function readSpeed() {
    try {
      const current = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}').readingSpeed;
      const legacy = JSON.parse(localStorage.getItem('word-match-home-preview-v1') || '{}').voiceSpeed;
      const saved = current ?? legacy;
      return Number.isFinite(Number(saved)) && Number(saved) >= 0.5 && Number(saved) <= 1.5
        ? clampSpeed(saved) : DEFAULT_SPEED;
    } catch { return DEFAULT_SPEED; }
  }

  let speed = readSpeed();
  function updateControls() {
    document.querySelectorAll('[data-goldy-speed]').forEach(input => { input.value = speed.toFixed(1); });
    document.querySelectorAll('[data-goldy-speed-value]').forEach(output => { output.textContent = speed.toFixed(1) + '×'; });
  }
  function setSpeed(value) {
    speed = clampSpeed(value);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ readingSpeed: speed })); } catch {}
    updateControls();
    for (const instance of window.WMMicrosoftVoice?.foreground || []) {
      if (instance.isLearningNarration && instance.audio && !instance.audio.paused) instance.audio.playbackRate = speed;
    }
    document.querySelectorAll('audio[data-goldy-reading-audio]').forEach(audio => { audio.playbackRate = speed; });
    window.dispatchEvent(new CustomEvent('goldy:reading-speedchange', { detail: { speed } }));
    return speed;
  }
  function speedControlMarkup() {
    return `<section class="gws-speed" aria-label="Reading Speed 朗读语速">
      <strong>Reading Speed</strong><p class="gws-zh">朗读语速</p>
      <output class="gws-value" data-goldy-speed-value>${speed.toFixed(1)}×</output>
      <input class="gws-range" data-goldy-speed type="range" min="0.5" max="1.5" step="0.1" value="${speed.toFixed(1)}" aria-label="朗读语速">
      <div class="gws-marks"><span>慢速</span><span>正常</span><span>快速</span></div>
      <button class="gws-reset" type="button" data-goldy-speed-reset>恢复默认语速</button>
      <p class="gws-note">调整后全局生效，自动保存</p>
    </section>`;
  }
  function ensureDialog() {
    let dialog = document.getElementById('goldy-global-settings');
    if (dialog) return dialog;
    dialog = document.createElement('dialog');
    dialog.id = 'goldy-global-settings';
    dialog.className = 'gws-dialog';
    dialog.setAttribute('aria-labelledby', 'gws-title');
    const hasHomeSettings = Boolean(document.querySelector('.top-bar,[data-goldy-english-me] #app .me-overview'));
    const hasGameSettings = Boolean(document.getElementById('settings')) && !hasHomeSettings;
    const advanced = hasHomeSettings
      ? '<button class="gws-more" type="button" data-goldy-more-settings>更多声音设置 · More sound settings</button>'
      : hasGameSettings ? '<button class="gws-more" type="button" data-goldy-game-settings>更多游戏设置 · Game settings</button>' : '';
    dialog.innerHTML = `<header class="gws-head"><h2 id="gws-title">⚙ Settings · 设置</h2><button class="gws-close" type="button" aria-label="关闭设置">×</button></header><hr>${speedControlMarkup()}${advanced}`;
    document.body.append(dialog);
    window.GoldyEnglishTheme?.mountPicker?.(dialog);
    dialog.querySelector('.gws-close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
    dialog.querySelector('[data-goldy-more-settings]')?.addEventListener('click', () => {
      dialog.close();
      window.WordMatchHome?.navigate?.('settings');
    });
    dialog.querySelector('[data-goldy-game-settings]')?.addEventListener('click', () => {
      dialog.close();
      window.__goldyAllowNativeSettingsClick = true;
      document.getElementById('settings')?.click();
      window.__goldyAllowNativeSettingsClick = false;
    });
    return dialog;
  }
  function open() {
    const dialog = ensureDialog();
    window.GoldyEnglishTheme?.mountPicker?.(dialog);
    updateControls();
    window.dispatchEvent(new Event('goldy:settings-open'));
    if (!dialog.open) dialog.showModal();
  }
  function openAccount() {
    if (location.pathname.split('/').pop() === 'legacy-home.html' && window.WordMatchHome?.navigate) {
      window.WordMatchHome.navigate('login');
      window.scrollTo({top:0,behavior:'instant'});
      return;
    }
    const destination = new URL('legacy-home.html', location.href);
    destination.searchParams.set('account', '1');
    destination.searchParams.set('return', location.pathname + location.search + location.hash);
    location.assign(destination.href);
  }
  function addAccountEntry() {
    if (document.getElementById('goldy-global-account-trigger')) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.id = 'goldy-global-account-trigger';
    button.className = 'gws-trigger gws-account-trigger' + (accountOnly ? ' gws-account-only' : '');
    button.setAttribute('aria-label', 'Account 登录账号');
    button.title = 'Account · 登录账号';
    button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3-6 8-6s8 2 8 6"/></svg>';
    button.addEventListener('click', openAccount);
    document.body.append(button);
  }
  function addEntry() {
    addAccountEntry();
    if (accountOnly) return;
    if (document.getElementById('goldy-global-settings-trigger')) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.id = 'goldy-global-settings-trigger';
    button.className = 'gws-trigger';
    button.setAttribute('aria-label', 'Settings 设置');
    button.title = 'Settings · 设置';
    button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 3h4l.6 2.5 2 .9 2.3-1.2 2 3.5-1.8 1.7v2.3l1.8 1.7-2 3.5-2.3-1.2-2 .9L14 21h-4l-.6-2.5-2-.9-2.3 1.2-2-3.5 1.8-1.7v-2.3L3.1 8.7l2-3.5 2.3 1.2 2-.9Z"/><circle cx="12" cy="12" r="3"/></svg>';
    button.addEventListener('click', open);
    document.body.append(button);
  }

  if (accountOnly) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addAccountEntry, { once: true });
    else addAccountEntry();
    return;
  }

  document.addEventListener('input', event => {
    if (event.target.matches('[data-goldy-speed]')) setSpeed(event.target.value);
  });
  document.addEventListener('click', event => {
    if (event.target.closest('[data-goldy-speed-reset]')) setSpeed(DEFAULT_SPEED);
    const legacySettings = event.target.closest('[data-route="settings"]');
    if (legacySettings) { event.preventDefault(); event.stopImmediatePropagation(); open(); return; }
    if (event.target.closest('#settings') && !window.__goldyAllowNativeSettingsClick) {
      event.preventDefault(); event.stopImmediatePropagation(); open();
    }
  }, true);
  window.addEventListener('storage', event => {
    if (event.key !== STORAGE_KEY) return;
    speed = readSpeed();
    updateControls();
    window.dispatchEvent(new CustomEvent('goldy:reading-speedchange', { detail: { speed } }));
  });
  window.WMGlobalSettings = {
    getReadingSpeed: () => speed,
    setReadingSpeed: setSpeed,
    speedControlMarkup,
    open
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addEntry, { once: true });
  else addEntry();
})();
