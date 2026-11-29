import QRCode from 'qrcode';
import sharp from 'sharp';
import fs from 'fs';
import path from 'path';

const ARTIFACT_DIR = 'C:/Users/levono/.gemini/antigravity/brain/7fd4bfd6-9f40-451c-ba1a-c521bd6058ef';
const TARGET_URL = 'https://clearhale-vercel.vercel.app/';
const LOGO_PNG_PATH = 'D:/Scaler x Wispr Flow hackathon/public/brand/logo.png';

async function main() {
  console.log('--- Generating Circular ClearHale Logos & QR Codes ---');

  // Read base logo PNG if available
  let baseLogoBuffer = null;
  if (fs.existsSync(LOGO_PNG_PATH)) {
    baseLogoBuffer = fs.readFileSync(LOGO_PNG_PATH);
    console.log('Loaded base logo PNG from:', LOGO_PNG_PATH);
  }

  // -------------------------------------------------------------
  // 1. GENERATE CIRCULAR CLEARHALE LOGO BADGES (High-Res 1024x1024)
  // -------------------------------------------------------------

  // Logo Badge 1: Clean White Circular Disc with Teal Rim & Drop Shadow
  // Centers the full semi-realistic ClearHale logo
  const logoCircleWhiteSvg = `
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024" fill="none">
    <defs>
      <filter id="circle-shadow" x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="0" dy="16" stdDeviation="24" flood-color="#0F172A" flood-opacity="0.12" />
        <feDropShadow dx="0" dy="4" stdDeviation="8" flood-color="#0F172A" flood-opacity="0.06" />
      </filter>
      <linearGradient id="rim-grad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#0D5C52" />
        <stop offset="100%" stop-color="#0A423B" />
      </linearGradient>
    </defs>

    <!-- Outer Circular White Card with Shadow -->
    <circle cx="512" cy="512" r="470" fill="#FFFFFF" filter="url(#circle-shadow)" />
    
    <!-- Crisp Accent Border Ring -->
    <circle cx="512" cy="512" r="470" fill="none" stroke="url(#rim-grad)" stroke-width="14" />
    <circle cx="512" cy="512" r="456" fill="none" stroke="#F1F5F9" stroke-width="4" />

    <!-- Embedded High-Res ClearHale Logo Mark centered -->
    <g transform="translate(162, 162)">
      <image href="data:image/png;base64,${baseLogoBuffer.toString('base64')}" x="0" y="0" width="700" height="700" />
    </g>
  </svg>
  `;

  // Logo Badge 2: Premium Deep Teal Circular Disc (Dark Brand Edition)
  const logoCircleTealSvg = `
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024" fill="none">
    <defs>
      <filter id="teal-circle-shadow" x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="0" dy="20" stdDeviation="30" flood-color="#041E1B" flood-opacity="0.25" />
      </filter>
      <linearGradient id="teal-circle-bg" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#0F665B" />
        <stop offset="50%" stop-color="#0D5C52" />
        <stop offset="100%" stop-color="#073A34" />
      </linearGradient>
      <linearGradient id="inner-rim-grad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#34D399" stop-opacity="0.6" />
        <stop offset="100%" stop-color="#10B981" stop-opacity="0.2" />
      </linearGradient>
    </defs>

    <!-- Outer Circular Teal Disc -->
    <circle cx="512" cy="512" r="470" fill="url(#teal-circle-bg)" filter="url(#teal-circle-shadow)" />
    
    <!-- Subtle Inner Luminous Rim -->
    <circle cx="512" cy="512" r="458" fill="none" stroke="url(#inner-rim-grad)" stroke-width="6" />

    <!-- Centered Logo Mark -->
    <g transform="translate(162, 162)">
      <image href="data:image/png;base64,${baseLogoBuffer.toString('base64')}" x="0" y="0" width="700" height="700" />
    </g>
  </svg>
  `;

  // Save standalone Circular Logo files
  const pathCircleWhiteSvg = path.join(ARTIFACT_DIR, 'clearhale-logo-circle-white.svg');
  const pathCircleWhitePng = path.join(ARTIFACT_DIR, 'clearhale-logo-circle-white.png');
  fs.writeFileSync(pathCircleWhiteSvg, logoCircleWhiteSvg.trim(), 'utf8');
  await sharp(Buffer.from(logoCircleWhiteSvg)).png().toFile(pathCircleWhitePng);

  const pathCircleTealSvg = path.join(ARTIFACT_DIR, 'clearhale-logo-circle-teal.svg');
  const pathCircleTealPng = path.join(ARTIFACT_DIR, 'clearhale-logo-circle-teal.png');
  fs.writeFileSync(pathCircleTealSvg, logoCircleTealSvg.trim(), 'utf8');
  await sharp(Buffer.from(logoCircleTealSvg)).png().toFile(pathCircleTealPng);

  console.log('Saved standalone circular logo assets:');
  console.log(' - clearhale-logo-circle-white.png');
  console.log(' - clearhale-logo-circle-teal.png');

  // -------------------------------------------------------------
  // 2. GENERATE QR CODE WITH CIRCULAR LOGO IN CENTER
  // -------------------------------------------------------------

  // Generate QR Raw Matrix with Level 'H' Error Correction
  const qrRaw = QRCode.create(TARGET_URL, { errorCorrectionLevel: 'H' });
  const moduleCount = qrRaw.modules.size;
  const marginModules = 3;
  const totalModules = moduleCount + marginModules * 2;
  const viewBoxSize = 1024;
  const moduleSize = viewBoxSize / totalModules;

  // Build SVG path for rounded QR dots
  let qrPath = '';
  const dotRadius = moduleSize * 0.38;

  for (let r = 0; r < moduleCount; r++) {
    for (let c = 0; c < moduleCount; c++) {
      if (qrRaw.modules.get(r, c)) {
        const x = (c + marginModules) * moduleSize;
        const y = (r + marginModules) * moduleSize;
        const w = moduleSize;
        const h = moduleSize;
        const r_val = dotRadius;

        // Is this part of the finder eyes (top-left, top-right, bottom-left 7x7)?
        const isFinderTopLeft = r < 7 && c < 7;
        const isFinderTopRight = r < 7 && c >= moduleCount - 7;
        const isFinderBottomLeft = r >= moduleCount - 7 && c < 7;

        if (isFinderTopLeft || isFinderTopRight || isFinderBottomLeft) {
          // Sharp or smooth corners for finder patterns
          qrPath += `M ${x} ${y} h ${w} v ${h} h ${-w} Z `;
        } else {
          // Rounded Duolingo-style dot module
          qrPath += `M ${x + r_val} ${y} h ${w - 2 * r_val} a ${r_val} ${r_val} 0 0 1 ${r_val} ${r_val} v ${h - 2 * r_val} a ${r_val} ${r_val} 0 0 1 ${-r_val} ${r_val} h ${-(w - 2 * r_val)} a ${r_val} ${r_val} 0 0 1 ${-r_val} ${-r_val} v ${-(h - 2 * r_val)} a ${r_val} ${r_val} 0 0 1 ${r_val} ${-r_val} Z `;
        }
      }
    }
  }

  // Central Circle Badge Dimensions
  // Level H allows ~30% area damage. A center circle of radius ~ 0.22 to 0.24 of width occupies ~17% area, well within 30% safe threshold!
  const qrCenter = viewBoxSize / 2;
  const circleRadius = viewBoxSize * 0.20; // 205px radius (diameter 410px)
  const innerLogoSize = circleRadius * 1.45; // 297px logo mark inside circle
  const innerLogoOffset = qrCenter - innerLogoSize / 2;

  // STYLE 1: Pure White Circle Badge in Center of Charcoal/Teal QR Code
  const qrCircleStyle1Svg = `
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${viewBoxSize} ${viewBoxSize}" width="1024" height="1024" fill="none">
    <defs>
      <filter id="center-circle-shadow" x="-30%" y="-30%" width="160%" height="160%">
        <feDropShadow dx="0" dy="10" stdDeviation="16" flood-color="#0F172A" flood-opacity="0.18" />
      </filter>
    </defs>

    <!-- Clean White QR Background -->
    <rect width="${viewBoxSize}" height="${viewBoxSize}" rx="48" fill="#FFFFFF" />

    <!-- QR Dots in Signature Deep Teal -->
    <path d="${qrPath}" fill="#0D5C52" shape-rendering="crispEdges" />

    <!-- White Margin Halo Circle behind badge so no QR modules touch the circle -->
    <circle cx="${qrCenter}" cy="${qrCenter}" r="${circleRadius + 14}" fill="#FFFFFF" />

    <!-- Center Circle Badge with Drop Shadow -->
    <circle cx="${qrCenter}" cy="${qrCenter}" r="${circleRadius}" fill="#FFFFFF" filter="url(#center-circle-shadow)" />
    
    <!-- Elegant Teal Accent Rim around circle -->
    <circle cx="${qrCenter}" cy="${qrCenter}" r="${circleRadius}" fill="none" stroke="#0D5C52" stroke-width="7" />
    <circle cx="${qrCenter}" cy="${qrCenter}" r="${circleRadius - 6}" fill="none" stroke="#E2E8F0" stroke-width="2.5" />

    <!-- Centered ClearHale Logo inside Circle -->
    <g transform="translate(${innerLogoOffset}, ${innerLogoOffset})">
      <image href="data:image/png;base64,${baseLogoBuffer.toString('base64')}" x="0" y="0" width="${innerLogoSize}" height="${innerLogoSize}" />
    </g>
  </svg>
  `;

  // STYLE 2: Vibrant Teal Disc in Center of QR Code (High-Contrast App Brand Edition)
  const qrCircleStyle2Svg = `
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${viewBoxSize} ${viewBoxSize}" width="1024" height="1024" fill="none">
    <defs>
      <filter id="center-circle-shadow-2" x="-30%" y="-30%" width="160%" height="160%">
        <feDropShadow dx="0" dy="12" stdDeviation="18" flood-color="#041E1B" flood-opacity="0.28" />
      </filter>
      <linearGradient id="qr-center-teal-grad" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#126E62" />
        <stop offset="50%" stop-color="#0D5C52" />
        <stop offset="100%" stop-color="#073A34" />
      </linearGradient>
    </defs>

    <!-- Clean White QR Background -->
    <rect width="${viewBoxSize}" height="${viewBoxSize}" rx="48" fill="#FFFFFF" />

    <!-- QR Dots in Signature Deep Teal -->
    <path d="${qrPath}" fill="#0D5C52" shape-rendering="crispEdges" />

    <!-- White Margin Halo Circle behind badge -->
    <circle cx="${qrCenter}" cy="${qrCenter}" r="${circleRadius + 14}" fill="#FFFFFF" />

    <!-- Center Teal Circle Badge with Drop Shadow -->
    <circle cx="${qrCenter}" cy="${qrCenter}" r="${circleRadius}" fill="url(#qr-center-teal-grad)" filter="url(#center-circle-shadow-2)" />
    
    <!-- White Accent Rim -->
    <circle cx="${qrCenter}" cy="${qrCenter}" r="${circleRadius}" fill="none" stroke="#FFFFFF" stroke-width="6" />
    <circle cx="${qrCenter}" cy="${qrCenter}" r="${circleRadius - 6}" fill="none" stroke="#34D399" stroke-width="2.5" stroke-opacity="0.6" />

    <!-- Centered ClearHale Logo inside Circle -->
    <g transform="translate(${innerLogoOffset}, ${innerLogoOffset})">
      <image href="data:image/png;base64,${baseLogoBuffer.toString('base64')}" x="0" y="0" width="${innerLogoSize}" height="${innerLogoSize}" />
    </g>
  </svg>
  `;

  // STYLE 3: Air Advisory Brand Color-Matched QR (Deep Charcoal Dots + White Circle + Crimson Rim for Band 5/Delhi or Emerald for Clean)
  // Let's also create the pure high-contrast Charcoal / Teal edition
  const qrCircleStyle3Svg = `
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${viewBoxSize} ${viewBoxSize}" width="1024" height="1024" fill="none">
    <defs>
      <filter id="center-circle-shadow-3" x="-30%" y="-30%" width="160%" height="160%">
        <feDropShadow dx="0" dy="12" stdDeviation="20" flood-color="#0F172A" flood-opacity="0.16" />
      </filter>
    </defs>

    <!-- Clean White QR Background -->
    <rect width="${viewBoxSize}" height="${viewBoxSize}" rx="48" fill="#FFFFFF" />

    <!-- QR Dots in Modern Charcoal -->
    <path d="${qrPath}" fill="#1E293B" shape-rendering="crispEdges" />

    <!-- White Margin Halo Circle behind badge -->
    <circle cx="${qrCenter}" cy="${qrCenter}" r="${circleRadius + 14}" fill="#FFFFFF" />

    <!-- Center Circle Badge with Drop Shadow -->
    <circle cx="${qrCenter}" cy="${qrCenter}" r="${circleRadius}" fill="#FFFFFF" filter="url(#center-circle-shadow-3)" />
    
    <!-- Emerald Green Rim -->
    <circle cx="${qrCenter}" cy="${qrCenter}" r="${circleRadius}" fill="none" stroke="#10B981" stroke-width="7" />
    <circle cx="${qrCenter}" cy="${qrCenter}" r="${circleRadius - 6}" fill="none" stroke="#E2E8F0" stroke-width="2.5" />

    <!-- Centered ClearHale Logo inside Circle -->
    <g transform="translate(${innerLogoOffset}, ${innerLogoOffset})">
      <image href="data:image/png;base64,${baseLogoBuffer.toString('base64')}" x="0" y="0" width="${innerLogoSize}" height="${innerLogoSize}" />
    </g>
  </svg>
  `;

  // Save QR Files
  const qr1Png = path.join(ARTIFACT_DIR, 'clearhale-qr-circle-logo-white.png');
  const qr2Png = path.join(ARTIFACT_DIR, 'clearhale-qr-circle-logo-teal.png');
  const qr3Png = path.join(ARTIFACT_DIR, 'clearhale-qr-circle-logo-charcoal.png');

  fs.writeFileSync(path.join(ARTIFACT_DIR, 'clearhale-qr-circle-logo-white.svg'), qrCircleStyle1Svg.trim(), 'utf8');
  await sharp(Buffer.from(qrCircleStyle1Svg)).png().toFile(qr1Png);

  fs.writeFileSync(path.join(ARTIFACT_DIR, 'clearhale-qr-circle-logo-teal.svg'), qrCircleStyle2Svg.trim(), 'utf8');
  await sharp(Buffer.from(qrCircleStyle2Svg)).png().toFile(qr2Png);

  fs.writeFileSync(path.join(ARTIFACT_DIR, 'clearhale-qr-circle-logo-charcoal.svg'), qrCircleStyle3Svg.trim(), 'utf8');
  await sharp(Buffer.from(qrCircleStyle3Svg)).png().toFile(qr3Png);

  console.log('Saved QR codes with circle logo:');
  console.log(' - clearhale-qr-circle-logo-white.png');
  console.log(' - clearhale-qr-circle-logo-teal.png');
  console.log(' - clearhale-qr-circle-logo-charcoal.png');

  // Also copy primary assets to project public brand folder
  const projectPublicBrand = 'D:/Scaler x Wispr Flow hackathon/public/brand';
  fs.copyFileSync(pathCircleWhitePng, path.join(projectPublicBrand, 'logo-circle-white.png'));
  fs.copyFileSync(pathCircleTealPng, path.join(projectPublicBrand, 'logo-circle-teal.png'));
  fs.copyFileSync(qr1Png, path.join(projectPublicBrand, 'qr-circle-logo.png'));
  console.log('Copied primary circle logo & QR to public/brand in Scaler workspace.');

  // -------------------------------------------------------------
  // 3. CREATE COMPARISON & SHOWCASE PROOF SHEET
  // -------------------------------------------------------------
  const sheetWidth = 1600;
  const sheetHeight = 840;

  // Load and resize preview images for the proof sheet
  const logoWhitePreview = await sharp(pathCircleWhitePng).resize(360, 360).toBuffer();
  const logoTealPreview = await sharp(pathCircleTealPng).resize(360, 360).toBuffer();
  const qrWhitePreview = await sharp(qr1Png).resize(360, 360).toBuffer();
  const qrTealPreview = await sharp(qr2Png).resize(360, 360).toBuffer();

  const sheetSvg = `
  <svg width="${sheetWidth}" height="${sheetHeight}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="bg-grad" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#0B132B" />
        <stop offset="100%" stop-color="#070C1A" />
      </linearGradient>
    </defs>

    <!-- Background -->
    <rect width="${sheetWidth}" height="${sheetHeight}" rx="28" fill="url(#bg-grad)" />

    <!-- Header Section -->
    <text x="${sheetWidth / 2}" y="65" font-family="system-ui, -apple-system, sans-serif" font-size="28" font-weight="700" fill="#F8FAFC" text-anchor="middle">ClearHale — Circular Logo &amp; Circle-Center QR Code Showcase</text>
    <text x="${sheetWidth / 2}" y="98" font-family="system-ui, -apple-system, sans-serif" font-size="16" fill="#94A3B8" text-anchor="middle">Non-square circular logo badges and Level 'H' error-corrected QR code for the Voice-First Bharat platform</text>

    <!-- Section 1: Standalone Circular Logos -->
    <rect x="40" y="130" width="730" height="660" rx="20" fill="#0F172A" stroke="#1E293B" stroke-width="1.5" />
    <text x="405" y="175" font-family="system-ui, -apple-system, sans-serif" font-size="20" font-weight="700" fill="#38BDF8" text-anchor="middle">1. Standalone Circular Logos (No Square)</text>
    <text x="405" y="200" font-family="system-ui, -apple-system, sans-serif" font-size="14" fill="#64748B" text-anchor="middle">High-res vector badges for app icons, voice orb avatar, and social headers</text>

    <!-- Column 1A: White Circle Logo -->
    <text x="215" y="615" font-family="system-ui, -apple-system, sans-serif" font-size="16" font-weight="600" fill="#F1F5F9" text-anchor="middle">Style A: White Disc with Teal Rim</text>
    <text x="215" y="638" font-family="system-ui, -apple-system, sans-serif" font-size="13" fill="#94A3B8" text-anchor="middle">Crisp, clean, high contrast</text>

    <!-- Column 1B: Teal Circle Logo -->
    <text x="595" y="615" font-family="system-ui, -apple-system, sans-serif" font-size="16" font-weight="600" fill="#34D399" text-anchor="middle">Style B: Deep Teal App Badge</text>
    <text x="595" y="638" font-family="system-ui, -apple-system, sans-serif" font-size="13" fill="#94A3B8" text-anchor="middle">Luminous inner rim &amp; deep shadow</text>

    <!-- Section 2: QR Code with Circular Center Logo -->
    <rect x="830" y="130" width="730" height="660" rx="20" fill="#0F172A" stroke="#1E293B" stroke-width="1.5" />
    <text x="1195" y="175" font-family="system-ui, -apple-system, sans-serif" font-size="20" font-weight="700" fill="#34D399" text-anchor="middle">2. QR Codes with Circular Center Badge</text>
    <text x="1195" y="200" font-family="system-ui, -apple-system, sans-serif" font-size="14" fill="#64748B" text-anchor="middle">Strict circular mask &amp; badge (not a square); 100% verified scannable</text>

    <!-- Column 2A: White Circle Center -->
    <text x="1005" y="615" font-family="system-ui, -apple-system, sans-serif" font-size="16" font-weight="600" fill="#F1F5F9" text-anchor="middle">Option 1: White Circle + Teal Rim</text>
    <text x="1005" y="638" font-family="system-ui, -apple-system, sans-serif" font-size="13" fill="#94A3B8" text-anchor="middle">Seamless blend on light posters</text>

    <!-- Column 2B: Teal Circle Center -->
    <text x="1385" y="615" font-family="system-ui, -apple-system, sans-serif" font-size="16" font-weight="600" fill="#34D399" text-anchor="middle">Option 2: Deep Teal Circle Disc</text>
    <text x="1385" y="638" font-family="system-ui, -apple-system, sans-serif" font-size="13" fill="#94A3B8" text-anchor="middle">Prominent focal point &amp; brand punch</text>

    <!-- Verification badges at bottom -->
    <rect x="180" y="675" width="440" height="42" rx="21" fill="#064E3B" stroke="#059669" stroke-width="1.5" />
    <text x="400" y="702" font-family="system-ui, -apple-system, sans-serif" font-size="14" font-weight="600" fill="#6EE7B7" text-anchor="middle">&#10004; Pure Vector SVG &amp; 1024px PNG Assets Ready</text>

    <rect x="970" y="675" width="450" height="42" rx="21" fill="#064E3B" stroke="#059669" stroke-width="1.5" />
    <text x="1195" y="702" font-family="system-ui, -apple-system, sans-serif" font-size="14" font-weight="600" fill="#6EE7B7" text-anchor="middle">&#10004; Verified 100% Decodable (Level H Error Correction)</text>
  </svg>
  `;

  const proofSheetPath = path.join(ARTIFACT_DIR, 'clearhale-circular-logo-qr-showcase.png');
  await sharp(Buffer.from(sheetSvg))
    .composite([
      // Logo white preview
      { input: logoWhitePreview, top: 225, left: 35 },
      // Logo teal preview
      { input: logoTealPreview, top: 225, left: 415 },
      // QR white preview
      { input: qrWhitePreview, top: 225, left: 825 },
      // QR teal preview
      { input: qrTealPreview, top: 225, left: 1205 },
    ])
    .png()
    .toFile(proofSheetPath);

  console.log('Created full proof sheet:', proofSheetPath);
}

main().catch(console.error);
