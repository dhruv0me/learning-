/* ==========================================================
   STRAIGHT ELASTIC CENTIPEDE CURSOR · PERSONAL V1 (LIVE SITE)
   - Dead-straight HD skeletal centipede (zero internal wiggle/animation)
     (assets/centipede-straight-dark.png / centipede-straight-light.png)
   - The centipede head IS the cursor (no separate dot to chase)
   - Elastic TubesCursor-style trail stretches smoothly behind cursor
     movement in any direction while simultaneously shrinking at the tail
   - Flowing ink ribbon motion trail behind the centipede
     (crisp black line on light mode, shadowed crimson-ink line on dark mode)
   - TWO deep crimson flowers independently orbiting its body
     (assets/centipede-flower-hd.png) with curved motion trails
     and gently drifting petals (even when stationary!)
   - Full mouse & touch support
   - Auto-switches ink contrast: black on pure-white CRT intro,
     white on dark standby screen, matches theme after ENTER
   ========================================================== */

(function () {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const canvas = document.getElementById('centipede-canvas');
    if (!canvas || !isFinePointer || prefersReducedMotion) return;

    const ctx = canvas.getContext('2d');

    const CONFIG = {
        darkBody: 'assets/centipede-straight-dark.png',
        lightBody: 'assets/centipede-straight-light.png',
        flowerSrc: 'assets/centipede-flower-hd.png',
        nodeCount: 44,
        restSegLen: 3.9,
        spriteWidth: 50,
        headFollowRate: 30,
        tailFollowMinRatio: 0.22,
        turnSmoothing: 20,
        tailShrinkRest: 0.28,
        tailShrinkStretch: 0.62,
        trailMaxPoints: 46
    };

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = 1;

    function resize() {
        dpr = Math.min(window.devicePixelRatio || 1, 2.5);
        width = window.innerWidth;
        height = window.innerHeight;
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener('resize', resize, { passive: true });

    const darkBody = new Image();
    const lightBody = new Image();
    const flowerImg = new Image();
    darkBody.src = CONFIG.darkBody;
    lightBody.src = CONFIG.lightBody;
    flowerImg.src = CONFIG.flowerSrc;

    const startX = width * 0.48;
    const startY = height * 0.48;
    const nodes = Array.from({ length: CONFIG.nodeCount }, (_, i) => ({
        x: startX - i * CONFIG.restSegLen,
        y: startY,
        angle: 0
    }));

    function resetChainAt(x, y, angle) {
        const cosA = Math.cos(angle);
        const sinA = Math.sin(angle);
        for (let i = 0; i < nodes.length; i++) {
            nodes[i].x = x - cosA * i * CONFIG.restSegLen;
            nodes[i].y = y - sinA * i * CONFIG.restSegLen;
            nodes[i].angle = angle;
        }
    }

    // Two independent deep crimson flowers with distinct speeds & tilted orbits
    const orbitFlowers = [
        { angle: 0.3, speed: 1.45, rx: 44, ry: 21, tilt: -0.42, size: 34, rotSpeed: 0.52, selfRot: 0, anchor: 10, trail: [] },
        { angle: 3.6, speed: -1.12, rx: 52, ry: 25, tilt: 0.38, size: 28, rotSpeed: -0.41, selfRot: 1.2, anchor: 24, trail: [] }
    ];

    const bodyTrail = [];
    const bodyTrailAlt = [];
    const petals = [];

    const pointer = {
        x: startX,
        y: startY,
        prevX: startX,
        prevY: startY,
        hasMoved: false,
        down: false
    };

    function updatePointer(clientX, clientY) {
        if (!pointer.hasMoved) {
            pointer.x = clientX;
            pointer.y = clientY;
            pointer.prevX = clientX;
            pointer.prevY = clientY;
            pointer.hasMoved = true;
            resetChainAt(clientX, clientY, 0);
            return;
        }
        pointer.x = clientX;
        pointer.y = clientY;
    }

    window.addEventListener('mousemove', (e) => updatePointer(e.clientX, e.clientY), { passive: true });
    window.addEventListener('touchstart', (e) => {
        const t = e.touches[0];
        if (t) updatePointer(t.clientX, t.clientY);
    }, { passive: true });
    window.addEventListener('touchmove', (e) => {
        const t = e.touches[0];
        if (t) updatePointer(t.clientX, t.clientY);
    }, { passive: true });
    window.addEventListener('mousedown', () => { pointer.down = true; }, { passive: true });
    window.addEventListener('mouseup', () => { pointer.down = false; }, { passive: true });

    let smoothStretch = 0;
    let lastTime = performance.now();
    let rafId = 0;

    function lerpAngle(curr, target, t) {
        let diff = target - curr;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        return curr + diff * t;
    }

    function shouldUseLightSheet() {
        const standby = document.getElementById('intro-standby');
        if (standby && standby.classList.contains('open')) return false;
        if (document.body.classList.contains('intro-active')) return true;
        return document.body.classList.contains('light-theme');
    }

    function spawnPetal(x, y, vx, vy) {
        if (petals.length >= 22) petals.shift();
        petals.push({
            x,
            y,
            vx: vx * 0.25 + (Math.random() - 0.5) * 0.4,
            vy: vy * 0.25 + (Math.random() - 0.5) * 0.4 - 0.14,
            angle: Math.random() * Math.PI * 2,
            spin: (Math.random() - 0.5) * 0.05,
            size: 1.6 + Math.random() * 2.5,
            life: 1,
            curve: (Math.random() - 0.5) * 0.03
        });
    }

    function drawCentipedeTrail(trail, isLight, widthMult, alphaMult) {
        if (trail.length < 2) return;
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (let i = 1; i < trail.length; i++) {
            const p0 = trail[i - 1];
            const p1 = trail[i];
            const t = i / (trail.length - 1);
            const a = p1.alpha * t * alphaMult;
            if (a < 0.01) continue;

            if (isLight) {
                // Crisp tapering sumi-ink black trail on light backgrounds
                ctx.strokeStyle = `rgba(10, 8, 12, ${(a * 0.74).toFixed(3)})`;
                ctx.lineWidth = Math.max(0.6, a * 4.8 * widthMult);
                ctx.beginPath();
                ctx.moveTo(p0.x, p0.y);
                ctx.lineTo(p1.x, p1.y);
                ctx.stroke();
            } else {
                // Dark ink ribbon with subtle ash/crimson sheen so it reads clearly on black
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
    }

    function drawFlower(x, y, scale, size, selfRot, trail) {
        if (trail.length > 2) {
            ctx.save();
            ctx.lineCap = 'round';
            for (let i = 1; i < trail.length; i++) {
                const p0 = trail[i - 1];
                const p1 = trail[i];
                ctx.strokeStyle = `rgba(176, 8, 30, ${(p1.alpha * 0.25).toFixed(3)})`;
                ctx.lineWidth = Math.max(0.6, p1.alpha * 2.0);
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

        const grad = ctx.createRadialGradient(0, 0, size * 0.08, 0, 0, size * 0.7);
        grad.addColorStop(0, 'rgba(155, 0, 24, 0.25)');
        grad.addColorStop(1, 'rgba(155, 0, 24, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, size * 0.7, 0, Math.PI * 2);
        ctx.fill();

        ctx.rotate(selfRot);
        if (flowerImg.complete && flowerImg.naturalWidth > 0) {
            const aspect = flowerImg.naturalWidth / flowerImg.naturalHeight;
            const lh = size;
            const lw = lh * aspect;
            ctx.globalAlpha = Math.min(1, 0.74 + (scale - 0.72) * 0.55);
            ctx.drawImage(flowerImg, -lw * 0.5, -lh * 0.5, lw, lh);
            ctx.globalAlpha = 1;
        }
        ctx.restore();
    }

    function render(now) {
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;

        const isLight = shouldUseLightSheet();
        const bodyImg = isLight ? lightBody : darkBody;
        ctx.clearRect(0, 0, width, height);

        // 1. The centipede head IS the cursor (zero lag, no dot to chase)
        const head = nodes[0];
        let pointerSpeed = 0;
        if (pointer.hasMoved) {
            const moveDx = pointer.x - pointer.prevX;
            const moveDy = pointer.y - pointer.prevY;
            const moveDist = Math.hypot(moveDx, moveDy);
            pointerSpeed = moveDist / dt;

            head.x = pointer.x;
            head.y = pointer.y;

            if (moveDist > 1.2) {
                const targetAngle = Math.atan2(moveDy, moveDx);
                head.angle = lerpAngle(head.angle, targetAngle, 1 - Math.exp(-CONFIG.turnSmoothing * dt));
            }
            pointer.prevX = pointer.x;
            pointer.prevY = pointer.y;
        }

        // 2. Elastic TubesCursor-style chain: stretches seamlessly behind cursor
        //    and contracts cleanly back into a dead-straight pose when stopped
        let totalLen = 0;
        const restTotalLen = CONFIG.restSegLen * (nodes.length - 1);

        for (let i = 1; i < nodes.length; i++) {
            const prev = nodes[i - 1];
            const curr = nodes[i];
            const u = i / (nodes.length - 1);
            const targetX = prev.x - Math.cos(prev.angle) * CONFIG.restSegLen;
            const targetY = prev.y - Math.sin(prev.angle) * CONFIG.restSegLen;
            // Tapered follow rate creates true elastic stretching & trailing
            const followRate = CONFIG.headFollowRate * Math.pow(1 - u * (1 - CONFIG.tailFollowMinRatio), 1.35);
            const t = 1 - Math.exp(-followRate * dt);
            curr.x += (targetX - curr.x) * t;
            curr.y += (targetY - curr.y) * t;

            const dx = prev.x - curr.x;
            const dy = prev.y - curr.y;
            const d = Math.hypot(dx, dy);
            totalLen += d;
            if (d > 0.6) {
                curr.angle = lerpAngle(curr.angle, Math.atan2(dy, dx), 1 - Math.exp(-24 * dt));
            } else {
                curr.angle = lerpAngle(curr.angle, prev.angle, 1 - Math.exp(-16 * dt));
            }
        }

        const stretchByLen = Math.max(0, (totalLen - restTotalLen) / (restTotalLen * 1.4));
        const stretchBySpeed = Math.max(0, (pointerSpeed - 120) / 1400);
        const targetStretch = Math.min(1, Math.max(stretchByLen, stretchBySpeed * 0.85));
        const stretchRate = targetStretch > smoothStretch ? 10 : 5.5;
        smoothStretch += (targetStretch - smoothStretch) * (1 - Math.exp(-stretchRate * dt));
        if (smoothStretch < 0.002 && pointerSpeed < 5) smoothStretch = 0;

        // 3. Record flowing ink trail directly behind the centipede (matching the rose trails)
        const trailDecay = Math.pow(0.945, dt * 60);
        if (pointer.hasMoved) {
            const last = bodyTrail[bodyTrail.length - 1];
            if (!last || Math.hypot(head.x - last.x, head.y - last.y) > 2.2) {
                bodyTrail.push({ x: head.x, y: head.y, alpha: 1 });
                if (bodyTrail.length > CONFIG.trailMaxPoints) bodyTrail.shift();

                // Secondary subtle calligraphic whisper line offset slightly from spine
                const tailRef = nodes[Math.floor(nodes.length * 0.35)];
                bodyTrailAlt.push({
                    x: tailRef.x - Math.sin(tailRef.angle) * 2.5,
                    y: tailRef.y + Math.cos(tailRef.angle) * 2.5,
                    alpha: 0.9
                });
                if (bodyTrailAlt.length > CONFIG.trailMaxPoints) bodyTrailAlt.shift();
            }
        }
        for (const tp of bodyTrail) tp.alpha *= trailDecay;
        for (const tp of bodyTrailAlt) tp.alpha *= trailDecay;

        // 4. Independent orbiting crimson flowers (continuous even when stationary)
        const flowerDecay = Math.pow(0.92, dt * 60);
        const backFlowers = [];
        const frontFlowers = [];
        for (const f of orbitFlowers) {
            f.angle += f.speed * dt;
            f.selfRot += f.rotSpeed * dt;
            const anchor = nodes[f.anchor];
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

            if (Math.random() < 0.14) {
                spawnPetal(fx, fy, -Math.sin(f.angle) * f.speed * 14, Math.cos(f.angle) * f.speed * 10);
            }

            const drawFn = () => drawFlower(fx, fy, scale, f.size, f.selfRot, f.trail);
            if (depth < 0) backFlowers.push(drawFn);
            else frontFlowers.push(drawFn);
        }

        // 5. Curved-motion drifting crimson petals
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

        // Draw centipede ink ribbon trails beneath body & flowers
        drawCentipedeTrail(bodyTrailAlt, isLight, 0.55, 0.48);
        drawCentipedeTrail(bodyTrail, isLight, 1.0, 0.95);

        backFlowers.forEach((fn) => fn());

        // 6. Render dead-straight HD skeletal centipede sliced along elastic chain
        if (bodyImg.complete && bodyImg.naturalWidth > 0) {
            const nw = bodyImg.naturalWidth;
            const nh = bodyImg.naturalHeight;
            const srcSliceH = nh / nodes.length;
            const baseW = CONFIG.spriteWidth * (pointer.down ? 0.93 : 1);

            for (let i = nodes.length - 1; i >= 0; i--) {
                const n = nodes[i];
                const u = i / (nodes.length - 1);
                const neighbor = i > 0 ? nodes[i - 1] : nodes[1];
                const actualDist = Math.hypot(neighbor.x - n.x, neighbor.y - n.y);
                const widthScale = Math.max(
                    0.16,
                    (1 - Math.pow(u, 1.35) * CONFIG.tailShrinkRest) *
                    (1 - Math.pow(u, 1.05) * smoothStretch * CONFIG.tailShrinkStretch)
                );
                const drawW = baseW * widthScale;
                const subSteps = i > 0 ? Math.min(4, Math.max(1, Math.ceil(actualDist / 7))) : 1;
                const drawSliceH = Math.max(CONFIG.restSegLen * 1.48, (actualDist / subSteps) * 1.55);

                for (let s = 0; s < subSteps; s++) {
                    const frac = s / subSteps;
                    const px = n.x + (neighbor.x - n.x) * frac;
                    const py = n.y + (neighbor.y - n.y) * frac;
                    ctx.save();
                    ctx.translate(px, py);
                    ctx.rotate(n.angle + Math.PI / 2);
                    ctx.drawImage(
                        bodyImg,
                        0, i * srcSliceH, nw, srcSliceH + 1.0,
                        -drawW * 0.5, -drawSliceH * 0.5, drawW, drawSliceH
                    );
                    ctx.restore();
                }
            }
        }

        frontFlowers.forEach((fn) => fn());

        if (!document.hidden) rafId = requestAnimationFrame(render);
    }

    document.addEventListener('visibilitychange', () => {
        if (document.hidden) cancelAnimationFrame(rafId);
        else {
            lastTime = performance.now();
            cancelAnimationFrame(rafId);
            rafId = requestAnimationFrame(render);
        }
    });

    rafId = requestAnimationFrame(render);
})();
