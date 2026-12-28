/* ==========================================================
   ANIMATED 8-FRAME CENTIPEDE CUSTOM CURSOR (ムカデ)
   - Uses clean transparent 8-frame sprite sheets extracted
     from the user's frames:
       assets/centipede-sheet-dark.png   (dark mode)
       assets/centipede-sheet-light.png  (light mode)
   - Segmented chain of nodes trailing behind the mouse via
     lerp + follow-the-leader physics
   - Subtle perpendicular sine-wave undulation so it slithers
     smoothly even when moving slowly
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

    // Easy-to-tune configuration
    const CONFIG = {
        darkSheet: 'assets/centipede-sheet-dark.png',
        lightSheet: 'assets/centipede-sheet-light.png',
        frameCount: 8,         // 8 frames side-by-side (1280x240 -> 160x240 each)
        frameFps: 8,           // Sprite frame animation speed
        nodeCount: 16,         // Segmented chain resolution (head -> tail)
        segmentLen: 7.4,       // Distance between chain nodes (~111px total length)
        spriteWidth: 82,       // Rendered width of each slice band across body
        headLerp: 0.42,        // Smooth head responsiveness to cursor (0..1)
        followLerp: 0.72,      // Smooth follow-the-leader tightening (0..1)
        waveAmp: 2.2,          // Perpendicular sine-wave undulation (px)
        waveFreq: 0.14,        // Temporal wave speed
        wavePhaseStep: 0.52    // Spatial wave phase offset per segment
    };

    // Separate smooth right/left loops? Play clean full cycle with gentle speed
    const FRAME_ORDER = [0, 1, 2, 3, 2, 1, 4, 5, 6, 5, 7, 3];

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

    // Initialize segmented chain nodes
    const startX = width * 0.46;
    const startY = height * 0.46;
    const nodes = Array.from({ length: CONFIG.nodeCount }, (_, i) => ({
        x: startX - i * CONFIG.segmentLen,
        y: startY + Math.sin(i * 0.5) * 3,
        angle: 0
    }));

    // Cursor tracking state
    const mouse = { x: startX, y: startY, hasMoved: false, down: false };
    window.addEventListener('mousemove', (e) => {
        mouse.x = e.clientX;
        mouse.y = e.clientY;
        mouse.hasMoved = true;
    }, { passive: true });
    window.addEventListener('mousedown', () => { mouse.down = true; }, { passive: true });
    window.addEventListener('mouseup', () => { mouse.down = false; }, { passive: true });

    let time = 0;
    let lastTimestamp = performance.now();
    let frameTimer = 0;
    let framePos = 0;
    let rafId = 0;
    let lastHeadX = startX;
    let lastHeadY = startY;

    // Helper: smoothly lerp angle across -PI..PI wrap
    function lerpAngle(current, target, t) {
        let diff = target - current;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        return current + diff * t;
    }

    function render(now) {
        const dt = Math.min(0.05, (now - lastTimestamp) / 1000);
        lastTimestamp = now;

        const isLight = document.body.classList.contains('light-theme');
        const sheet = isLight ? lightSheet : darkSheet;

        ctx.clearRect(0, 0, width, height);
        time += 1;

        // Advance sprite sheet animation frame
        frameTimer += dt;
        if (frameTimer >= 1 / CONFIG.frameFps) {
            frameTimer %= 1 / CONFIG.frameFps;
            framePos = (framePos + 1) % FRAME_ORDER.length;
        }

        // Autonomous gentle figure-8 glide before user first moves mouse
        let targetX = mouse.x;
        let targetY = mouse.y;
        if (!mouse.hasMoved) {
            targetX = width * 0.45 + Math.cos(time * 0.015) * (width * 0.14);
            targetY = height * 0.46 + Math.sin(time * 0.03) * (height * 0.1);
        }

        // 1. Move head toward cursor using lerp
        const head = nodes[0];
        head.x += (targetX - head.x) * (mouse.hasMoved ? CONFIG.headLerp : 0.14);
        head.y += (targetY - head.y) * (mouse.hasMoved ? CONFIG.headLerp : 0.14);

        const hdx = head.x - lastHeadX;
        const hdy = head.y - lastHeadY;
        const speed = Math.hypot(hdx, hdy);
        lastHeadX = head.x;
        lastHeadY = head.y;

        if (speed > 0.2) {
            head.angle = lerpAngle(head.angle, Math.atan2(hdy, hdx), 0.34);
        }

        // 2. Follow-the-leader chain physics + orientation toward ahead segment
        for (let i = 1; i < nodes.length; i++) {
            const prev = nodes[i - 1];
            const curr = nodes[i];
            const dx = prev.x - curr.x;
            const dy = prev.y - curr.y;
            const dist = Math.hypot(dx, dy) || 0.001;
            const angle = Math.atan2(dy, dx);

            // Desired constrained position trailing behind prev node
            const goalX = prev.x - Math.cos(angle) * CONFIG.segmentLen;
            const goalY = prev.y - Math.sin(angle) * CONFIG.segmentLen;

            // Smooth lerp toward constrained position
            curr.x += (goalX - curr.x) * CONFIG.followLerp;
            curr.y += (goalY - curr.y) * CONFIG.followLerp;
            curr.angle = lerpAngle(curr.angle, angle, 0.55);
        }

        // 3. Render active animated sprite frame sliced across chain nodes
        //    with subtle perpendicular sine-wave undulation
        if (sheet.complete && sheet.naturalWidth > 0) {
            const frameW = sheet.naturalWidth / CONFIG.frameCount;
            const frameH = sheet.naturalHeight;
            const activeFrame = FRAME_ORDER[framePos];
            const srcX = activeFrame * frameW;
            const srcSliceH = frameH / nodes.length;

            // Subtle scale pulse when clicking
            const clickScale = mouse.down ? 0.92 : 1;
            const drawW = CONFIG.spriteWidth * clickScale;
            const drawSliceH = CONFIG.segmentLen * 1.38; // Slight overlap eliminates hairline seams

            // Subtle perpendicular wave even when moving slowly
            const amp = CONFIG.waveAmp * (speed > 1 ? 1.15 : 0.85);

            // Draw tail -> head so front armored plates overlap naturally
            for (let i = nodes.length - 1; i >= 0; i--) {
                const n = nodes[i];
                const taperEnv = Math.sin((i / (nodes.length - 1)) * Math.PI); // 0 at head/tail tips
                const wave = Math.sin(time * CONFIG.waveFreq - i * CONFIG.wavePhaseStep) * amp * (0.3 + taperEnv * 0.7);
                const perpX = -Math.sin(n.angle) * wave;
                const perpY = Math.cos(n.angle) * wave;

                ctx.save();
                ctx.translate(n.x + perpX, n.y + perpY);
                // Vertical sprite (head at top = -Y) -> rotate by angle + PI/2 so top faces forward
                ctx.rotate(n.angle + Math.PI / 2);

                ctx.drawImage(
                    sheet,
                    srcX, i * srcSliceH, frameW, srcSliceH + 0.8,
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
