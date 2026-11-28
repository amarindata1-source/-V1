/**
 * Setup.gs — ตั้งค่าเริ่มต้นระบบ
 * รันจากเมนู "ไร่อ้อย > ตั้งค่าเริ่มต้น" หรือเรียกด้วยมือ
 * รันซ้ำได้โดยไม่ทำข้อมูลเดิมเสีย
 */

/**
 * ฟังก์ชันหลัก — สร้างแท็บ หัวคอลัมน์ ค่าเริ่มต้น
 */
function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  
  // 1. สร้างแท็บทั้งหมด
  for (const [sheetName, headers] of Object.entries(HEADERS)) {
    getOrCreateSheet(sheetName, headers);
  }
  
  // 2. ตั้ง plain text format สำหรับคอลัมน์ที่ต้องเป็นข้อความ
  setPlainTextFormats();
  
  // 3. สร้างข้อมูลเริ่มต้น (ถ้ายังไม่มี)
  seedSeasons();
  seedCategories();
  seedPrices();
  
  // 4. สร้างโฟลเดอร์ Drive
  createDriveFolders();
  
  // 5. สร้างเมนู
  createCustomMenu();
  
  SpreadsheetApp.getUi().alert('✅ ตั้งค่าเริ่มต้นเรียบร้อย!\n\nสร้างแท็บข้อมูลและโฟลเดอร์รูปภาพแล้ว');
}

/**
 * สร้างเมนูเมื่อเปิดชีต
 */
function onOpen() {
  createCustomMenu();
}

function createCustomMenu() {
  SpreadsheetApp.getUi().createMenu('🌿 ไร่อ้อย')
    .addItem('ตั้งค่าเริ่มต้น', 'setup')
    .addSeparator()
    .addItem('รีเซ็ต PIN', 'resetPinFromMenu')
    .addToUi();
}

// ===== Seed functions =====

function seedSeasons() {
  const existing = getActiveRecords(SHEET.SEASONS);
  if (existing.length > 0) return; // มีข้อมูลแล้ว
  
  appendRecord(SHEET.SEASONS, {
    name: DEFAULT_SEASON.name,
    startDate: DEFAULT_SEASON.startDate,
    endDate: DEFAULT_SEASON.endDate,
    status: DEFAULT_SEASON.status
  });
}

function seedCategories() {
  const existing = getActiveRecords(SHEET.CATEGORIES);
  if (existing.length > 0) return;
  
  for (const cat of DEFAULT_CATEGORIES) {
    appendRecord(SHEET.CATEGORIES, {
      name: cat.name,
      type: cat.type,
      group: cat.group,
      icon: cat.icon,
      sortOrder: cat.sortOrder,
      active: true
    });
  }
}

function seedPrices() {
  const existing = getActiveRecords(SHEET.PRICES);
  if (existing.length > 0) return;
  
  const today = todayBangkok();
  for (const price of DEFAULT_PRICES) {
    appendRecord(SHEET.PRICES, {
      type: price.type,
      workerId: '',
      priceBaht: price.priceBaht,
      effectiveDate: today
    });
  }
}

function createDriveFolders() {
  const rootFolder = getRootImageFolder();
  for (const sub of DRIVE_SUBFOLDERS) {
    getOrCreateFolder(rootFolder, sub);
  }
}

/**
 * ตั้ง plain text format สำหรับคอลัมน์ที่ต้องเป็นข้อความ
 */
function setPlainTextFormats() {
  const textColumns = ['id', 'date', 'phone', 'idemKey', 'workerId', 'seasonId', 'categoryId',
                       'expenseId', 'payoutId', 'imageFileId', 'effectiveDate', 'startDate', 'endDate',
                       'key', 'type'];
  
  for (const [sheetName, headers] of Object.entries(HEADERS)) {
    const sheet = getSheet(sheetName);
    if (!sheet) continue;
    
    for (const colName of textColumns) {
      const idx = headers.indexOf(colName);
      if (idx >= 0) {
        // ตั้ง format ทั้งคอลัมน์ (ยกเว้นหัว)
        const maxRows = Math.max(sheet.getMaxRows(), 100);
        sheet.getRange(2, idx + 1, maxRows - 1, 1).setNumberFormat('@');
      }
    }
  }
}
