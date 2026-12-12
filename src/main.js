import { store } from './store/store.js';
import { Router } from './router.js';
import { checkStorageHealth } from './utils/storage-monitor.js';
import { onCloudStatusChange, getCloudStatus } from './services/supabase.js';


// Setup live clock in mock status bar
function initLiveClock() {
  const clockEl = document.getElementById('live-clock');
  if (!clockEl) return;

  function updateClock() {
    const now = new Date();
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    clockEl.textContent = `${hours}:${minutes}`;
  }

  updateClock();
  setInterval(updateClock, 10000);
}

// Desktop View Mode - SIMPLIFIED: Always use wide mode (no switching)
function initDesktopViewSwitcher() {
  const frame = document.getElementById('phone-frame');
  if (!frame) return;

  // Force desktop-wide mode (680px) - no user switching
  frame.classList.add('desktop-wide');
  frame.classList.remove('desktop-phone');
  
  // No mode switcher buttons, no event listeners needed
  // Desktop will always display in wide mode (680px)
  console.log('[Desktop] Mode: Wide (680px) - Fixed');
}

// Minta penyimpanan persisten agar data tidak dibersihkan browser saat ruang menipis
async function requestPersistentStorage() {
  try {
    if (navigator.storage && typeof navigator.storage.persist === 'function') {
      const alreadyPersisted = typeof navigator.storage.persisted === 'function'
        ? await navigator.storage.persisted()
        : false;
      if (!alreadyPersisted) {
        await navigator.storage.persist();
      }
    }
  } catch (e) {
    /* diabaikan: ini hanya optimisasi agar data lebih tahan lama */
  }
}

// Versi app — ubah setiap deploy besar agar SW lama otomatis dihapus
const APP_VERSION = '2026.10.16-v12';
const VERSION_KEY = 'kas_juara_app_version';

async function forceUpdateIfNewVersion() {
  try {
    const savedVersion = localStorage.getItem(VERSION_KEY);
    if (savedVersion === APP_VERSION) return; // Tidak ada perubahan versi

    console.log('[App] Versi baru terdeteksi, membersihkan cache lama...');

    // Hapus semua SW cache lama
    if ('caches' in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map(k => caches.delete(k)));
    }

    // Unregister SW lama, biarkan yang baru mendaftar
    if ('serviceWorker' in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map(r => r.unregister()));
    }

    // Simpan versi baru
    localStorage.setItem(VERSION_KEY, APP_VERSION);

    // Reload sekali untuk pakai SW + JS baru
    if (savedVersion !== null) {
      // Hanya reload jika bukan pertama kali (ada versi lama)
      console.log('[App] Reload untuk memuat versi terbaru...');
      window.location.reload();
      return;
    }
  } catch (e) {
    console.warn('[App] Gagal force update:', e);
  }
}

// Global App Initialization
document.addEventListener('DOMContentLoaded', async () => {
  // Force update SW lama jika ada versi baru
  await forceUpdateIfNewVersion();

  initLiveClock();
  initDesktopViewSwitcher();
  requestPersistentStorage();

  // Terapkan background tersimpan sejak pertama buka app
  (function restoreBackground() {
    try {
      const BG_STORAGE_KEY = 'kas_juara_custom_background';
      const PRESET_STYLES = {
        'default':           { image: `url('./assets/background-sepatu-kulit.jpg')`, color: '#0d1f16' },
        'solid-black':       { image: 'none', color: '#000000' },
        'solid-green':       { image: 'none', color: '#0d1f16' },
        'solid-navy':        { image: 'none', color: '#0f172a' },
        'solid-brown':       { image: 'none', color: '#3d2619' },
        'gradient-sunset':   { image: 'linear-gradient(135deg,#1a0000,#3d1a00,#1f0a00)', color: '#1a0000' },
        'gradient-midnight': { image: 'linear-gradient(135deg,#0f0c29,#302b63,#24243e)', color: '#0f0c29' },
        'gradient-forest':   { image: 'linear-gradient(135deg,#0a2012,#1a4a2e,#0d2e1a)', color: '#0a2012' },
      };
      const saved = localStorage.getItem(BG_STORAGE_KEY);
      if (!saved) return;
      const bgData = JSON.parse(saved);
      const frame = document.getElementById('phone-frame');
      if (!frame) return;

      if (bgData.type === 'image') {
        frame.style.backgroundImage = `url(${bgData.value})`;
        frame.style.backgroundSize = 'cover';
        frame.style.backgroundPosition = 'center 30%';
        frame.style.backgroundRepeat = 'no-repeat';
        frame.style.backgroundColor = '#000';
      } else if (bgData.type === 'preset') {
        const style = PRESET_STYLES[bgData.value];
        if (style) {
          frame.style.backgroundImage = style.image;
          frame.style.backgroundSize = style.image !== 'none' ? 'cover' : '';
          frame.style.backgroundPosition = 'center 30%';
          frame.style.backgroundRepeat = 'no-repeat';
          frame.style.backgroundColor = style.color;
        }
      }
    } catch (e) { /* abaikan */ }
  })();

  // Create & Initialize Router
  const router = new Router(store, 'app');
  router.init();

  // Make router and store available for debugging if needed
  window.__APP_ROUTER__ = router;
  window.__APP_STORE__ = store;

  // Inisialisasi banner peringatan status koneksi Supabase
  initCloudStatusBanner(store);

  // Cek kondisi storage 5 detik setelah app tampil (tidak block UI)
  setTimeout(async () => {
    try {
      const health = checkStorageHealth();
      if (health.status === 'critical' || health.status === 'warning') {
        const { showToast } = await import('./components/toast.js');
        showToast(health.message, health.status === 'critical' ? 'error' : 'warning', 7000);
      }
      if (health.status !== 'ok') {
        console.warn('[Storage]', health.message, health.detail);
      }
    } catch (e) { /* diabaikan */ }
  }, 5000);
});

function initCloudStatusBanner(appStore) {
  const banner = document.getElementById('cloud-status-banner');
  const detailEl = document.getElementById('cloud-status-detail');
  const retryBtn = document.getElementById('cloud-retry-btn');
  const dismissBtn = document.getElementById('cloud-dismiss-btn');
  if (!banner) return;

  let hadError = false;
  let dismissedReason = null;

  function refreshBanner() {
    const status = getCloudStatus();
    const pendingInfo = appStore.getPendingSync ? appStore.getPendingSync() : { pending: false, count: 0 };
    const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;

    if (isOffline || !status.ok) {
      hadError = true;
      const reason = isOffline ? 'Perangkat sedang offline (tidak ada internet).' : (status.reason || 'Koneksi ke Supabase terputus.');
      const pendingNote = pendingInfo.pending
        ? ` ${pendingInfo.count} perubahan tersimpan lokal & akan otomatis ter-upload saat online.`
        : ' Data sementara tersimpan di perangkat ini.';
      if (detailEl) detailEl.textContent = reason + pendingNote;
      if (dismissedReason !== reason) {
        banner.classList.remove('hidden');
      }
    } else if (pendingInfo.pending) {
      if (detailEl) {
        detailEl.textContent = `Menunggu sinkronisasi ${pendingInfo.count} perubahan lokal ke Supabase...`;
      }
      banner.classList.remove('hidden');
    } else {
      banner.classList.add('hidden');
      dismissedReason = null;
    }
  }

  onCloudStatusChange(async (status) => {
    refreshBanner();
    if (status.ok && hadError && (typeof navigator === 'undefined' || navigator.onLine !== false)) {
      hadError = false;
      try {
        const { showToast } = await import('./components/toast.js');
        showToast('Koneksi cloud Supabase pulih & tersinkron ✓', 'success', 3500);
      } catch (e) { /* diabaikan */ }
    }
  });

  window.addEventListener('kas-pending-sync-change', refreshBanner);
  window.addEventListener('offline', refreshBanner);

  if (dismissBtn) {
    dismissBtn.addEventListener('click', () => {
      const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
      dismissedReason = (isOffline ? 'Perangkat sedang offline (tidak ada internet).' : getCloudStatus().reason) || '__dismissed__';
      banner.classList.add('hidden');
    });
  }

  if (retryBtn) {
    retryBtn.addEventListener('click', async () => {
      dismissedReason = null;
      retryBtn.disabled = true;
      const prevText = retryBtn.textContent;
      retryBtn.textContent = 'Mencoba...';
      try {
        await appStore.retryCloudSync();
        refreshBanner();
      } catch (e) {
        try {
          const { showToast } = await import('./components/toast.js');
          showToast('Masih gagal terhubung ke Supabase. Cek internet atau status server.', 'error', 4000);
        } catch (_) { /* diabaikan */ }
      } finally {
        retryBtn.disabled = false;
        retryBtn.textContent = prevText;
      }
    });
  }

  window.addEventListener('online', () => {
    refreshBanner();
    const pendingInfo = appStore.getPendingSync ? appStore.getPendingSync() : { pending: false };
    if (!getCloudStatus().ok || pendingInfo.pending) {
      appStore.retryCloudSync().then(() => refreshBanner()).catch(() => {});
    }
  });

  refreshBanner();
}

