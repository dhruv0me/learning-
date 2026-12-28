const API_BASE = (window.PORTFOLIO_API_BASE || '').replace(/\/$/, '');

document.addEventListener('DOMContentLoaded', () => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    // ==========================================================
    // 1. THEME SYSTEM — Dark (white flowers) / Light (red flowers)
    // ==========================================================
    const themeBtn = document.getElementById('theme-toggle');
    const themeLabel = document.getElementById('theme-label');
    const hudModeTag = document.getElementById('hud-mode-tag');
    const metaTheme = document.getElementById('meta-theme-color');

    function applyTheme(isLight, notify = true) {
        document.body.classList.toggle('light-theme', isLight);
        if (themeBtn) themeBtn.setAttribute('aria-checked', String(isLight));
        if (themeLabel) themeLabel.textContent = isLight ? 'LIGHT' : 'DARK';
        if (hudModeTag) hudModeTag.textContent = isLight ? 'RED LILY' : 'WHITE LILY';
        if (metaTheme) metaTheme.setAttribute('content', isLight ? '#f5f2ec' : '#060608');
        if (notify) {
            window.dispatchEvent(new CustomEvent('themechange', { detail: { isLight } }));
        }
    }

    const savedTheme = localStorage.getItem('theme');
    applyTheme(savedTheme === 'light', false);

    if (themeBtn) {
        themeBtn.addEventListener('click', () => {
            const nextIsLight = !document.body.classList.contains('light-theme');
            localStorage.setItem('theme', nextIsLight ? 'light' : 'dark');
            applyTheme(nextIsLight, true);
        });
    }

    // ==========================================================
    // 2. BOTTOM-RISING SPIDER LILY (HIGANBANA) MEADOW CANVAS
    //    Inspired by dramatic silhouette field composition:
    //    Dark Mode:  Black screen + White spider lily meadow (crimson tips)
    //    Light Mode: White screen + Red spider lily meadow + ink shadows
    // ==========================================================
    const flowerCanvas = document.getElementById('flower-canvas');
    if (flowerCanvas) {
        const ctx = flowerCanvas.getContext('2d');
        let width = 0;
        let height = 0;
        let dpr = 1;
        let stalks = [];
        let petals = [];
        let rafId = 0;
        let time = 0;
        let pointer = { x: 0, y: 0, tx: 0, ty: 0 };

        function resizeCanvas() {
            dpr = Math.min(window.devicePixelRatio || 1, 2);
            width = window.innerWidth;
            height = window.innerHeight;
            flowerCanvas.width = Math.floor(width * dpr);
            flowerCanvas.height = Math.floor(height * dpr);
            flowerCanvas.style.width = `${width}px`;
            flowerCanvas.style.height = `${height}px`;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }

        function makeStalk(layer, baseXRatio, stemHeightRatio, headSize, tilt) {
            return {
                layer, // 0 = dense horizon bed, 1 = midground stalks, 2 = hero foreground
                baseXRatio,
                stemHeightRatio,
                headSize,
                tilt,
                phase: Math.random() * Math.PI * 2,
                swaySpeed: 0.008 + Math.random() * 0.009,
                swayAmp: 8 + layer * 11 + Math.random() * 7,
                seed: Math.random() * 20,
                petalCount: layer === 2 ? 9 : layer === 1 ? 7 : 6,
                stamenCount: layer === 2 ? 12 : layer === 1 ? 8 : 5,
                stemCurve: (Math.random() - 0.5) * 0.24
            };
        }

        function createPetal(randomizeY = true) {
            const layer = Math.random();
            return {
                x: Math.random() * (width + 100) - 50,
                y: randomizeY ? Math.random() * height : -24 - Math.random() * 80,
                length: 10 + layer * 14,
                width: 2.2 + layer * 3.2,
                angle: Math.random() * Math.PI * 2,
                spin: (Math.random() - 0.5) * 0.022,
                vx: -0.22 + Math.random() * 0.44,
                vy: 0.28 + layer * 0.58,
                swayPhase: Math.random() * Math.PI * 2,
                swayAmp: 0.35 + Math.random() * 0.5,
                layer,
                opacity: 0.22 + layer * 0.42
            };
        }

        function initField() {
            stalks = [];
            const isNarrow = width < 768;

            // Layer 0: Dense lower horizon bed across bottom of viewport
            const bedCount = isNarrow ? 16 : 30;
            for (let i = 0; i < bedCount; i++) {
                const x = (i / (bedCount - 1)) * 1.12 - 0.06 + (Math.random() - 0.5) * 0.04;
                const h = 0.09 + Math.random() * 0.16;
                const size = (isNarrow ? 26 : 38) + Math.random() * (isNarrow ? 20 : 30);
                stalks.push(makeStalk(0, x, h, size, (Math.random() - 0.5) * 0.45));
            }

            // Layer 1: Midground waving tall stems
            const midCount = isNarrow ? 8 : 14;
            for (let i = 0; i < midCount; i++) {
                const x = (i / (midCount - 1)) * 1.08 - 0.04 + (Math.random() - 0.5) * 0.06;
                const h = 0.2 + Math.random() * 0.19;
                const size = (isNarrow ? 34 : 52) + Math.random() * (isNarrow ? 18 : 28);
                stalks.push(makeStalk(1, x, h, size, (Math.random() - 0.5) * 0.38));
            }

            // Layer 2: Dramatic hero foreground stalks (like reference image!)
            const heroSpecs = isNarrow
                ? [
                    { x: 0.12, h: 0.44, s: 58, t: 0.16 },
                    { x: 0.88, h: 0.48, s: 64, t: -0.18 },
                    { x: 0.46, h: 0.31, s: 48, t: 0.08 }
                ]
                : [
                    { x: 0.05, h: 0.44, s: 76, t: 0.16 },
                    { x: 0.28, h: 0.62, s: 94, t: -0.06 },
                    { x: 0.56, h: 0.36, s: 72, t: 0.12 },
                    { x: 0.78, h: 0.49, s: 82, t: -0.14 },
                    { x: 0.94, h: 0.68, s: 102, t: -0.2 }
                ];
            for (const sp of heroSpecs) {
                stalks.push(makeStalk(2, sp.x, sp.h, sp.s, sp.t));
            }

            const petalCount = isNarrow ? 16 : 30;
            petals = Array.from({ length: petalCount }, () => createPetal(true));
        }

        function drawLilyBlossom(s, x, y, angle, isShadow, isLight) {
            const r = s.headSize;
            const alphaScale = s.layer === 0 ? 0.52 : s.layer === 1 ? 0.72 : 0.9;

            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(angle);

            let petalMain, petalShade, stamenCol, antherCol, calyxCol;
            if (isShadow) {
                petalMain = isLight ? 'rgba(20, 22, 28, 0.12)' : 'rgba(217, 4, 41, 0.12)';
                petalShade = petalMain;
                stamenCol = isLight ? 'rgba(20, 22, 28, 0.14)' : 'rgba(217, 4, 41, 0.14)';
                antherCol = stamenCol;
                calyxCol = stamenCol;
            } else if (isLight) {
                // Light Mode: Vivid blood-crimson red field
                petalMain = `rgba(208, 12, 34, ${alphaScale})`;
                petalShade = `rgba(148, 0, 22, ${alphaScale * 0.92})`;
                stamenCol = `rgba(186, 8, 30, ${Math.min(1, alphaScale + 0.06)})`;
                antherCol = `rgba(120, 0, 18, ${Math.min(1, alphaScale + 0.1)})`;
                calyxCol = `rgba(38, 22, 26, ${alphaScale * 0.85})`;
            } else {
                // Dark Mode: Bone-white & silver spider lily field with crimson anther tips
                const wAlpha = s.layer === 0 ? 0.34 : s.layer === 1 ? 0.52 : 0.76;
                petalMain = `rgba(245, 242, 237, ${wAlpha})`;
                petalShade = `rgba(186, 180, 174, ${wAlpha * 0.8})`;
                stamenCol = `rgba(255, 252, 248, ${Math.min(0.88, wAlpha + 0.08)})`;
                antherCol = `rgba(217, 4, 41, ${Math.min(0.95, wAlpha + 0.16)})`;
                calyxCol = `rgba(90, 86, 84, ${wAlpha * 0.8})`;
            }

            // Sharp green-charcoal calyx bracts hugging beneath the umbel
            ctx.fillStyle = calyxCol;
            for (let b = -1; b <= 1; b++) {
                ctx.save();
                ctx.rotate(b * 0.52);
                ctx.beginPath();
                ctx.moveTo(0, r * 0.08);
                ctx.quadraticCurveTo(b * r * 0.2, -r * 0.12, b * r * 0.42, -r * 0.2);
                ctx.quadraticCurveTo(b * r * 0.12, -r * 0.03, 0, r * 0.08);
                ctx.fill();
                ctx.restore();
            }

            // Long sweeping upward-arching stamens with anther bulbs (signature silhouette!)
            ctx.strokeStyle = stamenCol;
            ctx.lineCap = 'round';
            for (let i = 0; i < s.stamenCount; i++) {
                const t = s.stamenCount > 1 ? i / (s.stamenCount - 1) : 0.5;
                // Spread from left-upward to right-upward like Image 1
                const spread = (t - 0.5) * Math.PI * 1.18 + Math.sin(s.seed + i * 1.3) * 0.08;
                const len = r * (1.28 + Math.sin(i * 1.9 + s.seed) * 0.28);
                const archX = Math.sin(spread) * len;
                const archY = -Math.abs(Math.cos(spread * 0.72)) * len * 0.92 - r * 0.14;
                const ctrlX = archX * 0.52;
                const ctrlY = Math.min(0, archY * 0.25) + r * 0.08;

                ctx.lineWidth = Math.max(0.85, r * 0.017);
                ctx.beginPath();
                ctx.moveTo(0, -r * 0.06);
                ctx.quadraticCurveTo(ctrlX, ctrlY, archX, archY);
                ctx.stroke();

                // Anther bulb tip
                ctx.fillStyle = antherCol;
                ctx.beginPath();
                ctx.ellipse(archX, archY, Math.max(1.6, r * 0.034), Math.max(1.0, r * 0.02), spread, 0, Math.PI * 2);
                ctx.fill();
            }

            // Ruffled, recurved spider lily petals fanning outward & curling down
            for (let i = 0; i < s.petalCount; i++) {
                const t = s.petalCount > 1 ? i / (s.petalCount - 1) : 0.5;
                const pAngle = -Math.PI * 0.96 + t * Math.PI * 0.92 + Math.sin(s.seed + i * 2.1) * 0.12;
                const pLen = r * (0.62 + (i % 3) * 0.15);
                const wave = Math.sin(s.seed + i * 1.7) * r * 0.22;
                const tipDrop = r * (0.28 + (i % 2) * 0.14);

                ctx.save();
                ctx.rotate(pAngle + Math.PI / 2);
                ctx.fillStyle = i % 2 === 0 ? petalMain : petalShade;
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.bezierCurveTo(
                    wave - r * 0.14, -pLen * 0.42,
                    wave + r * 0.18, -pLen * 0.88,
                    wave * 1.25, -pLen + tipDrop * 0.25
                );
                // Curled backward tip
                ctx.bezierCurveTo(
                    wave * 1.55 + r * 0.16, -pLen * 0.72,
                    wave * 0.85 + r * 0.1, -pLen * 0.28,
                    r * 0.04, 0
                );
                ctx.closePath();
                ctx.fill();
                ctx.restore();
            }

            ctx.restore();
        }

        function drawStalk(s, isShadow, isLight) {
            const baseX = s.baseXRatio * width + pointer.x * (s.layer * 22);
            const baseY = height + 18;
            const sway = Math.sin(time * s.swaySpeed + s.phase) * s.swayAmp;
            const stemH = s.stemHeightRatio * height;
            const topX = baseX + s.stemCurve * stemH + sway + pointer.x * (s.layer * 14);
            const topY = height - stemH + pointer.y * (s.layer * 10);

            const ox = isShadow ? (isLight ? 30 + s.layer * 24 : -10) : 0;
            const oy = isShadow ? (isLight ? -16 - s.layer * 10 : 8) : 0;

            const ctrlX = (baseX + topX) * 0.5 - s.tilt * 34 + sway * 0.35 + ox;
            const ctrlY = (baseY + topY) * 0.5 + oy;

            // Stem gradient (dark sumi/green-charcoal in light mode, silver-ash fading down in dark mode)
            const stemW = Math.max(1.2, s.headSize * 0.068);
            ctx.beginPath();
            ctx.moveTo(baseX + ox, baseY + oy);
            ctx.quadraticCurveTo(ctrlX, ctrlY, topX + ox, topY + oy);
            ctx.lineWidth = stemW;
            ctx.lineCap = 'round';

            if (isShadow) {
                ctx.strokeStyle = isLight ? 'rgba(20, 22, 28, 0.1)' : 'rgba(217, 4, 41, 0.08)';
            } else if (isLight) {
                ctx.strokeStyle = s.layer === 0 ? 'rgba(85, 16, 26, 0.45)' : 'rgba(28, 24, 24, 0.8)';
            } else {
                const a = s.layer === 0 ? 0.25 : s.layer === 1 ? 0.42 : 0.62;
                ctx.strokeStyle = `rgba(110, 105, 102, ${a})`;
            }
            ctx.stroke();

            // Draw blossom head at top of stalk
            const headAngle = s.tilt + Math.sin(time * s.swaySpeed + s.phase) * 0.05;
            drawLilyBlossom(s, topX + ox, topY + oy, headAngle, isShadow, isLight);
        }

        function drawFrame() {
            const isLight = document.body.classList.contains('light-theme');
            ctx.clearRect(0, 0, width, height);

            if (!prefersReducedMotion) time += 1;
            pointer.x += (pointer.tx - pointer.x) * 0.04;
            pointer.y += (pointer.ty - pointer.y) * 0.04;

            // Soft bottom atmospheric haze echoing the glowing base of Image 1
            const grad = ctx.createLinearGradient(0, height * 0.58, 0, height);
            if (isLight) {
                grad.addColorStop(0, 'rgba(184, 0, 31, 0)');
                grad.addColorStop(1, 'rgba(184, 0, 31, 0.13)');
            } else {
                grad.addColorStop(0, 'rgba(245, 242, 237, 0)');
                grad.addColorStop(1, 'rgba(217, 4, 41, 0.12)');
            }
            ctx.fillStyle = grad;
            ctx.fillRect(0, height * 0.58, width, height * 0.42);

            // Render stalks back-to-front by layer
            for (let layer = 0; layer <= 2; layer++) {
                const layerStalks = stalks.filter((st) => st.layer === layer);
                if (isLight && layer >= 1) {
                    for (const s of layerStalks) drawStalk(s, true, isLight);
                }
                for (const s of layerStalks) drawStalk(s, false, isLight);
            }

            // Drifting petals floating softly above the meadow
            for (const p of petals) {
                if (!prefersReducedMotion) {
                    p.swayPhase += 0.018;
                    p.x += p.vx + Math.sin(p.swayPhase) * p.swayAmp;
                    p.y += p.vy;
                    p.angle += p.spin;
                    if (p.y > height + 30) Object.assign(p, createPetal(false));
                    if (p.x < -40) p.x = width + 30;
                    if (p.x > width + 40) p.x = -30;
                }

                const px = p.x + pointer.x * (p.layer * 16);
                const py = p.y + pointer.y * (p.layer * 12);
                ctx.save();
                ctx.translate(px, py);
                ctx.rotate(p.angle);
                ctx.beginPath();
                ctx.moveTo(-p.length * 0.5, 0);
                ctx.quadraticCurveTo(0, -p.width, p.length * 0.5, 0);
                ctx.quadraticCurveTo(0, p.width * 0.55, -p.length * 0.5, 0);
                ctx.closePath();
                ctx.fillStyle = isLight
                    ? `rgba(184, 0, 31, ${p.opacity * 0.72})`
                    : `rgba(245, 242, 237, ${p.opacity * 0.58})`;
                ctx.fill();
                ctx.restore();
            }

            if (!prefersReducedMotion && !document.hidden) {
                rafId = requestAnimationFrame(drawFrame);
            }
        }

        resizeCanvas();
        initField();
        drawFrame(0);

        let resizeTimer;
        window.addEventListener('resize', () => {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(() => {
                resizeCanvas();
                initField();
                if (prefersReducedMotion) drawFrame(0);
            }, 180);
        }, { passive: true });

        window.addEventListener('mousemove', (e) => {
            pointer.tx = (e.clientX / width) - 0.5;
            pointer.ty = (e.clientY / height) - 0.5;
        }, { passive: true });

        window.addEventListener('themechange', () => {
            if (prefersReducedMotion) drawFrame(0);
        });

        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                cancelAnimationFrame(rafId);
            } else if (!prefersReducedMotion) {
                cancelAnimationFrame(rafId);
                rafId = requestAnimationFrame(drawFrame);
            }
        });
    }

    // ==========================================================
    // 3. MINIMAL CROSSHAIR CURSOR (Desktop fine pointer only)
    // ==========================================================
    const cursorRing = document.getElementById('cursor-ring');
    const cursorDot = document.getElementById('cursor-dot');
    if (isFinePointer && cursorRing && cursorDot && !prefersReducedMotion) {
        let cx = 0, cy = 0, tx = 0, ty = 0;
        let active = false;

        document.addEventListener('mousemove', (e) => {
            tx = e.clientX;
            ty = e.clientY;
            cursorDot.style.transform = `translate(${tx}px, ${ty}px) translate(-50%, -50%)`;
            if (!active) {
                active = true;
                cx = tx;
                cy = ty;
                document.body.classList.add('cursor-visible');
                loopCursor();
            }
        }, { passive: true });

        document.addEventListener('mouseleave', () => {
            document.body.classList.remove('cursor-visible');
            active = false;
        });

        document.querySelectorAll('a, button, .project-card, .hero-3d-stage, .skill-stage').forEach((el) => {
            el.addEventListener('mouseenter', () => cursorRing.classList.add('active'));
            el.addEventListener('mouseleave', () => cursorRing.classList.remove('active'));
        });

        function loopCursor() {
            if (!active || document.hidden) return;
            cx += (tx - cx) * 0.16;
            cy += (ty - cy) * 0.16;
            cursorRing.style.transform = `translate(${cx}px, ${cy}px) translate(-50%, -50%)`;
            requestAnimationFrame(loopCursor);
        }
    }

    // ==========================================================
    // 4. NAVIGATION, SCROLL STATE & MOBILE MENU
    // ==========================================================
    const navbar = document.getElementById('navbar');
    const hamburger = document.getElementById('hamburger');
    const navLinks = document.getElementById('nav-links');
    const navOverlay = document.getElementById('nav-overlay');

    function setMenuOpen(open) {
        if (!hamburger || !navLinks || !navOverlay) return;
        hamburger.classList.toggle('active', open);
        hamburger.setAttribute('aria-expanded', String(open));
        navLinks.classList.toggle('open', open);
        navOverlay.classList.toggle('active', open);
    }

    if (hamburger) {
        hamburger.addEventListener('click', () => {
            setMenuOpen(!navLinks.classList.contains('open'));
        });
    }
    if (navOverlay) {
        navOverlay.addEventListener('click', () => setMenuOpen(false));
    }

    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
        anchor.addEventListener('click', (e) => {
            const href = anchor.getAttribute('href');
            if (!href || href === '#') return;
            const target = document.querySelector(href);
            if (!target) return;
            e.preventDefault();
            target.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
            setMenuOpen(false);
        });
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') setMenuOpen(false);
    });

    window.addEventListener('scroll', () => {
        if (navbar) navbar.classList.toggle('scrolled', window.scrollY > 40);
    }, { passive: true });

    // Active section highlighting
    const navItems = Array.from(document.querySelectorAll('.nav-link'));
    const sections = [document.getElementById('home'), ...navItems.map((a) => document.querySelector(a.getAttribute('href')))]
        .filter(Boolean);

    if ('IntersectionObserver' in window && sections.length) {
        const navObserver = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    const id = '#' + entry.target.id;
                    navItems.forEach((link) => {
                        link.classList.toggle('active', id !== '#home' && link.getAttribute('href') === id);
                    });
                }
            });
        }, { rootMargin: '-40% 0px -50% 0px' });
        sections.forEach((sec) => navObserver.observe(sec));
    }

    window.addEventListener('scroll', () => {
        if (window.scrollY < 240) {
            navItems.forEach((link) => link.classList.remove('active'));
        }
    }, { passive: true });

    // Section reveals
    const revealSections = document.querySelectorAll('.reveal-section');
    if ('IntersectionObserver' in window) {
        const revealObserver = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('revealed');
                    revealObserver.unobserve(entry.target);
                }
            });
        }, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });
        revealSections.forEach((sec) => revealObserver.observe(sec));
    } else {
        revealSections.forEach((sec) => sec.classList.add('revealed'));
    }

    // ==========================================================
    // 5. TYPED SUBTITLE
    // ==========================================================
    const typedEl = document.getElementById('typed-text');
    if (typedEl) {
        const phrases = [
            'B.Tech CSE (AI) Student',
            'Full Stack Web Developer',
            'Creative Problem Solver',
            'Building Interactive 3D Web'
        ];
        if (prefersReducedMotion) {
            typedEl.textContent = phrases[0];
        } else {
            let pIdx = 0;
            let cIdx = 0;
            let deleting = false;

            const tick = () => {
                const word = phrases[pIdx];
                if (deleting) {
                    cIdx--;
                    typedEl.textContent = word.slice(0, cIdx);
                } else {
                    cIdx++;
                    typedEl.textContent = word.slice(0, cIdx);
                }

                let delay = deleting ? 36 : 72;
                if (!deleting && cIdx === word.length) {
                    deleting = true;
                    delay = 1900;
                } else if (deleting && cIdx === 0) {
                    deleting = false;
                    pIdx = (pIdx + 1) % phrases.length;
                    delay = 360;
                }
                setTimeout(tick, delay);
            };
            setTimeout(tick, 600);
        }
    }

    // ==========================================================
    // 6. INTERACTIVE SKILLS -> DISPATCHES TO 3D RELIC CORE
    // ==========================================================
    const skillBtns = document.querySelectorAll('.skill-btn');
    const skillIcon = document.getElementById('skill-popup-icon');
    const skillName = document.getElementById('skill-popup-name');
    const skillNote = document.getElementById('skill-popup-note');
    const skillIndex = document.getElementById('skill-popup-index');

    skillBtns.forEach((btn, idx) => {
        btn.addEventListener('click', () => {
            skillBtns.forEach((b) => {
                b.classList.remove('active');
                b.setAttribute('aria-selected', 'false');
            });
            btn.classList.add('active');
            btn.setAttribute('aria-selected', 'true');

            const name = btn.dataset.name || '';
            const icon = btn.dataset.icon || '';
            const color = btn.dataset.color || '#d90429';
            const note = btn.dataset.note || '';
            const index = btn.dataset.index || String(idx + 1).padStart(2, '0');

            if (skillIcon) skillIcon.className = icon;
            if (skillName) skillName.textContent = name;
            if (skillNote) skillNote.textContent = note;
            if (skillIndex) skillIndex.textContent = `${index} / 07`;

            window.dispatchEvent(new CustomEvent('skillchange', {
                detail: { index: idx, name, color }
            }));
        });
    });

    // ==========================================================
    // 7. 3D PERSPECTIVE TILT HELPER
    // ==========================================================
    function attachTilt(el, maxTilt = 7) {
        if (!isFinePointer || prefersReducedMotion) return;
        el.addEventListener('mousemove', (e) => {
            const r = el.getBoundingClientRect();
            const px = (e.clientX - r.left) / r.width - 0.5;
            const py = (e.clientY - r.top) / r.height - 0.5;
            el.style.transform = `perspective(900px) rotateX(${(-py * maxTilt).toFixed(2)}deg) rotateY(${(px * maxTilt).toFixed(2)}deg) translateY(-4px)`;
        });
        el.addEventListener('mouseleave', () => {
            el.style.transform = '';
        });
    }

    document.querySelectorAll('.tilt-surface').forEach((el) => attachTilt(el, 5));

    // ==========================================================
    // 8. SAFE PROJECTS RENDERER (no innerHTML XSS, no auto-POST)
    // ==========================================================
    const DEFAULT_PROJECTS = [
        {
            id: 1,
            title: 'Crimson Spider Lily Portfolio',
            cat: 'Web Dev',
            img: 'assets/higanbana-art.jpg',
            url: 'https://dhruv0me.github.io/learning-/'
        },
        {
            id: 2,
            title: 'Monochrome Ghoul UI Concept',
            cat: 'Anime UI',
            img: 'assets/ghoul-panel.jpg',
            url: ''
        },
        {
            id: 3,
            title: 'Higanbana Paper Study',
            cat: 'Editorial',
            img: 'assets/higanbana-light.jpg',
            url: ''
        },
        {
            id: 4,
            title: 'Nebula Interface',
            cat: 'Design',
            img: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=600&q=80',
            url: ''
        },
        {
            id: 5,
            title: 'Neon Terminal App',
            cat: 'Tech',
            img: 'https://images.unsplash.com/photo-1555680202-c86f0e12f086?auto=format&fit=crop&w=600&q=80',
            url: ''
        },
        {
            id: 6,
            title: 'Architecture Decay Study',
            cat: 'Visual',
            img: 'https://images.unsplash.com/photo-1449157291145-7efd050a4d0e?auto=format&fit=crop&w=600&q=80',
            url: ''
        }
    ];

    function sanitizeUrl(url) {
        if (typeof url !== 'string') return '';
        const trimmed = url.trim();
        if (!trimmed) return '';
        if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
            return trimmed;
        }
        return '';
    }

    function sanitizeImg(img) {
        if (typeof img !== 'string') return 'assets/higanbana-art.jpg';
        const trimmed = img.trim();
        if (
            trimmed.startsWith('assets/') ||
            trimmed.startsWith('https://') ||
            trimmed.startsWith('http://') ||
            trimmed.startsWith('data:image/')
        ) {
            return trimmed;
        }
        return 'assets/higanbana-art.jpg';
    }

    const gridEl = document.getElementById('projects-grid');
    if (gridEl) {
        const renderProjects = (projects) => {
            gridEl.textContent = '';
            projects.forEach((p, idx) => {
                const safeUrl = sanitizeUrl(p.url);
                const card = document.createElement(safeUrl ? 'a' : 'article');
                card.className = 'project-card';
                if (safeUrl) {
                    card.href = safeUrl;
                    card.target = '_blank';
                    card.rel = 'noopener noreferrer';
                }

                const imgWrap = document.createElement('div');
                imgWrap.className = 'project-card-img';

                const img = document.createElement('img');
                const safeSrc = sanitizeImg(p.img);
                img.src = safeSrc;
                img.alt = String(p.title || 'Project preview');
                img.loading = safeSrc.startsWith('assets/') ? 'eager' : 'lazy';
                img.decoding = 'async';

                const num = document.createElement('span');
                num.className = 'project-card-num';
                num.textContent = String(idx + 1).padStart(2, '0');

                imgWrap.appendChild(img);
                imgWrap.appendChild(num);

                const body = document.createElement('div');
                body.className = 'project-card-body';

                const badge = document.createElement('span');
                badge.className = 'project-card-badge';
                badge.textContent = String(p.cat || 'Project');

                const title = document.createElement('h3');
                title.className = 'project-card-title';
                title.textContent = String(p.title || 'Untitled');

                body.appendChild(badge);
                body.appendChild(title);

                if (safeUrl) {
                    const arrow = document.createElement('span');
                    arrow.className = 'project-card-link-icon';
                    arrow.setAttribute('aria-hidden', 'true');
                    arrow.textContent = '↗';
                    body.appendChild(arrow);
                }

                card.appendChild(imgWrap);
                card.appendChild(body);
                attachTilt(card, 6);
                gridEl.appendChild(card);
            });
        };

        // Render immediately for zero layout flicker, then hydrate if a backend URL is configured
        renderProjects(DEFAULT_PROJECTS);

        if (API_BASE) {
            fetch(API_BASE + '/api/projects')
                .then((res) => (res.ok ? res.json() : null))
                .then((data) => {
                    if (Array.isArray(data) && data.length > 0) {
                        renderProjects(data);
                    }
                })
                .catch(() => {
                    // Static deployment fallback already rendered
                });
        }
    }

    // ==========================================================
    // 9. CONTACT FORM HANDLER
    // ==========================================================
    const contactForm = document.getElementById('contact-form');
    const contactStatus = document.getElementById('contact-status');
    const submitBtn = document.getElementById('contact-submit');

    if (contactForm && contactStatus && submitBtn) {
        const defaultBtnLabel = submitBtn.querySelector('span');
        contactForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const name = document.getElementById('contact-name').value.trim();
            const email = document.getElementById('contact-email').value.trim();
            const message = document.getElementById('contact-message').value.trim();

            if (!name || !email || !message) {
                contactStatus.textContent = 'Please fill in all fields.';
                contactStatus.className = 'form-status error';
                return;
            }

            if (!API_BASE) {
                contactStatus.textContent = 'Backend not connected yet — email dhruvsen681@gmail.com directly.';
                contactStatus.className = 'form-status error';
                return;
            }

            submitBtn.disabled = true;
            if (defaultBtnLabel) defaultBtnLabel.textContent = 'SENDING...';
            contactStatus.textContent = '';
            contactStatus.className = 'form-status';

            try {
                const res = await fetch(API_BASE + '/api/contact', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ name, email, message })
                });
                let data = {};
                try {
                    data = await res.json();
                } catch (_) {
                    data = {};
                }

                if (res.ok) {
                    contactStatus.textContent = 'Message sent successfully.';
                    contactStatus.className = 'form-status success';
                    contactForm.reset();
                } else {
                    contactStatus.textContent = data.error || 'Failed to send message.';
                    contactStatus.className = 'form-status error';
                }
            } catch (_) {
                contactStatus.textContent = 'Could not reach the backend server right now.';
                contactStatus.className = 'form-status error';
            } finally {
                submitBtn.disabled = false;
                if (defaultBtnLabel) defaultBtnLabel.textContent = 'SEND MESSAGE';
                setTimeout(() => {
                    contactStatus.textContent = '';
                    contactStatus.className = 'form-status';
                }, 5500);
            }
        });
    }
});
