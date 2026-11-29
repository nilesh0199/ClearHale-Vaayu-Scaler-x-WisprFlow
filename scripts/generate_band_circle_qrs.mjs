import QRCode from 'qrcode';
import sharp from 'sharp';
import fs from 'fs';
import path from 'path';

const TARGET_URL = 'https://clearhale-vercel.vercel.app/';
const LOGO_PNG_PATH = 'D:/Scaler x Wispr Flow hackathon/public/brand/logo.png';
const PUBLIC_BRAND = 'D:/Scaler x Wispr Flow hackathon/public/brand';

const BANDS = [
  { key: 'good', color: '#059669', name: 'Good' },
  { key: 'satisfactory', color: '#0D9488', name: 'Satisfactory' },
  { key: 'moderate', color: '#B45309', name: 'Moderate' },
  { key: 'poor', color: '#EA580C', name: 'Poor' },
  { key: 'very_poor', color: '#E11D48', name: 'Very Poor' },
  { key: 'severe', color: '#DC2626', name: 'Severe' },
];

async function generateBandQRs() {
  console.log('Generating 6 Band QR Codes with Option 1 Circular Logo...');
  const baseLogoBuffer = fs.readFileSync(LOGO_PNG_PATH);

  const qrRaw = QRCode.create(TARGET_URL, { errorCorrectionLevel: 'H' });
  const moduleCount = qrRaw.modules.size;
  const marginModules = 3;
  const totalModules = moduleCount + marginModules * 2;
  const viewBoxSize = 1024;
  const moduleSize = viewBoxSize / totalModules;

  const dotRadius = moduleSize * 0.38;
  const qrCenter = viewBoxSize / 2;
  const circleRadius = viewBoxSize * 0.20;
  const innerLogoSize = circleRadius * 1.45;
  const innerLogoOffset = qrCenter - innerLogoSize / 2;

  for (const band of BANDS) {
    let qrPath = '';
    for (let r = 0; r < moduleCount; r++) {
      for (let c = 0; c < moduleCount; c++) {
        if (qrRaw.modules.get(r, c)) {
          const x = (c + marginModules) * moduleSize;
          const y = (r + marginModules) * moduleSize;
          const w = moduleSize;
          const h = moduleSize;
          const r_val = dotRadius;

          const isFinderTopLeft = r < 7 && c < 7;
          const isFinderTopRight = r < 7 && c >= moduleCount - 7;
          const isFinderBottomLeft = r >= moduleCount - 7 && c < 7;

          if (isFinderTopLeft || isFinderTopRight || isFinderBottomLeft) {
            qrPath += `M ${x} ${y} h ${w} v ${h} h ${-w} Z `;
          } else {
            qrPath += `M ${x + r_val} ${y} h ${w - 2 * r_val} a ${r_val} ${r_val} 0 0 1 ${r_val} ${r_val} v ${h - 2 * r_val} a ${r_val} ${r_val} 0 0 1 ${-r_val} ${r_val} h ${-(w - 2 * r_val)} a ${r_val} ${r_val} 0 0 1 ${-r_val} ${-r_val} v ${-(h - 2 * r_val)} a ${r_val} ${r_val} 0 0 1 ${r_val} ${-r_val} Z `;
          }
        }
      }
    }

    const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${viewBoxSize} ${viewBoxSize}" width="1024" height="1024" fill="none">
      <defs>
        <filter id="center-circle-shadow-${band.key}" x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="0" dy="10" stdDeviation="16" flood-color="#0F172A" flood-opacity="0.18" />
        </filter>
      </defs>

      <!-- Background -->
      <rect width="${viewBoxSize}" height="${viewBoxSize}" rx="48" fill="#FFFFFF" />

      <!-- QR Dots matching band color -->
      <path d="${qrPath}" fill="${band.color}" shape-rendering="crispEdges" />

      <!-- White Halo Circle -->
      <circle cx="${qrCenter}" cy="${qrCenter}" r="${circleRadius + 14}" fill="#FFFFFF" />

      <!-- Center White Circle with Drop Shadow -->
      <circle cx="${qrCenter}" cy="${qrCenter}" r="${circleRadius}" fill="#FFFFFF" filter="url(#center-circle-shadow-${band.key})" />
      
      <!-- Band Color Rim around Circle Badge -->
      <circle cx="${qrCenter}" cy="${qrCenter}" r="${circleRadius}" fill="none" stroke="${band.color}" stroke-width="7" />
      <circle cx="${qrCenter}" cy="${qrCenter}" r="${circleRadius - 6}" fill="none" stroke="#E2E8F0" stroke-width="2.5" />

      <!-- Centered ClearHale Logo -->
      <g transform="translate(${innerLogoOffset}, ${innerLogoOffset})">
        <image href="data:image/png;base64,${baseLogoBuffer.toString('base64')}" x="0" y="0" width="${innerLogoSize}" height="${innerLogoSize}" />
      </g>
    </svg>
    `;

    const outPath = path.join(PUBLIC_BRAND, `qr-band-${band.key}.png`);
    await sharp(Buffer.from(svg)).png().toFile(outPath);
    console.log(`Generated: qr-band-${band.key}.png (${band.color})`);
  }

  // Also update default qr-code.png with band-satisfactory (teal)
  const defaultQrPath = path.join(PUBLIC_BRAND, 'qr-code.png');
  fs.copyFileSync(path.join(PUBLIC_BRAND, 'qr-band-satisfactory.png'), defaultQrPath);
  console.log('Updated default qr-code.png to Option 1 Circular QR.');
}

generateBandQRs().catch(console.error);
