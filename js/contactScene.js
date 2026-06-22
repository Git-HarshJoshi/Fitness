/* ═══════════════════════════════════════════════════════════════
   THE FIT FORGE — Contact Section 3D Scene
   contactScene.js — Cinematic Row of Hanging Heavy Bags
═══════════════════════════════════════════════════════════════ */

(function initContactScene() {
  'use strict';

  if (typeof THREE === 'undefined' || !window.WebGLManager) return;
  const isMobile = window.innerWidth < 768;

  const contactEl = document.getElementById('contact');
  const W = contactEl ? contactEl.clientWidth  : window.innerWidth;
  const H = contactEl ? contactEl.clientHeight : 680;

  /* ── Scene / Camera ─────────────────────── */
  const scene  = new THREE.Scene();
  scene.fog = new THREE.Fog(0x050505, 5, 25);

  const camera = new THREE.PerspectiveCamera(45, W / H, 0.1, 100);
  camera.position.set(-3.5, 0, 6);
  camera.lookAt(0, 0, -5);

  /* ── Materials ──────────────────────────────────────── */
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x0A0A0A,
    metalness: 0.1,
    roughness: 0.6, // Matte leather
  });

  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x222222,
    metalness: 0.95,
    roughness: 0.3,
  });

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xC9A84C,
    metalness: 0.9,
    roughness: 0.2,
  });

  /* ── BUILD HEAVY BAG ────────────────────────────────── */
  function buildHeavyBag() {
    const pivot = new THREE.Group(); // Top anchor
    const bagGroup = new THREE.Group();
    bagGroup.position.set(0, -4.5, 0); // Drop bag down from pivot
    pivot.add(bagGroup);

    // Body
    const bodyGeo = new THREE.CylinderGeometry(1.0, 1.0, 4.5, 32);
    const body = new THREE.Mesh(bodyGeo, leatherMat);
    bagGroup.add(body);

    // Caps
    const capGeo = new THREE.SphereGeometry(1.0, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2);
    const topCap = new THREE.Mesh(capGeo, leatherMat);
    topCap.position.y = 2.25;
    bagGroup.add(topCap);

    const bottomCap = new THREE.Mesh(capGeo, leatherMat);
    bottomCap.position.y = -2.25;
    bottomCap.rotation.x = Math.PI;
    bagGroup.add(bottomCap);

    // Gold rings
    const ringGeo = new THREE.TorusGeometry(1.01, 0.03, 8, 32);
    const topRing = new THREE.Mesh(ringGeo, goldMat);
    topRing.position.y = 1.2;
    topRing.rotation.x = Math.PI / 2;
    bagGroup.add(topRing);

    const bottomRing = new THREE.Mesh(ringGeo, goldMat);
    bottomRing.position.y = -1.2;
    bottomRing.rotation.x = Math.PI / 2;
    bagGroup.add(bottomRing);

    // Chains
    const chainGeo = new THREE.TorusGeometry(0.1, 0.03, 8, 16);
    const angles = [0, Math.PI/2, Math.PI, Math.PI*1.5];
    angles.forEach(angle => {
      for(let i=0; i<6; i++) {
        const link = new THREE.Mesh(chainGeo, metalMat);
        const progress = i / 5;
        const radius = 0.8 * (1 - progress) + 0.1 * progress; 
        const y = 2.5 + i * 0.35;
        link.position.set(Math.cos(angle)*radius, y, Math.sin(angle)*radius);
        link.lookAt(0, y + 1, 0);
        if (i % 2 === 0) link.rotateZ(Math.PI / 2);
        bagGroup.add(link);
      }
    });

    const pivotRing = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.05, 12, 24), metalMat);
    pivotRing.position.y = 4.6; 
    bagGroup.add(pivotRing);

    return pivot;
  }

  /* ── SCENE ASSEMBLY ─────────────────────────────────── */
  const BAG_COUNT = isMobile ? 4 : 6;
  const SPACING = 5.0;
  const bags = [];

  const rowGroup = new THREE.Group();
  scene.add(rowGroup);

  for (let i = 0; i < BAG_COUNT; i++) {
    const bag = buildHeavyBag();
    bag.position.set(0, 3, -i * SPACING);
    
    // Add custom offset for organic swinging
    bag.userData = { phase: Math.random() * Math.PI * 2 };
    
    rowGroup.add(bag);
    bags.push(bag);
  }

  /* ── LIGHTING ───────────────────────────────────────── */
  scene.add(new THREE.AmbientLight(0x0A0A0A));

  // Overhead spotlights shining directly down on the bags
  for (let i = 0; i < Math.min(3, BAG_COUNT); i++) {
    const spot = new THREE.SpotLight(0xFFDD88, 10, 20, Math.PI / 5, 0.6);
    spot.position.set(0, 8, -i * SPACING);
    spot.target = bags[i];
    scene.add(spot);
  }

  // Dramatic gold rim light sweeping from the back
  const rimLight = new THREE.SpotLight(0xC9A84C, 25, 40, Math.PI / 4, 0.5);
  rimLight.position.set(5, 0, -15);
  rimLight.lookAt(0, 0, 0);
  scene.add(rimLight);

  // Cool fill light from the left
  const fillLight = new THREE.PointLight(0x223344, 4, 20);
  fillLight.position.set(-6, -2, 2);
  scene.add(fillLight);


  /* ── INTERACTIVITY ──────────────────────────────────── */
  let mouseX = 0;
  let mouseY = 0;
  if (!isMobile && contactEl) {
    contactEl.addEventListener('mousemove', (e) => {
      const rect = contactEl.getBoundingClientRect();
      mouseX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouseY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    });
  }

  /* ── UPDATE LOOP ────────────────────────────────────── */
  function update(t, dt) {
    // 1. Endless cinematic camera pan
    rowGroup.position.z += 1.0 * dt;
    if (rowGroup.position.z > SPACING) {
      rowGroup.position.z -= SPACING;
    }

    // 2. Subtle swinging physics for the heavy bags
    bags.forEach(bag => {
      const phase = bag.userData.phase;
      // Bags swing slightly on their pivot
      bag.rotation.z = Math.sin(t * 1.5 + phase) * 0.04;
      bag.rotation.x = Math.cos(t * 1.2 + phase) * 0.03;
      
      // Bag bodies slowly rotate on their axis
      const bodyGroup = bag.children[0];
      bodyGroup.rotation.y = t * 0.3 + phase;
    });

    // 3. Parallax camera effect
    camera.position.x += ((-3.5 + mouseX * 1.0) - camera.position.x) * 0.05;
    camera.position.y += ((mouseY * 0.5) - camera.position.y) * 0.05;
    camera.lookAt(0, 0, -5);
  }

  // Register with shared manager
  window.WebGLManager.registerScene({
    id: 'contact',
    elementId: 'contact-canvas',
    scene: scene,
    camera: camera,
    updateFn: update,
    useBloom: true
  });

})();
