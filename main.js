document.addEventListener('DOMContentLoaded', function () {
  // Mobile nav toggle
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('primary-nav');
  toggle.addEventListener('click', function () {
    var open = nav.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(open));
  });

  // Product carousel
  var carousel = document.querySelector('.carousel');
  var prev = document.querySelector('.carousel-btn.prev');
  var next = document.querySelector('.carousel-btn.next');

  function cardStep() {
    var card = carousel.querySelector('.card');
    return card ? card.offsetWidth + 20 : 288;
  }

  function updateButtons() {
    var max = carousel.scrollWidth - carousel.clientWidth;
    prev.disabled = carousel.scrollLeft <= 1;
    next.disabled = carousel.scrollLeft >= max - 1;
  }

  prev.addEventListener('click', function () {
    carousel.scrollBy({ left: -cardStep(), behavior: 'smooth' });
  });
  next.addEventListener('click', function () {
    carousel.scrollBy({ left: cardStep(), behavior: 'smooth' });
  });

  carousel.addEventListener('scroll', updateButtons, { passive: true });
  window.addEventListener('resize', updateButtons);
  updateButtons();
});
