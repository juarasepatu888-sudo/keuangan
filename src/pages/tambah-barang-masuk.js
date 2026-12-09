import { parseRupiah, formatRupiah } from '../store/store.js';
import { renderHeader, bindHeaderEvents } from '../components/header.js';
import { showToast } from '../components/toast.js';
import { compressImageFile } from '../utils/image.js';
import { getLocalDateString } from '../utils/date.js';
import { createPhotoSourceSheet } from '../components/photo-source-sheet.js';

function createNewItem(defaultValues = {}) {
  const uniqueId = defaultValues.id || `item-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  return {
    id: uniqueId,
    barcode: defaultValues.barcode !== undefined ? defaultValues.barcode : '',
    originalBarcode: defaultValues.originalBarcode !== undefined ? defaultValues.originalBarcode : (defaultValues.barcode || ''),
    name: defaultValues.name || '',
    kondisi: defaultValues.kondisi || 'Bagus',
    catatanMinus: defaultValues.catatanMinus || '',
    photo: defaultValues.photo || null,
    qty: Number(defaultValues.qty) || 1,
    buyPrice: Number(defaultValues.buyPrice) || 185000
  };
}

function renderItemCardHtml(item, index, totalItems) {
  const itemNum = index + 1;
  const isMinus = item.kondisi === 'Minus';
  const priceVal = formatRupiah(item.buyPrice || 185000, '');

  return `
 <div class="item-card glass-card glass-sheen rounded-2xl p-4 flex flex-col gap-3.5 transition-all" data-item-id="${item.id}">
      <!-- Header Baris Item -->
      <div class="flex items-center justify-between border-b border-white/45 pb-2">
        <div class="flex items-center gap-2">
          <span class="w-6 h-6 rounded-full bg-primary/10 text-primary font-bold text-xs flex items-center justify-center">${itemNum}</span>
          <span class="font-label-md text-xs text-primary font-bold uppercase tracking-wider">Sepatu #${itemNum}</span>
        </div>
        ${totalItems > 1 ? `
          <button 
            type="button" 
            class="btn-remove-item text-rose-600 hover:text-rose-800 text-xs font-semibold flex items-center gap-0.5 px-2 py-1 rounded-lg hover:bg-rose-50 active:scale-95 transition-all"
            data-item-id="${item.id}"
            title="Hapus sepatu ini"
          >
            <span class="material-symbols-outlined text-[16px]">delete</span>
            <span>Hapus</span>
          </button>
        ` : ''}
      </div>

      <!-- 1. Nama / Model / Keterangan Barang (Opsional) -->
      <div class="flex flex-col gap-1">
        <div class="flex items-center justify-between">
          <label class="font-label-sm text-xs text-on-surface-variant font-semibold">Nama Barang / Keterangan</label>
          <span class="text-[10px] text-on-surface-variant/70">Opsional</span>
        </div>
        <input 
          type="text" 
 class="input-item-name w-full px-3.5 py-2.5 rounded-xl glass-input text-on-surface font-body-md text-sm focus:outline-none focus:ring-2 focus:ring-on-tertiary-container"
          placeholder="Contoh: Sepatu Boots / Sneakers (boleh dikosongkan)" 
          value="${item.name || ''}"
          data-item-id="${item.id}"
        />
      </div>

      <!-- 3. Kondisi Barang (Bagus / Minus) -->
      <div class="flex flex-col gap-1.5">
        <div class="flex items-center justify-between">
          <label class="font-label-md text-xs text-on-surface font-bold">Kondisi Barang</label>
          <span class="font-label-sm text-[11px] text-on-surface-variant">Pilih Status Fisik</span>
        </div>

        <div class="grid grid-cols-2 gap-2.5">
 <label class="lbl-kondisi-bagus cursor-pointer p-3 rounded-xl border-2 ${!isMinus ? 'border-emerald-600 bg-emerald-50 text-emerald-950 ' : 'glass-chip-btn text-on-surface-variant'} flex flex-col gap-1 transition-all" data-item-id="${item.id}">
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-1.5">
                <span class="material-symbols-outlined text-emerald-700 text-[20px]">check_circle</span>
                <span class="font-label-md text-sm font-bold">Bagus</span>
              </div>
              <input type="radio" name="kondisi-${item.id}" value="Bagus" ${!isMinus ? 'checked' : ''} class="radio-kondisi accent-emerald-700" data-item-id="${item.id}" />
            </div>
            <span class="text-[10px] text-emerald-800 leading-tight">Fisik mulus, tanpa cacat, grade A</span>
          </label>

 <label class="lbl-kondisi-minus cursor-pointer p-3 rounded-xl border ${isMinus ? 'border-2 border-amber-600 bg-amber-50 text-amber-950 ' : 'glass-chip-btn text-on-surface-variant'} flex flex-col gap-1 transition-all" data-item-id="${item.id}">
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-1.5">
                <span class="material-symbols-outlined text-amber-700 text-[20px]">warning</span>
                <span class="font-label-md text-sm font-bold text-on-surface">Minus</span>
              </div>
              <input type="radio" name="kondisi-${item.id}" value="Minus" ${isMinus ? 'checked' : ''} class="radio-kondisi accent-amber-700" data-item-id="${item.id}" />
            </div>
            <span class="text-[10px] text-on-surface-variant leading-tight">Ada cacat / reject</span>
          </label>
        </div>

        <div class="wrapper-catatan-minus ${isMinus ? 'flex' : 'hidden'} flex-col gap-1 mt-1" data-item-id="${item.id}">
          <input 
            type="text" 
            class="input-catatan-minus w-full px-3 py-2 rounded-xl bg-amber-50/70 border border-amber-300 text-xs text-amber-950 focus:outline-none focus:ring-1 focus:ring-amber-500"
            placeholder="Rincian minus (misal: lem samping terbuka, noda sol, no box)..." 
            value="${item.catatanMinus || ''}"
            data-item-id="${item.id}"
          />
        </div>
      </div>

      <!-- 4. Foto Barang Sepatu (Kamera HP) -->
      <div class="flex flex-col gap-1.5">
        <div class="flex items-center justify-between">
          <label class="font-label-md text-xs text-on-surface font-bold flex items-center gap-1">
            <span class="material-symbols-outlined text-primary text-[18px]">photo_camera</span>
            <span>Foto Barang Sepatu</span>
          </label>
          <span class="font-label-sm text-[10px] text-on-surface-variant">Dokumentasi Fisik</span>
        </div>

        <!-- Tiga input: kamera belakang, kamera depan, dan galeri.
             Dipilih dari bottom sheet "Ambil Foto Barang". -->
        <input type="file" class="input-photo-file input-photo-camera hidden" accept="image/*" capture="environment" data-item-id="${item.id}" />
        <input type="file" class="input-photo-file input-photo-front hidden" accept="image/*" capture="user" data-item-id="${item.id}" />
        <input type="file" class="input-photo-file input-photo-gallery hidden" accept="image/*" data-item-id="${item.id}" />

        <div data-photo-trigger="${item.id}" class="photo-placeholder-box ${item.photo ? 'hidden' : ''} w-full p-4 rounded-2xl border-2 border-dashed hover:border-primary/50 glass-panel cursor-pointer flex flex-col items-center justify-center gap-1.5 text-center transition-all active:scale-[0.99]">
          <div class="w-11 h-11 rounded-full glass-chip flex items-center justify-center text-primary">
            <span class="material-symbols-outlined text-2xl">add_a_photo</span>
          </div>
          <span class="font-label-md text-xs font-bold text-on-surface mt-1">Ambil / Pilih Foto</span>
          <span class="font-body-sm text-[10px] text-on-surface-variant">Ketuk untuk buka Kamera atau Galeri</span>
        </div>

        <div class="photo-preview-box ${item.photo ? '' : 'hidden'} relative rounded-2xl overflow-hidden border border-white/70 bg-black/5" data-item-id="${item.id}">
          <img class="photo-preview-img w-full h-44 object-cover object-center" src="${item.photo || ''}" alt="Foto Sepatu" />
          <div class="absolute bottom-2 left-2 right-2 flex items-center justify-between p-2 rounded-xl bg-black/60 backdrop-blur-md text-white">
            <span class="font-label-sm text-[11px] font-semibold flex items-center gap-1">
              <span class="material-symbols-outlined text-[16px] text-emerald-400">check_circle</span>
              <span>Foto Terlampir</span>
            </span>
            <div class="flex items-center gap-1.5">
              <button type="button" data-photo-trigger="${item.id}" class="btn-retake-photo cursor-pointer px-2.5 py-1 rounded-lg bg-white/20 hover:bg-white/30 text-white text-xs font-semibold active:scale-95 select-none">Ganti</button>
              <button type="button" class="btn-remove-photo p-1 rounded-lg bg-rose-600/80 hover:bg-rose-700 text-white active:scale-95" data-item-id="${item.id}" title="Hapus Foto">
                <span class="material-symbols-outlined text-[16px]">delete</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- 5. Qty (Stepper) & Harga Beli (2 Card Berdampingan Simetris) -->
      <div class="grid grid-cols-2 gap-2.5 items-stretch">
        <!-- Card 1: Qty -->
        <div class="flex flex-col justify-between glass-panel p-2.5 rounded-xl border border-white/10">
          <label class="font-label-sm text-[11px] text-on-surface font-semibold flex items-center gap-1">
            <span class="material-symbols-outlined text-[13px] text-primary">tag</span>
            <span>Jumlah Pasang</span>
          </label>
          <div class="flex items-center justify-between gap-1 mt-2 bg-black/25 p-1 rounded-lg border border-white/5 h-9">
            <button type="button" class="btn-qty-minus w-7 h-7 rounded-md glass-chip-btn text-on-surface font-bold text-base flex items-center justify-center active:scale-90 transition-all select-none" data-item-id="${item.id}" title="Kurangi 1">−</button>
            <input type="number" min="1" max="999999"
              class="input-qty flex-1 min-w-0 text-center bg-transparent text-on-surface font-bold text-sm font-tabular focus:outline-none"
              value="${item.qty || 1}"
              data-item-id="${item.id}"
            />
            <button type="button" class="btn-qty-plus w-7 h-7 rounded-md glass-primary glass-btn text-primary-btn font-bold text-base flex items-center justify-center active:scale-90 transition-all select-none shadow-sm" data-item-id="${item.id}" title="Tambah 1">+</button>
          </div>
        </div>

        <!-- Card 2: Harga Beli -->
        <div class="flex flex-col justify-between glass-panel p-2.5 rounded-xl border border-white/10">
          <label class="font-label-sm text-[11px] text-on-surface font-semibold flex items-center gap-1">
            <span class="material-symbols-outlined text-[13px] text-primary">payments</span>
            <span>Harga Beli / Psg</span>
          </label>
          <div class="relative mt-2 flex items-center bg-black/25 px-2.5 rounded-lg border border-white/5 h-9 focus-within:border-primary/50 focus-within:ring-1 focus-within:ring-primary/40 transition-all">
            <span class="text-xs text-on-surface-variant font-bold select-none mr-1">Rp</span>
            <input 
              type="text" 
              class="input-harga-beli w-full bg-transparent text-on-surface font-bold text-sm font-tabular focus:outline-none"
              value="${priceVal}"
              data-item-id="${item.id}"
              placeholder="0"
            />
          </div>
        </div>
      </div>
    </div>
  `;
}

export function renderTambahBarangMasukPage(store, params = {}) {
  const isAppend = Boolean(params && params.appendSupplyId);
  const isEdit = Boolean(params && params.editId);

  const targetSupply = isAppend 
    ? store.getSupplyById(params.appendSupplyId) 
    : (isEdit ? store.getSupplyById(params.editId) : null);

  const defaultSupplier = targetSupply ? targetSupply.supplierName : '';
  const defaultDate = targetSupply ? targetSupply.date : getLocalDateString();
  const belanjaFakturList = store.getBelanjaSepatuFakturList ? store.getBelanjaSepatuFakturList() : [];

  // PENTING: Untuk Tambah Barang (isAppend) maupun Belanja Baru, defaultStatus SELALU 'pre-paid'
  // (karena sepatu yang masuk dari suplier/ball telah dibayar sebelumnya lewat Kas Keluar).
  // Status 'tempo' dipertahankan jika nota suplier memang berstatus tempo.
  let defaultStatus = 'pre-paid';
  if (isEdit && targetSupply) {
    defaultStatus = targetSupply.status || 'pre-paid';
  } else if (isAppend && targetSupply) {
    defaultStatus = targetSupply.status === 'tempo' ? 'tempo' : 'pre-paid';
  }

  const cleanPrefix = (defaultSupplier || '').trim().toUpperCase().replace(/\s+/g, '').replace(/[^A-Z0-9_-]/g, '') || 'BALL';
  const initialInvoicePreview = targetSupply ? targetSupply.invoiceNo : `${cleanPrefix}-${Math.floor(100 + Math.random() * 900)}`;

  let initialItems = [];
  if (isEdit && targetSupply && targetSupply.items && targetSupply.items.length > 0) {
    initialItems = targetSupply.items.map((it, idx) => {
      const stableId = it.id || `supply-item-${targetSupply.id}-${idx}`;
      return createNewItem({
        ...it,
        id: stableId,
        originalBarcode: it.barcode || ''
      });
    });
  } else {
    // Mode baru atau mode append: siapkan 1 kartu sepatu kosong baru
    initialItems = [createNewItem({
      barcode: '',
      name: '',
      kondisi: 'Bagus',
      buyPrice: 185000
    })];
  }

  const pageTitle = isAppend 
    ? 'Tambah Barang' 
    : (isEdit ? 'Edit Belanja' : 'Belanja');

  const pageSubtitle = isAppend
    ? `Menambah ke ${targetSupply ? targetSupply.invoiceNo : ''} (${defaultSupplier})`
    : (isEdit ? `Perbarui ${targetSupply ? targetSupply.invoiceNo : ''}` : 'Catat Belanja & Stock Sepatu');

  return `
    <div class="page-fade-in flex-1 flex flex-col w-full bg-surface pb-20">
      ${renderHeader({
        title: pageTitle,
        badge: isAppend ? (targetSupply ? targetSupply.invoiceNo : 'Tambah') : 'Stock Toko',
        subtitle: pageSubtitle,
        showBack: true,
        backRoute: 'pasok',
        rightAction: {
          label: isAppend ? 'Tambah' : 'Simpan',
          icon: 'check_circle',
          actionId: 'btn-save-belanja-header'
        }
      })}

      <form id="form-tambah-belanja" class="flex flex-col w-full px-4 pt-3 pb-24 gap-4">
        <input type="hidden" id="edit-supply-id" value="${isEdit ? params.editId : ''}" />
        <input type="hidden" id="append-supply-id" value="${isAppend ? params.appendSupplyId : ''}" />

        <!-- Jika Mode Append: Tampilkan Info Nota yang Dituju & Barang Yang Sudah Ada -->
        ${isAppend && targetSupply ? `
          <div class="bg-primary/5 rounded-2xl p-4 border border-primary/20 flex flex-col gap-2.5">
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-1.5">
                <span class="material-symbols-outlined text-primary text-[20px]">inventory</span>
                <span class="font-title-ledger text-sm font-bold text-on-surface">Nota ${targetSupply.invoiceNo}</span>
              </div>
              <span id="append-status-badge" class="font-label-sm text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${targetSupply.status === 'lunas' ? 'bg-emerald-100 text-emerald-800' : targetSupply.status === 'pre-paid' ? 'bg-blue-100 text-blue-800' : 'bg-amber-100 text-amber-800'}">
                ${targetSupply.status === 'lunas' ? 'Lunas' : targetSupply.status === 'pre-paid' ? 'Pre-Paid' : 'Tempo / Bon'}
              </span>
            </div>

            <div class="text-xs text-on-surface-variant flex items-center justify-between">
              <span>Suplier: <strong class="text-on-surface">${targetSupply.supplierName}</strong></span>
              <span>${targetSupply.date}</span>
            </div>

            <!-- Daftar Barang yang sudah tercatat sebelumnya -->
            ${targetSupply.items && targetSupply.items.length > 0 ? `
 <div class="mt-1 glass-panel rounded-xl p-2.5 flex flex-col gap-1.5">
                <span class="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">Barang Sudah Tercatat di Nota Ini:</span>
                <div class="flex flex-col gap-1 divide-y divide-surface-container-high/40">
                  ${targetSupply.items.map((it, idx) => `
                    <div class="flex items-center justify-between text-xs pt-1">
                      <div class="flex items-center gap-1.5 truncate">
                        <span class="text-primary font-bold">${idx + 1}.</span>
                        <span class="text-on-surface truncate">${it.qty}x ${it.name}</span>
                        ${it.barcode ? `<span class="text-[10px] font-mono text-on-surface-variant">(${it.barcode})</span>` : ''}
                      </div>
                      <span class="font-bold text-primary shrink-0">${formatRupiah(it.buyPrice * it.qty)}</span>
                    </div>
                  `).join('')}
                </div>
                <div class="flex items-center justify-between pt-1.5 border-t border-white/45 text-xs font-semibold">
                  <span class="text-on-surface-variant">Total Saat Ini:</span>
                  <span class="text-on-surface font-bold">${formatRupiah(targetSupply.totalAmount)} (${targetSupply.itemsCount || targetSupply.items.length} Pasang)</span>
                </div>
              </div>
            ` : ''}
          </div>
        ` : `
          <!-- Data Barang Masuk & Tanggal (Untuk Belanja Baru atau Edit) -->
          <div class="glass-card glass-sheen rounded-2xl p-4 flex flex-col gap-3">
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-1.5">
                <span class="material-symbols-outlined text-primary text-[18px]">inventory_2</span>
                <span class="font-label-md text-xs text-primary font-bold uppercase tracking-wider">Data Barang Masuk</span>
              </div>
              <span id="preview-invoice-no-badge" class="font-mono text-[10px] bg-primary/15 text-primary border border-primary/30 px-2 py-0.5 rounded-full font-bold">
                ${initialInvoicePreview}
              </span>
            </div>
            
            <div class="flex flex-col gap-1.5">
              <div class="flex items-center justify-between">
                <label class="font-label-sm text-xs text-on-surface-variant font-semibold flex items-center gap-1">
                  <span>Ball / Faktur Belanja</span>
                  ${(!isEdit && !isAppend && belanjaFakturList.length > 0) ? `<span class="text-[9px] px-1.5 py-0.2 rounded-full bg-blue-100 text-blue-800 font-bold">List Kas Keluar</span>` : ''}
                </label>
                <span class="text-[10px] text-on-surface-variant font-mono">Faktur: <strong class="text-primary font-bold" id="text-faktur-preview">${initialInvoicePreview}</strong></span>
              </div>

              ${(!isEdit && !isAppend && belanjaFakturList.length > 0) ? `
                <!-- Dropdown list faktur dari Kas Keluar Belanja Sepatu -->
                <select id="select-ball-faktur" class="w-full px-3 py-2.5 rounded-xl glass-input text-on-surface font-body-md text-xs focus:outline-none focus:ring-2 focus:ring-primary/40 font-semibold transition-all">
                  <option value="">-- Pilih Faktur dari Kas Keluar Belanja Sepatu --</option>
                  ${belanjaFakturList.map(f => `
                    <option value="${f.nota}" data-date="${f.date}" data-amount="${f.amount}" data-title="${f.title}">
                      ${f.nota} • Rp ${formatRupiah(f.amount, '')} • ${f.date} ${f.hasSupply ? '(Stok Sudah Ada)' : '(Menunggu Barang Tiba)'}
                    </option>
                  `).join('')}
                  <option value="__MANUAL__">✍️ Ketik No. Ball Baru...</option>
                </select>
              ` : ''}

              <!-- Input text manual jika dipilih __MANUAL__, mode edit, atau belum ada list kas keluar -->
              <div id="wrapper-input-suplier-manual" class="${(!isEdit && !isAppend && belanjaFakturList.length > 0) ? 'hidden' : ''}">
                <input 
                  type="text" 
                  id="input-suplier-name" 
                  placeholder="Ketik No. Ball Baru (Contoh: BALL 01)" 
                  value="${defaultSupplier}"
                  class="w-full px-3.5 py-2.5 rounded-xl glass-input text-on-surface font-body-md text-sm focus:outline-none focus:ring-2 focus:ring-on-tertiary-container font-semibold"
                />
              </div>

              <!-- Banner info saat faktur dipilih -->
              <div id="banner-faktur-connected" class="hidden p-2 rounded-xl bg-blue-500/10 border border-blue-500/25 flex items-center justify-between text-[11px] text-blue-300">
                <div class="flex items-center gap-1.5 min-w-0">
                  <span class="material-symbols-outlined text-[16px] text-blue-400 shrink-0">link</span>
                  <span id="banner-faktur-text" class="truncate">Tersambung ke Kas Keluar</span>
                </div>
                <span class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-300 shrink-0">Auto Pre-Paid</span>
              </div>
            </div>

            <div class="flex flex-col gap-1">
              <label class="font-label-sm text-xs text-on-surface-variant font-semibold">Tanggal Belanja</label>
              <input 
                type="date" 
                id="input-belanja-date" 
                value="${defaultDate}" 
 class="w-full px-3.5 py-2 rounded-xl glass-input text-on-surface font-body-md text-sm"
              />
            </div>
          </div>
        `}

        <!-- Header Seksi Daftar Sepatu Belanja -->
        <div class="flex items-center justify-between px-1">
          <div class="flex items-center gap-1.5">
            <span class="font-label-md text-xs text-primary font-bold uppercase tracking-wider">
              ${isAppend ? 'Barang Tambahan Baru' : 'Item Sepatu Belanja'}
            </span>
          </div>
          <span id="label-total-pasang-badge" class="font-label-sm text-[10px] bg-secondary-container text-on-secondary-fixed px-2 py-0.5 rounded-full font-bold">
            ${initialItems.length} Pasang Sepatu
          </span>
        </div>

        <!-- Container Kartu-kartu Sepatu (Bisa 1 atau banyak) -->
        <div id="items-card-container" class="flex flex-col gap-3.5">
          ${initialItems.map((item, index) => renderItemCardHtml(item, index, initialItems.length)).join('')}
        </div>

        <!-- Tombol Tambah Sepatu Lain ke Suplier Ini -->
        <button 
          type="button" 
          id="btn-add-more-item"
          class="w-full py-3 px-4 rounded-2xl border-2 border-dashed border-primary/40 hover:border-primary bg-primary/5 hover:bg-primary/10 text-primary font-label-md text-xs font-bold flex items-center justify-center gap-2 active:scale-[0.99] transition-all shadow-xs"
        >
          <span class="material-symbols-outlined text-[20px]">add_circle</span>
          <span>+ Tambah Sepatu Lain ke Suplier Ini</span>
        </button>

        <!-- Status Pembayaran Belanja (Pre-Paid utama / Lunas / Tempo) -->
        <div class="glass-card glass-sheen rounded-2xl p-4 flex flex-col gap-3">
          <div class="flex items-center justify-between">
            <span class="font-label-md text-xs text-primary font-bold uppercase tracking-wider">Status Pembayaran Belanja</span>
            ${isAppend ? `<span class="text-[10px] text-on-surface-variant font-medium">(Untuk barang tambahan ini)</span>` : ''}
          </div>

          <!-- Pre-Paid: pilihan utama full width di atas -->
          <label class="status-radio-opt cursor-pointer p-3 rounded-xl border-2 ${defaultStatus === 'pre-paid' ? 'border-blue-500 bg-blue-50 text-blue-700' : 'glass-chip-btn text-on-surface-variant'} flex items-center gap-2 w-full">
            <input type="radio" name="supplyStatus" value="pre-paid" ${defaultStatus === 'pre-paid' ? 'checked' : ''} class="hidden"/>
            <span class="material-symbols-outlined text-[20px]">history_edu</span>
            <div class="flex flex-col flex-1">
              <span class="font-label-md text-xs font-bold">💳 Pre-Paid / Sudah Dibayar Sebelumnya</span>
              <span class="text-[10px] text-on-surface-variant">Kas keluar sudah dicatat manual sebelumnya — stok masuk tanpa potong kas lagi</span>
            </div>
          </label>

          <!-- Lunas & Tempo: 2 pilihan lain di bawah -->
          <div class="grid grid-cols-2 gap-2">
            <label class="status-radio-opt cursor-pointer p-3 rounded-xl border ${defaultStatus === 'lunas' ? 'border-2 border-primary bg-secondary-container text-primary' : 'glass-chip-btn text-on-surface-variant'} flex items-center gap-2">
              <input type="radio" name="supplyStatus" value="lunas" ${defaultStatus === 'lunas' ? 'checked' : ''} class="hidden"/>
              <span class="material-symbols-outlined text-[20px]">check_circle</span>
              <div class="flex flex-col">
                <span class="font-label-md text-xs font-bold">Lunas Tunai/BCA</span>
                <span class="text-[10px] text-on-secondary-container">Potong kas sekarang</span>
              </div>
            </label>

            <label class="status-radio-opt cursor-pointer p-3 rounded-xl border ${defaultStatus === 'tempo' ? 'border-2 border-primary bg-secondary-container text-primary' : 'glass-chip-btn text-on-surface-variant'} flex items-center gap-2">
              <input type="radio" name="supplyStatus" value="tempo" ${defaultStatus === 'tempo' ? 'checked' : ''} class="hidden"/>
              <span class="material-symbols-outlined text-[20px]">schedule</span>
              <div class="flex flex-col">
                <span class="font-label-md text-xs font-bold">Tempo / Bon</span>
                <span class="text-[10px] text-on-surface-variant">Bayar nanti ke supplier</span>
              </div>
            </label>
          </div>
        </div>

        <!-- Total Belanja Summary & Submit Button -->
        <div class="glass-dark glass-sheen rounded-2xl p-4 flex items-center justify-between">
          <div class="flex flex-col">
            <span id="summary-label-sub" class="text-xs text-primary-fixed-dim">
              ${isAppend ? 'Total Tambahan Ini' : 'Total Belanja'}
            </span>
            <span id="total-belanja-display" class="font-currency-display text-2xl font-bold font-tabular">Rp 0</span>
          </div>
          <button 
            type="submit" 
            id="btn-submit-belanja"
 class="px-5 py-3 rounded-xl glass-primary glass-btn text-primary-btn font-label-md text-sm font-bold"
          >
            ${isAppend ? 'Simpan ke Nota' : (isEdit ? 'Simpan Perubahan' : 'Simpan Belanja')}
          </button>
        </div>
      </form>
    </div>
  `;
}

export function initTambahBarangMasukPage(router, store, params = {}) {
  bindHeaderEvents(router);

  const isAppend = Boolean(params && params.appendSupplyId);
  const isEdit = Boolean(params && params.editId);

  const targetSupply = isAppend 
    ? store.getSupplyById(params.appendSupplyId) 
    : (isEdit ? store.getSupplyById(params.editId) : null);

  // Initial Items State
  let items = [];
  if (isEdit && targetSupply && targetSupply.items && targetSupply.items.length > 0) {
    items = targetSupply.items.map((it, idx) => {
      const stableId = it.id || `supply-item-${targetSupply.id}-${idx}`;
      return createNewItem({
        ...it,
        id: stableId,
        originalBarcode: it.barcode || ''
      });
    });
  } else {
    items = [createNewItem({
      barcode: '',
      name: '',
      kondisi: 'Bagus',
      buyPrice: 185000
    })];
  }

  const container = document.getElementById('items-card-container');
  const btnAddMore = document.getElementById('btn-add-more-item');
  const totalDisplay = document.getElementById('total-belanja-display');
  const totalBadge = document.getElementById('label-total-pasang-badge');

  // Generator & state nomor faktur otomatis berdasarkan No Ball + 3 digit unik
  function cleanBallToPrefix(raw) {
    const clean = (raw || '').trim().toUpperCase().replace(/\s+/g, '').replace(/[^A-Z0-9_-]/g, '');
    return clean || 'BALL';
  }

  const existingSupplies = store.getSupplies ? store.getSupplies() : [];
  const existingInvSet = new Set(existingSupplies.map((s) => (s.invoiceNo || '').toUpperCase()));

  function generateUnique3Digits(prefix) {
    for (let i = 0; i < 100; i++) {
      const candidateDigits = Math.floor(100 + Math.random() * 900);
      const testNo = `${prefix}-${candidateDigits}`;
      if (!existingInvSet.has(testNo.toUpperCase())) {
        return candidateDigits;
      }
    }
    return Math.floor(100 + Math.random() * 900);
  }

  let randomSuffix3Digits = generateUnique3Digits(cleanBallToPrefix(targetSupply ? targetSupply.supplierName : 'BALL'));

  const inputSuplier = document.getElementById('input-suplier-name');
  const previewFakturBadge = document.getElementById('preview-invoice-no-badge');
  const previewFakturText = document.getElementById('text-faktur-preview');
  const selectBallFaktur = document.getElementById('select-ball-faktur');
  const wrapperInputSuplierManual = document.getElementById('wrapper-input-suplier-manual');
  const bannerFakturConnected = document.getElementById('banner-faktur-connected');
  const bannerFakturText = document.getElementById('banner-faktur-text');
  const inputBelanjaDate = document.getElementById('input-belanja-date');
  let selectedExactFaktur = null;

  function updateFakturPreview() {
    if (isEdit || isAppend) return;
    if (selectedExactFaktur) {
      if (previewFakturBadge) previewFakturBadge.textContent = selectedExactFaktur;
      if (previewFakturText) previewFakturText.textContent = selectedExactFaktur;
      return selectedExactFaktur;
    }
    const val = inputSuplier ? inputSuplier.value : '';
    const prefix = cleanBallToPrefix(val);
    const faktur = `${prefix}-${randomSuffix3Digits}`;
    if (previewFakturBadge) previewFakturBadge.textContent = faktur;
    if (previewFakturText) previewFakturText.textContent = faktur;
    return faktur;
  }

  if (selectBallFaktur) {
    selectBallFaktur.addEventListener('change', () => {
      const val = selectBallFaktur.value;
      if (val === '__MANUAL__') {
        selectedExactFaktur = null;
        if (wrapperInputSuplierManual) wrapperInputSuplierManual.classList.remove('hidden');
        if (inputSuplier) {
          inputSuplier.value = '';
          inputSuplier.focus();
        }
        if (bannerFakturConnected) bannerFakturConnected.classList.add('hidden');
        updateFakturPreview();
      } else if (val) {
        selectedExactFaktur = val;
        if (wrapperInputSuplierManual) wrapperInputSuplierManual.classList.add('hidden');
        if (inputSuplier) inputSuplier.value = val;

        // Nomor faktur persis sama seperti di Kas Keluar!
        if (previewFakturBadge) previewFakturBadge.textContent = val;
        if (previewFakturText) previewFakturText.textContent = val;

        // Ambil data tanggal & nominal dari option
        const opt = selectBallFaktur.selectedOptions[0];
        const dateVal = opt ? opt.getAttribute('data-date') : '';
        const amtVal = opt ? opt.getAttribute('data-amount') : '0';
        if (dateVal && inputBelanjaDate) {
          inputBelanjaDate.value = dateVal;
        }

        // Tampilkan banner tersambung
        if (bannerFakturConnected) {
          bannerFakturConnected.classList.remove('hidden');
          if (bannerFakturText) {
            bannerFakturText.textContent = `Tersambung ke ${val} (Kas Keluar: Rp ${formatRupiah(Number(amtVal) || 0, '')})`;
          }
        }

        // Otomatis pilih status 'pre-paid'
        const prePaidRadio = document.querySelector('input[name="supplyStatus"][value="pre-paid"]');
        if (prePaidRadio) {
          prePaidRadio.checked = true;
          document.querySelectorAll('.status-radio-opt').forEach((card) => {
            card.className = 'status-radio-opt cursor-pointer p-3 rounded-xl border glass-chip-btn text-on-surface-variant flex items-center gap-2';
          });
          const prePaidCard = prePaidRadio.closest('.status-radio-opt');
          if (prePaidCard) {
            prePaidCard.className = 'status-radio-opt cursor-pointer p-3 rounded-xl border-2 border-blue-500 bg-blue-50 text-blue-700 flex items-center gap-2 w-full';
          }
        }
      } else {
        selectedExactFaktur = null;
        if (wrapperInputSuplierManual) wrapperInputSuplierManual.classList.add('hidden');
        if (bannerFakturConnected) bannerFakturConnected.classList.add('hidden');
        updateFakturPreview();
      }
    });
  }

  if (inputSuplier && !isEdit && !isAppend) {
    inputSuplier.addEventListener('input', updateFakturPreview);
  }

  // Bottom sheet pilihan sumber foto (Kamera / Kamera Depan / Galeri)
  const photoSheet = createPhotoSourceSheet();

  function calculateTotals() {
    const totalAmount = items.reduce((sum, it) => sum + ((Number(it.buyPrice) || 0) * (Number(it.qty) || 1)), 0);
    const totalCount = items.reduce((sum, it) => sum + (Number(it.qty) || 1), 0);

    if (totalDisplay) {
      totalDisplay.textContent = `Rp ${formatRupiah(totalAmount, '')}`;
    }
    if (totalBadge) {
      totalBadge.textContent = `${totalCount} Pasang Sepatu`;
    }
  }

  function bindItemCardEvents(cardEl, item) {
    const itemId = item.id;

    // Remove Item Button
    const btnRemove = cardEl.querySelector('.btn-remove-item');
    if (btnRemove) {
      btnRemove.addEventListener('click', () => {
        if (items.length <= 1) {
          showToast('Minimal harus ada 1 sepatu belanja!', 'warning');
          return;
        }
        items = items.filter((it) => it.id !== itemId);
        renderAllCards();
      });
    }

    // Input Name
    const inputName = cardEl.querySelector('.input-item-name');
    if (inputName) {
      inputName.addEventListener('input', (e) => {
        item.name = e.target.value;
      });
    }

    // Kondisi Radios
    const radioBagus = cardEl.querySelector(`input[name="kondisi-${itemId}"][value="Bagus"]`);
    const radioMinus = cardEl.querySelector(`input[name="kondisi-${itemId}"][value="Minus"]`);
    const lblBagus = cardEl.querySelector('.lbl-kondisi-bagus');
    const lblMinus = cardEl.querySelector('.lbl-kondisi-minus');
    const wrapperMinus = cardEl.querySelector('.wrapper-catatan-minus');

    function updateKondisiUI() {
      const isMinus = radioMinus && radioMinus.checked;
      item.kondisi = isMinus ? 'Minus' : 'Bagus';

      if (isMinus) {
        if (lblMinus) lblMinus.className = 'lbl-kondisi-minus cursor-pointer p-3 rounded-xl border-2 border-amber-600 bg-amber-50 text-amber-950 flex flex-col gap-1 transition-all shadow-sm';
 if (lblBagus) lblBagus.className = 'lbl-kondisi-bagus cursor-pointer p-3 rounded-xl border glass-chip-btn text-on-surface-variant flex flex-col gap-1 transition-all';
        if (wrapperMinus) {
          wrapperMinus.classList.remove('hidden');
          wrapperMinus.classList.add('flex');
        }
      } else {
        if (lblBagus) lblBagus.className = 'lbl-kondisi-bagus cursor-pointer p-3 rounded-xl border-2 border-emerald-600 bg-emerald-50 text-emerald-950 flex flex-col gap-1 transition-all shadow-sm';
 if (lblMinus) lblMinus.className = 'lbl-kondisi-minus cursor-pointer p-3 rounded-xl border glass-chip-btn text-on-surface-variant flex flex-col gap-1 transition-all';
        if (wrapperMinus) {
          wrapperMinus.classList.add('hidden');
          wrapperMinus.classList.remove('flex');
        }
      }
    }

    if (radioBagus) radioBagus.addEventListener('change', updateKondisiUI);
    if (radioMinus) radioMinus.addEventListener('change', updateKondisiUI);

    // Input Catatan Minus
    const inputCatatan = cardEl.querySelector('.input-catatan-minus');
    if (inputCatatan) {
      inputCatatan.addEventListener('input', (e) => {
        item.catatanMinus = e.target.value;
      });
    }

    // Foto Handlers
    const photoInputs = cardEl.querySelectorAll('.input-photo-file');
    const photoPlaceholder = cardEl.querySelector('.photo-placeholder-box');
    const photoPreviewBox = cardEl.querySelector('.photo-preview-box');
    const photoPreviewImg = cardEl.querySelector('.photo-preview-img');
    const btnRemovePhoto = cardEl.querySelector('.btn-remove-photo');

    // Pemicu sheet: kotak "Ambil / Pilih Foto" dan tombol "Ganti"
    cardEl.querySelectorAll('[data-photo-trigger]').forEach((trigger) => {
      trigger.addEventListener('click', (e) => {
        // Cegah event bubbling ke elemen lain (mis. label/button submit)
        e.preventDefault();
        e.stopPropagation();
        photoSheet.open(item.id);
      });
    });

    if (btnRemovePhoto) {
      btnRemovePhoto.addEventListener('click', () => {
        item.photo = null;
        photoInputs.forEach((inp) => { inp.value = ''; });
        if (photoPreviewImg) photoPreviewImg.src = '';
        if (photoPreviewBox) photoPreviewBox.classList.add('hidden');
        if (photoPlaceholder) photoPlaceholder.classList.remove('hidden');
        showToast('Foto sepatu dihapus.', 'info');
      });
    }

    // Semua input (kamera belakang / depan / galeri) memakai handler yang sama
    photoInputs.forEach((photoInput) => {
      photoInput.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        // Reset value agar memilih foto yang sama lagi tetap memicu event change
        photoInput.value = '';

        // Kompres foto agar tidak melampaui kuota penyimpanan browser
        compressImageFile(file).then((dataUrl) => {
          item.photo = dataUrl;
          if (photoPreviewImg) photoPreviewImg.src = item.photo;
          if (photoPlaceholder) photoPlaceholder.classList.add('hidden');
          if (photoPreviewBox) photoPreviewBox.classList.remove('hidden');
          showToast('Foto sepatu berhasil disimpan!', 'success');
        }).catch((err) => {
          console.warn('Gagal memproses foto', err);
          showToast('Foto gagal diproses. Coba pilih foto lain.', 'error');
        });
      });
    });

    // Input Harga Beli
    const inputBeli = cardEl.querySelector('.input-harga-beli');
    if (inputBeli) {
      inputBeli.addEventListener('input', () => {
        const raw = parseRupiah(inputBeli.value);
        item.buyPrice = raw;
        inputBeli.value = formatRupiah(raw, '');
        calculateTotals();
      });
    }

    // Qty Stepper (+ / -) & Direct Input
    const btnMinus = cardEl.querySelector('.btn-qty-minus');
    const btnPlus = cardEl.querySelector('.btn-qty-plus');
    const inputQty = cardEl.querySelector('.input-qty');

    if (btnMinus) {
      btnMinus.addEventListener('click', () => {
        const current = Number(item.qty) || 1;
        item.qty = Math.max(1, current - 1);
        if (inputQty) inputQty.value = item.qty;
        calculateTotals();
      });
    }

    if (btnPlus) {
      btnPlus.addEventListener('click', () => {
        const current = Number(item.qty) || 1;
        item.qty = Math.min(999999, current + 1);
        if (inputQty) inputQty.value = item.qty;
        calculateTotals();
      });
    }

    if (inputQty) {
      inputQty.addEventListener('input', (e) => {
        const val = parseInt(e.target.value, 10);
        if (isNaN(val) || val < 1) {
          item.qty = 1;
        } else {
          item.qty = Math.min(999999, val);
        }
        calculateTotals();
      });
      inputQty.addEventListener('blur', (e) => {
        inputQty.value = item.qty || 1;
      });
    }
  }

  function renderAllCards() {
    if (!container) return;
    container.innerHTML = items.map((it, idx) => renderItemCardHtml(it, idx, items.length)).join('');
    container.querySelectorAll('.item-card').forEach((cardEl) => {
      const id = cardEl.getAttribute('data-item-id');
      const itemObj = items.find((it) => it.id === id);
      if (itemObj) {
        bindItemCardEvents(cardEl, itemObj);
      }
    });
    calculateTotals();
  }

  // Tombol + Tambah Sepatu Lain
  if (btnAddMore) {
    btnAddMore.addEventListener('click', () => {
      const newItem = createNewItem({
        barcode: '',
        name: '',
        kondisi: 'Bagus',
        buyPrice: 185000
      });
      items.push(newItem);
      renderAllCards();

      // Scroll ke kartu yang baru ditambahkan
      setTimeout(() => {
        const newCard = container.querySelector(`[data-item-id="${newItem.id}"]`);
        if (newCard) {
          newCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
          const nameInput = newCard.querySelector('.input-item-name');
          if (nameInput) nameInput.focus();
        }
      }, 100);

      showToast(`Sepatu #${items.length} ditambahkan ke lembar belanja.`, 'info');
    });
  }

  // Radio Status Pembayaran
  document.querySelectorAll('.status-radio-opt input').forEach((radio) => {
    radio.addEventListener('change', () => {
      document.querySelectorAll('.status-radio-opt').forEach((lbl) => {
        lbl.className = 'status-radio-opt cursor-pointer p-3 rounded-xl border glass-chip-btn text-on-surface-variant flex items-center gap-2';
      });
      const parent = radio.closest('.status-radio-opt');
      if (parent) {
        if (radio.value === 'pre-paid') {
          parent.className = 'status-radio-opt cursor-pointer p-3 rounded-xl border-2 border-blue-500 bg-blue-50 text-blue-700 flex items-center gap-2 w-full';
        } else {
          parent.className = 'status-radio-opt cursor-pointer p-3 rounded-xl border-2 border-primary bg-secondary-container text-primary flex items-center gap-2';
        }
      }

      // Update badge di header append jika ada
      const appendBadge = document.getElementById('append-status-badge');
      if (appendBadge) {
        if (radio.value === 'pre-paid') {
          appendBadge.className = 'font-label-sm text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider bg-blue-100 text-blue-800';
          appendBadge.textContent = 'Pre-Paid';
        } else if (radio.value === 'lunas') {
          appendBadge.className = 'font-label-sm text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800';
          appendBadge.textContent = 'Lunas';
        } else {
          appendBadge.className = 'font-label-sm text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider bg-amber-100 text-amber-800';
          appendBadge.textContent = 'Tempo / Bon';
        }
      }
    });
  });

  // Submit Handler
  function handleSubmit() {
    if (items.length === 0) {
      showToast('Belum ada data belanja yang diinput!', 'error');
      return;
    }

    // Pastikan nama/keterangan memiliki nilai default bila dikosongkan
    items.forEach((it) => {
      if (!it.name || !it.name.trim()) {
        it.name = 'Sepatu Belanja';
      }
      it.barcode = (it.barcode || '').trim();
    });

    const totalAmount = items.reduce((sum, it) => sum + ((Number(it.buyPrice) || 0) * (Number(it.qty) || 1)), 0);
    const totalCount = items.reduce((sum, it) => sum + (Number(it.qty) || 1), 0);

    // KASUS 1: APPEND KE NOTA SUPLIER YANG SUDAH ADA
    if (isAppend && targetSupply) {
      const statusRadio = document.querySelector('input[name="supplyStatus"]:checked');
      const appendStatus = statusRadio ? statusRadio.value : (targetSupply.status === 'tempo' ? 'tempo' : 'pre-paid');

      // Perbarui status nota jika ada penyesuaian (misal: pre-paid)
      store.updateSupply(targetSupply.id, {
        status: appendStatus
      });

      items.forEach((itemToAdd) => {
        store.addItemToSupply(targetSupply.id, {
          id: itemToAdd.id,
          name: itemToAdd.name.trim(),
          barcode: itemToAdd.barcode.trim(),
          kondisi: itemToAdd.kondisi || 'Bagus',
          catatanMinus: itemToAdd.catatanMinus || '',
          photo: itemToAdd.photo || null,
          qty: Number(itemToAdd.qty) || 1,
          buyPrice: Number(itemToAdd.buyPrice) || 185000
        }, appendStatus);
      });

      showToast(`Berhasil menambahkan ${items.length} sepatu ke nota ${targetSupply.invoiceNo}!`, 'success');
      setTimeout(() => router.navigate('pasok'), 200);
      return;
    }

    // KASUS 2: EDIT NOTA SUPLIER
    const suplier = (document.getElementById('input-suplier-name') && document.getElementById('input-suplier-name').value.trim()) || 'Suplier Sepatu';
    const date = (document.getElementById('input-belanja-date') && document.getElementById('input-belanja-date').value) || getLocalDateString();
    const statusRadio = document.querySelector('input[name="supplyStatus"]:checked');
    const status = statusRadio ? statusRadio.value : (targetSupply ? targetSupply.status : 'pre-paid');

    const cleanItems = items.map((it) => ({
      id: it.id,
      name: it.name.trim(),
      barcode: it.barcode.trim(),
      kondisi: it.kondisi || 'Bagus',
      catatanMinus: it.catatanMinus || '',
      photo: it.photo || null,
      qty: Number(it.qty) || 1,
      buyPrice: Number(it.buyPrice) || 185000
    }));

    if (isEdit && targetSupply) {
      store.updateSupply(targetSupply.id, {
        supplierName: suplier,
        date: date,
        status: status,
        itemsCount: totalCount,
        totalAmount: totalAmount,
        items: cleanItems
      });

      showToast(`Perubahan nota belanja ${targetSupply.invoiceNo} berhasil disimpan!`, 'success');
      setTimeout(() => router.navigate('pasok'), 200);
      return;
    }

    // KASUS 3: BUAT NOTA BELANJA BARU (Bisa Multi-Item)
    let belanjaNota = '';
    if (selectedExactFaktur) {
      belanjaNota = selectedExactFaktur;
    } else {
      const prefix = cleanBallToPrefix(suplier);
      belanjaNota = `${prefix}-${randomSuffix3Digits}`;

      // Pastikan benar-benar unik di sistem
      let attempts = 0;
      while (existingInvSet.has(belanjaNota.toUpperCase()) && attempts < 100) {
        randomSuffix3Digits = Math.floor(100 + Math.random() * 900);
        belanjaNota = `${prefix}-${randomSuffix3Digits}`;
        attempts++;
      }
    }

    store.addSupply({
      invoiceNo: belanjaNota,
      supplierName: suplier,
      date: date,
      status: status,
      itemsCount: totalCount,
      totalAmount: totalAmount,
      items: cleanItems
    });

    showToast(`Data belanja ${belanjaNota} (${totalCount} pasang) berhasil disimpan!`, 'success');
    setTimeout(() => router.navigate('pasok'), 200);
  }

  const form = document.getElementById('form-tambah-belanja');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      handleSubmit();
    });
  }

  const saveHeaderBtn = document.getElementById('btn-save-belanja-header');
  if (saveHeaderBtn) {
    saveHeaderBtn.addEventListener('click', handleSubmit);
  }

  // Initial render of all items
  renderAllCards();
}
