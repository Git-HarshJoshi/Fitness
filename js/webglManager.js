/* ═══════════════════════════════════════════════════════════════
   THE FIT FORGE — WebGL Manager
   Centralized shared WebGL renderer using Scissor Test architecture.
   Provides HDRI reflections, Bloom post-processing, and handles 
   the requestAnimationFrame loop for all scenes.
═══════════════════════════════════════════════════════════════ */

(function initWebGLManager() {
  'use strict';
  if (typeof THREE === 'undefined') return;

  const canvas = document.getElementById('global-webgl');
  if (!canvas) return;

  // ── Renderer Setup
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
  
  // Enable scissor test for multi-view rendering
  renderer.setScissorTest(true);

  // ── Studio HDRI Generator
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  pmremGenerator.compileEquirectangularShader();
  // RoomEnvironment is built into Three.js addons and creates a perfect studio lighting setup
  let environmentMap;
  if (THREE.RoomEnvironment) {
    const roomEnvironment = new THREE.RoomEnvironment();
    environmentMap = pmremGenerator.fromScene(roomEnvironment).texture;
  }

  // ── Global Loading Manager
  const loadingManager = new THREE.LoadingManager();

  // ── Scene Registry
  const scenes = [];

  // Expose global manager
  window.WebGLManager = {
    renderer: renderer,
    environmentMap: environmentMap,
    loadingManager: loadingManager,
    registerScene: function(sceneConfig) {
      // sceneConfig: { id, scene, camera, elementId, updateFn, useBloom }
      sceneConfig.element = document.getElementById(sceneConfig.elementId);
      if (sceneConfig.element && sceneConfig.useBloom && typeof THREE.EffectComposer !== 'undefined') {
        // Setup Bloom Composer for this specific scene
        const composer = new THREE.EffectComposer(renderer);
        const renderPass = new THREE.RenderPass(sceneConfig.scene, sceneConfig.camera);
        // Ensure transparent background is maintained
        renderPass.clearColor = new THREE.Color(0, 0, 0);
        renderPass.clearAlpha = 0;
        composer.addPass(renderPass);

        // Add Bloom
        // Resolution, strength, radius, threshold
        const bloomPass = new THREE.UnrealBloomPass(
          new THREE.Vector2(window.innerWidth, window.innerHeight),
          0.8, // Strength (premium subtle glow)
          0.4, // Radius
          0.85 // Threshold (only brightest highlights bloom)
        );
        composer.addPass(bloomPass);
        sceneConfig.composer = composer;
      }
      scenes.push(sceneConfig);
    }
  };

  // ── Resize Handler (Debounced)
  let resizeTimeout;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimeout);
    resizeTimeout = setTimeout(() => {
      renderer.setSize(window.innerWidth, window.innerHeight);
      scenes.forEach(s => {
        if (s.element) {
          const rect = s.element.getBoundingClientRect();
          s.camera.aspect = rect.width / rect.height;
          s.camera.updateProjectionMatrix();
          if (s.composer) {
            s.composer.setSize(window.innerWidth, window.innerHeight);
          }
        }
      });
    }, 150);
  });

  // ── Main Render Loop & Adaptive FPS
  const clock = new THREE.Clock();
  
  // FPS Tracking variables
  let frames = 0;
  let prevTime = performance.now();
  let isLowPerformance = false;

  function animate() {
    requestAnimationFrame(animate);
    const dt = clock.getDelta();
    const t = clock.getElapsedTime();

    // FPS Measurement
    frames++;
    const time = performance.now();
    if (time >= prevTime + 1000) {
      const fps = (frames * 1000) / (time - prevTime);
      if (fps < 40 && !isLowPerformance) {
        isLowPerformance = true;
        renderer.setPixelRatio(1);
      } else if (fps >= 55 && isLowPerformance) {
        isLowPerformance = false;
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      }
      prevTime = time;
      frames = 0;
    }

    // Prevent scrolling from pushing the fixed canvas down on mobile browsers
    renderer.setClearColor(0x000000, 0); // Clear to fully transparent

    // We clear the color/depth once per frame manually, 
    // then scissor test to draw each scene into its bounding box
    renderer.setScissorTest(false);
    renderer.clear();
    renderer.setScissorTest(true);

    scenes.forEach(s => {
      if (!s.element) return;

      // Calculate bounding box
      const rect = s.element.getBoundingClientRect();
      const canvasHeight = renderer.domElement.clientHeight;

      // Check if element is in viewport
      if (rect.bottom > 0 && rect.top < canvasHeight && rect.right > 0 && rect.left < window.innerWidth) {
        
        // Update logic (animations, camera movement)
        if (s.updateFn) s.updateFn(t, dt, rect);

        // Transform rect to webgl coordinates
        const width = rect.right - rect.left;
        const height = rect.bottom - rect.top;
        const left = rect.left;
        // WebGL origin is bottom-left, DOM origin is top-left
        const bottom = canvasHeight - rect.bottom;

        renderer.setViewport(left, bottom, width, height);
        renderer.setScissor(left, bottom, width, height);

        if (s.composer) {
          // Render via composer (Bloom)
          renderer.autoClear = false;
          s.composer.render();
          renderer.autoClear = true;
        } else {
          // Standard render
          renderer.render(s.scene, s.camera);
        }
      }
    });
  }

  requestAnimationFrame(animate);

  // ── Cleanup Logic (Memory Leak Prevention)
  window.addEventListener('beforeunload', () => {
    pmremGenerator.dispose();
    renderer.dispose();
    scenes.forEach(s => {
      if (s.composer) {
        s.composer.passes.forEach(pass => { if (pass.dispose) pass.dispose(); });
      }
      s.scene.traverse(object => {
        if (!object.isMesh) return;
        object.geometry.dispose();
        if (object.material.isMaterial) {
          object.material.dispose();
        } else {
          for (const material of object.material) material.dispose();
        }
      });
    });
  });

})();
