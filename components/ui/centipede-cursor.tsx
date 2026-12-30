import React, { useEffect, useRef } from "react";

export interface CentipedeCursorProps {
  /** Path to the dead-straight chalk-white skeletal centipede PNG (dark mode). */
  centipedeSrc?: string;
  /** Path to the dead-straight sumi-ink skeletal centipede PNG (light mode). */
  centipedeLightSrc?: string;
  /** Path to the deep crimson flower PNG sprite (optional). */
  flowerSrc?: string;
  /** Total number of elastic segments slicing the centipede from head to tail. */
  segmentCount?: number;
  /** Resting spacing between consecutive segments when cursor is still (px). */
  segmentLength?: number;
  /** Head width across the straight sprite (px). */
  spriteWidth?: number;
  /** Head elastic follow speed (higher = tighter lock). */
  headFollowRate?: number;
  /** Minimum tail follow ratio relative to head (lower = longer elastic stretch). */
  tailFollowMinRatio?: number;
  /** Gradual tail width taper at rest (0–1). */
  tailShrinkRest?: number;
  /** Extra gradual tail width taper while stretching (0–1). */
  tailShrinkStretch?: number;
  /** Maximum number of points stored in the flowing ink line trail. */
  trailMaxPoints?: number;
  /** Use sumi-ink dark centipede and crisp black trail for light backgrounds. */
  mode?: "dark" | "light";
  /** Hide the native system cursor on fine-pointer desktop devices. */
  hideDefaultCursor?: boolean;
  /** Additional Tailwind / CSS classes for the overlay canvas. */
  className?: string;
}

interface ChainNode {
  x: number;
  y: number;
  angle: number;
}

interface TrailPoint {
  x: number;
  y: number;
  alpha: number;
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
  trail: TrailPoint[];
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
 * Straight Elastic Skeletal Centipede Cursor · Personal v1
 *
 * TubesCursor-inspired drop-in React component where the dead-straight skeletal
 * centipede head IS the cursor (zero separate dot, zero internal animation).
 * It stretches elastically behind fast movement while shrinking simultaneously
 * toward the tail and leaving a fading ink ribbon trail alongside two
 * continuously orbiting deep crimson flowers.
 */
export function CentipedeCursor({
  centipedeSrc = "/assets/centipede-straight-dark.png",
  centipedeLightSrc = "/assets/centipede-straight-light.png",
  flowerSrc = "/assets/centipede-flower-hd.png",
  segmentCount = 44,
  segmentLength = 3.9,
  spriteWidth = 50,
  headFollowRate = 30,
  tailFollowMinRatio = 0.22,
  tailShrinkRest = 0.28,
  tailShrinkStretch = 0.62,
  trailMaxPoints = 46,
  mode = "dark",
  hideDefaultCursor = true,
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

    const isLight = mode === "light";
    const bodyImg = new Image();
    bodyImg.src = isLight ? centipedeLightSrc : centipedeSrc;

    const flowerImg = new Image();
    if (flowerSrc) flowerImg.src = flowerSrc;

    const startX = width * 0.5;
    const startY = height * 0.5;

    const nodes: ChainNode[] = Array.from({ length: segmentCount }, (_, i) => ({
      x: startX - i * segmentLength,
      y: startY,
      angle: 0,
    }));

    const resetChainAt = (x: number, y: number, angle: number) => {
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      for (let i = 0; i < nodes.length; i++) {
        nodes[i].x = x - cosA * i * segmentLength;
        nodes[i].y = y - sinA * i * segmentLength;
        nodes[i].angle = angle;
      }
    };

    const flowers: OrbitFlower[] = flowerSrc
      ? [
          {
            angle: 0.3,
            speed: 1.45,
            rx: 46,
            ry: 22,
            tilt: -0.42,
            size: 36,
            rotSpeed: 0.52,
            selfRot: 0,
            anchorNode: Math.min(Math.round((segmentCount - 1) * 0.23), segmentCount - 1),
            trail: [],
          },
          {
            angle: 3.6,
            speed: -1.12,
            rx: 54,
            ry: 26,
            tilt: 0.38,
            size: 30,
            rotSpeed: -0.41,
            selfRot: 1.2,
            anchorNode: Math.min(Math.round((segmentCount - 1) * 0.56), segmentCount - 1),
            trail: [],
          },
        ]
      : [];

    const bodyTrail: TrailPoint[] = [];
    const bodyTrailAlt: TrailPoint[] = [];
    const petals: DriftingPetal[] = [];

    const pointer = {
      x: startX,
      y: startY,
      prevX: startX,
      prevY: startY,
      active: false,
      down: false,
    };

    const updatePointer = (x: number, y: number) => {
      if (!pointer.active) {
        pointer.x = x;
        pointer.y = y;
        pointer.prevX = x;
        pointer.prevY = y;
        pointer.active = true;
        resetChainAt(x, y, 0);
        return;
      }
      pointer.x = x;
      pointer.y = y;
    };

    const handleMouseMove = (e: MouseEvent) => updatePointer(e.clientX, e.clientY);
    const handleTouchMove = (e: TouchEvent) => {
      const t = e.touches[0];
      if (t) updatePointer(t.clientX, t.clientY);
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
      if (petals.length >= 24) petals.shift();
      petals.push({
        x,
        y,
        vx: vx * 0.25 + (Math.random() - 0.5) * 0.45,
        vy: vy * 0.25 + (Math.random() - 0.5) * 0.45 - 0.14,
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.05,
        size: 1.8 + Math.random() * 2.6,
        life: 1,
        curve: (Math.random() - 0.5) * 0.03,
      });
    };

    const drawCentipedeTrail = (
      trail: TrailPoint[],
      widthMult: number,
      alphaMult: number
    ) => {
      if (trail.length < 2) return;
      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (let i = 1; i < trail.length; i++) {
        const p0 = trail[i - 1];
        const p1 = trail[i];
        const t = i / (trail.length - 1);
        const a = p1.alpha * t * alphaMult;
        if (a < 0.01) continue;

        if (isLight) {
          ctx.strokeStyle = `rgba(10, 8, 12, ${(a * 0.74).toFixed(3)})`;
          ctx.lineWidth = Math.max(0.6, a * 4.8 * widthMult);
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();
        } else {
          ctx.strokeStyle = `rgba(176, 8, 30, ${(a * 0.45).toFixed(3)})`;
          ctx.lineWidth = Math.max(1.0, a * 5.6 * widthMult);
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();

          ctx.strokeStyle = `rgba(8, 7, 10, ${(a * 0.94).toFixed(3)})`;
          ctx.lineWidth = Math.max(0.5, a * 2.8 * widthMult);
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();

          ctx.strokeStyle = `rgba(242, 238, 234, ${(a * 0.34).toFixed(3)})`;
          ctx.lineWidth = Math.max(0.4, a * 1.0 * widthMult);
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();
        }
      }
      ctx.restore();
    };

    const drawFlower = (
      x: number,
      y: number,
      scale: number,
      size: number,
      selfRot: number,
      trail: TrailPoint[]
    ) => {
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

      // 1. Centipede head IS the cursor (zero separate dot, zero lag)
      const head = nodes[0];
      let pointerSpeed = 0;
      if (pointer.active) {
        const moveDx = pointer.x - pointer.prevX;
        const moveDy = pointer.y - pointer.prevY;
        const moveDist = Math.hypot(moveDx, moveDy);
        pointerSpeed = moveDist / dt;

        head.x = pointer.x;
        head.y = pointer.y;

        if (moveDist > 1.2) {
          head.angle = lerpAngle(
            head.angle,
            Math.atan2(moveDy, moveDx),
            1 - Math.exp(-20 * dt)
          );
        }
        pointer.prevX = pointer.x;
        pointer.prevY = pointer.y;
      }

      // 2. Elastic TubesCursor-style chain (stretches on sweep, settles dead-straight)
      let totalLen = 0;
      const restTotalLen = segmentLength * (nodes.length - 1);

      for (let i = 1; i < nodes.length; i++) {
        const prev = nodes[i - 1];
        const curr = nodes[i];
        const u = i / (nodes.length - 1);
        const targetX = prev.x - Math.cos(prev.angle) * segmentLength;
        const targetY = prev.y - Math.sin(prev.angle) * segmentLength;
        const followRate =
          headFollowRate * Math.pow(1 - u * (1 - tailFollowMinRatio), 1.35);
        const t = 1 - Math.exp(-followRate * dt);
        curr.x += (targetX - curr.x) * t;
        curr.y += (targetY - curr.y) * t;

        const dx = prev.x - curr.x;
        const dy = prev.y - curr.y;
        const d = Math.hypot(dx, dy);
        totalLen += d;
        if (d > 0.6) {
          curr.angle = lerpAngle(
            curr.angle,
            Math.atan2(dy, dx),
            1 - Math.exp(-24 * dt)
          );
        } else {
          curr.angle = lerpAngle(curr.angle, prev.angle, 1 - Math.exp(-16 * dt));
        }
      }

      const stretchByLen = Math.max(0, (totalLen - restTotalLen) / (restTotalLen * 1.4));
      const stretchBySpeed = Math.max(0, (pointerSpeed - 120) / 1400);
      const targetStretch = Math.min(1, Math.max(stretchByLen, stretchBySpeed * 0.85));
      const stretchRate = targetStretch > smoothStretch ? 10 : 5.5;
      smoothStretch +=
        (targetStretch - smoothStretch) * (1 - Math.exp(-stretchRate * dt));
      if (smoothStretch < 0.002 && pointerSpeed < 5) smoothStretch = 0;

      // 3. Flowing ink trail directly behind the centipede
      const trailDecay = Math.pow(0.945, dt * 60);
      if (pointer.active) {
        const last = bodyTrail[bodyTrail.length - 1];
        if (!last || Math.hypot(head.x - last.x, head.y - last.y) > 2.2) {
          bodyTrail.push({ x: head.x, y: head.y, alpha: 1 });
          if (bodyTrail.length > trailMaxPoints) bodyTrail.shift();

          const tailRef = nodes[Math.floor(nodes.length * 0.35)];
          bodyTrailAlt.push({
            x: tailRef.x - Math.sin(tailRef.angle) * 2.5,
            y: tailRef.y + Math.cos(tailRef.angle) * 2.5,
            alpha: 0.9,
          });
          if (bodyTrailAlt.length > trailMaxPoints) bodyTrailAlt.shift();
        }
      }
      for (const tp of bodyTrail) tp.alpha *= trailDecay;
      for (const tp of bodyTrailAlt) tp.alpha *= trailDecay;

      // 4. Independent orbiting crimson flowers (continuous even when stationary)
      const flowerDecay = Math.pow(0.92, dt * 60);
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

        const last = f.trail[f.trail.length - 1];
        if (!last || Math.hypot(fx - last.x, fy - last.y) > 2.4) {
          f.trail.push({ x: fx, y: fy, alpha: 1 });
          if (f.trail.length > 16) f.trail.shift();
        }
        for (const tp of f.trail) tp.alpha *= flowerDecay;

        if (!prefersReducedMotion && Math.random() < 0.16) {
          spawnPetal(
            fx,
            fy,
            -Math.sin(f.angle) * f.speed * 14,
            Math.cos(f.angle) * f.speed * 10
          );
        }

        const drawFn = () => drawFlower(fx, fy, scale, f.size, f.selfRot, f.trail);
        if (depth < 0) backFlowers.push(drawFn);
        else frontFlowers.push(drawFn);
      }

      // 5. Gently drifting crimson petals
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

      drawCentipedeTrail(bodyTrailAlt, 0.55, 0.48);
      drawCentipedeTrail(bodyTrail, 1.0, 0.95);

      backFlowers.forEach((fn) => fn());

      // 6. Dead-straight HD skeletal centipede sliced along elastic chain
      if (bodyImg.complete && bodyImg.naturalWidth > 0) {
        const nw = bodyImg.naturalWidth;
        const nh = bodyImg.naturalHeight;
        const srcSliceH = nh / nodes.length;
        const baseW = spriteWidth * (pointer.down ? 0.93 : 1);

        for (let i = nodes.length - 1; i >= 0; i--) {
          const n = nodes[i];
          const u = i / (nodes.length - 1);
          const neighbor = i > 0 ? nodes[i - 1] : nodes[1];
          const actualDist = Math.hypot(neighbor.x - n.x, neighbor.y - n.y);
          const widthScale = Math.max(
            0.16,
            (1 - Math.pow(u, 1.35) * tailShrinkRest) *
              (1 - Math.pow(u, 1.05) * smoothStretch * tailShrinkStretch)
          );
          const drawW = baseW * widthScale;
          const subSteps =
            i > 0 ? Math.min(4, Math.max(1, Math.ceil(actualDist / 7))) : 1;
          const drawSliceH = Math.max(
            segmentLength * 1.48,
            (actualDist / subSteps) * 1.55
          );

          for (let s = 0; s < subSteps; s++) {
            const frac = s / subSteps;
            const px = n.x + (neighbor.x - n.x) * frac;
            const py = n.y + (neighbor.y - n.y) * frac;
            ctx.save();
            ctx.translate(px, py);
            ctx.rotate(n.angle + Math.PI / 2);
            ctx.drawImage(
              bodyImg,
              0,
              i * srcSliceH,
              nw,
              srcSliceH + 1.0,
              -drawW * 0.5,
              -drawSliceH * 0.5,
              drawW,
              drawSliceH
            );
            ctx.restore();
          }
        }
      }

      frontFlowers.forEach((fn) => fn());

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
    segmentCount,
    segmentLength,
    spriteWidth,
    headFollowRate,
    tailFollowMinRatio,
    tailShrinkRest,
    tailShrinkStretch,
    trailMaxPoints,
    mode,
    hideDefaultCursor,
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
