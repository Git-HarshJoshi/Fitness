/* ═══════════════════════════════════════════════════════════════
   THE FIT FORGE — About Section 3D Scene
   aboutScene.js — Solid+Wireframe Barbell, energy rings, GSAP Scroll
═══════════════════════════════════════════════════════════════ */

(function initAboutScene() {
  'use strict';

  if (typeof THREE === 'undefined' || !window.WebGLManager) return;
  const isMobile = window.innerWidth < 768;

  const aboutEl = document.getElementById('about');
  const W = aboutEl ? aboutEl.clientWidth  : window.innerWidth;
  const H = aboutEl ? aboutEl.clientHeight : 600;

  /* ── Scene / Camera ─────────────────────── */
  const scene  = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, W / H, 0.1, 100);
  camera.position.set(0, 1.5, 12);
  camera.lookAt(0, 0, 0);

  /* ── Materials (Solid + Wireframe) ──────────────────── */
  const solidMat = new THREE.MeshBasicMaterial({
    color: 0x1A1406,
    transparent: true,
    opacity: 0.85
  });
  const wireMat = new THREE.MeshBasicMaterial({
    color: 0xC9A84C, wireframe: true, transparent: true, opacity: 0.25
  });
  const wireDimMat = new THREE.MeshBasicMaterial({
    color: 0xC9A84C, wireframe: true, transparent: true, opacity: 0.15
  });
  const wireAccentMat = new THREE.MeshBasicMaterial({
    color: 0xE8C97A, wireframe: true, transparent: true, opacity: 0.35
  });

  // Helper to create mixed solid + wireframe objects
  function createMixed(geo, wMat) {
    const group = new THREE.Group();
    group.add(new THREE.Mesh(geo, solidMat));
    const wire = new THREE.Mesh(geo, wMat);
    wire.scale.setScalar(1.005);
    group.add(wire);
    return group;
  }

  /* ── BUILD BARBELL ──────────────────────── */
  const barbellGroup = new THREE.Group();

  // Bar
  const barGeo = new THREE.CylinderGeometry(0.055, 0.055, 11.0, 16);
  barbellGroup.add(createMixed(barGeo, wireMat));

  // Collars
  [-4.2, 4.2].forEach(function(y) {
    const sleeveGeo = new THREE.CylinderGeometry(0.12, 0.12, 1.8, 16);
    const sleeve = createMixed(sleeveGeo, wireAccentMat);
    sleeve.position.y = y;
    barbellGroup.add(sleeve);
  });

  // Plates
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

      // Spokes
      for (let s = 0; s < 6; s++) {
        const angle = (s / 6) * Math.PI * 2;
        const spokeGeo = new THREE.CylinderGeometry(0.018, 0.018, pd.r - 0.18, 6);
        const spoke = new THREE.Mesh(spokeGeo, wireDimMat);
        spoke.position.set(
          Math.cos(angle) * (pd.r / 2 - 0.05),
          center,
          Math.sin(angle) * (pd.r / 2 - 0.05)
        );
        spoke.rotation.z = Math.PI / 2;
        spoke.rotation.y = angle;
        barbellGroup.add(spoke);
      }
      offset += pd.t + 0.07;
    });

    // End cap
    const capGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.22, 16);
    const cap = createMixed(capGeo, wireAccentMat);
    cap.position.y = side.base + side.dir * offset;
    barbellGroup.add(cap);
  });

  barbellGroup.rotation.z = Math.PI / 2; 
  barbellGroup.rotation.y = 0.22;
  barbellGroup.position.set(1.5, -1.0, -3);
  barbellGroup.scale.setScalar(0.72);
  scene.add(barbellGroup);

  /* ── ENERGY RINGS (Depth detail) ──────────── */
  const rings = [];
  if (!isMobile) {
    for(let i=0; i<3; i++) {
      const rGeo = new THREE.TorusGeometry(3.5 + i*1.2, 0.015, 8, 32);
      const ring = new THREE.Mesh(rGeo, wireDimMat);
      ring.position.set(1.5, -1.0, -6 - i*2);
      ring.rotation.x = Math.PI / 2 + 0.2;
      scene.add(ring);
      rings.push({ mesh: ring, speed: 0.1 + i*0.05 });
    }
  }

  /* ── FLOATING PLATES ──────────────── */
  const floatingPlates = [];
  let floatData = [
    { x: -5,  y:  3.5, z: -2, r: 0.9, t: 0.20, speed: 0.18, phase: 0.0  },
    { x:  5,  y:  2.0, z: -3, r: 1.2, t: 0.25, speed: 0.22, phase: 1.1  },
    { x: -4,  y: -2.5, z: -1, r: 0.65,t: 0.17, speed: 0.28, phase: 2.4  },
    { x:  4,  y: -3.0, z: -4, r: 0.85,t: 0.20, speed: 0.16, phase: 0.7  },
    { x: -6,  y:  0.5, z: -5, r: 1.1, t: 0.24, speed: 0.20, phase: 3.1  },
    { x:  6,  y:  1.0, z: -2, r: 0.7, t: 0.18, speed: 0.25, phase: 4.2  },
    { x:  0,  y:  4.0, z: -6, r: 1.4, t: 0.28, speed: 0.14, phase: 1.8  },
    { x: -3,  y: -4.5, z: -3, r: 0.55,t: 0.15, speed: 0.30, phase: 2.9  },
  ];
  if (isMobile) floatData = floatData.slice(0, 3); // Reduce for mobile

  floatData.forEach(function(d) {
    const pGeo  = new THREE.CylinderGeometry(d.r, d.r, d.t, 24);
    const plate = createMixed(pGeo, wireMat);
    plate.position.set(d.x, d.y, d.z);
    plate.rotation.x = Math.random() * Math.PI;
    plate.rotation.z = Math.random() * Math.PI;
    scene.add(plate);

    const hGeo  = new THREE.TorusGeometry(d.r * 0.14, 0.032, 8, 18);
    const hRing = new THREE.Mesh(hGeo, wireAccentMat);
    hRing.position.set(d.x, d.y, d.z);
    hRing.rotation.copy(plate.rotation);
    scene.add(hRing);

    floatingPlates.push({
      mesh: plate, ring: hRing,
      ...d, baseX: d.x, baseY: d.y, baseZ: d.z,
    });
  });

  /* ── GSAP SCROLL LINK ───────────────── */
  let scrollProgress = 0;
  if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined' && aboutEl) {
    gsap.to({}, {
      scrollTrigger: {
        trigger: aboutEl,
        start: 'top bottom',
        end: 'bottom top',
        scrub: true,
        onUpdate: self => {
          scrollProgress = self.progress;
        }
      }
    });
  }

  /* ── UPDATE LOOP ────────────────────── */
  function update(t, dt, rect) {
    // Barbell linked to scroll + slight bob
    barbellGroup.rotation.y  = 0.22 + (scrollProgress * 1.5) + Math.sin(t * 0.12) * 0.05;
    barbellGroup.position.y  = -1.0 + Math.sin(t * 0.35) * 0.18;

    // Rings rotation
    rings.forEach(r => {
      r.mesh.rotation.z -= r.speed * dt;
    });

    // Floating weight plates drift and spin
    floatingPlates.forEach(function(d) {
      d.mesh.position.x = d.baseX + Math.sin(t * d.speed + d.phase) * 0.5;
      d.mesh.position.y = d.baseY + Math.sin(t * d.speed * 1.3 + d.phase) * 0.7;
      d.mesh.rotation.x += d.speed * 0.012;
      d.mesh.rotation.z += d.speed * 0.008;

      d.ring.position.copy(d.mesh.position);
      d.ring.rotation.copy(d.mesh.rotation);
    });
  }

  // Register with shared manager
  window.WebGLManager.registerScene({
    id: 'about',
    elementId: 'about-canvas',
    scene: scene,
    camera: camera,
    updateFn: update,
    useBloom: false
  });

})();
