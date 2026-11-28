/**
 * api.js — เรียก API ไปยัง Apps Script
 */

import { API_URL } from './config.js';

const API_TIMEOUT = 30000; // 30 วินาที

/**
 * เรียก API
 * @param {string} fn - ชื่อฟังก์ชัน
 * @param {Array} args - อาร์กิวเมนต์
 * @param {Object} options - ตัวเลือก
 * @param {string} options.idemKey - idempotency key
 * @param {boolean} options.canRetry - ลองใหม่ได้ไหม (เฉพาะ read หรือมี idemKey)
 * @returns {Promise<*>} data จาก response
 */
export async function callApi(fn, args = [], options = {}) {
  const token = localStorage.getItem('token') || '';
  
  if (!API_URL) {
    throw new Error('ยังไม่ได้ตั้งค่า API URL กรุณาตั้งค่าใน js/config.js');
  }
  
  const body = JSON.stringify({ fn, token, args });
  
  const doFetch = () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), API_TIMEOUT);
    
    return fetch(API_URL, {
      method: 'POST',
      redirect: 'follow',
      body,
      signal: controller.signal,
      headers: {
        'Content-Type': 'text/plain'
      }
    }).finally(() => clearTimeout(timer));
  };
  
  let response;
  try {
    response = await doFetch();
  } catch (err) {
    // ลองใหม่ 1 ครั้งถ้าเป็นเครือข่ายล้มเหลว และ canRetry
    if (options.canRetry || options.idemKey) {
      try {
        response = await doFetch();
      } catch (retryErr) {
        if (!navigator.onLine) {
          throw new Error('ไม่มีอินเทอร์เน็ต กรุณาลองใหม่เมื่อมีสัญญาณ');
        }
        throw new Error('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาลองใหม่');
      }
    } else {
      if (!navigator.onLine) {
        throw new Error('ไม่มีอินเทอร์เน็ต กรุณาลองใหม่เมื่อมีสัญญาณ');
      }
      throw new Error('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาลองใหม่');
    }
  }
  
  let result;
  try {
    result = await response.json();
  } catch (e) {
    throw new Error('เซิร์ฟเวอร์ตอบกลับไม่ถูกต้อง กรุณาลองใหม่');
  }
  
  if (!result.ok) {
    if (result.error === 'SESSION_EXPIRED') {
      // ล้าง token แล้วกลับหน้า PIN
      localStorage.removeItem('token');
      window.dispatchEvent(new CustomEvent('session-expired'));
      throw new Error('SESSION_EXPIRED');
    }
    throw new Error(result.error || 'เกิดข้อผิดพลาด');
  }
  
  return result.data;
}

/**
 * เรียก API แบบอ่านอย่างเดียว (ลองใหม่ได้)
 */
export async function callApiRead(fn, args = []) {
  return callApi(fn, args, { canRetry: true });
}
