import { useCallback, useEffect, useRef, useState } from 'react';
import { Clock, Pause, Play, RotateCcw } from 'lucide-react';
import { formatCityTime } from '../lib/api';

interface CircularTimeDialProps {
  offsetHours: number;
  minOffset: number;
  maxOffset: number;
  activeEpochSec: number;
  utcOffsetSeconds: number;
  aqi: number | null;
  aqiColor: string;
  title: string;
  nowLabel: string;
  onChangeOffset: (nextOffset: number) => void;
}

export function CircularTimeDial({
  offsetHours,
  minOffset,
  maxOffset,
  activeEpochSec,
  utcOffsetSeconds,
  aqi,
  aqiColor,
  title,
  nowLabel,
  onChangeOffset,
}: CircularTimeDialProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [playing, setPlaying] = useState(false);

  const span = Math.max(1, maxOffset - minOffset);
  const startDeg = 130;
  const sweepDeg = 280;

  const offsetToDeg = (off: number) => startDeg + ((off - minOffset) / span) * sweepDeg;

  const polarToXY = (deg: number, r: number) => {
    const rad = ((deg - 90) * Math.PI) / 180;
    return {
      x: 110 + r * Math.cos(rad),
      y: 110 + r * Math.sin(rad),
    };
  };

  const describeArc = (fromDeg: number, toDeg: number, r: number) => {
    const start = polarToXY(fromDeg, r);
    const end = polarToXY(toDeg, r);
    const largeArc = toDeg - fromDeg > 180 ? 1 : 0;
    return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 1 ${end.x} ${end.y}`;
  };

  const pointerToOffset = useCallback(
    (clientX: number, clientY: number) => {
      const svg = svgRef.current;
      if (!svg) return;
      const rect = svg.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = clientX - cx;
      const dy = clientY - cy;
      let deg = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
      if (deg < 0) deg += 360;
      let rel = deg - startDeg;
      if (rel < 0) rel += 360;
      if (rel > sweepDeg) {
        rel = rel - sweepDeg < (360 - sweepDeg) / 2 ? sweepDeg : 0;
      }
      const next = Math.round(minOffset + (rel / sweepDeg) * span);
      onChangeOffset(Math.max(minOffset, Math.min(maxOffset, next)));
    },
    [maxOffset, minOffset, onChangeOffset, span]
  );

  useEffect(() => {
    if (!dragging) return;
    const onMove = (e: PointerEvent) => pointerToOffset(e.clientX, e.clientY);
    const onUp = () => setDragging(false);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [dragging, pointerToOffset]);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      onChangeOffset(offsetHours >= maxOffset ? minOffset : offsetHours + 2);
    }, 380);
    return () => window.clearInterval(timer);
  }, [playing, offsetHours, maxOffset, minOffset, onChangeOffset]);

  const activeDeg = offsetToDeg(offsetHours);
  const nowDeg = offsetToDeg(0);
  const knob = polarToXY(activeDeg, 82);
  const nowTick = polarToXY(nowDeg, 82);
  const quickStops = [-24, 0, 24, 48, 72].filter((s) => s >= minOffset && s <= maxOffset);

  return (
    <div className="glass-panel-elevated rounded-3xl p-4 sm:p-5 flex flex-col items-center">
      <div className="w-full flex items-center justify-between gap-2 mb-1">
        <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-[#0284C7] dark:text-[#4CC9F0] font-semibold">
          <Clock className="w-3.5 h-3.5" />
          {title}
        </span>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? 'Pause time dial animation' : 'Play time dial animation'}
            className="p-1.5 rounded-lg bg-subcard border border-subtle hover:border-[#059669] transition-colors"
          >
            {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>
          {offsetHours !== 0 && (
            <button
              type="button"
              onClick={() => {
                setPlaying(false);
                onChangeOffset(0);
              }}
              aria-label="Reset time dial to Now"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#059669]/15 border border-[#059669]/40 text-[11px] font-semibold text-[#059669] dark:text-[#3EF2B5] hover:bg-[#059669]/25 transition-colors"
            >
              <RotateCcw className="w-3 h-3" />
              {nowLabel}
            </button>
          )}
        </div>
      </div>

      <div className="relative w-48 h-48 sm:w-52 sm:h-52 select-none touch-none">
        <svg
          ref={svgRef}
          viewBox="0 0 220 220"
          role="slider"
          tabIndex={0}
          aria-label="Circular air timeline from past 24 hours to next 72 hours"
          aria-valuemin={minOffset}
          aria-valuemax={maxOffset}
          aria-valuenow={offsetHours}
          aria-valuetext={`${offsetHours === 0 ? 'Now' : `${offsetHours > 0 ? '+' : ''}${offsetHours} hours`}, ${formatCityTime(activeEpochSec, utcOffsetSeconds, { includeDay: true })}`}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
              e.preventDefault();
              onChangeOffset(Math.min(maxOffset, offsetHours + 1));
            } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
              e.preventDefault();
              onChangeOffset(Math.max(minOffset, offsetHours - 1));
            } else if (e.key === 'Home') {
              e.preventDefault();
              onChangeOffset(0);
            }
          }}
          onPointerDown={(e) => {
            setPlaying(false);
            setDragging(true);
            pointerToOffset(e.clientX, e.clientY);
          }}
          className="w-full h-full cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] rounded-full"
        >
          <path
            d={describeArc(startDeg, startDeg + sweepDeg, 82)}
            fill="none"
            stroke="var(--border-subtle)"
            strokeWidth="12"
            strokeLinecap="round"
          />
          {minOffset < 0 && (
            <path
              d={describeArc(startDeg, nowDeg, 82)}
              fill="none"
              stroke="rgba(2, 132, 199, 0.32)"
              strokeWidth="12"
              strokeLinecap="round"
            />
          )}
          {activeDeg > startDeg + 1 && (
            <path
              d={describeArc(startDeg, activeDeg, 82)}
              fill="none"
              stroke={aqiColor}
              strokeWidth="12"
              strokeLinecap="round"
              style={{ transition: 'stroke 240ms ease' }}
            />
          )}
          <circle
            cx={nowTick.x}
            cy={nowTick.y}
            r="4.5"
            fill="var(--text-main)"
            stroke="var(--bg-page)"
            strokeWidth="2"
          />
          <circle
            cx={knob.x}
            cy={knob.y}
            r="12"
            fill="#059669"
            stroke="#ffffff"
            strokeWidth="3.5"
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center px-6">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">
            {offsetHours === 0
              ? nowLabel
              : offsetHours < 0
                ? `${offsetHours}h`
                : `+${offsetHours}h`}
          </span>
          <span
            className="font-display text-3xl font-bold tabular-nums leading-tight my-0.5 transition-colors duration-300"
            style={{ color: aqiColor }}
          >
            {aqi ?? '—'}
          </span>
          <span className="text-[11px] text-muted font-medium leading-tight">
            {formatCityTime(activeEpochSec, utcOffsetSeconds, { includeDay: true })}
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-1.5 mt-1">
        {quickStops.map((stop) => {
          const active = offsetHours === stop;
          return (
            <button
              key={stop}
              type="button"
              onClick={() => {
                setPlaying(false);
                onChangeOffset(stop);
              }}
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all border ${
                active
                  ? 'bg-[#059669] text-white border-[#059669] shadow-sm'
                  : 'bg-subcard border-subtle text-muted hover:text-ink'
              }`}
            >
              {stop === 0 ? nowLabel : stop > 0 ? `+${stop}h` : `${stop}h`}
            </button>
          );
        })}
      </div>
    </div>
  );
}
