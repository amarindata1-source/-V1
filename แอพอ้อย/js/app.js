/**
 * app.js — ตัวหลักของแอพ
 * จัดการ navigation, PIN, session
 */

import { callApi, callApiRead } from './api.js';
import { APP_VERSION } from './config.js';
import { showToast, showLoading, hideLoading, showPage, showScreen, setupOfflineDetection, setAppVersion } from './ui.js';
import { registerSW, setupInstallPrompt } from './pwa.js';
import { escapeHtml } from './util.js';

// ===== State =====
let pinMode = 'check'; // 'set-new', 'confirm', 'login'
let pinBuffer = '';
let pinFirst = ''; // PIN แรกที่กรอก (ตอนตั้งใหม่)
let currentPage = 'home';

// ===== Init =====
document.addEventListener('DOMContentLoaded', async () => {
  setAppVersion(APP_VERSION);
  setupOfflineDetection();
  setupInstallPrompt();
  registerSW();
  
  // Navigation
  setupNavigation();
  
  // PIN pad
  setupPinPad();
  
  // Settings
  setupSettings();
  
  // Session expired listener
  window.addEventListener('session-expired', () => {
    showToast('เซสชันหมดอายุ กรุณาใส่ PIN ใหม่', 'error');
    showPinScreen('login');
  });
  
  // เริ่มต้น
  await init();
});

async function init() {
  try {
    // ตรวจสถานะ API
    const status = await callApiRead('status');
    
    if (!status.pinSet) {
      // ยังไม่ตั้ง PIN → ไปหน้าตั้ง PIN
      hideSplash();
      showPinScreen('set-new');
    } else {
      // ตั้ง PIN แล้ว → ตรวจ token
      const token = localStorage.getItem('token');
      if (token) {
        // ลอง bootstrap เพื่อตรวจ token
        try {
          const data = await callApiRead('bootstrap');
          hideSplash();
          enterApp(data);
        } catch (e) {
          if (e.message === 'SESSION_EXPIRED') {
            hideSplash();
            showPinScreen('login');
          } else {
            throw e;
          }
        }
      } else {
        hideSplash();
        showPinScreen('login');
      }
    }
  } catch (err) {
    hideSplash();
    if (!navigator.onLine) {
      showPinScreen('login');
      showToast('ไม่มีอินเทอร์เน็ต กรุณาลองใหม่เมื่อมีสัญญาณ', 'error', 5000);
    } else {
      showPinScreen('login');
      showToast('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้', 'error', 5000);
    }
  }
}

function hideSplash() {
  const splash = document.getElementById('loading-screen');
  if (splash) splash.style.display = 'none';
}

// ===== PIN =====

function showPinScreen(mode) {
  pinMode = mode;
  pinBuffer = '';
  pinFirst = '';
  updatePinDots();
  
  const title = document.getElementById('pin-title');
  const subtitle = document.getElementById('pin-subtitle');
  const forgotBtn = document.getElementById('pin-forgot-btn');
  const error = document.getElementById('pin-error');
  error.style.display = 'none';
  
  if (mode === 'set-new' || mode === 'set-new-recover') {
    title.textContent = 'ตั้ง PIN ใหม่';
    subtitle.textContent = 'กรอก PIN 4-6 หลัก';
    forgotBtn.style.visibility = 'hidden';
  } else if (mode === 'confirm' || mode === 'confirm-recover') {
    title.textContent = 'ยืนยัน PIN';
    subtitle.textContent = 'กรอก PIN อีกครั้ง';
    forgotBtn.style.visibility = 'hidden';
  } else {
    title.textContent = 'ใส่ PIN';
    subtitle.textContent = '';
    forgotBtn.style.visibility = 'visible';
  }
  
  showScreen('pin-screen');
}

function setupPinPad() {
  const pad = document.querySelector('.pin-pad');
  const submitBtn = document.getElementById('pin-submit-btn');
  if (!pad) return;
  
  pad.addEventListener('click', (e) => {
    const btn = e.target.closest('.pin-key');
    if (!btn) return;
    
    const key = btn.dataset.key;
    
    if (key === 'delete') {
      pinBuffer = pinBuffer.slice(0, -1);
      updatePinDots();
      return;
    }
    
    if (key === 'forgot') {
      showScreen('recover-pin-screen');
      setupRecoverScreen();
      return;
    }
    
    if (pinBuffer.length >= 6) return;
    
    pinBuffer += key;
    updatePinDots();
  });

  if (submitBtn) {
    submitBtn.addEventListener('click', () => {
      if (pinBuffer.length >= 4) {
        handlePinComplete();
      }
    });
  }
}

function updatePinDots() {
  const dots = document.querySelectorAll('#pin-dots .pin-dot');
  dots.forEach((dot, i) => {
    dot.classList.toggle('filled', i < pinBuffer.length);
  });
  const submitBtn = document.getElementById('pin-submit-btn');
  if (submitBtn) {
    submitBtn.disabled = pinBuffer.length < 4;
  }
}

async function handlePinComplete() {
  const pin = pinBuffer;
  if (pin.length < 4) return;
  
  if (pinMode === 'set-new' || pinMode === 'set-new-recover') {
    pinFirst = pin;
    pinBuffer = '';
    pinMode = pinMode === 'set-new-recover' ? 'confirm-recover' : 'confirm';
    updatePinDots();
    document.getElementById('pin-error').style.display = 'none';
    document.getElementById('pin-title').textContent = 'ยืนยัน PIN';
    document.getElementById('pin-subtitle').textContent = 'กรอก PIN อีกครั้งให้ตรงกัน';
    return;
  }
  
  if (pinMode === 'confirm' || pinMode === 'confirm-recover') {
    const isRecover = pinMode === 'confirm-recover';
    if (pin !== pinFirst) {
      showPinError('PIN ไม่ตรงกัน กรุณาเริ่มใหม่');
      shakeDots();
      setTimeout(() => {
        showPinScreen(isRecover ? 'set-new-recover' : 'set-new');
        if (isRecover) {
          document.getElementById('pin-title').textContent = 'ตั้ง PIN ใหม่';
          document.getElementById('pin-subtitle').textContent = 'กรอก PIN ใหม่ 4-6 หลัก';
        }
      }, 1000);
      return;
    }
    
    try {
      showLoading(isRecover ? 'กำลังกู้คืน PIN...' : 'กำลังตั้ง PIN...');
      const result = isRecover
        ? await callApi('recover', [window._recoveryCode, pin, pin])
        : await callApi('setPin', [pin, pin]);
      hideLoading();
      
      window._recoveryCode = null;
      localStorage.setItem('token', result.token);
      showRecoveryCode(result.recoveryCode);
    } catch (err) {
      hideLoading();
      showPinError(err.message);
      shakeDots();
      setTimeout(() => {
        if (isRecover) {
          showScreen('recover-pin-screen');
        } else {
          showPinScreen('set-new');
        }
      }, 1500);
    }
    return;
  }
  
  // login mode
  try {
    showLoading('กำลังตรวจสอบ...');
    const result = await callApi('login', [pin]);
    hideLoading();
    
    localStorage.setItem('token', result.token);
    
    showLoading('กำลังโหลดข้อมูล...');
    const data = await callApiRead('bootstrap');
    hideLoading();
    
    enterApp(data);
  } catch (err) {
    hideLoading();
    showPinError(err.message);
    shakeDots();
    pinBuffer = '';
    setTimeout(() => updatePinDots(), 500);
  }
}

function showPinError(msg) {
  const error = document.getElementById('pin-error');
  error.textContent = msg;
  error.style.display = 'block';
}

function shakeDots() {
  document.querySelectorAll('#pin-dots .pin-dot').forEach(dot => {
    dot.classList.add('shake');
    setTimeout(() => dot.classList.remove('shake'), 500);
  });
}

function showRecoveryCode(code) {
  const codeEl = document.getElementById('recovery-code');
  if (codeEl) codeEl.textContent = code;
  
  showScreen('recovery-screen');
  
  document.getElementById('recovery-ok-btn').onclick = async () => {
    showLoading('กำลังโหลดข้อมูล...');
    try {
      const data = await callApiRead('bootstrap');
      hideLoading();
      enterApp(data);
    } catch (err) {
      hideLoading();
      enterApp({ seasons: [], categories: [] });
    }
  };
}

// ===== Recover PIN =====

function setupRecoverScreen() {
  const submitBtn = document.getElementById('recover-submit-btn');
  const backBtn = document.getElementById('recover-back-btn');
  const input = document.getElementById('recover-code-input');
  const error = document.getElementById('recover-error');
  
  if (input) input.value = '';
  if (error) error.style.display = 'none';
  
  if (submitBtn) {
    submitBtn.onclick = async () => {
      const code = input.value.trim().toUpperCase();
      if (code.length !== 12) {
        error.textContent = 'กรุณากรอกรหัส 12 ตัวอักษร';
        error.style.display = 'block';
        return;
      }
      
      // ไปหน้าตั้ง PIN ใหม่ โดยส่ง recovery code ไปด้วย
      window._recoveryCode = code;
      showPinScreen('set-new');
      pinMode = 'set-new-recover';
      document.getElementById('pin-title').textContent = 'ตั้ง PIN ใหม่';
      document.getElementById('pin-subtitle').textContent = 'กรอก PIN ใหม่ 4-6 หลัก';
    };
  }
  
  if (backBtn) {
    backBtn.onclick = () => showPinScreen('login');
  }
}

// ===== Enter App =====

function enterApp(bootstrapData) {
  showScreen('app-screen');
  
  // ตั้งค่าปีการผลิต
  if (bootstrapData && bootstrapData.seasons) {
    populateSeasons(bootstrapData.seasons);
  }
  
  // แสดงหน้าแรก
  showPage('home');
}

function populateSeasons(seasons) {
  const select = document.getElementById('season-select');
  if (!select) return;
  
  select.innerHTML = '';
  
  if (seasons.length === 0) {
    const opt = document.createElement('option');
    opt.value = '';
    opt.textContent = 'ไม่มีปีการผลิต';
    select.appendChild(opt);
    return;
  }
  
  // เลือกปีที่เปิดอยู่ หรือปีล่าสุด
  const savedSeason = localStorage.getItem('selectedSeason');
  
  seasons.forEach(s => {
    const opt = document.createElement('option');
    opt.value = s.id;
    opt.textContent = escapeHtml(s.name) + (s.status === 'closed' ? ' (ปิด)' : '');
    select.appendChild(opt);
  });
  
  // เลือกปีที่บันทึกไว้ หรือปีแรกที่เปิดอยู่
  if (savedSeason && seasons.find(s => s.id === savedSeason)) {
    select.value = savedSeason;
  } else {
    const openSeason = seasons.find(s => s.status === 'open');
    if (openSeason) select.value = openSeason.id;
  }
  
  select.addEventListener('change', () => {
    localStorage.setItem('selectedSeason', select.value);
  });
}

// ===== Navigation =====

function setupNavigation() {
  document.querySelectorAll('.nav-item').forEach(btn => {
    btn.addEventListener('click', () => {
      const page = btn.dataset.page;
      if (page) {
        currentPage = page;
        showPage(page);
      }
    });
  });
}

// ===== Settings =====

function setupSettings() {
  const settingsBtn = document.getElementById('settings-btn');
  if (settingsBtn) {
    settingsBtn.addEventListener('click', () => {
      showPage('settings');
    });
  }
  
  const logoutBtn = document.getElementById('logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      localStorage.removeItem('token');
      showPinScreen('login');
      showToast('ออกจากระบบแล้ว', 'success');
    });
  }
}

// ===== Exports for other modules =====
window.App = {
  getSelectedSeason() {
    const select = document.getElementById('season-select');
    return select ? select.value : '';
  }
};
