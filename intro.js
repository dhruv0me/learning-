/* ==========================================================
   CRT BOOT SEQUENCE ORCHESTRATOR — STORYBOARD 1–5
   Coordinated order:
     1. Four alternating blast-door split transitions:
          01 Black -> UP / DOWN
          02 White -> LEFT / RIGHT
          03 Black -> UP / DOWN
          04 White -> LEFT / RIGHT
     2. Pure white background + deep red technical grid reveal
     3. Moving red signal lines & subtle red dust particles
     4. Exact HD anime character emerging from bottom center
     5. Independent hair breeze, cloak sway, breathing & white smoke
     6. Semi-transparent red & black glass HUD expand & settle
     7. Pixelated PORTFOLIO heading pixel-reveal + RGB glitch
     8. ENTER and BACK navigation options interactive
     9. Continuous controlled CRT flicker & signal tears
   Includes synthesized Web Audio API retro CRT sound effects
   with an SFX ON/OFF toggle button (zero external audio files).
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
    const shutterA = document.getElementById('shutter-top');
    const shutterB = document.getElementById('shutter-bottom');
    const shutterSeam = document.getElementById('shutter-seam');
    const shutterCenter = document.getElementById('shutter-center-hud');
    const shutterIndex = document.getElementById('shutter-index');
    const shutterStatus = document.getElementById('shutter-status');
    const shutterLabelA = document.getElementById('shutter-label-a');
    const shutterLabelB = document.getElementById('shutter-label-b');
    const glitchBar = document.getElementById('intro-glitch-bar');
    const enterBtn = document.getElementById('intro-enter-btn');
    const backBtn = document.getElementById('intro-back-btn');
    const skipBtn = document.getElementById('intro-skip-btn');
    const sfxBtn = document.getElementById('intro-sfx-btn');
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

    // ==========================================================
    // WEB AUDIO API RETRO CRT / GAMING SOUND EFFECTS
    // ==========================================================
    let audioCtx = null;
    let sfxEnabled = true;

    function getAudioCtx() {
        if (!sfxEnabled) return null;
        if (!audioCtx) {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            if (!Ctx) return null;
            try {
                audioCtx = new Ctx();
            } catch (_) {
                return null;
            }
        }
        if (audioCtx.state === 'suspended') {
            audioCtx.resume().catch(() => {});
        }
        return audioCtx.state === 'running' ? audioCtx : null;
    }

    // Unlock audio cleanly on first user gesture
    function unlockAudio() {
        if (!sfxEnabled) return;
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return;
        if (!audioCtx) {
            try {
                audioCtx = new Ctx();
            } catch (_) {
                return;
            }
        }
        if (audioCtx.state === 'suspended') {
            audioCtx.resume().catch(() => {});
        }
    }
    window.addEventListener('pointerdown', unlockAudio, { once: true, passive: true });
    window.addEventListener('keydown', unlockAudio, { once: true, passive: true });

    const crtAudio = {
        playShutter(stepIdx) {
            const ctx = getAudioCtx();
            if (!ctx) return;
            const now = ctx.currentTime;
            // Low mechanical thump (ascending pitch per step)
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sawtooth';
            const base = 78 + stepIdx * 18;
            osc.frequency.setValueAtTime(base * 1.4, now);
            osc.frequency.exponentialRampToValueAtTime(base * 0.45, now + 0.24);
            gain.gain.setValueAtTime(0.085, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
            const filter = ctx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(520, now);
            osc.connect(filter).connect(gain).connect(ctx.destination);
            osc.start(now);
            osc.stop(now + 0.3);

            // Brief metallic air whoosh
            const len = Math.floor(ctx.sampleRate * 0.22);
            const buf = ctx.createBuffer(1, len, ctx.sampleRate);
            const data = buf.getChannelData(0);
            for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
            const noise = ctx.createBufferSource();
            noise.buffer = buf;
            const bp = ctx.createBiquadFilter();
            bp.type = 'bandpass';
            bp.frequency.setValueAtTime(900 + stepIdx * 320, now);
            bp.Q.value = 1.6;
            const ng = ctx.createGain();
            ng.gain.setValueAtTime(0.055, now);
            ng.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
            noise.connect(bp).connect(ng).connect(ctx.destination);
            noise.start(now);
        },
        playGridOnline() {
            const ctx = getAudioCtx();
            if (!ctx) return;
            const now = ctx.currentTime;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(220, now);
            osc.frequency.exponentialRampToValueAtTime(660, now + 0.35);
            gain.gain.setValueAtTime(0.04, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
            osc.connect(gain).connect(ctx.destination);
            osc.start(now);
            osc.stop(now + 0.45);
        },
        playGlitchTick() {
            const ctx = getAudioCtx();
            if (!ctx) return;
            const now = ctx.currentTime;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'square';
            osc.frequency.setValueAtTime(1180 + Math.random() * 440, now);
            osc.frequency.exponentialRampToValueAtTime(340, now + 0.055);
            gain.gain.setValueAtTime(0.028, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
            osc.connect(gain).connect(ctx.destination);
            osc.start(now);
            osc.stop(now + 0.065);
        },
        playHover() {
            const ctx = getAudioCtx();
            if (!ctx) return;
            const now = ctx.currentTime;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(640, now);
            osc.frequency.setValueAtTime(920, now + 0.03);
            gain.gain.setValueAtTime(0.035, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
            osc.connect(gain).connect(ctx.destination);
            osc.start(now);
            osc.stop(now + 0.085);
        },
        playEnter() {
            const ctx = getAudioCtx();
            if (!ctx) return;
            const now = ctx.currentTime;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(520, now);
            osc.frequency.exponentialRampToValueAtTime(92, now + 0.38);
            gain.gain.setValueAtTime(0.075, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
            const lp = ctx.createBiquadFilter();
            lp.type = 'lowpass';
            lp.frequency.setValueAtTime(2200, now);
            lp.frequency.exponentialRampToValueAtTime(180, now + 0.4);
            osc.connect(lp).connect(gain).connect(ctx.destination);
            osc.start(now);
            osc.stop(now + 0.44);
        },
        playStandby() {
            const ctx = getAudioCtx();
            if (!ctx) return;
            const now = ctx.currentTime;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(420, now);
            osc.frequency.exponentialRampToValueAtTime(180, now + 0.25);
            gain.gain.setValueAtTime(0.045, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
            osc.connect(gain).connect(ctx.destination);
            osc.start(now);
            osc.stop(now + 0.3);
        }
    };

    if (sfxBtn) {
        sfxBtn.addEventListener('click', () => {
            sfxEnabled = !sfxEnabled;
            sfxBtn.textContent = sfxEnabled ? 'SFX: ON' : 'SFX: OFF';
            sfxBtn.setAttribute('aria-pressed', String(sfxEnabled));
            sfxBtn.classList.toggle('is-muted', !sfxEnabled);
            if (sfxEnabled) {
                unlockAudio();
                crtAudio.playHover();
            }
        });
    }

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
    // CHARACTER CANVAS: HD Layered Independent Motion
    // ==========================================================
    const charImg = new Image();
    charImg.src = 'assets/intro-character.png';

    function startCharacterMotion() {
        if (!charCanvas) return;
        const ctx = charCanvas.getContext('2d');
        const cw = charCanvas.width;
        const ch = charCanvas.height;
        const strips = 54;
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

                const breathY = prefersReducedMotion ? 0 : Math.sin(t * 1.1) * 3.2;
                const parX = parallax.x * 16;
                const parY = parallax.y * 8;

                for (let i = 0; i < strips; i++) {
                    const yNorm = i / (strips - 1);
                    let dx = 0;
                    if (!prefersReducedMotion) {
                        if (yNorm > 0.08 && yNorm < 0.42) {
                            const hairMask = Math.sin(((yNorm - 0.08) / 0.34) * Math.PI);
                            dx += Math.sin(t * 1.45 + yNorm * 7.5) * 1.85 * hairMask;
                        }
                        if (yNorm > 0.56) {
                            const clothMask = (yNorm - 0.56) / 0.44;
                            dx += Math.sin(t * 1.05 - yNorm * 5.2) * 2.4 * clothMask;
                        }
                    }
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
                if (Math.random() < 0.35) crtAudio.playGlitchTick();
            }
            if (Math.random() < 0.28 && hud && hud.classList.contains('is-interactive')) {
                hud.classList.remove('glitch-jolt');
                void hud.offsetWidth;
                hud.classList.add('glitch-jolt');
            }
        }, 1900);
    }

    // ==========================================================
    // STEP 1: FOUR ALTERNATING SPLIT-SCREEN BLAST-DOOR SHUTTERS
    //   01 Black -> UP / DOWN     (BOOT)
    //   02 White -> LEFT / RIGHT  (SYNC)
    //   03 Black -> UP / DOWN     (LINK)
    //   04 White -> LEFT / RIGHT  (ONLINE)
    // ==========================================================
    function runFourShutters(onComplete) {
        const steps = [
            { theme: 'black', dir: 'vertical',   idx: '01 / 04', status: 'BOOT',   a: 'SYS // INIT',      b: 'AXIS :: Y-SPLIT',  nextBg: '#f8f6f4' },
            { theme: 'white', dir: 'horizontal', idx: '02 / 04', status: 'SYNC',   a: 'GRID // CALIBR',   b: 'AXIS :: X-SPLIT',  nextBg: '#050203' },
            { theme: 'black', dir: 'vertical',   idx: '03 / 04', status: 'LINK',   a: 'SIGNAL // LOCK',   b: 'AXIS :: Y-SPLIT',  nextBg: '#f8f6f4' },
            { theme: 'white', dir: 'horizontal', idx: '04 / 04', status: 'ONLINE', a: 'CRT // READY',     b: 'AXIS :: X-SPLIT',  nextBg: '#ffffff' }
        ];
        let step = 0;

        function nextShutter() {
            if (!active) return;
            if (step >= steps.length) {
                shutter.style.display = 'none';
                onComplete();
                return;
            }
            const cfg = steps[step];
            const isHoriz = cfg.dir === 'horizontal';
            introRoot.style.background = cfg.nextBg;

            shutter.classList.toggle('mode-vertical', !isHoriz);
            shutter.classList.toggle('mode-horizontal', isHoriz);
            shutter.classList.toggle('theme-white', cfg.theme === 'white');

            if (shutterIndex) shutterIndex.textContent = cfg.idx;
            if (shutterStatus) shutterStatus.textContent = cfg.status;
            if (shutterLabelA) shutterLabelA.textContent = cfg.a;
            if (shutterLabelB) shutterLabelB.textContent = cfg.b;

            // Reset blast doors closed & centered badge visible
            shutterA.style.transition = 'none';
            shutterB.style.transition = 'none';
            shutterA.style.transform = isHoriz ? 'translateX(0%)' : 'translateY(0%)';
            shutterB.style.transform = isHoriz ? 'translateX(0%)' : 'translateY(0%)';
            shutterSeam.style.opacity = '0';
            if (shutterCenter) {
                shutterCenter.style.opacity = '1';
                shutterCenter.style.transform = 'translate(-50%, -50%) scale(1)';
            }

            void shutterA.offsetWidth;

            // Hold ~0.48s -> laser seam flash -> split open up/down or left/right (~0.44s)
            after(480, () => {
                if (!active) return;
                shutterSeam.style.opacity = '0.95';
                crtAudio.playShutter(step);
                if (shutterCenter) {
                    shutterCenter.style.opacity = '0';
                    shutterCenter.style.transform = 'translate(-50%, -50%) scale(1.12)';
                }
                after(70, () => {
                    if (!active) return;
                    shutterA.style.transition = 'transform 0.44s cubic-bezier(0.76, 0, 0.24, 1)';
                    shutterB.style.transition = 'transform 0.44s cubic-bezier(0.76, 0, 0.24, 1)';
                    if (isHoriz) {
                        shutterA.style.transform = 'translateX(-104%)';
                        shutterB.style.transform = 'translateX(104%)';
                    } else {
                        shutterA.style.transform = 'translateY(-104%)';
                        shutterB.style.transform = 'translateY(104%)';
                    }
                    shutterSeam.style.opacity = '0';
                    step += 1;
                    after(450, nextShutter);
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

        crtAudio.playGridOnline();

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
              .to(hud, {
                  opacity: 1, scaleX: 1.02, scaleY: 0.14, duration: 0.18, ease: 'steps(3)',
                  onStart: () => crtAudio.playGlitchTick()
              }, '+=1.05')
              .to(hud, { scaleX: 1, scaleY: 1, duration: 0.36, ease: 'back.out(1.25)' })
              .add(() => {
                  hud.classList.add('is-interactive', 'is-crt-live');
                  if (titleEl) titleEl.classList.add('is-revealing');
                  crtAudio.playGlitchTick();
              })
              .to(titleWrap, { opacity: 1, duration: 0.25, ease: 'power1.out' }, '-=0.05')
              .to(actionsEl, { opacity: 1, duration: 0.35, ease: 'power2.out' }, '+=0.3')
              .add(() => {
                  if (skipBtn) skipBtn.style.display = 'none';
                  if (titleEl) titleEl.classList.remove('is-revealing');
              });
        } else {
            gridLines.style.transition = 'opacity 0.72s ease';
            gridLines.style.opacity = '1';
            charWrap.style.transform = '';
            void charWrap.offsetWidth;
            after(220, () => charWrap.classList.add('is-emerged'));
            after(1420, () => {
                hud.style.transition = 'opacity 0.18s steps(3), transform 0.2s steps(3)';
                hud.style.opacity = '1';
                hud.style.transform = 'scaleX(1.02) scaleY(0.14)';
                crtAudio.playGlitchTick();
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
                crtAudio.playGlitchTick();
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

        runFourShutters(() => {
            showHudAndRevealFinal(false);
        });
    }

    function enterPortfolio() {
        crtAudio.playEnter();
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
        crtAudio.playStandby();
        if (window.history.length > 1 && document.referrer && !document.referrer.startsWith(window.location.origin)) {
            window.history.back();
        } else {
            standby.classList.add('open');
        }
    }

    // Arcade hover blips on HUD buttons
    [enterBtn, backBtn, rebootBtn].forEach((btn) => {
        if (btn) btn.addEventListener('mouseenter', () => crtAudio.playHover());
    });

    if (enterBtn) enterBtn.addEventListener('click', enterPortfolio);
    if (backBtn) backBtn.addEventListener('click', handleBack);
    if (skipBtn) skipBtn.addEventListener('click', () => showHudAndRevealFinal(true));
    if (rebootBtn) rebootBtn.addEventListener('click', beginSequence);
    if (replayBtn) {
        replayBtn.addEventListener('click', () => {
            crtAudio.playHover();
            window.scrollTo({ top: 0, behavior: 'auto' });
            beginSequence();
        });
    }

    beginSequence();
})();
