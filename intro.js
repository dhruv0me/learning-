/* ==========================================================
   CRT BOOT SEQUENCE ORCHESTRATOR — STORYBOARD 1–5
   Coordinated order:
     1. Four alternating split-screen transitions (B -> W -> B -> W)
     2. Pure white background + deep red technical grid reveal
     3. Moving red signal lines & subtle red dust particles
     4. Exact anime character emerging from bottom center
     5. Independent hair breeze, minimal hand/cloak sway, breathing & white smoke
     6. Semi-transparent red & black glass HUD digital expand & settle
     7. Pixelated PORTFOLIO heading pixel-reveal + RGB glitch
     8. ENTER and BACK navigation options interactive
     9. Continuous controlled CRT flicker & signal tears
   Uses GSAP timeline when loaded, with automatic native fallback.
   ========================================================== */

(function () {
    const introRoot = document.getElementById('crt-intro');
    if (!introRoot) return;

    const gridStage = document.getElementById('intro-grid-stage');
    const gridLines = document.getElementById('intro-grid-lines');
    const fxCanvas = document.getElementById('intro-fx-canvas');
    const charWrap = document.getElementById('intro-char-wrap');
    const charCanvas = document.getElementById('intro-char-canvas');
    const smokeCanvas = document.getElementById('intro-smoke-canvas');
    const hud = document.getElementById('intro-hud');
    const titleWrap = document.getElementById('intro-title-wrap');
    const titleEl = document.getElementById('intro-title');
    const actionsEl = document.getElementById('intro-actions');
    const shutter = document.getElementById('intro-shutter');
    const shutterTop = document.getElementById('shutter-top');
    const shutterBottom = document.getElementById('shutter-bottom');
    const shutterSeam = document.getElementById('shutter-seam');
    const glitchBar = document.getElementById('intro-glitch-bar');
    const enterBtn = document.getElementById('intro-enter-btn');
    const backBtn = document.getElementById('intro-back-btn');
    const skipBtn = document.getElementById('intro-skip-btn');
    const standby = document.getElementById('intro-standby');
    const rebootBtn = document.getElementById('intro-reboot-btn');
    const replayBtn = document.getElementById('replay-intro-btn');

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let sequenceTimers = [];
    let glitchInterval = 0;
    let fxRaf = 0;
    let charRaf = 0;
    let smokeRaf = 0;
    let active = true;
    let parallax = { x: 0, y: 0, tx: 0, ty: 0 };

    function clearTimers() {
        sequenceTimers.forEach((id) => clearTimeout(id));
        sequenceTimers = [];
        if (glitchInterval) {
            clearInterval(glitchInterval);
            glitchInterval = 0;
        }
    }

    function after(ms, fn) {
        const id = setTimeout(fn, ms);
        sequenceTimers.push(id);
        return id;
    }

    window.addEventListener('mousemove', (e) => {
        parallax.tx = (e.clientX / window.innerWidth) - 0.5;
        parallax.ty = (e.clientY / window.innerHeight) - 0.5;
    }, { passive: true });

    // ==========================================================
    // FX CANVAS: Subtle Red Glowing Particles & Signal Dust
    // ==========================================================
    function startFxCanvas() {
        if (!fxCanvas) return;
        const ctx = fxCanvas.getContext('2d');
        let w = 0, h = 0, dpr = 1;
        let motes = [];

        function resize() {
            dpr = Math.min(window.devicePixelRatio || 1, 2);
            w = window.innerWidth;
            h = window.innerHeight;
            fxCanvas.width = Math.floor(w * dpr);
            fxCanvas.height = Math.floor(h * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            const count = w < 700 ? 22 : 42;
            motes = Array.from({ length: count }, () => ({
                x: Math.random() * w,
                y: Math.random() * h,
                r: 0.9 + Math.random() * 2.1,
                vx: (Math.random() - 0.5) * 0.25,
                vy: -(0.14 + Math.random() * 0.34),
                a: 0.16 + Math.random() * 0.45,
                phase: Math.random() * Math.PI * 2
            }));
        }
        resize();
        window.addEventListener('resize', resize, { passive: true });

        function loop() {
            if (!active) return;
            ctx.clearRect(0, 0, w, h);
            for (const m of motes) {
                if (!prefersReducedMotion) {
                    m.phase += 0.02;
                    m.x += m.vx + Math.sin(m.phase) * 0.12;
                    m.y += m.vy;
                    if (m.y < -10) {
                        m.y = h + 10;
                        m.x = Math.random() * w;
                    }
                    if (m.x < -10) m.x = w + 10;
                    if (m.x > w + 10) m.x = -10;
                }
                const pulse = 0.72 + Math.sin(m.phase) * 0.28;
                ctx.fillStyle = `rgba(196, 0, 32, ${(m.a * pulse).toFixed(3)})`;
                ctx.beginPath();
                ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
                ctx.fill();
            }
            fxRaf = requestAnimationFrame(loop);
        }
        cancelAnimationFrame(fxRaf);
        fxRaf = requestAnimationFrame(loop);
    }

    // ==========================================================
    // CHARACTER CANVAS: Layered Independent Motion
    //   - Hair (upper region): subtle natural breeze sway
    //   - Hand/Face: minimal micro-settle preserving original pose
    //   - Cloak/Clothing (lower sides): gentle secondary motion
    //   - Body: subtle idle breathing vertical rise
    // ==========================================================
    const charImg = new Image();
    charImg.src = 'assets/intro-character.png';

    function startCharacterMotion() {
        if (!charCanvas) return;
        const ctx = charCanvas.getContext('2d');
        const cw = charCanvas.width;
        const ch = charCanvas.height;
        const strips = 48;
        const sh = ch / strips;
        let t = 0;

        function draw() {
            if (!active) return;
            t += prefersReducedMotion ? 0 : 0.025;
            parallax.x += (parallax.tx - parallax.x) * 0.06;
            parallax.y += (parallax.ty - parallax.y) * 0.06;

            ctx.clearRect(0, 0, cw, ch);

            if (charImg.complete && charImg.naturalWidth > 0) {
                const iw = charImg.naturalWidth;
                const ih = charImg.naturalHeight;
                const srcSh = ih / strips;

                // Breathing idle float & delicate mouse parallax
                const breathY = prefersReducedMotion ? 0 : Math.sin(t * 1.1) * 3.2;
                const parX = parallax.x * 16;
                const parY = parallax.y * 8;

                for (let i = 0; i < strips; i++) {
                    const yNorm = i / (strips - 1); // 0 = top of hood/hair, 1 = bottom cloak
                    let dx = 0;
                    if (!prefersReducedMotion) {
                        // Subtle hair breeze on upper third (hood & white hair strands)
                        if (yNorm > 0.08 && yNorm < 0.42) {
                            const hairMask = Math.sin(((yNorm - 0.08) / 0.34) * Math.PI);
                            dx += Math.sin(t * 1.45 + yNorm * 7.5) * 1.85 * hairMask;
                        }
                        // Minimal secondary cloth motion on lower tattered cloak
                        if (yNorm > 0.56) {
                            const clothMask = (yNorm - 0.56) / 0.44;
                            dx += Math.sin(t * 1.05 - yNorm * 5.2) * 2.4 * clothMask;
                        }
                    }
                    // Tiny horizontal breathing scale across torso keeps hand pose rock solid
                    const breathScale = prefersReducedMotion ? 1 : 1 + Math.sin(t * 1.1) * 0.0045 * Math.sin(yNorm * Math.PI);
                    const drawW = cw * breathScale;
                    const drawX = (cw - drawW) * 0.5 + dx + parX;
                    const drawY = i * sh + breathY * (1 - yNorm * 0.4) + parY;

                    ctx.drawImage(
                        charImg,
                        0, i * srcSh, iw, srcSh + 0.8,
                        drawX, drawY, drawW, sh + 0.9
                    );
                }
            }
            charRaf = requestAnimationFrame(draw);
        }
        cancelAnimationFrame(charRaf);
        charRaf = requestAnimationFrame(draw);
    }

    // ==========================================================
    // SMOKE CANVAS: Realistic Billowing White Smoke (lower char)
    // ==========================================================
    function startSmokeCanvas() {
        if (!smokeCanvas) return;
        const ctx = smokeCanvas.getContext('2d');
        let w = 0, h = 0, dpr = 1;
        let puffs = [];

        function makePuff(randX = true) {
            const side = Math.random() > 0.5 ? 1 : -1;
            return {
                x: randX ? Math.random() * w : (w * 0.5 + side * (w * (0.08 + Math.random() * 0.28))),
                y: h * (0.76 + Math.random() * 0.26),
                r: (w < 700 ? 75 : 130) + Math.random() * (w < 700 ? 85 : 160),
                vx: (Math.random() - 0.5) * 0.42 + (Math.random() > 0.5 ? 0.14 : -0.14),
                vy: -(0.12 + Math.random() * 0.24),
                alpha: 0.14 + Math.random() * 0.24,
                life: 0.5 + Math.random() * 0.5,
                fade: 0.001 + Math.random() * 0.0018
            };
        }

        function resize() {
            dpr = Math.min(window.devicePixelRatio || 1, 1.5);
            w = window.innerWidth;
            h = window.innerHeight;
            smokeCanvas.width = Math.floor(w * dpr);
            smokeCanvas.height = Math.floor(h * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            const count = w < 700 ? 16 : 26;
            puffs = Array.from({ length: count }, () => makePuff(true));
        }
        resize();
        window.addEventListener('resize', resize, { passive: true });

        function loop() {
            if (!active) return;
            ctx.clearRect(0, 0, w, h);

            // Base mist bed hugging lower edge (Storyboard 4 look)
            const mist = ctx.createLinearGradient(0, h * 0.68, 0, h);
            mist.addColorStop(0, 'rgba(255, 255, 255, 0)');
            mist.addColorStop(1, 'rgba(255, 255, 255, 0.72)');
            ctx.fillStyle = mist;
            ctx.fillRect(0, h * 0.68, w, h * 0.32);

            for (let i = 0; i < puffs.length; i++) {
                const p = puffs[i];
                if (!prefersReducedMotion) {
                    p.x += p.vx;
                    p.y += p.vy;
                    p.r += 0.08;
                    p.life -= p.fade;
                    if (p.life <= 0 || p.y + p.r < h * 0.52) {
                        puffs[i] = makePuff(false);
                        continue;
                    }
                }
                const a = p.alpha * Math.sin(Math.min(1, p.life) * Math.PI);
                const g = ctx.createRadialGradient(p.x, p.y, p.r * 0.08, p.x, p.y, p.r);
                g.addColorStop(0, `rgba(255, 255, 255, ${(a * 1.15).toFixed(3)})`);
                g.addColorStop(0.55, `rgba(248, 244, 245, ${(a * 0.52).toFixed(3)})`);
                g.addColorStop(1, 'rgba(255, 255, 255, 0)');
                ctx.fillStyle = g;
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                ctx.fill();
            }

            smokeRaf = requestAnimationFrame(loop);
        }
        cancelAnimationFrame(smokeRaf);
        smokeRaf = requestAnimationFrame(loop);
    }

    // ==========================================================
    // CONTROLLED CRT SIGNAL TEARS & OCCASIONAL GLITCH BURSTS
    // ==========================================================
    function startGlitchLoop() {
        if (prefersReducedMotion) return;
        glitchInterval = setInterval(() => {
            if (!active || document.hidden) return;
            if (Math.random() < 0.48 && glitchBar) {
                glitchBar.style.top = `${16 + Math.random() * 68}%`;
                glitchBar.style.height = `${4 + Math.random() * 14}px`;
                glitchBar.classList.remove('flash');
                void glitchBar.offsetWidth;
                glitchBar.classList.add('flash');
            }
            if (Math.random() < 0.28 && hud && hud.classList.contains('is-interactive')) {
                hud.classList.remove('glitch-jolt');
                void hud.offsetWidth;
                hud.classList.add('glitch-jolt');
            }
        }, 1900);
    }

    // ==========================================================
    // STEP 1: FOUR ALTERNATING SPLIT-SCREEN WINDOW TRANSITIONS
    //   1. Black  2. White  3. Black  4. White (~0.95s each)
    // ==========================================================
    function runFourShutters(onComplete) {
        const panels = ['#000000', '#ffffff', '#000000', '#ffffff'];
        let step = 0;

        function nextShutter() {
            if (!active) return;
            if (step >= panels.length) {
                shutter.style.display = 'none';
                onComplete();
                return;
            }
            const color = panels[step];
            const nextBg = step < panels.length - 1 ? panels[step + 1] : '#ffffff';
            introRoot.style.background = nextBg;
            shutterTop.style.background = color;
            shutterBottom.style.background = color;

            // Reset halves closed
            shutterTop.style.transition = 'none';
            shutterBottom.style.transition = 'none';
            shutterTop.style.transform = 'translateY(0%)';
            shutterBottom.style.transform = 'translateY(0%)';
            shutterSeam.style.opacity = '0';
            shutterSeam.style.background = color === '#000000' ? '#ff1738' : '#111111';

            void shutterTop.offsetWidth;

            // Brief mechanical split-seam flash before separating (~0.52s hold, ~0.42s split = ~0.94s per panel)
            after(480, () => {
                if (!active) return;
                shutterSeam.style.opacity = '0.9';
                after(60, () => {
                    if (!active) return;
                    shutterTop.style.transition = 'transform 0.42s cubic-bezier(0.76, 0, 0.24, 1)';
                    shutterBottom.style.transition = 'transform 0.42s cubic-bezier(0.76, 0, 0.24, 1)';
                    shutterTop.style.transform = 'translateY(-102%)';
                    shutterBottom.style.transform = 'translateY(102%)';
                    shutterSeam.style.opacity = '0';
                    step += 1;
                    after(430, nextShutter);
                });
            });
        }

        shutter.style.display = 'block';
        nextShutter();
    }

    // ==========================================================
    // FULL COORDINATED REVEAL (GSAP or clean native fallback)
    // ==========================================================
    function showHudAndRevealFinal(skipToEnd = false) {
        introRoot.classList.add('is-crt-live');
        gridStage.classList.add('is-online');
        gridStage.style.opacity = '1';
        gridLines.style.opacity = '1';
        startFxCanvas();
        startCharacterMotion();
        startSmokeCanvas();
        startGlitchLoop();

        if (skipToEnd || prefersReducedMotion) {
            shutter.style.display = 'none';
            if (window.gsap) {
                window.gsap.killTweensOf([gridLines, charWrap, hud, titleWrap, actionsEl]);
            }
            charWrap.style.transform = '';
            charWrap.style.transition = '';
            charWrap.classList.add('is-emerged');
            hud.style.opacity = '1';
            hud.style.transform = 'scaleX(1) scaleY(1)';
            hud.classList.add('is-interactive', 'is-crt-live');
            titleWrap.style.opacity = '1';
            actionsEl.style.opacity = '1';
            if (skipBtn) skipBtn.style.display = 'none';
            return;
        }

        // Orchestrate phases 2 -> 9 smoothly (GSAP if loaded, else crisp CSS/JS)
        if (window.gsap) {
            charWrap.style.transform = '';
            charWrap.classList.remove('is-emerged');
            window.gsap.set(hud, { opacity: 0, scaleX: 0.06, scaleY: 0.18 });
            window.gsap.set(titleWrap, { opacity: 0 });
            window.gsap.set(actionsEl, { opacity: 0 });

            const tl = window.gsap.timeline();
            tl.fromTo(gridLines, { opacity: 0, scale: 1.05 }, { opacity: 1, scale: 1, duration: 0.72, ease: 'power2.out' })
              .add(() => {
                  charWrap.classList.add('is-emerged');
              }, '-=0.18')
              .to(hud, { opacity: 1, scaleX: 1.02, scaleY: 0.14, duration: 0.18, ease: 'steps(3)' }, '+=1.05')
              .to(hud, { scaleX: 1, scaleY: 1, duration: 0.36, ease: 'back.out(1.25)' })
              .add(() => {
                  hud.classList.add('is-interactive', 'is-crt-live');
                  if (titleEl) titleEl.classList.add('is-revealing');
              })
              .to(titleWrap, { opacity: 1, duration: 0.25, ease: 'power1.out' }, '-=0.05')
              .to(actionsEl, { opacity: 1, duration: 0.35, ease: 'power2.out' }, '+=0.3')
              .add(() => {
                  if (skipBtn) skipBtn.style.display = 'none';
                  if (titleEl) titleEl.classList.remove('is-revealing');
              });
        } else {
            // Native fallback matching exact storyboard pacing
            gridLines.style.transition = 'opacity 0.72s ease';
            gridLines.style.opacity = '1';
            charWrap.style.transform = '';
            void charWrap.offsetWidth;
            after(220, () => {
                charWrap.classList.add('is-emerged');
            });
            after(1420, () => {
                hud.style.transition = 'opacity 0.18s steps(3), transform 0.2s steps(3)';
                hud.style.opacity = '1';
                hud.style.transform = 'scaleX(1.02) scaleY(0.14)';
            });
            after(1620, () => {
                hud.style.transition = 'transform 0.36s cubic-bezier(0.34, 1.4, 0.64, 1)';
                hud.style.transform = 'scaleX(1) scaleY(1)';
                hud.classList.add('is-interactive', 'is-crt-live');
            });
            after(1920, () => {
                titleWrap.style.transition = 'opacity 0.25s ease';
                titleWrap.style.opacity = '1';
                if (titleEl) titleEl.classList.add('is-revealing');
            });
            after(2420, () => {
                actionsEl.style.transition = 'opacity 0.35s ease';
                actionsEl.style.opacity = '1';
                if (titleEl) titleEl.classList.remove('is-revealing');
                if (skipBtn) skipBtn.style.display = 'none';
            });
        }
    }

    function beginSequence() {
        clearTimers();
        active = true;
        document.body.classList.add('intro-active');
        introRoot.classList.remove('is-hidden', 'is-exiting', 'is-crt-live');
        standby.classList.remove('open');
        hud.classList.remove('is-interactive', 'is-crt-live');
        hud.style.opacity = '0';
        hud.style.transform = 'scaleX(0.06) scaleY(0.18)';
        titleWrap.style.opacity = '0';
        actionsEl.style.opacity = '0';
        charWrap.style.transform = '';
        charWrap.style.transition = '';
        charWrap.classList.remove('is-emerged');
        gridStage.classList.remove('is-online');
        gridStage.style.opacity = '0';
        gridLines.style.opacity = '0';
        if (skipBtn) skipBtn.style.display = '';

        if (prefersReducedMotion) {
            showHudAndRevealFinal(true);
            return;
        }

        // Start 4 alternating Black/White split-screen transitions -> White Red Grid reveal
        runFourShutters(() => {
            showHudAndRevealFinal(false);
        });
    }

    function enterPortfolio() {
        clearTimers();
        introRoot.classList.add('is-exiting');
        document.body.classList.remove('intro-active');
        after(680, () => {
            active = false;
            cancelAnimationFrame(fxRaf);
            cancelAnimationFrame(charRaf);
            cancelAnimationFrame(smokeRaf);
            introRoot.classList.add('is-hidden');
            introRoot.classList.remove('is-exiting');
            window.dispatchEvent(new CustomEvent('introcomplete'));
        });
    }

    function handleBack() {
        // Navigate back if user arrived from a previous page; otherwise show CRT standby
        if (window.history.length > 1 && document.referrer && !document.referrer.startsWith(window.location.origin)) {
            window.history.back();
        } else {
            standby.classList.add('open');
        }
    }

    if (enterBtn) enterBtn.addEventListener('click', enterPortfolio);
    if (backBtn) backBtn.addEventListener('click', handleBack);
    if (skipBtn) skipBtn.addEventListener('click', () => showHudAndRevealFinal(true));
    if (rebootBtn) rebootBtn.addEventListener('click', beginSequence);
    if (replayBtn) {
        replayBtn.addEventListener('click', () => {
            window.scrollTo({ top: 0, behavior: 'auto' });
            beginSequence();
        });
    }

    // Boot immediately on first load
    beginSequence();
})();
