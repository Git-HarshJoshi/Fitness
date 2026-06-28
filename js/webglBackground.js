/* ═══════════════════════════════════════════════════════════════
   THE FIT FORGE — Unified WebGL Background Engine (AURELIA DESIGN)
   webglBackground.js — Single full-screen 3D parallax scroll scene.
   Fuses Hex Dumbbell (Hero), Barbell (About), and Hanging Heavy Bags (Contact).
   Synced to Lenis smooth scroll and scrubbed via GSAP ScrollTrigger.
   ═══════════════════════════════════════════════════════════════ */

(function initWebGLBackground() {
  'use strict';

  if (typeof THREE === 'undefined') return;

  const isMobile = window.innerWidth < 768;
  const canvas = document.getElementById('global-webgl');
  if (!canvas) return;

  // ── 1. RENDERER SETUP ──────────────────────────────────────────
  const renderer = new THREE.WebGLRenderer({
    canvas: canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x050505, 0.022);

  // Setup HDRI reflections if RoomEnvironment addon is loaded
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  pmremGenerator.compileEquirectangularShader();
  let environmentMap;
  if (THREE.RoomEnvironment) {
    const roomEnvironment = new THREE.RoomEnvironment();
    environmentMap = pmremGenerator.fromScene(roomEnvironment).texture;
    scene.environment = environmentMap;
  }

  // ── 2. CAMERA SETUP ────────────────────────────────────────────
  // Perspective camera focused at top of page (Hero section)
  const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 120);
  if (isMobile) {
    camera.position.set(0.0, 1.6, 13.0);
  } else {
    camera.position.set(-1.2, 1.8, 11.0);
  }
  const cameraTarget = new THREE.Vector3(isMobile ? 0.0 : 1.5, 0, 0);
  camera.lookAt(cameraTarget);

  // ── 3. ASSETS GENERATION & PLACEMENT ───────────────────────────

  // ─── A. HERO DUMBBELL (Y: 0) ───────────────────────────────────
  const dumbbellGroup = new THREE.Group();
  if (isMobile) {
    dumbbellGroup.position.set(0.0, 0.4, -2.5);
    dumbbellGroup.scale.setScalar(0.72);
  } else {
    dumbbellGroup.position.set(2.8, 0.0, -1.5);
    dumbbellGroup.scale.setScalar(1.05);
  }
  scene.add(dumbbellGroup);

  // Materials
  const plateMat = new THREE.MeshPhysicalMaterial({
    color:              new THREE.Color(0xBB9430),
    metalness:          0.85,
    roughness:          0.22,
    clearcoat:          0.35,
    clearcoatRoughness: 0.10,
    emissive:           new THREE.Color(0x0E0800),
    emissiveIntensity:  0.08,
  });

  const goldPolishedMat = new THREE.MeshPhysicalMaterial({
    color:              new THREE.Color(0xD4A832),
    metalness:          0.98,
    roughness:          0.035,
    clearcoat:          0.7,
    clearcoatRoughness: 0.02,
    emissive:           new THREE.Color(0x100A00),
    emissiveIntensity:  0.05,
  });

  const chromeMat = new THREE.MeshPhysicalMaterial({
    color:              new THREE.Color(0xD8D8D8),
    metalness:          1.0,
    roughness:          0.025,
    clearcoat:          1.0,
    clearcoatRoughness: 0.01,
  });

  const knurlMat = new THREE.MeshPhysicalMaterial({
    color:     new THREE.Color(0x141414),
    metalness: 0.55,
    roughness: 0.72,
    clearcoat: 0.0,
  });

  function buildHexPlate(radius, thickness) {
    const g = new THREE.Group();
    const body_h     = thickness * 0.62;
    const bevel_h    = thickness * 0.19;
    const bevel_inset = radius * 0.038;

    const bodyGeo = new THREE.CylinderGeometry(radius, radius, body_h, 6);
    g.add(new THREE.Mesh(bodyGeo, plateMat));

    const bevelTopGeo = new THREE.CylinderGeometry(radius - bevel_inset, radius, bevel_h, 6);
    const bevelTop = new THREE.Mesh(bevelTopGeo, goldPolishedMat);
    bevelTop.position.y = body_h / 2 + bevel_h / 2;
    g.add(bevelTop);

    const bevelBotGeo = new THREE.CylinderGeometry(radius, radius - bevel_inset, bevel_h, 6);
    const bevelBot = new THREE.Mesh(bevelBotGeo, goldPolishedMat);
    bevelBot.position.y = -(body_h / 2 + bevel_h / 2);
    g.add(bevelBot);

    const hubGeo = new THREE.CylinderGeometry(radius * 0.20, radius * 0.20, thickness + 0.02, 22);
    g.add(new THREE.Mesh(hubGeo, chromeMat));

    const rimGeo = new THREE.TorusGeometry(radius - 0.01, 0.025, 8, 6);
    const rimTop = new THREE.Mesh(rimGeo, goldPolishedMat);
    rimTop.rotation.x = Math.PI / 2;
    rimTop.position.y = body_h / 2 + bevel_h - 0.01;
    g.add(rimTop);

    const rimBot = new THREE.Mesh(rimGeo.clone(), goldPolishedMat);
    rimBot.rotation.x = Math.PI / 2;
    rimBot.position.y = -(body_h / 2 + bevel_h - 0.01);
    g.add(rimBot);

    for (let i = 0; i < 3; i++) {
      const lineGeo = new THREE.TorusGeometry(radius * (0.4 + i * 0.18), 0.012, 6, 6);
      const lineTop = new THREE.Mesh(lineGeo, goldPolishedMat);
      lineTop.rotation.x = Math.PI / 2;
      lineTop.position.y = body_h / 2 + bevel_h + 0.005;
      g.add(lineTop);
    }
    return g;
  }

  // Assemble Hex Dumbbell
  const barGeo = new THREE.CylinderGeometry(0.09, 0.09, 4.2, 28);
  dumbbellGroup.add(new THREE.Mesh(barGeo, chromeMat));

  const knurlGeo = new THREE.CylinderGeometry(0.11, 0.11, 1.80, 28);
  dumbbellGroup.add(new THREE.Mesh(knurlGeo, knurlMat));

  for (let i = -4; i <= 4; i++) {
    const ridgeGeo = new THREE.CylinderGeometry(0.118, 0.118, 0.032, 20);
    const ridge    = new THREE.Mesh(ridgeGeo, chromeMat);
    ridge.position.y = i * 0.185;
    dumbbellGroup.add(ridge);
  }

  [-2.0, 2.0].forEach(function(y) {
    const colGeo  = new THREE.CylinderGeometry(0.20, 0.20, 0.45, 24);
    const collar  = new THREE.Mesh(colGeo, chromeMat);
    collar.position.y = y;
    dumbbellGroup.add(collar);

    const grooveGeo = new THREE.TorusGeometry(0.205, 0.018, 8, 24);
    const groove    = new THREE.Mesh(grooveGeo, knurlMat);
    groove.rotation.x = Math.PI / 2;
    groove.position.y = y + 0.06;
    dumbbellGroup.add(groove);
  });

  const PLATE_R = 1.30;
  const PLATE_T = 0.34;
  const plateSets = [{ base: -2.0, dir: -1 }, { base:  2.0, dir:  1 }];

  plateSets.forEach(function(side) {
    let offset = 0.48;
    for (let p = 0; p < 2; p++) {
      const plate = buildHexPlate(PLATE_R, PLATE_T);
      plate.rotation.y  = (Math.PI / 6) * p + (side.dir > 0 ? 0 : Math.PI / 12);
      plate.position.y  = side.base + side.dir * (offset + PLATE_T / 2);
      dumbbellGroup.add(plate);
      offset += PLATE_T + 0.06;
    }
    const capCylGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.30, 22);
    const capCyl    = new THREE.Mesh(capCylGeo, chromeMat);
    capCyl.position.y = side.base + side.dir * offset;
    dumbbellGroup.add(capCyl);

    const capDomeGeo = new THREE.SphereGeometry(0.14, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2);
    const capDome    = new THREE.Mesh(capDomeGeo, chromeMat);
    capDome.rotation.x = side.dir > 0 ? 0 : Math.PI;
    capDome.position.y = side.base + side.dir * (offset + 0.15);
    dumbbellGroup.add(capDome);
  });

  dumbbellGroup.rotation.order = 'YXZ';
  dumbbellGroup.rotation.z = Math.PI / 2;
  dumbbellGroup.rotation.y = 0.35;
  dumbbellGroup.rotation.x = 0.08;


  // ─── B. ABOUT BARBELL & FLOATING PLATES (Y: -16) ───────────────
  const barbellGroup = new THREE.Group();
  if (isMobile) {
    barbellGroup.position.set(0.0, -17.0, -5.5);
    barbellGroup.scale.setScalar(0.48);
  } else {
    barbellGroup.position.set(1.5, -17.0, -3.0);
    barbellGroup.scale.setScalar(0.72);
  }
  scene.add(barbellGroup);

  const solidMat = new THREE.MeshBasicMaterial({ color: 0x1A1406, transparent: true, opacity: 0.85 });
  const wireMat = new THREE.MeshBasicMaterial({ color: 0xC9A84C, wireframe: true, transparent: true, opacity: 0.25 });
  const wireDimMat = new THREE.MeshBasicMaterial({ color: 0xC9A84C, wireframe: true, transparent: true, opacity: 0.15 });
  const wireAccentMat = new THREE.MeshBasicMaterial({ color: 0xE8C97A, wireframe: true, transparent: true, opacity: 0.35 });

  function createMixed(geo, wMat) {
    const group = new THREE.Group();
    group.add(new THREE.Mesh(geo, solidMat));
    const wire = new THREE.Mesh(geo, wMat);
    wire.scale.setScalar(1.005);
    group.add(wire);
    return group;
  }

  // Barbell bar
  const aboutBarGeo = new THREE.CylinderGeometry(0.055, 0.055, 11.0, 16);
  barbellGroup.add(createMixed(aboutBarGeo, wireMat));

  // Sleeves
  [-4.2, 4.2].forEach(function(y) {
    const sleeveGeo = new THREE.CylinderGeometry(0.12, 0.12, 1.8, 16);
    const sleeve = createMixed(sleeveGeo, wireAccentMat);
    sleeve.position.y = y;
    barbellGroup.add(sleeve);
  });

  const barbellPlateData = [
    { r: 1.6,  t: 0.28, mat: wireAccentMat },
    { r: 1.6,  t: 0.28, mat: wireMat        },
    { r: 1.3,  t: 0.22, mat: wireDimMat     },
    { r: 1.0,  t: 0.18, mat: wireMat        },
  ];

  [{ base: -4.2, dir: -1 }, { base: 4.2, dir: 1 }].forEach(function(side) {
    let offset = 1.1;
    barbellPlateData.forEach(function(pd) {
      const center = side.base + side.dir * (offset + pd.t / 2);
      const pGeo   = new THREE.CylinderGeometry(pd.r, pd.r, pd.t, 24);
      const plate  = createMixed(pGeo, pd.mat);
      plate.position.y = center;
      barbellGroup.add(plate);

      for (let s = 0; s < 6; s++) {
        const angle = (s / 6) * Math.PI * 2;
        const spokeGeo = new THREE.CylinderGeometry(0.018, 0.018, pd.r - 0.18, 6);
        const spoke = new THREE.Mesh(spokeGeo, wireDimMat);
        spoke.position.set(Math.cos(angle) * (pd.r / 2 - 0.05), center, Math.sin(angle) * (pd.r / 2 - 0.05));
        spoke.rotation.z = Math.PI / 2;
        spoke.rotation.y = angle;
        barbellGroup.add(spoke);
      }
      offset += pd.t + 0.07;
    });

    const capGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.22, 16);
    const cap = createMixed(capGeo, wireAccentMat);
    cap.position.y = side.base + side.dir * offset;
    barbellGroup.add(cap);
  });

  barbellGroup.rotation.z = Math.PI / 2;
  barbellGroup.rotation.y = 0.22;

  // Energy Rings
  const rings = [];
  if (!isMobile) {
    for(let i=0; i<3; i++) {
      const rGeo = new THREE.TorusGeometry(3.5 + i*1.2, 0.015, 8, 32);
      const ring = new THREE.Mesh(rGeo, wireDimMat);
      ring.position.set(1.5, -17.0, -6.0 - i*2);
      ring.rotation.x = Math.PI / 2 + 0.2;
      scene.add(ring);
      rings.push({ mesh: ring, speed: 0.1 + i*0.05 });
    }
  }

  // Floating Plates
  const floatingPlates = [];
  let floatData = [
    { x: -5,  y:  3.5, z: -2, r: 0.9, t: 0.20, speed: 0.18, phase: 0.0  },
    { x:  5,  y:  2.0, z: -3, r: 1.2, t: 0.25, speed: 0.22, phase: 1.1  },
    { x: -4,  y: -2.5, z: -1, r: 0.65,t: 0.17, speed: 0.28, phase: 2.4  },
    { x:  4,  y: -3.0, z: -4, r: 0.85,t: 0.20, speed: 0.16, phase: 0.7  },
    { x: -6,  y:  0.5, z: -5, r: 1.1, t: 0.24, speed: 0.20, phase: 3.1  },
    { x:  6,  y:  1.0, z: -2, r: 0.7, t: 0.18, speed: 0.25, phase: 4.2  },
  ];
  if (isMobile) floatData = floatData.slice(0, 2);

  floatData.forEach(function(d) {
    const pGeo  = new THREE.CylinderGeometry(d.r, d.r, d.t, 24);
    const plate = createMixed(pGeo, wireMat);
    
    // Scale down floating plates X distribution and scale for mobile devices
    const finalX = isMobile ? d.x * 0.45 : d.x;
    const finalY = -17.0 + d.y;
    const finalScale = isMobile ? 0.65 : 1.0;
    
    plate.position.set(finalX, finalY, d.z);
    plate.scale.setScalar(finalScale);
    plate.rotation.x = Math.random() * Math.PI;
    plate.rotation.z = Math.random() * Math.PI;
    scene.add(plate);

    const hGeo  = new THREE.TorusGeometry(d.r * 0.14, 0.032, 8, 18);
    const hRing = new THREE.Mesh(hGeo, wireAccentMat);
    hRing.position.copy(plate.position);
    hRing.scale.setScalar(finalScale);
    hRing.rotation.copy(plate.rotation);
    scene.add(hRing);

    floatingPlates.push({
      mesh: plate, ring: hRing,
      ...d, baseX: finalX, baseY: finalY, baseZ: d.z,
    });
  });


  // ─── C. CONTACT KETTLEBELLS RIG (Y: -34) ───────────────────────
  const kettlebellGroup = new THREE.Group();
  if (isMobile) {
    kettlebellGroup.position.set(0.0, -31.0, -4.5);
    kettlebellGroup.scale.setScalar(0.75);
  } else {
    kettlebellGroup.position.set(0.0, -31.0, -2.0);
  }
  scene.add(kettlebellGroup);

  const kbBodyMat = new THREE.MeshPhysicalMaterial({
    color:              new THREE.Color(0xBB9430), // Matte gold
    metalness:          0.85,
    roughness:          0.22,
    clearcoat:          0.35,
    clearcoatRoughness: 0.10,
  });

  const kbHandleMat = new THREE.MeshPhysicalMaterial({
    color:              new THREE.Color(0xD8D8D8), // Mirror chrome
    metalness:          1.0,
    roughness:          0.025,
    clearcoat:          1.0,
  });

  const kbLabelMat = new THREE.MeshPhysicalMaterial({
    color:              new THREE.Color(0x141414), // Matte charcoal
    metalness:          0.2,
    roughness:          0.8,
  });

  function buildKettlebell(radius, labelText) {
    const kb = new THREE.Group();

    // Body
    const bodyGeo = new THREE.SphereGeometry(radius, 32, 32);
    const body = new THREE.Mesh(bodyGeo, kbBodyMat);
    body.scale.set(1, 0.95, 1);
    kb.add(body);

    // Flat base
    const baseGeo = new THREE.CylinderGeometry(radius * 0.5, radius * 0.5, 0.05, 16);
    const base = new THREE.Mesh(baseGeo, kbBodyMat);
    base.position.y = -radius * 0.92;
    kb.add(base);

    // Torus handle
    const torusR = radius * 0.62;
    const torusT = radius * 0.15;
    const handleGeo = new THREE.TorusGeometry(torusR, torusT, 16, 32);
    const handle = new THREE.Mesh(handleGeo, kbHandleMat);
    handle.position.y = radius * 0.78;
    kb.add(handle);

    // Gold collar rings
    [-torusR, torusR].forEach(xOffset => {
      const collarGeo = new THREE.CylinderGeometry(torusT * 1.15, torusT * 1.15, radius * 0.15, 16);
      const collar = new THREE.Mesh(collarGeo, goldPolishedMat);
      collar.position.set(xOffset, radius * 0.65, 0);
      kb.add(collar);
    });

    // Label disk
    const labelDiskGeo = new THREE.CylinderGeometry(radius * 0.42, radius * 0.42, 0.04, 20);
    const labelDisk = new THREE.Mesh(labelDiskGeo, kbLabelMat);
    labelDisk.rotation.x = Math.PI / 2;
    labelDisk.position.set(0, 0, radius * 0.9);
    kb.add(labelDisk);

    // Metal text ring
    const textGeo = new THREE.CylinderGeometry(radius * 0.18, radius * 0.18, 0.06, 6);
    const textMesh = new THREE.Mesh(textGeo, goldPolishedMat);
    textMesh.rotation.x = Math.PI / 2;
    textMesh.position.set(0, 0, radius * 0.92);
    kb.add(textMesh);

    return kb;
  }

  const kbs = [];
  const kbData = [
    { radius: 1.15, label: "32", x: 0.0,  y: -1.0, z: -3.5, speed: 0.22, phase: 0.0 },
    { radius: 0.95, label: "24", x: -2.8, y: -0.5, z: -1.0, speed: 0.28, phase: 1.5 },
    { radius: 0.78, label: "16", x: 2.8,  y: -0.2, z: -1.0, speed: 0.25, phase: 3.0 }
  ];

  kbData.forEach(data => {
    const kb = buildKettlebell(data.radius, data.label);
    const finalX = isMobile ? data.x * 0.45 : data.x;
    const finalY = data.y + (isMobile ? 0.75 : 0.0);
    const finalZ = isMobile ? data.z - 1.5 : data.z;
    const finalScale = isMobile ? 0.72 : 1.0;

    kb.position.set(finalX, finalY, finalZ);
    kb.scale.setScalar(finalScale);
    kettlebellGroup.add(kb);

    kbs.push({
      mesh: kb,
      ...data,
      baseX: finalX,
      baseY: finalY,
      baseZ: finalZ
    });
  });


  // ─── D. 3D GOLD DEPTH GRIDS (Y: -8, -24, -40) ──────────────────
  const grids = [];
  [-8, -24, -40].forEach(yPos => {
    const grid = new THREE.GridHelper(90, 45, 0xC9A84C, 0x181818);
    grid.position.set(0, yPos, 0);
    grid.material.opacity = 0.25;
    grid.material.transparent = true;
    scene.add(grid);
    grids.push(grid);
  });


  // ─── E. GLITTERING GOLD DUST CLUSTER (Y: 10 to -50) ────────────
  const DUST_COUNT = isMobile ? 250 : 700;
  const dustPositions = new Float32Array(DUST_COUNT * 3);

  for (let i = 0; i < DUST_COUNT; i++) {
    dustPositions[i * 3]     = (Math.random() - 0.5) * 45;
    // Dispersed along the entire scrolling workspace height
    dustPositions[i * 3 + 1] = Math.random() * -65 + 15;
    dustPositions[i * 3 + 2] = (Math.random() - 0.5) * 20;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));

  const dustMat = new THREE.PointsMaterial({
    color:           0xD4A832,
    size:            0.018,
    transparent:     true,
    opacity:         0.35,
    sizeAttenuation: true,
  });

  const dustPoints = new THREE.Points(dustGeo, dustMat);
  scene.add(dustPoints);


  // ── 4. LIGHTING RIG ────────────────────────────────────────────
  scene.add(new THREE.AmbientLight(0x0A0A0A, 1.5));

  // Dynamic light tracking camera Y position
  const mainDirLight = new THREE.DirectionalLight(0xFFF4D4, 2.5);
  mainDirLight.position.set(10, 20, 15);
  scene.add(mainDirLight);

  // Spotlight for Dumbbell (top)
  const spotHero = new THREE.SpotLight(0xFFF5E0, 12, 40, Math.PI / 7, 0.18);
  spotHero.position.set(8, 10, 6);
  spotHero.target.position.set(2.8, 0, -1.5);
  scene.add(spotHero);
  scene.add(spotHero.target);

  // Spotlight for Barbell (middle)
  const spotAbout = new THREE.SpotLight(0xC9A84C, 15, 30, Math.PI / 6, 0.2);
  spotAbout.position.set(-6, -12, 4);
  spotAbout.target.position.set(1.5, -17.0, -3.0);
  scene.add(spotAbout);
  scene.add(spotAbout.target);

  // Overhead spotlight for Kettlebells (bottom)
  const spotContact = new THREE.SpotLight(0xFFF0DD, 12, 35, Math.PI / 5, 0.3);
  spotContact.position.set(0, -20, 4);
  spotContact.target.position.set(0, -32.0, -2.0);
  scene.add(spotContact);
  scene.add(spotContact.target);


  // ── 5. MOUSE INTERACTION (Gyroscopic Tilt) ─────────────────────
  let mouseInputX = 0;
  let mouseInputY = 0;

  if (!isMobile) {
    window.addEventListener('mousemove', (e) => {
      mouseInputX = (e.clientX / window.innerWidth) * 2 - 1;
      mouseInputY = -(e.clientY / window.innerHeight) * 2 + 1;
    }, { passive: true });
  }

  // ── 6. GSAP SCROLL-DRIVEN PARALLAX TIMELINE ────────────────────
  // Driven across the entire scroll timeline of the body scroll height
  if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') {
    gsap.registerPlugin(ScrollTrigger);

    const masterTimeline = gsap.timeline({
      scrollTrigger: {
        trigger: "body",
        start: "top top",
        end: "bottom bottom",
        scrub: 1.5, // Easing delay for premium catching-up effect
        invalidateOnRefresh: true
      }
    });

    // ── Camera Position panning down the 3D space
    const targetCamZ = isMobile ? 14.0 : 9.0;
    masterTimeline.to(camera.position, {
      y: -31.5,
      z: targetCamZ,
      duration: 1.0,
      ease: "none"
    }, 0);

    // ── Camera LookAt coordinate panning
    const targetLookAtZ = isMobile ? -6.0 : -4.0;
    masterTimeline.to(cameraTarget, {
      x: 0.0,
      y: -31.0,
      z: targetLookAtZ,
      duration: 1.0,
      ease: "none"
    }, 0);

    // ── Dumbbell scroll movements (Recedes and shrinks to 0 within the first 12% scroll progress to protect text visibility)
    const targetDbX = isMobile ? 0.0 : -1.0;
    const targetDbY = isMobile ? 2.5 : 1.5;
    const targetDbZ = isMobile ? -15.0 : -12.0;
    masterTimeline.to(dumbbellGroup.position, {
      x: targetDbX,
      y: targetDbY,
      z: targetDbZ,
      duration: 0.12,
      ease: "power1.inOut"
    }, 0);
    masterTimeline.to(dumbbellGroup.rotation, {
      y: 0.35 + Math.PI * 0.6,
      z: Math.PI / 2 - 0.35,
      duration: 0.12,
      ease: "none"
    }, 0);
    masterTimeline.to(dumbbellGroup.scale, {
      x: 0.0, y: 0.0, z: 0.0,
      duration: 0.12,
      ease: "power1.in"
    }, 0);

    // ── Barbell scroll rotation
    masterTimeline.to(barbellGroup.rotation, {
      y: 0.22 + Math.PI * 1.8,
      duration: 1.0,
      ease: "none"
    }, 0);

    // ── Shrink Barbell to 0 after leaving the About section (starts at 35% and finishes at 55%)
    masterTimeline.to(barbellGroup.scale, {
      x: 0.0, y: 0.0, z: 0.0,
      duration: 0.20,
      ease: "power1.in"
    }, 0.35);

    // ── Shrink floating plates and rings as well
    floatingPlates.forEach(fp => {
      masterTimeline.to(fp.mesh.scale, {
        x: 0.0, y: 0.0, z: 0.0,
        duration: 0.20,
        ease: "power1.in"
      }, 0.35);
      masterTimeline.to(fp.ring.scale, {
        x: 0.0, y: 0.0, z: 0.0,
        duration: 0.20,
        ease: "power1.in"
      }, 0.35);
    });

    // ── Slowly rotate grids
    grids.forEach((grid, idx) => {
      masterTimeline.to(grid.rotation, {
        y: Math.PI * 0.3 * (idx % 2 === 0 ? 1 : -1),
        duration: 1.0,
        ease: "none"
      }, 0);
    });

    // ── Shift dust particle field vertically for parallax speed difference
    masterTimeline.to(dustPoints.position, {
      y: 12.0,
      duration: 1.0,
      ease: "none"
    }, 0);
  }

  // ── 7. RENDER TICK LOOP ────────────────────────────────────────
  const clock = new THREE.Clock();
  const lerp = (start, end, amt) => (1 - amt) * start + amt * end;

  let currentCamX = camera.position.x;

  function tick() {
    requestAnimationFrame(tick);

    const t = clock.getElapsedTime();
    const dt = clock.getDelta();

    // 1. Slow idle auto-rotations + mouse gyroscopic tilts
    if (dumbbellGroup) {
      // Gentle floating animation
      dumbbellGroup.position.y += Math.sin(t * 0.4) * 0.001;
    }

    if (barbellGroup) {
      barbellGroup.rotation.y += dt * 0.05;
      barbellGroup.position.y += Math.cos(t * 0.3) * 0.0012;
    }

    // 2. Kettlebells slow hover and drift animation
    kbs.forEach(kb => {
      kb.mesh.position.y = kb.baseY + Math.sin(t * kb.speed + kb.phase) * 0.25;
      kb.mesh.rotation.y = t * 0.15 * kb.speed + kb.phase;
      kb.mesh.rotation.x = Math.sin(t * 0.3 * kb.speed) * 0.08;
    });

    // 3. Barbell energy rings rotation
    rings.forEach(r => {
      r.mesh.rotation.z -= r.speed * dt;
    });

    // 4. Barbell floating plates drift
    floatingPlates.forEach(function(d) {
      d.mesh.position.x = d.baseX + Math.sin(t * d.speed + d.phase) * 0.4;
      d.mesh.position.y = d.baseY + Math.sin(t * d.speed * 1.25 + d.phase) * 0.55;
      d.mesh.rotation.x += d.speed * 0.01;
      d.mesh.rotation.z += d.speed * 0.008;

      d.ring.position.copy(d.mesh.position);
      d.ring.rotation.copy(d.mesh.rotation);
    });

    // 5. Dust slow drift
    if (dustPoints) {
      dustPoints.rotation.y = t * 0.01;
      dustPoints.rotation.z = t * 0.005;
    }

    // 6. Camera Mouse Parallax (Centering and disabling movement for mobile devices)
    const baseCamX = isMobile ? 0.0 : -1.2;
    const multiplier = isMobile ? 0.0 : 3.5;
    const targetCamX = baseCamX + mouseInputX * multiplier;
    currentCamX = lerp(currentCamX, targetCamX, 0.045);
    camera.position.x = currentCamX;

    // Follow the tweened target
    camera.lookAt(cameraTarget);

    // Dynamic light follows camera Y height
    mainDirLight.position.y = camera.position.y + 20;

    renderer.render(scene, camera);
  }

  requestAnimationFrame(tick);

  // ── 8. WINDOW RESIZE ───────────────────────────────────────────
  let resizeTimeout;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimeout);
    resizeTimeout = setTimeout(() => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    }, 120);
  });

  // ── 9. MEMORY CLEANUP ──────────────────────────────────────────
  window.addEventListener('beforeunload', () => {
    pmremGenerator.dispose();
    renderer.dispose();
    scene.traverse(object => {
      if (object.geometry) object.geometry.dispose();
      if (object.material) {
        if (Array.isArray(object.material)) {
          object.material.forEach(m => m.dispose());
        } else {
          object.material.dispose();
        }
      }
    });
  });

})();
