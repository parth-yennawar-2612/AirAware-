import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Download, Share2, X } from 'lucide-react';
import type { CityLocation, HourlyDataPoint } from '../../lib/api';
import { formatCityTime } from '../../lib/api';
import { CPCB_POLLUTANTS } from '../../lib/aqi';

interface ShareCardModalProps {
  open: boolean;
  onClose: () => void;
  city: CityLocation;
  point: HourlyDataPoint;
  utcOffsetSeconds: number;
  verdict5s: string;
}

export function ShareCardModal({
  open,
  onClose,
  city,
  point,
  utcOffsetSeconds,
  verdict5s,
}: ShareCardModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const aqi = point.aqiResult.aqi;
  const cat = point.aqiResult.category;
  const predominant = point.aqiResult.predominantPollutant
    ? CPCB_POLLUTANTS[point.aqiResult.predominantPollutant]
    : null;
  const pm25 = point.aqiResult.readings.pm2_5.averagedValue ?? point.pm2_5;
  const cigs = pm25 !== null ? (pm25 / 22).toFixed(1) : null;

  useEffect(() => {
    if (!open || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 900;
    const H = 1120;
    canvas.width = W;
    canvas.height = H;

    const aqiColor = cat?.color ?? '#0284C7';

    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#07131F');
    bg.addColorStop(0.55, '#0E2233');
    bg.addColorStop(1, '#07131F');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    const glow = ctx.createRadialGradient(W * 0.72, H * 0.34, 20, W * 0.72, H * 0.34, 380);
    glow.addColorStop(0, `${aqiColor}44`);
    glow.addColorStop(1, 'rgba(7,19,31,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    const bars = [
      { x: 0, w: 80, h: 170 },
      { x: 75, w: 95, h: 250 },
      { x: 165, w: 70, h: 195 },
      { x: 230, w: 110, h: 290 },
      { x: 335, w: 85, h: 210 },
      { x: 415, w: 120, h: 315 },
      { x: 530, w: 90, h: 225 },
      { x: 615, w: 105, h: 270 },
      { x: 715, w: 85, h: 190 },
      { x: 795, w: 110, h: 240 },
    ];
    ctx.fillStyle = 'rgba(7, 19, 31, 0.85)';
    for (const b of bars) {
      ctx.fillRect(b.x, H - b.h, b.w, b.h);
    }

    ctx.strokeStyle = 'rgba(234, 246, 246, 0.16)';
    ctx.lineWidth = 3;
    ctx.strokeRect(28, 28, W - 56, H - 56);

    ctx.fillStyle = '#3EF2B5';
    ctx.font = '700 26px "Space Grotesk", sans-serif';
    ctx.fillText("AIRAWARE · TODAY'S AIR", 68, 95);

    ctx.fillStyle = '#EAF6F6';
    ctx.font = '700 54px "Space Grotesk", sans-serif';
    ctx.fillText(city.name, 68, 168);

    ctx.fillStyle = 'rgba(234, 246, 246, 0.72)';
    ctx.font = '500 24px Inter, sans-serif';
    ctx.fillText(
      `${formatCityTime(point.epochSec, utcOffsetSeconds, { includeDay: true })} · Open-Meteo CAMS (Modelled)`,
      68,
      212
    );

    ctx.fillStyle = aqiColor;
    ctx.font = '700 180px "Space Grotesk", sans-serif';
    ctx.fillText(aqi !== null ? String(aqi) : '—', 68, 410);

    ctx.fillStyle = aqiColor;
    ctx.beginPath();
    ctx.roundRect(68, 442, 260, 52, 26);
    ctx.fill();
    ctx.fillStyle = cat?.textColor ?? '#07131F';
    ctx.font = '700 24px "Space Grotesk", sans-serif';
    ctx.fillText((cat?.name ?? 'Unavailable').toUpperCase(), 96, 476);

    ctx.fillStyle = '#EAF6F6';
    ctx.font = '600 32px "Space Grotesk", sans-serif';
    const words = verdict5s.split(' ');
    let line = '';
    let y = 568;
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (ctx.measureText(test).width > W - 136) {
        ctx.fillText(line, 68, y);
        line = w;
        y += 44;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, 68, y);

    const stripY = 720;
    ctx.fillStyle = 'rgba(14, 34, 51, 0.85)';
    ctx.beginPath();
    ctx.roundRect(68, stripY, W - 136, 150, 24);
    ctx.fill();

    const cols = [
      { label: 'MAIN POLLUTANT', val: predominant ? predominant.chemicalFormula : '—' },
      { label: 'PM2.5 (24H AVG)', val: pm25 !== null ? `${pm25.toFixed(1)} µg/m³` : '—' },
      { label: 'BREATH EQUIV.', val: cigs !== null ? `~${cigs} cig/day` : '—' },
    ];
    cols.forEach((c, idx) => {
      const cx = 104 + idx * 255;
      ctx.fillStyle = 'rgba(234, 246, 246, 0.6)';
      ctx.font = '600 17px Inter, sans-serif';
      ctx.fillText(c.label, cx, stripY + 52);

      ctx.fillStyle = '#EAF6F6';
      ctx.font = '700 32px "Space Grotesk", sans-serif';
      ctx.fillText(c.val, cx, stripY + 104);
    });

    ctx.fillStyle = 'rgba(234, 246, 246, 0.65)';
    ctx.font = '500 20px Inter, sans-serif';
    ctx.fillText('Calculated using Indian National AQI (CPCB) breakpoints.', 68, H - 72);
  }, [open, city, point, utcOffsetSeconds, verdict5s, aqi, cat, predominant, pm25, cigs]);

  const handleDownload = () => {
    if (!canvasRef.current) return;
    const link = document.createElement('a');
    link.download = `airaware-${city.name.toLowerCase().replace(/\s+/g, '-')}.png`;
    link.href = canvasRef.current.toDataURL('image/png');
    link.click();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-md flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="share-card-title"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ type: 'spring', stiffness: 300, damping: 26 }}
            className="glass-panel-elevated rounded-3xl max-w-lg w-full p-5 sm:p-6 space-y-4 max-h-[92vh] overflow-y-auto dark-scrollbar"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Share2 className="w-5 h-5 text-[#059669] dark:text-[#3EF2B5]" />
                <h2 id="share-card-title" className="font-display text-lg font-bold text-ink">
                  Today’s Air — Share Card
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close share card modal"
                className="p-2 rounded-xl bg-subcard border border-subtle text-muted hover:text-ink"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <canvas
              ref={canvasRef}
              className="w-full h-auto rounded-2xl border border-subtle shadow-xl"
            />

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl border border-subtle text-xs font-semibold text-muted hover:text-ink"
              >
                Close
              </button>
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#059669] text-white font-display font-semibold text-xs hover:brightness-105"
              >
                <Download className="w-4 h-4" />
                <span>Download PNG Card</span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
