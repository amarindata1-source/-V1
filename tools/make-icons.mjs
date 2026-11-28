/**
 * tools/make-icons.mjs
 * สร้างไอคอนจาก SVG ต้นฉบับ
 * 
 * ใช้: node tools/make-icons.mjs <setNumber> <inputSvg>
 * เช่น: node tools/make-icons.mjs 1 icons/set1/original.svg
 * 
 * ต้อง: npm install sharp
 * 
 * สร้างไฟล์:
 *   icons/setN/icon-192.png
 *   icons/setN/icon-512.png
 *   icons/setN/maskable-512.png (เว้น safe zone 20%)
 *   icons/setN/apple-touch-180.png
 *   icons/setN/favicon-32.png
 *   manifest/manifest-setN.json
 */

import sharp from 'sharp';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');

const SIZES = [
  { name: 'icon-192.png',       size: 192, maskable: false },
  { name: 'icon-512.png',       size: 512, maskable: false },
  { name: 'maskable-512.png',   size: 512, maskable: true },
  { name: 'apple-touch-180.png', size: 180, maskable: false },
  { name: 'favicon-32.png',     size: 32,  maskable: false }
];

// ===== Theme colors ต่อชุด =====
const THEME_COLORS = {
  1: '#2e7d32',
  2: '#1b5e20',
  3: '#f9a825',
  4: '#e65100',
  5: '#4e342e',
  6: '#ff8f00',
  7: '#1565c0',
  8: '#2e7d32'
};

async function main() {
  const setNum = process.argv[2];
  const inputPath = process.argv[3];
  
  if (!setNum || !inputPath) {
    console.log('ใช้: node tools/make-icons.mjs <setNumber> <inputSvg>');
    console.log('เช่น: node tools/make-icons.mjs 1 icons/set1/original.svg');
    process.exit(1);
  }
  
  const outputDir = join(ROOT, 'icons', `set${setNum}`);
  mkdirSync(outputDir, { recursive: true });
  
  const svgBuffer = readFileSync(inputPath);
  
  for (const { name, size, maskable } of SIZES) {
    const outputPath = join(outputDir, name);
    
    if (maskable) {
      // Maskable: ย่อรูป 60% ใส่กลาง พื้นหลังสี (เว้น safe zone 20% รอบๆ)
      const innerSize = Math.round(size * 0.6);
      const padding = Math.round((size - innerSize) / 2);
      
      const inner = await sharp(svgBuffer)
        .resize(innerSize, innerSize, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .png()
        .toBuffer();
      
      await sharp({
        create: {
          width: size,
          height: size,
          channels: 4,
          background: { r: 46, g: 125, b: 50, alpha: 255 } // #2e7d32
        }
      })
        .composite([{ input: inner, left: padding, top: padding }])
        .png()
        .toFile(outputPath);
    } else {
      await sharp(svgBuffer)
        .resize(size, size, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .png()
        .toFile(outputPath);
    }
    
    console.log(`✅ ${name} (${size}x${size})`);
  }
  
  // สร้าง manifest
  const themeColor = THEME_COLORS[setNum] || '#2e7d32';
  const manifest = {
    name: 'บัญชีไร่อ้อย',
    short_name: 'ไร่อ้อย',
    description: 'ระบบจัดการรายรับรายจ่ายไร่อ้อย',
    lang: 'th',
    start_url: './?source=pwa',
    scope: './',
    display: 'standalone',
    orientation: 'portrait',
    theme_color: themeColor,
    background_color: '#f5f5f5',
    icons: [
      { src: `../icons/set${setNum}/icon-192.png`, sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: `../icons/set${setNum}/icon-512.png`, sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: `../icons/set${setNum}/maskable-512.png`, sizes: '512x512', type: 'image/png', purpose: 'maskable' }
    ]
  };
  
  const manifestPath = join(ROOT, 'manifest', `manifest-set${setNum}.json`);
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf-8');
  console.log(`✅ manifest-set${setNum}.json`);
  
  console.log(`\n🎉 ชุดที่ ${setNum} สร้างเสร็จ! theme_color: ${themeColor}`);
}

main().catch(err => {
  console.error('❌ Error:', err.message);
  process.exit(1);
});
