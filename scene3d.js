/* ==========================================================
   INTERACTIVE THREE.JS 3D MODELS — TOKYO GHOUL AESTHETIC
   1. Hero Stage:  3D Higanbana (Spider Lily) + Thorned Halo
                   + Animated Kagune Ribbons + Orbiting Petals
   2. Skill Stage: 3D Kakuja Crystal Relic + Counter-rotating
                   Geometric Rings morphing per selected skill
   ========================================================== */

const heroFallback = document.getElementById('hero-3d-fallback');

function showFallback() {
    if (heroFallback) heroFallback.classList.add('visible');
}

function attachDragOrbit(el, state) {
    let dragging = false;
    let lastX = 0;
    let lastY = 0;

    el.addEventListener('pointerdown', (e) => {
        dragging = true;
        lastX = e.clientX;
        lastY = e.clientY;
        state.dragging = true;
        el.setPointerCapture?.(e.pointerId);
    });

    el.addEventListener('pointermove', (e) => {
        if (!dragging) {
            const rect = el.getBoundingClientRect();
            state.hoverX = ((e.clientX - rect.left) / rect.width - 0.5) * 0.55;
            state.hoverY = ((e.clientY - rect.top) / rect.height - 0.5) * 0.35;
            return;
        }
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        lastX = e.clientX;
        lastY = e.clientY;
        state.velY = dx * 0.009;
        state.velX = dy * 0.006;
        state.rotY += state.velY;
        state.rotX = Math.max(-0.65, Math.min(0.65, state.rotX + state.velX));
    });

    const endDrag = () => {
        dragging = false;
        state.dragging = false;
    };
    el.addEventListener('pointerup', endDrag);
    el.addEventListener('pointercancel', endDrag);
    el.addEventListener('pointerleave', () => {
        state.hoverX = 0;
        state.hoverY = 0;
    });
}

async function initScenes() {
    let THREE;
    try {
        THREE = await import('three');
    } catch (err) {
        console.warn('Three.js could not load; displaying anime panel fallback.', err);
        showFallback();
        return;
    }

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isLightNow = () => document.body.classList.contains('light-theme');

    // ==========================================================
    // SCENE 1: 3D HIGANBANA (SPIDER LILY) + THORNED HALO
    // ==========================================================
    function initHeroScene() {
        const canvas = document.getElementById('hero-3d-canvas');
        const stage = document.getElementById('hero-3d-stage');
        if (!canvas || !stage) return null;

        let renderer;
        try {
            renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
        } catch (err) {
            showFallback();
            return null;
        }
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2.5));

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 60);
        camera.position.set(0, 0.35, 8.2);

        // Lighting rig
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.85);
        scene.add(ambientLight);

        const keyLight = new THREE.DirectionalLight(0xffffff, 1.9);
        keyLight.position.set(4, 5, 6);
        scene.add(keyLight);

        const rimLight = new THREE.PointLight(0xd90429, 4.5, 20);
        rimLight.position.set(-3.5, 2.2, 2.5);
        scene.add(rimLight);

        const haloLight = new THREE.PointLight(0x7ee8fa, 2.2, 18);
        haloLight.position.set(3.2, 3.0, -2.5);
        scene.add(haloLight);

        // Shared reactive materials
        const petalMat = new THREE.MeshStandardMaterial({
            color: 0xf5f2ed,
            emissive: 0x3b0812,
            emissiveIntensity: 0.4,
            roughness: 0.34,
            metalness: 0.08,
            side: THREE.DoubleSide
        });

        const stamenMat = new THREE.MeshStandardMaterial({
            color: 0xffffff,
            emissive: 0xd90429,
            emissiveIntensity: 0.35,
            roughness: 0.4
        });

        const antherMat = new THREE.MeshStandardMaterial({
            color: 0xd90429,
            emissive: 0xff1e42,
            emissiveIntensity: 0.9,
            roughness: 0.25
        });

        const stemMat = new THREE.MeshStandardMaterial({
            color: 0x262228,
            roughness: 0.65,
            metalness: 0.2
        });

        const haloMat = new THREE.MeshStandardMaterial({
            color: 0x7ee8fa,
            emissive: 0x7ee8fa,
            emissiveIntensity: 0.7,
            roughness: 0.2,
            metalness: 0.85
        });

        const spikeMat = new THREE.MeshStandardMaterial({
            color: 0xf5f2ed,
            emissive: 0x283844,
            emissiveIntensity: 0.45,
            roughness: 0.25,
            metalness: 0.85
        });

        const kaguneMat = new THREE.MeshStandardMaterial({
            color: 0xd90429,
            emissive: 0x8f0018,
            emissiveIntensity: 0.65,
            roughness: 0.28,
            metalness: 0.35,
            transparent: true,
            opacity: 0.88
        });

        const floatingPetalMat = new THREE.MeshBasicMaterial({
            color: 0xf5f2ed,
            transparent: true,
            opacity: 0.75,
            side: THREE.DoubleSide
        });

        // Root pivot
        const root = new THREE.Group();
        scene.add(root);

        // Helper: Build one intricate 3D Spider Lily blossom
        function buildBlossom(scale = 1) {
            const g = new THREE.Group();

            // 6 dramatically recurved wavy ribbon petals
            const petalCount = 6;
            for (let i = 0; i < petalCount; i++) {
                const a = (i / petalCount) * Math.PI * 2;
                const pCurve = new THREE.CatmullRomCurve3([
                    new THREE.Vector3(0, 0, 0),
                    new THREE.Vector3(0.45, 0.25, 0.04 * (i % 2 ? 1 : -1)),
                    new THREE.Vector3(0.95, 0.1, -0.05 * (i % 2 ? 1 : -1)),
                    new THREE.Vector3(1.25, -0.35, 0.06),
                    new THREE.Vector3(1.04, -0.68, -0.04)
                ]);
                const pGeo = new THREE.TubeGeometry(pCurve, 22, 0.068, 6, false);
                // Flatten slightly for delicate ribbon petal profile
                pGeo.scale(1, 0.58, 1.85);
                const mesh = new THREE.Mesh(pGeo, petalMat);
                mesh.rotation.y = a;
                g.add(mesh);
            }

            // 10 long sweeping curved stamens with glowing anther tips
            const stamenCount = 10;
            for (let i = 0; i < stamenCount; i++) {
                const a = (i / stamenCount) * Math.PI * 2 + 0.18;
                const reach = 1.65 + (i % 3) * 0.18;
                const lift = 0.75 + (i % 2) * 0.22;
                const sCurve = new THREE.CatmullRomCurve3([
                    new THREE.Vector3(0, 0.02, 0),
                    new THREE.Vector3(reach * 0.42, lift * 0.65, 0),
                    new THREE.Vector3(reach * 0.85, lift * 0.82, 0.06 * (i % 2 ? 1 : -1)),
                    new THREE.Vector3(reach, lift * 0.35, 0)
                ]);
                const sGeo = new THREE.TubeGeometry(sCurve, 18, 0.015, 5, false);
                const sMesh = new THREE.Mesh(sGeo, stamenMat);
                sMesh.rotation.y = a;
                g.add(sMesh);

                const tipGeo = new THREE.SphereGeometry(0.042, 8, 8);
                tipGeo.scale(1.45, 0.75, 0.85);
                const tip = new THREE.Mesh(tipGeo, antherMat);
                tip.position.set(reach, lift * 0.35, 0);
                const holder = new THREE.Group();
                holder.rotation.y = a;
                holder.add(tip);
                g.add(holder);
            }

            // Central receptacle core
            const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 1), antherMat);
            g.add(core);

            g.scale.setScalar(scale);
            return g;
        }

        // Main flower cluster (umbel of 3 blossoms)
        const flowerGroup = new THREE.Group();
        flowerGroup.position.set(0, 0.45, 0);
        root.add(flowerGroup);

        const b1 = buildBlossom(1.0);
        b1.position.set(0, 0.25, 0.15);
        b1.rotation.set(0.32, 0, 0.08);
        flowerGroup.add(b1);

        const b2 = buildBlossom(0.76);
        b2.position.set(-0.68, -0.1, -0.12);
        b2.rotation.set(0.55, -0.7, 0.68);
        flowerGroup.add(b2);

        const b3 = buildBlossom(0.76);
        b3.position.set(0.72, -0.06, -0.08);
        b3.rotation.set(0.45, 0.85, -0.62);
        flowerGroup.add(b3);

        // Curved slender stem
        const stemCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(0, 0.2, 0.05),
            new THREE.Vector3(-0.14, -0.9, -0.05),
            new THREE.Vector3(-0.34, -2.0, -0.12),
            new THREE.Vector3(-0.55, -3.1, -0.2)
        ]);
        const stemMesh = new THREE.Mesh(new THREE.TubeGeometry(stemCurve, 28, 0.055, 8, false), stemMat);
        flowerGroup.add(stemMesh);

        // Small pedicels connecting side blossoms to main crown
        const ped2 = new THREE.Mesh(
            new THREE.TubeGeometry(
                new THREE.CatmullRomCurve3([
                    new THREE.Vector3(0, 0.05, 0.05),
                    new THREE.Vector3(-0.68, -0.1, -0.12)
                ]), 8, 0.03, 6, false
            ),
            stemMat
        );
        const ped3 = new THREE.Mesh(
            new THREE.TubeGeometry(
                new THREE.CatmullRomCurve3([
                    new THREE.Vector3(0, 0.05, 0.05),
                    new THREE.Vector3(0.72, -0.06, -0.08)
                ]), 8, 0.03, 6, false
            ),
            stemMat
        );
        flowerGroup.add(ped2, ped3);

        // Kaneki-inspired Thorned Geometric Halo behind the lily
        const haloGroup = new THREE.Group();
        haloGroup.position.set(0, 0.55, -0.95);
        root.add(haloGroup);

        const outerRing = new THREE.Mesh(new THREE.TorusGeometry(2.25, 0.028, 10, 72), haloMat);
        const innerRing = new THREE.Mesh(new THREE.TorusGeometry(1.92, 0.014, 8, 72), spikeMat);
        haloGroup.add(outerRing, innerRing);

        const spikeCount = 16;
        for (let i = 0; i < spikeCount; i++) {
            const a = (i / spikeCount) * Math.PI * 2;
            const len = i % 2 === 0 ? 0.56 : 0.3;
            const spike = new THREE.Mesh(new THREE.ConeGeometry(i % 2 === 0 ? 0.08 : 0.055, len, 4), spikeMat);
            spike.position.set(Math.cos(a) * (2.25 + len * 0.42), Math.sin(a) * (2.25 + len * 0.42), 0);
            spike.rotation.z = a - Math.PI / 2;
            haloGroup.add(spike);
        }

        // Dynamic Kagune-inspired flowing crimson ribbons
        const ribbonGroup = new THREE.Group();
        root.add(ribbonGroup);
        const ribbonCurves = [
            [
                new THREE.Vector3(-0.3, -2.1, -0.4),
                new THREE.Vector3(-2.1, -1.1, 0.35),
                new THREE.Vector3(-2.45, 0.8, -0.25),
                new THREE.Vector3(-1.35, 2.35, -0.55)
            ],
            [
                new THREE.Vector3(0.1, -1.9, -0.3),
                new THREE.Vector3(2.2, -0.9, 0.45),
                new THREE.Vector3(2.4, 1.05, -0.2),
                new THREE.Vector3(1.2, 2.45, -0.45)
            ],
            [
                new THREE.Vector3(-0.1, -2.3, -0.2),
                new THREE.Vector3(0.85, -1.75, 1.15),
                new THREE.Vector3(-0.65, -0.95, 1.55),
                new THREE.Vector3(-1.7, 0.3, 0.9)
            ]
        ];

        ribbonCurves.forEach((pts, idx) => {
            const curve = new THREE.CatmullRomCurve3(pts);
            const geo = new THREE.TubeGeometry(curve, 36, idx === 2 ? 0.032 : 0.048, 6, false);
            ribbonGroup.add(new THREE.Mesh(geo, kaguneMat));
        });

        // Orbiting 3D petals
        const petalGeo = new THREE.BufferGeometry();
        const pVerts = new Float32Array([
            -0.16, 0, 0,
            0, 0.06, 0.03,
            0.16, 0, 0,
            -0.16, 0, 0,
            0.16, 0, 0,
            0, -0.045, -0.02
        ]);
        petalGeo.setAttribute('position', new THREE.BufferAttribute(pVerts, 3));

        const orbitPetals = [];
        for (let i = 0; i < 42; i++) {
            const m = new THREE.Mesh(petalGeo, floatingPetalMat);
            const radius = 1.6 + Math.random() * 2.1;
            const angle = Math.random() * Math.PI * 2;
            const y = (Math.random() - 0.5) * 4.8;
            m.userData = {
                radius,
                angle,
                y,
                speed: 0.002 + Math.random() * 0.006,
                rise: 0.004 + Math.random() * 0.008,
                spinX: Math.random() * 0.04,
                spinY: Math.random() * 0.04
            };
            m.scale.setScalar(0.65 + Math.random() * 0.9);
            scene.add(m);
            orbitPetals.push(m);
        }

        function applyHeroTheme(isLight) {
            if (isLight) {
                // Light Mode: Crimson Red Spider Lily + Ink Black Halo
                petalMat.color.setHex(0xc90022);
                petalMat.emissive.setHex(0x52000e);
                petalMat.emissiveIntensity = 0.25;
                stamenMat.color.setHex(0x9e0019);
                stamenMat.emissive.setHex(0xc90022);
                stamenMat.emissiveIntensity = 0.2;
                antherMat.color.setHex(0x5a000d);
                antherMat.emissive.setHex(0xb8001f);
                antherMat.emissiveIntensity = 0.3;
                stemMat.color.setHex(0x161418);
                haloMat.color.setHex(0x141216);
                haloMat.emissive.setHex(0x141216);
                haloMat.emissiveIntensity = 0.08;
                spikeMat.color.setHex(0x1c191f);
                spikeMat.emissive.setHex(0x000000);
                kaguneMat.color.setHex(0xb8001f);
                kaguneMat.emissive.setHex(0x660011);
                kaguneMat.emissiveIntensity = 0.22;
                floatingPetalMat.color.setHex(0xc90022);
                rimLight.color.setHex(0xdf0025);
                rimLight.intensity = 2.6;
                haloLight.color.setHex(0x18161c);
                haloLight.intensity = 1.0;
                ambientLight.intensity = 1.25;
            } else {
                // Dark Mode: Bone White Spider Lily + Icy/Crimson Halo
                petalMat.color.setHex(0xf7f4ef);
                petalMat.emissive.setHex(0x2a070f);
                petalMat.emissiveIntensity = 0.42;
                stamenMat.color.setHex(0xffffff);
                stamenMat.emissive.setHex(0xd90429);
                stamenMat.emissiveIntensity = 0.38;
                antherMat.color.setHex(0xd90429);
                antherMat.emissive.setHex(0xff1f44);
                antherMat.emissiveIntensity = 0.95;
                stemMat.color.setHex(0x2e2930);
                haloMat.color.setHex(0x7ee8fa);
                haloMat.emissive.setHex(0x7ee8fa);
                haloMat.emissiveIntensity = 0.72;
                spikeMat.color.setHex(0xf5f2ed);
                spikeMat.emissive.setHex(0x233542);
                spikeMat.emissiveIntensity = 0.42;
                kaguneMat.color.setHex(0xd90429);
                kaguneMat.emissive.setHex(0x9a001a);
                kaguneMat.emissiveIntensity = 0.7;
                floatingPetalMat.color.setHex(0xf5f2ed);
                rimLight.color.setHex(0xd90429);
                rimLight.intensity = 4.6;
                haloLight.color.setHex(0x7ee8fa);
                haloLight.intensity = 2.4;
                ambientLight.intensity = 0.85;
            }
        }

        const state = { dragging: false, rotX: 0.08, rotY: 0, velX: 0, velY: 0, hoverX: 0, hoverY: 0, visible: true };
        attachDragOrbit(stage, state);

        function resize() {
            const w = stage.clientWidth;
            const h = stage.clientHeight;
            if (!w || !h) return;
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
            renderer.setSize(w, h, false);
        }

        resize();
        applyHeroTheme(isLightNow());
        window.addEventListener('resize', resize, { passive: true });
        window.addEventListener('themechange', (e) => applyHeroTheme(Boolean(e.detail?.isLight)));

        const io = new IntersectionObserver((entries) => {
            state.visible = entries[0].isIntersecting;
        }, { threshold: 0.05 });
        io.observe(stage);

        let t = 0;
        let rafId = 0;

        function render() {
            rafId = requestAnimationFrame(render);
            if (!state.visible || document.hidden) return;

            t += prefersReducedMotion ? 0 : 0.012;

            if (!state.dragging) {
                state.velX *= 0.92;
                state.velY *= 0.92;
                state.rotY += state.velY + (prefersReducedMotion ? 0 : 0.003);
                state.rotX += (0.08 - state.rotX) * 0.01 + state.velX;
            }

            root.rotation.y = state.rotY + state.hoverX * 0.7;
            root.rotation.x = state.rotX + state.hoverY * 0.45;
            flowerGroup.position.y = 0.45 + Math.sin(t * 1.4) * 0.14;
            haloGroup.rotation.z = -t * 0.45;
            ribbonGroup.rotation.y = Math.sin(t * 0.8) * 0.18;
            ribbonGroup.rotation.z = Math.cos(t * 0.65) * 0.08;

            for (const m of orbitPetals) {
                const d = m.userData;
                if (!prefersReducedMotion) {
                    d.angle += d.speed;
                    d.y += d.rise;
                    if (d.y > 2.6) d.y = -2.6;
                    m.rotation.x += d.spinX;
                    m.rotation.y += d.spinY;
                }
                m.position.set(Math.cos(d.angle) * d.radius, d.y, Math.sin(d.angle) * d.radius);
            }

            renderer.render(scene, camera);
        }

        render();
        return { stop: () => cancelAnimationFrame(rafId) };
    }

    // ==========================================================
    // SCENE 2: 3D KAKUJA GEOMETRIC RELIC (SKILLS VIEWPORT)
    // ==========================================================
    function initSkillScene() {
        const canvas = document.getElementById('skill-3d-canvas');
        const stage = document.getElementById('skill-3d-stage');
        if (!canvas || !stage) return null;

        let renderer;
        try {
            renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
        } catch (err) {
            return null;
        }
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2.5));

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 40);
        camera.position.set(0, 0.15, 6.2);

        const ambient = new THREE.AmbientLight(0xffffff, 0.9);
        scene.add(ambient);

        const key = new THREE.DirectionalLight(0xffffff, 1.8);
        key.position.set(4, 4, 5);
        scene.add(key);

        const coreLight = new THREE.PointLight(0xd90429, 5, 14);
        coreLight.position.set(0, 0.5, 2.2);
        scene.add(coreLight);

        const group = new THREE.Group();
        group.position.set(0, 0.55, 0);
        scene.add(group);

        const coreMat = new THREE.MeshStandardMaterial({
            color: 0x16141a,
            emissive: 0xd90429,
            emissiveIntensity: 0.45,
            roughness: 0.22,
            metalness: 0.78
        });

        const wireMat = new THREE.MeshBasicMaterial({
            color: 0xd90429,
            wireframe: true,
            transparent: true,
            opacity: 0.72
        });

        const ringMat = new THREE.MeshStandardMaterial({
            color: 0xf5f2ed,
            emissive: 0x201c22,
            roughness: 0.3,
            metalness: 0.85
        });

        const shardMat = new THREE.MeshStandardMaterial({
            color: 0xd90429,
            emissive: 0xd90429,
            emissiveIntensity: 0.55,
            roughness: 0.25,
            metalness: 0.65
        });

        const outerCore = new THREE.Mesh(new THREE.IcosahedronGeometry(0.95, 0), coreMat);
        const wireShell = new THREE.Mesh(new THREE.OctahedronGeometry(1.38, 0), wireMat);
        group.add(outerCore, wireShell);

        const ringA = new THREE.Mesh(new THREE.TorusGeometry(1.72, 0.028, 10, 64), ringMat);
        const ringB = new THREE.Mesh(new THREE.TorusGeometry(2.02, 0.018, 8, 64), shardMat);
        ringA.rotation.x = 1.05;
        ringB.rotation.y = 0.85;
        group.add(ringA, ringB);

        const shards = [];
        for (let i = 0; i < 8; i++) {
            const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), shardMat);
            const a = (i / 8) * Math.PI * 2;
            s.userData = { angle: a, dist: 1.9 + (i % 2) * 0.28 };
            s.position.set(Math.cos(a) * s.userData.dist, Math.sin(a) * 0.5, Math.sin(a) * s.userData.dist);
            group.add(s);
            shards.push(s);
        }

        let targetColor = new THREE.Color(0xd90429);
        let spinBoost = 0;
        let pulse = 0;
        let targetRingTilt = 1.05;

        const state = { dragging: false, rotX: 0.15, rotY: 0, velX: 0, velY: 0, hoverX: 0, hoverY: 0, visible: true };
        attachDragOrbit(stage, state);

        function applySkillTheme(isLight) {
            if (isLight) {
                coreMat.color.setHex(0x1e1a1f);
                ringMat.color.setHex(0x141216);
                ambient.intensity = 1.25;
            } else {
                coreMat.color.setHex(0x121015);
                ringMat.color.setHex(0xf5f2ed);
                ambient.intensity = 0.85;
            }
        }

        applySkillTheme(isLightNow());
        window.addEventListener('themechange', (e) => applySkillTheme(Boolean(e.detail?.isLight)));

        window.addEventListener('skillchange', (e) => {
            const { color, index } = e.detail || {};
            if (color) targetColor = new THREE.Color(color);
            targetRingTilt = 0.55 + (index || 0) * 0.34;
            spinBoost = 0.085;
            pulse = 0.28;
        });

        function resize() {
            const w = stage.clientWidth;
            const h = stage.clientHeight;
            if (!w || !h) return;
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
            renderer.setSize(w, h, false);
        }

        resize();
        window.addEventListener('resize', resize, { passive: true });

        const io = new IntersectionObserver((entries) => {
            state.visible = entries[0].isIntersecting;
        }, { threshold: 0.05 });
        io.observe(stage);

        let t = 0;
        let rafId = 0;

        function render() {
            rafId = requestAnimationFrame(render);
            if (!state.visible || document.hidden) return;

            t += prefersReducedMotion ? 0 : 0.015;
            spinBoost *= 0.94;
            pulse *= 0.9;

            coreMat.emissive.lerp(targetColor, 0.08);
            wireMat.color.lerp(targetColor, 0.08);
            shardMat.color.lerp(targetColor, 0.08);
            shardMat.emissive.lerp(targetColor, 0.08);
            coreLight.color.lerp(targetColor, 0.08);

            if (!state.dragging) {
                state.velX *= 0.92;
                state.velY *= 0.92;
                state.rotY += state.velY + (prefersReducedMotion ? 0 : 0.006 + spinBoost);
                state.rotX += state.velX;
            }

            group.rotation.y = state.rotY + state.hoverX * 0.65;
            group.rotation.x = state.rotX + state.hoverY * 0.35;
            const sc = 1 + pulse + Math.sin(t * 1.8) * 0.025;
            outerCore.scale.setScalar(sc);
            wireShell.rotation.y = -t * 1.1;
            wireShell.rotation.x = t * 0.6;
            ringA.rotation.x += (targetRingTilt - ringA.rotation.x) * 0.06;
            ringA.rotation.z += prefersReducedMotion ? 0 : 0.008 + spinBoost * 0.5;
            ringB.rotation.x += prefersReducedMotion ? 0 : 0.012;
            ringB.rotation.y -= prefersReducedMotion ? 0 : 0.007 + spinBoost * 0.4;

            for (const s of shards) {
                const d = s.userData;
                d.angle += prefersReducedMotion ? 0 : 0.01 + spinBoost * 0.3;
                s.position.set(
                    Math.cos(d.angle) * d.dist,
                    Math.sin(d.angle * 2 + t) * 0.42,
                    Math.sin(d.angle) * d.dist
                );
                s.rotation.x += 0.03;
                s.rotation.y += 0.02;
            }

            renderer.render(scene, camera);
        }

        render();
        return { stop: () => cancelAnimationFrame(rafId) };
    }

    initHeroScene();
    initSkillScene();
}

initScenes();
