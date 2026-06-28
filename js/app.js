/* ═══════════════════════════════════════════════════════════════
   THE FIT FORGE — Main Application Logic
   app.js — All animations, interactions, and scroll effects.

   Execution order (after DOMContentLoaded):
   1.  GSAP + ScrollTrigger registration
   2.  Lenis smooth scroll setup (synced to GSAP RAF)
   3.  Page loader animation → triggers hero entrance
   4.  Custom cursor (gold dot + follower ring)
   5.  Navbar: scroll-aware class + mobile drawer
   6.  Hero entrance GSAP timeline
   7.  Service cards: 3D tilt on mouse move
   8.  Scroll reveal: generic [data-reveal] observer
   9.  About stat counters animated with GSAP
   10. Hero parallax on scroll
   11. Testimonials carousel (fade, auto-advance, keyboard)
   12. Magnetic button effect on [data-magnetic]
   13. Contact form submission handler
   14. ScrollTrigger.refresh() after layout settles
═══════════════════════════════════════════════════════════════ */

'use strict';

document.addEventListener('DOMContentLoaded', function () {
  const isMobile = window.innerWidth < 768;

  /* ════════════════════════════════════════════════════════
     1. GSAP SETUP
  ════════════════════════════════════════════════════════ */
  if (typeof gsap === 'undefined') {
    console.warn('GSAP not loaded — check CDN connection.');
    // Fallback: show everything immediately
    document.querySelectorAll('[data-reveal],[data-reveal-card],[data-trainer-reveal],[data-pricing-reveal]')
      .forEach(function(el) { el.classList.add('is-revealed'); });
    showHeroFallback();
    return;
  }

  gsap.registerPlugin(ScrollTrigger);

  /* ════════════════════════════════════════════════════════
     2. LENIS SMOOTH SCROLL
     Lenis replaces native scroll with a lerp-smoothed version
     that syncs perfectly with GSAP's ScrollTrigger.
  ════════════════════════════════════════════════════════ */
  var lenis;
  if (typeof Lenis !== 'undefined') {
    lenis = new Lenis({
      duration:     1.35,
      // Custom easing: fast start, smooth decelerate
      easing: function(t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); },
      smoothWheel: true,
      touchMultiplier: 2,
    });

    // Plug Lenis into GSAP's tick so ScrollTrigger stays in sync
    gsap.ticker.add(function(time) { lenis.raf(time * 1000); });
    gsap.ticker.lagSmoothing(0);

    // On Lenis scroll, update ScrollTrigger
    lenis.on('scroll', ScrollTrigger.update);
  }

  /* ── Smooth anchor link scrolling ── */
  document.querySelectorAll('a[href^="#"]').forEach(function(link) {
    link.addEventListener('click', function(e) {
      var target = document.querySelector(link.getAttribute('href'));
      if (!target) return;
      e.preventDefault();
      if (lenis) {
        lenis.scrollTo(target, { offset: -80, duration: 1.6 });
      } else {
        target.scrollIntoView({ behavior: 'smooth' });
      }
      // Close mobile nav if open
      closeMobileNav();
    });
  });

  /* ════════════════════════════════════════════════════════
     3. PAGE LOADER (Linked to WebGLManager)
  ════════════════════════════════════════════════════════ */
  var loader         = document.getElementById('loader');
  var loaderProgress = document.getElementById('loader-progress');

  function hideLoader() {
    gsap.to(loader, {
      opacity:  0,
      duration: 0.85,
      ease:    'power2.inOut',
      onComplete: function () {
        loader.style.display = 'none';
        runHeroEntrance();
        setTimeout(function () { ScrollTrigger.refresh(); }, 400);
      },
    });
  }

  if (window.WebGLManager && window.WebGLManager.loadingManager) {
    var manager = window.WebGLManager.loadingManager;
    var assetsLoaded = false;
    manager.onProgress = function(url, itemsLoaded, itemsTotal) {
      assetsLoaded = true;
      if (loaderProgress) {
        loaderProgress.style.width = ((itemsLoaded / itemsTotal) * 100) + '%';
      }
    };
    manager.onLoad = function() {
      if (assetsLoaded) hideLoader();
    };
    
    // Fallback if no assets are actually queued to load
    setTimeout(function() {
      if (!assetsLoaded) {
        if (loaderProgress) loaderProgress.style.width = '100%';
        hideLoader();
      }
    }, 800);
  } else {
    // Basic fallback if manager fails
    if (loaderProgress) loaderProgress.style.width = '100%';
    setTimeout(hideLoader, 800);
  }

  /* ════════════════════════════════════════════════════════
     4. CUSTOM CURSOR
     - Small gold dot follows mouse exactly (GSAP.set = instant)
     - Larger ring follows with lerp for a trailing effect
     - Grows on interactive elements; snaps back on leave
  ════════════════════════════════════════════════════════ */
  var cursor         = document.getElementById('cursor');
  var cursorFollower = document.getElementById('cursor-follower');

  if (cursor && cursorFollower && !isMobile) {
    var cx = window.innerWidth  / 2;
    var cy = window.innerHeight / 2;
    var fx = cx, fy = cy;

    // Dot snaps to mouse immediately
    document.addEventListener('mousemove', function(e) {
      cx = e.clientX;
      cy = e.clientY;
      gsap.set(cursor, { x: cx, y: cy });
    }, { passive: true });

    // Follower lags behind via lerp in gsap ticker instead of standalone RAF
    gsap.ticker.add(function() {
      fx += (cx - fx) * 0.095;
      fy += (cy - fy) * 0.095;
      gsap.set(cursorFollower, { x: fx, y: fy });
    });

    // Hover states on interactive elements
    var interactives = document.querySelectorAll(
      'a, button, [data-magnetic], .service-card, .trainer-card, .pricing-card'
    );
    interactives.forEach(function(el) {
      el.addEventListener('mouseenter', function() {
        cursor.classList.add('cursor--hover');
        cursorFollower.classList.add('cursor-f--hover');
      });
      el.addEventListener('mouseleave', function() {
        cursor.classList.remove('cursor--hover');
        cursorFollower.classList.remove('cursor-f--hover');
      });
    });

    // Click state: dot shrinks briefly
    document.addEventListener('mousedown', function() { cursor.classList.add('cursor--active'); }, { passive: true });
    document.addEventListener('mouseup',   function() { cursor.classList.remove('cursor--active'); }, { passive: true });
  }

  /* ════════════════════════════════════════════════════════
     5. NAVBAR
     ── Scroll-aware transparent → frosted glass transition
     ── Mobile hamburger drawer
  ════════════════════════════════════════════════════════ */
  var navbar     = document.getElementById('navbar');
  var hamburger  = document.getElementById('nav-hamburger');
  var mobileNav  = document.getElementById('nav-mobile');

  // Add .scrolled class after 80px scroll
  if (lenis) {
    lenis.on('scroll', function(e) {
      if (navbar) {
        navbar.classList.toggle('scrolled', e.scroll > 80);
      }
    });
  } else {
    window.addEventListener('scroll', function() {
      if (navbar) {
        navbar.classList.toggle('scrolled', window.scrollY > 80);
      }
    }, { passive: true });
  }

  function closeMobileNav() {
    if (!hamburger || !mobileNav) return;
    hamburger.classList.remove('open');
    mobileNav.classList.remove('open');
    hamburger.setAttribute('aria-expanded', 'false');
    mobileNav.setAttribute('aria-hidden', 'true');
  }

  if (hamburger && mobileNav) {
    hamburger.addEventListener('click', function() {
      var isOpen = hamburger.classList.toggle('open');
      mobileNav.classList.toggle('open', isOpen);
      hamburger.setAttribute('aria-expanded', String(isOpen));
      mobileNav.setAttribute('aria-hidden', String(!isOpen));
    });
  }

  /* ════════════════════════════════════════════════════════
     6. HERO ENTRANCE ANIMATION (SplitText Upgrade)
  ════════════════════════════════════════════════════════ */
  // Custom vanilla JS text splitter (mimics GSAP SplitText for free)
  function splitTextToChars(element) {
    if (!element) return [];
    var text = element.innerText;
    element.innerHTML = '';
    var chars = [];
    var frag = document.createDocumentFragment();
    for (var i = 0; i < text.length; i++) {
      var char = text[i];
      if (char === ' ') {
        frag.appendChild(document.createTextNode(' '));
      } else {
        var wrapper = document.createElement('span');
        wrapper.style.display = 'inline-block';
        wrapper.style.overflow = 'hidden';
        var inner = document.createElement('span');
        inner.textContent = char;
        inner.style.display = 'inline-block';
        // Hide by default for GSAP to animate
        gsap.set(inner, { y: '100%' }); 
        wrapper.appendChild(inner);
        frag.appendChild(wrapper);
        chars.push(inner);
      }
    }
    element.appendChild(frag);
    return chars;
  }

  function runHeroEntrance() {
    var tl = gsap.timeline({ defaults: { ease: 'power4.out' } });

    // Badge fade in
    tl.to('#hero-badge', { opacity: 1, y: 0, duration: 0.7 }, 0.1);

    // Headline characters stagger
    var lines = document.querySelectorAll('.hero-line-inner');
    
    // CSS sets .hero-line-inner to translateY(110%) by default for the old animation.
    // We must reset it to 0% so our new character-level spans are visible inside it.
    gsap.set(lines, { y: '0%' });

    var allChars = [];
    lines.forEach(function(line) {
      allChars = allChars.concat(splitTextToChars(line));
    });

    if (allChars.length > 0) {
      tl.to(allChars, {
        y: '0%',
        duration: 0.8,
        stagger: 0.04,
        ease: 'power4.out',
      }, 0.2);
    }

    // Sub-copy
    tl.to('#hero-sub', {
      opacity: 1, y: 0, duration: 0.8,
    }, 0.55);

    // CTAs
    tl.to('#hero-ctas', {
      opacity: 1, y: 0, duration: 0.7,
    }, 0.72);

    // Stats
    tl.to('#hero-stats', {
      opacity: 1, y: 0, duration: 0.7,
    }, 0.88);

    // Scroll indicator
    tl.to('#hero-scroll', {
      opacity: 1, duration: 0.6,
    }, 1.1);
  }

  // Fallback: no GSAP — just show elements
  function showHeroFallback() {
    var els = ['#hero-badge','#hero-sub','#hero-ctas','#hero-stats','#hero-scroll'];
    els.forEach(function(sel) {
      var el = document.querySelector(sel);
      if (el) { el.style.opacity = '1'; el.style.transform = 'none'; }
    });
    document.querySelectorAll('.hero-line-inner').forEach(function(el) {
      el.style.transform = 'none';
    });
  }

  /* ════════════════════════════════════════════════════════
     7. SERVICE CARDS — 3D TILT ON MOUSE MOVE
     When the mouse moves over a service card, the inner
     content tilts in 3D perspective toward the cursor.
     GSAP handles the smooth spring-back on mouse leave.
  ════════════════════════════════════════════════════════ */
  const servicesGrid = document.querySelector('.services-grid');
  if (servicesGrid) {
    servicesGrid.addEventListener('mousemove', function(e) {
      const card = e.target.closest('.service-card');
      if (!card) return;
      var inner = card.querySelector('.service-card-inner');
      var glow  = card.querySelector('.service-card-glow');
      var rect = card.getBoundingClientRect();
      var x = (e.clientX - rect.left) / rect.width;
      var y = (e.clientY - rect.top)  / rect.height;

      var rotX = (y - 0.5) * -10;
      var rotY = (x - 0.5) *  10;

      gsap.to(inner, {
        rotateX:             rotX,
        rotateY:             rotY,
        transformPerspective: 900,
        duration:             0.4,
        ease:                'power2.out',
      });

      if (glow) {
        glow.style.setProperty('--mx', (x * 100) + '%');
        glow.style.setProperty('--my', (y * 100) + '%');
      }
    }, { passive: true });

    servicesGrid.addEventListener('mouseout', function(e) {
      const card = e.target.closest('.service-card');
      if (!card || card.contains(e.relatedTarget)) return;
      var inner = card.querySelector('.service-card-inner');
      gsap.to(inner, {
        rotateX: 0, rotateY: 0,
        duration: 0.65,
        ease:    'elastic.out(1, 0.5)',
      });
    }, { passive: true });
  }

  /* ════════════════════════════════════════════════════════
     7.5 SECTION TITLE SPLIT REVEALS
     Uses ScrollTrigger to reveal words
  ════════════════════════════════════════════════════════ */
  // Safely wrap words in text nodes without breaking HTML tags
  function wrapWordsInElement(el) {
    var nodes = Array.from(el.childNodes);
    el.innerHTML = '';
    nodes.forEach(function(node) {
      if (node.nodeType === 3) { // Text node
        var words = node.nodeValue.split(/(\s+)/); // keep spaces
        words.forEach(function(w) {
          if (w.trim() === '') {
            el.appendChild(document.createTextNode(w));
          } else {
            var span = document.createElement('span');
            span.className = 'split-word';
            span.style.display = 'inline-block';
            span.style.opacity = '0';
            span.style.transform = 'translateY(20px)';
            span.textContent = w;
            el.appendChild(span);
          }
        });
      } else if (node.nodeType === 1) { // Element node
        // Wrap words inside this element too
        wrapWordsInElement(node);
        el.appendChild(node);
      }
    });
  }

  document.querySelectorAll('.section-title').forEach(function(title) {
    wrapWordsInElement(title);

    gsap.to(title.querySelectorAll('.split-word'), {
      y: 0,
      opacity: 1,
      duration: 0.8,
      stagger: 0.05,
      ease: 'power3.out',
      scrollTrigger: {
        trigger: title,
        start: 'top 85%',
      }
    });
  });

  /* ════════════════════════════════════════════════════════
     8. SCROLL REVEAL — IntersectionObserver
     All elements with data-reveal / data-reveal-card /
     data-trainer-reveal / data-pricing-reveal get a staggered
     .is-revealed class when they enter the viewport.
     CSS handles the actual transition (defined in style.css).
  ════════════════════════════════════════════════════════ */
  var revealObserver = new IntersectionObserver(function(entries) {
    entries.forEach(function(entry) {
      if (entry.isIntersecting) {
        // Stagger based on sibling index
        var siblings = Array.from(entry.target.parentElement.children);
        var idx = siblings.indexOf(entry.target);
        setTimeout(function() {
          entry.target.classList.add('is-revealed');
        }, idx * 90);
        revealObserver.unobserve(entry.target);
      }
    });
  }, {
    threshold:  0.1,
    rootMargin: '0px 0px -8% 0px', // trigger slightly before fully in view
  });

  var allRevealEls = document.querySelectorAll(
    '[data-reveal],[data-reveal-card],[data-trainer-reveal],[data-pricing-reveal]'
  );
  allRevealEls.forEach(function(el) { revealObserver.observe(el); });

  /* ════════════════════════════════════════════════════════
     9. ABOUT STAT COUNTERS
     Numbers animate from 0 → target when the stat enters
     the viewport. Uses GSAP's tweening on a plain object.
  ════════════════════════════════════════════════════════ */
  var counterObserver = new IntersectionObserver(function(entries) {
    entries.forEach(function(entry) {
      if (!entry.isIntersecting) return;
      var el     = entry.target;
      var target = parseInt(el.getAttribute('data-target'), 10);
      var obj    = { val: 0 };

      gsap.to(obj, {
        val:      target,
        duration: 2.2,
        ease:    'power2.out',
        onUpdate: function() {
          el.textContent = Math.round(obj.val);
        },
      });

      counterObserver.unobserve(el);
    });
  }, { threshold: 0.5 });

  document.querySelectorAll('[data-target]').forEach(function(el) {
    counterObserver.observe(el);
  });

  /* ════════════════════════════════════════════════════════
     10. HERO PARALLAX ON SCROLL
     The hero content rises and the canvas layer shifts at a
     different rate — creates a cinematic depth parallax.
  ════════════════════════════════════════════════════════ */
  gsap.to('.hero-content', {
    y: '-14%',
    ease: 'none',
    scrollTrigger: {
      trigger: '.hero',
      start:   'top top',
      end:     'bottom top',
      scrub:   1.2,
    },
  });
  gsap.to('.hero-canvas', {
    y: '8%',
    ease: 'none',
    scrollTrigger: {
      trigger: '.hero',
      start:   'top top',
      end:     'bottom top',
      scrub:   1.8,
    },
  });

  /* ════════════════════════════════════════════════════════
     11. TESTIMONIALS HORIZONTAL DRAG WITH INERTIA
     Allows users to click and drag the horizontal review list
     with premium momentum (inertia) scrolling.
  ════════════════════════════════════════════════════════ */
  const slider = document.querySelector('.testimonials-carousel');
  if (slider) {
    let isDown = false;
    let startX;
    let scrollLeft;
    let velocity = 0;
    let lastX = 0;
    let lastTime = 0;
    let inertiaTween;

    function dragStart(e) {
      isDown = true;
      startX = (e.type.includes('mouse') ? e.pageX : e.touches[0].pageX) - slider.offsetLeft;
      scrollLeft = slider.scrollLeft;
      lastX = e.type.includes('mouse') ? e.pageX : e.touches[0].pageX;
      lastTime = Date.now();
      slider.style.scrollSnapType = 'none';
      slider.style.cursor = 'grabbing';
      if (inertiaTween) inertiaTween.kill();
    }

    slider.addEventListener('mousedown', dragStart, { passive: true });
    slider.addEventListener('touchstart', dragStart, { passive: true });

    function release() {
      if (!isDown) return;
      isDown = false;
      slider.style.cursor = '';
      
      // Clamp velocity to prevent insane momentum
      const maxVelocity = 4;
      const clampedVelocity = Math.max(Math.min(velocity, maxVelocity), -maxVelocity);
      
      let targetScroll = slider.scrollLeft - (clampedVelocity * 120);
      
      inertiaTween = gsap.to(slider, {
        scrollLeft: targetScroll,
        duration: 0.8,
        ease: 'power3.out',
        onComplete: function() {
          slider.style.scrollSnapType = 'x mandatory';
        }
      });
    }

    slider.addEventListener('mouseleave', release);
    slider.addEventListener('mouseup', release);
    slider.addEventListener('touchend', release);

    function dragMove(e) {
      if (!isDown) return;
      // Remove preventDefault if using passive listener, but since we drag we keep it on mouse/touch. Wait, we can use CSS touch-action to prevent scroll.
      // But we will use passive: false here to allow preventDefault.
      e.preventDefault();
      
      const currentX = e.type.includes('mouse') ? e.pageX : e.touches[0].pageX;
      const x = currentX - slider.offsetLeft;
      const walk = (x - startX) * 1.5; 
      slider.scrollLeft = scrollLeft - walk;

      const now = Date.now();
      const dt = now - lastTime;
      if (dt > 0) {
        velocity = (currentX - lastX) / dt;
      }
      lastX = currentX;
      lastTime = now;
    }

    slider.addEventListener('mousemove', dragMove, { passive: false });
    slider.addEventListener('touchmove', dragMove, { passive: false });
  }

  /* ════════════════════════════════════════════════════════
     11.5 BEFORE/AFTER IMAGE SLIDER
  ════════════════════════════════════════════════════════ */
  const baSlider = document.getElementById('ba-slider');
  if (baSlider) {
    const baBefore = document.getElementById('ba-before');
    const baHandle = document.getElementById('ba-handle');
    let isSliding = false;

    function moveSlider(e) {
      if (!isSliding) return;
      
      // Get the mouse/touch position relative to the slider
      const rect = baSlider.getBoundingClientRect();
      let clientX = e.type.includes('mouse') ? e.clientX : e.touches[0].clientX;
      let x = clientX - rect.left;
      
      // Clamp between 0 and 100%
      let percentage = (x / rect.width) * 100;
      if (percentage < 0) percentage = 0;
      if (percentage > 100) percentage = 100;

      // Update UI (using clip-path inset from right)
      let insetRight = 100 - percentage;
      baBefore.style.clipPath = `inset(0 ${insetRight}% 0 0)`;
      baHandle.style.left = percentage + '%';
    }

    // Mouse Events
    baSlider.addEventListener('mousedown', () => { isSliding = true; });
    window.addEventListener('mouseup', () => { isSliding = false; });
    window.addEventListener('mousemove', moveSlider);

    // Touch Events
    baSlider.addEventListener('touchstart', () => { isSliding = true; }, { passive: true });
    window.addEventListener('touchend', () => { isSliding = false; });
    window.addEventListener('touchmove', function(e) {
      if (isSliding) e.preventDefault();
      moveSlider(e);
    }, { passive: false });
  }

  /* ════════════════════════════════════════════════════════
     11.6 URGENCY COUNTDOWN TIMER
  ════════════════════════════════════════════════════════ */
  const timerEl = document.getElementById('countdown-timer');
  if (timerEl) {
    let deadlineStr = localStorage.getItem('fitforge_deadline');
    let deadline;
    if (deadlineStr) {
      deadline = parseInt(deadlineStr, 10);
      if (deadline < Date.now()) {
        deadline = Date.now() + 24 * 60 * 60 * 1000;
        localStorage.setItem('fitforge_deadline', deadline);
      }
    } else {
      deadline = Date.now() + 24 * 60 * 60 * 1000;
      localStorage.setItem('fitforge_deadline', deadline);
    }

    function updateTimer() {
      const currentTime = new Date().getTime();
      const diff = deadline - currentTime;

      if (diff <= 0) {
        timerEl.innerHTML = "OFFER EXPIRED";
        return;
      }

      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);

      timerEl.innerHTML = 
        String(hours).padStart(2, '0') + ":" + 
        String(minutes).padStart(2, '0') + ":" + 
        String(seconds).padStart(2, '0');
    }

    updateTimer();
    setInterval(updateTimer, 1000);
  }

  /* ════════════════════════════════════════════════════════
     12. MAGNETIC BUTTON EFFECT
     Buttons with [data-magnetic] attract toward the cursor
     within their own bounding box, then elastically snap back.
  ════════════════════════════════════════════════════════ */
  document.querySelectorAll('[data-magnetic]').forEach(function(btn) {
    btn.addEventListener('mousemove', function(e) {
      if (window.matchMedia('(pointer: coarse)').matches) return; // Disable on touch
      var rect    = btn.getBoundingClientRect();
      var cx      = rect.left + rect.width  / 2;
      var cy      = rect.top  + rect.height / 2;
      var dx      = (e.clientX - cx) * 0.38;
      var dy      = (e.clientY - cy) * 0.38;

      gsap.to(btn, {
        x:        dx,
        y:        dy,
        duration: 0.45,
        ease:    'power2.out',
      });
    }, { passive: true });

    btn.addEventListener('mouseleave', function() {
      gsap.to(btn, {
        x:        0,
        y:        0,
        duration: 0.75,
        ease:    'elastic.out(1, 0.45)',
      });
    });
  });

  /* ════════════════════════════════════════════════════════
     13. CONTACT FORM
     Visual feedback on submit (no real backend — demo mode).
     Replace with a fetch() to Formspree / EmailJS for production.
  ════════════════════════════════════════════════════════ */
  var form = document.getElementById('contact-form');
  if (form) {
    form.addEventListener('submit', function(e) {
      e.preventDefault();

      var submitBtn  = document.getElementById('contact-submit');
      var btnLabel   = submitBtn ? submitBtn.querySelector('.btn-label') : null;
      var origText   = btnLabel ? btnLabel.textContent : '';

      if (!submitBtn) return;

      // -- Validate --
      var nameEl  = document.getElementById('form-name');
      var emailEl = document.getElementById('form-email');
      if (nameEl && !nameEl.value.trim()) {
        nameEl.focus();
        gsap.fromTo(nameEl, { x: -6 }, { x: 6, duration: 0.08, yoyo: true, repeat: 5, ease: 'none',
          onComplete: function() { gsap.set(nameEl, { x: 0 }); } });
        return;
      }
      if (emailEl && (!emailEl.value.trim() || !emailEl.validity.valid)) {
        emailEl.focus();
        gsap.fromTo(emailEl, { x: -6 }, { x: 6, duration: 0.08, yoyo: true, repeat: 5, ease: 'none',
          onComplete: function() { gsap.set(emailEl, { x: 0 }); } });
        return;
      }

      // -- Mock 1.5s Network Request --
      submitBtn.disabled = true;
      if (btnLabel) btnLabel.textContent = 'Sending...';

      setTimeout(function() {
        // -- Success animation --
        if (btnLabel) btnLabel.textContent = 'Redirecting to WhatsApp... ✓';
        gsap.to(submitBtn, {
          background: '#25D366',
          duration:   0.4,
          ease:      'power2.out',
        });

        // Open WhatsApp link in a new tab with pre-filled message
        const nameVal = nameEl.value.trim();
        const emailVal = emailEl.value.trim();
        const message = `Hello Fit Forge! I would like to claim my Free Day Pass.\n\nName: ${nameVal}\nEmail: ${emailVal}`;
        const encodedText = encodeURIComponent(message);
        const whatsappUrl = `https://wa.me/916351148815?text=${encodedText}`;
        window.open(whatsappUrl, '_blank');

        // Reset after 3.5s
        setTimeout(function() {
          if (btnLabel) btnLabel.textContent = origText;
          gsap.to(submitBtn, {
            background: '',
            duration:   0.4,
            ease:      'power2.out',
            onComplete: function() { submitBtn.disabled = false; },
          });
          form.reset();
        }, 3500);
      }, 1500);
    });
  }

  /* ════════════════════════════════════════════════════════
     14/15/16. GROUPED SCROLL TRIGGERS (Optimization)
     Combined About headline, Pricing pulse, and Services border
  ════════════════════════════════════════════════════════ */
  const groupedTriggers = [
    {
      selector: '.about-headline',
      start: 'top 82%',
      action: function(el) {
        gsap.from(el, { y: 28, opacity: 0, duration: 1, ease: 'power3.out' });
      }
    },
    {
      selector: '.pricing-card--featured',
      start: 'top 80%',
      action: function(el) {
        gsap.fromTo(el, 
          { boxShadow: '0 0 0 1px rgba(201,168,76,0.2)' }, 
          { boxShadow: '0 0 0 1px rgba(201,168,76,0.5), 0 0 60px rgba(201,168,76,0.15)', duration: 1.2, ease: 'power2.out', yoyo: true, repeat: 1 }
        );
      }
    },
    {
      selector: '.services-grid',
      start: 'top 80%',
      action: function(el) {
        gsap.from(el, { '--border-opacity': 0, duration: 1.2, ease: 'power2.out' });
      }
    }
  ];

  groupedTriggers.forEach(function(t) {
    const el = document.querySelector(t.selector);
    if (!el) return;
    ScrollTrigger.create({
      trigger: el,
      start: t.start,
      onEnter: function() { t.action(el); },
      once: true
    });
  });

  /* ════════════════════════════════════════════════════════
     17. SECTION TRANSITION WIPES
     Injects a dark gradient wipe div into each major section
     and animates its height from 100% to 0% on scroll entering.
  ════════════════════════════════════════════════════════ */
  var majorSections = document.querySelectorAll('section:not(.hero)');
  majorSections.forEach(function(sec) {
    // Inject wipe div
    var wipe = document.createElement('div');
    wipe.className = 'section-wipe';
    sec.appendChild(wipe);

    // Animate wipe
    gsap.to(wipe, {
      height: 0,
      ease: 'power4.inOut',
      scrollTrigger: {
        trigger: sec,
        start: 'top 85%',
        end: 'top 15%',
        scrub: 1.2,
      }
    });
  });

  /* ════════════════════════════════════════════════════════
     18. FIX FOR STUCK SCROLLING ON IMAGE LOAD
  ════════════════════════════════════════════════════════ */
  window.addEventListener('load', function() {
    ScrollTrigger.refresh();
    if (typeof lenis !== 'undefined') {
      // Force lenis to recalculate maximum scroll limit
      lenis.resize();
    }
  });

}); // end DOMContentLoaded
