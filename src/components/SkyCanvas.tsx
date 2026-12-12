import { useEffect, useRef } from 'react';

interface SkyCanvasProps {
  aqi: number | null;
  windSpeed: number | null;
  windDirection: number | null;
  localHour: number;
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

function aqiToAtmosphere(aqi: number): {
  horizonColor: Rgb;
  zenithColor: Rgb;
  particleColor: Rgb;
  hazeOpacity: number;
  particleCount: number;
  avgRadius: number;
} {
  const clamped = Math.max(0, Math.min(500, aqi));

  // Stops calibrated to CPCB palette over deep #07131F canvas
  const stops: Array<{
    aqi: number;
    horizon: Rgb;
    zenith: Rgb;
    particle: Rgb;
    haze: number;
    count: number;
    radius: number;
  }> = [
    {
      aqi: 0,
      zenith: { r: 7, g: 19, b: 31 },
      horizon: { r: 17, g: 56, b: 78 },
      particle: { r: 76, g: 201, b: 240 },
      haze: 0.14,
      count: 34,
      radius: 1.5,
    },
    {
      aqi: 75,
      zenith: { r: 8, g: 23, b: 35 },
      horizon: { r: 28, g: 68, b: 72 },
      particle: { r: 163, g: 230, b: 53 },
      haze: 0.24,
      count: 68,
      radius: 1.9,
    },
    {
      aqi: 150,
      zenith: { r: 14, g: 24, b: 34 },
      horizon: { r: 72, g: 64, b: 34 },
      particle: { r: 250, g: 204, b: 21 },
      haze: 0.38,
      count: 115,
      radius: 2.3,
    },
    {
      aqi: 250,
      zenith: { r: 19, g: 20, b: 30 },
      horizon: { r: 94, g: 54, b: 36 },
      particle: { r: 251, g: 146, b: 60 },
      haze: 0.54,
      count: 160,
      radius: 2.7,
    },
    {
      aqi: 350,
      zenith: { r: 24, g: 16, b: 28 },
      horizon: { r: 96, g: 34, b: 48 },
      particle: { r: 244, g: 63, b: 94 },
      haze: 0.7,
      count: 205,
      radius: 3.1,
    },
    {
      aqi: 500,
      zenith: { r: 22, g: 11, b: 22 },
      horizon: { r: 88, g: 18, b: 38 },
      particle: { r: 255, g: 122, b: 102 },
      haze: 0.85,
      count: 245,
      radius: 3.5,
    },
  ];

  let lower = stops[0];
  let upper = stops[stops.length - 1];
  for (let i = 0; i < stops.length - 1; i++) {
    if (clamped >= stops[i].aqi && clamped <= stops[i + 1].aqi) {
      lower = stops[i];
      upper = stops[i + 1];
      break;
    }
  }

  const span = Math.max(1, upper.aqi - lower.aqi);
  const t = (clamped - lower.aqi) / span;

  return {
    zenithColor: lerpRgb(lower.zenith, upper.zenith, t),
    horizonColor: lerpRgb(lower.horizon, upper.horizon, t),
    particleColor: lerpRgb(lower.particle, upper.particle, t),
    hazeOpacity: lerp(lower.haze, upper.haze, t),
    particleCount: Math.round(lerp(lower.count, upper.count, t)),
    avgRadius: lerp(lower.radius, upper.radius, t),
  };
}

export function SkyCanvas({ aqi, windSpeed, windDirection, localHour }: SkyCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const targetRef = useRef({
    aqi: aqi ?? 55,
    windSpeed: windSpeed ?? 8,
    windDirection: windDirection ?? 250,
    localHour,
  });

  useEffect(() => {
    targetRef.current = {
      aqi: aqi ?? 55,
      windSpeed: windSpeed ?? 8,
      windDirection: windDirection ?? 250,
      localHour,
    };
  }, [aqi, windSpeed, windDirection, localHour]);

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
      alpha: 0.16 + Math.random() * 0.52,
      speedFactor: 0.45 + Math.random() * 0.95,
      wobblePhase: Math.random() * Math.PI * 2,
      layer: i % 3,
    }));

    const currentState = { ...targetRef.current };
    let width = 0;
    let height = 0;
    let rafId = 0;
    let lastTs = performance.now();

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const drawFrame = (dtSec: number, elapsedSec: number) => {
      // Smooth interpolation when city changes or forecast timeline is scrubbed
      const smooth = Math.min(1, dtSec * 4.5);
      currentState.aqi = lerp(currentState.aqi, targetRef.current.aqi, smooth);
      currentState.windSpeed = lerp(currentState.windSpeed, targetRef.current.windSpeed, smooth);
      currentState.windDirection = lerp(
        currentState.windDirection,
        targetRef.current.windDirection,
        smooth
      );
      currentState.localHour = lerp(currentState.localHour, targetRef.current.localHour, smooth);

      const atmo = aqiToAtmosphere(currentState.aqi);

      // Subtle daylight lift around noon while staying true to #07131F dark readability
      const dayLightFactor = Math.max(
        0,
        Math.sin(((currentState.localHour - 6) / 12) * Math.PI)
      );
      const lift = dayLightFactor * 10;

      const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
      skyGrad.addColorStop(
        0,
        `rgb(${Math.min(255, atmo.zenithColor.r + lift * 0.4)}, ${Math.min(
          255,
          atmo.zenithColor.g + lift * 0.7
        )}, ${Math.min(255, atmo.zenithColor.b + lift)})`
      );
      skyGrad.addColorStop(
        0.52,
        `rgb(${Math.min(255, atmo.horizonColor.r + lift * 0.5)}, ${Math.min(
          255,
          atmo.horizonColor.g + lift * 0.6
        )}, ${Math.min(255, atmo.horizonColor.b + lift * 0.7)})`
      );
      skyGrad.addColorStop(1, '#07131F');

      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, width, height);

      // Layered atmospheric haze veils
      const hazeCenters = [
        { x: width * 0.22, y: height * 0.28, r: Math.max(width, height) * 0.46 },
        { x: width * 0.78, y: height * 0.36, r: Math.max(width, height) * 0.5 },
        { x: width * 0.5, y: height * 0.62, r: Math.max(width, height) * 0.55 },
      ];

      for (let i = 0; i < hazeCenters.length; i++) {
        const c = hazeCenters[i];
        const driftX = reducedMotion ? 0 : Math.sin(elapsedSec * 0.14 + i * 2.1) * 32;
        const driftY = reducedMotion ? 0 : Math.cos(elapsedSec * 0.11 + i * 1.4) * 18;
        const grad = ctx.createRadialGradient(
          c.x + driftX,
          c.y + driftY,
          0,
          c.x + driftX,
          c.y + driftY,
          c.r
        );
        const alpha = atmo.hazeOpacity * (i === 2 ? 0.35 : 0.22);
        grad.addColorStop(
          0,
          `rgba(${atmo.particleColor.r}, ${atmo.particleColor.g}, ${atmo.particleColor.b}, ${alpha})`
        );
        grad.addColorStop(1, 'rgba(7, 19, 31, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
      }

      // Wind vector influences horizontal & slight vertical drift
      const windRad = (currentState.windDirection * Math.PI) / 180;
      const windDirX = Math.sin(windRad);
      const horizontalSign = Math.abs(windDirX) < 0.25 ? 1 : Math.sign(windDirX);
      const baseSpeed = 0.004 + Math.min(35, currentState.windSpeed) * 0.0016;

      const visibleCount = Math.min(MAX_PARTICLES, atmo.particleCount);
      for (let i = 0; i < visibleCount; i++) {
        const p = particles[i];
        if (!reducedMotion) {
          const layerSpeed = 0.55 + p.layer * 0.35;
          p.x += horizontalSign * baseSpeed * p.speedFactor * layerSpeed * dtSec * 3.2;
          p.y +=
            Math.sin(elapsedSec * 0.6 + p.wobblePhase) * 0.006 * dtSec +
            (atmo.hazeOpacity > 0.45 ? 0.002 * dtSec : -0.001 * dtSec);

          if (p.x > 1.03) p.x = -0.03;
          if (p.x < -0.03) p.x = 1.03;
          if (p.y > 1.03) p.y = -0.03;
          if (p.y < -0.03) p.y = 1.03;
        }

        const px = p.x * width;
        const py = p.y * height;
        const rad = p.radius * atmo.avgRadius * (0.75 + p.layer * 0.25);

        ctx.beginPath();
        ctx.arc(px, py, rad, 0, Math.PI * 2);
        const alpha = p.alpha * (0.45 + atmo.hazeOpacity * 0.65);
        ctx.fillStyle = `rgba(${atmo.particleColor.r}, ${atmo.particleColor.g}, ${atmo.particleColor.b}, ${Math.min(
          0.75,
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

    window.addEventListener('resize', resize);
    motionQuery.addEventListener('change', handleMotionChange);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      motionQuery.removeEventListener('change', handleMotionChange);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 -z-10 pointer-events-none"
    />
  );
}
