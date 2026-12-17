import { useEffect, useRef, useState } from 'react';
import { Download, Eye, Palette, Sparkles, X, Youtube } from 'lucide-react';
import { PALETTES } from '../content';
import s from './YouTubeBannerModal.module.css';

type BannerTab = 'prism' | 'daylight' | 'custom';
type Mood = 'night' | 'day';

const PRISM_IMG = '/src/assets/images/youtube_banner_prism_1797518932521.jpg';
const DAYLIGHT_IMG = '/src/assets/images/youtube_banner_daylight_1797518933896.jpg';

const RAINBOW_RING_COLORS = [
  '#2B36FF',
  '#7C3AED',
  '#DB2777',
  '#EA580C',
  '#16A34A',
  '#0284C7',
  '#DC2626',
];

function drawLiveYouTubeBanner(
  canvas: HTMLCanvasElement,
  opts: {
    mood: Mood;
    colorId: string;
    title: string;
    subtitle: string;
  },
) {
  const W = 2560;
  const H = 1440;
  if (canvas.width !== W) canvas.width = W;
  if (canvas.height !== H) canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const isDark = opts.mood === 'night';
  const isSpectrum = opts.colorId === 'spectrum';
  const preset = PALETTES.find(p => p.id === opts.colorId) ?? PALETTES[0];
  const primaryHex = isSpectrum ? '#2B36FF' : preset.hex;

  // Background base
  ctx.fillStyle = isDark ? '#0B0B0E' : '#E7E5E0';
  ctx.fillRect(0, 0, W, H);

  // Subtle ambient glow from cord anchor / center
  const anchorX = W / 2 + 210;
  const anchorY = 0;

  const bgGlow = ctx.createRadialGradient(anchorX, 420, 60, anchorX, 540, 1280);
  if (isDark) {
    bgGlow.addColorStop(0, isSpectrum ? 'rgba(124, 58, 237, 0.34)' : hexAlpha(primaryHex, 0.36));
    bgGlow.addColorStop(0.45, isSpectrum ? 'rgba(219, 39, 119, 0.14)' : hexAlpha(primaryHex, 0.14));
    bgGlow.addColorStop(1, 'rgba(11, 11, 14, 0)');
  } else {
    bgGlow.addColorStop(0, isSpectrum ? 'rgba(43, 54, 255, 0.15)' : hexAlpha(primaryHex, 0.16));
    bgGlow.addColorStop(0.55, isSpectrum ? 'rgba(234, 88, 12, 0.08)' : hexAlpha(primaryHex, 0.07));
    bgGlow.addColorStop(1, 'rgba(231, 229, 224, 0)');
  }
  ctx.fillStyle = bgGlow;
  ctx.fillRect(0, 0, W, H);

  // Concentric flood waves expanding across full 2560x1440 TV canvas & framing safe zone
  const ringOriginX = anchorX;
  const ringOriginY = 720;
  const ringColors = isSpectrum
    ? RAINBOW_RING_COLORS
    : [primaryHex, primaryHex, primaryHex, primaryHex, primaryHex, primaryHex];

  ctx.save();
  ringColors.forEach((col, i) => {
    const r = 190 + i * 155;
    ctx.beginPath();
    ctx.arc(ringOriginX, ringOriginY, r, 0, Math.PI * 2);
    ctx.lineWidth = isDark ? 12 - i * 1.1 : 14 - i * 1.2;
    ctx.strokeStyle = hexAlpha(col, isDark ? Math.max(0.22, 0.85 - i * 0.09) : Math.max(0.18, 0.72 - i * 0.08));
    ctx.stroke();

    if (isDark) {
      ctx.beginPath();
      ctx.arc(ringOriginX, ringOriginY, r, 0, Math.PI * 2);
      ctx.lineWidth = 34;
      ctx.strokeStyle = hexAlpha(col, 0.08);
      ctx.stroke();
    }
  });
  ctx.restore();

  // Subtle architectural grid dots outside safe zone for TV depth
  ctx.fillStyle = isDark ? 'rgba(244, 243, 240, 0.06)' : 'rgba(20, 20, 22, 0.05)';
  for (let x = 140; x <= W - 140; x += 96) {
    for (let y = 110; y <= H - 110; y += 96) {
      if (x > 500 && x < 2060 && y > 490 && y < 950) continue;
      ctx.beginPath();
      ctx.arc(x, y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Safe Zone framing: 1546 x 423 centered at (507..2053, 508.5..931.5)
  const fg = isDark ? '#F4F3F0' : '#141416';
  const mut = isDark ? 'rgba(244, 243, 240, 0.65)' : 'rgba(20, 20, 22, 0.62)';

  const textLeft = 585;
  const discCx = 628;
  const discCy = 626;
  const discR = 40;
  for (let dy = -42; dy <= 42; dy += 8) {
    for (let dx = -42; dx <= 42; dx += 8) {
      if (Math.hypot(dx, dy) > discR) continue;
      const lit = isDark ? Math.hypot(dx - 16, dy + 10) > 34 : true;
      ctx.beginPath();
      ctx.arc(discCx + dx, discCy + dy, lit ? 2.8 : 1.0, 0, Math.PI * 2);
      ctx.fillStyle = lit ? (isSpectrum ? '#38BDF8' : primaryHex) : mut;
      ctx.fill();
    }
  }
  if (!isDark) {
    for (let a = 0; a < 12; a++) {
      const ang = (a / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(discCx + Math.cos(ang) * 53, discCy + Math.sin(ang) * 53, 2, 0, Math.PI * 2);
      ctx.fillStyle = primaryHex;
      ctx.fill();
    }
  }

  // Headline & tagline
  const titleText = (opts.title || 'PULL CORD').toUpperCase();
  const subText = (opts.subtitle || 'LIGHT · MOTION · COLOR').toUpperCase();

  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = fg;
  ctx.font = '600 96px "Geist", -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText(titleText, 704, 658);

  ctx.fillStyle = mut;
  ctx.font = '500 25px "Geist Mono", monospace';
  ctx.fillText(subText, textLeft, 742);

  // Color swatch strip inside safe zone
  const stripColors = isSpectrum
    ? ['#2B36FF', '#0284C7', '#16A34A', '#D97706', '#EA580C', '#DC2626', '#DB2777', '#7C3AED']
    : PALETTES.slice(0, 8).map(p => p.hex);

  stripColors.forEach((c, idx) => {
    const cx = textLeft + 16 + idx * 44;
    const cy = 816;
    const active = !isSpectrum && c.toLowerCase() === primaryHex.toLowerCase();
    if (active) {
      ctx.beginPath();
      ctx.arc(cx, cy, 17, 0, Math.PI * 2);
      ctx.lineWidth = 3;
      ctx.strokeStyle = fg;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(cx, cy, active ? 11 : 13, 0, Math.PI * 2);
    ctx.fillStyle = c;
    ctx.fill();
  });

  // Right side inside safe zone: Hanging braided cord + signature capsule handle
  const cordX = anchorX;
  const handleTopY = 588;
  const handleW = 104;
  const handleH = 228;

  const cordGrad = ctx.createLinearGradient(0, 0, 0, handleTopY);
  cordGrad.addColorStop(0, isDark ? 'rgba(185, 183, 196, 0.35)' : 'rgba(20, 20, 22, 0.25)');
  cordGrad.addColorStop(1, isDark ? '#B9B7C4' : '#141416');
  ctx.beginPath();
  ctx.moveTo(cordX, anchorY);
  ctx.lineTo(cordX, handleTopY);
  ctx.lineWidth = 6;
  ctx.strokeStyle = cordGrad;
  ctx.stroke();

  ctx.fillStyle = isDark ? '#2C2D36' : '#141416';
  roundRect(ctx, cordX - 18, handleTopY - 14, 36, 22, 7);
  ctx.fill();

  ctx.save();
  ctx.shadowColor = isDark ? 'rgba(0, 0, 0, 0.72)' : 'rgba(20, 20, 30, 0.28)';
  ctx.shadowBlur = 46;
  ctx.shadowOffsetY = 22;

  const knobGrad = ctx.createLinearGradient(cordX - handleW / 2, handleTopY, cordX + handleW / 2, handleTopY + handleH);
  if (isDark) {
    knobGrad.addColorStop(0, '#FBFAF7');
    knobGrad.addColorStop(1, '#D6D4CC');
  } else {
    knobGrad.addColorStop(0, lighten(primaryHex, 0.14));
    knobGrad.addColorStop(1, primaryHex);
  }
  ctx.fillStyle = knobGrad;
  roundRect(ctx, cordX - handleW / 2, handleTopY, handleW, handleH, handleW / 2);
  ctx.fill();
  ctx.restore();

  ctx.lineWidth = 3;
  ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.85)' : 'rgba(255, 255, 255, 0.45)';
  roundRect(ctx, cordX - handleW / 2 + 1.5, handleTopY + 1.5, handleW - 3, handleH - 3, handleW / 2);
  ctx.stroke();

  const glyph = ['.#.#.', '#####', '.###.', '#####', '.#.#.'];
  const dotColor = isDark ? '#141416' : '#FFFFFF';
  for (let gy = 0; gy < 5; gy++) {
    for (let gx = 0; gx < 5; gx++) {
      const on = glyph[gy][gx] === '#';
      ctx.beginPath();
      ctx.arc(
        cordX + (gx - 2) * 14,
        handleTopY + handleH / 2 + (gy - 2) * 14,
        on ? 4.4 : 1.7,
        0,
        Math.PI * 2,
      );
      ctx.fillStyle = hexAlpha(dotColor, on ? 1 : 0.28);
      ctx.fill();
    }
  }

  // Framing subtle mini card badge next to handle inside safe zone
  const badgeX = 1690;
  const badgeY = 640;
  ctx.fillStyle = isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(20, 20, 22, 0.06)';
  roundRect(ctx, badgeX, badgeY, 270, 126, 26);
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(20, 20, 22, 0.1)';
  ctx.stroke();

  ctx.fillStyle = fg;
  ctx.font = '500 28px "Geist", sans-serif';
  ctx.fillText(isSpectrum ? '11+ Colors' : preset.name, badgeX + 26, badgeY + 56);
  ctx.fillStyle = mut;
  ctx.font = '400 20px "Geist Mono", monospace';
  ctx.fillText(isSpectrum ? 'LIVE INTERACTIVE' : preset.hex, badgeX + 26, badgeY + 94);
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function hexAlpha(hex: string, alpha: number) {
  const h = hex.replace('#', '');
  const n = parseInt(h, 16) || 0;
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

function lighten(hex: string, amt: number) {
  const h = hex.replace('#', '');
  const n = parseInt(h, 16) || 0;
  const r = Math.min(255, Math.round(((n >> 16) & 255) + (255 - ((n >> 16) & 255)) * amt));
  const g = Math.min(255, Math.round(((n >> 8) & 255) + (255 - ((n >> 8) & 255)) * amt));
  const b = Math.min(255, Math.round((n & 255) + (255 - (n & 255)) * amt));
  return `rgb(${r}, ${g}, ${b})`;
}

export function YouTubeBannerModal({ hidden }: { hidden?: boolean }) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<BannerTab>('prism');
  const [showGuide, setShowGuide] = useState(false);
  const [mood, setMood] = useState<Mood>('night');
  const [colorId, setColorId] = useState<string>('spectrum');
  const [title, setTitle] = useState('PULL CORD');
  const [subtitle, setSubtitle] = useState('LIGHT · MOTION · COLOR');
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!open || tab !== 'custom' || !canvasRef.current) return;
    drawLiveYouTubeBanner(canvasRef.current, { mood, colorId, title, subtitle });
  }, [open, tab, mood, colorId, title, subtitle]);

  useEffect(() => {
    if (!open) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [open]);

  if (hidden) return null;

  const handleDownload = async () => {
    const filename =
      tab === 'prism'
        ? 'pull-cord-youtube-banner-prism-2560x1440.png'
        : tab === 'daylight'
          ? 'pull-cord-youtube-banner-daylight-2560x1440.png'
          : `pull-cord-youtube-banner-${colorId}-2560x1440.png`;

    if (tab === 'custom' && canvasRef.current) {
      const url = canvasRef.current.toDataURL('image/png');
      triggerDownload(url, filename);
      return;
    }

    const src = tab === 'prism' ? PRISM_IMG : DAYLIGHT_IMG;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = src;
    await new Promise<void>((res, rej) => {
      img.onload = () => res();
      img.onerror = () => rej();
    }).catch(() => {});

    if (!img.naturalWidth) {
      triggerDownload(src, filename.replace('.png', '.jpg'));
      return;
    }

    const out = document.createElement('canvas');
    out.width = 2560;
    out.height = 1440;
    const ctx = out.getContext('2d')!;
    const scale = Math.max(2560 / img.naturalWidth, 1440 / img.naturalHeight);
    const dw = img.naturalWidth * scale;
    const dh = img.naturalHeight * scale;
    ctx.drawImage(img, (2560 - dw) / 2, (1440 - dh) / 2, dw, dh);
    triggerDownload(out.toDataURL('image/png'), filename);
  };

  return (
    <>
      <button type="button" className={s.trigger} onClick={() => setOpen(true)}>
        <Youtube size={16} />
        <span>YouTube Banner</span>
      </button>

      {open && (
        <div
          className={s.backdrop}
          data-banner-modal="1"
          role="dialog"
          aria-modal="true"
          aria-label="YouTube Banner Studio"
          onClick={e => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <div className={s.dialog}>
            <div className={s.header}>
              <div className={s.headerTitle}>
                <Youtube size={18} />
                <span>YouTube Banner Studio</span>
                <span className={s.headerBadge}>2560 × 1440</span>
              </div>
              <button type="button" className={s.closeBtn} aria-label="Close" onClick={() => setOpen(false)}>
                <X size={16} />
              </button>
            </div>

            <div className={s.body}>
              <div className={s.toolbar}>
                <div className={s.tabs} role="tablist" aria-label="Banner style">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={tab === 'prism'}
                    className={tab === 'prism' ? `${s.tab} ${s.tabActive}` : s.tab}
                    onClick={() => setTab('prism')}
                  >
                    <Sparkles size={14} />
                    <span>Prism Night</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={tab === 'daylight'}
                    className={tab === 'daylight' ? `${s.tab} ${s.tabActive}` : s.tab}
                    onClick={() => setTab('daylight')}
                  >
                    <Sparkles size={14} />
                    <span>Daylight Paper</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={tab === 'custom'}
                    className={tab === 'custom' ? `${s.tab} ${s.tabActive}` : s.tab}
                    onClick={() => setTab('custom')}
                  >
                    <Palette size={14} />
                    <span>Safe-Zone Custom</span>
                  </button>
                </div>

                <div className={s.actions}>
                  <button
                    type="button"
                    className={showGuide ? `${s.guideBtn} ${s.guideBtnActive}` : s.guideBtn}
                    onClick={() => setShowGuide(v => !v)}
                  >
                    <Eye size={14} />
                    <span>Safe Zone</span>
                  </button>
                  <button type="button" className={s.downloadBtn} onClick={handleDownload}>
                    <Download size={15} />
                    <span>Download 2560×1440</span>
                  </button>
                </div>
              </div>

              <div className={s.previewWrap}>
                {tab === 'custom' ? (
                  <canvas ref={canvasRef} className={s.previewMedia} />
                ) : (
                  <img
                    src={tab === 'prism' ? PRISM_IMG : DAYLIGHT_IMG}
                    alt={tab === 'prism' ? 'Pull Cord Prism Night YouTube Banner' : 'Pull Cord Daylight Paper YouTube Banner'}
                    className={s.previewMedia}
                    referrerPolicy="no-referrer"
                  />
                )}

                {showGuide && (
                  <div className={s.safeOverlay} aria-hidden="true">
                    <div className={s.safeDesktop}>
                      <span className={s.safeLabelRight}>Desktop 2560×423</span>
                    </div>
                    <div className={s.safeMobile}>
                      <span className={s.safeLabel}>Safe Center 1546×423 (All Devices)</span>
                    </div>
                  </div>
                )}
              </div>

              {tab === 'custom' && (
                <div className={s.controls}>
                  <div className={s.field}>
                    <span className={s.fieldLabel}>Headline</span>
                    <input
                      type="text"
                      className={s.input}
                      value={title}
                      maxLength={24}
                      onChange={e => setTitle(e.target.value)}
                    />
                  </div>
                  <div className={s.field}>
                    <span className={s.fieldLabel}>Subtitle</span>
                    <input
                      type="text"
                      className={s.input}
                      value={subtitle}
                      maxLength={36}
                      onChange={e => setSubtitle(e.target.value)}
                    />
                  </div>
                  <div className={s.field}>
                    <span className={s.fieldLabel}>Mode</span>
                    <div className={s.moodRow}>
                      <button
                        type="button"
                        className={mood === 'night' ? `${s.moodBtn} ${s.moodBtnActive}` : s.moodBtn}
                        onClick={() => setMood('night')}
                      >
                        Night
                      </button>
                      <button
                        type="button"
                        className={mood === 'day' ? `${s.moodBtn} ${s.moodBtnActive}` : s.moodBtn}
                        onClick={() => setMood('day')}
                      >
                        Day
                      </button>
                    </div>
                  </div>
                  <div className={s.field}>
                    <span className={s.fieldLabel}>Color Wave</span>
                    <div className={s.swatchRow}>
                      <button
                        type="button"
                        className={colorId === 'spectrum' ? `${s.miniSwatch} ${s.miniSwatchActive}` : s.miniSwatch}
                        title="Multi-Color Spectrum"
                        aria-label="Multi-Color Spectrum"
                        onClick={() => setColorId('spectrum')}
                      >
                        <span style={{ background: 'conic-gradient(#EF4444,#F59E0B,#10B981,#06B6D4,#3B82F6,#8B5CF6,#EC4899,#EF4444)' }} />
                      </button>
                      {PALETTES.map(p => (
                        <button
                          key={p.id}
                          type="button"
                          className={colorId === p.id ? `${s.miniSwatch} ${s.miniSwatchActive}` : s.miniSwatch}
                          title={p.name}
                          aria-label={p.name}
                          onClick={() => setColorId(p.id)}
                        >
                          <span style={{ background: p.hex }} />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function triggerDownload(href: string, filename: string) {
  const a = document.createElement('a');
  a.href = href;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}
