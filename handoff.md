# Handoff Project: Kas Juara Sepatu 👟

Dokumen acuan status dan riwayat pengembangan aplikasi **Kas Juara Sepatu (Laporan Juara)**.

---

## 📌 Ringkasan Proyek
- **Aplikasi:** Buku Kas Digital & Manajemen Stok Toko Sepatu (PWA, Mobile-First, Offline-First, Realtime Sync)
- **Repositori:** [juarasepatu888-sudo/keuangan](https://github.com/juarasepatu888-sudo/keuangan) (Branch: `main`)
- **Supabase Project:** `carolcjpbogxwdvqruzg` (Tabel: `app_state`, Key: `kas_juara_main`)
- **Google Spreadsheet Aktif:** [`17Z74OlTkIuWo54yffiu3nYPdv5jCm-v4Nl_M9eWixJ0`](https://docs.google.com/spreadsheets/d/17Z74OlTkIuWo54yffiu3nYPdv5jCm-v4Nl_M9eWixJ0/edit) (Judul: `kasjuarasepatu`)
- **Service Account Google:** `sheet-syc-keuangan@keuangan-juara-sepatu.iam.gserviceaccount.com` (File kunci: `src/config/service-account.json`)

---

## 🛠️ Tech Stack
- **Frontend:** Vanilla JavaScript (ES Modules), HTML5, Tailwind CSS
- **Build Tool:** Vite 6.x
- **Database Cloud:** Supabase (PostgreSQL + Realtime Channels)
- **Penyimpanan Lokal:** `localStorage` (untuk caching offline & base64 foto barang)
- **PWA:** `vite-plugin-pwa` (Workbox Service Worker)
- **Barcode Scanner:** `html5-qrcode`

---

## 🕒 Log Pembaruan Terkini (9 - 12 Desember 2026)

### 1. Mode Offline dengan Antrean Pending Sync & Smart Merge (12 Des 2026 - Commit `b6f4e9d`)
- **Fitur:** Aplikasi tetap dapat mencatat transaksi, belanja, tutup sesi, dan pengiriman saat offline di `localStorage` dengan antrean `kas_juara_pending_sync_v1`.
- **Auto-Sync & Smart Merge:** Saat koneksi internet kembali (`online` event) atau aplikasi dibuka kembali, `_smartMergeStates()` menggabungkan data cloud terbaru dengan data offline berdasarkan ID unik (`TRX-...`, `SUP-...`, `KSR-...`, dan `liveSessionState`) lalu mengunggahnya ke Supabase tanpa menimpa data perangkat lain.

### 2. Login Multi-Kasir Username + PIN & Jejak Nama Kasir (11 Des 2026 - Commit `6e3e6e9`)
- **Layar Login (`pin-login.js`):** Menambahkan mode **Admin / Atasan** (PIN 6 digit) dan **Kasir (Username + PIN)** dengan quick-pick chips akun kasir aktif (fallback default `@kasir` / PIN `111111` jika belum ada akun custom).
- **Manajemen Akun Kasir (`pengaturan.js`):** Admin dapat membuat akun kasir terpisah (`Nama`, `Username`, `PIN 6 digit` terenkripsi SHA-256), mengubah PIN, mengaktifkan/menonaktifkan, atau menghapus akun (tersinkron ke Supabase).
- **Jejak Penginput:** Setiap transaksi (`cashierName`), penutupan sesi (`lastClosedBy`), dan update pengiriman (`shippingUpdatedBy`) otomatis mencatat nama user yang bertugas.

### 3. Sesi Live Tak Terbatas, Tutup Sesi & Reset Sesi Admin (10 Des 2026 - Commit `80d95f8`, `d9f61a1`, `60c8e3c`)
- **Sesi Tanpa Batas (`Sesi 1`, `Sesi 2`, `Sesi 3`, ...):** State `liveSessionState` (`cycleId`, `activeSessionNum`, `closedSessions`) disimpan dan disinkronkan via Supabase antar-HP.
- **Tombol `Tutup Sesi`:** Mengunci sesi aktif (`🔒`) sehingga Kasir tidak bisa mengedit/+Barang di sesi sebelumnya (hanya Admin yang bisa edit lintas sesi), dan otomatis lanjut ke sesi berikutnya dengan ringkasan KPI ter-reset dari **Rp 0**.
- **Reset Manual Admin:** Penomoran sesi tidak otomatis reset saat ganti hari; **Admin** memiliki tombol **`Reset Sesi`** di halaman Transaksi untuk mengulang siklus ke `Sesi 1` tanpa menghapus transaksi lama.
- **Laporan per Sesi (`laporan.js`):** Menampilkan perbandingan omzet, jumlah pasang, dan nota untuk seluruh sesi yang tercatat pada tanggal terpilih.

### 4. Sistem 3 Hak Akses Role: Admin, Atasan, Kasir (10 Des 2026 - Commit `17deb4e`)
- **Kasir:** Hanya mengakses halaman **Stock** (tanpa nominal modal/harga beli & ekspor CSV), **Transaksi** (hanya Kas Masuk penjualan, boleh `+ Catat Transaksi Baru` dan `+ Barang` pada sesi aktif; tab `- Kas Keluar` disembunyikan), dan **Kirim** (update status `Kemas → Kirim` & resi).
- **Atasan:** Dapat membuka semua halaman secara **Read-Only** (tidak bisa menambah, mengedit, menghapus, verifikasi, atau mengubah pengaturan).
- **Admin:** Akses penuh seluruh aplikasi termasuk manajemen PIN dan akun kasir.

### 5. Skema Bagi Hasil Investasi 50:50 & Default Ongkir COD (10 Des 2026 - Commit `fba5058`, `f78f804`)
- Mengubah pembagian hasil bersih investasi dari **60% Investor : 40% Pengelola** menjadi **50% Investor : 50% Pengelola**.
- Mengatur default opsi ongkir di form **Tambah Transaksi** langsung ke **COD**.

### 6. Penyederhanaan Stok Global, 2 Kamera + OCR & Banner Status Supabase (9 Des 2026 - Commit `1459986` - `b82cf22`)
- **Stok Global (`71dab49`):** Menghapus pencatatan barcode per pasang dan menu **Stock Opname**; stok masuk dan penjualan menghitung total pasang secara global.
- **2 Fitur Kamera + OCR (`d62c43c`, `adb534c`, `b82cf22`):** Menambahkan kamera **Bukti Transaksi** (dilengkapi OCR untuk membaca nominal otomatis ke kolom Total Harga Bayar) dan kamera **Foto Sepatu**, diposisikan tepat di bawah tanggal transaksi.
- **Banner Status Supabase (`1459986`):** Menampilkan banner peringatan otomatis + tombol *Coba Lagi* apabila koneksi/proyek Supabase bermasalah atau perangkat sedang offline.

---

## 🕒 Log Pembaruan Sebelumnya (12 - 14 November 2026)

### 1. Peningkatan Batas Input Jumlah Pasang Belanja & Transaksi (14 Nov 2026 - Commit `dcfb35d`)
- **Masalah:** Pada form halaman **Belanja** (`tambah-barang-masuk.js`), input *Jumlah Pasang* dibatasi maksimal `999` pasang (`max="999"` dan `Math.min(999, ...)`). Toko membutuhkan pencatatan belanja grosir/partai hingga ribuan pasang (contoh: 1.100 pasang). Selain itu, lebar kotak angka sebelumnya sempit (`w-10` = 40px) sehingga angka ribuan terpotong.
- **Perbaikan:**
  - Atribut input diubah ke `min="1" max="999999"`.
  - Logika event listener tombol `+` dan input manual diubah dari `Math.min(999, ...)` menjadi `Math.min(999999, ...)`.
  - Tata letak diubah menjadi `flex-1 min-w-0` agar kotak input melebar otomatis dan angka ribuan hingga ratusan ribu tampil rapi.
  - Perubahan serupa diterapkan pada form **Transaksi Kas Masuk** (`tambah-transaksi.js`) agar mendukung transaksi penjualan partai/grosir dalam jumlah besar.

---

### 2. Penjelasan & Logika Laporan HPP Sepatu (Modal + Ongkir) (14 Nov 2026)
- **Konteks:** Pada halaman Laporan Keuangan, card *HPP RATA-RATA / PSG* menampilkan angka **Rp 319.671 / psg**.
- **Rumus & Sumber Perhitungan:**
  $$\text{HPP Rata-rata} = \frac{\text{Total Biaya Belanja Sepatu} + \text{Total Ongkir Belanja}}{\text{Total Pasang Sepatu}}$$
- **Detail Komponen:**
  1. **Total Belanja Sepatu (Rp 295.661.000):**
     - Faktur Stok `SUPLIERSEPATU-898` (1.100 psg × Rp 160.000): **Rp 176.000.000**
     - Kas Keluar Nota `QTY1100TH01` (*SEPATU BOOTS*): **Rp 119.661.000**
     - Dijumlahkan karena nomor nota/faktur berbeda sehingga sistem mendeteksi "2 Faktur Belanja".
  2. **Total Ongkir Belanja (Rp 55.977.000):**
     - Tiket Mustafa 1: Rp 4.328.000
     - Operasional 1 Tiket: Rp 5.000.000
     - Ongkir Lory: Rp 42.250.000
     - Packing Rolly TH: Rp 4.399.000
  3. **Total Biaya Modal Riil:**
     $$\text{Rp } 295.661.000 + \text{Rp } 55.977.000 = \text{Rp } 351.638.000$$
  4. **Eksekusi:**
     $$\frac{\text{Rp } 351.638.000}{1.100 \text{ pasang}} = \text{Rp } 319.670,909... \rightarrow \mathbf{Rp\ 319.671\ \text{/psg}}$$
- **Rekomendasi Operasional:** Nomor nota Kas Keluar (`QTY1100TH01`) dan nomor faktur Belanja Stok (`SUPLIERSEPATU-898`) disamakan agar sistem otomatis mengaitkannya sebagai satu kesatuan faktur dan tidak menghitung dobel nominal belanja.

---

### 3. Perbaikan Barcode Dropdown pada Fitur "+ Barang" Buku Transaksi (12 Nov 2026 - Commit `4f55864`)
- **Masalah:** Pada halaman Buku Transaksi (`transaksi-list.js`), saat menekan tombol `+ Barang` untuk menambah item pada transaksi pembeli yang sudah ada, dropdown *"Pilih Sepatu dari Stok / Barcode"* tidak memunculkan barcode yang sudah dibeli di transaksi tersebut.
- **Penyebab:** Fungsi `populateModalStockDropdown` sempat menghitung `usedInCurrentTrx` dan menguranginya lagi dari `sisaStock`. Akibatnya, barang yang seluruh stoknya sedang ada di transaksi tersebut terhitung `sisaTersedia = 0` sehingga disembunyikan.
- **Perbaikan:** Menghapus pengurangan ganda `usedInCurrentTrx`. Fungsi kini langsung menggunakan hasil `store.getAvailableProducts(addItemTargetTrxId)` yang sudah mengecualikan transaksi target secara benar. Barcode dari transaksi tersebut tetap muncul dan dapat ditambahkan kembali selama stok gudang mencukupi.

---

### 4. Perbaikan Default ID Google Spreadsheet & Sinkronisasi (12 Nov 2026 - Commit `4f55864`)
- **Masalah:** Indikasi data Google Spreadsheet kosong karena fallback default di `store.js` baris 2669 & 2689 sempat mengarah ke spreadsheet lama yang berstatus permission error (`1iTev6j8z2GBzEGSz1Ui9fEMtYjEs30yQnOM8LfhI53Y`).
- **Perbaikan:**
  - Fallback default ID spreadsheet di `src/store/store.js` diperbarui ke spreadsheet aktif toko: `17Z74OlTkIuWo54yffiu3nYPdv5jCm-v4Nl_M9eWixJ0`.
  - Verifikasi ke Google Sheets API memastikan data transaksi dan dashboard lengkap tersimpan di spreadsheet `kasjuarasepatu`.
  - File kunci Service Account (`src/config/service-account.json`) dipastikan aktif untuk email `sheet-syc-keuangan@keuangan-juara-sepatu.iam.gserviceaccount.com`.

---

### 5. Fleksibilitas Barcode Sama pada Penjualan Kas Masuk (12 Nov 2026 - Commit `2eabac7` & `5bc33b6`)
- **Kebutuhan:** Dalam 1 transaksi, pembeli dapat membeli lebih dari 1 pasang sepatu dengan barcode yang sama (misal 1 barcode mewakili 10 pasang stok sepatu).
- **Perbaikan:**
  - Mengizinkan barcode yang sama diinput berulang atau diisi kuantitas > 1 dalam satu transaksi pembeli.
  - Validasi stok real-time menghitung akumulasi total pasang yang dipilih untuk barcode tersebut dan memastikan tidak melebihi sisa stok fisik di toko.

---

## 📂 Struktur Modul Kunci
| Berkas | Fungsi Utama |
|---|---|
| `src/pages/pin-login.js` | Layar Login 3 Role: **Admin/Atasan** (PIN 6 digit) & **Kasir** (Username + PIN + quick-pick chips). |
| `src/pages/tambah-barang-masuk.js` | Form Belanja / Pasok Stok Sepatu Global (Qty ribuan, status Pre-Paid/Lunas/Tempo). |
| `src/pages/tambah-transaksi.js` | Form Transaksi Kas Masuk & Kas Keluar (2 Kamera + OCR nominal, Sesi Live, default ongkir COD, multi-item). |
| `src/pages/transaksi-list.js` | Buku Kas Harian (Sesi Live tak terbatas, `Tutup Sesi`, `Reset Sesi` Admin, kunci edit sesi lama Kasir, Verifikasi Mutasi, `+ Barang`). |
| `src/pages/barang-masuk-list.js` | Daftar Stok Global & Belanja (Tarik Google Sheets, Gabung Faktur; nominal modal disembunyikan untuk Kasir). |
| `src/pages/pengiriman.js` | Pelacakan Pengiriman (`Kemas → Kirim → Selesai / Hold`) & input nomor resi (Admin & Kasir). |
| `src/pages/laporan.js` | Laporan Keuangan, Omset, Laporan Penjualan per Sesi Live, Sisa Stok Realtime, dan Laporan HPP (Modal + Ongkir). |
| `src/pages/pengaturan.js` | Profil Toko, Saldo Awal, Manajemen PIN (Admin/Atasan/Kasir), Manajemen Akun Kasir, Google Sheets & Backup. |
| `src/store/store.js` | State management tunggal, RBAC 3 role, sesi live & akun kasir, kalkulasi HPP, antrean offline + Smart Merge Supabase & Google Sheets. |
| `src/services/googleSheets.js` | Service sinkronisasi 2 arah dengan Google Sheets API via Google Service Account JWT. |
| `src/config/service-account.json` | Kunci otentikasi Google Cloud Service Account. |

---

## 🚀 Prosedur Build & Verifikasi
Sebelum melakukan deployment, selalu jalankan langkah berikut:
```bash
# 1. Jalankan build
npm run build

# 2. Hapus folder dist setelah build terverifikasi (agar repositori bersih)
Remove-Item -Recurse -Force dist

# 3. Commit dan push ke branch main
git add .
git commit -m "pesan perubahan"
git push origin main
```

---
*Dokumen diperbarui terakhir: 12 Desember 2026*

