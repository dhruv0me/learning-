/* ==========================================================
   30FPS ANIMATED CENTIPEDE CUSTOM CURSOR (ムカデ)
   - Uses 30-frame motion-interpolated sprite sheets (6x5 grid):
       assets/centipede-sheet-dark.png   (dark mode)
       assets/centipede-sheet-light.png  (light mode)
   - 1.0s seamless loop @ 30fps (zero mirror flips / jumps)
   - Frame-rate-independent lerp + follow-the-leader chain
   - Subtle perpendicular sine-wave undulation even when slow
   - Each slice orients toward the segment ahead of it so the
     head always points in the direction of movement
   - Transparent canvas, pointer-events: none, high z-index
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
        frameCols: 6,          // 6 columns x 5 rows = 30 frames (672x840)
        frameRows: 5,
        frameCount: 30,        // Seamless 1.0s slither cycle
        frameFps: 30,          // True 30fps interpolated animation
        nodeCount: 16,         // Segmented chain resolution (head -> tail)
        segmentLen: 7.4,       // Distance between chain nodes (~111px total length)
        spriteWidth: 82,       // Rendered width of each slice band across body
        headLerp: 0.42,        // Smooth head responsiveness (at 60Hz ref)
        followLerp: 0.72,      // Follow-the-leader tightening (at 60Hz ref)
        waveAmp: 2.2,          // Perpendicular sine-wave undulation (px)
        waveFreq: 8.4,         // Wave speed (radians/sec)
        wavePhaseStep: 0.52    // Spatial phase offset per segment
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
        y: startY + Math.sin(i * 0.5) * 3,
        angle: 0
    }));

    const mouse = { x: startX, y: startY, hasMoved: false, down: false };
    window.addEventListener('mousemove', (e) => {
        mouse.x = e.clientX;
        mouse.y = e.clientY;
        mouse.hasMoved = true;
    }, { passive: true });
    window.addEventListener('mousedown', () => { mouse.down = true; }, { passive: true });
    window.addEventListener('mouseup', () => { mouse.down = false; }, { passive: true });

    let elapsed = 0;
    let lastTimestamp = performance.now();
    let rafId = 0;
    let lastHeadX = startX;
    let lastHeadY = startY;

    function lerpAngle(current, target, t) {
        let diff = target - current;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        return current + diff * t;
    }

    // Frame-rate-independent lerp factor scaled to a 60fps reference
    function dtLerp(factorAt60, dt) {
        return 1 - Math.pow(1 - factorAt60, dt * 60);
    }

    function render(now) {
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTimestamp) / 1000));
        lastTimestamp = now;
        elapsed += dt;

        const isLight = document.body.classList.contains('light-theme');
        const sheet = isLight ? lightSheet : darkSheet;

        ctx.clearRect(0, 0, width, height);

        // Smooth continuous 30fps frame index (loops seamlessly 0..29)
        const frameIdx = Math.floor(elapsed * CONFIG.frameFps) % CONFIG.frameCount;
        const col = frameIdx % CONFIG.frameCols;
        const row = Math.floor(frameIdx / CONFIG.frameCols);

        // Autonomous gentle figure-8 glide before user first moves mouse
        let targetX = mouse.x;
        let targetY = mouse.y;
        if (!mouse.hasMoved) {
            targetX = width * 0.45 + Math.cos(elapsed * 0.9) * (width * 0.14);
            targetY = height * 0.46 + Math.sin(elapsed * 1.8) * (height * 0.1);
        }

        // 1. Lerp head toward cursor
        const head = nodes[0];
        const headK = dtLerp(mouse.hasMoved ? CONFIG.headLerp : 0.14, dt);
        head.x += (targetX - head.x) * headK;
        head.y += (targetY - head.y) * headK;

        const hdx = head.x - lastHeadX;
        const hdy = head.y - lastHeadY;
        const speed = Math.hypot(hdx, hdy) / (dt * 60);
        lastHeadX = head.x;
        lastHeadY = head.y;

        if (speed > 0.18) {
            head.angle = lerpAngle(head.angle, Math.atan2(hdy, hdx), dtLerp(0.34, dt));
        }

        // 2. Follow-the-leader chain physics + orient each segment toward node ahead
        const followK = dtLerp(CONFIG.followLerp, dt);
        const angleK = dtLerp(0.55, dt);
        for (let i = 1; i < nodes.length; i++) {
            const prev = nodes[i - 1];
            const curr = nodes[i];
            const dx = prev.x - curr.x;
            const dy = prev.y - curr.y;
            const angle = Math.atan2(dy, dx);

            const goalX = prev.x - Math.cos(angle) * CONFIG.segmentLen;
            const goalY = prev.y - Math.sin(angle) * CONFIG.segmentLen;

            curr.x += (goalX - curr.x) * followK;
            curr.y += (goalY - curr.y) * followK;
            curr.angle = lerpAngle(curr.angle, angle, angleK);
        }

        // 3. Draw active 30fps interpolated sprite sliced across the chain
        if (sheet.complete && sheet.naturalWidth > 0) {
            const frameW = sheet.naturalWidth / CONFIG.frameCols;
            const frameH = sheet.naturalHeight / CONFIG.frameRows;
            const srcX = col * frameW;
            const srcY = row * frameH;
            const srcSliceH = frameH / nodes.length;

            const clickScale = mouse.down ? 0.92 : 1;
            const drawW = CONFIG.spriteWidth * clickScale;
            const drawSliceH = CONFIG.segmentLen * 1.4; // Overlap prevents hairline seams
            const amp = CONFIG.waveAmp * (speed > 1 ? 1.15 : 0.85);

            for (let i = nodes.length - 1; i >= 0; i--) {
                const n = nodes[i];
                const taperEnv = Math.sin((i / (nodes.length - 1)) * Math.PI);
                const wave = Math.sin(elapsed * CONFIG.waveFreq - i * CONFIG.wavePhaseStep) * amp * (0.3 + taperEnv * 0.7);
                const perpX = -Math.sin(n.angle) * wave;
                const perpY = Math.cos(n.angle) * wave;

                ctx.save();
                ctx.translate(n.x + perpX, n.y + perpY);
                ctx.rotate(n.angle + Math.PI / 2);

                ctx.drawImage(
                    sheet,
                    srcX, srcY + i * srcSliceH, frameW, srcSliceH + 0.8,
                    -drawW * 0.5, -drawSliceH * 0.5, drawW, drawSliceH
                );
                ctx.restore();
            }
        }

        // 4. Tiny crimson precision click dot right at the true pointer coordinate
        if (mouse.hasMoved) {
            ctx.fillStyle = isLight ? '#b8001f' : '#ff1e42';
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
