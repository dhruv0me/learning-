/* ==========================================================
   CURSOR-FOLLOWING EXACT TOKYO GHOUL CENTIPEDE (ムカデ)
   + REVOLVING CRIMSON FLOWERS (from user's exact illustration)
   - Uses transparent cutouts:
       assets/centipede-dark.png   (white ink, dark mode)
       assets/centipede-light.png  (sumi ink, light mode)
       assets/centipede-flower.png (crimson spider lily)
   - Compact sleek size (~132px wide)
   - Real sinusoidal strip-wave animation so the exact artwork
     slithers organically as it follows your cursor
   - 3 depth-sorted revolving crimson blossoms orbiting it
   ========================================================== */

(function () {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const canvas = document.getElementById('centipede-canvas');
    if (!canvas || !isFinePointer || prefersReducedMotion) return;

    const ctx = canvas.getContext('2d');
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

    // Load exact extracted sprites
    const darkImg = new Image();
    const lightImg = new Image();
    const lilyImg = new Image();
    let readyCount = 0;

    function onAssetLoad() {
        readyCount += 1;
    }
    darkImg.onload = onAssetLoad;
    lightImg.onload = onAssetLoad;
    lilyImg.onload = onAssetLoad;
    darkImg.src = 'assets/centipede-dark.png';
    lightImg.src = 'assets/centipede-light.png';
    lilyImg.src = 'assets/centipede-flower.png';

    // Compact sleek dimensions (decreased size as requested)
    const SPRITE_W = 132;
    const SPRITE_H = 81; // Matches 480x293 aspect ratio

    // Cursor tracking + smooth autonomous idle glide
    const pos = {
        x: width * 0.44,
        y: height * 0.46,
        vx: 0,
        vy: 0,
        angle: -0.1,
        flip: 1
    };

    const target = {
        x: width * 0.44,
        y: height * 0.46,
        hasMouse: false,
        lastMove: 0
    };

    window.addEventListener('mousemove', (e) => {
        target.x = e.clientX;
        target.y = e.clientY;
        target.hasMouse = true;
        target.lastMove = performance.now();
    }, { passive: true });

    // Tight revolving crimson spider-lily & rose orbits around the centipede
    const orbitFlowers = [
        { angle: 0.2, speed: 0.032, rx: 48, ry: 20, tilt: -0.32, size: 38, kind: 'lily' },
        { angle: 2.35, speed: 0.026, rx: 56, ry: 24, tilt: 0.36, size: 17, kind: 'rose' },
        { angle: 4.45, speed: -0.029, rx: 42, ry: 18, tilt: 0.16, size: 14, kind: 'rose' }
    ];

    const sparks = [];
    let time = 0;
    let rafId = 0;

    function spawnSpark(x, y) {
        if (sparks.length > 26) sparks.shift();
        sparks.push({
            x,
            y,
            vx: (Math.random() - 0.5) * 0.65,
            vy: (Math.random() - 0.5) * 0.65 - 0.18,
            life: 1,
            size: 1.2 + Math.random() * 2.1,
            angle: Math.random() * Math.PI * 2
        });
    }

    function drawRose(size, alpha) {
        for (let ring = 0; ring < 2; ring++) {
            const count = ring === 0 ? 5 : 4;
            const r = size * (ring === 0 ? 0.85 : 0.5);
            for (let i = 0; i < count; i++) {
                const a = (i / count) * Math.PI * 2 + ring * 0.55;
                ctx.save();
                ctx.rotate(a);
                ctx.fillStyle = ring === 0
                    ? `rgba(184, 0, 28, ${alpha * 0.92})`
                    : `rgba(242, 26, 58, ${alpha * 0.98})`;
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.bezierCurveTo(r * 0.3, -r * 0.6, r * 1.05, -r * 0.42, r * 0.92, r * 0.1);
                ctx.bezierCurveTo(r * 0.62, r * 0.46, r * 0.2, r * 0.28, 0, 0);
                ctx.fill();
                ctx.restore();
            }
        }
        ctx.fillStyle = `rgba(92, 0, 14, ${alpha})`;
        ctx.beginPath();
        ctx.arc(0, 0, size * 0.16, 0, Math.PI * 2);
        ctx.fill();
    }

    function drawOrbitBloom(f, isLight) {
        ctx.save();
        ctx.translate(f.wx, f.wy);
        ctx.scale(f.scale, f.scale);

        // Soft crimson halo
        const r = f.kind === 'lily' ? f.size * 0.72 : f.size * 1.25;
        const glow = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r);
        glow.addColorStop(0, isLight ? 'rgba(184, 0, 31, 0.22)' : 'rgba(217, 4, 41, 0.38)');
        glow.addColorStop(1, 'rgba(217, 4, 41, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();

        const alpha = Math.min(1, 0.68 + (f.scale - 0.7) * 0.6);
        ctx.rotate(f.rot);

        if (f.kind === 'lily' && lilyImg.complete && lilyImg.naturalWidth > 0) {
            ctx.globalAlpha = alpha;
            const aspect = lilyImg.naturalWidth / lilyImg.naturalHeight;
            const lh = f.size * 1.25;
            const lw = lh * aspect;
            ctx.drawImage(lilyImg, -lw * 0.5, -lh * 0.5, lw, lh);
            ctx.globalAlpha = 1;
        } else {
            drawRose(f.size * 0.72, alpha);
        }

        ctx.restore();
    }

    // Draw the exact centipede illustration sliced into smooth undulating strips
    function drawAnimatedCentipede(img, speed, isLight) {
        if (!img.complete || img.naturalWidth === 0) return;

        const strips = 18;
        const sw = img.naturalWidth / strips;
        const dw = SPRITE_W / strips;
        const waveAmp = 2.6 + Math.min(4.2, speed * 0.55);
        const waveFreq = 0.095 + Math.min(0.08, speed * 0.01);

        ctx.save();
        ctx.translate(pos.x, pos.y);
        ctx.rotate(pos.angle);
        ctx.scale(pos.flip, 1);

        // Subtle atmospheric backing glow on dark mode so fine white ink pops
        if (!isLight) {
            ctx.shadowColor = 'rgba(217, 4, 41, 0.22)';
            ctx.shadowBlur = 10;
        }

        for (let i = 0; i < strips; i++) {
            const sx = i * sw;
            const dx = -SPRITE_W * 0.5 + i * dw;
            // Living sinusoidal slither wave rippling from head (right) to tail (left)
            const tNorm = i / (strips - 1);
            const ripple = Math.sin(time * waveFreq + tNorm * 5.2) * waveAmp * (1 - Math.abs(tNorm - 0.45) * 0.35);
            const breath = Math.cos(time * 0.045 + tNorm * 2.4) * 0.9;
            ctx.drawImage(
                img,
                sx, 0, sw + 0.5, img.naturalHeight,
                dx, -SPRITE_H * 0.5 + ripple + breath, dw + 0.7, SPRITE_H
            );
        }

        ctx.shadowBlur = 0;
        ctx.restore();
    }

    function updateAndRender() {
        const isLight = document.body.classList.contains('light-theme');
        ctx.clearRect(0, 0, width, height);

        time += 1;

        if (readyCount >= 2) {
            const now = performance.now();
            let goalX = target.x;
            let goalY = target.y;

            if (!target.hasMouse || now - target.lastMove > 3500) {
                goalX = width * 0.48 + Math.cos(time * 0.011) * (width * 0.2);
                goalY = height * 0.46 + Math.sin(time * 0.022) * (height * 0.14);
            } else {
                // Rest slightly offset beside cursor so it never covers buttons/text
                goalX += Math.cos(time * 0.018) * 18;
                goalY += Math.sin(time * 0.02) * 12;
            }

            const dx = goalX - pos.x;
            const dy = goalY - pos.y;
            const dist = Math.hypot(dx, dy);
            const maxSpeed = 8.5;
            const move = Math.min(maxSpeed, dist * 0.075);

            if (dist > 0.8) {
                pos.vx = (dx / dist) * move;
                pos.vy = (dy / dist) * move;
                pos.x += pos.vx;
                pos.y += pos.vy;

                // Keep centipede upright & facing smoothly toward movement direction
                if (Math.abs(pos.vx) > 0.25) {
                    const desiredFlip = pos.vx >= 0 ? 1 : -1;
                    pos.flip += (desiredFlip - pos.flip) * 0.12;
                }
                const tiltTarget = Math.max(-0.42, Math.min(0.42, (pos.vy / (Math.abs(pos.vx) + 3.5)) * 0.65));
                pos.angle += (tiltTarget - pos.angle) * 0.08;
            } else {
                pos.vx *= 0.9;
                pos.vy *= 0.9;
                pos.angle += (0 - pos.angle) * 0.04;
            }

            const speed = Math.hypot(pos.vx, pos.vy);

            // Compute tilted 3D orbits for revolving crimson flowers
            const backFlowers = [];
            const frontFlowers = [];
            for (const f of orbitFlowers) {
                f.angle += f.speed;
                const lx = Math.cos(f.angle) * f.rx;
                const ly = Math.sin(f.angle) * f.ry;
                const cosT = Math.cos(f.tilt);
                const sinT = Math.sin(f.tilt);
                const wx = pos.x + lx * cosT - ly * sinT;
                const wy = pos.y + lx * sinT + ly * cosT;
                const depth = Math.sin(f.angle);
                const scale = 0.72 + (depth + 1) * 0.22;

                if (Math.random() < 0.16) spawnSpark(wx, wy);

                const obj = { wx, wy, scale, size: f.size, rot: f.angle * 0.75, kind: f.kind };
                if (depth < 0) backFlowers.push(obj);
                else frontFlowers.push(obj);
            }

            // Trailing crimson sparks/petals
            for (let i = sparks.length - 1; i >= 0; i--) {
                const sp = sparks[i];
                sp.x += sp.vx;
                sp.y += sp.vy;
                sp.life -= 0.028;
                if (sp.life <= 0) {
                    sparks.splice(i, 1);
                    continue;
                }
                ctx.save();
                ctx.translate(sp.x, sp.y);
                ctx.rotate(sp.angle);
                ctx.fillStyle = isLight
                    ? `rgba(184, 0, 31, ${sp.life * 0.55})`
                    : `rgba(217, 4, 41, ${sp.life * 0.68})`;
                ctx.beginPath();
                ctx.ellipse(0, 0, sp.size, sp.size * 0.45, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }

            // Back revolving flowers
            for (const f of backFlowers) drawOrbitBloom(f, isLight);

            // Exact Tokyo Ghoul centipede sprite with undulating wave animation
            drawAnimatedCentipede(isLight ? lightImg : darkImg, speed, isLight);

            // Front revolving flowers
            for (const f of frontFlowers) drawOrbitBloom(f, isLight);
        }

        if (!document.hidden) {
            rafId = requestAnimationFrame(updateAndRender);
        }
    }

    document.addEventListener('visibilitychange', () => {
        if (document.hidden) cancelAnimationFrame(rafId);
        else {
            cancelAnimationFrame(rafId);
            rafId = requestAnimationFrame(updateAndRender);
        }
    });

    rafId = requestAnimationFrame(updateAndRender);
})();
