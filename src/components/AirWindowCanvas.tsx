import { useEffect, useRef } from 'react';

interface AirWindowCanvasProps {
  aqi: number | null;
  windSpeed: number | null;
  windDirection: number | null;
  localHour: number;
  theme?: 'light' | 'dark';
  className?: string;
}

interface Particle {
  x: number;
  y: number;
  radius: number;
  alpha: number;
  speedFactor: number;
  wobblePhase: number;
  layer: number;
}

interface Building {
  xFrac: number;
  wFrac: number;
  hFrac: number;
  layer: 0 | 1 | 2;
  hasSpire?: boolean;
  windowsSeed: number;
}

interface Rgb {
  r: number;
  g: number;
  b: number;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpRgb(c1: Rgb, c2: Rgb, t: number): Rgb {
  return {
    r: Math.round(lerp(c1.r, c2.r, t)),
    g: Math.round(lerp(c1.g, c2.g, t)),
    b: Math.round(lerp(c1.b, c2.b, t)),
  };
}

const SKYLINE_BUILDINGS: Building[] = [
  { xFrac: 0.03, wFrac: 0.05, hFrac: 0.34, layer: 0, windowsSeed: 11 },
  { xFrac: 0.1, wFrac: 0.045, hFrac: 0.44, layer: 0, hasSpire: true, windowsSeed: 17 },
  { xFrac: 0.19, wFrac: 0.06, hFrac: 0.38, layer: 0, windowsSeed: 23 },
  { xFrac: 0.28, wFrac: 0.05, hFrac: 0.49, layer: 0, hasSpire: true, windowsSeed: 31 },
  { xFrac: 0.37, wFrac: 0.065, hFrac: 0.36, layer: 0, windowsSeed: 37 },
  { xFrac: 0.47, wFrac: 0.055, hFrac: 0.52, layer: 0, hasSpire: true, windowsSeed: 41 },
  { xFrac: 0.57, wFrac: 0.06, hFrac: 0.41, layer: 0, windowsSeed: 47 },
  { xFrac: 0.67, wFrac: 0.05, hFrac: 0.47, layer: 0, windowsSeed: 53 },
  { xFrac: 0.76, wFrac: 0.065, hFrac: 0.35, layer: 0, windowsSeed: 59 },
  { xFrac: 0.86, wFrac: 0.05, hFrac: 0.45, layer: 0, hasSpire: true, windowsSeed: 61 },
  { xFrac: 0.93, wFrac: 0.055, hFrac: 0.32, layer: 0, windowsSeed: 67 },

  { xFrac: 0.0, wFrac: 0.07, hFrac: 0.27, layer: 1, windowsSeed: 71 },
  { xFrac: 0.08, wFrac: 0.065, hFrac: 0.33, layer: 1, windowsSeed: 73 },
  { xFrac: 0.16, wFrac: 0.075, hFrac: 0.29, layer: 1, windowsSeed: 79 },
  { xFrac: 0.25, wFrac: 0.06, hFrac: 0.37, layer: 1, windowsSeed: 83 },
  { xFrac: 0.34, wFrac: 0.075, hFrac: 0.28, layer: 1, windowsSeed: 89 },
  { xFrac: 0.43, wFrac: 0.065, hFrac: 0.35, layer: 1, windowsSeed: 97 },
  { xFrac: 0.52, wFrac: 0.08, hFrac: 0.3, layer: 1, windowsSeed: 101 },
  { xFrac: 0.62, wFrac: 0.07, hFrac: 0.38, layer: 1, windowsSeed: 103 },
  { xFrac: 0.72, wFrac: 0.075, hFrac: 0.27, layer: 1, windowsSeed: 107 },
  { xFrac: 0.82, wFrac: 0.07, hFrac: 0.34, layer: 1, windowsSeed: 109 },
  { xFrac: 0.91, wFrac: 0.09, hFrac: 0.26, layer: 1, windowsSeed: 113 },

  { xFrac: -0.01, wFrac: 0.09, hFrac: 0.19, layer: 2, windowsSeed: 127 },
  { xFrac: 0.1, wFrac: 0.08, hFrac: 0.22, layer: 2, windowsSeed: 131 },
  { xFrac: 0.21, wFrac: 0.095, hFrac: 0.17, layer: 2, windowsSeed: 137 },
  { xFrac: 0.33, wFrac: 0.085, hFrac: 0.21, layer: 2, windowsSeed: 139 },
  { xFrac: 0.45, wFrac: 0.1, hFrac: 0.16, layer: 2, windowsSeed: 149 },
  { xFrac: 0.58, wFrac: 0.085, hFrac: 0.23, layer: 2, windowsSeed: 151 },
  { xFrac: 0.7, wFrac: 0.095, hFrac: 0.18, layer: 2, windowsSeed: 157 },
  { xFrac: 0.83, wFrac: 0.085, hFrac: 0.21, layer: 2, windowsSeed: 163 },
  { xFrac: 0.93, wFrac: 0.09, hFrac: 0.17, layer: 2, windowsSeed: 167 },
];

function aqiToAtmosphere(aqi: number, theme: 'light' | 'dark') {
  const clamped = Math.max(0, Math.min(500, aqi));
  const darkStops = [
    {
      aqi: 0,
      zenith: { r: 7, g: 19, b: 31 },
      horizon: { r: 19, g: 64, b: 88 },
      particle: { r: 62, g: 242, b: 181 },
      haze: 0.12,
      count: 30,
      radius: 1.4,
    },
    {
      aqi: 75,
      zenith: { r: 9, g: 24, b: 37 },
      horizon: { r: 30, g: 72, b: 74 },
      particle: { r: 163, g: 230, b: 53 },
      haze: 0.24,
      count: 64,
      radius: 1.8,
    },
    {
      aqi: 150,
      zenith: { r: 16, g: 26, b: 35 },
      horizon: { r: 84, g: 72, b: 34 },
      particle: { r: 250, g: 204, b: 21 },
      haze: 0.42,
      count: 112,
      radius: 2.3,
    },
    {
      aqi: 250,
      zenith: { r: 22, g: 21, b: 30 },
      horizon: { r: 110, g: 60, b: 36 },
      particle: { r: 251, g: 146, b: 60 },
      haze: 0.62,
      count: 160,
      radius: 2.7,
    },
    {
      aqi: 350,
      zenith: { r: 26, g: 16, b: 28 },
      horizon: { r: 112, g: 36, b: 50 },
      particle: { r: 244, g: 63, b: 94 },
      haze: 0.78,
      count: 205,
      radius: 3.1,
    },
    {
      aqi: 500,
      zenith: { r: 24, g: 11, b: 22 },
      horizon: { r: 96, g: 20, b: 40 },
      particle: { r: 255, g: 122, b: 102 },
      haze: 0.92,
      count: 245,
      radius: 3.5,
    },
  ];

  const lightStops = [
    {
      aqi: 0,
      zenith: { r: 186, g: 228, b: 246 },
      horizon: { r: 232, g: 247, b: 250 },
      particle: { r: 5, g: 150, b: 105 },
      haze: 0.1,
      count: 28,
      radius: 1.5,
    },
    {
      aqi: 75,
      zenith: { r: 202, g: 232, b: 238 },
      horizon: { r: 236, g: 244, b: 226 },
      particle: { r: 101, g: 163, b: 13 },
      haze: 0.22,
      count: 60,
      radius: 1.8,
    },
    {
      aqi: 150,
      zenith: { r: 226, g: 224, b: 208 },
      horizon: { r: 245, g: 230, b: 188 },
      particle: { r: 202, g: 138, b: 4 },
      haze: 0.42,
      count: 110,
      radius: 2.3,
    },
    {
      aqi: 250,
      zenith: { r: 222, g: 202, b: 188 },
      horizon: { r: 238, g: 196, b: 166 },
      particle: { r: 234, g: 88, b: 12 },
      haze: 0.62,
      count: 160,
      radius: 2.7,
    },
    {
      aqi: 350,
      zenith: { r: 210, g: 178, b: 182 },
      horizon: { r: 228, g: 168, b: 174 },
      particle: { r: 225, g: 29, b: 72 },
      haze: 0.78,
      count: 205,
      radius: 3.1,
    },
    {
      aqi: 500,
      zenith: { r: 182, g: 142, b: 150 },
      horizon: { r: 196, g: 132, b: 144 },
      particle: { r: 159, g: 18, b: 57 },
      haze: 0.92,
      count: 245,
      radius: 3.5,
    },
  ];

  const stops = theme === 'light' ? lightStops : darkStops;
  let lower = stops[0];
  let upper = stops[stops.length - 1];
  for (let i = 0; i < stops.length - 1; i++) {
    if (clamped >= stops[i].aqi && clamped <= stops[i + 1].aqi) {
      lower = stops[i];
      upper = stops[i + 1];
      break;
    }
  }
  const t = (clamped - lower.aqi) / Math.max(1, upper.aqi - lower.aqi);

  return {
    zenithColor: lerpRgb(lower.zenith, upper.zenith, t),
    horizonColor: lerpRgb(lower.horizon, upper.horizon, t),
    particleColor: lerpRgb(lower.particle, upper.particle, t),
    hazeOpacity: lerp(lower.haze, upper.haze, t),
    particleCount: Math.round(lerp(lower.count, upper.count, t)),
    avgRadius: lerp(lower.radius, upper.radius, t),
  };
}

export function AirWindowCanvas({
  aqi,
  windSpeed,
  windDirection,
  localHour,
  theme = 'light',
  className = '',
}: AirWindowCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const targetRef = useRef({
    aqi: aqi ?? 65,
    windSpeed: windSpeed ?? 8,
    windDirection: windDirection ?? 250,
    localHour,
    theme,
  });

  useEffect(() => {
    targetRef.current = {
      aqi: aqi ?? 65,
      windSpeed: windSpeed ?? 8,
      windDirection: windDirection ?? 250,
      localHour,
      theme,
    };
  }, [aqi, windSpeed, windDirection, localHour, theme]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = motionQuery.matches;

    const MAX_PARTICLES = 250;
    const particles: Particle[] = Array.from({ length: MAX_PARTICLES }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      radius: 0.6 + Math.random() * 1.4,
      alpha: 0.16 + Math.random() * 0.45,
      speedFactor: 0.45 + Math.random() * 0.95,
      wobblePhase: Math.random() * Math.PI * 2,
      layer: i % 3,
    }));

    const currentState = {
      aqi: targetRef.current.aqi,
      windSpeed: targetRef.current.windSpeed,
      windDirection: targetRef.current.windDirection,
      localHour: targetRef.current.localHour,
    };
    let width = 0;
    let height = 0;
    let rafId = 0;
    let lastTs = performance.now();

    const resize = () => {
      const rect = canvas.parentElement?.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = rect ? rect.width : window.innerWidth;
      height = rect ? rect.height : window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const drawFrame = (dtSec: number, elapsedSec: number) => {
      const smooth = Math.min(1, dtSec * 5);
      currentState.aqi = lerp(currentState.aqi, targetRef.current.aqi, smooth);
      currentState.windSpeed = lerp(currentState.windSpeed, targetRef.current.windSpeed, smooth);
      currentState.windDirection = lerp(
        currentState.windDirection,
        targetRef.current.windDirection,
        smooth
      );
      currentState.localHour = lerp(currentState.localHour, targetRef.current.localHour, smooth);

      const activeTheme = targetRef.current.theme;
      const atmo = aqiToAtmosphere(currentState.aqi, activeTheme);
      const daylight = Math.max(0, Math.sin(((currentState.localHour - 6) / 12) * Math.PI));
      const isNight = currentState.localHour < 6 || currentState.localHour >= 19.5;
      const lift = activeTheme === 'light' ? (isNight ? -18 : daylight * 8) : daylight * 16;

      // 1. Sky backdrop
      const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
      skyGrad.addColorStop(
        0,
        `rgb(${Math.max(10, Math.min(255, atmo.zenithColor.r + lift))}, ${Math.max(
          15,
          Math.min(255, atmo.zenithColor.g + lift)
        )}, ${Math.max(25, Math.min(255, atmo.zenithColor.b + lift))})`
      );
      skyGrad.addColorStop(
        0.7,
        `rgb(${Math.max(10, Math.min(255, atmo.horizonColor.r + lift * 0.6))}, ${Math.max(
          15,
          Math.min(255, atmo.horizonColor.g + lift * 0.6)
        )}, ${Math.max(25, Math.min(255, atmo.horizonColor.b + lift * 0.6))})`
      );
      skyGrad.addColorStop(
        1,
        activeTheme === 'light' ? 'rgb(208, 224, 236)' : '#07131F'
      );
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, width, height);

      // 2. Sun or moon disc diffused by haze
      const orbX = width * (0.2 + (currentState.localHour / 24) * 0.6);
      const orbY = height * (0.24 - daylight * 0.08);
      const orbRadius = Math.max(26, Math.min(44, width * 0.04));
      const orbGlow = ctx.createRadialGradient(orbX, orbY, 2, orbX, orbY, orbRadius * 3.4);
      const orbAlpha = Math.max(0.16, 0.7 - atmo.hazeOpacity * 0.45);
      const orbRgb = isNight ? '226, 240, 250' : activeTheme === 'light' ? '255, 214, 102' : '250, 224, 150';
      orbGlow.addColorStop(0, `rgba(${orbRgb}, ${orbAlpha})`);
      orbGlow.addColorStop(0.35, `rgba(${orbRgb}, ${orbAlpha * 0.38})`);
      orbGlow.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = orbGlow;
      ctx.fillRect(orbX - orbRadius * 3.4, orbY - orbRadius * 3.4, orbRadius * 6.8, orbRadius * 6.8);

      // 3. Layered Illustrated City Skyline dissolving into haze
      const farFade = Math.min(0.9, 0.14 + atmo.hazeOpacity * 0.76);
      const midFade = Math.min(0.68, 0.06 + atmo.hazeOpacity * 0.54);

      const farBase: Rgb = activeTheme === 'light' ? { r: 122, g: 158, b: 186 } : { r: 16, g: 38, b: 58 };
      const midBase: Rgb = activeTheme === 'light' ? { r: 66, g: 104, b: 136 } : { r: 11, g: 28, b: 43 };
      const nearBase: Rgb = activeTheme === 'light' ? { r: 28, g: 58, b: 86 } : { r: 7, g: 19, b: 31 };

      const drawBuildingLayer = (layer: 0 | 1 | 2, baseRgb: Rgb, fadeToHaze: number) => {
        const col = lerpRgb(baseRgb, atmo.horizonColor, fadeToHaze);
        const alpha = layer === 0 ? Math.max(0.16, 0.85 - atmo.hazeOpacity * 0.62) : layer === 1 ? 0.88 : 0.96;

        for (const b of SKYLINE_BUILDINGS) {
          if (b.layer !== layer) continue;
          const bx = b.xFrac * width;
          const bw = b.wFrac * width;
          const bh = b.hFrac * height;
          const by = height - bh;

          ctx.fillStyle = `rgba(${col.r}, ${col.g}, ${col.b}, ${alpha})`;
          ctx.fillRect(bx, by, bw, bh);

          if (b.hasSpire) {
            ctx.fillRect(bx + bw * 0.45, by - bh * 0.12, Math.max(2, bw * 0.1), bh * 0.12);
          }

          if (layer >= 1) {
            const windowVis = (isNight ? 0.52 : activeTheme === 'light' ? 0.22 : 0.14) * Math.max(0.15, 1 - atmo.hazeOpacity * 0.7);
            ctx.fillStyle = activeTheme === 'light' && !isNight
              ? `rgba(226, 244, 255, ${windowVis})`
              : `rgba(250, 224, 150, ${windowVis})`;
            const cols = Math.max(2, Math.floor(bw / 12));
            const rows = Math.max(3, Math.floor(bh / 16));
            for (let r = 0; r < rows; r++) {
              for (let c = 0; c < cols; c++) {
                const hash = (b.windowsSeed * 31 + r * 17 + c * 13) % 11;
                if (hash < 4) {
                  const wx = bx + 5 + c * ((bw - 8) / cols);
                  const wy = by + 8 + r * ((bh - 14) / rows);
                  ctx.fillRect(wx, wy, 3, 5);
                }
              }
            }
          }
        }
      };

      drawBuildingLayer(0, farBase, farFade);

      const midHazeGrad = ctx.createLinearGradient(0, height * 0.35, 0, height);
      midHazeGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
      midHazeGrad.addColorStop(
        0.55,
        `rgba(${atmo.particleColor.r}, ${atmo.particleColor.g}, ${atmo.particleColor.b}, ${
          atmo.hazeOpacity * 0.22
        })`
      );
      midHazeGrad.addColorStop(
        1,
        `rgba(${atmo.horizonColor.r}, ${atmo.horizonColor.g}, ${atmo.horizonColor.b}, ${
          atmo.hazeOpacity * 0.48
        })`
      );
      ctx.fillStyle = midHazeGrad;
      ctx.fillRect(0, 0, width, height);

      drawBuildingLayer(1, midBase, midFade);
      drawBuildingLayer(2, nearBase, Math.min(0.25, atmo.hazeOpacity * 0.22));

      // 4. Drifting Particulate Matter & Wind Motion
      const windRad = (currentState.windDirection * Math.PI) / 180;
      const windDirX = Math.sin(windRad);
      const horizontalSign = Math.abs(windDirX) < 0.25 ? 1 : Math.sign(windDirX);
      const baseSpeed = 0.004 + Math.min(35, currentState.windSpeed) * 0.0017;
      const visibleCount = Math.min(MAX_PARTICLES, atmo.particleCount);

      for (let i = 0; i < visibleCount; i++) {
        const p = particles[i];
        if (!reducedMotion) {
          const layerSpeed = 0.55 + p.layer * 0.35;
          p.x += horizontalSign * baseSpeed * p.speedFactor * layerSpeed * dtSec * 3.0;
          p.y += Math.sin(elapsedSec * 0.7 + p.wobblePhase) * 0.007 * dtSec;
          if (p.x > 1.03) p.x = -0.03;
          if (p.x < -0.03) p.x = 1.03;
          if (p.y > 1.03) p.y = -0.03;
          if (p.y < -0.03) p.y = 1.03;
        }

        const px = p.x * width;
        const py = p.y * height;
        const rad = p.radius * atmo.avgRadius * (0.7 + p.layer * 0.25);

        ctx.beginPath();
        ctx.arc(px, py, rad, 0, Math.PI * 2);
        const alpha = p.alpha * (0.35 + atmo.hazeOpacity * 0.6);
        ctx.fillStyle = `rgba(${atmo.particleColor.r}, ${atmo.particleColor.g}, ${atmo.particleColor.b}, ${Math.min(
          0.7,
          alpha
        )})`;
        ctx.fill();
      }
    };

    resize();
    drawFrame(1, 0);

    const loop = (now: number) => {
      const dtSec = Math.min(0.08, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      if (!document.hidden) {
        drawFrame(dtSec, now / 1000);
      }
      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(loop);
      }
    };

    if (!reducedMotion) {
      rafId = window.requestAnimationFrame(loop);
    }

    const handleMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
      window.cancelAnimationFrame(rafId);
      drawFrame(1, performance.now() / 1000);
      if (!reducedMotion) {
        lastTs = performance.now();
        rafId = window.requestAnimationFrame(loop);
      }
    };

    const observer = new ResizeObserver(resize);
    if (canvas.parentElement) observer.observe(canvas.parentElement);
    window.addEventListener('resize', resize);
    motionQuery.addEventListener('change', handleMotionChange);

    return () => {
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener('resize', resize);
      motionQuery.removeEventListener('change', handleMotionChange);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`absolute inset-0 w-full h-full pointer-events-none ${className}`}
    />
  );
}
