/* ═══════════════════════════════════════════════════════════════
   THE FIT FORGE — Hero 3D Scene (LUXURY REDESIGN)
   heroScene.js — Premium Hex Dumbbell, studio-lit product shot

   Design philosophy:
   ─ Hexagonal weight plates (6-sided) — what luxury gyms use
   ─ Matte gold body + polished gold bevels + mirror chrome bar
   ─ MeshPhysicalMaterial with clearcoat for lacquered finish
   ─ Studio photography 5-light rig (key, fill, rim, kick, ground)
   ─ No floating rings — replaced with 80 barely-visible dust specks
   ─ Fills right ~55% of screen, partially off-frame (editorial comp)
   ─ Almost imperceptible rotation — dignified, not playful
   ─ Atmospheric dark fog for depth / weight
═══════════════════════════════════════════════════════════════ */

(function initHeroScene() {
  'use strict';

  if (typeof THREE === 'undefined' || !window.WebGLManager) return;
  
  const isMobile = window.innerWidth < 768;
  const W = window.innerWidth;
  const H = window.innerHeight;

  /* ── Scene ──────────────────────────────────────────── */
  const scene = new THREE.Scene();
  // Apply HDRI reflections
  scene.environment = window.WebGLManager.environmentMap;

  // Subtle exponential fog — adds atmospheric depth, makes the
  // dumbbell feel HEAVY and grounded rather than floating in void
  scene.fog = new THREE.FogExp2(0x050505, 0.032);

  /* ── Camera ─────────────────────────────────────────── */
  // Tight FOV (like a 85mm portrait lens) — compresses depth,
  // makes the object look monumental and sculptural
  const camera = new THREE.PerspectiveCamera(38, W / H, 0.1, 80);
  camera.position.set(-1.2, 1.8, 11);
  camera.lookAt(1.5, 0, 0); // look slightly right — object is offset

  /* ══════════════════════════════════════════════════════
     MATERIALS — luxury product photography palette
  ══════════════════════════════════════════════════════ */

  // ─ Matte gold — main plate body (like anodized aluminium)
  // MeshPhysicalMaterial adds clearcoat: a glossy micro-layer on top
  const plateMat = new THREE.MeshPhysicalMaterial({
    color:              new THREE.Color(0xBB9430),
    metalness:          0.85,
    roughness:          0.22,       // slightly matte — premium, not gaudy
    clearcoat:          0.35,       // thin gloss lacquer on top
    clearcoatRoughness: 0.10,
    emissive:           new THREE.Color(0x0E0800),
    emissiveIntensity:  0.08,
  });

  // ─ Polished gold — plate bevels, rims, raised hub
  // Mirror-like, creates the sharp specular "edge light" stripe
  const goldPolishedMat = new THREE.MeshPhysicalMaterial({
    color:              new THREE.Color(0xD4A832),
    metalness:          0.98,
    roughness:          0.035,      // near-mirror
    clearcoat:          0.7,
    clearcoatRoughness: 0.02,
    emissive:           new THREE.Color(0x100A00),
    emissiveIntensity:  0.05,
  });

  // ─ Mirror chrome — the bar and end caps
  const chromeMat = new THREE.MeshPhysicalMaterial({
    color:              new THREE.Color(0xD8D8D8),
    metalness:          1.0,
    roughness:          0.025,      // actual chrome is near-perfect mirror
    clearcoat:          1.0,
    clearcoatRoughness: 0.01,
  });

  // ─ Knurled grip — charcoal textured rubber/steel
  const knurlMat = new THREE.MeshPhysicalMaterial({
    color:     new THREE.Color(0x141414),
    metalness: 0.55,
    roughness: 0.72,
    clearcoat: 0.0,
  });

  /* ══════════════════════════════════════════════════════
     GEOMETRY HELPERS
  ══════════════════════════════════════════════════════ */

  /**
   * buildHexPlate — creates a single hexagonal weight plate
   * with beveled outer edges, a raised center hub, and rim detail.
   * This is the signature form of luxury gym dumbbells (Technogym, etc.)
   *
   * @param {number} radius     — outer hex radius
   * @param {number} thickness  — total plate depth
   */
  function buildHexPlate(radius, thickness) {
    const g = new THREE.Group();

    const body_h     = thickness * 0.62;
    const bevel_h    = thickness * 0.19;
    const bevel_inset = radius * 0.038;

    // ── Main hex body ──
    // CylinderGeometry with 6 radial segments = hexagonal prism
    const bodyGeo = new THREE.CylinderGeometry(radius, radius, body_h, 6);
    g.add(new THREE.Mesh(bodyGeo, plateMat));

    // ── Chamfered top bevel (polished edge) ──
    const bevelTopGeo = new THREE.CylinderGeometry(
      radius - bevel_inset, radius, bevel_h, 6
    );
    const bevelTop = new THREE.Mesh(bevelTopGeo, goldPolishedMat);
    bevelTop.position.y = body_h / 2 + bevel_h / 2;
    g.add(bevelTop);

    // ── Chamfered bottom bevel ──
    const bevelBotGeo = new THREE.CylinderGeometry(
      radius, radius - bevel_inset, bevel_h, 6
    );
    const bevelBot = new THREE.Mesh(bevelBotGeo, goldPolishedMat);
    bevelBot.position.y = -(body_h / 2 + bevel_h / 2);
    g.add(bevelBot);

    // ── Raised center hub (the collar hole area, polished) ──
    const hubGeo = new THREE.CylinderGeometry(
      radius * 0.20, radius * 0.20, thickness + 0.02, 22
    );
    g.add(new THREE.Mesh(hubGeo, chromeMat));

    // ── Polished outer rim ring (very thin, high specular) ──
    // This is the thin bright line you see on real hex dumbbell edges
    const rimGeo = new THREE.TorusGeometry(radius - 0.01, 0.025, 8, 6);
    const rimTop = new THREE.Mesh(rimGeo, goldPolishedMat);
    rimTop.rotation.x = Math.PI / 2;
    rimTop.position.y = body_h / 2 + bevel_h - 0.01;
    g.add(rimTop);

    const rimBot = new THREE.Mesh(rimGeo.clone(), goldPolishedMat);
    rimBot.rotation.x = Math.PI / 2;
    rimBot.position.y = -(body_h / 2 + bevel_h - 0.01);
    g.add(rimBot);

    // ── Weight engrave lines (6 concentric thin ridges — luxury detail) ──
    for (let i = 0; i < 3; i++) {
      const lineGeo = new THREE.TorusGeometry(
        radius * (0.4 + i * 0.18), 0.012, 6, 6
      );
      const lineTop = new THREE.Mesh(lineGeo, goldPolishedMat);
      lineTop.rotation.x = Math.PI / 2;
      lineTop.position.y = body_h / 2 + bevel_h + 0.005;
      g.add(lineTop);
    }

    return g;
  }

  /* ══════════════════════════════════════════════════════
     ASSEMBLE THE DUMBBELL
  ══════════════════════════════════════════════════════ */
  const dumbbellGroup = new THREE.Group();

  // ─ Central bar ─────────────────────────────────────
  const barGeo = new THREE.CylinderGeometry(0.09, 0.09, 4.2, 28);
  dumbbellGroup.add(new THREE.Mesh(barGeo, chromeMat));

  // ─ Knurled grip zone (center 1.8 units, dark rough cylinder) ─
  const knurlGeo = new THREE.CylinderGeometry(0.11, 0.11, 1.80, 28);
  dumbbellGroup.add(new THREE.Mesh(knurlGeo, knurlMat));

  // Fine knurling ridges — 9 thin chrome rings over the grip
  for (let i = -4; i <= 4; i++) {
    const ridgeGeo = new THREE.CylinderGeometry(0.118, 0.118, 0.032, 20);
    const ridge    = new THREE.Mesh(ridgeGeo, chromeMat);
    ridge.position.y = i * 0.185;
    dumbbellGroup.add(ridge);
  }

  // ─ Collar sleeves (transition from bar to plates) ─
  [-2.0, 2.0].forEach(function(y) {
    const colGeo  = new THREE.CylinderGeometry(0.20, 0.20, 0.45, 24);
    const collar  = new THREE.Mesh(colGeo, chromeMat);
    collar.position.y = y;
    dumbbellGroup.add(collar);

    // Locking groove ring
    const grooveGeo = new THREE.TorusGeometry(0.205, 0.018, 8, 24);
    const groove    = new THREE.Mesh(grooveGeo, knurlMat);
    groove.rotation.x = Math.PI / 2;
    groove.position.y = y + 0.06;
    dumbbellGroup.add(groove);
  });

  // ─ HEX WEIGHT PLATES — 2 per side ─────────────────
  // Luxury dumbbells typically have 2 large identical hex plates per side
  // Each plate is randomly rotated around Y so the hex faces differ (realism)
  const PLATE_R = 1.30;   // radius
  const PLATE_T = 0.34;   // thickness

  const plateSets = [
    { base: -2.0, dir: -1 },
    { base:  2.0, dir:  1 },
  ];

  plateSets.forEach(function(side) {
    let offset = 0.48; // starts past the collar

    for (let p = 0; p < 2; p++) {
      const plate = buildHexPlate(PLATE_R, PLATE_T);
      // Each plate: hex faces oriented differently (like real stacked plates)
      plate.rotation.y  = (Math.PI / 6) * p + (side.dir > 0 ? 0 : Math.PI / 12);
      plate.position.y  = side.base + side.dir * (offset + PLATE_T / 2);
      plate.castShadow  = true;
      plate.receiveShadow = true;
      dumbbellGroup.add(plate);
      offset += PLATE_T + 0.06;
    }

    // ─ Domed end cap ─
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

  // ─ Orient: bar horizontal, tilted for dynamic 3/4 angle view ─
  dumbbellGroup.rotation.order = 'YXZ';
  dumbbellGroup.rotation.z = Math.PI / 2;   // bar → horizontal (along X)
  dumbbellGroup.rotation.y = 0.35;          // rotate so we see plate depth
  dumbbellGroup.rotation.x = 0.08;          // slight pitch (elevated view)

  // Position right-of-center, slightly large — partially exits frame = editorial
  dumbbellGroup.position.set(2.8, 0, -1.5);
  dumbbellGroup.scale.setScalar(1.05);

  scene.add(dumbbellGroup);

  /* ══════════════════════════════════════════════════════
     AMBIENT DUST — barely-visible gold specks
     Replaces the distracting floating rings.
     These are 0.015-unit points — you almost can't see them,
     but they add micro-depth and a sense of atmosphere.
  ══════════════════════════════════════════════════════ */
  const DUST_COUNT = isMobile ? 35 : 90;
  const dustPositions = new Float32Array(DUST_COUNT * 3);

  for (let i = 0; i < DUST_COUNT; i++) {
    dustPositions[i * 3]     = (Math.random() - 0.5) * 22;
    dustPositions[i * 3 + 1] = (Math.random() - 0.5) * 16;
    dustPositions[i * 3 + 2] = (Math.random() - 0.5) * 12;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));

  const dustMat = new THREE.PointsMaterial({
    color:           0xD4A832,
    size:            0.015,        // extremely small
    transparent:     true,
    opacity:         0.28,         // barely visible — atmospheric only
    sizeAttenuation: true,
  });

  scene.add(new THREE.Points(dustGeo, dustMat));

  /* ══════════════════════════════════════════════════════
     LIGHTING — Studio photography 5-light rig

     Think of how a luxury watch or car is lit:
     ─ One dominant key light creates the defining highlight
     ─ Fill prevents pure black shadows
     ─ Rim separates subject from background
     ─ Kick adds edge detail from below
     ─ Hemisphere gives subtle environmental ambient

  ══════════════════════════════════════════════════════ */

  // 1. HEMISPHERE LIGHT — subtle sky/ground ambient
  //    Gold-tinted from above, very dark from below
  const hemi = new THREE.HemisphereLight(0x1A1200, 0x000000, 0.6);
  scene.add(hemi);

  // 2. KEY LIGHT — the dominant studio strobe
  //    High, from upper right, creates the main metallic highlight streak
  const keyLight = new THREE.SpotLight(0xFFF5E0, 18, 50, Math.PI / 7, 0.18);
  keyLight.position.set(9, 14, 8);
  keyLight.target.position.set(2.8, 0, -1.5); // aim at dumbbell
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near  = 1;
  keyLight.shadow.camera.far   = 50;
  keyLight.shadow.bias         = -0.001;
  scene.add(keyLight);
  scene.add(keyLight.target);

  // 3. FILL LIGHT — from left side, very cool and low intensity
  //    Keeps shadows from going pure black without competing with key
  const fillLight = new THREE.PointLight(0x8BB8CC, 1.8, 30);
  fillLight.position.set(-12, 2, 6);
  scene.add(fillLight);

  // 4. RIM LIGHT — from behind/upper-left, separates dumbbell from bg
  //    Creates the thin bright edge that says "expensive CGI"
  const rimLight = new THREE.SpotLight(0xFFFFFF, 6, 40, Math.PI / 6, 0.25);
  rimLight.position.set(-8, 8, -10);
  rimLight.target.position.set(2.8, 0, -1.5);
  scene.add(rimLight);
  scene.add(rimLight.target);

  // 5. KICK / UNDER LIGHT — very subtle, just lifts the bottom plates
  //    Prevents the underside from being completely invisible
  const kickLight = new THREE.PointLight(0xC9A84C, 1.2, 18);
  kickLight.position.set(3, -10, 4);
  scene.add(kickLight);

  /* ══════════════════════════════════════════════════════
     MOUSE INTERACTION — subtle gyroscopic influence
     Very small multipliers: the object should feel HEAVY,
     responding slightly to mouse like it's on a gimbal.
  ══════════════════════════════════════════════════════ */
  let mouseTargetX = 0;
  let mouseTargetY = 0;

  if (!isMobile) {
    document.addEventListener('mousemove', function(e) {
      // Very subtle influence — luxury objects don't flail around
      mouseTargetX = (e.clientX / window.innerWidth  - 0.5) *  0.22;
      mouseTargetY = (e.clientY / window.innerHeight - 0.5) * -0.12;
    });
  }

  /* ══════════════════════════════════════════════════════
     UPDATE LOOP (Called by WebGLManager)
  ══════════════════════════════════════════════════════ */
  const BASE_ROT_Y = 0.35;   // initial Y rotation
  const BASE_ROT_X = 0.08;   // initial X rotation

  function update(t, dt, rect) {
    // Extremely slow auto-rotation — like a luxury watch display stand
    // Combined with mouse influence: mouse nudges, auto-spin holds position
    const targetY = BASE_ROT_Y + mouseTargetX + t * 0.06;
    const targetX = BASE_ROT_X + mouseTargetY;

    // Smoother, heavier mouse interpolation (0.035 instead of 0.018)
    dumbbellGroup.rotation.y += (targetY - dumbbellGroup.rotation.y) * 0.035;
    dumbbellGroup.rotation.x += (targetX - dumbbellGroup.rotation.x) * 0.035;

    // Almost invisible breathing float — 0.12 amplitude over 5s cycle
    dumbbellGroup.position.y = Math.sin(t * 0.38) * 0.12;

    // Camera micro-movement for luxury commercial feel
    camera.position.x = -1.2 + Math.sin(t * 0.2) * 0.15;
    camera.position.y = 1.8 + Math.cos(t * 0.15) * 0.08;
    camera.lookAt(1.5, 0, 0);

    // Key light very subtly sweeps — simulates studio light on a rotating object
    keyLight.position.x = 9 + Math.sin(t * 0.10) * 0.8;
    keyLight.position.z = 8 + Math.cos(t * 0.08) * 0.6;
  }

  // Register with shared manager
  window.WebGLManager.registerScene({
    id: 'hero',
    elementId: 'hero-canvas',
    scene: scene,
    camera: camera,
    updateFn: update,
    useBloom: true
  });

})();
