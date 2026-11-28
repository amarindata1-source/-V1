/**
 * สคริปต์สร้าง placeholder icons แบบ PNG อย่างง่าย
 * ใช้ครั้งเดียวเพื่อให้ manifest ทำงานได้ก่อนเฟส 2
 * 
 * ใช้: node tools/gen-placeholder-icons.mjs
 */

import { writeFileSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { deflateSync } from 'zlib';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');

// CRC32 table
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    if (c & 1) c = 0xedb88320 ^ (c >>> 1);
    else c = c >>> 1;
  }
  crcTable[n] = c;
}

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = crcTable[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function makePNG(width, height, r, g, b) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  const ihdr = Buffer.alloc(25);
  ihdr.writeUInt32BE(13, 0);
  ihdr.write('IHDR', 4);
  ihdr.writeUInt32BE(width, 8);
  ihdr.writeUInt32BE(height, 12);
  ihdr.writeUInt8(8, 16);
  ihdr.writeUInt8(2, 17);
  ihdr.writeUInt8(0, 18);
  ihdr.writeUInt8(0, 19);
  ihdr.writeUInt8(0, 20);
  const ihdrCrc = crc32(ihdr.subarray(4, 21));
  ihdr.writeUInt32BE(ihdrCrc >>> 0, 21);

  const rowBytes = 1 + width * 3;
  const rawData = Buffer.alloc(rowBytes * height);
  for (let y = 0; y < height; y++) {
    const offset = y * rowBytes;
    rawData[offset] = 0;
    for (let x = 0; x < width; x++) {
      const px = offset + 1 + x * 3;
      rawData[px] = r;
      rawData[px + 1] = g;
      rawData[px + 2] = b;
    }
  }

  const compressed = deflateSync(rawData);

  const idatLen = compressed.length;
  const idat = Buffer.alloc(12 + idatLen);
  idat.writeUInt32BE(idatLen, 0);
  idat.write('IDAT', 4);
  compressed.copy(idat, 8);
  const idatCrc = crc32(idat.subarray(4, 8 + idatLen));
  idat.writeUInt32BE(idatCrc >>> 0, 8 + idatLen);

  const iend = Buffer.alloc(12);
  iend.writeUInt32BE(0, 0);
  iend.write('IEND', 4);
  const iendCrc = crc32(iend.subarray(4, 8));
  iend.writeUInt32BE(iendCrc >>> 0, 8);

  return Buffer.concat([signature, ihdr, idat, iend]);
}

async function main() {
  
  const dir = join(ROOT, 'icons', 'set1');
  mkdirSync(dir, { recursive: true });
  
  // สีเขียวใบอ้อย #2e7d32 = 46, 125, 50
  const sizes = [
    ['icon-192.png', 192],
    ['icon-512.png', 512],
    ['maskable-512.png', 512],
    ['apple-touch-180.png', 180],
    ['favicon-32.png', 32]
  ];
  
  for (const [name, size] of sizes) {
    const png = makePNG(size, size, 46, 125, 50);
    writeFileSync(join(dir, name), png);
    console.log(`✅ ${name} (${size}x${size})`);
  }
  
  console.log('\n🎉 Placeholder icons สร้างเสร็จ!');
  console.log('ในเฟส 2 จะแทนที่ด้วยไอคอนจริง');
}

main().catch(err => {
  console.error('❌', err.message);
  process.exit(1);
});
