/* ==========================================================
   LIQUID-SMOOTH SNAKE-PHYSICS 30FPS CENTIPEDE CURSOR (ムカデ)
   - Smooth critically-damped velocity steering on head (no snaps!)
   - Second-order arc-length constrained chain with 2 relaxation
     passes so body segments glide cleanly along the exact curve
     the head swept — true snake locomotion
   - Traveling perpendicular sinusoidal wave even at low speed
   - 30-frame motion-interpolated sprite sheets (6x5 @ 30fps)
   - Automatically matches pure-white CRT intro (dark ink sheet)
     and switches smoothly to portfolio theme after ENTER
   ========================================================== */

(function () {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const canvas = document.getElementById('centipede-canvas');
    if (!canvas || !isFinePointer || prefersReducedMotion) return;

    const ctx = canvas.getContext('2d');

    const CONFIG = {
        darkSheet: 'assets/centipede-sheet-dark.png',
        lightSheet: 'assets/centipede-sheet-light.png',
        frameCols: 6,
        frameRows: 5,
        frameCount: 30,
        frameFps: 30,
        nodeCount: 18,          // Denser chain = silkier organic curves!
        segmentLen: 6.4,        // ~109px total coiled length
        spriteWidth: 80,
        headSpring: 48,         // Smooth spring acceleration toward pointer
        headDamping: 11.2,      // Critically damped (zero robotic overshoot/jitter)
        turnSmoothing: 10.5,    // Liquid heading rotation speed (rad/sec)
        waveAmpBase: 1.85,      // Gentle continuous lateral wave (even when slow)
        waveAmpSpeed: 0.14,     // Subtle boost when gliding faster
        waveFreq: 7.4,          // Smooth traveling sine speed (rad/sec)
        wavePhaseStep: 0.44     // Spatial wave phase per segment
    };

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = 1;

    function resize() {
        dpr = Math.min(window.devicePixelRatio || 1, 2);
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

    const darkSheet = new Image();
    const lightSheet = new Image();
    darkSheet.src = CONFIG.darkSheet;
    lightSheet.src = CONFIG.lightSheet;

    const startX = width * 0.46;
    const startY = height * 0.46;
    const nodes = Array.from({ length: CONFIG.nodeCount }, (_, i) => ({
        x: startX - i * CONFIG.segmentLen,
        y: startY + Math.sin(i * 0.45) * 4,
        angle: 0
    }));

    const headVel = { x: 0, y: 0 };
    const mouse = { x: startX, y: startY, hasMoved: false, down: false };

    window.addEventListener('mousemove', (e) => {
        mouse.x = e.clientX;
        mouse.y = e.clientY;
        mouse.hasMoved = true;
    }, { passive: true });
    window.addEventListener('mousedown', () => { mouse.down = true; }, { passive: true });
    window.addEventListener('mouseup', () => { mouse.down = false; }, { passive: true });

    let elapsed = 0;
    let wavePhase = 0;
    let lastTimestamp = performance.now();
    let rafId = 0;

    function lerpAngle(current, target, t) {
        let diff = target - current;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        return current + diff * t;
    }

    // Use sumi-ink centipede on pure-white CRT intro screen, white ink on dark standby screen,
    // and match active portfolio theme after ENTER
    function shouldUseLightSheet() {
        const standby = document.getElementById('intro-standby');
        if (standby && standby.classList.contains('open')) return false;
        if (document.body.classList.contains('intro-active')) return true;
        return document.body.classList.contains('light-theme');
    }

    function render(now) {
        const dt = Math.min(0.033, Math.max(0.001, (now - lastTimestamp) / 1000));
        lastTimestamp = now;
        elapsed += dt;

        const isLight = shouldUseLightSheet();
        const sheet = isLight ? lightSheet : darkSheet;

        ctx.clearRect(0, 0, width, height);

        const frameIdx = Math.floor(elapsed * CONFIG.frameFps) % CONFIG.frameCount;
        const col = frameIdx % CONFIG.frameCols;
        const row = Math.floor(frameIdx / CONFIG.frameCols);

        // Autonomous smooth Lissajous curve before first pointer movement
        let targetX = mouse.x;
        let targetY = mouse.y;
        if (!mouse.hasMoved) {
            targetX = width * 0.5 + Math.cos(elapsed * 0.85) * (width * 0.16);
            targetY = height * 0.46 + Math.sin(elapsed * 1.7) * (height * 0.11);
        }

        // 1. Critically-damped spring-steering head (liquid-smooth acceleration & deceleration)
        const head = nodes[0];
        const dx = targetX - head.x;
        const dy = targetY - head.y;
        const ax = dx * CONFIG.headSpring - headVel.x * CONFIG.headDamping;
        const ay = dy * CONFIG.headSpring - headVel.y * CONFIG.headDamping;
        headVel.x += ax * dt;
        headVel.y += ay * dt;
        head.x += headVel.x * dt;
        head.y += headVel.y * dt;

        const speed = Math.hypot(headVel.x, headVel.y);
        // Smooth wave phase advances continuously (faster when gliding quickly, gentle idle sway)
        wavePhase += dt * (CONFIG.waveFreq * 0.65 + Math.min(7.5, speed * 0.015));

        if (speed > 8) {
            const desiredAngle = Math.atan2(headVel.y, headVel.x);
            const turnT = 1 - Math.exp(-CONFIG.turnSmoothing * dt);
            head.angle = lerpAngle(head.angle, desiredAngle, turnT);
        }

        // 2. Two-pass arc-length-constrained snake chain relaxation (zero bunching or jitter!)
        const segLen = CONFIG.segmentLen;
        for (let pass = 0; pass < 2; pass++) {
            for (let i = 1; i < nodes.length; i++) {
                const prev = nodes[i - 1];
                const curr = nodes[i];
                const sx = prev.x - curr.x;
                const sy = prev.y - curr.y;
                const d = Math.hypot(sx, sy) || 0.0001;
                // Strictly maintain exact curve length between consecutive nodes
                const diff = (d - segLen) / d;
                curr.x += sx * diff;
                curr.y += sy * diff;
            }
        }

        // 3. Orient every segment smoothly along the tangent pointing to the segment ahead
        const angleT = 1 - Math.exp(-18 * dt);
        for (let i = 1; i < nodes.length; i++) {
            const prev = nodes[i - 1];
            const curr = nodes[i];
            const targetA = Math.atan2(prev.y - curr.y, prev.x - curr.x);
            curr.angle = lerpAngle(curr.angle, targetA, angleT);
        }

        // 4. Render 30fps sprite frame warped along chain with traveling perpendicular sine wave
        if (sheet.complete && sheet.naturalWidth > 0) {
            const frameW = sheet.naturalWidth / CONFIG.frameCols;
            const frameH = sheet.naturalHeight / CONFIG.frameRows;
            const srcX = col * frameW;
            const srcY = row * frameH;
            const srcSliceH = frameH / nodes.length;

            const clickScale = mouse.down ? 0.92 : 1;
            const drawW = CONFIG.spriteWidth * clickScale;
            const drawSliceH = segLen * 1.48; // Seamless band overlap
            const waveAmp = CONFIG.waveAmpBase + Math.min(2.6, speed * 0.006 * CONFIG.waveAmpSpeed * 12);

            for (let i = nodes.length - 1; i >= 0; i--) {
                const n = nodes[i];
                const u = i / (nodes.length - 1);
                // Smooth envelope keeps head tip locked cleanly on pointer while body undulates like a snake
                const env = Math.pow(Math.sin(u * Math.PI), 0.78);
                const wave = Math.sin(wavePhase - i * CONFIG.wavePhaseStep) * waveAmp * env;
                const perpX = -Math.sin(n.angle) * wave;
                const perpY = Math.cos(n.angle) * wave;

                ctx.save();
                ctx.translate(n.x + perpX, n.y + perpY);
                ctx.rotate(n.angle + Math.PI / 2);

                ctx.drawImage(
                    sheet,
                    srcX, srcY + i * srcSliceH, frameW, srcSliceH + 0.9,
                    -drawW * 0.5, -drawSliceH * 0.5, drawW, drawSliceH
                );
                ctx.restore();
            }
        }

        // 5. Crisp precision crimson dot at true pointer coordinate
        if (mouse.hasMoved) {
            ctx.fillStyle = isLight ? '#c40020' : '#ff1738';
            ctx.beginPath();
            ctx.arc(mouse.x, mouse.y, mouse.down ? 3.2 : 1.9, 0, Math.PI * 2);
            ctx.fill();
        }

        if (!document.hidden) {
            rafId = requestAnimationFrame(render);
        }
    }

    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            cancelAnimationFrame(rafId);
        } else {
            lastTimestamp = performance.now();
            cancelAnimationFrame(rafId);
            rafId = requestAnimationFrame(render);
        }
    });

    rafId = requestAnimationFrame(render);
})();
