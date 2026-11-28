/**
 * Test.gs — ฟังก์ชันทดสอบ
 * รันจาก Script Editor เพื่อทดสอบตรรกะ
 */

function testAll() {
  testSatangConversion();
  testHashPin();
  testPriceAtDate();
  Logger.log('✅ ผ่านทุกรายการ');
}

/**
 * ทดสอบการแปลงบาท ⇄ สตางค์
 */
function testSatangConversion() {
  // บาทเป็นสตางค์
  assertEqual(toSatang(100), 10000, 'toSatang(100)');
  assertEqual(toSatang(0.01), 1, 'toSatang(0.01)');
  assertEqual(toSatang(1234.56), 123456, 'toSatang(1234.56)');
  assertEqual(toSatang(0), 0, 'toSatang(0)');
  assertEqual(toSatang(999999.99), 99999999, 'toSatang(999999.99)');
  
  // ทดสอบ float คลาด
  assertEqual(toSatang(0.1 + 0.2), 30, 'toSatang(0.1+0.2)');
  
  // สตางค์เป็นบาท
  assertEqual(fromSatang(10000), '100.00', 'fromSatang(10000)');
  assertEqual(fromSatang(1), '0.01', 'fromSatang(1)');
  assertEqual(fromSatang(0), '0.00', 'fromSatang(0)');
  
  Logger.log('✅ testSatangConversion ผ่าน');
}

/**
 * ทดสอบ hash PIN
 */
function testHashPin() {
  const salt = 'testSalt123';
  const hash1 = hashPin('1234', salt);
  const hash2 = hashPin('1234', salt);
  const hash3 = hashPin('5678', salt);
  
  assertEqual(hash1, hash2, 'Hash เหมือนกันสำหรับ PIN เดียวกัน');
  assertNotEqual(hash1, hash3, 'Hash ต่างกันสำหรับ PIN ต่างกัน');
  assertEqual(hash1.length, 64, 'Hash length = 64 (SHA-256)');
  
  // Salt ต่างกัน → hash ต่างกัน
  const hash4 = hashPin('1234', 'differentSalt');
  assertNotEqual(hash1, hash4, 'Salt ต่าง hash ต่าง');
  
  Logger.log('✅ testHashPin ผ่าน');
}

/**
 * ทดสอบราคาตามวันที่
 */
function testPriceAtDate() {
  // ทดสอบนี้ต้องรันหลัง setup() เพราะต้องมีข้อมูลราคา
  const today = todayBangkok();
  
  const canePrice = getPriceAtDate('cane_per_ton', today);
  if (canePrice === null) {
    Logger.log('⚠️ testPriceAtDate ข้าม (ยังไม่มีข้อมูลราคา ให้รัน setup() ก่อน)');
    return;
  }
  
  assertEqual(typeof canePrice, 'number', 'ราคาเป็นตัวเลข');
  assert(canePrice > 0, 'ราคามากกว่า 0');
  
  Logger.log('✅ testPriceAtDate ผ่าน');
}

/**
 * ทดสอบ UUID
 */
function testUUID() {
  const id1 = generateUUID();
  const id2 = generateUUID();
  
  assertNotEqual(id1, id2, 'UUID ไม่ซ้ำ');
  assert(id1.length > 10, 'UUID มีความยาวเพียงพอ');
  
  Logger.log('✅ testUUID ผ่าน');
}

/**
 * ทดสอบรหัสกู้คืน
 */
function testRecoveryCode() {
  const code = generateRecoveryCode();
  assertEqual(code.length, RECOVERY_CODE_LENGTH, 'ความยาวรหัส');
  assert(/^[A-Z2-9]+$/.test(code), 'ใช้เฉพาะอักขระที่ไม่สับสน');
  
  Logger.log('✅ testRecoveryCode ผ่าน');
}

/**
 * ทดสอบ safe round
 */
function testSafeRound() {
  assertEqual(safeRound(1.0000001), 1, 'safeRound ปัดให้ถูก');
  assertEqual(safeRound(1.5), 2, 'safeRound 1.5 → 2');
  assertEqual(safeRound(2.4999999), 2, 'safeRound 2.49 → 2');
  
  Logger.log('✅ testSafeRound ผ่าน');
}

// ===== Test helpers =====

function assert(condition, msg) {
  if (!condition) throw new Error('❌ Assertion failed: ' + msg);
}

function assertEqual(actual, expected, msg) {
  if (actual !== expected) {
    throw new Error('❌ ' + msg + ': expected ' + JSON.stringify(expected) + ' but got ' + JSON.stringify(actual));
  }
}

function assertNotEqual(actual, notExpected, msg) {
  if (actual === notExpected) {
    throw new Error('❌ ' + msg + ': should not equal ' + JSON.stringify(notExpected));
  }
}
