/**
 * pwa.js — Service Worker registration & update
 */

import { APP_VERSION } from './config.js';

let deferredInstallPrompt = null;
let swRegistration = null;

/**
 * ลงทะเบียน Service Worker
 */
export async function registerSW() {
  if (!('serviceWorker' in navigator)) return;
  
  try {
    swRegistration = await navigator.serviceWorker.register('./sw.js');
    
    // ตรวจอัปเดต
    swRegistration.addEventListener('updatefound', () => {
      const newWorker = swRegistration.installing;
      if (!newWorker) return;
      
      newWorker.addEventListener('statechange', () => {
        if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
          // มีเวอร์ชันใหม่
          showUpdateBanner(newWorker);
        }
      });
    });
    
  } catch (err) {
    console.warn('SW registration failed:', err);
  }
}

/**
 * แสดงแถบอัปเดต
 */
function showUpdateBanner(newWorker) {
  const banner = document.getElementById('update-banner');
  const btn = document.getElementById('update-btn');
  if (!banner || !btn) return;
  
  banner.style.display = 'flex';
  
  btn.onclick = () => {
    newWorker.postMessage({ type: 'SKIP_WAITING' });
    banner.style.display = 'none';
  };
  
  // เมื่อ sw ใหม่ activated → reload
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    window.location.reload();
  });
}

/**
 * จับ beforeinstallprompt
 */
export function setupInstallPrompt() {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    window.dispatchEvent(new CustomEvent('install-ready'));
  });
}

/**
 * เรียก install prompt
 */
export async function triggerInstall() {
  if (!deferredInstallPrompt) return false;
  deferredInstallPrompt.prompt();
  const result = await deferredInstallPrompt.userChoice;
  deferredInstallPrompt = null;
  return result.outcome === 'accepted';
}

/**
 * ตรวจว่าติดตั้งแล้วหรือยัง
 */
export function isInstalled() {
  return window.matchMedia('(display-mode: standalone)').matches
    || window.navigator.standalone === true;
}

/**
 * ตรวจว่ามี install prompt พร้อมไหม
 */
export function canInstall() {
  return !!deferredInstallPrompt;
}

export { swRegistration };
