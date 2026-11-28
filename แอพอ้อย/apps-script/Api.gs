/**
 * Api.gs — Router สำหรับ Web App
 * doPost รับ JSON: {fn, token, args:[...]}
 * doGet คืนสถานะแอพ
 */

/**
 * Whitelist ของฟังก์ชันที่เรียกได้
 * key = ชื่อที่ส่งมา, value = {handler, auth}
 * auth: false = ไม่ต้องตรวจ token
 */
const FN_WHITELIST = {
  // ไม่ต้อง token
  'status':     { handler: handleStatus,     auth: false },
  'setPin':     { handler: handleSetPin,     auth: false },
  'login':      { handler: handleLogin,      auth: false },
  'recover':    { handler: handleRecover,    auth: false },
  
  // ต้อง token
  'bootstrap':  { handler: handleBootstrap,  auth: true },
  'prices':     { handler: handlePrices,     auth: true },
  'categories': { handler: handleCategories, auth: true },
  'recent':     { handler: handleRecent,     auth: true },
  
  // จะเพิ่มในเฟสต่อไป
  'saveIncome':     { handler: handleNotReady, auth: true },
  'saveExpense':    { handler: handleNotReady, auth: true },
  'updateIncome':   { handler: handleNotReady, auth: true },
  'updateExpense':  { handler: handleNotReady, auth: true },
  'deleteEntry':    { handler: handleNotReady, auth: true },
  'deleteLedger':   { handler: handleNotReady, auth: true },
  'entryImage':     { handler: handleNotReady, auth: true },
  'workers':        { handler: handleNotReady, auth: true },
  'workerImage':    { handler: handleNotReady, auth: true },
  'workerPrices':   { handler: handleNotReady, auth: true },
  'saveWorker':     { handler: handleNotReady, auth: true },
  'saveWorkLog':    { handler: handleNotReady, auth: true },
  'saveAdvance':    { handler: handleNotReady, auth: true },
  'savePayout':     { handler: handleNotReady, auth: true },
  'workerHistory':  { handler: handleNotReady, auth: true },
  'ledger':         { handler: handleNotReady, auth: true },
  'dashboard':      { handler: handleNotReady, auth: true }
};

/**
 * doGet — ทดสอบว่า Web App ทำงาน
 */
function doGet(e) {
  return jsonResponse({ ok: true, name: APP_NAME, version: APP_VERSION });
}

/**
 * doPost — จุดเข้าหลัก
 */
function doPost(e) {
  try {
    // Parse body
    const body = JSON.parse(e.postData.contents);
    const { fn, token, args } = body;
    
    if (!fn || typeof fn !== 'string') {
      return jsonResponse({ ok: false, error: 'ไม่ระบุฟังก์ชัน' });
    }
    
    // ตรวจ whitelist
    const entry = FN_WHITELIST[fn];
    if (!entry) {
      return jsonResponse({ ok: false, error: 'ฟังก์ชันไม่ถูกต้อง' });
    }
    
    // ตรวจ token ถ้าจำเป็น
    if (entry.auth) {
      if (!verifyToken(token)) {
        return jsonResponse({ ok: false, error: 'SESSION_EXPIRED' });
      }
    }
    
    // เรียก handler
    const result = entry.handler(args || [], token);
    return jsonResponse({ ok: true, data: result });
    
  } catch (err) {
    const errorMsg = err.message || 'เกิดข้อผิดพลาด กรุณาลองใหม่';
    const response = { ok: false, error: errorMsg };
    if (err.code) response.error = err.code;
    // ถ้าเป็น SESSION_EXPIRED ส่ง error เป็นรหัสพิเศษ
    if (err.code === 'SESSION_EXPIRED') {
      response.error = 'SESSION_EXPIRED';
    }
    return jsonResponse(response);
  }
}

/**
 * สร้าง JSON response
 */
function jsonResponse(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}

// ===== Handlers =====

function handleStatus(args) {
  return svcStatus();
}

function handleSetPin(args) {
  const [pin, confirmPin] = args;
  return withLock(() => doSetPin(pin, confirmPin));
}

function handleLogin(args) {
  const [pin] = args;
  return doLogin(pin);
}

function handleRecover(args) {
  const [recoveryCode, newPin, confirmPin] = args;
  return withLock(() => doRecover(recoveryCode, newPin, confirmPin));
}

function handleBootstrap(args) {
  return svcBootstrap();
}

function handlePrices(args) {
  const [type] = args;
  return svcPrices(type);
}

function handleCategories(args) {
  return svcCategories();
}

function handleRecent(args) {
  const [seasonId, limit] = args;
  if (!seasonId) throw new Error('กรุณาเลือกปีการผลิต');
  return svcRecent(seasonId, limit);
}

function handleNotReady(args) {
  throw new Error('ฟังก์ชันนี้ยังไม่พร้อมใช้งาน จะเปิดให้ใช้ในเร็ว ๆ นี้');
}
