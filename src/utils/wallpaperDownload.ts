import {WallpaperItem} from '../types';

/**
 * Draws an ornamental geometric Islamic 8-pointed star watermark onto a canvas.
 */
function drawCornerMarks(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  pad: number,
  color: string,
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.globalAlpha = 0.65;

  // Outer thin frame
  ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);
  ctx.globalAlpha = 0.3;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(pad + 14, pad + 14, w - (pad + 14) * 2, h - (pad + 14) * 2);

  // Corner L accents
  const len = 56;
  ctx.globalAlpha = 0.9;
  ctx.lineWidth = 4;
  const corners = [
    [pad, pad, 1, 1],
    [w - pad, pad, -1, 1],
    [pad, h - pad, 1, -1],
    [w - pad, h - pad, -1, -1],
  ];
  corners.forEach(([cx, cy, dx, dy]) => {
    ctx.beginPath();
    ctx.moveTo(cx, cy + dy * len);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + dx * len, cy);
    ctx.stroke();
  });
  ctx.restore();
}

function wrapArabicText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let current = '';

  words.forEach((word) => {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  });
  if (current) lines.push(current);
  return lines;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function triggerDownload(url: string, fileName: string) {
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

/**
 * Downloads a wallpaper at full 1080x1920 resolution.
 * - Pure photo wallpapers download directly as .jpg.
 * - Composed verse / calligraphy / gradient artworks render cleanly via Canvas as 1080x1920 .png.
 */
export async function downloadWallpaper(item: WallpaperItem): Promise<void> {
  // Direct download for pure unedited photographs
  if (item.imageUrl && (!item.overlayStyle || item.overlayStyle === 'none') && !item.hasGeometricFrame) {
    triggerDownload(item.imageUrl, item.fileName);
    return;
  }

  const width = 1080;
  const height = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  try {
    if (document.fonts?.ready) {
      await document.fonts.ready;
    }
  } catch {
    // Continue even if font readiness API unavailable
  }

  // Draw background (photo cover-cropped OR rich vertical gradient)
  if (item.imageUrl) {
    try {
      const img = await loadImage(item.imageUrl);
      const scale = Math.max(width / img.width, height / img.height);
      const drawW = img.width * scale;
      const drawH = img.height * scale;
      const dx = (width - drawW) / 2;
      const dy = (height - drawH) / 2;
      ctx.drawImage(img, dx, dy, drawW, drawH);
    } catch {
      const grad = ctx.createLinearGradient(0, 0, 0, height);
      grad.addColorStop(0, '#0B3B2E');
      grad.addColorStop(1, '#061F18');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
    }
  } else {
    const [c1, c2, c3] = item.bgGradient || ['#0B3B2E', '#0F513E', '#071D17'];
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, c1);
    grad.addColorStop(0.5, c2);
    grad.addColorStop(1, c3);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Soft radial luminous glow at center
    const glow = ctx.createRadialGradient(width / 2, height * 0.45, 40, width / 2, height * 0.45, 620);
    glow.addColorStop(0, 'rgba(217, 187, 124, 0.14)');
    glow.addColorStop(1, 'rgba(217, 187, 124, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);
  }

  // Optional subtle scrim for text contrast
  if (item.scrimOpacity && item.scrimOpacity > 0) {
    ctx.fillStyle = `rgba(5, 16, 13, ${item.scrimOpacity})`;
    ctx.fillRect(0, 0, width, height);
  }

  // Optional double geometric gold frame
  if (item.hasGeometricFrame) {
    drawCornerMarks(ctx, width, height, 68, item.accentColor || '#C5A059');
  }

  // Draw crisp Arabic calligraphy / verse text
  if (item.overlayText) {
    ctx.save();
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = item.textColor || '#F6E8C6';

    const isCalligraphy = item.overlayStyle === 'calligraphy';
    const fontPx = isCalligraphy ? 94 : 68;
    const lineHeight = isCalligraphy ? 148 : 118;
    ctx.font = `700 ${fontPx}px "Amiri", "Traditional Arabic", serif`;

    const maxTextWidth = width - 220;
    const lines = wrapArabicText(ctx, item.overlayText, maxTextWidth);
    const totalHeight = lines.length * lineHeight;
    const startY = height * 0.48 - totalHeight / 2 + lineHeight / 2;

    // Subtle ornament line above
    ctx.strokeStyle = item.accentColor || '#C5A059';
    ctx.globalAlpha = 0.7;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(width / 2 - 70, startY - lineHeight * 0.85);
    ctx.lineTo(width / 2 + 70, startY - lineHeight * 0.85);
    ctx.stroke();

    // Render lines
    ctx.globalAlpha = 1;
    lines.forEach((line, idx) => {
      ctx.fillText(line, width / 2, startY + idx * lineHeight);
    });

    // Reference text below
    if (item.overlayRef) {
      ctx.font = `400 34px "IBM Plex Sans Arabic", "Amiri", sans-serif`;
      ctx.fillStyle = item.accentColor || '#D9BB7C';
      ctx.fillText(item.overlayRef, width / 2, startY + totalHeight + 36);
    }
    ctx.restore();
  }

  const dataUrl = canvas.toDataURL('image/png', 0.96);
  triggerDownload(dataUrl, item.fileName.replace(/\.jpg$/i, '.png'));
}
