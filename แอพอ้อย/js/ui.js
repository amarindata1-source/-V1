/**
 * ui.js — ฟังก์ชัน UI ที่ใช้ร่วมกัน
 */

import { escapeHtml } from './util.js';

/**
 * แสดง toast notification
 * @param {string} message
 * @param {'success'|'error'|'info'} type
 * @param {number} duration ms
 */
export function showToast(message, type = 'info', duration = 3000) {
  const toast = document.getElementById('toast');
  if (!toast) return;
  
  toast.textContent = message;
  toast.className = 'toast';
  if (type === 'success') toast.classList.add('toast-success');
  if (type === 'error') toast.classList.add('toast-error');
  
  toast.style.display = 'block';
  
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => {
    toast.style.display = 'none';
  }, duration);
}

/**
 * แสดง loading overlay
 */
export function showLoading(message = 'กำลังดำเนินการ...') {
  const overlay = document.getElementById('loading-overlay');
  const msg = document.getElementById('loading-message');
  if (overlay) {
    if (msg) msg.textContent = message;
    overlay.style.display = 'flex';
  }
}

/**
 * ซ่อน loading overlay
 */
export function hideLoading() {
  const overlay = document.getElementById('loading-overlay');
  if (overlay) overlay.style.display = 'none';
}

/**
 * แสดงกล่องยืนยัน
 * @param {string} title
 * @param {string} message HTML ที่ปลอดภัย
 * @param {string} confirmText
 * @param {string} cancelText
 * @returns {Promise<boolean>}
 */
export function showConfirm(title, message, confirmText = 'ยืนยัน', cancelText = 'กลับไปแก้') {
  return new Promise((resolve) => {
    // สร้าง dialog
    const backdrop = document.createElement('div');
    backdrop.className = 'loading-overlay';
    backdrop.style.zIndex = '600';
    
    const dialog = document.createElement('div');
    dialog.style.cssText = 'background:white; border-radius:16px; padding:24px; max-width:340px; width:calc(100% - 32px); text-align:center;';
    
    dialog.innerHTML = `
      <h3 style="margin-bottom:12px; font-size:20px;">${escapeHtml(title)}</h3>
      <div style="margin-bottom:20px; font-size:16px; color:#555;">${message}</div>
      <div style="display:flex; gap:12px;">
        <button class="btn btn-secondary btn-lg" style="flex:1;" id="confirm-cancel">${escapeHtml(cancelText)}</button>
        <button class="btn btn-primary btn-lg" style="flex:1;" id="confirm-ok">${escapeHtml(confirmText)}</button>
      </div>
    `;
    
    backdrop.appendChild(dialog);
    document.body.appendChild(backdrop);
    
    dialog.querySelector('#confirm-ok').onclick = () => {
      document.body.removeChild(backdrop);
      resolve(true);
    };
    dialog.querySelector('#confirm-cancel').onclick = () => {
      document.body.removeChild(backdrop);
      resolve(false);
    };
  });
}

/**
 * แสดง/ซ่อนหน้า
 */
export function showPage(pageId) {
  document.querySelectorAll('.page').forEach(p => p.style.display = 'none');
  const page = document.getElementById('page-' + pageId);
  if (page) page.style.display = 'block';
  
  // อัปเดต nav active
  document.querySelectorAll('.nav-item').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.page === pageId);
  });
  
  // แสดง/ซ่อน summary bar (ไม่แสดงในหน้าแรกและตั้งค่า)
  const summaryBar = document.getElementById('summary-bar');
  const appMain = document.querySelector('.app-main');
  if (summaryBar && appMain) {
    const showSummary = pageId !== 'home' && pageId !== 'settings';
    summaryBar.style.display = showSummary ? 'flex' : 'none';
    appMain.classList.toggle('has-summary', showSummary);
  }
}

/**
 * แสดง/ซ่อน screen
 */
export function showScreen(screenId) {
  document.querySelectorAll('.screen').forEach(s => s.style.display = 'none');
  const screen = document.getElementById(screenId);
  if (screen) screen.style.display = 'block';
}

/**
 * ตรวจสถานะออนไลน์
 */
export function setupOfflineDetection() {
  const banner = document.getElementById('offline-banner');
  if (!banner) return;
  
  function update() {
    banner.style.display = navigator.onLine ? 'none' : 'block';
  }
  
  window.addEventListener('online', update);
  window.addEventListener('offline', update);
  update();
}

/**
 * อัปเดตเวอร์ชันใน UI
 */
export function setAppVersion(version) {
  const el = document.getElementById('app-version');
  if (el) el.textContent = version;
}
