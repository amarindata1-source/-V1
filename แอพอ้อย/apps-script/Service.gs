/**
 * Service.gs — ชั้นกฎธุรกิจ
 * ฟังก์ชันที่ Api.gs เรียกใช้ ทำงานกับข้อมูลผ่าน Repository
 */

/**
 * สถานะแอพ (ไม่ต้อง token)
 */
function svcStatus() {
  return {
    name: APP_NAME,
    version: APP_VERSION,
    pinSet: isPinSet()
  };
}

/**
 * ข้อมูลเริ่มต้นหลัง login (ต้อง token)
 * - ปีการผลิต, หมวดหมู่, ราคากลาง
 */
function svcBootstrap() {
  const seasons = getActiveRecords(SHEET.SEASONS).map(s => ({
    id: s.id,
    name: s.name,
    startDate: s.startDate,
    endDate: s.endDate,
    status: s.status
  }));
  
  const categories = getActiveRecords(SHEET.CATEGORIES)
    .filter(c => c.active !== false && c.active !== 'false')
    .map(c => ({
      id: c.id,
      name: c.name,
      type: c.type,
      group: c.group,
      icon: c.icon,
      sortOrder: Number(c.sortOrder)
    }))
    .sort((a, b) => a.sortOrder - b.sortOrder);
  
  return { seasons, categories };
}

/**
 * ดึงราคากลาง (ทั้งหมดหรือกรองตาม type)
 */
function svcPrices(type) {
  let prices = getActiveRecords(SHEET.PRICES);
  if (type) {
    prices = prices.filter(p => p.type === type);
  }
  return prices.map(p => ({
    id: p.id,
    type: p.type,
    workerId: p.workerId,
    priceBaht: Number(p.priceBaht),
    effectiveDate: p.effectiveDate
  }));
}

/**
 * ดึงราคาที่ใช้ ณ วันที่กำหนด
 * @param {string} type - ประเภทราคา
 * @param {string} date - วันที่ yyyy-MM-dd
 * @param {string} [workerId] - ถ้ามี ใช้ราคาเฉพาะคนก่อน
 * @returns {number|null} ราคาเป็นบาท
 */
function getPriceAtDate(type, date, workerId) {
  const prices = getActiveRecords(SHEET.PRICES)
    .filter(p => p.type === type && p.effectiveDate <= date)
    .sort((a, b) => b.effectiveDate.localeCompare(a.effectiveDate));
  
  // ลองหาราคาเฉพาะคน
  if (workerId) {
    const workerPrice = prices.find(p => p.workerId === workerId);
    if (workerPrice) return Number(workerPrice.priceBaht);
  }
  
  // ใช้ราคากลาง (workerId ว่าง)
  const globalPrice = prices.find(p => !p.workerId);
  return globalPrice ? Number(globalPrice.priceBaht) : null;
}

/**
 * ดึงหมวดหมู่
 */
function svcCategories() {
  return getActiveRecords(SHEET.CATEGORIES)
    .filter(c => c.active !== false && c.active !== 'false')
    .map(c => ({
      id: c.id,
      name: c.name,
      type: c.type,
      group: c.group,
      icon: c.icon,
      sortOrder: Number(c.sortOrder)
    }))
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

/**
 * ดึงรายการล่าสุด (รายรับ + รายจ่าย รวม)
 */
function svcRecent(seasonId, limit) {
  const lim = Number(limit) || 10;
  
  const incomes = getActiveRecords(SHEET.INCOMES)
    .filter(r => r.seasonId === seasonId)
    .map(r => ({
      id: r.id,
      type: 'income',
      date: r.date,
      time: r.time,
      amountSatang: Number(r.netIncomeSatang),
      note: r.note || 'ขายอ้อย',
      imageFileId: r.imageFileId
    }));
  
  const expenses = getActiveRecords(SHEET.EXPENSES)
    .filter(r => r.seasonId === seasonId)
    .map(r => ({
      id: r.id,
      type: 'expense',
      date: r.date,
      categoryId: r.categoryId,
      group: r.group,
      amountSatang: Number(r.amountSatang),
      note: r.note,
      source: r.source,
      imageFileId: r.imageFileId
    }));
  
  return [...incomes, ...expenses]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, lim);
}

/**
 * ตรวจว่าปีการผลิตเปิดอยู่
 */
function requireOpenSeason(seasonId) {
  const found = findById(SHEET.SEASONS, seasonId);
  if (!found) throw new Error('ไม่พบปีการผลิต');
  const season = rowToObject(SHEET.SEASONS, found.data);
  if (season.status === 'closed' || season.status === 'ปิด') {
    throw new Error('ปีการผลิตนี้ปิดแล้ว ไม่สามารถบันทึก/แก้ไข/ลบได้');
  }
  return season;
}
