/**
 * util.js — ฟังก์ชันอรรถประโยชน์สำหรับ frontend
 */

/**
 * สร้าง UUID v4
 */
export function generateUUID() {
  if (crypto && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

/**
 * Escape HTML ป้องกัน XSS
 */
export function escapeHtml(str) {
  if (typeof str !== 'string') return '';
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

/**
 * แปลงสตางค์เป็นข้อความบาท
 * @param {number} satang
 * @returns {string} เช่น "1,234.00"
 */
export function formatMoney(satang) {
  const baht = (Number(satang) || 0) / 100;
  return baht.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/**
 * แปลงสตางค์เป็นข้อความพร้อมสัญลักษณ์
 * @param {number} satang
 * @param {boolean} showSign - แสดง +/- หรือไม่
 */
export function formatMoneyBaht(satang, showSign = false) {
  const amount = formatMoney(Math.abs(satang));
  const sign = satang >= 0 ? '+' : '-';
  if (showSign) {
    return `${sign}฿${amount}`;
  }
  return `฿${amount}`;
}

/**
 * แปลงวันที่ yyyy-MM-dd เป็นรูปแบบไทย
 */
export function formatDate(dateStr) {
  if (!dateStr) return '';
  const months = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.',
                   'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const day = parseInt(parts[2], 10);
  const month = parseInt(parts[1], 10) - 1;
  const year = parseInt(parts[0], 10);
  // แปลง ค.ศ. เป็น พ.ศ. ถ้าปีเป็น ค.ศ.
  const thaiYear = year < 2500 ? year + 543 : year;
  return `${day} ${months[month]} ${thaiYear}`;
}

/**
 * แปลงน้ำหนัก กก. เป็นข้อความ
 */
export function formatWeight(kg) {
  return Number(kg).toLocaleString('th-TH') + ' กก.';
}

/**
 * แปลงน้ำหนักเป็นตัน
 */
export function formatTon(kg) {
  const ton = (Number(kg) / 1000);
  return ton.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ตัน';
}

/**
 * Debounce
 */
export function debounce(fn, ms = 300) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
}

/**
 * วันที่ปัจจุบัน yyyy-MM-dd (เวลาไทย)
 */
export function todayString() {
  const now = new Date();
  // ใช้ toLocaleDateString กับ locale sv เพื่อให้ได้ yyyy-MM-dd
  return now.toLocaleDateString('sv-SE', { timeZone: 'Asia/Bangkok' });
}

/**
 * เวลาปัจจุบัน HH:mm
 */
export function nowTimeString() {
  const now = new Date();
  return now.toLocaleTimeString('th-TH', { timeZone: 'Asia/Bangkok', hour: '2-digit', minute: '2-digit', hour12: false });
}

/**
 * ย่อรูปภาพด้วย canvas
 * @param {File} file
 * @param {number} maxSize ด้านยาวสุด (px)
 * @param {number} quality JPEG quality
 * @returns {Promise<string>} base64 string
 */
export function resizeImage(file, maxSize = 1600, quality = 0.8) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let w = img.width;
        let h = img.height;
        
        if (w > maxSize || h > maxSize) {
          if (w > h) {
            h = Math.round(h * maxSize / w);
            w = maxSize;
          } else {
            w = Math.round(w * maxSize / h);
            h = maxSize;
          }
        }
        
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(dataUrl);
      };
      img.onerror = reject;
      img.src = e.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
