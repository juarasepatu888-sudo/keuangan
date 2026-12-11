import { showToast } from '../components/toast.js';
import logoJuara from '../assets/logo-juara.png';
import { verifyPin as checkPinHash, migratePinsToHash } from '../utils/pin-crypto.js';

export function renderPinLoginPage() {
  return `
    <div class="page-fade-in flex-1 flex flex-col justify-between px-6 pt-10 pb-8 min-h-screen" style="background:#000000;">
      <!-- Logo -->
      <div class="flex flex-col items-center text-center mt-2">
        <div class="glass-dark glass-sheen rounded-2xl flex items-center justify-center p-3 shadow-lg" style="width:166px;height:77px;">
          <img src="${logoJuara}" alt="Juara Sepatu" class="w-full h-full object-contain" />
        </div>
      </div>

      <!-- PIN Input & Numpad (grup PIN didekatkan ke tombol angka) -->
      <div class="w-full max-w-[320px] mx-auto my-4">
        <div class="flex flex-col items-center mb-4">
          <span class="font-label-md text-sm font-semibold uppercase tracking-wider" style="color:#ffffff;">Buka Buku Kas</span>

          <!-- Mode Switcher: Admin/Atasan vs Kasir -->
          <div class="w-full grid grid-cols-2 gap-1.5 p-1 rounded-xl glass-dark mt-3 border border-white/10">
            <button type="button" id="btn-mode-staff" class="py-2 px-2 rounded-lg text-xs font-bold transition-all glass-seg-active text-white">
              Admin / Atasan
            </button>
            <button type="button" id="btn-mode-kasir" class="py-2 px-2 rounded-lg text-xs font-medium transition-all text-white/60">
              Kasir (Username)
            </button>
          </div>

          <!-- Kasir Username Box (hidden by default) -->
          <div id="kasir-login-box" class="hidden w-full flex-col gap-2 mt-3">
            <input
              type="text"
              id="login-kasir-username"
              placeholder="Ketik username kasir..."
              autocomplete="username"
              autocapitalize="none"
              class="w-full px-3.5 py-2.5 rounded-xl glass-input text-sm text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-on-tertiary-container"
            />
            <div id="kasir-quick-chips" class="flex flex-wrap gap-1.5 justify-center"></div>
          </div>

          <p id="pin-subtitle" class="font-body-sm text-xs mt-2.5 text-center" style="color:rgba(255,255,255,0.6);">Masukkan 6 Digit PIN</p>
          
          <!-- PIN Indicator Dots -->
          <div id="pin-indicator-group" class="flex items-center gap-3.5 mt-4">
            <div class="w-3.5 h-3.5 rounded-full glass-chip transition-all duration-150"></div>
            <div class="w-3.5 h-3.5 rounded-full glass-chip transition-all duration-150"></div>
            <div class="w-3.5 h-3.5 rounded-full glass-chip transition-all duration-150"></div>
            <div class="w-3.5 h-3.5 rounded-full glass-chip transition-all duration-150"></div>
            <div class="w-3.5 h-3.5 rounded-full glass-chip transition-all duration-150"></div>
            <div class="w-3.5 h-3.5 rounded-full glass-chip transition-all duration-150"></div>
          </div>
          <span id="pin-error-msg" class="text-xs text-error font-medium mt-2 h-4 transition-all"></span>
        </div>

        <div class="grid grid-cols-3 gap-3">
          ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `
            <button 
              type="button" 
              class="pin-key glass-card glass-btn glass-sheen h-14 font-keypad-num text-2xl font-semibold rounded-2xl flex items-center justify-center"
              style="color:#ffffff;"
              data-val="${n}"
            >
              ${n}
            </button>
          `).join('')}
          
          <button 
            type="button" 
            id="btn-forgot-pin"
            class="h-14 glass-neutral glass-btn glass-sheen font-label-md text-xs font-semibold rounded-2xl flex items-center justify-center"
            style="color:rgba(255,255,255,0.7);"
          >
            Lupa PIN?
          </button>
          
          <button 
            type="button" 
            class="pin-key glass-card glass-btn glass-sheen h-14 font-keypad-num text-2xl font-semibold rounded-2xl flex items-center justify-center"
            style="color:#ffffff;"
            data-val="0"
          >
            0
          </button>
          
          <button 
            type="button" 
            id="btn-pin-backspace"
            class="h-14 glass-neutral glass-btn glass-sheen rounded-2xl flex items-center justify-center"
            style="color:#ffffff;"
            aria-label="Hapus Digit"
          >
            <span class="material-symbols-outlined text-2xl">backspace</span>
          </button>
        </div>
      </div>

    </div>
  `;
}

export function initPinLoginPage(router, store) {
  let pin = '';
  let loginMode = 'staff'; // 'staff' | 'kasir'
  const dots = document.querySelectorAll('#pin-indicator-group > div');
  const errorMsg = document.getElementById('pin-error-msg');
  const btnModeStaff = document.getElementById('btn-mode-staff');
  const btnModeKasir = document.getElementById('btn-mode-kasir');
  const kasirBox = document.getElementById('kasir-login-box');
  const kasirUsernameInput = document.getElementById('login-kasir-username');
  const kasirQuickChips = document.getElementById('kasir-quick-chips');
  const pinSubtitle = document.getElementById('pin-subtitle');

  function renderKasirChips() {
    if (!kasirQuickChips) return;
    const allKasirs = store.getKasirAccounts ? store.getKasirAccounts() : [];
    const activeKasirs = allKasirs.filter((a) => a.active !== false);
    if (allKasirs.length === 0) {
      kasirQuickChips.innerHTML = `<button type="button" data-pick-kasir="kasir" class="px-2.5 py-1 rounded-full glass-chip text-[11px] text-white/80 font-semibold">@kasir (default)</button>`;
    } else if (activeKasirs.length === 0) {
      kasirQuickChips.innerHTML = `<span class="text-[11px] text-rose-300">Belum ada akun kasir aktif.</span>`;
    } else {
      kasirQuickChips.innerHTML = activeKasirs.map((a) => `
        <button type="button" data-pick-kasir="${a.username}" class="px-2.5 py-1 rounded-full glass-chip text-[11px] text-white font-semibold hover:bg-white/20 active:scale-95 transition-all">
          ${a.name} <span class="opacity-60">(@${a.username})</span>
        </button>
      `).join('');
    }

    kasirQuickChips.querySelectorAll('[data-pick-kasir]').forEach((chip) => {
      chip.addEventListener('click', () => {
        if (kasirUsernameInput) {
          kasirUsernameInput.value = chip.getAttribute('data-pick-kasir') || '';
        }
        if (errorMsg) errorMsg.textContent = '';
      });
    });
  }

  function setLoginMode(mode) {
    loginMode = mode;
    pin = '';
    updateDots();
    if (errorMsg) errorMsg.textContent = '';
    if (mode === 'kasir') {
      if (btnModeKasir) btnModeKasir.className = 'py-2 px-2 rounded-lg text-xs font-bold transition-all glass-seg-active text-white';
      if (btnModeStaff) btnModeStaff.className = 'py-2 px-2 rounded-lg text-xs font-medium transition-all text-white/60';
      if (kasirBox) { kasirBox.classList.remove('hidden'); kasirBox.classList.add('flex'); }
      if (pinSubtitle) pinSubtitle.textContent = 'Pilih Username & Masukkan 6 Digit PIN';
      renderKasirChips();
    } else {
      if (btnModeStaff) btnModeStaff.className = 'py-2 px-2 rounded-lg text-xs font-bold transition-all glass-seg-active text-white';
      if (btnModeKasir) btnModeKasir.className = 'py-2 px-2 rounded-lg text-xs font-medium transition-all text-white/60';
      if (kasirBox) { kasirBox.classList.add('hidden'); kasirBox.classList.remove('flex'); }
      if (pinSubtitle) pinSubtitle.textContent = 'Masukkan 6 Digit PIN';
    }
  }

  if (btnModeStaff) btnModeStaff.addEventListener('click', () => setLoginMode('staff'));
  if (btnModeKasir) btnModeKasir.addEventListener('click', () => setLoginMode('kasir'));

  function updateDots() {
    dots.forEach((dot, idx) => {
      if (idx < pin.length) {
        dot.className = 'w-3.5 h-3.5 rounded-full bg-on-tertiary-container shadow-sm transform scale-110 transition-all duration-150';
      } else {
        dot.className = 'w-3.5 h-3.5 rounded-full glass-chip transition-all duration-150';
      }
    });

    if (pin.length === 6) {
      setTimeout(verifyPin, 100);
    }
  }

  async function verifyPin() {
    const shop = store.getShop();
    const adminPin = shop.pin || '123456';
    const atasanPin = shop.pinAtasan || '888888';
    const kasirPin = shop.pinKasir || '111111';

    let detectedRole = null;
    let detectedUserName = '';
    let customErrMsg = 'PIN salah, silakan coba lagi.';

    if (loginMode === 'kasir') {
      const uname = (kasirUsernameInput ? kasirUsernameInput.value : '').trim().toLowerCase().replace(/\s+/g, '');
      if (!uname) {
        customErrMsg = 'Pilih atau ketik username kasir dulu.';
      } else {
        const allKasirs = store.getKasirAccounts ? store.getKasirAccounts() : [];
        if (allKasirs.length > 0) {
          const acc = allKasirs.find((a) => a.username === uname);
          if (!acc) {
            customErrMsg = `Username "${uname}" tidak ditemukan.`;
          } else if (acc.active === false) {
            customErrMsg = `Akun "${uname}" sedang dinonaktifkan Admin.`;
          } else if (await checkPinHash(pin, acc.pin)) {
            detectedRole = 'kasir';
            detectedUserName = acc.name || acc.username;
          }
        } else {
          // Fallback jika Admin belum membuat akun kasir custom
          if (uname === 'kasir' && (await checkPinHash(pin, kasirPin))) {
            detectedRole = 'kasir';
            detectedUserName = 'Kasir';
          } else if (uname !== 'kasir') {
            customErrMsg = 'Username default adalah "kasir" (atau buat akun di Pengaturan).';
          }
        }
      }
    } else {
      const [isAdmin, isAtasan] = await Promise.all([
        checkPinHash(pin, adminPin),
        atasanPin ? checkPinHash(pin, atasanPin) : Promise.resolve(false)
      ]);
      if (isAdmin) {
        detectedRole = 'admin';
        detectedUserName = 'Admin';
      } else if (isAtasan) {
        detectedRole = 'atasan';
        detectedUserName = 'Atasan';
      }
    }

    if (detectedRole) {
      if (store.setCurrentUser) {
        store.setCurrentUser(detectedRole, detectedUserName);
      } else {
        store.setRole(detectedRole);
      }

      // Migrasi PIN plain text → SHA-256 hash (hanya Admin yang bisa, karena butuh updateShop)
      if (detectedRole === 'admin') {
        const shopData = store.getShop();
        migratePinsToHash(shopData, (updates) => store.updateShop(updates));
      }

      if (errorMsg) errorMsg.textContent = '';
      const greeting = `Selamat Datang, ${detectedUserName}!`;
      const landingRoute = detectedRole === 'kasir' ? 'transaksi' : 'dashboard';
      showToast(greeting, 'success');
      setTimeout(() => {
        const activeRouter = window.__APP_ROUTER__ || router;
        window.location.hash = `#/${landingRoute}`;
        activeRouter.currentRoute = landingRoute;
        activeRouter.params = {};
        try {
          activeRouter.render();
        } catch (e) {
          console.error('[PIN] render gagal:', e);
          window.location.href = window.location.pathname + `#/${landingRoute}`;
          window.location.reload();
        }
      }, 300);
    } else {
      if (errorMsg) errorMsg.textContent = customErrMsg;
      pin = '';
      updateDots();
      const group = document.getElementById('pin-indicator-group');
      if (group) {
        group.classList.add('animate-bounce');
        setTimeout(() => group.classList.remove('animate-bounce'), 400);
      }
    }
  }

  document.querySelectorAll('.pin-key').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (pin.length < 6) {
        pin += btn.getAttribute('data-val');
        if (errorMsg) errorMsg.textContent = '';
        updateDots();
      }
    });
  });

  const backspaceBtn = document.getElementById('btn-pin-backspace');
  if (backspaceBtn) {
    backspaceBtn.addEventListener('click', () => {
      if (pin.length > 0) {
        pin = pin.slice(0, -1);
        if (errorMsg) errorMsg.textContent = '';
        updateDots();
      }
    });
  }

  const forgotBtn = document.getElementById('btn-forgot-pin');
  if (forgotBtn) {
    forgotBtn.addEventListener('click', () => {
      showToast('Lupa PIN? Silakan hubungi pemilik toko untuk mengatur ulang PIN.', 'info', 4000);
    });
  }
}
