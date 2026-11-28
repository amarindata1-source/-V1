/**
 * Config.gs — ค่าคงที่และการตั้งค่าทั้งหมด
 */

const APP_NAME = 'บัญชีไร่อ้อย';
const APP_VERSION = '1.0.0';

// ===== ชื่อแท็บ =====
const SHEET = {
  SETTINGS:   'Settings',
  PRICES:     'Prices',
  SEASONS:    'Seasons',
  CATEGORIES: 'Categories',
  WORKERS:    'Workers',
  WORK_LOGS:  'WorkLogs',
  ADVANCES:   'Advances',
  PAYOUTS:    'Payouts',
  INCOMES:    'Incomes',
  EXPENSES:   'Expenses',
  AUDIT_LOG:  'AuditLog',
  AI_READ_LOG:'AiReadLog'
};

// ===== หัวคอลัมน์ =====
const HEADERS = {
  Settings:   ['key', 'value'],
  Prices:     ['id', 'type', 'workerId', 'priceBaht', 'effectiveDate', 'createdAt', 'updatedAt', 'deletedAt'],
  Seasons:    ['id', 'name', 'startDate', 'endDate', 'status', 'createdAt', 'updatedAt', 'deletedAt'],
  Categories: ['id', 'name', 'type', 'group', 'icon', 'sortOrder', 'active', 'createdAt', 'updatedAt', 'deletedAt'],
  Workers:    ['id', 'firstName', 'lastName', 'nickname', 'phone', 'jobType', 'imageFileId', 'active', 'createdAt', 'updatedAt', 'deletedAt'],
  WorkLogs:   ['id', 'workerId', 'seasonId', 'date', 'jobType', 'quantity', 'unit', 'priceSatang', 'amountSatang', 'note', 'idemKey', 'createdAt', 'updatedAt', 'deletedAt'],
  Advances:   ['id', 'workerId', 'seasonId', 'date', 'amountSatang', 'note', 'imageFileId', 'idemKey', 'createdAt', 'updatedAt', 'deletedAt'],
  Payouts:    ['id', 'workerId', 'seasonId', 'date', 'amountSatang', 'expenseId', 'note', 'imageFileId', 'idemKey', 'createdAt', 'updatedAt', 'deletedAt'],
  Incomes:    ['id', 'seasonId', 'date', 'time', 'grossKg', 'netKg', 'pricePerTonSatang', 'deductionSatang', 'netIncomeSatang', 'manualOverride', 'note', 'imageFileId', 'idemKey', 'createdAt', 'updatedAt', 'deletedAt'],
  Expenses:   ['id', 'seasonId', 'date', 'categoryId', 'group', 'amountSatang', 'note', 'imageFileId', 'source', 'payoutId', 'idemKey', 'createdAt', 'updatedAt', 'deletedAt'],
  AuditLog:   ['timestamp', 'action', 'tab', 'recordId', 'changes'],
  AiReadLog:  ['id', 'timestamp', 'imageFileId', 'rawResult', 'parsedData', 'accepted', 'accuracy', 'createdAt']
};

// ===== ดัชนีคอลัมน์ (0-based) =====
// ใช้กับ getRange().getValues() ที่เป็น array 2 มิติ
const COL = {};
for (const [sheet, headers] of Object.entries(HEADERS)) {
  COL[sheet] = {};
  headers.forEach((h, i) => COL[sheet][h] = i);
}

// ===== Drive =====
const DRIVE_ROOT_FOLDER = 'ไร่อ้อย-รูป';
const DRIVE_SUBFOLDERS = ['ใบรับซื้อ', 'หลักฐานจ่ายเงิน', 'คนงาน'];

// ===== Auth =====
const PIN_MIN_LENGTH = 4;
const PIN_MAX_LENGTH = 6;
const MAX_LOGIN_ATTEMPTS = 5;
const LOCKOUT_SECONDS = 60;
const SESSION_TTL_SECONDS = 6 * 60 * 60; // 6 ชั่วโมง
const RECOVERY_CODE_LENGTH = 12;

// ===== ค่าเริ่มต้น =====
const DEFAULT_SEASON = {
  name: '2569/70',
  startDate: '2569-11-01',
  endDate: '2570-04-30',
  status: 'open'
};

const DEFAULT_CATEGORIES = [
  // กลุ่มลงทุน
  { name: 'ท่อนพันธุ์',    type: 'expense', group: 'ลงทุน',    icon: '🌱', sortOrder: 1 },
  { name: 'เตรียมดิน/ไถ',  type: 'expense', group: 'ลงทุน',    icon: '🚜', sortOrder: 2 },
  { name: 'ปุ๋ย',          type: 'expense', group: 'ลงทุน',    icon: '🧪', sortOrder: 3 },
  { name: 'ยา',            type: 'expense', group: 'ลงทุน',    icon: '💊', sortOrder: 4 },
  { name: 'น้ำมัน',        type: 'expense', group: 'ลงทุน',    icon: '⛽', sortOrder: 5 },
  { name: 'ค่าเช่าที่ดิน', type: 'expense', group: 'ลงทุน',    icon: '📋', sortOrder: 6 },
  { name: 'เครื่องจักร',   type: 'expense', group: 'ลงทุน',    icon: '⚙️', sortOrder: 7 },
  { name: 'อื่น ๆ',        type: 'expense', group: 'ลงทุน',    icon: '📦', sortOrder: 8 },
  // กลุ่มตัดอ้อย
  { name: 'ค่าแรงตัด',     type: 'expense', group: 'ตัดอ้อย',  icon: '🔪', sortOrder: 9 },
  { name: 'ค่าขึ้นอ้อย',   type: 'expense', group: 'ตัดอ้อย',  icon: '🏗️', sortOrder: 10 },
  { name: 'ค่ารถขนส่ง',    type: 'expense', group: 'ตัดอ้อย',  icon: '🚛', sortOrder: 11 }
];

const DEFAULT_PRICES = [
  { type: 'cane_per_ton',   priceBaht: 1200 },
  { type: 'cut_per_bundle', priceBaht: 12 },
  { type: 'load_per_ton',   priceBaht: 250 }
];
