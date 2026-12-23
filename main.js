document.addEventListener('DOMContentLoaded', function () {
  // Mobile nav toggle
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('primary-nav');
  toggle.addEventListener('click', function () {
    var open = nav.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(open));
  });

  // Product carousel
  var section = document.querySelector('.portfolio');
  var carousel = document.querySelector('.carousel');
  var cards = carousel.querySelectorAll('.card');
  var prev = document.querySelector('.carousel-btn.prev');
  var next = document.querySelector('.carousel-btn.next');
  var dotsWrap = document.querySelector('.carousel-dots');
  var motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  var stops = [];
  var dots = [];
  var frameRequested = false;

  function cardStep() {
    var card = carousel.querySelector('.card');
    return card ? card.offsetWidth + 20 : 288;
  }

  function updateButtons() {
    var max = carousel.scrollWidth - carousel.clientWidth;
    prev.disabled = carousel.scrollLeft <= 1;
    next.disabled = carousel.scrollLeft >= max - 1;
  }

  // One dot per reachable snap position; cards that can't snap to the start share the last dot.
  function buildDots() {
    var max = carousel.scrollWidth - carousel.clientWidth;
    var pad = parseFloat(window.getComputedStyle(carousel).paddingLeft) || 0;
    var titles = [];
    stops = [];
    for (var i = 0; i < cards.length; i++) {
      var pos = Math.min(Math.max(cards[i].offsetLeft - pad, 0), max);
      if (!stops.length || pos - stops[stops.length - 1] > 2) {
        stops.push(pos);
        titles.push(cards[i].querySelector('.card-title').textContent);
      }
    }

    if (stops.length !== dots.length) {
      dotsWrap.innerHTML = '';
      dots = [];
      stops.forEach(function (stop, index) {
        var dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'carousel-dot';
        dot.addEventListener('click', function () {
          carousel.scrollTo({ left: stops[index], behavior: motionQuery.matches ? 'auto' : 'smooth' });
        });
        dotsWrap.appendChild(dot);
        dots.push(dot);
      });
    }
    dots.forEach(function (dot, index) {
      dot.setAttribute('aria-label', 'Show ' + titles[index]);
    });
    dotsWrap.hidden = stops.length < 2;
  }

  function updateDots() {
    var active = 0;
    var best = Infinity;
    stops.forEach(function (stop, index) {
      var distance = Math.abs(carousel.scrollLeft - stop);
      if (distance < best) {
        best = distance;
        active = index;
      }
    });
    dots.forEach(function (dot, index) {
      if (index === active) dot.setAttribute('aria-current', 'true');
      else dot.removeAttribute('aria-current');
    });
  }

  // Cards partly outside the viewport shrink and fade; uses layout offsets so transforms don't feed back.
  function updateDepth() {
    var viewWidth = carousel.clientWidth;
    for (var i = 0; i < cards.length; i++) {
      var card = cards[i];
      if (motionQuery.matches) {
        card.style.removeProperty('--d-scale');
        card.style.removeProperty('--d-op');
        continue;
      }
      var left = card.offsetLeft - carousel.scrollLeft;
      var right = left + card.offsetWidth;
      var visible = Math.max(0, Math.min(right, viewWidth) - Math.max(left, 0));
      var ratio = Math.min(1, visible / card.offsetWidth);
      card.style.setProperty('--d-scale', (0.94 + 0.06 * ratio).toFixed(3));
      card.style.setProperty('--d-op', (0.7 + 0.3 * ratio).toFixed(3));
    }
  }

  function render() {
    frameRequested = false;
    updateButtons();
    updateDots();
    updateDepth();
  }

  function scheduleRender() {
    if (frameRequested) return;
    frameRequested = true;
    window.requestAnimationFrame(render);
  }

  prev.addEventListener('click', function () {
    carousel.scrollBy({ left: -cardStep(), behavior: motionQuery.matches ? 'auto' : 'smooth' });
  });
  next.addEventListener('click', function () {
    carousel.scrollBy({ left: cardStep(), behavior: motionQuery.matches ? 'auto' : 'smooth' });
  });

  [prev, next].forEach(function (btn) {
    btn.addEventListener('click', function () {
      btn.classList.remove('is-rippling');
      void btn.offsetWidth;
      btn.classList.add('is-rippling');
    });
    btn.addEventListener('animationend', function () {
      btn.classList.remove('is-rippling');
    });
  });

  carousel.addEventListener('scroll', scheduleRender, { passive: true });
  window.addEventListener('resize', function () {
    buildDots();
    scheduleRender();
  });
  buildDots();
  render();

  // Entrance + in-view tracking
  var inView = true;
  if ('IntersectionObserver' in window) {
    inView = false;
    section.classList.add('anim-ready');

    var enterObserver = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      section.classList.add('is-visible');
      section.classList.add('is-entering');
      enterObserver.disconnect();
      setTimeout(function () {
        section.classList.remove('is-entering');
      }, 1100);
    }, { threshold: 0.2 });
    enterObserver.observe(section);

    new IntersectionObserver(function (entries) {
      inView = entries[0].isIntersecting;
      section.classList.toggle('in-view', inView);
      syncAutoplay();
    }).observe(section);
  }

  // Autoplay: advances every 5s, pauses on hover, focus, touch, hidden tab, off-screen or reduced motion.
  var AUTOPLAY_MS = 5000;
  var autoplayTimer = null;
  var touchTimer = null;
  var hovered = false;
  var focused = false;
  var touching = false;

  function advance() {
    if (carousel.scrollLeft >= carousel.scrollWidth - carousel.clientWidth - 1) {
      carousel.scrollTo({ left: 0, behavior: 'smooth' });
    } else {
      carousel.scrollBy({ left: cardStep(), behavior: 'smooth' });
    }
  }

  function syncAutoplay() {
    var shouldRun = !motionQuery.matches && inView && !hovered && !focused && !touching && !document.hidden;
    if (shouldRun && !autoplayTimer) {
      autoplayTimer = setInterval(advance, AUTOPLAY_MS);
    } else if (!shouldRun && autoplayTimer) {
      clearInterval(autoplayTimer);
      autoplayTimer = null;
    }
  }

  section.addEventListener('pointerenter', function (e) {
    if (e.pointerType !== 'mouse') return;
    hovered = true;
    syncAutoplay();
  });
  section.addEventListener('pointerleave', function (e) {
    if (e.pointerType !== 'mouse') return;
    hovered = false;
    syncAutoplay();
  });
  section.addEventListener('focusin', function () {
    focused = true;
    syncAutoplay();
  });
  section.addEventListener('focusout', function (e) {
    if (e.relatedTarget && section.contains(e.relatedTarget)) return;
    focused = false;
    syncAutoplay();
  });
  carousel.addEventListener('touchstart', function () {
    clearTimeout(touchTimer);
    touching = true;
    syncAutoplay();
  }, { passive: true });
  function endTouch() {
    clearTimeout(touchTimer);
    touchTimer = setTimeout(function () {
      touching = false;
      syncAutoplay();
    }, AUTOPLAY_MS);
  }
  carousel.addEventListener('touchend', endTouch);
  carousel.addEventListener('touchcancel', endTouch);
  document.addEventListener('visibilitychange', syncAutoplay);

  motionQuery.addEventListener('change', function () {
    syncAutoplay();
    scheduleRender();
  });

  syncAutoplay();
});
