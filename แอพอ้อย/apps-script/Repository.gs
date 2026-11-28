/**
 * Repository.gs — ชั้นข้อมูล (Sheets / Drive)
 * ทุกการอ่าน/เขียนชีตและ Drive ต้องผ่านไฟล์นี้
 */

// ===== Sheet helpers =====

/**
 * ดึง Spreadsheet ปัจจุบัน
 */
function getSS() {
  return SpreadsheetApp.getActiveSpreadsheet();
}

/**
 * ดึงแท็บตามชื่อ (คืน null ถ้าไม่มี)
 */
function getSheet(name) {
  return getSS().getSheetByName(name);
}

/**
 * ดึงหรือสร้างแท็บ พร้อมหัวคอลัมน์
 * @returns {Sheet}
 */
function getOrCreateSheet(name, headers) {
  const ss = getSS();
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.appendRow(headers);
    // ทำให้หัวเป็นตัวหนา
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
    // ตรึงแถวหัว
    sheet.setFrozenRows(1);
  }
  return sheet;
}

/**
 * ดึงข้อมูลทั้งหมด (ไม่รวมหัว) คืนเป็น array 2 มิติ
 */
function getAllRows(sheetName) {
  const sheet = getSheet(sheetName);
  if (!sheet || sheet.getLastRow() <= 1) return [];
  return sheet.getRange(2, 1, sheet.getLastRow() - 1, sheet.getLastColumn()).getValues();
}

/**
 * ดึงเฉพาะแถวที่ยังไม่ถูกลบ (deletedAt ว่าง)
 */
function getActiveRows(sheetName) {
  const headers = HEADERS[sheetName];
  if (!headers) return [];
  const deletedIdx = headers.indexOf('deletedAt');
  if (deletedIdx < 0) return getAllRows(sheetName); // ไม่มี deletedAt = ไม่มี soft delete
  return getAllRows(sheetName).filter(row => !row[deletedIdx]);
}

/**
 * หาแถวด้วย id (คืน {rowIndex, data} หรือ null)
 * rowIndex = ดัชนีของแถวใน sheet (1-based, +1 จากหัว = จริงเป็น 2+)
 */
function findById(sheetName, id) {
  const headers = HEADERS[sheetName];
  const idIdx = headers.indexOf('id');
  if (idIdx < 0) return null;
  const rows = getAllRows(sheetName);
  for (let i = 0; i < rows.length; i++) {
    if (String(rows[i][idIdx]) === String(id)) {
      return { rowIndex: i + 2, data: rows[i] }; // +2 = 1-based + header
    }
  }
  return null;
}

/**
 * หาแถวด้วยค่าในคอลัมน์ (คืน array ของ {rowIndex, data})
 */
function findByColumn(sheetName, colName, value) {
  const headers = HEADERS[sheetName];
  const colIdx = headers.indexOf(colName);
  if (colIdx < 0) return [];
  const rows = getAllRows(sheetName);
  const results = [];
  for (let i = 0; i < rows.length; i++) {
    if (String(rows[i][colIdx]) === String(value)) {
      results.push({ rowIndex: i + 2, data: rows[i] });
    }
  }
  return results;
}

/**
 * เพิ่มแถวใหม่
 * @param {string} sheetName
 * @param {Object} data - key/value ตาม header
 * @returns {string} id ที่สร้าง
 */
function appendRecord(sheetName, data) {
  const sheet = getSheet(sheetName);
  const headers = HEADERS[sheetName];
  const now = nowBangkok();
  
  // เพิ่มค่าเริ่มต้น
  if (headers.includes('id') && !data.id) {
    data.id = generateUUID();
  }
  if (headers.includes('createdAt') && !data.createdAt) {
    data.createdAt = now;
  }
  if (headers.includes('updatedAt') && !data.updatedAt) {
    data.updatedAt = now;
  }
  
  const row = headers.map(h => data[h] !== undefined && data[h] !== null ? data[h] : '');
  sheet.appendRow(row);
  
  // ตั้งรูปแบบคอลัมน์ที่ต้องเป็น plain text
  const textCols = ['id', 'date', 'phone', 'idemKey', 'workerId', 'seasonId', 'categoryId',
                    'expenseId', 'payoutId', 'imageFileId', 'effectiveDate', 'startDate', 'endDate'];
  const lastRow = sheet.getLastRow();
  for (const col of textCols) {
    const idx = headers.indexOf(col);
    if (idx >= 0) {
      sheet.getRange(lastRow, idx + 1).setNumberFormat('@');
    }
  }
  
  return data.id || '';
}

/**
 * อัปเดตแถว
 * @param {string} sheetName
 * @param {number} rowIndex - 1-based row number
 * @param {Object} updates - key/value ที่จะอัปเดต
 */
function updateRecord(sheetName, rowIndex, updates) {
  const sheet = getSheet(sheetName);
  const headers = HEADERS[sheetName];
  
  if (headers.includes('updatedAt')) {
    updates.updatedAt = nowBangkok();
  }
  
  for (const [key, value] of Object.entries(updates)) {
    const colIdx = headers.indexOf(key);
    if (colIdx >= 0) {
      const cell = sheet.getRange(rowIndex, colIdx + 1);
      cell.setValue(value !== undefined && value !== null ? value : '');
      // ตั้ง plain text ถ้าจำเป็น
      const textCols = ['id', 'date', 'phone', 'idemKey', 'workerId', 'seasonId', 'categoryId',
                        'expenseId', 'payoutId', 'imageFileId', 'effectiveDate', 'startDate', 'endDate'];
      if (textCols.includes(key)) {
        cell.setNumberFormat('@');
      }
    }
  }
}

/**
 * Soft delete
 * @param {string} sheetName
 * @param {string} id
 * @returns {boolean}
 */
function softDelete(sheetName, id) {
  const found = findById(sheetName, id);
  if (!found) return false;
  
  const headers = HEADERS[sheetName];
  const deletedIdx = headers.indexOf('deletedAt');
  if (deletedIdx < 0) return false;
  
  // ตรวจว่าลบไปแล้วหรือยัง
  if (found.data[deletedIdx]) return false;
  
  updateRecord(sheetName, found.rowIndex, { deletedAt: nowBangkok() });
  return true;
}

/**
 * ตรวจ idempotency key (กันบันทึกซ้ำ)
 * @returns {boolean} true ถ้าซ้ำ
 */
function isDuplicateIdemKey(sheetName, idemKey) {
  if (!idemKey) return false;
  const headers = HEADERS[sheetName];
  const idemIdx = headers.indexOf('idemKey');
  if (idemIdx < 0) return false;
  const deletedIdx = headers.indexOf('deletedAt');
  
  const rows = getAllRows(sheetName);
  return rows.some(row => {
    if (deletedIdx >= 0 && row[deletedIdx]) return false; // ข้ามแถวที่ลบแล้ว
    return String(row[idemIdx]) === String(idemKey);
  });
}

// ===== Settings helpers =====

/**
 * อ่านค่า Setting
 */
function getSetting(key) {
  const rows = getAllRows(SHEET.SETTINGS);
  for (const row of rows) {
    if (String(row[0]) === String(key)) return row[1];
  }
  return null;
}

/**
 * เขียนค่า Setting (เพิ่มหรืออัปเดต)
 */
function setSetting(key, value) {
  const sheet = getSheet(SHEET.SETTINGS);
  const rows = getAllRows(SHEET.SETTINGS);
  for (let i = 0; i < rows.length; i++) {
    if (String(rows[i][0]) === String(key)) {
      sheet.getRange(i + 2, 2).setValue(value);
      return;
    }
  }
  sheet.appendRow([key, value]);
}

// ===== Drive helpers =====

/**
 * หาหรือสร้างโฟลเดอร์ Drive
 */
function getOrCreateFolder(parentFolder, name) {
  const folders = parentFolder.getFoldersByName(name);
  if (folders.hasNext()) return folders.next();
  return parentFolder.createFolder(name);
}

/**
 * หาโฟลเดอร์รูทของแอพ
 */
function getRootImageFolder() {
  const root = DriveApp.getRootFolder();
  return getOrCreateFolder(root, DRIVE_ROOT_FOLDER);
}

/**
 * บันทึกรูป base64 ลง Drive
 * @param {string} base64Data - base64 encoded image (ไม่มี prefix data:...)
 * @param {string} subfolder - ชื่อโฟลเดอร์ย่อย
 * @param {string} fileName - ชื่อไฟล์
 * @returns {string} file ID
 */
function saveImageToDrive(base64Data, subfolder, fileName) {
  const rootFolder = getRootImageFolder();
  const folder = getOrCreateFolder(rootFolder, subfolder);
  
  // ถอด prefix ถ้ามี
  let cleanBase64 = base64Data;
  if (cleanBase64.includes(',')) {
    cleanBase64 = cleanBase64.split(',')[1];
  }
  
  const blob = Utilities.newBlob(Utilities.base64Decode(cleanBase64), 'image/jpeg', fileName);
  const file = folder.createFile(blob);
  return file.getId();
}

/**
 * ดึงรูปจาก Drive เป็น base64 data URL
 * @param {string} fileId
 * @returns {string} data:image/jpeg;base64,...
 */
function getImageFromDrive(fileId) {
  try {
    const file = DriveApp.getFileById(fileId);
    const blob = file.getBlob();
    const base64 = Utilities.base64Encode(blob.getBytes());
    const mimeType = blob.getContentType() || 'image/jpeg';
    return 'data:' + mimeType + ';base64,' + base64;
  } catch (e) {
    throw new Error('ไม่พบรูปภาพ');
  }
}

/**
 * ดึงข้อมูลแถวเป็น Object (key ตาม header)
 */
function rowToObject(sheetName, rowData) {
  const headers = HEADERS[sheetName];
  const obj = {};
  headers.forEach((h, i) => {
    obj[h] = rowData[i] !== undefined ? rowData[i] : '';
  });
  return obj;
}

/**
 * ดึงข้อมูลที่ยังไม่ลบเป็น array ของ Object
 */
function getActiveRecords(sheetName) {
  return getActiveRows(sheetName).map(row => rowToObject(sheetName, row));
}
