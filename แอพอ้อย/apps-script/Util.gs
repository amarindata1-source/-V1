/**
 * Util.gs — ฟังก์ชันอรรถประโยชน์
 */

/**
 * สร้าง UUID v4
 */
function generateUUID() {
  return Utilities.getUuid();
}

/**
 * วันเวลาปัจจุบัน เขตเวลา Asia/Bangkok
 * @returns {string} yyyy-MM-dd HH:mm:ss
 */
function nowBangkok() {
  return Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyyy-MM-dd HH:mm:ss');
}

/**
 * วันที่ปัจจุบัน เขตเวลา Asia/Bangkok
 * @returns {string} yyyy-MM-dd
 */
function todayBangkok() {
  return Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyyy-MM-dd');
}

/**
 * เวลาปัจจุบัน เขตเวลา Asia/Bangkok
 * @returns {string} HH:mm
 */
function timeBangkok() {
  return Utilities.formatDate(new Date(), 'Asia/Bangkok', 'HH:mm');
}

/**
 * Hash PIN ด้วย SHA-256 + salt
 * @param {string} pin
 * @param {string} salt
 * @returns {string} hex hash
 */
function hashPin(pin, salt) {
  const raw = salt + ':' + pin;
  const digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, raw, Utilities.Charset.UTF_8);
  return digest.map(b => ('0' + ((b + 256) % 256).toString(16)).slice(-2)).join('');
}

/**
 * สร้าง salt สุ่ม 16 ตัวอักษร
 */
function generateSalt() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let salt = '';
  for (let i = 0; i < 16; i++) {
    salt += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return salt;
}

/**
 * สร้าง session token สุ่ม 48 ตัวอักษร
 */
function generateToken() {
  const bytes = Utilities.getUuid() + Utilities.getUuid();
  return bytes.replace(/-/g, '').substring(0, 48);
}

/**
 * สร้างรหัสกู้คืน 12 ตัวอักษร (ตัวพิมพ์ใหญ่ + ตัวเลข ไม่มี O/0/I/1 เพื่อไม่สับสน)
 */
function generateRecoveryCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < RECOVERY_CODE_LENGTH; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

/**
 * แปลงบาทเป็นสตางค์ (จำนวนเต็ม)
 * @param {number} baht
 * @returns {number} satang (integer)
 */
function toSatang(baht) {
  return Math.round(parseFloat((baht * 100).toFixed(6)));
}

/**
 * แปลงสตางค์เป็นบาท (string 2 ตำแหน่ง)
 * @param {number} satang
 * @returns {string}
 */
function fromSatang(satang) {
  return (satang / 100).toFixed(2);
}

/**
 * ปัดจำนวนเต็มอย่างปลอดภัย
 */
function safeRound(value) {
  return Math.round(parseFloat(parseFloat(value).toFixed(6)));
}

/**
 * ตรวจว่าข้อความเป็นวันที่ yyyy-MM-dd
 */
function isValidDate(str) {
  if (typeof str !== 'string') return false;
  return /^\d{4}-\d{2}-\d{2}$/.test(str);
}

/**
 * ตรวจว่าเป็นเวลา HH:mm
 */
function isValidTime(str) {
  if (typeof str !== 'string') return false;
  return /^\d{2}:\d{2}$/.test(str);
}

/**
 * ตรวจว่าเป็นจำนวนเต็มบวก
 */
function isPositiveInt(val) {
  const n = Number(val);
  return Number.isInteger(n) && n > 0;
}

/**
 * ตรวจว่าเป็นจำนวนเต็มไม่ติดลบ
 */
function isNonNegativeInt(val) {
  const n = Number(val);
  return Number.isInteger(n) && n >= 0;
}

/**
 * Escape HTML เพื่อป้องกัน XSS (ใช้ฝั่ง server เวลาสร้างข้อความ)
 */
function escapeHtml(str) {
  if (typeof str !== 'string') return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * เรียกใช้ฟังก์ชันภายใน Lock ป้องกันเขียนพร้อมกัน
 * @param {Function} fn
 * @returns {*} ผลลัพธ์ของ fn
 */
function withLock(fn) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
  } catch (e) {
    throw new Error('ระบบกำลังประมวลผล กรุณารอสักครู่แล้วลองใหม่');
  }
  try {
    return fn();
  } finally {
    lock.releaseLock();
  }
}

/**
 * เขียน Audit Log
 */
function writeAuditLog(action, tab, recordId, changes) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName(SHEET.AUDIT_LOG);
    if (!sheet) return;
    sheet.appendRow([
      nowBangkok(),
      action,
      tab,
      recordId || '',
      typeof changes === 'object' ? JSON.stringify(changes) : (changes || '')
    ]);
  } catch (e) {
    // Audit log ล้มเหลวไม่ควรหยุดการทำงานหลัก
    console.error('AuditLog error:', e);
  }
}
