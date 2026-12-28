/* ==========================================================
   HD SKELETAL CENTIPEDE CURSOR · PERSONAL V1 (LIVE SITE)
   - Separated HD chalk-white / sumi-ink skeletal centipede
     (assets/centipede-body-dark.png / centipede-body-light.png)
   - TWO deep crimson flowers independently orbiting its body
     (assets/centipede-flower-hd.png) with curved motion trails
     and gently drifting petals (even when stationary!)
   - Critically-damped spring steering + 2-pass snake relaxation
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
        darkBody: 'assets/centipede-body-dark.png',
        lightBody: 'assets/centipede-body-light.png',
        flowerSrc: 'assets/centipede-flower-hd.png',
        frameCols: 6,
        frameRows: 5,
        frameCount: 30,
        frameFps: 30,
        nodeCount: 18,
        segmentLen: 6.8,
        spriteWidth: 84,
        headSpring: 48,
        headDamping: 11.2,
        turnSmoothing: 10.5,
        waveAmpBase: 1.9,
        waveFreq: 7.4,
        wavePhaseStep: 0.45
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

    const startX = width * 0.46;
    const startY = height * 0.46;
    const nodes = Array.from({ length: CONFIG.nodeCount }, (_, i) => ({
        x: startX - i * CONFIG.segmentLen,
        y: startY + Math.sin(i * 0.45) * 4,
        angle: 0
    }));

    // Two independent deep crimson flowers with distinct speeds & tilted orbits
    const orbitFlowers = [
        { angle: 0.3, speed: 1.45, rx: 44, ry: 21, tilt: -0.42, size: 34, rotSpeed: 0.52, selfRot: 0, anchor: 3, trail: [] },
        { angle: 3.6, speed: -1.12, rx: 52, ry: 25, tilt: 0.38, size: 28, rotSpeed: -0.41, selfRot: 1.2, anchor: 8, trail: [] }
    ];

    const petals = [];
    const headVel = { x: 0, y: 0 };
    const pointer = { x: startX, y: startY, hasMoved: false, down: false, lastMove: 0 };

    window.addEventListener('mousemove', (e) => {
        pointer.x = e.clientX;
        pointer.y = e.clientY;
        pointer.hasMoved = true;
        pointer.lastMove = performance.now();
    }, { passive: true });
    window.addEventListener('touchmove', (e) => {
        const t = e.touches[0];
        if (!t) return;
        pointer.x = t.clientX;
        pointer.y = t.clientY;
        pointer.hasMoved = true;
        pointer.lastMove = performance.now();
    }, { passive: true });
    window.addEventListener('mousedown', () => { pointer.down = true; }, { passive: true });
    window.addEventListener('mouseup', () => { pointer.down = false; }, { passive: true });

    let elapsed = 0;
    let wavePhase = 0;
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
        const dt = Math.min(0.033, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;
        elapsed += dt;

        const isLight = shouldUseLightSheet();
        const bodySheet = isLight ? lightBody : darkBody;
        ctx.clearRect(0, 0, width, height);

        const idle = !pointer.hasMoved || now - pointer.lastMove > 1800;
        let targetX = pointer.x;
        let targetY = pointer.y;
        if (!pointer.hasMoved) {
            targetX = width * 0.5 + Math.cos(elapsed * 0.78) * (width * 0.15);
            targetY = height * 0.46 + Math.sin(elapsed * 1.56) * (height * 0.1);
        } else if (idle) {
            targetX += Math.cos(elapsed * 1.2) * 7;
            targetY += Math.sin(elapsed * 1.7) * 5;
        }

        // 1. Critically-damped spring steering on head
        const head = nodes[0];
        const ax = (targetX - head.x) * CONFIG.headSpring - headVel.x * CONFIG.headDamping;
        const ay = (targetY - head.y) * CONFIG.headSpring - headVel.y * CONFIG.headDamping;
        headVel.x += ax * dt;
        headVel.y += ay * dt;
        head.x += headVel.x * dt;
        head.y += headVel.y * dt;

        const speed = Math.hypot(headVel.x, headVel.y);
        wavePhase += dt * (4.6 + Math.min(6.8, speed * 0.015));

        if (speed > 6) {
            head.angle = lerpAngle(head.angle, Math.atan2(headVel.y, headVel.x), 1 - Math.exp(-CONFIG.turnSmoothing * dt));
        }

        // 2. Two-pass arc-length snake chain relaxation
        const segLen = CONFIG.segmentLen;
        for (let pass = 0; pass < 2; pass++) {
            for (let i = 1; i < nodes.length; i++) {
                const prev = nodes[i - 1];
                const curr = nodes[i];
                const sx = prev.x - curr.x;
                const sy = prev.y - curr.y;
                const d = Math.hypot(sx, sy) || 0.0001;
                const diff = (d - segLen) / d;
                curr.x += sx * diff;
                curr.y += sy * diff;
            }
        }

        const angleT = 1 - Math.exp(-18 * dt);
        for (let i = 1; i < nodes.length; i++) {
            const prev = nodes[i - 1];
            const curr = nodes[i];
            curr.angle = lerpAngle(curr.angle, Math.atan2(prev.y - curr.y, prev.x - curr.x), angleT);
        }

        // 3. Independent orbiting crimson flowers (continuous even when stationary)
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
                if (f.trail.length > 13) f.trail.shift();
            }
            for (const tp of f.trail) tp.alpha *= 0.92;

            if (Math.random() < 0.14) {
                spawnPetal(fx, fy, -Math.sin(f.angle) * f.speed * 14, Math.cos(f.angle) * f.speed * 10);
            }

            const drawFn = () => drawFlower(fx, fy, scale, f.size, f.selfRot, f.trail);
            if (depth < 0) backFlowers.push(drawFn);
            else frontFlowers.push(drawFn);
        }

        // 4. Curved-motion drifting crimson petals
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

        // 5. Render HD skeletal centipede sliced along chain at 30fps
        if (bodySheet.complete && bodySheet.naturalWidth > 0) {
            const frameIdx = Math.floor(elapsed * CONFIG.frameFps) % CONFIG.frameCount;
            const col = frameIdx % CONFIG.frameCols;
            const row = Math.floor(frameIdx / CONFIG.frameCols);
            const fw = bodySheet.naturalWidth / CONFIG.frameCols;
            const fh = bodySheet.naturalHeight / CONFIG.frameRows;
            const srcSliceH = fh / nodes.length;
            const drawW = CONFIG.spriteWidth * (pointer.down ? 0.93 : 1);
            const drawSliceH = segLen * 1.48;
            const waveAmp = CONFIG.waveAmpBase + Math.min(2.6, speed * 0.008);

            for (let i = nodes.length - 1; i >= 0; i--) {
                const n = nodes[i];
                const u = i / (nodes.length - 1);
                const env = Math.pow(Math.sin(u * Math.PI), 0.78);
                const wave = Math.sin(wavePhase - i * CONFIG.wavePhaseStep) * waveAmp * env;
                const perpX = -Math.sin(n.angle) * wave;
                const perpY = Math.cos(n.angle) * wave;

                ctx.save();
                ctx.translate(n.x + perpX, n.y + perpY);
                ctx.rotate(n.angle + Math.PI / 2);
                ctx.drawImage(
                    bodySheet,
                    col * fw, row * fh + i * srcSliceH, fw, srcSliceH + 0.9,
                    -drawW * 0.5, -drawSliceH * 0.5, drawW, drawSliceH
                );
                ctx.restore();
            }
        }

        frontFlowers.forEach((fn) => fn());

        if (pointer.hasMoved) {
            ctx.fillStyle = isLight ? '#c40020' : '#ff1738';
            ctx.beginPath();
            ctx.arc(pointer.x, pointer.y, pointer.down ? 3.2 : 1.9, 0, Math.PI * 2);
            ctx.fill();
        }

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
