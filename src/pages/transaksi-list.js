import { formatRupiah, parseRupiah } from '../store/store.js';
import { renderHeader, bindHeaderEvents } from '../components/header.js';
import { showToast } from '../components/toast.js';

export function renderTransaksiListPage(store, filterType = 'all', isAdmin = true) {
  const isKasir = store.isKasir ? store.isKasir() : false;
  const canAddTransaction = isAdmin || isKasir;
  const summary = store.getBalanceSummary();
  const transactions = store.getTransactions();
  const salesCount = transactions.filter((t) => {
    if (t.type !== 'masuk') return false;
    const isInvestor = ['Dana Investor', 'Bagi Hasil Investor', 'Bagi Hasil Pengelola', 'Pengembalian Modal Investor'].includes(t.category) ||
      t.sourceType === 'investor' ||
      t.sourceType === 'investor_payout';
    return !isInvestor;
  }).length;
  const paymentStats = store.getPaymentVerificationStats ? store.getPaymentVerificationStats() : null;
  const activeLiveSession = store.getActiveLiveSession ? store.getActiveLiveSession() : 'Sesi 1';
  const cycleSessions = store.getCycleSessionNames ? store.getCycleSessionNames() : [activeLiveSession];
  const currentCycleId = store.getLiveCycleId ? store.getLiveCycleId() : 1;
  const initialSession = isKasir ? activeLiveSession : 'all';
  const initialSessionStats = (initialSession !== 'all' && store.getCycleSessionReport)
    ? store.getCycleSessionReport(initialSession, currentCycleId)
    : null;
  const initialMasukTotal = initialSessionStats ? initialSessionStats.totalOmzet : summary.totalMasuk;
  const initialMasukCount = initialSessionStats ? initialSessionStats.countTrx : (isKasir ? salesCount : summary.countMasuk);
  const initialMasukSubtitle = initialSessionStats
    ? `${initialSession} • Aktif (${initialSessionStats.totalPasang} Psg)`
    : 'Penjualan & Piutang';

  return `
    <div class="page-fade-in flex-1 flex flex-col w-full bg-surface pb-6">
      ${renderHeader({
        title: 'Buku Transaksi',
        badge: 'Harian',
        subtitle: 'Catatan Pemasukan & Pengeluaran'
      })}

      <div class="flex flex-col w-full px-4 pt-3 pb-6 gap-3.5">
        <!-- Sesi Live Switcher & Tutup Sesi -->
        <section class="glass-card glass-sheen rounded-xl p-2.5 flex flex-col gap-2">
          <div class="flex items-center justify-between gap-2 flex-wrap">
            <div class="flex items-center gap-1.5 min-w-0">
              <span class="material-symbols-outlined text-[16px] text-primary shrink-0">live_tv</span>
              <span class="font-label-sm text-[11px] font-bold text-on-surface">Sesi Aktif:</span>
              <span class="px-2 py-0.5 rounded-full glass-seg-active text-primary font-bold text-[11px] flex items-center gap-1">
                <span class="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                <span>${activeLiveSession}</span>
              </span>
            </div>
            <div class="flex items-center gap-1.5">
              ${(isAdmin || isKasir) ? `
                <button
                  type="button"
                  id="btn-close-live-session"
                  class="px-2.5 py-1 rounded-lg glass-amber text-amber-900 font-bold text-[10px] flex items-center gap-1 active:scale-95 transition-all"
                  title="Tutup ${activeLiveSession} dan lanjut ke sesi berikutnya"
                >
                  <span class="material-symbols-outlined text-[13px]">lock_clock</span>
                  <span>Tutup ${activeLiveSession}</span>
                </button>
              ` : ''}
              ${isAdmin ? `
                <button
                  type="button"
                  id="btn-reset-live-sessions"
                  class="px-2 py-1 rounded-lg glass-rose text-rose-800 font-bold text-[10px] flex items-center gap-1 active:scale-95 transition-all"
                  title="Reset penomoran sesi kembali ke Sesi 1"
                >
                  <span class="material-symbols-outlined text-[13px]">restart_alt</span>
                  <span>Reset Sesi</span>
                </button>
              ` : ''}
            </div>
          </div>

          <div class="flex items-center gap-1 overflow-x-auto pb-0.5">
            <button
              type="button"
              data-session-tab="all"
              class="session-tab-btn shrink-0 py-1.5 px-2.5 rounded-lg font-label-md text-[11px] transition-all text-center ${initialSession === 'all' ? 'glass-seg-active text-primary font-bold' : 'text-on-surface-variant'}"
            >
              Semua
            </button>
            ${cycleSessions.map((sesi) => {
              const isClosed = store.isLiveSessionClosed ? store.isLiveSessionClosed(sesi) : false;
              const isActive = sesi === activeLiveSession;
              return `
                <button
                  type="button"
                  data-session-tab="${sesi}"
                  class="session-tab-btn shrink-0 py-1.5 px-2.5 rounded-lg font-label-md text-[11px] transition-all text-center flex items-center gap-1 ${initialSession === sesi ? 'glass-seg-active text-primary font-bold' : 'text-on-surface-variant'}"
                >
                  <span>${sesi}</span>
                  ${isClosed ? `<span class="material-symbols-outlined text-[11px] text-amber-600">lock</span>` : (isActive ? `<span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>` : '')}
                </button>
              `;
            }).join('')}
          </div>
          <span id="active-session-hint" class="text-[10px] text-on-surface-variant px-0.5">
            ${initialSession === 'all' ? `Menampilkan semua transaksi • Input masuk ke ${activeLiveSession}` : (initialSession === activeLiveSession ? `Sedang mencatat di ${activeLiveSession}` : `Mode lihat ${initialSession} (Terkunci)`)}
          </span>
        </section>

        <!-- KPI Summary Cards -->
        <section class="grid ${isKasir ? 'grid-cols-1' : 'grid-cols-2'} gap-2.5">
          <!-- Masuk -->
          <div class="glass-emerald glass-sheen rounded-xl p-3 flex flex-col justify-between">
            <div class="flex items-center justify-between">
              <span class="font-label-sm text-xs text-emerald-900 font-bold uppercase tracking-wider flex items-center gap-1">
                <span class="material-symbols-outlined text-[15px] text-emerald-700">arrow_downward</span>
                Masuk
              </span>
              <span id="kpi-trx-count-masuk" class="font-label-sm text-[10px] text-on-surface-variant glass-chip px-1.5 py-0.5 rounded-full">${initialMasukCount} Trx</span>
            </div>
            <div class="mt-2">
              <span id="kpi-trx-total-masuk" class="font-headline-sm text-base font-bold text-emerald-800 block font-tabular font-bold">+${formatRupiah(initialMasukTotal, '')}</span>
              <span id="kpi-trx-masuk-label" class="font-body-sm text-[11px] text-on-surface-variant mt-0.5 block truncate">${initialMasukSubtitle}</span>
            </div>
          </div>

          ${isKasir ? '' : `
          <!-- Keluar -->
          <div class="glass-rose glass-sheen rounded-xl p-3 flex flex-col justify-between">
            <div class="flex items-center justify-between">
              <span class="font-label-sm text-xs text-rose-950 font-bold uppercase tracking-wider flex items-center gap-1">
                <span class="material-symbols-outlined text-[15px] text-rose-700">arrow_upward</span>
                Keluar
              </span>
              <span id="kpi-trx-count-keluar" class="font-label-sm text-[10px] text-on-surface-variant glass-chip px-1.5 py-0.5 rounded-full">${summary.countKeluar} Trx</span>
            </div>
            <div class="mt-2">
              <span id="kpi-trx-total-keluar" class="font-headline-sm text-base font-bold text-rose-800 block font-tabular font-bold">-${formatRupiah(summary.totalKeluar, '')}</span>
              <span class="font-body-sm text-[11px] text-on-surface-variant mt-0.5 block truncate">Operasional & Belanja</span>
            </div>
          </div>
          `}
        </section>

        <!-- Button Catat Transaksi Baru (Admin & Kasir) -->
        ${canAddTransaction ? `<button 
          type="button" 
          id="btn-goto-tambah-trx"
          class="glass-primary glass-btn glass-sheen w-full h-12 text-primary-btn rounded-xl flex items-center justify-center gap-2 font-label-md text-sm active:scale-[0.99]"
        >
          <span class="material-symbols-outlined text-[20px]">add_circle</span>
          <span class="font-bold">+ Catat Transaksi Baru</span>
        </button>` : `<div class="w-full h-9 rounded-xl glass-panel flex items-center justify-center gap-1.5 text-on-surface-variant font-label-md text-xs">
          <span class="material-symbols-outlined text-[15px]">visibility</span>
          <span>Mode Lihat Saja — Atasan tidak bisa menambah transaksi</span>
        </div>`}

        <!-- Search Bar -->
        <div class="relative w-full flex items-center">
          <div class="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-on-surface-variant">
            <span class="material-symbols-outlined text-[20px]">search</span>
          </div>
          <input 
            type="text" 
            id="trx-search-input"
            placeholder="Cari transaksi, nota, pembeli, keterangan..." 
            class="glass-input w-full pl-10 pr-4 py-2.5 text-on-surface font-body-md text-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-on-tertiary-container transition-all"
          />
        </div>

        <!-- Segmented Type Tabs (Semua / Masuk / Keluar / Perlu Cek) -->
        <div class="glass-track p-1 rounded-xl flex items-center gap-1 overflow-x-auto">
          <button 
            type="button" 
            data-tab="all" 
            class="tab-btn flex-none py-1.5 px-2.5 rounded-lg ${filterType === 'all' ? 'glass-seg-active text-on-surface font-bold' : 'text-on-surface-variant'} font-label-md text-xs transition-all text-center flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <span>Semua</span>
            <span class="px-1.5 py-0.2 rounded-full glass-chip text-on-surface text-[10px] font-bold">${isKasir ? salesCount : transactions.length}</span>
          </button>
          <button 
            type="button" 
            data-tab="masuk" 
            class="tab-btn flex-none py-1.5 px-2.5 rounded-lg ${filterType === 'masuk' ? 'glass-seg-active text-emerald-800 font-bold' : 'text-on-surface-variant'} font-label-md text-xs transition-all text-center flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <span>Kas Masuk</span>
            <span class="px-1.5 py-0.2 rounded-full glass-chip text-emerald-800 text-[10px] font-bold">${isKasir ? salesCount : summary.countMasuk}</span>
          </button>
          ${isKasir ? '' : `
          <button 
            type="button" 
            data-tab="keluar" 
            class="tab-btn flex-none py-1.5 px-2.5 rounded-lg ${filterType === 'keluar' ? 'glass-seg-active text-rose-800 font-bold' : 'text-on-surface-variant'} font-label-md text-xs transition-all text-center flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <span>Kas Keluar</span>
            <span class="px-1.5 py-0.2 rounded-full glass-chip text-rose-800 text-[10px] font-bold">${summary.countKeluar}</span>
          </button>
          ${paymentStats && paymentStats.pending.count > 0 ? `
          <button 
            type="button" 
            data-tab="pending" 
            class="tab-btn flex-none py-1.5 px-2.5 rounded-lg ${filterType === 'pending' ? 'glass-seg-active text-amber-800 font-bold' : 'text-on-surface-variant'} font-label-md text-xs transition-all text-center flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <span class="material-symbols-outlined text-[14px]">warning</span>
            <span>Perlu Cek</span>
            <span class="px-1.5 py-0.2 rounded-full bg-amber-500/30 text-amber-900 text-[10px] font-bold animate-pulse">${paymentStats.pending.count}</span>
          </button>
          ` : ''}
          `}
        </div>

        <!-- Bulk Verification Bar (hanya muncul di tab pending) -->
        <div id="bulk-verification-bar" class="${filterType === 'pending' ? '' : 'hidden'} glass-amber glass-sheen rounded-xl p-2.5 flex items-center justify-between">
          <div class="flex items-center gap-2">
            <input 
              type="checkbox" 
              id="select-all-checkbox"
              class="w-4 h-4 rounded border-2 border-amber-700 text-amber-700 focus:ring-amber-500 cursor-pointer"
            />
            <label for="select-all-checkbox" class="text-xs font-bold text-amber-900 cursor-pointer">
              Pilih Semua (<span id="selected-count">0</span>)
            </label>
          </div>
          <div class="flex items-center gap-1.5">
            <button 
              type="button" 
              id="bulk-verify-btn"
              class="glass-emerald glass-btn px-2.5 py-1 rounded-lg text-emerald-800 text-[11px] font-bold flex items-center gap-1 disabled:opacity-50 disabled:cursor-not-allowed"
              disabled
            >
              <span class="material-symbols-outlined text-[14px]">check_circle</span>
              <span>Tandai Terverifikasi</span>
            </button>
            <button 
              type="button" 
              id="bulk-problematic-btn"
              class="glass-rose glass-btn px-2.5 py-1 rounded-lg text-rose-800 text-[11px] font-bold flex items-center gap-1 disabled:opacity-50 disabled:cursor-not-allowed"
              disabled
            >
              <span class="material-symbols-outlined text-[14px]">error</span>
              <span>Ada Kendala</span>
            </button>
          </div>
        </div>

        <!-- Transaction List Stream -->
        <div id="trx-stream-container" class="flex flex-col gap-2.5">
          <!-- Dynamically populated -->
        </div>
      </div>
    </div>
  `;
}



export function initTransaksiListPage(router, store, initialFilter = 'all', isAdmin = true) {
  bindHeaderEvents(router);
  const isKasir = store.isKasir ? store.isKasir() : false;

  // Add-Item bottom sheet state
  let addItemTargetTrxId = null;

  // Inject add-item bottom sheet modal into phone frame
  const phoneFrame = document.getElementById('phone-frame') || document.body;
  let modal = document.getElementById('add-item-modal');
  if (modal && modal.parentElement !== phoneFrame) {
    modal.remove();
    modal = null;
  }

  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'add-item-modal';
    modal.className = 'hidden absolute inset-0 z-50 flex items-end justify-center overflow-hidden';
    modal.innerHTML = `
      <div class="absolute inset-0 bg-black/60 backdrop-blur-xs transition-opacity duration-200" id="add-item-modal-backdrop"></div>
      <div class="relative w-full max-w-[430px] glass-sheet rounded-t-3xl p-4 pb-6 flex flex-col gap-3.5 max-h-[88%] overflow-y-auto z-10 animate-in fade-in slide-in-from-bottom duration-200">
        <!-- Header -->
        <div class="flex items-center justify-between border-b border-white/55 pb-3">
          <div class="flex items-center gap-2.5">
            <div class="w-8 h-8 rounded-full glass-chip text-primary flex items-center justify-center shrink-0">
              <span class="material-symbols-outlined text-[19px]">add_shopping_cart</span>
            </div>
            <div>
              <h3 class="font-headline-sm text-sm font-bold text-on-surface">Tambah Barang ke Transaksi</h3>
              <p id="add-item-modal-subtitle" class="text-[11px] text-on-surface-variant font-medium">Tambah barang susulan ke nota</p>
            </div>
          </div>
          <button type="button" id="btn-close-add-item-modal" class="p-1.5 rounded-full glass-chip-btn text-on-surface-variant">
            <span class="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>

        <!-- Form Fields -->
        <div class="flex flex-col gap-3">
          <!-- Nama Barang / Keterangan (Opsional) -->
          <div class="flex flex-col gap-1">
            <div class="flex items-center justify-between">
              <label class="font-label-md text-xs text-on-surface font-bold flex items-center gap-1.5">
                <span class="material-symbols-outlined text-primary text-[16px]">description</span>
                <span>Nama Barang / Keterangan</span>
              </label>
              <span class="text-[10px] text-on-surface-variant">Opsional</span>
            </div>
            <input 
              type="text" 
              id="add-item-name" 
              placeholder="Contoh: Tambahan Boots / Sneakers (boleh kosong)..." 
              class="glass-input w-full px-3.5 py-2.5 rounded-xl text-on-surface text-xs focus:outline-none focus:ring-2 focus:ring-on-tertiary-container transition-all"
            />
          </div>

          <!-- Jumlah Pasang -->
          <div class="flex flex-col gap-1">
            <div class="flex items-center justify-between">
              <label class="font-label-md text-xs text-on-surface font-bold flex items-center gap-1.5">
                <span class="material-symbols-outlined text-primary text-[16px]">tag</span>
                <span>Jumlah Pasang</span>
              </label>
              <span class="text-[10px] text-primary font-semibold">Mengurangi stok global</span>
            </div>
            <input 
              type="number" 
              id="add-item-qty" 
              min="1" 
              max="999999" 
              value="1" 
              inputmode="numeric" 
              class="glass-input w-full px-3.5 py-2.5 rounded-xl text-on-surface font-bold text-sm font-tabular focus:outline-none focus:ring-2 focus:ring-on-tertiary-container" 
            />
          </div>

          <!-- Total Harga Bayar Tambahan -->
          <div class="flex flex-col gap-1">
            <div class="flex items-center justify-between">
              <label class="font-label-md text-xs text-on-surface font-bold flex items-center gap-1.5">
                <span class="material-symbols-outlined text-primary text-[16px]">payments</span>
                <span>Total Harga Bayar Tambahan (Rp)</span>
              </label>
              <span class="text-[10px] text-on-surface-variant font-medium">Total nominal tambahan</span>
            </div>
            <div class="relative">
              <span class="absolute left-3.5 top-2.5 text-xs text-on-surface-variant font-bold">Rp</span>
              <input 
                type="text" 
                id="add-item-price" 
                inputmode="numeric" 
                placeholder="0" 
                class="glass-input w-full pl-9 pr-3 py-2.5 rounded-xl text-on-surface font-bold text-sm font-tabular focus:outline-none focus:ring-2 focus:ring-on-tertiary-container" 
              />
            </div>
          </div>
        </div>

        <!-- Action Buttons -->
        <div class="flex flex-col gap-2 pt-1">
          <button type="button" id="btn-confirm-add-item" class="glass-primary glass-btn glass-sheen w-full h-12 text-primary-btn rounded-xl font-label-md text-sm font-bold flex items-center justify-center gap-2">
            <span class="material-symbols-outlined text-[19px]">check_circle</span>
            <span>Simpan Tambahan Barang</span>
          </button>
          <button type="button" id="btn-open-full-edit-from-modal" class="w-full py-1.5 text-center text-xs font-semibold text-primary hover:underline flex items-center justify-center gap-1 active:scale-95 transition-all">
            <span class="material-symbols-outlined text-[16px]">edit_note</span>
            <span>Buka di Lembar Transaksi Lengkap</span>
          </button>
        </div>
      </div>
    `;
    phoneFrame.appendChild(modal);
  }
  const fullEditFromModalBtn = modal.querySelector('#btn-open-full-edit-from-modal');
  if (fullEditFromModalBtn) {
    fullEditFromModalBtn.classList.toggle('hidden', isKasir);
  }

  // Lightbox preview foto bukti transaksi / foto sepatu
  let photoLightbox = document.getElementById('trx-photo-lightbox');
  if (photoLightbox && photoLightbox.parentElement !== phoneFrame) {
    photoLightbox.remove();
    photoLightbox = null;
  }
  if (!photoLightbox) {
    photoLightbox = document.createElement('div');
    photoLightbox.id = 'trx-photo-lightbox';
    photoLightbox.className = 'hidden fixed inset-0 z-[120] bg-black/90 backdrop-blur-sm flex flex-col items-center justify-center p-4';
    photoLightbox.innerHTML = `
      <div class="w-full max-w-[420px] flex items-center justify-between text-white mb-3">
        <span id="trx-lightbox-title" class="text-sm font-bold truncate">Foto Transaksi</span>
        <button type="button" id="btn-close-trx-lightbox" class="p-2 rounded-full bg-white/15 hover:bg-white/25 text-white active:scale-95">
          <span class="material-symbols-outlined text-[20px]">close</span>
        </button>
      </div>
      <img id="trx-lightbox-img" src="" alt="Preview" class="max-w-full max-h-[75vh] rounded-2xl object-contain border border-white/20 shadow-2xl" />
    `;
    phoneFrame.appendChild(photoLightbox);
  }

  let currentFilter = initialFilter;
  let currentSession = isKasir ? (store.getActiveLiveSession ? store.getActiveLiveSession() : 'Sesi 1') : 'all';
  let searchQuery = '';
  // Transaksi yang sedang dibuka breakdown-nya (agar tetap terbuka saat pencarian/filter berubah)
  const expandedTrx = new Set();

  // ============= RENDERING FUNCTIONS (inside initTransaksiListPage scope) =============

  function renderSingleTransaction(trx) {
    const isMasuk = trx.type === 'masuk';
    const isOpen = expandedTrx.has(trx.id);
    // SEMUA transaksi masuk perlu verifikasi (kecuali investor)
    const isInvestor = ['Dana Investor', 'Bagi Hasil Investor', 'Bagi Hasil Pengelola', 'Pengembalian Modal Investor'].includes(trx.category) || 
                      trx.sourceType === 'investor' || 
                      trx.sourceType === 'investor_payout';
    const needsVerification = isMasuk && !isInvestor;
    const verificationStatus = trx.paymentVerification ? trx.paymentVerification.status : null;
    const showCheckbox = isAdmin && currentFilter === 'pending' && needsVerification && verificationStatus === 'pending';
    
    return `
      <div class="glass-card glass-sheen rounded-xl p-2.5 flex flex-col gap-2 hover:border-white/80 transition-all ${verificationStatus === 'problematic' ? 'border-l-4 border-rose-500' : (verificationStatus === 'verified' ? 'border-l-4 border-emerald-500' : '')}">
        <!-- Header: Icon + Title + Amount -->
        <div class="flex items-start justify-between gap-2">
          <div class="flex items-start gap-2 min-w-0 flex-1">
            ${showCheckbox ? `
              <input 
                type="checkbox" 
                class="verify-checkbox w-4 h-4 rounded border-2 border-amber-700 text-amber-700 focus:ring-amber-500 cursor-pointer mt-0.5 shrink-0"
                data-trx-id="${trx.id}"
              />
            ` : ''}
            ${(trx.receiptPhoto || trx.shoePhoto || trx.photo) ? `
              <img src="${trx.receiptPhoto || trx.shoePhoto || trx.photo}" alt="Foto" data-preview-photo="${trx.receiptPhoto || trx.shoePhoto || trx.photo}" data-preview-title="${trx.receiptPhoto ? 'Bukti Transaksi' : 'Foto Sepatu'}" class="w-8 h-8 rounded-lg object-cover shrink-0 border border-surface-container-high shadow-xs cursor-pointer" />
            ` : `
              <div class="w-8 h-8 rounded-lg ${isMasuk ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'} flex items-center justify-center shrink-0">
                <span class="material-symbols-outlined text-[16px]">${isMasuk ? 'arrow_downward' : 'arrow_upward'}</span>
              </div>
            `}
            <div class="flex flex-col min-w-0 flex-1">
              <span class="font-title-ledger text-xs font-bold text-on-surface truncate">${trx.title}</span>
              <span class="text-[9px] text-on-surface-variant/70">${trx.date ? (() => { try { const d = new Date(trx.date + 'T00:00:00'); return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }) + ' • '; } catch(e) { return trx.date + ' • '; } })() : ''}${trx.time}</span>
            </div>
          </div>

          <div class="flex flex-col items-end shrink-0">
            <span class="font-currency-item text-xs font-bold ${isMasuk ? 'text-emerald-700' : 'text-rose-700'} font-tabular">
              ${isMasuk ? '+' : '-'}${formatRupiah(trx.amount, '')}
            </span>
          </div>
        </div>

        <!-- Badge Row: Status, Buyer, Ongkir, Kondisi, Category -->
        <div class="flex items-center gap-1 flex-wrap">
          ${trx.liveSession ? `
            <span class="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-primary/15 text-primary border border-primary/30 font-bold text-[9px]">
              <span class="material-symbols-outlined text-[10px]">live_tv</span>
              <span>${trx.liveSession}</span>
            </span>
          ` : ''}
          ${trx.cashierName ? `
            <span class="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md glass-chip text-on-surface-variant font-semibold text-[9px]">
              <span class="material-symbols-outlined text-[10px]">badge</span>
              <span>${trx.cashierName}</span>
            </span>
          ` : ''}
          ${verificationStatus ? `
            <span class="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md font-bold text-[9px] ${
              verificationStatus === 'verified' ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' : 
              verificationStatus === 'problematic' ? 'bg-rose-100 text-rose-800 border border-rose-300' : 
              'bg-amber-100 text-amber-800 border border-amber-300'
            }">
              <span class="material-symbols-outlined text-[10px]">${
                verificationStatus === 'verified' ? 'check_circle' : 
                verificationStatus === 'problematic' ? 'error' : 
                'schedule'
              }</span>
              <span>${
                verificationStatus === 'verified' ? 'Terverifikasi' : 
                verificationStatus === 'problematic' ? 'Kendala' : 
                'Perlu Cek'
              }</span>
            </span>
          ` : ''}
          
          ${trx.buyer ? `
            <span class="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md glass-chip text-on-secondary-fixed font-bold text-[9px]">
              <span class="material-symbols-outlined text-[10px]">person</span>
              <span>${trx.buyer}</span>
            </span>
          ` : ''}

          ${trx.ongkir ? `
            <span class="inline-flex items-center px-1.5 py-0.5 rounded-md font-bold text-[9px] glass-chip ${trx.ongkir === 'FO' ? 'text-emerald-900' : (trx.ongkir === 'COD' ? 'text-amber-900' : 'text-orange-900')}">
              ${trx.ongkir}
            </span>
          ` : ''}

          ${trx.kondisi ? `
            <span class="inline-flex items-center px-1.5 py-0.5 rounded-md font-bold text-[9px] glass-chip ${trx.kondisi === 'Minus' ? 'text-amber-800' : 'text-emerald-800'}">
              ${trx.kondisi === 'Minus' ? '⚠ Minus' : '✓ Bagus'}
            </span>
          ` : ''}

          ${!isMasuk && trx.category ? `
            <span class="inline-flex items-center px-1.5 py-0.5 rounded-md glass-chip text-rose-900 font-bold text-[9px]">
              ${trx.category}
            </span>
          ` : ''}
        </div>

        <!-- Notes Section -->
        ${trx.paymentVerification && trx.paymentVerification.notes ? `
          <div class="text-[9px] text-rose-700 italic px-2 py-1 bg-rose-50/50 rounded">
            💬 ${trx.paymentVerification.notes}
          </div>
        ` : ''}

        ${trx.note ? `
          <div class="text-[9px] text-on-surface-variant italic px-2 py-1 bg-surface-container/30 rounded">
            📝 ${trx.note}
          </div>
        ` : ''}

        <!-- Action Buttons Row -->
        ${(['Dana Investor', 'Bagi Hasil Investor', 'Bagi Hasil Pengelola', 'Pengembalian Modal Investor'].includes(trx.category) || trx.sourceType === 'investor' || trx.sourceType === 'investor_payout') ? `
          <div class="flex items-center justify-center gap-1 pt-1.5 border-t border-white/30">
            <span class="inline-flex items-center gap-0.5 px-2 py-1 rounded-md bg-amber-100/80 text-amber-800 text-[10px] font-semibold border border-amber-300/60">
              <span class="material-symbols-outlined text-[12px]">handshake</span>
              <span>🔒 Dikelola di Menu Investor</span>
            </span>
          </div>
        ` : isAdmin ? `
          <div class="flex flex-col gap-1.5 pt-1.5 border-t border-white/30">
            ${needsVerification ? `
              <!-- Verification Buttons -->
              <div class="flex items-center gap-1">
                ${verificationStatus === 'pending' || !verificationStatus ? `
                  <button
                    type="button"
                    data-verify-trx="${trx.id}"
                    data-action="verified"
                    class="glass-emerald glass-btn flex-1 inline-flex items-center justify-center gap-0.5 px-2 py-1 rounded-md text-emerald-700 text-[10px] font-semibold"
                  >
                    <span class="material-symbols-outlined text-[12px]">check_circle</span>
                    <span>Sudah di Mutasi</span>
                  </button>
                  <button
                    type="button"
                    data-verify-trx="${trx.id}"
                    data-action="problematic"
                    class="glass-rose glass-btn flex-1 inline-flex items-center justify-center gap-0.5 px-2 py-1 rounded-md text-rose-700 text-[10px] font-semibold"
                  >
                    <span class="material-symbols-outlined text-[12px]">error</span>
                    <span>Ada Kendala</span>
                  </button>
                ` : `
                  <button
                    type="button"
                    data-reset-verify="${trx.id}"
                    class="glass-amber glass-btn flex-1 inline-flex items-center justify-center gap-0.5 px-2 py-1 rounded-md text-amber-700 text-[10px] font-semibold"
                  >
                    <span class="material-symbols-outlined text-[12px]">refresh</span>
                    <span>Reset Verifikasi</span>
                  </button>
                `}
              </div>
            ` : ''}
            
            <!-- Standard Action Buttons -->
            <div class="flex items-center gap-1">
              ${isMasuk ? `
                <button
                  type="button"
                  data-add-item-trx="${trx.id}"
                  class="glass-emerald glass-btn flex-1 inline-flex items-center justify-center gap-0.5 px-2 py-1 rounded-md text-emerald-700 text-[10px] font-semibold"
                >
                  <span class="material-symbols-outlined text-[12px]">add_shopping_cart</span>
                  <span>+ Barang</span>
                </button>
              ` : ''}
              <button 
                type="button" 
                data-edit-trx="${trx.id}"
                data-type="${trx.type}"
                class="glass-chip-btn flex-1 inline-flex items-center justify-center gap-0.5 px-2 py-1 rounded-md text-primary text-[10px] font-semibold"
              >
                <span class="material-symbols-outlined text-[12px]">edit</span>
                <span>Edit</span>
              </button>
              <button 
                type="button" 
                data-delete-trx="${trx.id}"
                class="glass-rose glass-btn flex-1 inline-flex items-center justify-center gap-0.5 px-2 py-1 rounded-md text-rose-700 text-[10px] font-semibold"
              >
                <span class="material-symbols-outlined text-[12px]">delete</span>
                <span>Hapus</span>
              </button>
            </div>
          </div>
        ` : isKasir ? (isMasuk ? (() => {
          const activeSesi = store.getActiveLiveSession ? store.getActiveLiveSession() : 'Sesi 1';
          const cycleId = store.getLiveCycleId ? store.getLiveCycleId() : 1;
          const isClosed = store.isLiveSessionClosed ? store.isLiveSessionClosed(trx.liveSession) : false;
          const isSameActiveSession = trx.liveSession === activeSesi && !isClosed && (trx.liveCycleId || 1) === cycleId;
          return isSameActiveSession ? `
          <div class="flex items-center gap-1 pt-1.5 border-t border-white/30">
            <button
              type="button"
              data-add-item-trx="${trx.id}"
              class="glass-emerald glass-btn flex-1 inline-flex items-center justify-center gap-0.5 px-2 py-1 rounded-md text-emerald-700 text-[10px] font-semibold"
            >
              <span class="material-symbols-outlined text-[12px]">add_shopping_cart</span>
              <span>+ Barang</span>
            </button>
          </div>
          ` : `
          <div class="flex items-center justify-center gap-1 pt-1.5 border-t border-white/30">
            <span class="inline-flex items-center gap-0.5 px-2 py-1 rounded-md text-on-surface-variant text-[9px]">
              <span class="material-symbols-outlined text-[10px]">lock</span>
              <span>Terkunci (${trx.liveSession || 'Sesi Lain'})</span>
            </span>
          </div>
          `;
        })() : '') : `
          <div class="flex items-center justify-center gap-1 pt-1.5 border-t border-white/30">
            <span class="inline-flex items-center gap-0.5 px-2 py-1 rounded-md text-on-surface-variant text-[9px]">
              <span class="material-symbols-outlined text-[10px]">lock</span>
              <span>Mode Lihat Saja (Read-only)</span>
            </span>
          </div>
        `}

        ${trx.items && trx.items.length > 0 ? `
          <button
            type="button"
            class="btn-toggle-items-breakdown w-full flex items-center justify-between gap-1.5 text-[10px] pt-1.5 border-t border-white/45 active:scale-[0.99] transition-all"
            data-target="breakdown-${trx.id}"
            data-trx-id="${trx.id}"
            aria-expanded="${isOpen ? 'true' : 'false'}"
            aria-controls="breakdown-${trx.id}"
          >
            <span class="flex items-center gap-1 min-w-0">
              <span class="material-symbols-outlined text-[14px] text-primary">receipt_long</span>
              <span class="font-bold text-primary">Breakdown</span>
              <span class="text-on-surface-variant truncate">• ${(trx.items || []).reduce((s, it) => s + (Number(it.qty) || 1), 0)} Pasang • ${trx.paymentMethod || 'Tunai'}</span>
            </span>
            <span class="flex items-center gap-1 shrink-0">
              <span class="text-on-surface-variant">Total:</span>
              <span class="font-currency-item text-xs font-bold ${isMasuk ? 'text-emerald-700' : 'text-rose-700'} font-tabular">${isMasuk ? '+' : '-'}${formatRupiah(trx.amount, '')}</span>
              <span class="chevron-icon material-symbols-outlined text-[14px] text-on-surface-variant transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}">expand_more</span>
            </span>
          </button>

          <div id="breakdown-${trx.id}" class="trx-items-breakdown ${isOpen ? '' : 'hidden'} glass-panel rounded-xl p-2 flex flex-col gap-1.5 text-[11px]">
            ${trx.items.map((it) => `
              <div class="flex items-start gap-2">
                ${it.photo ? `
                  <img src="${it.photo}" alt="Foto Sepatu" class="w-8 h-8 rounded-md object-cover border border-white/70 shrink-0" />
                ` : ''}
                <div class="flex-1 min-w-0">
                  <div class="flex items-center justify-between gap-2">
                    <span class="font-semibold text-on-surface truncate text-[11px]">${(Number(it.qty) || 1)}x ${it.name || 'Sepatu'}</span>
                    <span class="font-bold font-tabular text-primary ml-2 text-[11px] shrink-0">${formatRupiah((it.isTotalPrice && it.totalPrice !== undefined) ? (Number(it.totalPrice) || 0) : ((Number(it.price) || 0) * (Number(it.qty) || 1)))}</span>
                  </div>
                  <div class="flex items-center gap-1 mt-0.5 flex-wrap">
                    ${it.barcode ? `
                      <span class="inline-flex items-center gap-0.5 px-1 py-0.2 rounded glass-chip text-on-surface text-[9px] font-mono font-bold">
                        <span class="material-symbols-outlined text-[10px] text-primary">qr_code</span>
                        <span>${it.barcode}</span>
                      </span>
                    ` : ''}
                    ${it.kondisi ? `
                      <span class="inline-flex items-center px-1 py-0.2 rounded text-[9px] font-bold glass-chip ${it.kondisi === 'Minus' ? 'text-amber-900' : 'text-emerald-900'}">
                        ${it.kondisi === 'Minus' ? '⚠ Minus' : '✓ Bagus'}
                      </span>
                    ` : ''}
                  </div>
                </div>
              </div>
            `).join('')}
          </div>
        ` : ''}

        ${(trx.receiptPhoto || trx.shoePhoto) ? `
          <div class="flex items-center gap-2 pt-0.5 flex-wrap">
            ${trx.receiptPhoto ? `
              <button type="button" data-preview-photo="${trx.receiptPhoto}" data-preview-title="Bukti Transaksi • ${trx.title}" class="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg glass-panel border border-white/20 text-[10px] font-semibold text-on-surface hover:border-primary/50 active:scale-95 transition-all">
                <img src="${trx.receiptPhoto}" alt="Bukti" class="w-5 h-5 rounded object-cover" />
                <span>Bukti Transaksi</span>
              </button>
            ` : ''}
            ${trx.shoePhoto ? `
              <button type="button" data-preview-photo="${trx.shoePhoto}" data-preview-title="Foto Sepatu • ${trx.title}" class="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg glass-panel border border-white/20 text-[10px] font-semibold text-on-surface hover:border-primary/50 active:scale-95 transition-all">
                <img src="${trx.shoePhoto}" alt="Sepatu" class="w-5 h-5 rounded object-cover" />
                <span>Foto Sepatu</span>
              </button>
            ` : ''}
          </div>
        ` : ''}
      </div>
    `;
  }

  function renderGroupedTransactions(nota, transactions) {
    const isMasuk = transactions[0].type === 'masuk';
    const totalAmount = transactions.reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
    const isGroupOpen = expandedTrx.has(`group-${nota}`);
    
    return `
      <div class="glass-card glass-sheen rounded-xl p-2.5 flex flex-col gap-1.5 border-l-4 ${isMasuk ? 'border-emerald-500' : 'border-rose-500'}">
        <button
          type="button"
          class="btn-toggle-group w-full flex items-center justify-between gap-2"
          data-group-nota="${nota}"
          aria-expanded="${isGroupOpen ? 'true' : 'false'}"
        >
          <div class="flex items-start gap-2 min-w-0 flex-1">
            <div class="w-8 h-8 rounded-lg ${isMasuk ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'} flex items-center justify-center shrink-0">
              <span class="material-symbols-outlined text-[16px]">folder_open</span>
            </div>
            <div class="flex flex-col min-w-0">
              <span class="font-title-ledger text-xs font-bold text-on-surface">${nota}</span>
              <span class="text-[10px] text-on-surface-variant font-medium">${transactions.length} transaksi • ${transactions[0].date || ''} • ${transactions[0].time || ''}</span>
            </div>
          </div>

          <div class="flex flex-col items-end shrink-0">
            <span class="font-currency-item text-xs font-bold ${isMasuk ? 'text-emerald-700' : 'text-rose-700'} font-tabular">
              ${isMasuk ? '+' : '-'}${formatRupiah(totalAmount, '')}
            </span>
            <span class="chevron-icon material-symbols-outlined text-[14px] text-on-surface-variant transition-transform duration-200 ${isGroupOpen ? 'rotate-180' : ''}">expand_more</span>
          </div>
        </button>

        <div id="group-${nota}" class="group-transactions ${isGroupOpen ? '' : 'hidden'} flex flex-col gap-1.5 border-t border-white/45 pt-1.5">
          ${transactions.map((trx) => `
            <div class="glass-panel rounded-lg p-2 flex flex-col gap-1">
              <div class="flex items-start justify-between gap-2">
                <div class="flex items-start gap-1.5 min-w-0 flex-1">
                  <div class="w-6 h-6 rounded ${isMasuk ? 'bg-emerald-500/20 text-emerald-700' : 'bg-rose-500/20 text-rose-700'} flex items-center justify-center shrink-0">
                    <span class="material-symbols-outlined text-[12px]">${isMasuk ? 'arrow_downward' : 'arrow_upward'}</span>
                  </div>
                  <div class="flex flex-col min-w-0">
                    <span class="font-title-ledger text-[11px] font-bold text-on-surface truncate">${trx.title}</span>
                    <span class="text-[9px] text-on-surface-variant">${trx.date || ''} • ${trx.time || ''}</span>
                  </div>
                </div>
                <span class="font-currency-item text-[11px] font-bold ${isMasuk ? 'text-emerald-700' : 'text-rose-700'} font-tabular shrink-0">
                  ${isMasuk ? '+' : '-'}${formatRupiah(trx.amount, '')}
                </span>
              </div>
              <div class="flex items-center gap-1 mt-1">
                ${(['Dana Investor', 'Bagi Hasil Investor', 'Bagi Hasil Pengelola', 'Pengembalian Modal Investor'].includes(trx.category) || trx.sourceType === 'investor' || trx.sourceType === 'investor_payout') ? `
                  <span class="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-100/80 text-amber-800 text-[9px] font-semibold border border-amber-300/60">
                    <span class="material-symbols-outlined text-[10px]">handshake</span>
                    <span>Menu Investasi</span>
                  </span>
                ` : isAdmin ? `<button 
                  type="button" 
                  data-edit-trx="${trx.id}"
                  data-type="${trx.type}"
                  class="glass-chip-btn inline-flex items-center gap-0.5 px-1.5 py-0.3 rounded text-primary text-[9px] font-semibold"
                >
                  <span class="material-symbols-outlined text-[11px]">edit</span>
                  <span>Edit</span>
                </button>
                <button 
                  type="button" 
                  data-delete-trx="${trx.id}"
                  class="glass-rose glass-btn inline-flex items-center gap-0.5 px-1.5 py-0.3 rounded text-rose-700 text-[9px] font-semibold"
                >
                  <span class="material-symbols-outlined text-[11px]">delete</span>
                  <span>Hapus</span>
                </button>` : isKasir ? (trx.type === 'masuk' ? (() => {
                  const activeSesi = store.getActiveLiveSession ? store.getActiveLiveSession() : 'Sesi 1';
                  const cycleId = store.getLiveCycleId ? store.getLiveCycleId() : 1;
                  const isClosed = store.isLiveSessionClosed ? store.isLiveSessionClosed(trx.liveSession) : false;
                  const isSameActiveSession = trx.liveSession === activeSesi && !isClosed && (trx.liveCycleId || 1) === cycleId;
                  return isSameActiveSession ? `
                <button
                  type="button"
                  data-add-item-trx="${trx.id}"
                  class="glass-emerald glass-btn inline-flex items-center gap-0.5 px-1.5 py-0.3 rounded text-emerald-700 text-[9px] font-semibold"
                >
                  <span class="material-symbols-outlined text-[11px]">add_shopping_cart</span>
                  <span>+ Barang</span>
                </button>` : `<span class="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-on-surface-variant text-[9px]">
                  <span class="material-symbols-outlined text-[10px]">lock</span>
                  <span>Terkunci</span>
                </span>`;
                })() : '') : `<span class="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-on-surface-variant text-[9px]">
                  <span class="material-symbols-outlined text-[10px]">lock</span>
                  <span>Read-only</span>
                </span>`}
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  const gotoAddBtn = document.getElementById('btn-goto-tambah-trx');
  if (gotoAddBtn) {
    gotoAddBtn.addEventListener('click', () => router.navigate('tambah-transaksi'));
  }

  const searchInput = document.getElementById('trx-search-input');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      searchQuery = e.target.value.toLowerCase().trim();
      renderItems();
    });
  }

  const sessionTabButtons = document.querySelectorAll('.session-tab-btn');
  const btnCloseSession = document.getElementById('btn-close-live-session');
  const btnResetSessions = document.getElementById('btn-reset-live-sessions');

  function updateSessionTabUI() {
    sessionTabButtons.forEach((b) => {
      const active = (b.getAttribute('data-session-tab') || 'all') === currentSession;
      b.className = `session-tab-btn shrink-0 py-1.5 px-2.5 rounded-lg font-label-md text-[11px] transition-all text-center flex items-center gap-1 ${active ? 'glass-seg-active text-primary font-bold' : 'text-on-surface-variant'}`;
    });
    const hintEl = document.getElementById('active-session-hint');
    if (hintEl) {
      const activeSesi = store.getActiveLiveSession ? store.getActiveLiveSession() : 'Sesi 1';
      hintEl.textContent = currentSession === 'all'
        ? `Menampilkan semua transaksi • Input masuk ke ${activeSesi}`
        : (currentSession === activeSesi ? `Sedang mencatat di ${activeSesi}` : `Mode lihat ${currentSession} (Terkunci)`);
    }
  }

  if (btnCloseSession && (isAdmin || isKasir)) {
    btnCloseSession.addEventListener('click', () => {
      const activeSesi = store.getActiveLiveSession ? store.getActiveLiveSession() : 'Sesi 1';
      const num = parseInt(activeSesi.replace(/\D/g, ''), 10) || 1;
      const nextSesi = `Sesi ${num + 1}`;
      if (!confirm(`Tutup ${activeSesi} sekarang?\n\nSetelah ditutup:\n• ${activeSesi} terkunci (Kasir hanya bisa melihat)\n• Pencatatan otomatis lanjut ke ${nextSesi} dari Rp 0`)) {
        return;
      }
      if (store.closeCurrentLiveSession) {
        const res = store.closeCurrentLiveSession();
        showToast(`${res.closedSession} ditutup! Sekarang aktif ${res.nextSession}.`, 'success');
        router.navigate('transaksi');
      }
    });
  }

  if (btnResetSessions && isAdmin) {
    btnResetSessions.addEventListener('click', () => {
      if (!confirm('Reset penomoran sesi kembali ke Sesi 1?\n\nTransaksi lama tetap tersimpan aman di riwayat & laporan.')) {
        return;
      }
      if (store.resetLiveSessions) {
        store.resetLiveSessions();
        showToast('Sesi berhasil di-reset ke Sesi 1!', 'success');
        router.navigate('transaksi');
      }
    });
  }

  sessionTabButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      currentSession = btn.getAttribute('data-session-tab') || 'all';
      updateSessionTabUI();
      renderItems();
    });
  });

  const tabButtons = document.querySelectorAll('.tab-btn');
  tabButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      currentFilter = btn.getAttribute('data-tab');
      tabButtons.forEach((b) => {
        b.className = 'tab-btn flex-1 py-1.5 px-2 rounded-lg text-on-surface-variant font-label-md text-xs transition-all text-center flex items-center justify-center gap-1.5';
      });
      btn.className = 'tab-btn flex-1 py-1.5 px-2 rounded-lg glass-seg-active text-on-surface font-bold font-label-md text-xs transition-all text-center flex items-center justify-center gap-1.5';
      renderItems();
    });
  });

  function renderItems() {
    const container = document.getElementById('trx-stream-container');
    const bulkBar = document.getElementById('bulk-verification-bar');
    if (!container) return;

    let list = store.getTransactions();
    const currentCycleId = store.getLiveCycleId ? store.getLiveCycleId() : 1;

    // Update KPI Masuk sesuai Sesi Live yang dipilih
    const elMasukTotal = document.getElementById('kpi-trx-total-masuk');
    const elMasukCount = document.getElementById('kpi-trx-count-masuk');
    const elMasukLabel = document.getElementById('kpi-trx-masuk-label');
    if (currentSession !== 'all' && store.getCycleSessionReport) {
      const bucket = store.getCycleSessionReport(currentSession, currentCycleId);
      const isClosed = store.isLiveSessionClosed ? store.isLiveSessionClosed(currentSession) : false;
      if (elMasukTotal) elMasukTotal.textContent = `+${formatRupiah(bucket.totalOmzet, '')}`;
      if (elMasukCount) elMasukCount.textContent = `${bucket.countTrx} Trx`;
      if (elMasukLabel) elMasukLabel.textContent = `${currentSession} • ${isClosed ? 'Ditutup' : 'Aktif'} (${bucket.totalPasang} Psg)`;
    } else {
      const summary = store.getBalanceSummary();
      const salesCountAll = list.filter((t) => {
        if (t.type !== 'masuk') return false;
        const isInv = ['Dana Investor', 'Bagi Hasil Investor', 'Bagi Hasil Pengelola', 'Pengembalian Modal Investor'].includes(t.category) ||
          t.sourceType === 'investor' ||
          t.sourceType === 'investor_payout';
        return !isInv;
      }).length;
      if (elMasukTotal) elMasukTotal.textContent = `+${formatRupiah(summary.totalMasuk, '')}`;
      if (elMasukCount) elMasukCount.textContent = `${isKasir ? salesCountAll : summary.countMasuk} Trx`;
      if (elMasukLabel) elMasukLabel.textContent = 'Penjualan & Piutang';
    }

    if (currentSession !== 'all') {
      list = list.filter((t) => {
        if (t.type !== 'masuk') return false;
        if ((t.liveCycleId || 1) !== currentCycleId) return false;
        if (t.liveSession !== currentSession) return false;
        const isInvestor = ['Dana Investor', 'Bagi Hasil Investor', 'Bagi Hasil Pengelola', 'Pengembalian Modal Investor'].includes(t.category) ||
          t.sourceType === 'investor' ||
          t.sourceType === 'investor_payout';
        return !isInvestor;
      });
    }

    if (isKasir) {
      list = list.filter((t) => {
        if (t.type !== 'masuk') return false;
        const isInvestor = ['Dana Investor', 'Bagi Hasil Investor', 'Bagi Hasil Pengelola', 'Pengembalian Modal Investor'].includes(t.category) ||
          t.sourceType === 'investor' ||
          t.sourceType === 'investor_payout';
        return !isInvestor;
      });
    } else if (currentFilter === 'pending') {
      // Filter hanya kas masuk yang perlu dicek (status pending)
      list = list.filter((t) => {
        if (t.type !== 'masuk') return false;
        
        // Skip investor
        const isInvestor = t.category === 'Dana Investor' || 
                          t.category === 'Investasi Modal' ||
                          t.sourceType === 'investor';
        if (isInvestor) return false;
        
        return t.paymentVerification && t.paymentVerification.status === 'pending';
      });
    } else if (currentFilter !== 'all') {
      list = list.filter((t) => t.type === currentFilter);
    }

    // Show/hide bulk verification bar
    if (bulkBar) {
      bulkBar.classList.toggle('hidden', !isAdmin || currentFilter !== 'pending');
    }

    if (searchQuery) {
      list = list.filter((t) => {
        return (
          t.title.toLowerCase().includes(searchQuery) ||
          t.category.toLowerCase().includes(searchQuery) ||
          (t.nota && t.nota.toLowerCase().includes(searchQuery)) ||
          (t.paymentMethod && t.paymentMethod.toLowerCase().includes(searchQuery)) ||
          (t.items && t.items.some((it) => 
            (it.name && it.name.toLowerCase().includes(searchQuery)) ||
            (it.barcode && it.barcode.toLowerCase().includes(searchQuery))
          ))
        );
      });
    }

    if (list.length === 0) {
      container.innerHTML = `
        <div class="p-8 text-center glass-card glass-sheen rounded-2xl text-on-surface-variant">
          <span class="material-symbols-outlined text-4xl text-on-surface-variant/40 mb-2">content_paste_off</span>
          <p class="font-title-ledger text-sm font-semibold">Tidak ada transaksi ditemukan</p>
          <p class="font-body-sm text-xs mt-1">Coba ubah kata kunci pencarian atau tab filter.</p>
        </div>
      `;
      return;
    }

    // Group transactions by nota (faktur) — inklusif: semua nota di-group,
    // termasuk nota dari belanja barang masuk (contoh: BALL01-788).
    const groupedByNota = new Map();

    list.forEach((trx) => {
      if (trx.nota) {
        if (!groupedByNota.has(trx.nota)) {
          groupedByNota.set(trx.nota, []);
        }
        groupedByNota.get(trx.nota).push(trx);
      } else {
        // Transaksi tanpa nota — buat key unik agar tetap ditampilkan
        const key = '__solo__' + trx.id;
        groupedByNota.set(key, [trx]);
      }
    });

    // Render semua grup: jika hanya 1 transaksi tampilkan biasa, jika >1 tampilkan dropdown
    const groupedHTML = Array.from(groupedByNota.entries()).map(([nota, transactions]) => {
      if (transactions.length === 1) {
        // Single transaction - render normally
        return renderSingleTransaction(transactions[0]);
      } else {
        // Multiple transactions with same nota - render as collapsible group
        return renderGroupedTransactions(nota, transactions);
      }
    }).join('');

    container.innerHTML = groupedHTML;

    // Bind Toggle Group buttons (for grouped transactions by nota)
    container.querySelectorAll('.btn-toggle-group').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const nota = btn.getAttribute('data-group-nota');
        const groupEl = document.getElementById(`group-${nota}`);
        if (!groupEl) return;
        const isHidden = groupEl.classList.contains('hidden');
        if (isHidden) {
          groupEl.classList.remove('hidden');
          btn.querySelector('.chevron-icon')?.classList.add('rotate-180');
        } else {
          groupEl.classList.add('hidden');
          btn.querySelector('.chevron-icon')?.classList.remove('rotate-180');
        }
        btn.setAttribute('aria-expanded', isHidden ? 'true' : 'false');

        const groupKey = `group-${nota}`;
        if (isHidden) expandedTrx.add(groupKey);
        else expandedTrx.delete(groupKey);
      });
    });

    // Bind Toggle Items Breakdown buttons
    container.querySelectorAll('.btn-toggle-items-breakdown').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const targetId = btn.getAttribute('data-target');
        const breakdownEl = document.getElementById(targetId);
        if (!breakdownEl) return;
        const isHidden = breakdownEl.classList.contains('hidden');
        if (isHidden) {
          breakdownEl.classList.remove('hidden');
          container.querySelectorAll(`[data-target="${targetId}"] .chevron-icon`).forEach((ch) => ch.classList.add('rotate-180'));
        } else {
          breakdownEl.classList.add('hidden');
          container.querySelectorAll(`[data-target="${targetId}"] .chevron-icon`).forEach((ch) => ch.classList.remove('rotate-180'));
        }
        btn.setAttribute('aria-expanded', isHidden ? 'true' : 'false');

        const trxId = btn.getAttribute('data-trx-id');
        if (trxId) {
          if (isHidden) expandedTrx.add(trxId);
          else expandedTrx.delete(trxId);
        }
      });
    });

    // Bind Add-Item buttons (only masuk)
    container.querySelectorAll('[data-add-item-trx]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        addItemTargetTrxId = btn.getAttribute('data-add-item-trx');
        const trx = store.getTransactionById(addItemTargetTrxId);
        if (!isAdmin && isKasir && trx) {
          const activeSesi = store.getActiveLiveSession ? store.getActiveLiveSession() : 'Sesi 1';
          const cycleId = store.getLiveCycleId ? store.getLiveCycleId() : 1;
          const isClosed = store.isLiveSessionClosed ? store.isLiveSessionClosed(trx.liveSession) : false;
          if (trx.liveSession !== activeSesi || isClosed || (trx.liveCycleId || 1) !== cycleId) {
            showToast('Transaksi sesi yang sudah ditutup hanya bisa dilihat. Hanya Admin yang dapat mengedit.', 'error');
            return;
          }
        }
        const subtitle = document.getElementById('add-item-modal-subtitle');
        if (subtitle && trx) subtitle.textContent = (trx.buyer ? trx.buyer + ' • ' : '') + (trx.nota || addItemTargetTrxId);
        // Reset fields
        const nameInput = document.getElementById('add-item-name');
        const qtyInput = document.getElementById('add-item-qty');
        const priceInput = document.getElementById('add-item-price');
        if (nameInput) nameInput.value = '';
        if (qtyInput) qtyInput.value = '1';
        if (priceInput) priceInput.value = '';
        const modal = document.getElementById('add-item-modal');
        if (modal) modal.classList.remove('hidden');
      });
    });

    // Bind Edit buttons
    container.querySelectorAll('[data-edit-trx]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.getAttribute('data-edit-trx');
        const type = btn.getAttribute('data-type');
        router.navigate('tambah-transaksi', { editId: id, type: type });
      });
    });

    // Bind Delete buttons
    container.querySelectorAll('[data-delete-trx]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.getAttribute('data-delete-trx');
        if (confirm('Hapus transaksi ini dari buku kas?\nSaldo kas akan disesuaikan kembali.')) {
          store.deleteTransaction(id);
          showToast('Transaksi berhasil dihapus!', 'info');
          updateKpiDisplay();
          renderItems();
        }
      });
    });

    // Bind Payment Verification buttons
    container.querySelectorAll('[data-verify-trx]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.getAttribute('data-verify-trx');
        const action = btn.getAttribute('data-action');
        
        if (action === 'verified') {
          const adminName = store.getShop ? store.getShop().owner || 'Admin' : 'Admin';
          store.verifyPayment(id, 'verified', '', adminName);
          showToast('✓ Transfer berhasil ditandai terverifikasi di mutasi!', 'success');
        } else if (action === 'problematic') {
          const notes = prompt('Catatan kendala (opsional):\nContoh: Belum masuk, jumlah tidak sesuai, dll.');
          if (notes !== null) {
            const adminName = store.getShop ? store.getShop().owner || 'Admin' : 'Admin';
            store.verifyPayment(id, 'problematic', notes || 'Ada kendala pembayaran', adminName);
            showToast('⚠️ Transfer ditandai bermasalah!', 'info');
          }
        }
        
        updateKpiDisplay();
        renderItems();
      });
    });

    // Bind Reset Verification buttons
    container.querySelectorAll('[data-reset-verify]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.getAttribute('data-reset-verify');
        if (confirm('Reset status verifikasi kembali ke "Perlu Cek"?')) {
          store.resetPaymentVerification(id);
          showToast('Status verifikasi direset!', 'info');
          updateKpiDisplay();
          renderItems();
        }
      });
    });

    // Bind Checkboxes for bulk selection
    const checkboxes = container.querySelectorAll('.verify-checkbox');
    const selectAllCheckbox = document.getElementById('select-all-checkbox');
    const selectedCountEl = document.getElementById('selected-count');
    const bulkVerifyBtn = document.getElementById('bulk-verify-btn');
    const bulkProblematicBtn = document.getElementById('bulk-problematic-btn');

    function updateBulkSelection() {
      const selected = Array.from(checkboxes).filter(cb => cb.checked);
      const selectedIds = selected.map(cb => cb.getAttribute('data-trx-id'));
      
      if (selectedCountEl) selectedCountEl.textContent = selected.length;
      if (bulkVerifyBtn) bulkVerifyBtn.disabled = selected.length === 0;
      if (bulkProblematicBtn) bulkProblematicBtn.disabled = selected.length === 0;
      if (selectAllCheckbox) selectAllCheckbox.checked = checkboxes.length > 0 && selected.length === checkboxes.length;
      
      return selectedIds;
    }

    checkboxes.forEach(cb => {
      cb.addEventListener('change', updateBulkSelection);
    });

    if (selectAllCheckbox) {
      selectAllCheckbox.addEventListener('change', (e) => {
        checkboxes.forEach(cb => cb.checked = e.target.checked);
        updateBulkSelection();
      });
    }

    if (bulkVerifyBtn) {
      bulkVerifyBtn.addEventListener('click', () => {
        const selectedIds = updateBulkSelection();
        if (selectedIds.length === 0) return;
        
        if (confirm(`Tandai ${selectedIds.length} transfer sebagai terverifikasi di mutasi?`)) {
          const adminName = store.getShop ? store.getShop().owner || 'Admin' : 'Admin';
          const count = store.bulkVerifyPayments(selectedIds, 'verified', adminName);
          showToast(`✓ ${count} transfer berhasil diverifikasi!`, 'success');
          updateKpiDisplay();
          renderItems();
        }
      });
    }

    if (bulkProblematicBtn) {
      bulkProblematicBtn.addEventListener('click', () => {
        const selectedIds = updateBulkSelection();
        if (selectedIds.length === 0) return;
        
        const notes = prompt(`Tandai ${selectedIds.length} transfer sebagai bermasalah.\n\nCatatan kendala (opsional):`);
        if (notes !== null) {
          const adminName = store.getShop ? store.getShop().owner || 'Admin' : 'Admin';
          selectedIds.forEach(id => {
            store.verifyPayment(id, 'problematic', notes || 'Ada kendala pembayaran', adminName);
          });
          showToast(`⚠️ ${selectedIds.length} transfer ditandai bermasalah!`, 'info');
          updateKpiDisplay();
          renderItems();
        }
      });
    }
  }

  function updateKpiDisplay() {
    const summary = store.getBalanceSummary();
    const elMasuk = document.getElementById('kpi-trx-total-masuk');
    const elCountMasuk = document.getElementById('kpi-trx-count-masuk');
    const elKeluar = document.getElementById('kpi-trx-total-keluar');
    const elCountKeluar = document.getElementById('kpi-trx-count-keluar');

    if (elMasuk) elMasuk.textContent = `+${formatRupiah(summary.totalMasuk, '')}`;
    if (elCountMasuk) elCountMasuk.textContent = `${summary.countMasuk} Trx`;
    if (elKeluar) elKeluar.textContent = `-${formatRupiah(summary.totalKeluar, '')}`;
    if (elCountKeluar) elCountKeluar.textContent = `${summary.countKeluar} Trx`;
  }

  // ====== ADD-ITEM MODAL LOGIC ======
  function closeAddItemModal() {
    const modal = document.getElementById('add-item-modal');
    if (modal) modal.classList.add('hidden');
    addItemTargetTrxId = null;
  }

  document.addEventListener('click', (e) => {
    const previewTrigger = e.target && e.target.closest ? e.target.closest('[data-preview-photo]') : null;
    if (previewTrigger) {
      e.stopPropagation();
      const src = previewTrigger.getAttribute('data-preview-photo');
      const title = previewTrigger.getAttribute('data-preview-title') || 'Foto Transaksi';
      const lb = document.getElementById('trx-photo-lightbox');
      const lbImg = document.getElementById('trx-lightbox-img');
      const lbTitle = document.getElementById('trx-lightbox-title');
      if (lb && lbImg && src) {
        lbImg.src = src;
        if (lbTitle) lbTitle.textContent = title;
        lb.classList.remove('hidden');
      }
      return;
    }
    if (e.target && (e.target.id === 'trx-photo-lightbox' || e.target.id === 'btn-close-trx-lightbox' || (e.target.closest && e.target.closest('#btn-close-trx-lightbox')))) {
      const lb = document.getElementById('trx-photo-lightbox');
      if (lb) lb.classList.add('hidden');
    }
    if (e.target && e.target.id === 'add-item-modal-backdrop') closeAddItemModal();
    if (e.target && (e.target.id === 'btn-close-add-item-modal' || e.target.closest('#btn-close-add-item-modal'))) closeAddItemModal();
    if (e.target && (e.target.id === 'btn-open-full-edit-from-modal' || e.target.closest('#btn-open-full-edit-from-modal'))) {
      const targetId = addItemTargetTrxId;
      closeAddItemModal();
      if (targetId) {
        router.navigate('tambah-transaksi', { editId: targetId, type: 'masuk', autoAddNewItem: true });
      }
    }
  });

  // Format nominal di modal tambah barang
  document.addEventListener('input', (e) => {
    if (e.target && e.target.id === 'add-item-price') {
      const raw = parseRupiah(e.target.value);
      e.target.value = raw > 0 ? formatRupiah(raw, '') : '';
    }
  });

  // Confirm add item
  document.addEventListener('click', (e) => {
    if (e.target && (e.target.id === 'btn-confirm-add-item' || e.target.closest('#btn-confirm-add-item'))) {
      if (!addItemTargetTrxId) return;
      const nameInput = document.getElementById('add-item-name');
      const qtyInput = document.getElementById('add-item-qty');
      const priceInput = document.getElementById('add-item-price');

      const name = nameInput ? nameInput.value.trim() : '';
      const qty = Math.max(1, parseInt(qtyInput ? qtyInput.value : '1', 10) || 1);
      const totalPrice = parseRupiah(priceInput ? priceInput.value : '0');

      if (totalPrice <= 0) {
        showToast('Masukkan Total Harga Bayar tambahan', 'error');
        if (priceInput) priceInput.focus();
        return;
      }

      const trx = store.getTransactionById(addItemTargetTrxId);
      if (!trx) { showToast('Transaksi tidak ditemukan', 'error'); return; }

      const newItem = {
        barcode: null,
        name: name || null,
        kondisi: 'Bagus',
        totalPrice,
        price: qty > 0 ? Math.round(totalPrice / qty) : totalPrice,
        qty,
        isTotalPrice: true,
        photo: null
      };
      const existingItems = trx.items && trx.items.length > 0
        ? [...trx.items]
        : [{
            barcode: trx.barcode || null,
            name: trx.productName || null,
            kondisi: trx.kondisi || 'Bagus',
            totalPrice: Number(trx.amount) || 0,
            price: Number(trx.amount) || 0,
            qty: Number(trx.itemCount) || 1,
            isTotalPrice: true,
            photo: trx.photo || null
          }];
      const updatedItems = [...existingItems, newItem];
      const newTotal = updatedItems.reduce((s, it) => s + ((it.isTotalPrice && it.totalPrice !== undefined) ? (Number(it.totalPrice) || 0) : ((Number(it.price) || 0) * (Number(it.qty) || 1))), 0);
      const newTotalQty = updatedItems.reduce((s, it) => s + (Number(it.qty) || 1), 0);
      const newTitle = trx.buyer ? (trx.buyer + ' • ' + newTotalQty + ' pasang sepatu') : (newTotalQty + ' pasang sepatu');

      store.updateTransaction(addItemTargetTrxId, { items: updatedItems, amount: newTotal, itemCount: newTotalQty, title: newTitle });
      showToast(`+${qty} pasang ditambahkan! Total: +${formatRupiah(newTotal, '')}`, 'success');
      closeAddItemModal();
      updateKpiDisplay();
      renderItems();
    }
  });

  renderItems();
}

