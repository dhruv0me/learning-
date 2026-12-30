import React, { useEffect, useRef } from "react";

export interface CentipedeCursorProps {
  /** Path to the 6x5 (30-frame) chalk-white skeletal centipede sprite sheet. */
  centipedeSrc?: string;
  /** Path to the light-theme sumi-ink variant (optional). */
  centipedeLightSrc?: string;
  /** Path to the deep crimson flower PNG sprite. */
  flowerSrc?: string;
  /** Grid dimensions for the sprite sheet (use 1x1 for a static PNG). */
  frameCols?: number;
  frameRows?: number;
  /** Fixed sprite frame index to lock the centipede artwork (no internal leg/body wiggle). */
  staticFrame?: number;
  /** Total number of snake segments from head to tail. */
  segmentCount?: number;
  /** Resting arc-length spacing between consecutive segments (px). */
  segmentLength?: number;
  /** Maximum stretch multiplier applied to segment spacing during fast sweeps. */
  maxStretchFactor?: number;
  /** Gradual width taper toward the tail when at rest (0–1). */
  tailShrinkRest?: number;
  /** Additional gradual width taper toward the tail while stretched (0–1). */
  tailShrinkStretch?: number;
  /** Rendered width of the centipede head/front across the chain (px). */
  spriteWidth?: number;
  /** Use sumi-ink dark centipede for light backgrounds. */
  mode?: "dark" | "light";
  /** Hide the native system cursor on fine-pointer desktop devices. */
  hideDefaultCursor?: boolean;
  /** Show a subtle crimson pinpoint dot right at the exact pointer tip. */
  showPointerDot?: boolean;
  /** Additional Tailwind / CSS classes for the overlay canvas. */
  className?: string;
}

interface ChainNode {
  x: number;
  y: number;
  angle: number;
}

interface OrbitFlower {
  angle: number;
  speed: number;
  rx: number;
  ry: number;
  tilt: number;
  size: number;
  rotSpeed: number;
  selfRot: number;
  anchorNode: number;
  trail: Array<{ x: number; y: number; alpha: number }>;
}

interface DriftingPetal {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  spin: number;
  size: number;
  life: number;
  curve: number;
}

function lerpAngle(current: number, target: number, t: number): number {
  let diff = target - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * t;
}

/**
 * Interactive Skeletal Centipede Cursor · Personal v1
 *
 * Canvas-based dark-fantasy cursor featuring the static chalk-white skeletal
 * centipede that stretches smoothly behind pointer movement with gradual
 * back-end shrinking, plus two deep crimson flowers independently orbiting
 * its body with curved petal trails.
 */
export function CentipedeCursor({
  centipedeSrc = "/assets/centipede-body-dark.png",
  centipedeLightSrc = "/assets/centipede-body-light.png",
  flowerSrc = "/assets/centipede-flower-hd.png",
  frameCols = 6,
  frameRows = 5,
  staticFrame = 0,
  segmentCount = 18,
  segmentLength = 7.2,
  maxStretchFactor = 2.6,
  tailShrinkRest = 0.42,
  tailShrinkStretch = 0.36,
  spriteWidth = 92,
  mode = "dark",
  hideDefaultCursor = true,
  showPointerDot = true,
  className = "",
}: CentipedeCursorProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const isFinePointer = window.matchMedia(
      "(hover: hover) and (pointer: fine)"
    ).matches;

    let prevCursorStyle = "";
    if (hideDefaultCursor && isFinePointer && !prefersReducedMotion) {
      prevCursorStyle = document.body.style.cursor;
      document.body.style.cursor = "none";
    }

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = 1;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    // Load original skeletal centipede & deep crimson flower artwork
    const bodyImg = new Image();
    bodyImg.src = mode === "light" ? centipedeLightSrc : centipedeSrc;

    const flowerImg = new Image();
    flowerImg.src = flowerSrc;

    const startX = width * 0.5;
    const startY = height * 0.5;

    const nodes: ChainNode[] = Array.from({ length: segmentCount }, (_, i) => ({
      x: startX - i * segmentLength,
      y: startY + Math.sin(i * 0.42) * 3.5,
      angle: 0,
    }));
    for (let i = 1; i < nodes.length; i++) {
      nodes[i].angle = Math.atan2(
        nodes[i - 1].y - nodes[i].y,
        nodes[i - 1].x - nodes[i].x
      );
    }

    // Two independent deep crimson flowers with distinct orbits & speeds
    const flowers: OrbitFlower[] = [
      {
        angle: 0.3,
        speed: 1.45,
        rx: 50,
        ry: 24,
        tilt: -0.42,
        size: 38,
        rotSpeed: 0.52,
        selfRot: 0,
        anchorNode: Math.min(3, segmentCount - 1),
        trail: [],
      },
      {
        angle: 3.6,
        speed: -1.12,
        rx: 58,
        ry: 28,
        tilt: 0.38,
        size: 31,
        rotSpeed: -0.41,
        selfRot: 1.2,
        anchorNode: Math.min(8, segmentCount - 1),
        trail: [],
      },
    ];

    const petals: DriftingPetal[] = [];
    const headVel = { x: 0, y: 0 };
    const pointer = {
      x: startX,
      y: startY,
      active: false,
      down: false,
      lastMoveAt: 0,
    };

    const handleMouseMove = (e: MouseEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
      pointer.lastMoveAt = performance.now();
    };

    const handleTouchMove = (e: TouchEvent) => {
      const t = e.touches[0];
      if (!t) return;
      pointer.x = t.clientX;
      pointer.y = t.clientY;
      pointer.active = true;
      pointer.lastMoveAt = performance.now();
    };

    const handleDown = () => {
      pointer.down = true;
    };

    const handleUp = () => {
      pointer.down = false;
    };

    window.addEventListener("resize", resize, { passive: true });
    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    window.addEventListener("touchstart", handleTouchMove, { passive: true });
    window.addEventListener("touchmove", handleTouchMove, { passive: true });
    window.addEventListener("mousedown", handleDown, { passive: true });
    window.addEventListener("mouseup", handleUp, { passive: true });
    window.addEventListener("touchend", handleUp, { passive: true });

    let smoothStretch = 0;
    let lastTime = performance.now();
    let rafId = 0;

    const spawnPetal = (x: number, y: number, vx: number, vy: number) => {
      if (petals.length >= 26) petals.shift();
      petals.push({
        x,
        y,
        vx: vx * 0.25 + (Math.random() - 0.5) * 0.45,
        vy: vy * 0.25 + (Math.random() - 0.5) * 0.45 - 0.14,
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.05,
        size: 1.8 + Math.random() * 2.8,
        life: 1,
        curve: (Math.random() - 0.5) * 0.03,
      });
    };

    const drawFlower = (
      x: number,
      y: number,
      scale: number,
      size: number,
      selfRot: number,
      trail: Array<{ x: number; y: number; alpha: number }>
    ) => {
      // Subtle curved motion trail behind each flower
      if (trail.length > 2) {
        ctx.save();
        ctx.lineCap = "round";
        for (let i = 1; i < trail.length; i++) {
          const p0 = trail[i - 1];
          const p1 = trail[i];
          ctx.strokeStyle = `rgba(176, 8, 30, ${(p1.alpha * 0.28).toFixed(3)})`;
          ctx.lineWidth = Math.max(0.6, p1.alpha * 2.2);
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();
        }
        ctx.restore();
      }

      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);

      // Restrained deep crimson atmospheric backing (no neon bloom)
      const grad = ctx.createRadialGradient(0, 0, size * 0.08, 0, 0, size * 0.72);
      grad.addColorStop(0, "rgba(155, 0, 24, 0.26)");
      grad.addColorStop(1, "rgba(155, 0, 24, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.72, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(selfRot);
      if (flowerImg.complete && flowerImg.naturalWidth > 0) {
        const aspect = flowerImg.naturalWidth / flowerImg.naturalHeight;
        const h = size;
        const w = h * aspect;
        ctx.globalAlpha = Math.min(1, 0.72 + (scale - 0.72) * 0.55);
        ctx.drawImage(flowerImg, -w * 0.5, -h * 0.5, w, h);
        ctx.globalAlpha = 1;
      }
      ctx.restore();
    };

    const render = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      ctx.clearRect(0, 0, width, height);

      // 1. Responsive critically-damped spring head locked directly to cursor
      const head = nodes[0];
      if (pointer.active) {
        const spring = 120;
        const damping = 22;
        const ax = (pointer.x - head.x) * spring - headVel.x * damping;
        const ay = (pointer.y - head.y) * spring - headVel.y * damping;
        headVel.x += ax * dt;
        headVel.y += ay * dt;
        head.x += headVel.x * dt;
        head.y += headVel.y * dt;
      }

      const speed = Math.hypot(headVel.x, headVel.y);
      const targetStretch = Math.min(1, Math.max(0, (speed - 18) / 560));
      const stretchRate = targetStretch > smoothStretch ? 12.0 : 4.2;
      smoothStretch +=
        (targetStretch - smoothStretch) * (1 - Math.exp(-stretchRate * dt));
      if (smoothStretch < 0.002 && speed < 4) smoothStretch = 0;

      if (speed > 8) {
        const turnT = 1 - Math.exp(-16 * dt);
        head.angle = lerpAngle(head.angle, Math.atan2(headVel.y, headVel.x), turnT);
      }

      // 2. Kink-free two-pass arc-length chain (stretches cleanly, retracts reliably)
      const targetSegLen =
        segmentLength * (1 + smoothStretch * (maxStretchFactor - 1));
      for (let pass = 0; pass < 2; pass++) {
        for (let i = 1; i < nodes.length; i++) {
          const prev = nodes[i - 1];
          const curr = nodes[i];
          const sx = prev.x - curr.x;
          const sy = prev.y - curr.y;
          const d = Math.hypot(sx, sy) || 0.0001;
          const diff = (d - targetSegLen) / d;
          curr.x += sx * diff;
          curr.y += sy * diff;
        }
      }

      const angleT = 1 - Math.exp(-20 * dt);
      for (let i = 1; i < nodes.length; i++) {
        const prev = nodes[i - 1];
        const curr = nodes[i];
        const dx = prev.x - curr.x;
        const dy = prev.y - curr.y;
        if (dx * dx + dy * dy > 0.25) {
          curr.angle = lerpAngle(curr.angle, Math.atan2(dy, dx), angleT);
        }
      }

      // 3. Independent orbital flowers (continue even when cursor is stationary)
      const backFlowers: Array<() => void> = [];
      const frontFlowers: Array<() => void> = [];

      for (const f of flowers) {
        if (!prefersReducedMotion) {
          f.angle += f.speed * dt;
          f.selfRot += f.rotSpeed * dt;
        }
        const anchor = nodes[f.anchorNode];
        const lx = Math.cos(f.angle) * f.rx;
        const ly = Math.sin(f.angle) * f.ry;
        const cosT = Math.cos(f.tilt);
        const sinT = Math.sin(f.tilt);
        const fx = anchor.x + lx * cosT - ly * sinT;
        const fy = anchor.y + lx * sinT + ly * cosT;
        const depth = Math.sin(f.angle);
        const scale = 0.72 + (depth + 1) * 0.22;

        // Curved trail recording
        const last = f.trail[f.trail.length - 1];
        if (!last || Math.hypot(fx - last.x, fy - last.y) > 2.4) {
          f.trail.push({ x: fx, y: fy, alpha: 1 });
          if (f.trail.length > 14) f.trail.shift();
        }
        for (const tp of f.trail) tp.alpha *= 0.92;

        if (!prefersReducedMotion && Math.random() < 0.16) {
          spawnPetal(fx, fy, -Math.sin(f.angle) * f.speed * 14, Math.cos(f.angle) * f.speed * 10);
        }

        const drawFn = () => drawFlower(fx, fy, scale, f.size, f.selfRot, f.trail);
        if (depth < 0) backFlowers.push(drawFn);
        else frontFlowers.push(drawFn);
      }

      // 4. Gently drifting crimson petals along curved paths
      for (let i = petals.length - 1; i >= 0; i--) {
        const p = petals[i];
        p.x += p.vx;
        p.y += p.vy;
        const vx = p.vx;
        p.vx = vx * Math.cos(p.curve) - p.vy * Math.sin(p.curve);
        p.vy = vx * Math.sin(p.curve) + p.vy * Math.cos(p.curve);
        p.angle += p.spin;
        p.life -= dt * 0.85;
        if (p.life <= 0) {
          petals.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        ctx.fillStyle = `rgba(182, 6, 30, ${(p.life * 0.72).toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size, p.size * 0.42, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      backFlowers.forEach((fn) => fn());

      // 5. Static chalk-white skeletal centipede stretched along trail with gradual tail shrink
      if (bodyImg.complete && bodyImg.naturalWidth > 0) {
        const col = staticFrame % frameCols;
        const row = Math.floor(staticFrame / frameCols);
        const fw = bodyImg.naturalWidth / frameCols;
        const fh = bodyImg.naturalHeight / frameRows;
        const srcSliceH = fh / nodes.length;
        const scalePulse = pointer.down ? 0.93 : 1;
        const baseW = spriteWidth * scalePulse;

        for (let i = nodes.length - 1; i >= 0; i--) {
          const n = nodes[i];
          const u = i / (nodes.length - 1);
          const neighbor = i > 0 ? nodes[i - 1] : nodes[1];
          const actualDist = Math.hypot(neighbor.x - n.x, neighbor.y - n.y);
          const drawSliceH = Math.max(segmentLength * 1.44, actualDist * 1.42);
          const widthScale = Math.max(
            0.3,
            (1 - Math.pow(u, 1.3) * tailShrinkRest) *
              (1 - u * smoothStretch * tailShrinkStretch)
          );
          const drawW = baseW * widthScale;

          ctx.save();
          ctx.translate(n.x, n.y);
          ctx.rotate(n.angle + Math.PI / 2);
          ctx.drawImage(
            bodyImg,
            col * fw,
            row * fh + i * srcSliceH,
            fw,
            srcSliceH + 1.0,
            -drawW * 0.5,
            -drawSliceH * 0.5,
            drawW,
            drawSliceH
          );
          ctx.restore();
        }
      }

      frontFlowers.forEach((fn) => fn());

      // 6. Subtle crimson pinpoint dot at exact pointer position for click accuracy
      if (showPointerDot && pointer.active) {
        ctx.fillStyle = mode === "light" ? "#b8001f" : "#d90429";
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, pointer.down ? 3.2 : 1.9, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!document.hidden) {
        rafId = requestAnimationFrame(render);
      }
    };

    const handleVisibility = () => {
      if (document.hidden) {
        cancelAnimationFrame(rafId);
      } else {
        lastTime = performance.now();
        cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(render);
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);
    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("touchstart", handleTouchMove);
      window.removeEventListener("touchmove", handleTouchMove);
      window.removeEventListener("mousedown", handleDown);
      window.removeEventListener("mouseup", handleUp);
      window.removeEventListener("touchend", handleUp);
      document.removeEventListener("visibilitychange", handleVisibility);
      if (hideDefaultCursor && isFinePointer && !prefersReducedMotion) {
        document.body.style.cursor = prevCursorStyle;
      }
    };
  }, [
    centipedeSrc,
    centipedeLightSrc,
    flowerSrc,
    frameCols,
    frameRows,
    staticFrame,
    segmentCount,
    segmentLength,
    maxStretchFactor,
    tailShrinkRest,
    tailShrinkStretch,
    spriteWidth,
    mode,
    hideDefaultCursor,
    showPointerDot,
  ]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 z-[99999] h-screen w-screen bg-transparent ${className}`}
    />
  );
}

export default CentipedeCursor;
