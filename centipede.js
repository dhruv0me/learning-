/* ==========================================================
   REAL SNAKE-PHYSICS TOKYO GHOUL CENTIPEDE CURSOR (ムカデ)
   - Replaces the mouse cursor directly (head pinned to pointer)
   - Uses EXACT hand-drawn ink texture stamps cropped from the
     user's illustration (head w/ red eye, cracked cross-hatched
     armored body segments, forked twin-cerci tail)
   - 19-node constrained IK chain so the whole body curves, bends,
     coils, and slithers LIKE A REAL SNAKE behind every mouse move
   - Sweeping tapered manga-ink legs rippling in a crawling gait
   - Exact extracted crimson spider lily revolving around its body
   - Dark Mode:  bone-white/black ink centipede + crimson lily
   - Light Mode: sumi-ink black centipede + crimson lily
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

    // Load exact cropped ink stamps + exact crimson spider lily
    function loadImg(src) {
        const img = new Image();
        img.src = src;
        return img;
    }

    const stamps = {
        dark: {
            head: loadImg('assets/cp-head-dark.png'),
            segs: [
                loadImg('assets/cp-seg1-dark.png'),
                loadImg('assets/cp-seg2-dark.png'),
                loadImg('assets/cp-seg3-dark.png')
            ],
            tail: loadImg('assets/cp-tail-dark.png')
        },
        light: {
            head: loadImg('assets/cp-head-light.png'),
            segs: [
                loadImg('assets/cp-seg1-light.png'),
                loadImg('assets/cp-seg2-light.png'),
                loadImg('assets/cp-seg3-light.png')
            ],
            tail: loadImg('assets/cp-tail-light.png')
        },
        lily: loadImg('assets/centipede-flower.png')
    };

    // Compact snake chain (slithers tightly like a living centipede cursor)
    const SEG_COUNT = 19;
    const SEG_LEN = 6.8;
    const nodes = [];

    const startX = width * 0.48;
    const startY = height * 0.45;
    for (let i = 0; i < SEG_COUNT; i++) {
        const t = i / (SEG_COUNT - 1);
        // Natural muscular torso taper from neck -> body -> narrow tail
        const profile = Math.sin(Math.pow(t, 0.72) * Math.PI * 0.92 + 0.18);
        nodes.push({
            x: startX - i * SEG_LEN,
            y: startY + Math.sin(i * 0.55) * 4,
            angle: 0,
            segSize: 8.5 + profile * 6.5,
            legLen: 10 + profile * 15,
            stampIdx: i % 3
        });
    }

    // Cursor state (head locks directly to pointer once moved!)
    const mouse = {
        x: startX,
        y: startY,
        hasMoved: false,
        down: false
    };

    window.addEventListener('mousemove', (e) => {
        mouse.x = e.clientX;
        mouse.y = e.clientY;
        mouse.hasMoved = true;
    }, { passive: true });

    window.addEventListener('mousedown', () => { mouse.down = true; }, { passive: true });
    window.addEventListener('mouseup', () => { mouse.down = false; }, { passive: true });

    // Orbiting exact crimson spider lilies revolving tightly around the snake body
    const orbitLilies = [
        { angle: 0.4, speed: 0.036, rx: 32, ry: 15, tilt: -0.35, size: 32, anchor: 3 },
        { angle: 3.55, speed: -0.028, rx: 28, ry: 13, tilt: 0.3, size: 22, anchor: 7 }
    ];

    const embers = [];
    let time = 0;
    let rafId = 0;
    let lastHeadX = startX;
    let lastHeadY = startY;

    function spawnEmber(x, y) {
        if (embers.length > 22) embers.shift();
        embers.push({
            x,
            y,
            vx: (Math.random() - 0.5) * 0.65,
            vy: (Math.random() - 0.5) * 0.65 - 0.12,
            life: 1,
            size: 1 + Math.random() * 1.8
        });
    }

    function drawOrbitLily(o, isLight) {
        const img = stamps.lily;
        if (!img.complete || img.naturalWidth === 0) return;
        ctx.save();
        ctx.translate(o.x, o.y);
        ctx.scale(o.scale, o.scale);

        // Delicate crimson aura
        const grad = ctx.createRadialGradient(0, 0, o.size * 0.08, 0, 0, o.size * 0.72);
        grad.addColorStop(0, isLight ? 'rgba(184, 0, 31, 0.22)' : 'rgba(217, 4, 41, 0.34)');
        grad.addColorStop(1, 'rgba(217, 4, 41, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, o.size * 0.72, 0, Math.PI * 2);
        ctx.fill();

        ctx.rotate(o.rot);
        ctx.globalAlpha = Math.min(1, 0.68 + (o.scale - 0.72) * 0.55);
        const aspect = img.naturalWidth / img.naturalHeight;
        const lh = o.size;
        const lw = lh * aspect;
        ctx.drawImage(img, -lw * 0.5, -lh * 0.5, lw, lh);
        ctx.globalAlpha = 1;
        ctx.restore();
    }

    function drawCurvedLegs(speed, isLight) {
        const legColor = isLight ? 'rgba(16, 14, 18, 0.9)' : 'rgba(242, 238, 232, 0.9)';
        const legTip = isLight ? 'rgba(16, 14, 18, 0.55)' : 'rgba(242, 238, 232, 0.45)';
        const gaitFreq = 0.22 + Math.min(0.28, speed * 0.025);

        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        for (let i = 1; i < SEG_COUNT - 1; i++) {
            const n = nodes[i];
            const wave = Math.sin(time * gaitFreq - i * 0.72) * 0.32;
            const taper = 1 - (i / SEG_COUNT) * 0.45;

            for (const side of [-1, 1]) {
                // Attach at side edge of armored segment
                const rootA = n.angle + side * Math.PI * 0.5;
                const rx = n.x + Math.cos(rootA) * (n.segSize * 0.34);
                const ry = n.y + Math.sin(rootA) * (n.segSize * 0.34);

                // Sweep backward like sharp jagged centipede legs in reference image
                const seg1Angle = n.angle + side * (Math.PI * 0.6 + wave * side);
                const midX = rx + Math.cos(seg1Angle) * (n.legLen * 0.56);
                const midY = ry + Math.sin(seg1Angle) * (n.legLen * 0.56);

                const seg2Angle = seg1Angle + side * 0.62;
                const tipX = midX + Math.cos(seg2Angle) * (n.legLen * 0.64);
                const tipY = midY + Math.sin(seg2Angle) * (n.legLen * 0.64);

                // Upper thick ink leg segment
                ctx.strokeStyle = legColor;
                ctx.lineWidth = Math.max(0.95, 1.9 * taper);
                ctx.beginPath();
                ctx.moveTo(rx, ry);
                ctx.lineTo(midX, midY);
                ctx.stroke();

                // Lower razor-tapered sweeping claw
                ctx.strokeStyle = legTip;
                ctx.lineWidth = Math.max(0.65, 1.15 * taper);
                ctx.beginPath();
                ctx.moveTo(midX, midY);
                ctx.lineTo(tipX, tipY);
                ctx.stroke();
            }
        }
    }

    function updateAndRender() {
        const isLight = document.body.classList.contains('light-theme');
        const set = isLight ? stamps.light : stamps.dark;
        ctx.clearRect(0, 0, width, height);

        time += 1;

        // Head goal: locked DIRECTLY to the user's cursor once they move it;
        // before first move, glide gracefully in a gentle S-curve demo loop
        let gx = mouse.x;
        let gy = mouse.y;
        if (!mouse.hasMoved) {
            gx = width * 0.44 + Math.cos(time * 0.018) * (width * 0.14);
            gy = height * 0.45 + Math.sin(time * 0.036) * (height * 0.11);
        }

        const head = nodes[0];
        // Ultra-snappy response so the centipede truly feels like your cursor!
        const ease = mouse.hasMoved ? 0.52 : 0.18;
        head.x += (gx - head.x) * ease;
        head.y += (gy - head.y) * ease;

        const moveDX = head.x - lastHeadX;
        const moveDY = head.y - lastHeadY;
        const speed = Math.hypot(moveDX, moveDY);
        lastHeadX = head.x;
        lastHeadY = head.y;

        if (speed > 0.35) {
            const targetAngle = Math.atan2(moveDY, moveDX);
            let diff = targetAngle - head.angle;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            head.angle += diff * 0.32;
        }

        // Real constrained snake-chain inverse kinematics for every following segment
        for (let i = 1; i < SEG_COUNT; i++) {
            const prev = nodes[i - 1];
            const curr = nodes[i];
            const vx = prev.x - curr.x;
            const vy = prev.y - curr.y;
            const a = Math.atan2(vy, vx);
            // Tiny serpentine sway adds organic life even when gliding slowly
            const slither = Math.sin(time * 0.14 - i * 0.42) * (speed > 0.25 ? 0.05 : 0.035);
            curr.angle = a + slither;
            curr.x = prev.x - Math.cos(a) * SEG_LEN;
            curr.y = prev.y - Math.sin(a) * SEG_LEN;
        }

        // Revolving exact crimson spider lilies orbiting the centipede
        const backLilies = [];
        const frontLilies = [];
        for (const o of orbitLilies) {
            o.angle += o.speed;
            const anchor = nodes[o.anchor];
            const lx = Math.cos(o.angle) * o.rx;
            const ly = Math.sin(o.angle) * o.ry;
            const cosT = Math.cos(o.tilt);
            const sinT = Math.sin(o.tilt);
            const x = anchor.x + lx * cosT - ly * sinT;
            const y = anchor.y + lx * sinT + ly * cosT;
            const depth = Math.sin(o.angle);
            const scale = 0.72 + (depth + 1) * 0.2;

            if (Math.random() < 0.18) spawnEmber(x, y);

            const drawObj = { x, y, scale, size: o.size, rot: o.angle * 0.55 };
            if (depth < 0) backLilies.push(drawObj);
            else frontLilies.push(drawObj);
        }

        // Faint trailing crimson ember dust
        for (let i = embers.length - 1; i >= 0; i--) {
            const e = embers[i];
            e.x += e.vx;
            e.y += e.vy;
            e.life -= 0.03;
            if (e.life <= 0) {
                embers.splice(i, 1);
                continue;
            }
            ctx.fillStyle = isLight
                ? `rgba(184, 0, 31, ${e.life * 0.5})`
                : `rgba(217, 4, 41, ${e.life * 0.65})`;
            ctx.beginPath();
            ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2);
            ctx.fill();
        }

        // 1. Back orbiting crimson spider lily
        for (const o of backLilies) drawOrbitLily(o, isLight);

        // 2. Sweeping articulated curved ink legs (beneath armored plates)
        drawCurvedLegs(speed, isLight);

        // 3. Exact forked tail cerci whipping behind final segment
        const tail = nodes[SEG_COUNT - 1];
        if (set.tail.complete && set.tail.naturalWidth > 0) {
            ctx.save();
            ctx.translate(tail.x, tail.y);
            ctx.rotate(tail.angle);
            const tw = 34;
            const th = tw * (set.tail.naturalHeight / set.tail.naturalWidth);
            // Position so the tail attachment joint sits on tail.x/y and forks stream back (-X)
            ctx.drawImage(set.tail, -tw + 6, -th * 0.52, tw, th);
            ctx.restore();
        }

        // 4. Exact cross-hatched armored body segment stamps (tail -> neck overlap)
        for (let i = SEG_COUNT - 1; i >= 1; i--) {
            const n = nodes[i];
            const sImg = set.segs[n.stampIdx];
            if (!sImg || !sImg.complete || sImg.naturalWidth === 0) continue;
            ctx.save();
            ctx.translate(n.x, n.y);
            ctx.rotate(n.angle);
            const sw = n.segSize * 1.15;
            const sh = sw * (sImg.naturalHeight / sImg.naturalWidth);
            ctx.drawImage(sImg, -sw * 0.5, -sh * 0.5, sw, sh);
            ctx.restore();
        }

        // 5. Exact head stamp (with glowing red eye & pincers!) right at cursor
        if (set.head.complete && set.head.naturalWidth > 0) {
            ctx.save();
            ctx.translate(head.x, head.y);
            ctx.rotate(head.angle);
            const hw = mouse.down ? 29 : 32;
            const hh = hw * (set.head.naturalHeight / set.head.naturalWidth);
            // Shift slightly back so pincers/jaw tip align right with exact cursor click point!
            ctx.drawImage(set.head, -hw * 0.62, -hh * 0.5, hw, hh);
            ctx.restore();
        }

        // 6. Front orbiting crimson spider lily
        for (const o of frontLilies) drawOrbitLily(o, isLight);

        // 7. Razor-tiny crimson click-precision pinpoint at true pointer (clientX, clientY)
        if (mouse.hasMoved) {
            ctx.fillStyle = isLight ? '#b8001f' : '#ff1e42';
            ctx.beginPath();
            ctx.arc(mouse.x, mouse.y, mouse.down ? 3.5 : 2.1, 0, Math.PI * 2);
            ctx.fill();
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
