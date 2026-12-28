/* ==========================================================
   CURSOR-FOLLOWING TOKYO GHOUL INK CENTIPEDE (ムカデ)
   + REVOLVING CRIMSON ROSES / SPIDER LILIES
   - 22-segment articulated inverse-kinematics spine
   - Cross-hatched bone-white/ink armor plates (theme-reactive)
   - Sinusoidal walking wave gait across curved hooked legs
   - Forked trailing cerci, curved pincers, glowing crimson eye
   - 3 tilted 3D-projected revolving crimson blooms orbiting it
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

    // Chain anatomy configuration
    const SEG_COUNT = 22;
    const SEG_LEN = 12;
    const segments = [];

    const startX = width * 0.62;
    const startY = height * 0.34;
    for (let i = 0; i < SEG_COUNT; i++) {
        const t = i / (SEG_COUNT - 1);
        // Tapered muscular torso tapering cleanly toward head and tail
        const widthProfile = Math.sin(Math.pow(t, 0.72) * Math.PI * 0.92 + 0.16);
        segments.push({
            x: startX - i * SEG_LEN,
            y: startY + Math.sin(i * 0.45) * 6,
            angle: 0,
            radius: 3.8 + widthProfile * 8.2,
            legLen: 14 + widthProfile * 24,
            sketchSeed: Math.random() * 100
        });
    }

    // Cursor tracking + autonomous figure-8 glide when idle
    const target = {
        x: width * 0.56,
        y: height * 0.36,
        hasMouse: false,
        lastMove: 0
    };

    window.addEventListener('mousemove', (e) => {
        target.x = e.clientX;
        target.y = e.clientY;
        target.hasMouse = true;
        target.lastMove = performance.now();
    }, { passive: true });

    // Orbiting crimson roses & spider-lily hybrids revolving around the centipede
    const orbitFlowers = [
        { angle: 0, speed: 0.032, rx: 58, ry: 24, tilt: -0.35, size: 22, anchor: 3, kind: 'lily' },
        { angle: 2.15, speed: 0.026, rx: 72, ry: 30, tilt: 0.42, size: 17, anchor: 7, kind: 'rose' },
        { angle: 4.3, speed: -0.029, rx: 48, ry: 20, tilt: 0.2, size: 15, anchor: 11, kind: 'rose' }
    ];

    // Delicate trailing crimson sparks / micro-petals shed by orbiting roses
    const trails = [];
    let time = 0;
    let rafId = 0;

    function spawnSpark(x, y) {
        if (trails.length > 36) trails.shift();
        trails.push({
            x,
            y,
            vx: (Math.random() - 0.5) * 0.85,
            vy: (Math.random() - 0.5) * 0.85 - 0.2,
            life: 1,
            size: 1.5 + Math.random() * 2.8,
            angle: Math.random() * Math.PI * 2
        });
    }

    // Draw an intricate crimson rose / spider-lily hybrid blossom
    function drawCrimsonBloom(x, y, size, rot, depthScale, kind, isLight) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot);
        ctx.scale(depthScale, depthScale);

        const alpha = 0.55 + (depthScale - 0.65) * 0.65;

        // Soft atmospheric crimson aura
        const glow = ctx.createRadialGradient(0, 0, size * 0.1, 0, 0, size * 1.4);
        glow.addColorStop(0, isLight ? 'rgba(184, 0, 31, 0.22)' : 'rgba(217, 4, 41, 0.34)');
        glow.addColorStop(1, 'rgba(217, 4, 41, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, size * 1.4, 0, Math.PI * 2);
        ctx.fill();

        if (kind === 'lily') {
            // Sweeping spider-lily tendrils
            ctx.strokeStyle = `rgba(224, 18, 48, ${alpha * 0.9})`;
            ctx.lineWidth = 1.05;
            for (let i = 0; i < 8; i++) {
                const a = (i / 8) * Math.PI * 2 + time * 0.008;
                const len = size * (1.28 + Math.sin(i * 2.3) * 0.2);
                const bend = Math.cos(i * 1.9) * size * 0.42;
                ctx.save();
                ctx.rotate(a);
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.quadraticCurveTo(len * 0.55, bend, len, bend * 0.3);
                ctx.stroke();
                ctx.fillStyle = `rgba(255, 55, 80, ${alpha})`;
                ctx.beginPath();
                ctx.arc(len, bend * 0.3, 1.5, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }

            // Curling narrow petals
            for (let i = 0; i < 6; i++) {
                const a = (i / 6) * Math.PI * 2;
                ctx.save();
                ctx.rotate(a);
                ctx.fillStyle = i % 2 === 0
                    ? `rgba(217, 4, 41, ${alpha * 0.92})`
                    : `rgba(148, 0, 22, ${alpha * 0.92})`;
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.bezierCurveTo(size * 0.35, -size * 0.2, size * 0.72, size * 0.32, size * 0.98, size * 0.1);
                ctx.bezierCurveTo(size * 0.65, size * 0.16, size * 0.32, size * 0.06, 0, 0);
                ctx.fill();
                ctx.restore();
            }
        } else {
            // Layered swirling crimson rose petals
            for (let ring = 0; ring < 2; ring++) {
                const count = ring === 0 ? 5 : 4;
                const r = size * (ring === 0 ? 0.92 : 0.56);
                for (let i = 0; i < count; i++) {
                    const a = (i / count) * Math.PI * 2 + ring * 0.55;
                    ctx.save();
                    ctx.rotate(a);
                    ctx.fillStyle = ring === 0
                        ? `rgba(184, 0, 30, ${alpha * 0.9})`
                        : `rgba(240, 24, 56, ${alpha * 0.96})`;
                    ctx.beginPath();
                    ctx.moveTo(0, 0);
                    ctx.bezierCurveTo(r * 0.3, -r * 0.62, r * 1.05, -r * 0.45, r * 0.92, r * 0.1);
                    ctx.bezierCurveTo(r * 0.65, r * 0.48, r * 0.2, r * 0.3, 0, 0);
                    ctx.fill();
                    ctx.restore();
                }
            }
            ctx.fillStyle = `rgba(92, 0, 14, ${alpha})`;
            ctx.beginPath();
            ctx.arc(0, 0, size * 0.17, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.restore();
    }

    function drawCentipedeBody(speed, isLight) {
        // Palette: Bone-white armored ink centipede in Dark Mode (like Image 2)
        //          Sumi-ink black armored centipede in Light Mode
        const shellOuter = isLight ? '#17151a' : '#efebe4';
        const shellInner = isLight ? '#38323a' : '#1b191d';
        const inkLine = isLight ? '#f5f2ec' : '#060608';
        const legColor = isLight ? 'rgba(20, 18, 24, 0.88)' : 'rgba(239, 235, 228, 0.86)';
        const highlight = isLight ? 'rgba(184, 0, 31, 0.7)' : 'rgba(217, 4, 41, 0.92)';

        const gaitSpeed = 0.16 + Math.min(0.24, speed * 0.025);

        // 1. Legs (drawn first underneath body armor plates)
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (let i = 1; i < SEG_COUNT - 1; i++) {
            const s = segments[i];
            const wave = Math.sin(time * gaitSpeed - i * 0.62) * 0.26;
            for (const side of [-1, 1]) {
                const baseAngle = s.angle + side * (Math.PI * 0.56 + wave * side);
                const kneeDist = s.legLen * 0.58;
                const tipDist = s.legLen * 1.05;

                const rootX = s.x + Math.cos(s.angle + side * Math.PI * 0.5) * (s.radius * 0.75);
                const rootY = s.y + Math.sin(s.angle + side * Math.PI * 0.5) * (s.radius * 0.75);

                const kneeX = rootX + Math.cos(baseAngle) * kneeDist;
                const kneeY = rootY + Math.sin(baseAngle) * kneeDist;

                // Sweep backward like sharp hooked centipede legs in Image 2
                const tipAngle = baseAngle + side * 0.52;
                const tipX = kneeX + Math.cos(tipAngle) * (tipDist * 0.56);
                const tipY = kneeY + Math.sin(tipAngle) * (tipDist * 0.56);

                ctx.strokeStyle = legColor;
                ctx.lineWidth = Math.max(0.8, 2.2 - (i / SEG_COUNT) * 1.15);
                ctx.beginPath();
                ctx.moveTo(rootX, rootY);
                ctx.quadraticCurveTo(kneeX, kneeY, tipX, tipY);
                ctx.stroke();

                // Tiny ink joint barb
                ctx.fillStyle = shellOuter;
                ctx.beginPath();
                ctx.arc(kneeX, kneeY, 1.0, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        // 2. Iconic forked sweeping twin tail cerci
        const tail = segments[SEG_COUNT - 1];
        for (const side of [-1, 1]) {
            const ta = tail.angle + Math.PI + side * 0.42;
            const c1x = tail.x + Math.cos(ta) * 18;
            const c1y = tail.y + Math.sin(ta) * 18;
            const tipX = tail.x + Math.cos(ta + side * 0.25) * 44;
            const tipY = tail.y + Math.sin(ta + side * 0.25) * 44;
            ctx.strokeStyle = legColor;
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.moveTo(tail.x, tail.y);
            ctx.quadraticCurveTo(c1x, c1y, tipX, tipY);
            ctx.stroke();

            // Inner shorter tail fork
            const ta2 = tail.angle + Math.PI + side * 0.16;
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(tail.x, tail.y);
            ctx.quadraticCurveTo(
                tail.x + Math.cos(ta2) * 16,
                tail.y + Math.sin(ta2) * 16,
                tail.x + Math.cos(ta2 - side * 0.15) * 28,
                tail.y + Math.sin(ta2 - side * 0.15) * 28
            );
            ctx.stroke();
        }

        // 3. Armored cross-hatched body segments (tail -> head so head overlaps cleanly)
        for (let i = SEG_COUNT - 1; i >= 1; i--) {
            const s = segments[i];
            ctx.save();
            ctx.translate(s.x, s.y);
            ctx.rotate(s.angle);

            // Outer skeletal plate
            ctx.fillStyle = shellOuter;
            ctx.beginPath();
            ctx.ellipse(0, 0, s.radius * 0.96, s.radius * 1.18, 0, 0, Math.PI * 2);
            ctx.fill();

            // Dark inner cross-hatch crease cavity (classic manga ink look!)
            ctx.fillStyle = shellInner;
            ctx.beginPath();
            ctx.ellipse(-s.radius * 0.12, 0, s.radius * 0.56, s.radius * 0.72, 0, 0, Math.PI * 2);
            ctx.fill();

            // Fine ink hatching lines across each plate
            ctx.strokeStyle = inkLine;
            ctx.lineWidth = 0.85;
            for (let h = -2; h <= 2; h++) {
                const hy = h * s.radius * 0.34;
                ctx.beginPath();
                ctx.moveTo(-s.radius * 0.6, hy);
                ctx.lineTo(s.radius * 0.45, hy + (h % 2) * 1.5);
                ctx.stroke();
            }

            // Crisp crimson dorsal pulse ridge on every 3rd segment
            if (i % 3 === 0) {
                ctx.fillStyle = highlight;
                ctx.beginPath();
                ctx.arc(0, 0, 1.35, 0, Math.PI * 2);
                ctx.fill();
            }

            ctx.restore();
        }

        // 4. Head carapace, sweeping antennae, curved mandibles & glowing red eye
        const head = segments[0];
        ctx.save();
        ctx.translate(head.x, head.y);
        ctx.rotate(head.angle);

        // Sweeping curved antennae
        const antWave = Math.sin(time * 0.12) * 0.18;
        ctx.strokeStyle = legColor;
        ctx.lineWidth = 1.35;
        for (const side of [-1, 1]) {
            ctx.beginPath();
            ctx.moveTo(6, side * 3);
            ctx.quadraticCurveTo(22, side * (16 + antWave * 14), 38, side * (8 + antWave * 10));
            ctx.stroke();
        }

        // Curved pinching mandibles
        const pinch = Math.abs(Math.sin(time * 0.08)) * 0.18;
        ctx.strokeStyle = shellOuter;
        ctx.lineWidth = 2.4;
        for (const side of [-1, 1]) {
            ctx.beginPath();
            ctx.moveTo(8, side * 4);
            ctx.quadraticCurveTo(18, side * (8 - pinch * 12), 23, side * (1.5 + pinch * 2));
            ctx.stroke();
        }

        // Head armor plate
        ctx.fillStyle = shellOuter;
        ctx.beginPath();
        ctx.ellipse(0, 0, 10.5, 9.2, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = shellInner;
        ctx.beginPath();
        ctx.ellipse(-2, 0, 5.5, 5.2, 0, 0, Math.PI * 2);
        ctx.fill();

        // Glowing crimson Ghoul eye glint
        ctx.fillStyle = '#ff1738';
        ctx.shadowColor = '#ff1738';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.ellipse(4.5, -2.8, 2.2, 1.5, -0.35, 0, Math.PI * 2);
        ctx.ellipse(4.5, 2.8, 2.2, 1.5, 0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        ctx.restore();
    }

    function updateAndRender() {
        const isLight = document.body.classList.contains('light-theme');
        ctx.clearRect(0, 0, width, height);

        time += 1;

        // Autonomous graceful figure-8 glide if user hasn't moved mouse recently
        const now = performance.now();
        let goalX = target.x;
        let goalY = target.y;
        if (!target.hasMouse || now - target.lastMove > 3600) {
            goalX = width * 0.5 + Math.cos(time * 0.011) * (width * 0.24);
            goalY = height * 0.44 + Math.sin(time * 0.022) * (height * 0.16);
        } else {
            // Keep a graceful slight offset beside cursor so it never blocks clickable text directly
            const offsetAngle = time * 0.018;
            goalX += Math.cos(offsetAngle) * 26;
            goalY += Math.sin(offsetAngle) * 18;
        }

        const head = segments[0];
        const dx = goalX - head.x;
        const dy = goalY - head.y;
        const dist = Math.hypot(dx, dy);
        const speed = Math.min(11, dist * 0.085);

        if (dist > 1) {
            head.x += (dx / dist) * speed;
            head.y += (dy / dist) * speed;
            // Smooth angular slither wave perpendicular to direction of travel
            const dir = Math.atan2(dy, dx);
            head.angle = dir + Math.sin(time * 0.12) * 0.12;
        }

        // Follow-the-leader chain IK
        for (let i = 1; i < SEG_COUNT; i++) {
            const prev = segments[i - 1];
            const curr = segments[i];
            const vx = prev.x - curr.x;
            const vy = prev.y - curr.y;
            const a = Math.atan2(vy, vx);
            // Subtle organic sinusoidal body wiggle
            const sway = Math.sin(time * 0.12 - i * 0.36) * 0.085;
            curr.angle = a + sway;
            curr.x = prev.x - Math.cos(a) * SEG_LEN;
            curr.y = prev.y - Math.sin(a) * SEG_LEN;
        }

        // Compute revolving flower positions in tilted 3D elliptical orbits
        const backFlowers = [];
        const frontFlowers = [];
        for (const f of orbitFlowers) {
            f.angle += f.speed;
            const anchor = segments[f.anchor];
            const lx = Math.cos(f.angle) * f.rx;
            const ly = Math.sin(f.angle) * f.ry;
            const cosT = Math.cos(f.tilt);
            const sinT = Math.sin(f.tilt);
            const wx = anchor.x + lx * cosT - ly * sinT;
            const wy = anchor.y + lx * sinT + ly * cosT;
            const depth = Math.sin(f.angle); // -1 = behind, +1 = front
            const scale = 0.72 + (depth + 1) * 0.24;

            if (Math.random() < 0.18) spawnSpark(wx, wy);

            const drawObj = { wx, wy, scale, size: f.size, rot: f.angle * 0.9, kind: f.kind };
            if (depth < 0) backFlowers.push(drawObj);
            else frontFlowers.push(drawObj);
        }

        // Update & render faint trailing crimson embers/petals
        for (let i = trails.length - 1; i >= 0; i--) {
            const tr = trails[i];
            tr.x += tr.vx;
            tr.y += tr.vy;
            tr.life -= 0.025;
            if (tr.life <= 0) {
                trails.splice(i, 1);
                continue;
            }
            ctx.save();
            ctx.translate(tr.x, tr.y);
            ctx.rotate(tr.angle);
            ctx.fillStyle = isLight
                ? `rgba(184, 0, 31, ${tr.life * 0.55})`
                : `rgba(217, 4, 41, ${tr.life * 0.65})`;
            ctx.beginPath();
            ctx.ellipse(0, 0, tr.size, tr.size * 0.45, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        // Back revolving flowers
        for (const f of backFlowers) {
            drawCrimsonBloom(f.wx, f.wy, f.size, f.rot, f.scale, f.kind, isLight);
        }

        // Articulated Tokyo Ghoul ink centipede
        drawCentipedeBody(speed, isLight);

        // Front revolving flowers
        for (const f of frontFlowers) {
            drawCrimsonBloom(f.wx, f.wy, f.size, f.rot, f.scale, f.kind, isLight);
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
