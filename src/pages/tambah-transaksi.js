import { parseRupiah, formatRupiah } from '../store/store.js';
import { renderHeader, bindHeaderEvents } from '../components/header.js';
import { showToast } from '../components/toast.js';
import { compressImageFile } from '../utils/image.js';
import { getLocalDateString } from '../utils/date.js';

const KATEGORI_KELUAR = [
  { label: 'BIAYA FO SHP', desc: 'Free Ongkir Shopee', icon: 'local_shipping' },
  { label: 'BIAYA RETUR', desc: 'Retur barang / komplain', icon: 'replay' },
  { label: 'BIAYA OPERASIONAL', desc: 'Makan, bensin, listrik', icon: 'storefront' },
  { label: 'BIAYA GAJI', desc: 'Gaji karyawan toko', icon: 'payments' },
  { label: 'BIAYA PACKING', desc: 'Kardus, bubble, lakban', icon: 'inventory_2' },
  { label: 'BIAYA BELANJA SEPATU', desc: 'Belanja stock sepatu', icon: 'shopping_bag' },
  { label: 'BIAYA ONGKIR BELANJA', desc: 'Ongkos kirim kargo', icon: 'local_shipping' },
  { label: 'BIAYA SEWA', desc: 'Sewa toko / ruko', icon: 'apartment' },
  { label: 'DANA KEPERLUAN', desc: 'Keperluan darurat / lain', icon: 'account_balance_wallet' }
];

function genItemId() { return 'sale-item-' + Date.now() + '-' + Math.floor(Math.random() * 9999); }

function renderSaleItemCard(item, index, totalItems) {
  const num = index + 1;
  const itemQty = Math.max(1, Number(item.qty) || 1);
  const rawTotal = item.totalPrice !== undefined
    ? Number(item.totalPrice) || 0
    : (item.isTotalPrice ? (Number(item.price) || 0) : (Number(item.price) || 0) * itemQty);
  const totalVal = rawTotal > 0 ? formatRupiah(rawTotal, '') : '';

  return `
 <div class="sale-item-card glass-card glass-sheen rounded-xl p-2.5 flex flex-col gap-2" data-sale-item-id="${item.id}">
      <div class="flex items-center justify-between border-b border-white/45 pb-1.5">
        <div class="flex items-center gap-1.5">
          <span class="w-5 h-5 rounded-full bg-primary/10 text-primary font-bold text-[11px] flex items-center justify-center">${num}</span>
          <span class="font-label-md text-[11px] text-primary font-bold uppercase tracking-wider">Item Penjualan #${num}</span>
        </div>
        ${totalItems > 1 ? `<button type="button" class="btn-remove-sale-item text-rose-600 hover:text-rose-800 text-[10px] font-semibold flex items-center gap-0.5 px-1.5 py-0.5 rounded-md hover:bg-rose-50 active:scale-95 transition-all" data-sale-item-id="${item.id}"><span class="material-symbols-outlined text-[13px]">delete</span><span>Hapus</span></button>` : ''}
      </div>

      <!-- Keterangan / Nama Barang (Opsional) -->
      <div class="flex flex-col gap-1">
        <div class="flex items-center justify-between">
          <label class="font-label-sm text-[10px] text-on-surface-variant font-semibold">Nama Barang / Keterangan</label>
          <span class="text-[9px] text-on-surface-variant/70">Opsional</span>
        </div>
        <input 
          type="text" 
          class="sale-item-name w-full px-3 py-2 rounded-lg glass-input text-on-surface font-body-md text-xs focus:outline-none focus:ring-2 focus:ring-on-tertiary-container transition-all" 
          placeholder="Contoh: Boots Hitam / Sepatu Campur (boleh kosong)..." 
          value="${item.name || ''}" 
          data-sale-item-id="${item.id}"
        />
      </div>

      <!-- Jumlah Pasang & Total Harga Bayar (2 Card Berdampingan Simetris) -->
      <div class="grid grid-cols-2 gap-2 items-stretch mt-0.5">
        <!-- Kolom Jumlah Pasang -->
        <div class="flex flex-col justify-between glass-panel p-2 rounded-xl border border-white/10">
          <label class="font-label-sm text-[10px] text-on-surface font-semibold flex items-center gap-1">
            <span class="material-symbols-outlined text-[12px] text-primary">tag</span>
            <span>Jumlah Pasang</span>
          </label>
          <div class="flex items-center justify-between gap-1 mt-1.5 bg-black/25 p-1 rounded-lg border border-white/5 h-8">
            <button type="button" class="btn-sale-qty-minus w-6 h-6 rounded-md glass-chip-btn text-on-surface font-bold text-sm flex items-center justify-center active:scale-90 transition-all select-none" data-sale-item-id="${item.id}" title="Kurangi 1">−</button>
            <input type="number" min="1" max="999999"
              class="sale-item-qty flex-1 min-w-0 text-center bg-transparent text-on-surface font-bold text-xs font-tabular focus:outline-none"
              value="${itemQty}"
              data-sale-item-id="${item.id}"
            />
            <button type="button" class="btn-sale-qty-plus w-6 h-6 rounded-md glass-primary glass-btn text-primary-btn font-bold text-sm flex items-center justify-center active:scale-90 transition-all select-none shadow-sm" data-sale-item-id="${item.id}" title="Tambah 1">+</button>
          </div>
        </div>

        <!-- Kolom Total Harga Bayar -->
        <div class="flex flex-col justify-between glass-panel p-2 rounded-xl border border-white/10">
          <label class="font-label-sm text-[10px] text-on-surface font-semibold flex items-center gap-1">
            <span class="material-symbols-outlined text-[12px] text-primary">payments</span>
            <span>Total Harga Bayar</span>
          </label>
          <div class="relative mt-1.5 flex items-center bg-black/25 px-2 rounded-lg border border-white/5 h-8 focus-within:border-primary/50 focus-within:ring-1 focus-within:ring-primary/40 transition-all">
            <span class="text-[10px] text-on-surface-variant font-bold select-none mr-1">Rp</span>
            <input 
              type="text" 
              class="sale-item-price w-full bg-transparent text-on-surface font-bold text-xs font-tabular focus:outline-none" 
              placeholder="0" 
              value="${totalVal}" 
              inputmode="numeric" 
              data-sale-item-id="${item.id}" 
            />
          </div>
        </div>
      </div>

      <!-- Ringkasan Baris -->
      <div class="sale-item-subtotal-row flex items-center justify-between text-[11px] px-2 py-1 rounded-lg bg-black/20 border border-white/5" data-sale-item-id="${item.id}">
        <span class="text-[10px] text-on-surface-variant">Jumlah: <span class="sale-item-subtotal-qty font-bold text-on-surface">${itemQty}</span> pasang</span>
        <span class="sale-item-subtotal-val font-bold font-tabular text-primary text-xs">
          Rp ${formatRupiah(rawTotal, '')}
        </span>
      </div>
    </div>
  `;
}

export function renderTambahTransaksiPage(store, params = {}) {
  const isEdit = Boolean(params && params.editId);
  const existingTrx = isEdit ? store.getTransactionById(params.editId) : null;
  const initialType = existingTrx ? existingTrx.type : (params.type === 'keluar' ? 'keluar' : 'masuk');

  let initialItems = [];
  if (isEdit && existingTrx && existingTrx.items && existingTrx.items.length > 0) {
    initialItems = existingTrx.items.map((it) => {
      const q = Number(it.qty) || 1;
      const tot = it.isTotalPrice && it.totalPrice !== undefined
        ? Number(it.totalPrice) || 0
        : (Number(it.price) || 0) * q;
      return {
        id: genItemId(),
        name: it.name || '',
        kondisi: it.kondisi || 'Bagus',
        totalPrice: tot,
        price: Number(it.price) || 0,
        qty: q,
        isTotalPrice: true
      };
    });
    if (params && params.autoAddNewItem) {
      initialItems.push({ id: genItemId(), name: '', kondisi: 'Bagus', totalPrice: 0, price: 0, qty: 1, isTotalPrice: true });
    }
  } else if (isEdit && existingTrx) {
    const q = Number(existingTrx.itemCount) || 1;
    const tot = Number(existingTrx.amount) || 0;
    initialItems = [{
      id: genItemId(),
      name: existingTrx.productName || '',
      kondisi: existingTrx.kondisi || 'Bagus',
      totalPrice: tot,
      price: tot,
      qty: q,
      isTotalPrice: true
    }];
    if (params && params.autoAddNewItem) {
      initialItems.push({ id: genItemId(), name: '', kondisi: 'Bagus', totalPrice: 0, price: 0, qty: 1, isTotalPrice: true });
    }
  } else {
    initialItems = [{ id: genItemId(), name: '', kondisi: 'Bagus', totalPrice: 0, price: 0, qty: 1, isTotalPrice: true }];
  }

  const stockReport = store.getRealtimeStockReport ? store.getRealtimeStockReport({ excludeTrxId: isEdit ? params.editId : null }) : { summary: {} };
  const globalSisaPasang = Number(stockReport.summary?.totalSisaPasang) || 0;

  const defaultBuyer = existingTrx ? (existingTrx.buyer || '') : '';
  const defaultOngkir = existingTrx ? (existingTrx.ongkir || 'FO') : 'FO';
  const defaultNote = existingTrx ? (existingTrx.note || '') : '';
  const defaultKeterangan = existingTrx ? (existingTrx.title || existingTrx.keterangan || '') : '';
  const defaultCategory = existingTrx ? (existingTrx.category || KATEGORI_KELUAR[0].label) : KATEGORI_KELUAR[0].label;
  const defaultNominalKeluar = (existingTrx && existingTrx.type === 'keluar') ? formatRupiah(existingTrx.amount, '') : '';
  const defaultPhoto = existingTrx ? (existingTrx.photo || '') : '';
  const defaultDate = existingTrx ? (existingTrx.date || getLocalDateString()) : getLocalDateString();
  const defaultNota = existingTrx ? (existingTrx.nota || '') : '';
  const supplies = store.getSupplies ? store.getSupplies() : [];
  const belanjaFakturList = store.getBelanjaSepatuFakturList ? store.getBelanjaSepatuFakturList() : [];
  const totalInitialQty = initialItems.reduce((s, it) => s + (Number(it.qty) || 1), 0);
  const totalItemsPrice = initialItems.reduce((s, it) => s + (Number(it.totalPrice) || 0), 0);

  return `
    <div class="page-fade-in flex-1 flex flex-col w-full bg-surface pb-16">
      ${renderHeader({ title: isEdit ? 'Edit Transaksi' : 'Tambah Transaksi', badge: 'Form Kas', subtitle: isEdit ? ('Perbarui ' + (existingTrx.nota || 'Transaksi')) : 'Catat Arus Kas Toko', showBack: true, backRoute: 'transaksi', rightAction: { label: 'Simpan', icon: 'check_circle', actionId: 'btn-save-header' } })}

      <form id="form-tambah-trx" novalidate class="flex flex-col w-full px-4 pt-3 pb-24 gap-4">
        <input type="hidden" id="edit-trx-id" value="${isEdit ? params.editId : ''}" />

 <div class="w-full glass-track p-1.5 rounded-xl flex items-center gap-1.5">
 <button type="button" id="btn-switch-masuk" class="flex-1 py-3 px-3 rounded-lg flex items-center justify-center gap-2 transition-all duration-200 ${initialType === 'masuk' ? 'glass-seg-active text-primary font-bold' : 'text-on-surface-variant'}">
 <span class="w-5 h-5 rounded-full ${initialType === 'masuk' ? 'bg-secondary-fixed text-primary' : 'glass-chip text-on-surface-variant'} flex items-center justify-center"><span class="material-symbols-outlined text-[14px]">arrow_downward</span></span>
            <span class="font-label-md text-xs font-bold">+ Kas Masuk (Jual)</span>
          </button>
 <button type="button" id="btn-switch-keluar" class="flex-1 py-3 px-3 rounded-lg flex items-center justify-center gap-2 transition-all duration-200 ${initialType === 'keluar' ? 'glass-seg-active text-rose-800 font-bold' : 'text-on-surface-variant'}">
 <span class="w-5 h-5 rounded-full ${initialType === 'keluar' ? 'bg-rose-100 text-rose-800' : 'glass-chip text-on-surface-variant'} flex items-center justify-center"><span class="material-symbols-outlined text-[14px]">arrow_upward</span></span>
            <span class="font-label-md text-xs font-medium">- Kas Keluar</span>
          </button>
        </div>

        <!-- KAS MASUK -->
        <div id="masuk-wrapper" class="${initialType === 'masuk' ? 'flex' : 'hidden'} flex-col gap-3">
          <!-- TANGGAL TRANSAKSI KAS MASUK -->
 <div class="glass-card glass-sheen rounded-xl p-3 flex flex-col gap-1">
            <div class="flex items-center justify-between">
              <label for="input-trx-date-masuk" class="font-label-md text-xs text-on-surface font-bold flex items-center gap-1.5">
                <span class="material-symbols-outlined text-primary text-[18px]">calendar_today</span>
                <span>Tanggal Transaksi</span>
              </label>
              <span class="font-label-sm text-[10px] text-on-surface-variant">Tanggal Kas Masuk</span>
            </div>
            <input 
              type="date" 
              id="input-trx-date-masuk" 
              value="${defaultDate}" 
 class="w-full px-3.5 py-2.5 rounded-xl glass-input text-on-surface font-body-md text-sm focus:outline-none focus:ring-2 focus:ring-on-tertiary-container transition-all" 
              required
            />
          </div>

 <div class="glass-card glass-sheen rounded-xl p-3 flex flex-col gap-1">
            <div class="flex items-center justify-between">
              <label class="font-label-md text-[11px] text-on-surface font-bold flex items-center gap-1"><span class="material-symbols-outlined text-primary text-[16px]">person</span><span>Nama Pembeli</span></label>
              <span class="font-label-sm text-[9px] text-on-surface-variant">Pelanggan Toko</span>
            </div>
 <input type="text" id="input-buyer-name" placeholder="Contoh: Mas Budi / Kak Anisa..." value="${defaultBuyer}" class="w-full px-3 py-2 rounded-lg glass-input text-on-surface font-body-md text-xs focus:outline-none focus:ring-2 focus:ring-on-tertiary-container" />
          </div>

          <!-- MULTI-ITEM CART -->
 <div class="glass-card glass-sheen rounded-xl p-3 flex flex-col gap-2">
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-1.5">
                <span class="material-symbols-outlined text-primary text-[20px]">shopping_cart</span>
                <span class="font-label-md text-xs text-primary font-bold uppercase tracking-wider">Penjualan Sepatu</span>
              </div>
              <div class="flex items-center gap-1.5">
                <span class="font-label-sm text-[10px] bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded-full font-semibold">Stok Toko: ${globalSisaPasang} psg</span>
                <span id="sale-item-count-badge" class="font-label-sm text-[10px] bg-primary/10 text-primary border border-primary/20 px-2 py-0.5 rounded-full font-bold">${totalInitialQty} pasang</span>
              </div>
            </div>
            <div id="sale-stock-warning" class="hidden text-[11px] font-medium text-amber-200 bg-amber-950/60 border border-amber-500/40 rounded-lg p-2 flex items-center gap-1.5">
              <span class="material-symbols-outlined text-amber-400 text-sm shrink-0">info</span>
              <span id="sale-stock-warning-text" class="leading-snug"></span>
            </div>
            <div id="sale-items-container" class="flex flex-col gap-3">
              ${initialItems.map((item, idx) => renderSaleItemCard(item, idx, initialItems.length)).join('')}
            </div>

            <!-- Tombol Tambah Sepatu Lagi: Di bawah setelah transaksi pertama selesai -->
            <button type="button" id="btn-add-sale-item" class="${(initialItems[0] && (initialItems[0].price > 0 || initialItems[0].name)) ? 'flex' : 'hidden'} w-full py-3 rounded-xl border-2 border-dashed border-primary/40 hover:border-primary/70 bg-primary/5 hover:bg-primary/10 text-primary font-label-md text-xs font-bold items-center justify-center gap-2 active:scale-[0.99] transition-all">
              <span class="material-symbols-outlined text-[18px]">add_circle</span>
              <span>+ Tambah Sepatu Lain</span>
            </button>

            <!-- Total Penjualan Kas Masuk -->
            <div class="flex items-center justify-between p-2.5 rounded-xl bg-black/25 border border-white/10 mt-1">
              <div class="flex items-center gap-1.5 text-xs text-on-surface">
                <span class="material-symbols-outlined text-primary text-[18px]">payments</span>
                <span class="font-bold">Total Kas Masuk:</span>
                <span id="sale-total-count" class="text-[11px] text-on-surface-variant font-medium">(${totalInitialQty} pasang)</span>
              </div>
              <span id="sale-total-amount" class="font-tabular font-bold text-sm text-primary">+Rp ${formatRupiah(totalItemsPrice, '')}</span>
            </div>
          </div>

          <!-- ONGKIR -->
 <div class="glass-card glass-sheen rounded-xl p-3 flex flex-col gap-2">
            <div class="flex items-center justify-between">
              <label class="font-label-md text-xs text-on-surface font-bold flex items-center gap-1.5"><span class="material-symbols-outlined text-primary text-[18px]">local_shipping</span><span>Ongkir / Pengiriman</span></label>
              <span class="font-label-sm text-[10px] text-on-surface-variant">Pilih Layanan</span>
            </div>
            <div class="grid grid-cols-3 gap-2">
              <label class="ongkir-radio-card cursor-pointer p-2.5 rounded-xl border-2 ${defaultOngkir === 'FO' ? 'glass-chip-btn text-primary border-2 border-primary' : 'glass-chip-btn text-on-surface-variant'} flex flex-col items-center justify-center text-center transition-all"><input type="radio" name="ongkirOption" value="FO" ${defaultOngkir === 'FO' ? 'checked' : ''} class="hidden" /><span class="font-label-md text-sm font-bold tracking-tight">FO</span><span class="text-[10px]">Free Ongkir</span></label>
              <label class="ongkir-radio-card cursor-pointer p-2.5 rounded-xl border ${defaultOngkir === 'COD' ? 'glass-chip-btn border-2 border-primary text-primary' : 'glass-chip-btn text-on-surface-variant'} flex flex-col items-center justify-center text-center transition-all"><input type="radio" name="ongkirOption" value="COD" ${defaultOngkir === 'COD' ? 'checked' : ''} class="hidden" /><span class="font-label-md text-sm font-bold tracking-tight text-on-surface">COD</span><span class="text-[10px] text-on-surface-variant">Bayar di Tempat</span></label>
              <label class="ongkir-radio-card cursor-pointer p-2.5 rounded-xl border ${defaultOngkir === 'SHOPEE' ? 'glass-chip-btn border-2 border-primary text-primary' : 'glass-chip-btn text-on-surface-variant'} flex flex-col items-center justify-center text-center transition-all"><input type="radio" name="ongkirOption" value="SHOPEE" ${defaultOngkir === 'SHOPEE' ? 'checked' : ''} class="hidden" /><span class="font-label-md text-sm font-bold tracking-tight text-on-surface">SHOPEE</span><span class="text-[10px] text-on-surface-variant">Marketplace</span></label>
            </div>
          </div>

          <!-- NOTE -->
 <div class="glass-card glass-sheen rounded-xl p-3 flex flex-col gap-1">
            <div class="flex items-center justify-between">
              <label class="font-label-md text-xs text-on-surface font-bold flex items-center gap-1.5"><span class="material-symbols-outlined text-primary text-[18px]">edit_note</span><span>Note</span></label>
              <span class="font-label-sm text-[10px] text-on-surface-variant">Catatan Transaksi</span>
            </div>
 <input type="text" id="input-notes" placeholder="Catatan tambahan..." value="${defaultNote}" class="w-full px-3.5 py-2.5 rounded-xl glass-input text-on-surface font-body-md text-sm focus:outline-none focus:ring-2 focus:ring-on-tertiary-container transition-all" />
          </div>
        </div>

        <!-- KAS KELUAR -->
        <div id="keluar-wrapper" class="${initialType === 'keluar' ? 'flex' : 'hidden'} flex-col gap-4">
          <!-- TANGGAL TRANSAKSI KAS KELUAR -->
 <div class="glass-card glass-sheen rounded-2xl p-4 flex flex-col gap-1.5">
            <div class="flex items-center justify-between">
              <label for="input-trx-date-keluar" class="font-label-md text-xs text-rose-950 font-bold flex items-center gap-1.5">
                <span class="material-symbols-outlined text-rose-700 text-[18px]">calendar_today</span>
                <span>Tanggal Transaksi</span>
              </label>
              <span class="font-label-sm text-[10px] text-on-surface-variant">Tanggal Kas Keluar</span>
            </div>
            <input 
              type="date" 
              id="input-trx-date-keluar" 
              value="${defaultDate}" 
 class="w-full px-3.5 py-2.5 rounded-xl glass-input text-on-surface font-body-md text-sm focus:outline-none focus:ring-2 focus:ring-rose-400 transition-all" 
              required
            />
          </div>

 <div class="glass-card glass-sheen rounded-2xl p-4 flex flex-col gap-2.5">
            <div class="flex items-center justify-between">
              <label class="font-label-md text-xs text-rose-950 font-bold flex items-center gap-1.5"><span class="material-symbols-outlined text-rose-700 text-[18px]">category</span><span>Kategori Pengeluaran</span></label>
              <span id="selected-kategori-label" class="font-label-sm text-[10px] bg-rose-100 text-rose-900 border border-rose-300 px-2 py-0.5 rounded-full font-bold">${defaultCategory}</span>
            </div>
            <div class="grid grid-cols-2 gap-2" id="kategori-keluar-grid">
 ${KATEGORI_KELUAR.map((cat) => { const a = cat.label === defaultCategory; return '<button type="button" data-cat-keluar="' + cat.label + '" class="btn-cat-keluar p-2.5 rounded-xl border text-left flex items-center gap-2 transition-all ' + (a ? 'border-2 border-rose-600 bg-rose-50 text-rose-950 font-bold ' : ' text-on-surface-variant hover:') + '"><div class="w-7 h-7 rounded-lg ' + (a ? 'bg-rose-200 text-rose-900' : 'glass-chip text-on-surface-variant') + ' flex items-center justify-center shrink-0"><span class="material-symbols-outlined text-[15px]">' + cat.icon + '</span></div><div class="flex flex-col min-w-0"><span class="font-label-md text-[11px] leading-tight truncate">' + cat.label + '</span><span class="text-[9px] text-on-surface-variant/80 truncate leading-tight">' + cat.desc + '</span></div></button>'; }).join('')}
            </div>
          </div>

          <!-- Input Wajib No. Faktur / Ball untuk BIAYA BELANJA SEPATU -->
          <div id="container-faktur-wajib-belanja" class="${defaultCategory === 'BIAYA BELANJA SEPATU' ? '' : 'hidden'} glass-card glass-sheen rounded-2xl p-4 flex flex-col gap-2 border border-rose-500/35">
            <div class="flex items-center justify-between">
              <label class="font-label-md text-xs text-rose-950 font-bold flex items-center gap-1.5">
                <span class="material-symbols-outlined text-[18px] text-rose-700">receipt_long</span>
                <span>Nomor Faktur / Ball</span>
                <span class="text-rose-600 font-bold">*Wajib Diisi</span>
              </label>
              <span class="font-label-sm text-[10px] px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 font-bold uppercase tracking-wider">Acuan Faktur</span>
            </div>
            <p class="text-[11px] text-on-surface-variant leading-tight">
              Nomor faktur ini menjadi acuan utama untuk biaya ongkir belanja dan data barang masuk (stok).
            </p>
            <input 
              type="text" 
              id="input-faktur-belanja-wajib" 
              placeholder="Contoh: BALL-01 atau FAK-519" 
              value="${defaultCategory === 'BIAYA BELANJA SEPATU' ? defaultNota : ''}" 
              class="w-full px-3.5 py-2.5 rounded-xl glass-input text-on-surface font-body-md text-sm focus:outline-none focus:ring-2 focus:ring-rose-500 font-bold tracking-wide transition-all" 
            />
          </div>

          <!-- Input Pilihan Faktur Belanja untuk BIAYA ONGKIR BELANJA -->
          <div id="container-faktur-ongkir" class="${defaultCategory === 'BIAYA ONGKIR BELANJA' ? '' : 'hidden'} glass-card glass-sheen rounded-2xl p-4 flex flex-col gap-2 border border-primary/25">
            <div class="flex items-center justify-between">
              <label class="font-label-md text-xs text-primary font-bold flex items-center gap-1.5">
                <span class="material-symbols-outlined text-[18px]">local_shipping</span>
                <span>Faktur Belanja Terkait (Ongkir)</span>
              </label>
              <span class="font-label-sm text-[10px] px-2 py-0.5 rounded-full bg-primary/10 text-primary font-bold uppercase tracking-wider">HPP</span>
            </div>
            <p class="text-[11px] text-on-surface-variant leading-tight">
              Pilih dari daftar faktur belanja sepatu yang sudah diinput sebelumnya agar ongkir ini terhitung otomatis di HPP.
            </p>
            <select id="select-faktur-ongkir" class="w-full px-3 py-2 rounded-xl glass-input text-on-surface font-body-md text-xs focus:outline-none focus:ring-2 focus:ring-primary/40 font-semibold transition-all">
              <option value="">-- Pilih Faktur Belanja Sepatu --</option>
              ${belanjaFakturList.map((f) => {
                const isSelected = defaultNota && (defaultNota.toUpperCase() === f.nota.toUpperCase());
                return `<option value="${f.nota}" ${isSelected ? 'selected' : ''}>${f.nota} • Rp ${formatRupiah(f.amount, '')} • ${f.date}</option>`;
              }).join('')}
              <option value="__MANUAL__" ${defaultNota && !belanjaFakturList.some(f => f.nota.toUpperCase() === defaultNota.toUpperCase()) ? 'selected' : ''}>✍️ Ketik Nomor Faktur Baru / Lainnya...</option>
            </select>
            <div id="wrapper-input-faktur-ongkir-manual" class="${(defaultNota && !belanjaFakturList.some(f => f.nota.toUpperCase() === defaultNota.toUpperCase())) ? '' : 'hidden'} flex flex-col gap-1 mt-1">
              <input type="text" id="input-faktur-ongkir-manual" placeholder="Contoh: BALL-01 atau FAK-519" value="${defaultCategory === 'BIAYA ONGKIR BELANJA' ? defaultNota : ''}" class="w-full px-3 py-2 rounded-xl glass-input text-on-surface font-body-md text-xs focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all font-semibold" />
              <span class="text-[10px] text-on-surface-variant">Ketik nomor faktur jika belum tercatat di daftar belanja</span>
            </div>
          </div>
 <div class="glass-card glass-sheen rounded-2xl p-4 flex flex-col gap-1.5">
            <div class="flex items-center justify-between">
              <label class="font-label-md text-xs text-on-surface font-bold flex items-center gap-1.5"><span class="material-symbols-outlined text-rose-700 text-[18px]">description</span><span>Keterangan Pengeluaran</span></label>
              <span class="font-label-sm text-[10px] text-on-surface-variant">Rincian</span>
            </div>
 <input type="text" id="input-keluar-keterangan" placeholder="Contoh: Ongkir Shopee order #9921..." value="${defaultKeterangan}" class="w-full px-3.5 py-2.5 rounded-xl glass-input text-on-surface font-body-md text-sm focus:outline-none focus:ring-2 focus:ring-rose-400 transition-all" />
          </div>
 <div class="w-full glass-card glass-sheen rounded-2xl p-4 flex flex-col gap-2">
            <div class="flex items-center justify-between">
              <span class="font-label-sm text-[11px] text-on-surface-variant uppercase tracking-wider font-semibold">Nominal Pengeluaran (IDR)</span>
              <span class="font-label-sm text-[11px] px-2 py-0.5 rounded-full bg-rose-100 text-rose-900 border border-rose-200 font-semibold">Pengeluaran Toko</span>
            </div>
            <div class="flex items-baseline gap-2 py-1">
              <span class="font-headline-sm text-xl text-on-surface-variant font-bold">Rp</span>
              <input type="text" id="input-nominal" inputmode="numeric" value="${defaultNominalKeluar}" class="font-currency-display text-3xl font-bold text-rose-700 bg-transparent focus:outline-none w-full tracking-tight select-all font-tabular" placeholder="0" />
            </div>
            <div class="h-0.5 w-full bg-white/50 rounded-full my-1"></div>
            <div class="flex items-center gap-1.5 overflow-x-auto pb-1 -mx-1 px-1">
              <button type="button" class="denom-chip shrink-0 px-2.5 py-1.5 rounded-lg glass-chip-btn text-on-surface font-label-sm text-xs" data-add="10000">+10.000</button>
              <button type="button" class="denom-chip shrink-0 px-2.5 py-1.5 rounded-lg glass-chip-btn text-on-surface font-label-sm text-xs" data-add="50000">+50.000</button>
              <button type="button" class="denom-chip shrink-0 px-2.5 py-1.5 rounded-lg glass-chip-btn text-on-surface font-label-sm text-xs" data-add="100000">+100.000</button>
              <button type="button" class="denom-chip shrink-0 px-2.5 py-1.5 rounded-lg glass-chip-btn text-on-surface font-label-sm text-xs" data-add="500000">+500.000</button>
 <button type="button" id="btn-denom-reset" class="shrink-0 px-2.5 py-1.5 rounded-lg glass-chip text-on-surface-variant font-label-sm text-xs active:scale-95">Reset</button>
            </div>
          </div>
 <div class="glass-card glass-sheen rounded-2xl p-4 flex flex-col gap-2">
            <div class="flex items-center justify-between">
              <label class="font-label-md text-xs text-on-surface font-bold flex items-center gap-1.5"><span class="material-symbols-outlined text-rose-700 text-[18px]">receipt_long</span><span>Foto Bukti Transaksi</span></label>
              <span class="font-label-sm text-[10px] text-on-surface-variant">Screenshot / Struk</span>
            </div>
            <input type="file" id="input-keluar-photo" accept="image/*" class="hidden" />
 <label for="input-keluar-photo" id="keluar-photo-placeholder" class="${defaultPhoto ? 'hidden' : ''} w-full p-4 rounded-2xl border-2 border-dashed hover:border-rose-400 glass-panel cursor-pointer flex flex-col items-center justify-center gap-1.5 text-center transition-all active:scale-[0.99]">
              <div class="w-12 h-12 rounded-full bg-rose-100 text-rose-800 flex items-center justify-center shadow-inner"><span class="material-symbols-outlined text-2xl">add_photo_alternate</span></div>
              <span class="font-label-md text-xs font-bold text-on-surface mt-1">Unggah Screenshot / Foto Bukti Transfer</span>
              <span class="font-body-sm text-[11px] text-on-surface-variant">Ketuk untuk memilih screenshot m-banking atau foto struk</span>
            </label>
            <div id="keluar-photo-preview-box" class="${defaultPhoto ? '' : 'hidden'} relative rounded-2xl overflow-hidden border border-white/70 bg-black/5">
              <img id="keluar-photo-preview-img" src="${defaultPhoto}" alt="Bukti Transfer" class="w-full h-44 object-cover object-center" />
              <div class="absolute bottom-2 left-2 right-2 flex items-center justify-between p-2 rounded-xl bg-black/60 backdrop-blur-md text-white">
                <span class="font-label-sm text-[11px] font-semibold flex items-center gap-1"><span class="material-symbols-outlined text-[16px] text-emerald-400">check_circle</span><span>SS Transfer Terlampir</span></span>
                <div class="flex items-center gap-1.5">
                  <label for="input-keluar-photo" id="btn-retake-keluar-photo" class="cursor-pointer px-2.5 py-1 rounded-lg bg-white/20 hover:bg-white/30 text-xs font-semibold active:scale-95 select-none">Ganti</label>
                  <button type="button" id="btn-remove-keluar-photo" class="p-1 rounded-lg bg-rose-600/80 hover:bg-rose-700 text-white active:scale-95"><span class="material-symbols-outlined text-[16px]">delete</span></button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <button type="submit" id="btn-submit-trx" class="w-full mt-1 h-14 ${initialType === 'masuk' ? 'glass-primary glass-btn glass-sheen text-primary-btn' : 'glass-rose glass-btn glass-sheen text-primary-btn'} rounded-2xl font-label-md text-base font-bold flex items-center justify-center gap-2">
          <span class="material-symbols-outlined text-[22px]">save</span>
          <span id="btn-submit-text">${isEdit ? 'Simpan Perubahan' : (initialType === 'masuk' ? 'Simpan Kas Masuk' : 'Simpan Kas Keluar')}</span>
        </button>
      </form>
    </div>
  `;
}

export function initTambahTransaksiPage(router, store, params = {}) {
  bindHeaderEvents(router);
  const editId = (params && params.editId) || (document.getElementById('edit-trx-id') && document.getElementById('edit-trx-id').value) || '';
  const isEditMode = Boolean(editId);
  const existingTrx = isEditMode ? store.getTransactionById(editId) : null;
  let currentType = existingTrx ? existingTrx.type : (params.type === 'keluar' ? 'keluar' : 'masuk');
  let selectedKategoriKeluar = (existingTrx && existingTrx.category) || KATEGORI_KELUAR[0].label;
  let keluarPhotoDataUrl = (existingTrx && existingTrx.photo) || null;
  const stockReportInit = store.getRealtimeStockReport ? store.getRealtimeStockReport({ excludeTrxId: isEditMode ? editId : null }) : { summary: {} };
  const globalSisaPasang = Number(stockReportInit.summary?.totalSisaPasang) || 0;

  // Baca item kartu yang sudah ada di DOM agar ID 100% cocok dengan elemen HTML
  let saleItems = [];
  const initialCards = document.querySelectorAll('#sale-items-container .sale-item-card');
  if (initialCards && initialCards.length > 0) {
    saleItems = Array.from(initialCards).map((card) => {
      const id = card.getAttribute('data-sale-item-id');
      const nameInput = card.querySelector('.sale-item-name');
      const priceInput = card.querySelector('.sale-item-price');
      const qtyInput = card.querySelector('.sale-item-qty');
      const totalVal = parseRupiah(priceInput ? priceInput.value : '0');
      const qtyVal = Math.max(1, parseInt(qtyInput ? qtyInput.value : '1', 10) || 1);
      return {
        id,
        name: nameInput ? nameInput.value.trim() : '',
        kondisi: 'Bagus',
        totalPrice: totalVal,
        price: qtyVal > 0 ? Math.round(totalVal / qtyVal) : totalVal,
        qty: qtyVal,
        isTotalPrice: true
      };
    });
  } else if (isEditMode && existingTrx && existingTrx.items && existingTrx.items.length > 0) {
    saleItems = existingTrx.items.map((it) => {
      const q = Number(it.qty) || 1;
      const tot = it.isTotalPrice && it.totalPrice !== undefined
        ? Number(it.totalPrice) || 0
        : (Number(it.price) || 0) * q;
      return {
        id: genItemId(),
        name: it.name || '',
        kondisi: it.kondisi || 'Bagus',
        totalPrice: tot,
        price: Number(it.price) || 0,
        qty: q,
        isTotalPrice: true
      };
    });
  } else if (isEditMode && existingTrx) {
    const q = Number(existingTrx.itemCount) || 1;
    const tot = Number(existingTrx.amount) || 0;
    saleItems = [{
      id: genItemId(),
      name: existingTrx.productName || '',
      kondisi: existingTrx.kondisi || 'Bagus',
      totalPrice: tot,
      price: tot,
      qty: q,
      isTotalPrice: true
    }];
  } else {
    saleItems = [{ id: genItemId(), name: '', kondisi: 'Bagus', totalPrice: 0, price: 0, qty: 1, isTotalPrice: true }];
  }

  const btnMasuk = document.getElementById('btn-switch-masuk');
  const btnKeluar = document.getElementById('btn-switch-keluar');
  const masukWrapper = document.getElementById('masuk-wrapper');
  const keluarWrapper = document.getElementById('keluar-wrapper');
  const btnSubmit = document.getElementById('btn-submit-trx');
  const btnSubmitText = document.getElementById('btn-submit-text');
  const dateMasukInput = document.getElementById('input-trx-date-masuk');
  const dateKeluarInput = document.getElementById('input-trx-date-keluar');

  // Sinkronisasi input tanggal antara kas masuk dan kas keluar
  if (dateMasukInput && dateKeluarInput) {
    dateMasukInput.addEventListener('change', () => {
      dateKeluarInput.value = dateMasukInput.value;
    });
    dateKeluarInput.addEventListener('change', () => {
      dateMasukInput.value = dateKeluarInput.value;
    });
  }

  function updateType(type) {
    currentType = type;
    if (currentType === 'masuk') {
      if (dateMasukInput && dateKeluarInput && dateKeluarInput.value) {
        dateMasukInput.value = dateKeluarInput.value;
      }
 if (btnMasuk) btnMasuk.className = 'flex-1 py-3 px-3 rounded-lg flex items-center justify-center gap-2 transition-all duration-200 glass-seg-active text-primary font-bold';
      if (btnKeluar) btnKeluar.className = 'flex-1 py-3 px-3 rounded-lg flex items-center justify-center gap-2 transition-all duration-200 text-on-surface-variant';
      if (masukWrapper) masukWrapper.classList.remove('hidden');
      if (keluarWrapper) keluarWrapper.classList.add('hidden');
      if (btnSubmit) btnSubmit.className = 'w-full mt-1 h-14 glass-primary glass-btn glass-sheen text-primary-btn rounded-2xl font-label-md text-base font-bold flex items-center justify-center gap-2';
      if (btnSubmitText) btnSubmitText.textContent = isEditMode ? 'Simpan Perubahan' : 'Simpan Kas Masuk';
    } else {
      if (dateMasukInput && dateKeluarInput && dateMasukInput.value) {
        dateKeluarInput.value = dateMasukInput.value;
      }
 if (btnKeluar) btnKeluar.className = 'flex-1 py-3 px-3 rounded-lg flex items-center justify-center gap-2 transition-all duration-200 glass-seg-active text-rose-800 font-bold';
      if (btnMasuk) btnMasuk.className = 'flex-1 py-3 px-3 rounded-lg flex items-center justify-center gap-2 transition-all duration-200 text-on-surface-variant';
      if (masukWrapper) masukWrapper.classList.add('hidden');
      if (keluarWrapper) keluarWrapper.classList.remove('hidden');
      if (btnSubmit) btnSubmit.className = 'w-full mt-1 h-14 glass-rose glass-btn glass-sheen text-white rounded-2xl font-label-md text-base font-bold flex items-center justify-center gap-2';
      if (btnSubmitText) btnSubmitText.textContent = isEditMode ? 'Simpan Perubahan' : 'Simpan Kas Keluar';
    }
  }

  if (btnMasuk) btnMasuk.addEventListener('click', () => updateType('masuk'));
  if (btnKeluar) btnKeluar.addEventListener('click', () => updateType('keluar'));

  // Sinkronkan data array saleItems dengan nilai sebenarnya di DOM input
  function syncSaleItemsFromDOM() {
    const cards = document.querySelectorAll('#sale-items-container .sale-item-card');
    if (!cards || cards.length === 0) return;

    cards.forEach((card, idx) => {
      const id = card.getAttribute('data-sale-item-id');
      const nameInput = card.querySelector('.sale-item-name');
      const priceInput = card.querySelector('.sale-item-price');
      const qtyInput = card.querySelector('.sale-item-qty');

      const name = nameInput ? nameInput.value.trim() : '';
      const totalPrice = parseRupiah(priceInput ? priceInput.value : '0');
      const qty = Math.max(1, parseInt(qtyInput ? qtyInput.value : '1', 10) || 1);

      let item = saleItems.find((it) => it.id === id);
      if (!item) {
        if (saleItems[idx]) {
          saleItems[idx].id = id;
          item = saleItems[idx];
        } else {
          item = { id, name: '', kondisi: 'Bagus', totalPrice: 0, price: 0, qty: 1, isTotalPrice: true };
          saleItems.push(item);
        }
      }
      if (item) {
        item.name = name;
        item.totalPrice = totalPrice;
        item.price = qty > 0 ? Math.round(totalPrice / qty) : totalPrice;
        item.qty = qty;
        item.isTotalPrice = true;
      }
    });
  }

  function recalcTotal() {
    syncSaleItemsFromDOM();
    const total = saleItems.reduce((s, it) => s + (Number(it.totalPrice) || 0), 0);
    const totalQty = saleItems.reduce((s, it) => s + (Number(it.qty) || 1), 0);
    const totalEl = document.getElementById('sale-total-amount');
    const countEl = document.getElementById('sale-total-count');
    const badgeEl = document.getElementById('sale-item-count-badge');
    if (totalEl) totalEl.textContent = total > 0 ? ('+Rp ' + formatRupiah(total, '')) : 'Rp 0';
    if (countEl) countEl.textContent = '(' + totalQty + ' pasang)';
    if (badgeEl) badgeEl.textContent = totalQty + ' pasang';

    // Peringatan ringan bila jumlah jual melebihi sisa stok global saat ini
    const warnEl = document.getElementById('sale-stock-warning');
    const warnTextEl = document.getElementById('sale-stock-warning-text');
    if (warnEl && warnTextEl) {
      if (globalSisaPasang > 0 && totalQty > globalSisaPasang) {
        warnTextEl.textContent = `Jumlah input (${totalQty} psg) melebihi sisa stok toko saat ini (${globalSisaPasang} psg).`;
        warnEl.classList.remove('hidden');
      } else {
        warnEl.classList.add('hidden');
      }
    }

    // Update ringkasan untuk tiap kartu
    saleItems.forEach((it) => {
      const card = document.querySelector(`.sale-item-card[data-sale-item-id="${it.id}"]`);
      if (card) {
        const subtotalQtyEl = card.querySelector('.sale-item-subtotal-qty');
        const subtotalValEl = card.querySelector('.sale-item-subtotal-val');
        const q = Number(it.qty) || 1;
        if (subtotalQtyEl) subtotalQtyEl.textContent = q;
        if (subtotalValEl) subtotalValEl.textContent = 'Rp ' + formatRupiah(Number(it.totalPrice) || 0, '');
      }
    });

    // Tombol + Tambah Item Lain muncul setelah item pertama memiliki nominal atau keterangan
    const addMoreBtn = document.getElementById('btn-add-sale-item');
    if (addMoreBtn) {
      const firstItem = saleItems[0];
      const isFirstItemDone = Boolean(firstItem && (Number(firstItem.totalPrice) > 0 || (firstItem.name && firstItem.name.trim().length > 0)));
      if (isFirstItemDone) {
        addMoreBtn.classList.remove('hidden');
        addMoreBtn.classList.add('flex');
      } else {
        addMoreBtn.classList.add('hidden');
        addMoreBtn.classList.remove('flex');
      }
    }
  }

  function rerenderItemsContainer() {
    const container = document.getElementById('sale-items-container');
    if (!container) return;
    container.innerHTML = saleItems.map((item, idx) => renderSaleItemCard(item, idx, saleItems.length)).join('');
    bindItemCardEvents();
    recalcTotal();
  }

  function bindItemCardEvents() {
    document.querySelectorAll('.sale-item-name').forEach((input) => {
      input.addEventListener('input', (e) => {
        const itemId = input.getAttribute('data-sale-item-id');
        let item = saleItems.find((it) => it.id === itemId);
        if (!item && saleItems.length === 1) {
          saleItems[0].id = itemId;
          item = saleItems[0];
        }
        if (item) item.name = e.target.value;
        recalcTotal();
      });
    });

    document.querySelectorAll('.sale-item-price').forEach((input) => {
      input.addEventListener('input', (e) => {
        const itemId = input.getAttribute('data-sale-item-id');
        const raw = parseRupiah(e.target.value);
        input.value = raw > 0 ? formatRupiah(raw, '') : '';
        let item = saleItems.find((it) => it.id === itemId);
        if (!item && saleItems.length === 1) {
          saleItems[0].id = itemId;
          item = saleItems[0];
        }
        if (!item) {
          syncSaleItemsFromDOM();
          item = saleItems.find((it) => it.id === itemId);
        }
        if (item) {
          item.totalPrice = raw;
          const q = Number(item.qty) || 1;
          item.price = q > 0 ? Math.round(raw / q) : raw;
          item.isTotalPrice = true;
        }
        recalcTotal();
      });
    });

    // Stepper Qty Beli (- / +) & Direct Input
    document.querySelectorAll('.btn-sale-qty-minus').forEach((btn) => {
      btn.addEventListener('click', () => {
        const itemId = btn.getAttribute('data-sale-item-id');
        let item = saleItems.find((it) => it.id === itemId);
        if (!item && saleItems.length === 1) {
          saleItems[0].id = itemId;
          item = saleItems[0];
        }
        if (!item) {
          syncSaleItemsFromDOM();
          item = saleItems.find((it) => it.id === itemId);
        }
        if (item) {
          item.qty = Math.max(1, (Number(item.qty) || 1) - 1);
          const inputQty = document.querySelector(`.sale-item-qty[data-sale-item-id="${itemId}"]`);
          if (inputQty) inputQty.value = item.qty;
          recalcTotal();
        }
      });
    });

    document.querySelectorAll('.btn-sale-qty-plus').forEach((btn) => {
      btn.addEventListener('click', () => {
        const itemId = btn.getAttribute('data-sale-item-id');
        let item = saleItems.find((it) => it.id === itemId);
        if (!item && saleItems.length === 1) {
          saleItems[0].id = itemId;
          item = saleItems[0];
        }
        if (!item) {
          syncSaleItemsFromDOM();
          item = saleItems.find((it) => it.id === itemId);
        }
        if (item) {
          item.qty = Math.min(999999, (Number(item.qty) || 1) + 1);
          const inputQty = document.querySelector(`.sale-item-qty[data-sale-item-id="${itemId}"]`);
          if (inputQty) inputQty.value = item.qty;
          recalcTotal();
        }
      });
    });

    document.querySelectorAll('.sale-item-qty').forEach((input) => {
      input.addEventListener('input', (e) => {
        const itemId = input.getAttribute('data-sale-item-id');
        let item = saleItems.find((it) => it.id === itemId);
        if (!item && saleItems.length === 1) {
          saleItems[0].id = itemId;
          item = saleItems[0];
        }
        if (!item) {
          syncSaleItemsFromDOM();
          item = saleItems.find((it) => it.id === itemId);
        }
        const val = parseInt(e.target.value, 10);
        if (item) {
          item.qty = isNaN(val) || val < 1 ? 1 : Math.min(999999, val);
          recalcTotal();
        }
      });
      input.addEventListener('blur', (e) => {
        const itemId = input.getAttribute('data-sale-item-id');
        const item = saleItems.find((it) => it.id === itemId);
        input.value = item ? (item.qty || 1) : 1;
      });
    });

    document.querySelectorAll('.btn-remove-sale-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        syncSaleItemsFromDOM();
        const itemId = btn.getAttribute('data-sale-item-id');
        saleItems = saleItems.filter((it) => it.id !== itemId);
        rerenderItemsContainer();
        showToast('Item dihapus dari daftar', 'info');
      });
    });
  }

  bindItemCardEvents();
  recalcTotal();

  if (params && params.autoAddNewItem) {
    setTimeout(() => {
      const container = document.getElementById('sale-items-container');
      if (container && container.lastElementChild) {
        container.lastElementChild.scrollIntoView({ behavior: 'smooth', block: 'center' });
        const nameInput = container.lastElementChild.querySelector('.sale-item-name');
        if (nameInput) {
          nameInput.focus();
          showToast('Siap menambah barang susulan untuk transaksi ini', 'info', 3000);
        }
      }
    }, 250);
  }

  const btnAddItem = document.getElementById('btn-add-sale-item');
  if (btnAddItem) {
    btnAddItem.addEventListener('click', () => {
      syncSaleItemsFromDOM();
      saleItems.push({ id: genItemId(), name: '', kondisi: 'Bagus', totalPrice: 0, price: 0, qty: 1, isTotalPrice: true });
      rerenderItemsContainer();
      showToast('Item baru ditambahkan!', 'success');
      setTimeout(() => {
        const container = document.getElementById('sale-items-container');
        if (container && container.lastElementChild) container.lastElementChild.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 100);
    });
  }

  const selectedKategoriLabel = document.getElementById('selected-kategori-label');
  const catButtons = document.querySelectorAll('.btn-cat-keluar');
  const containerFakturWajib = document.getElementById('container-faktur-wajib-belanja');
  const inputFakturWajib = document.getElementById('input-faktur-belanja-wajib');
  const containerFakturOngkir = document.getElementById('container-faktur-ongkir');
  const selectFakturOngkir = document.getElementById('select-faktur-ongkir');
  const wrapperInputFakturOngkirManual = document.getElementById('wrapper-input-faktur-ongkir-manual');
  const inputFakturOngkirManual = document.getElementById('input-faktur-ongkir-manual');

  if (selectFakturOngkir) {
    selectFakturOngkir.addEventListener('change', () => {
      if (selectFakturOngkir.value === '__MANUAL__') {
        if (wrapperInputFakturOngkirManual) wrapperInputFakturOngkirManual.classList.remove('hidden');
        if (inputFakturOngkirManual) inputFakturOngkirManual.focus();
      } else {
        if (wrapperInputFakturOngkirManual) wrapperInputFakturOngkirManual.classList.add('hidden');
      }
    });
  }

  catButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedKategoriKeluar = btn.getAttribute('data-cat-keluar');
      if (selectedKategoriLabel) selectedKategoriLabel.textContent = selectedKategoriKeluar;

      // Toggle container faktur sesuai kategori pengeluaran
      if (selectedKategoriKeluar === 'BIAYA BELANJA SEPATU') {
        if (containerFakturWajib) containerFakturWajib.classList.remove('hidden');
        if (containerFakturOngkir) containerFakturOngkir.classList.add('hidden');
        if (inputFakturWajib && !inputFakturWajib.value) {
          setTimeout(() => inputFakturWajib.focus(), 150);
        }
      } else if (selectedKategoriKeluar === 'BIAYA ONGKIR BELANJA') {
        if (containerFakturWajib) containerFakturWajib.classList.add('hidden');
        if (containerFakturOngkir) containerFakturOngkir.classList.remove('hidden');
      } else {
        if (containerFakturWajib) containerFakturWajib.classList.add('hidden');
        if (containerFakturOngkir) containerFakturOngkir.classList.add('hidden');
      }

      catButtons.forEach((b) => {
        b.className = 'btn-cat-keluar p-2.5 rounded-xl border text-left flex items-center gap-2 transition-all glass-chip-btn text-on-surface-variant';
        const id2 = b.querySelector('div:first-of-type');
 if (id2) id2.className = 'w-7 h-7 rounded-lg glass-chip text-on-surface-variant flex items-center justify-center shrink-0';
      });
      btn.className = 'btn-cat-keluar p-2.5 rounded-xl border text-left flex items-center gap-2 transition-all border-2 border-rose-600 bg-rose-50 text-rose-950 font-bold shadow-sm';
      const id2 = btn.querySelector('div:first-of-type');
      if (id2) id2.className = 'w-7 h-7 rounded-lg bg-rose-200 text-rose-900 flex items-center justify-center shrink-0';
    });
  });

  const keluarPhotoInput = document.getElementById('input-keluar-photo');
  const keluarPlaceholder = document.getElementById('keluar-photo-placeholder');
  const keluarPreviewBox = document.getElementById('keluar-photo-preview-box');
  const keluarPreviewImg = document.getElementById('keluar-photo-preview-img');
  // Foto dibuka native via <label for="input-keluar-photo"> agar andal di browser HP / WebView
  const btnRemoveKP = document.getElementById('btn-remove-keluar-photo');
  if (btnRemoveKP) {
    btnRemoveKP.addEventListener('click', () => {
      keluarPhotoDataUrl = null;
      if (keluarPhotoInput) keluarPhotoInput.value = '';
      if (keluarPreviewImg) keluarPreviewImg.src = '';
      if (keluarPreviewBox) keluarPreviewBox.classList.add('hidden');
      if (keluarPlaceholder) keluarPlaceholder.classList.remove('hidden');
      showToast('Foto bukti transfer dihapus.', 'info');
    });
  }
  if (keluarPhotoInput) {
    keluarPhotoInput.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      // Reset value agar memilih file yang sama lagi tetap memicu event change
      keluarPhotoInput.value = '';

      // Kompres foto agar tidak melampaui kuota penyimpanan browser
      compressImageFile(file).then((dataUrl) => {
        keluarPhotoDataUrl = dataUrl;
        if (keluarPreviewImg) keluarPreviewImg.src = keluarPhotoDataUrl;
        if (keluarPlaceholder) keluarPlaceholder.classList.add('hidden');
        if (keluarPreviewBox) keluarPreviewBox.classList.remove('hidden');
        showToast('Bukti transfer berhasil dilampirkan!', 'success');
      }).catch((err) => {
        console.warn('Gagal memproses foto', err);
        showToast('Foto gagal diproses. Coba pilih foto lain.', 'error');
      });
    });
  }

  const inputNominal = document.getElementById('input-nominal');
  if (inputNominal) { inputNominal.addEventListener('input', () => { const raw = parseRupiah(inputNominal.value); inputNominal.value = formatRupiah(raw, ''); }); }
  document.querySelectorAll('.denom-chip').forEach((btn) => {
    btn.addEventListener('click', () => { if (!inputNominal) return; inputNominal.value = formatRupiah(parseRupiah(inputNominal.value) + (Number(btn.getAttribute('data-add')) || 0), ''); });
  });
  const btnReset = document.getElementById('btn-denom-reset');
  if (btnReset && inputNominal) btnReset.addEventListener('click', () => { inputNominal.value = '0'; });

  document.querySelectorAll('input[name="ongkirOption"]').forEach((radio) => {
    radio.addEventListener('change', () => {
      document.querySelectorAll('.ongkir-radio-card').forEach((card) => {
        card.className = 'ongkir-radio-card cursor-pointer p-2.5 rounded-xl border glass-chip-btn text-on-surface-variant flex flex-col items-center justify-center text-center transition-all';
        const ts = card.querySelector('span:first-of-type');
        if (ts) ts.className = 'font-label-md text-sm font-bold tracking-tight text-on-surface';
      });
      const parent = radio.closest('.ongkir-radio-card');
      if (parent) {
        parent.className = 'ongkir-radio-card cursor-pointer p-2.5 rounded-xl border-2 border-primary bg-secondary-container text-primary flex flex-col items-center justify-center text-center transition-all shadow-sm';
        const ts = parent.querySelector('span:first-of-type');
        if (ts) ts.className = 'font-label-md text-sm font-bold tracking-tight text-primary';
      }
    });
  });

  function handleSubmit() {
    try {
      if (currentType === 'masuk') {
        syncSaleItemsFromDOM();

        // Singkirkan kartu tambahan yang benar-benar kosong jika ada lebih dari 1 kartu
        if (saleItems.length > 1) {
          const filled = saleItems.filter((it) => (Number(it.totalPrice) || 0) > 0 || (it.name && it.name.trim()));
          if (filled.length > 0) {
            saleItems = filled;
          }
        }

        // Cek jika ada item yang diisi keterangan tapi total harga bayarnya masih 0
        for (let i = 0; i < saleItems.length; i++) {
          const it = saleItems[i];
          if ((it.name && it.name.trim()) && (Number(it.totalPrice) || 0) <= 0) {
            showToast(`Item #${i + 1} (${it.name}) belum memiliki Total Harga Bayar.`, 'error', 3500);
            const cardEl = document.querySelector(`.sale-item-card[data-sale-item-id="${it.id}"]`);
            if (cardEl) {
              cardEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
              const priceInput = cardEl.querySelector('.sale-item-price');
              if (priceInput) priceInput.focus();
            }
            return;
          }
        }

        const validItems = saleItems.filter((it) => (Number(it.totalPrice) || 0) > 0);
        if (validItems.length === 0) {
          showToast('Masukkan Total Harga Bayar minimal 1 item penjualan', 'error');
          return;
        }

        const dateInputMasuk = document.getElementById('input-trx-date-masuk');
        const trxDate = (dateInputMasuk && dateInputMasuk.value) ? dateInputMasuk.value : getLocalDateString();
        const buyerName = (document.getElementById('input-buyer-name') && document.getElementById('input-buyer-name').value.trim()) || '';
        const noteVal = (document.getElementById('input-notes') && document.getElementById('input-notes').value.trim()) || '';
        const ongkirRadio = document.querySelector('input[name="ongkirOption"]:checked');
        const ongkirVal = ongkirRadio ? ongkirRadio.value : 'FO';
        const totalAmount = validItems.reduce((s, it) => s + (Number(it.totalPrice) || 0), 0);
        const totalQty = validItems.reduce((s, it) => s + (Number(it.qty) || 1), 0);
        const itemNames = validItems.filter((it) => it.name).map((it) => it.name);
        let title = '';
        if (buyerName && itemNames.length > 0) title = buyerName + ' \u2022 ' + itemNames.join(', ');
        else if (buyerName) title = buyerName + ' \u2022 ' + totalQty + ' psg';
        else if (itemNames.length > 0) title = itemNames.join(', ');
        else if (noteVal) title = noteVal;
        else title = 'Penjualan ' + totalQty + ' Pasang Sepatu';
        const primaryProduct = validItems.find((it) => it.name);
        const trxData = {
          type: 'masuk',
          category: 'Penjualan Sepatu',
          date: trxDate,
          amount: totalAmount,
          title,
          buyer: buyerName,
          ongkir: ongkirVal,
          note: noteVal,
          barcode: null,
          productName: primaryProduct ? primaryProduct.name : null,
          kondisi: 'Bagus',
          photo: null,
          items: validItems.map((it) => {
            const q = Number(it.qty) || 1;
            const tot = Number(it.totalPrice) || 0;
            return {
              barcode: null,
              name: it.name || null,
              kondisi: 'Bagus',
              totalPrice: tot,
              price: q > 0 ? Math.round(tot / q) : tot,
              qty: q,
              isTotalPrice: true,
              photo: null
            };
          }),
          itemCount: totalQty
        };
        if (isEditMode) {
          store.updateTransaction(editId, trxData);
          showToast('Perubahan penjualan berhasil disimpan!', 'success');
        } else {
          store.addTransaction(trxData);
          showToast('Penjualan ' + totalQty + ' pasang disimpan!', 'success');
        }
      } else {
        const amount = parseRupiah(inputNominal ? inputNominal.value : '0');
        if (amount <= 0) { showToast('Nominal pengeluaran harus lebih dari 0', 'error'); return; }
        const keteranganKeluar = (document.getElementById('input-keluar-keterangan') && document.getElementById('input-keluar-keterangan').value.trim()) || selectedKategoriKeluar;
        const dateInputKeluar = document.getElementById('input-trx-date-keluar');
        const trxDate = (dateInputKeluar && dateInputKeluar.value) ? dateInputKeluar.value : getLocalDateString();
        let fakturNota = '';
        if (selectedKategoriKeluar === 'BIAYA BELANJA SEPATU') {
          const valWajib = inputFakturWajib ? inputFakturWajib.value.trim() : '';
          if (!valWajib) {
            showToast('Nomor Faktur / Ball WAJIB diisi untuk Biaya Belanja Sepatu!', 'error');
            if (inputFakturWajib) inputFakturWajib.focus();
            return;
          }
          fakturNota = valWajib;
        } else if (selectedKategoriKeluar === 'BIAYA ONGKIR BELANJA') {
          if (selectFakturOngkir) {
            if (selectFakturOngkir.value === '__MANUAL__') {
              fakturNota = inputFakturOngkirManual ? inputFakturOngkirManual.value.trim() : '';
            } else {
              fakturNota = selectFakturOngkir.value.trim();
            }
          }
        }

        const keluarData = {
          type: 'keluar',
          category: selectedKategoriKeluar,
          date: trxDate,
          amount,
          title: keteranganKeluar,
          keterangan: keteranganKeluar,
          nota: fakturNota || (existingTrx ? existingTrx.nota : null),
          photo: keluarPhotoDataUrl || (existingTrx ? existingTrx.photo : null)
        };
        if (isEditMode) {
          store.updateTransaction(editId, keluarData);
          showToast('Perubahan pengeluaran berhasil disimpan!', 'success');
        } else {
          store.addTransaction(keluarData);
          showToast('Pengeluaran [' + selectedKategoriKeluar + '] berhasil dicatat!', 'success');
        }
      }
      setTimeout(() => { router.navigate('transaksi'); }, 200);
    } catch (err) {
      console.error('Error saat menyimpan transaksi:', err);
      showToast('Gagal menyimpan: ' + (err.message || 'Terjadi kesalahan sistem'), 'error');
    }
  }

  const form = document.getElementById('form-tambah-trx');
  if (form) form.addEventListener('submit', (e) => { e.preventDefault(); handleSubmit(); });
  const btnSubmitTrx = document.getElementById('btn-submit-trx');
  if (btnSubmitTrx) btnSubmitTrx.addEventListener('click', (e) => { e.preventDefault(); handleSubmit(); });
  const saveHeaderBtn = document.getElementById('btn-save-header');
  if (saveHeaderBtn) saveHeaderBtn.addEventListener('click', (e) => { e.preventDefault(); handleSubmit(); });
}
