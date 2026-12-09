import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabaseReady = !!(SUPABASE_URL && SUPABASE_ANON_KEY);

if (!supabaseReady) {
  console.error('[Supabase] Kredensial belum dikonfigurasi.');
}

// Pelacakan status koneksi cloud (Supabase) untuk ditampilkan ke UI jika bermasalah
let cloudStatus = {
  ok: supabaseReady,
  reason: supabaseReady ? '' : 'Kredensial Supabase belum dikonfigurasi.',
  updatedAt: Date.now()
};
const cloudStatusListeners = new Set();

function formatCloudError(err) {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return 'Perangkat sedang offline (tidak ada koneksi internet).';
  }
  const msg = (err && (err.message || err.error_description || String(err))) || 'Kesalahan tidak diketahui';
  const lower = msg.toLowerCase();
  if (lower.includes('failed to fetch') || lower.includes('networkerror') || lower.includes('load failed') || lower.includes('fetch')) {
    return 'Server Supabase tidak dapat dijangkau. Cek koneksi internet atau status project Supabase.';
  }
  if (lower.includes('jwt') || lower.includes('apikey') || lower.includes('permission') || lower.includes('401') || lower.includes('403')) {
    return 'Akses Supabase ditolak (kunci API atau izin bermasalah).';
  }
  return `Gagal terhubung ke Supabase (${msg}).`;
}

function reportCloudStatus(ok, reason = '') {
  const prev = cloudStatus;
  if (prev.ok === ok && prev.reason === reason) return;
  cloudStatus = { ok, reason, updatedAt: Date.now() };
  cloudStatusListeners.forEach((fn) => {
    try { fn(cloudStatus); } catch (e) { console.error(e); }
  });
}

export function getCloudStatus() {
  return cloudStatus;
}

export function onCloudStatusChange(listener) {
  if (typeof listener !== 'function') return () => {};
  cloudStatusListeners.add(listener);
  try { listener(cloudStatus); } catch (e) { console.error(e); }
  return () => cloudStatusListeners.delete(listener);
}

export const supabase = supabaseReady
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { persistSession: false },
      realtime: { params: { eventsPerSecond: 10 } }
    })
  : null;

/**
 * Push state snapshot ke Supabase.
 * @param {object} state
 * @param {string} [customTimestamp] - ISO timestamp — jika diberikan, dipakai sebagai updated_at
 *   agar store bisa melacak push sendiri dan mengabaikan echo realtime-nya.
 */
export async function pushStateToSupabase(state, customTimestamp) {
  if (!supabaseReady) {
    reportCloudStatus(false, 'Kredensial Supabase belum dikonfigurasi.');
    return;
  }
  try {
    const payload = stripPhotosForSync(state);
    const updatedAt = customTimestamp || new Date().toISOString();
    const { error } = await supabase
      .from('app_state')
      .upsert(
        {
          shop_id: 'kas_juara_main',
          data: payload,
          updated_at: updatedAt
        },
        { onConflict: 'shop_id' }
      );
    if (error) {
      console.warn('[Supabase] Push gagal:', error.message);
      reportCloudStatus(false, formatCloudError(error));
      throw error;
    }
    reportCloudStatus(true, '');
    console.log('[Supabase] State berhasil disimpan ke cloud ✓');
  } catch (e) {
    reportCloudStatus(false, formatCloudError(e));
    throw e;
  }
}

/**
 * Tarik state terbaru dari Supabase.
 * Return: { data, updatedAt } atau null (jika tabel masih kosong)
 * Melempar error jika gagal terhubung ke server Supabase.
 */
export async function pullStateFromSupabase() {
  if (!supabaseReady) {
    reportCloudStatus(false, 'Kredensial Supabase belum dikonfigurasi.');
    throw new Error('Kredensial Supabase belum dikonfigurasi.');
  }
  try {
    const { data, error } = await supabase
      .from('app_state')
      .select('data, updated_at')
      .eq('shop_id', 'kas_juara_main')
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        reportCloudStatus(true, '');
        return null; // belum ada row (normal untuk database baru)
      }
      console.warn('[Supabase] Pull gagal:', error.message);
      reportCloudStatus(false, formatCloudError(error));
      throw error;
    }
    reportCloudStatus(true, '');
    return data ? { data: data.data, updatedAt: data.updated_at } : null;
  } catch (e) {
    console.warn('[Supabase] Pull exception:', e.message || e);
    reportCloudStatus(false, formatCloudError(e));
    throw e;
  }
}

/**
 * Berlangganan perubahan real-time dari Supabase.
 * Juga memulai polling setiap 30 detik sebagai fallback jika realtime terputus.
 *
 * @param {function} onUpdate - dipanggil dengan (newState, updatedAt)
 * @param {function} getLocalUpdatedAt - fungsi yang return timestamp lokal terakhir
 * @returns {function} unsubscribe + stop polling function
 */
export function subscribeToStateChanges(onUpdate, getLocalUpdatedAt) {
  if (!supabaseReady) return () => {};

  // --- Realtime subscription (semua events) ---
  const channel = supabase
    .channel('kas_juara_realtime_v2')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'app_state' },
      (payload) => {
        const record = payload.new || payload.record;
        if (!record || record.shop_id !== 'kas_juara_main') return;
        const remoteTs = record.updated_at;
        const localTs = typeof getLocalUpdatedAt === 'function' ? getLocalUpdatedAt() : null;
        // Skip jika update ini adalah milik kita sendiri (timestamp sama)
        if (localTs && remoteTs && localTs === remoteTs) {
          return; // Silent skip echo
        }
        // Silent realtime update tanpa console log
        // Teruskan remoteTs ke callback agar store bisa verifikasi lebih lanjut
        if (record.data) onUpdate(record.data, remoteTs);
      }
    )
    .subscribe((status) => {
      realtimeConnected = (status === 'SUBSCRIBED');
      console.log('[Supabase] Realtime channel status:', status);
    });

  // --- Polling fallback setiap 2 menit ---
  // Hanya aktif jika: tab visible DAN realtime tidak connected
  let realtimeConnected = false;
  let pollInterval = null;

  function startPolling() {
    if (pollInterval) return; // sudah jalan
    pollInterval = setInterval(async () => {
      // Skip jika tab tidak aktif (hemat baterai & data)
      if (document.hidden) return;
      // Skip jika realtime sudah connected
      if (realtimeConnected) return;
      try {
        const result = await pullStateFromSupabase();
        if (!result) return;
        const localTs = typeof getLocalUpdatedAt === 'function' ? getLocalUpdatedAt() : null;
        if (!localTs || (result.updatedAt && result.updatedAt > localTs)) {
          // Silent sync di background tanpa console log
          onUpdate(result.data, result.updatedAt);
        }
      } catch (e) { /* abaikan error polling */ }
    }, 120000); // 2 menit (hemat resource)
  }

  function stopPolling() {
    if (pollInterval) { clearInterval(pollInterval); pollInterval = null; }
  }

  // Mulai polling
  startPolling();

  // Pause polling saat tab tidak aktif, resume saat aktif kembali
  const onVisibilityChange = () => {
    if (document.hidden) {
      stopPolling();
    } else {
      startPolling();
    }
  };
  document.addEventListener('visibilitychange', onVisibilityChange);

  return () => {
    supabase.removeChannel(channel);
    stopPolling();
    document.removeEventListener('visibilitychange', onVisibilityChange);
  };
}

/**
 * Hapus foto (base64) dari state sebelum dikirim ke Supabase.
 */
function stripPhotosForSync(data) {
  const clone = JSON.parse(JSON.stringify(data || {}));
  const del = (it) => {
    if (!it || typeof it !== 'object') return;
    if (it.photo) delete it.photo;
    if (it.receiptPhoto) delete it.receiptPhoto;
    if (it.shoePhoto) delete it.shoePhoto;
  };
  (clone.transactions || []).forEach((t) => {
    del(t);
    if (Array.isArray(t.items)) t.items.forEach(del);
  });
  (clone.supplies || []).forEach((s) => {
    if (Array.isArray(s.items)) s.items.forEach(del);
  });
  (clone.products || []).forEach(del);
  return clone;
}
