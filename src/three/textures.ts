import * as THREE from 'three';
import { DAY_NAMES, ROW_TIME_LABELS, COL_SLOT_LABELS } from '../data/prototypeData';
import { PhoneStatus } from '../types/game';

/** Configure sharp anisotropic sRGB texture for crisp grazing-angle readability */
function finalizeColorTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

/** Warm scratched teak hostel tabletop texture + faint chai-cup ring stain */
export function createDeskWoodTexture(anisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const w = 1024;
  const h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#6E4F37';
  ctx.fillRect(0, 0, w, h);

  // Subtle plank bands
  const planks = 6;
  const ph = h / planks;
  for (let p = 0; p < planks; p++) {
    const shade = (p % 2 === 0 ? 1 : -1) * 6 + ((p * 17) % 9) - 4;
    ctx.fillStyle = `rgb(${112 + shade}, ${80 + Math.round(shade * 0.7)}, ${56 + Math.round(shade * 0.5)})`;
    ctx.fillRect(0, p * ph, w, ph);

    // Fine wood grain fibers
    for (let i = 0; i < 65; i++) {
      const y = p * ph + Math.random() * ph;
      ctx.strokeStyle =
        Math.random() > 0.5 ? 'rgba(42, 24, 12, 0.16)' : 'rgba(205, 162, 114, 0.08)';
      ctx.lineWidth = 0.8 + Math.random() * 1.4;
      ctx.beginPath();
      ctx.moveTo(0, y);
      const wave = (Math.random() - 0.5) * 6;
      ctx.bezierCurveTo(w * 0.3, y + wave, w * 0.65, y - wave, w, y + wave * 0.4);
      ctx.stroke();
    }

    // Plank seam
    ctx.fillStyle = 'rgba(28, 16, 8, 0.45)';
    ctx.fillRect(0, p * ph, w, 2);
  }

  // Subtle afternoon scratches & wear
  ctx.strokeStyle = 'rgba(220, 185, 140, 0.09)';
  ctx.lineWidth = 0.8;
  for (let i = 0; i < 40; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (Math.random() - 0.5) * 60, y + (Math.random() - 0.5) * 10);
    ctx.stroke();
  }

  // Authentic circular chai-cup stain on lower-right wood
  ctx.save();
  ctx.translate(w * 0.79, h * 0.64);
  ctx.strokeStyle = 'rgba(42, 22, 10, 0.28)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 32, 0.2, Math.PI * 1.9);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(42, 22, 10, 0.14)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(2, -1, 29, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Bump canvas (grayscale linear)
  const b = document.createElement('canvas');
  b.width = 512;
  b.height = 256;
  const bctx = b.getContext('2d')!;
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 512, 256);
  for (let p = 0; p < planks; p++) {
    bctx.fillStyle = '#383838';
    bctx.fillRect(0, (p * 256) / planks, 512, 2);
  }
  for (let i = 0; i < 180; i++) {
    bctx.strokeStyle = Math.random() > 0.5 ? '#969696' : '#6a6a6a';
    bctx.lineWidth = 1;
    const y = Math.random() * 256;
    bctx.beginPath();
    bctx.moveTo(0, y);
    bctx.lineTo(512, y + (Math.random() - 0.5) * 3);
    bctx.stroke();
  }
  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.anisotropy = Math.min(4, anisotropy);

  return {
    map: finalizeColorTexture(c, anisotropy),
    bumpMap,
  };
}

/** Sun-warmed limewashed hostel wall with subtle plaster grain & skirting shade */
export function createWallTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#DFCFAF');
  grad.addColorStop(0.65, '#CEBB98');
  grad.addColorStop(1, '#A99473');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle plaster speckles
  for (let i = 0; i < 1600; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    ctx.fillStyle =
      Math.random() > 0.5 ? 'rgba(255,248,232,0.06)' : 'rgba(62,48,32,0.05)';
    ctx.fillRect(x, y, 2 + Math.random() * 4, 2 + Math.random() * 4);
  }

  // Painted hostel wainscoting dado stripe
  ctx.fillStyle = 'rgba(72, 96, 108, 0.22)';
  ctx.fillRect(0, 360, 512, 152);
  ctx.fillStyle = 'rgba(36, 59, 98, 0.24)';
  ctx.fillRect(0, 358, 512, 4);

  return finalizeColorTexture(c, anisotropy);
}

/** Corkboard surface texture */
export function createCorkTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 192;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#A8794B';
  ctx.fillRect(0, 0, 256, 192);
  for (let i = 0; i < 1400; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 192;
    ctx.fillStyle =
      Math.random() > 0.45 ? 'rgba(78, 48, 22, 0.34)' : 'rgba(220, 178, 126, 0.26)';
    ctx.fillRect(x, y, 1 + Math.random() * 3, 1 + Math.random() * 2);
  }
  return finalizeColorTexture(c, anisotropy);
}

/** Spiral Notebook closed cover texture ("KAL") */
export function createNotebookCoverTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 640;
  const ctx = c.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 512, 640);
  grad.addColorStop(0, '#FAF0DC');
  grad.addColorStop(0.55, '#F2D6AA');
  grad.addColorStop(1, '#E0BC88');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 640);

  // Fine paper speckle
  for (let i = 0; i < 1800; i++) {
    ctx.fillStyle =
      Math.random() > 0.5 ? 'rgba(121,91,67,0.06)' : 'rgba(255,252,244,0.12)';
    ctx.fillRect(Math.random() * 512, Math.random() * 640, 2, 2);
  }

  // Navy cloth binding edge
  ctx.fillStyle = '#243B62';
  ctx.fillRect(0, 0, 48, 640);
  ctx.strokeStyle = 'rgba(244,216,174,0.45)';
  ctx.setLineDash([6, 6]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(40, 24);
  ctx.lineTo(40, 616);
  ctx.stroke();
  ctx.setLineDash([]);

  // Punched spiral holes
  for (let i = 0; i < 10; i++) {
    const y = 58 + i * 58;
    ctx.fillStyle = '#4A3423';
    ctx.beginPath();
    ctx.arc(68, y, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle top rule
  ctx.strokeStyle = 'rgba(36,59,98,0.22)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(100, 96);
  ctx.lineTo(458, 96);
  ctx.stroke();

  ctx.fillStyle = 'rgba(36,59,98,0.68)';
  ctx.font = '600 18px "IBM Plex Mono", monospace';
  ctx.fillText('HOSTEL DESK · VOL. I', 100, 82);
  ctx.textAlign = 'right';
  ctx.fillText('₹500 / 7D', 458, 82);

  // Decorative diamond accent
  ctx.textAlign = 'center';
  ctx.strokeStyle = 'rgba(36,59,98,0.32)';
  ctx.beginPath();
  ctx.moveTo(196, 224);
  ctx.lineTo(260, 224);
  ctx.moveTo(298, 224);
  ctx.lineTo(362, 224);
  ctx.stroke();
  ctx.save();
  ctx.translate(279, 224);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = '#E65B62';
  ctx.fillRect(-7, -7, 14, 14);
  ctx.restore();

  // Main title wordmark
  ctx.fillStyle = '#243B62';
  ctx.font = 'bold 124px Fraunces, Georgia, serif';
  ctx.fillText('KAL', 279, 344);

  ctx.font = 'italic 27px Fraunces, Georgia, serif';
  ctx.fillStyle = 'rgba(36,59,98,0.86)';
  ctx.fillText('Kal was yesterday.', 279, 404);
  ctx.fillText('Kal is tomorrow.', 279, 438);

  ctx.fillStyle = 'rgba(36,59,98,0.58)';
  ctx.font = '500 17px "IBM Plex Mono", monospace';
  ctx.fillText('7 DAYS · ₹500 · ROOM 203', 279, 514);

  return finalizeColorTexture(c, anisotropy);
}

/** Ruled inside page texture for the open notebook */
export function drawNotebookPageCanvas(
  canvas: HTMLCanvasElement,
  day: number
): void {
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;
  const padded = String(day).padStart(2, '0');
  const dayName = DAY_NAMES[(day - 1) % DAY_NAMES.length] ?? 'Monday';

  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#FCF5E5');
  grad.addColorStop(1, '#F2E0BD');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Horizontal blue ruled lines
  ctx.strokeStyle = 'rgba(36, 59, 98, 0.1)';
  ctx.lineWidth = 1.4;
  for (let y = 78; y < h - 30; y += 28) {
    ctx.beginPath();
    ctx.moveTo(22, y);
    ctx.lineTo(w - 22, y);
    ctx.stroke();
  }

  // Classic coral left margin line
  ctx.strokeStyle = 'rgba(230, 91, 98, 0.36)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(74, 0);
  ctx.lineTo(74, h);
  ctx.stroke();

  // Header
  ctx.fillStyle = '#243B62';
  ctx.font = 'bold 42px Fraunces, Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Day ${padded}`, 92, 66);

  ctx.fillStyle = 'rgba(36, 59, 98, 0.65)';
  ctx.font = 'italic 26px Fraunces, Georgia, serif';
  ctx.fillText(dayName, 240, 64);

  // Subtle 4x4 grid background ink registration
  const gx = 104;
  const gy = 132;
  const gw = 368;
  const gh = 368;
  const cellW = gw / 4;
  const cellH = gh / 4;

  ctx.fillStyle = 'rgba(36, 59, 98, 0.56)';
  ctx.font = '600 17px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  COL_SLOT_LABELS.forEach((lbl, i) => {
    ctx.fillText(lbl, gx + cellW * (i + 0.5), gy - 14);
  });

  ctx.textAlign = 'right';
  ctx.font = '600 15px "IBM Plex Mono", monospace';
  ROW_TIME_LABELS.forEach((t, i) => {
    ctx.fillText(t, gx - 12, gy + cellH * (i + 0.5) + 5);
  });

  for (let r = 0; r < 4; r++) {
    for (let col = 0; col < 4; col++) {
      ctx.strokeStyle = 'rgba(36, 59, 98, 0.28)';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(gx + col * cellW + 4, gy + r * cellH + 4, cellW - 8, cellH - 8);
    }
  }

  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(36, 59, 98, 0.58)';
  ctx.font = 'italic 20px Fraunces, Georgia, serif';
  ctx.fillText('Goal: 65% prep & fee stamped by Sat', 92, h - 38);
}

/** Realistic stylized Indian Rupee note texture for inside the 3D leather wallet */
export function createRupeeNoteTexture(
  value: 500 | 100 | 50 | 20 | 10,
  anisotropy: number
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;

  const palette: Record<number, { a: string; b: string; ink: string }> = {
    500: { a: '#CFD0BE', b: '#A8AD96', ink: '#2B3529' },
    100: { a: '#CFC4DF', b: '#A797C2', ink: '#32254D' },
    50: { a: '#F0D194', b: '#D3AB60', ink: '#4A310B' },
    20: { a: '#C8DAB1', b: '#9FB682', ink: '#2E401F' },
    10: { a: '#E0C0A4', b: '#BF9574', ink: '#4A2C16' },
  };
  const pal = palette[value];
  const g = ctx.createLinearGradient(0, 0, 256, 128);
  g.addColorStop(0, pal.a);
  g.addColorStop(1, pal.b);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 128);

  // Guilloche rings & border
  ctx.strokeStyle = pal.ink;
  ctx.globalAlpha = 0.25;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(8, 8, 240, 112);
  ctx.beginPath();
  ctx.arc(64, 64, 34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(64, 64, 24, 0, Math.PI * 2);
  ctx.stroke();

  // Security strip
  ctx.fillStyle = pal.ink;
  ctx.fillRect(160, 0, 4, 128);
  ctx.globalAlpha = 1;

  // Crisp numeral
  ctx.fillStyle = pal.ink;
  ctx.font = 'bold 42px "IBM Plex Mono", monospace';
  ctx.textAlign = 'right';
  ctx.fillText(`₹${value}`, 236, 56);
  ctx.font = '600 13px "IBM Plex Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText('INR · HOSTEL', 20, 30);

  return finalizeColorTexture(c, anisotropy);
}

/** Dynamic smartphone screen showing WhatsApp-style messages or cracked black glass */
export function drawPhoneScreenCanvas(
  canvas: HTMLCanvasElement,
  params: {
    day: number;
    phoneStatus: PhoneStatus;
    raviTrust: number;
    meeraTrust: number;
    budget: number;
  }
): void {
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;
  const { day, phoneStatus, raviTrust, meeraTrust, budget } = params;

  if (phoneStatus === 'broken') {
    // Dead black glass with fractured white/cyan spider cracks
    ctx.fillStyle = '#0D0E12';
    ctx.fillRect(0, 0, w, h);

    // Subtle glass glare
    const gl = ctx.createLinearGradient(0, 0, w, h);
    gl.addColorStop(0, 'rgba(130, 155, 190, 0.16)');
    gl.addColorStop(0.5, 'rgba(10, 12, 16, 0)');
    gl.addColorStop(1, 'rgba(160, 180, 210, 0.1)');
    ctx.fillStyle = gl;
    ctx.fillRect(0, 0, w, h);

    // Fractures radiating from top-right impact
    const ox = w * 0.72;
    const oy = h * 0.28;
    const rays = [
      [0, h * 0.14],
      [0, h * 0.56],
      [w * 0.18, h],
      [w * 0.55, h],
      [w, h * 0.74],
      [w, h * 0.08],
      [w * 0.34, 0],
    ];
    ctx.strokeStyle = 'rgba(218, 232, 250, 0.72)';
    ctx.lineWidth = 2.2;
    rays.forEach(([tx, ty]) => {
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo((ox + tx) * 0.5 + (Math.random() - 0.5) * 14, (oy + ty) * 0.5);
      ctx.lineTo(tx, ty);
      ctx.stroke();
    });

    ctx.fillStyle = 'rgba(230, 91, 98, 0.75)';
    ctx.font = '600 18px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('SCREEN DEAD', w / 2, h * 0.86);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.font = '500 13px "IBM Plex Mono", monospace';
    ctx.fillText('NO SIGNAL · OFFLINE', w / 2, h * 0.91);
    return;
  }

  // Active warm chat screen
  ctx.fillStyle = '#EFE9DD';
  ctx.fillRect(0, 0, w, h);

  // Header bar
  ctx.fillStyle = '#243B62';
  ctx.fillRect(0, 0, w, 62);
  ctx.fillStyle = '#FAF1DF';
  ctx.font = '600 20px "DM Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Wing 204', 20, 39);
  ctx.font = '500 14px "IBM Plex Mono", monospace';
  ctx.textAlign = 'right';
  ctx.fillText(`D0${day} · ₹${budget}`, w - 18, 38);

  // Two crisp dynamic messages
  const msg1 =
    day === 1
      ? ['Ravi', 'Bro lend notes? 20 mins pls']
      : day === 2
      ? ['Meera', 'Prof Rao posted revised blueprint!']
      : day === 3
      ? ['Ravi', 'Canteen uncle needs help. ₹150 cash']
      : day === 4
      ? ['Ravi', 'Terrace cake at 8. Coming?']
      : day === 5
      ? raviTrust >= 2
        ? ['Ravi', 'Slipped past papers under door :)']
        : ['Meera', 'Fee window shuts Sat 4 PM']
      : day === 6
      ? meeraTrust >= 2
        ? ['Meera', 'Got u the ₹100 early fee slot!']
        : ['Office', 'Exam fee ₹150 closes at 4 PM']
      : ['Ravi', 'Walk to Hall B together?'];

  const msg2 =
    day === 6
      ? ['Exam Cell', 'Hall ticket required tomorrow.']
      : phoneStatus === 'repaired'
      ? ['Shop', 'Screen fixed · taped corner OK']
      : ['Mom', 'Did you eat proper food today?'];

  const drawBubble = (y: number, sender: string, text: string, tint: string) => {
    ctx.fillStyle = tint;
    ctx.beginPath();
    ctx.roundRect(16, y, w - 32, 96, 12);
    ctx.fill();
    ctx.strokeStyle = 'rgba(36,59,98,0.14)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#243B62';
    ctx.font = 'bold 16px "DM Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(sender, 30, y + 32);

    ctx.fillStyle = 'rgba(36,59,98,0.88)';
    ctx.font = '500 17px "DM Sans", sans-serif';
    // Simple wrap
    const words = text.split(' ');
    let line = '';
    let ly = y + 60;
    words.forEach((word) => {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > w - 64) {
        ctx.fillText(line, 30, ly);
        line = word;
        ly += 22;
      } else {
        line = test;
      }
    });
    if (line) ctx.fillText(line, 30, ly);
  };

  drawBubble(88, msg1[0], msg1[1], '#FFF9EC');
  drawBubble(204, msg2[0], msg2[1], '#E4ECD9');

  // Bottom status bar
  ctx.fillStyle = 'rgba(36,59,98,0.52)';
  ctx.font = '500 13px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(
    phoneStatus === 'repaired' ? 'REPAIRED · ONLINE' : 'ROOM 203 · WIFI',
    w / 2,
    h - 24
  );
}

/** Hall Ticket texture peeking out behind the notebook */
export function drawHallTicketCanvas(
  canvas: HTMLCanvasElement,
  params: { readiness: number; feePaid: boolean; feeAmount: number }
): void {
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;
  ctx.fillStyle = '#F6EAD2';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#243B62';
  ctx.lineWidth = 3;
  ctx.strokeRect(8, 8, w - 16, h - 16);

  ctx.fillStyle = '#243B62';
  ctx.font = 'bold 20px "IBM Plex Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText('HALL TICKET · SUN', 22, 42);

  ctx.font = '600 28px Fraunces, Georgia, serif';
  ctx.fillText(`Prep: ${params.readiness}% / 65%`, 22, 92);

  // Pencil progress bar
  ctx.fillStyle = 'rgba(36,59,98,0.14)';
  ctx.fillRect(22, 110, w - 44, 18);
  ctx.fillStyle = params.readiness >= 65 ? '#71965B' : '#7655A5';
  ctx.fillRect(22, 110, ((w - 44) * Math.min(100, params.readiness)) / 100, 18);

  if (params.feePaid) {
    ctx.save();
    ctx.translate(w - 94, 166);
    ctx.rotate(-0.18);
    ctx.strokeStyle = '#B8323A';
    ctx.lineWidth = 4;
    ctx.strokeRect(-72, -26, 144, 52);
    ctx.fillStyle = '#B8323A';
    ctx.font = 'bold 20px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`PAID ₹${params.feeAmount}`, 0, 7);
    ctx.restore();
  } else {
    ctx.fillStyle = 'rgba(201,61,69,0.75)';
    ctx.font = '600 18px "IBM Plex Mono", monospace';
    ctx.fillText('FEE PENDING · SAT 4PM', 22, 174);
  }
}

/** Corkboard Tomorrow / Week status slip */
export function drawCalendarSlipCanvas(
  canvas: HTMLCanvasElement,
  params: { day: number; deferredCount: number; raviTrust: number; meeraTrust: number }
): void {
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;
  ctx.fillStyle = '#FAF1DF';
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#C93D45';
  ctx.font = 'bold 22px "IBM Plex Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText(params.day >= 7 ? 'SUNDAY · EXAM' : `KAL · DAY 0${params.day + 1}`, 22, 42);

  ctx.strokeStyle = 'rgba(36,59,98,0.22)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(22, 56);
  ctx.lineTo(w - 22, 56);
  ctx.stroke();

  // 7 day dots
  const days = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  days.forEach((lbl, i) => {
    const cx = 36 + i * 32;
    const cy = 96;
    if (i + 1 === params.day) {
      ctx.strokeStyle = '#C93D45';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, 14, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = i + 1 < params.day ? '#71965B' : '#243B62';
    ctx.font = 'bold 17px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(lbl, cx, cy + 6);
  });

  ctx.textAlign = 'left';
  ctx.fillStyle = params.deferredCount > 0 ? '#B8323A' : '#243B62';
  ctx.font = 'italic 21px Fraunces, Georgia, serif';
  ctx.fillText(
    params.deferredCount > 0
      ? `${params.deferredCount} pushed across thread`
      : 'No threads pulled yet',
    22,
    148
  );
  ctx.font = '600 15px "IBM Plex Mono", monospace';
  ctx.fillStyle = 'rgba(36,59,98,0.72)';
  ctx.fillText(`Ravi ${params.raviTrust >= 0 ? '+' : ''}${params.raviTrust} · Meera ${params.meeraTrust >= 0 ? '+' : ''}${params.meeraTrust}`, 22, 182);
}

/** Brass clock face dial */
export function createClockDialTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(108, 96, 12, 128, 128, 124);
  g.addColorStop(0, '#FFF8E8');
  g.addColorStop(0.75, '#F4D8AE');
  g.addColorStop(1, '#D7B37F');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#243B62';
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    const major = i % 3 === 0;
    ctx.lineWidth = major ? 5 : 2;
    ctx.beginPath();
    ctx.moveTo(128 + Math.sin(a) * (major ? 86 : 94), 128 - Math.cos(a) * (major ? 86 : 94));
    ctx.lineTo(128 + Math.sin(a) * 108, 128 - Math.cos(a) * 108);
    ctx.stroke();
  }
  ctx.fillStyle = '#243B62';
  ctx.font = 'bold 28px Fraunces, Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('12', 128, 68);
  ctx.fillText('6', 128, 206);
  ctx.fillText('3', 194, 138);
  ctx.fillText('9', 62, 138);

  return finalizeColorTexture(c, anisotropy);
}

/** Soft radial contact shadow decal to ground props onto the desk */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  g.addColorStop(0, 'rgba(20, 10, 4, 0.52)');
  g.addColorStop(0.55, 'rgba(20, 10, 4, 0.22)');
  g.addColorStop(1, 'rgba(20, 10, 4, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}
