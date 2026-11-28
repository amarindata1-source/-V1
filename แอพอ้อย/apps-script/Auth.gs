/**
 * Auth.gs — ระบบ PIN และ Session
 */

const PROP_PIN_HASH = 'pin_hash';
const PROP_PIN_SALT = 'pin_salt';
const PROP_RECOVERY_HASH = 'recovery_hash';
const PROP_RECOVERY_SALT = 'recovery_salt';
const PROP_LOGIN_ATTEMPTS = 'login_attempts';
const PROP_LOCKOUT_UNTIL = 'lockout_until';

/**
 * ตรวจว่าตั้ง PIN แล้วหรือยัง
 */
function isPinSet() {
  const props = PropertiesService.getScriptProperties();
  return !!props.getProperty(PROP_PIN_HASH);
}

/**
 * ตั้ง PIN ครั้งแรก
 * @param {string} pin
 * @param {string} confirmPin
 * @returns {{token: string, recoveryCode: string}}
 */
function doSetPin(pin, confirmPin) {
  if (isPinSet()) {
    throw new Error('ตั้ง PIN ไปแล้ว ถ้าลืมให้ใช้รหัสกู้คืน');
  }
  
  validatePin(pin);
  
  if (pin !== confirmPin) {
    throw new Error('PIN ไม่ตรงกัน กรุณากรอกใหม่');
  }
  
  const props = PropertiesService.getScriptProperties();
  
  // Hash PIN
  const pinSalt = generateSalt();
  const pinHash = hashPin(pin, pinSalt);
  
  // สร้างรหัสกู้คืน
  const recoveryCode = generateRecoveryCode();
  const recSalt = generateSalt();
  const recHash = hashPin(recoveryCode, recSalt);
  
  // บันทึก
  props.setProperties({
    [PROP_PIN_HASH]: pinHash,
    [PROP_PIN_SALT]: pinSalt,
    [PROP_RECOVERY_HASH]: recHash,
    [PROP_RECOVERY_SALT]: recSalt,
    [PROP_LOGIN_ATTEMPTS]: '0',
    [PROP_LOCKOUT_UNTIL]: ''
  });
  
  // สร้าง session
  const token = createSession();
  
  writeAuditLog('SET_PIN', 'Auth', '', 'ตั้ง PIN ครั้งแรก');
  
  return { token, recoveryCode };
}

/**
 * เข้าสู่ระบบด้วย PIN
 * @param {string} pin
 * @returns {{token: string}}
 */
function doLogin(pin) {
  if (!isPinSet()) {
    throw new Error('ยังไม่ได้ตั้ง PIN กรุณาตั้ง PIN ก่อน');
  }
  
  checkLockout();
  
  const props = PropertiesService.getScriptProperties();
  const storedHash = props.getProperty(PROP_PIN_HASH);
  const salt = props.getProperty(PROP_PIN_SALT);
  
  const inputHash = hashPin(pin, salt);
  
  if (inputHash !== storedHash) {
    recordFailedAttempt();
    const remaining = MAX_LOGIN_ATTEMPTS - getAttemptCount();
    if (remaining <= 0) {
      throw new Error('ใส่ PIN ผิดหลายครั้ง ระบบล็อก 1 นาที');
    }
    throw new Error('PIN ไม่ถูกต้อง เหลือ ' + remaining + ' ครั้ง');
  }
  
  // สำเร็จ → รีเซ็ตตัวนับ
  resetAttempts();
  
  const token = createSession();
  writeAuditLog('LOGIN', 'Auth', '', 'เข้าสู่ระบบสำเร็จ');
  
  return { token };
}

/**
 * กู้คืน PIN ด้วยรหัสกู้คืน
 * @param {string} recoveryCode
 * @param {string} newPin
 * @param {string} confirmPin
 * @returns {{token: string, recoveryCode: string}} รหัสกู้คืนใหม่
 */
function doRecover(recoveryCode, newPin, confirmPin) {
  if (!isPinSet()) {
    throw new Error('ยังไม่ได้ตั้ง PIN');
  }
  
  const props = PropertiesService.getScriptProperties();
  const storedRecHash = props.getProperty(PROP_RECOVERY_HASH);
  const recSalt = props.getProperty(PROP_RECOVERY_SALT);
  
  const inputHash = hashPin(recoveryCode, recSalt);
  if (inputHash !== storedRecHash) {
    throw new Error('รหัสกู้คืนไม่ถูกต้อง');
  }
  
  validatePin(newPin);
  if (newPin !== confirmPin) {
    throw new Error('PIN ใหม่ไม่ตรงกัน');
  }
  
  // ตั้ง PIN ใหม่
  const pinSalt = generateSalt();
  const pinHash = hashPin(newPin, pinSalt);
  
  // สร้างรหัสกู้คืนใหม่
  const newRecoveryCode = generateRecoveryCode();
  const newRecSalt = generateSalt();
  const newRecHash = hashPin(newRecoveryCode, newRecSalt);
  
  props.setProperties({
    [PROP_PIN_HASH]: pinHash,
    [PROP_PIN_SALT]: pinSalt,
    [PROP_RECOVERY_HASH]: newRecHash,
    [PROP_RECOVERY_SALT]: newRecSalt,
    [PROP_LOGIN_ATTEMPTS]: '0',
    [PROP_LOCKOUT_UNTIL]: ''
  });
  
  const token = createSession();
  writeAuditLog('RECOVER', 'Auth', '', 'กู้คืน PIN สำเร็จ');
  
  return { token, recoveryCode: newRecoveryCode };
}

/**
 * ตรวจ session token
 * @param {string} token
 * @returns {boolean}
 */
function verifyToken(token) {
  if (!token) return false;
  const cache = CacheService.getScriptCache();
  const stored = cache.get('session:' + token);
  return stored === 'valid';
}

/**
 * ตรวจ token และ throw ถ้าหมดอายุ
 */
function requireAuth(token) {
  if (!verifyToken(token)) {
    const err = new Error('เซสชันหมดอายุ กรุณาใส่ PIN ใหม่');
    err.code = 'SESSION_EXPIRED';
    throw err;
  }
}

// ===== Internal =====

function validatePin(pin) {
  if (typeof pin !== 'string') {
    throw new Error('กรุณากรอก PIN');
  }
  if (pin.length < PIN_MIN_LENGTH || pin.length > PIN_MAX_LENGTH) {
    throw new Error('PIN ต้องมี ' + PIN_MIN_LENGTH + '-' + PIN_MAX_LENGTH + ' หลัก');
  }
  if (!/^\d+$/.test(pin)) {
    throw new Error('PIN ต้องเป็นตัวเลขเท่านั้น');
  }
}

function createSession() {
  const token = generateToken();
  const cache = CacheService.getScriptCache();
  cache.put('session:' + token, 'valid', SESSION_TTL_SECONDS);
  return token;
}

function checkLockout() {
  const props = PropertiesService.getScriptProperties();
  const lockoutUntil = props.getProperty(PROP_LOCKOUT_UNTIL);
  if (lockoutUntil) {
    const lockTime = new Date(lockoutUntil).getTime();
    if (Date.now() < lockTime) {
      const remaining = Math.ceil((lockTime - Date.now()) / 1000);
      throw new Error('ระบบล็อกอยู่ กรุณารออีก ' + remaining + ' วินาที');
    }
    // หมดเวลาล็อกแล้ว → รีเซ็ต
    resetAttempts();
  }
}

function getAttemptCount() {
  const props = PropertiesService.getScriptProperties();
  return parseInt(props.getProperty(PROP_LOGIN_ATTEMPTS) || '0', 10);
}

function recordFailedAttempt() {
  const props = PropertiesService.getScriptProperties();
  const count = getAttemptCount() + 1;
  props.setProperty(PROP_LOGIN_ATTEMPTS, String(count));
  
  if (count >= MAX_LOGIN_ATTEMPTS) {
    const lockoutTime = new Date(Date.now() + LOCKOUT_SECONDS * 1000).toISOString();
    props.setProperty(PROP_LOCKOUT_UNTIL, lockoutTime);
  }
}

function resetAttempts() {
  const props = PropertiesService.getScriptProperties();
  props.setProperty(PROP_LOGIN_ATTEMPTS, '0');
  props.setProperty(PROP_LOCKOUT_UNTIL, '');
}

/**
 * รีเซ็ต PIN จากเมนูในชีต (เจ้าของเท่านั้น)
 * ใช้จากเมนู "ไร่อ้อย > รีเซ็ต PIN"
 */
function resetPinFromMenu() {
  const ui = SpreadsheetApp.getUi();
  const result = ui.alert(
    'รีเซ็ต PIN',
    'ต้องการรีเซ็ต PIN หรือไม่?\nผู้ใช้จะต้องตั้ง PIN ใหม่',
    ui.ButtonSet.YES_NO
  );
  
  if (result !== ui.Button.YES) return;
  
  const props = PropertiesService.getScriptProperties();
  props.deleteProperty(PROP_PIN_HASH);
  props.deleteProperty(PROP_PIN_SALT);
  props.deleteProperty(PROP_RECOVERY_HASH);
  props.deleteProperty(PROP_RECOVERY_SALT);
  props.setProperty(PROP_LOGIN_ATTEMPTS, '0');
  props.setProperty(PROP_LOCKOUT_UNTIL, '');
  
  // ล้าง session ทั้งหมด (CacheService จะหมดอายุเอง)
  
  writeAuditLog('RESET_PIN', 'Auth', '', 'รีเซ็ต PIN จากเมนู');
  ui.alert('รีเซ็ต PIN สำเร็จ ผู้ใช้จะต้องตั้ง PIN ใหม่เมื่อเปิดแอพ');
}
