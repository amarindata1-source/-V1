/**
 * config.js — ค่าคงที่ของแอพ
 * ห้าม commit ค่า API_URL จริง ให้ใส่ตอน deploy เท่านั้น
 */

// ⚠️ ใส่ URL ของ Apps Script Web App ที่นี่
// เช่น https://script.google.com/macros/s/xxx/exec
const API_URL = 'https://script.google.com/macros/s/AKfycbxvTAO3BY3g1Wiyq83ZeGY6WqXt4y55pYYCjlVuWpTblHdTBb35RzgCF3EoKh5VruUvEw/exec';

const APP_VERSION = '1.0.0';

// ส่งออกเป็น global (ใช้กับ ES module)
window.APP_CONFIG = {
  API_URL,
  APP_VERSION
};

export { API_URL, APP_VERSION };
