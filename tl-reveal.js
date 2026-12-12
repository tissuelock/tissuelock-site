/* Scroll-in effects that don't belong to the page template:
   - About photos wipe up as they scroll into view (staggered by data-delay, ms)
   - Technology photo plays the Tissuelock reveal when it scrolls into view (hover still works)
   - Team page: the line under each person loads in as the grid scrolls into view
   The page runtime can re-apply an element's attributes after first paint (e.g. when a visitor
   lands directly on /about), so state is remembered on the element itself and restored on rescan. */
(function () {
  'use strict';
  var hasIO = 'IntersectionObserver' in window;
  function mark(el, attr) { el['__tl_' + attr] = true; el.setAttribute(attr, ''); }
  function restore(el, attr) { if (el['__tl_' + attr] && !el.hasAttribute(attr)) el.setAttribute(attr, ''); }

  // About photos: watch each tile's parent, because a fully clipped tile never registers as visible.
  function showGroup(group) {
    group.querySelectorAll('[data-photo-reveal]').forEach(function (el) {
      var d = parseInt(el.getAttribute('data-delay') || '0', 10) * 1.6;
      setTimeout(function () { mark(el, 'data-in'); }, d);
    });
  }
  var photoIO = hasIO ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { showGroup(e.target); photoIO.unobserve(e.target); } });
  }, { threshold: 0.15, rootMargin: '0px 0px -6% 0px' }) : null;

  // Technology photo reveal: on when mostly in view, reset when it leaves so it replays.
  var semIO = hasIO ? new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (e.intersectionRatio >= 0.55) mark(e.target, 'data-sem-on');
      else if (e.intersectionRatio < 0.15) { e.target['__tl_data-sem-on'] = false; e.target.removeAttribute('data-sem-on'); }
    });
  }, { threshold: [0, 0.15, 0.55] }) : null;

  // Team cards: the line loads once.
  var teamIO = hasIO ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { mark(e.target, 'data-in'); teamIO.unobserve(e.target); } });
  }, { threshold: 0.25 }) : null;

  function scan() {
    document.querySelectorAll('[data-photo-reveal]').forEach(function (el) {
      restore(el, 'data-in');
      var g = el.parentElement;
      if (!g || g.__tlWatched) return;
      g.__tlWatched = true;
      if (photoIO) photoIO.observe(g); else showGroup(g);
    });
    document.querySelectorAll('[data-sem]').forEach(function (el) {
      restore(el, 'data-sem-on');
      if (el.__tlWatched || !semIO) return;
      el.__tlWatched = true;
      semIO.observe(el);
    });
    document.querySelectorAll('[data-team-card]').forEach(function (el) {
      restore(el, 'data-in');
      if (el.__tlWatched) return;
      el.__tlWatched = true;
      if (teamIO) teamIO.observe(el); else mark(el, 'data-in');
    });
  }

  if (document.readyState !== 'loading') scan(); else document.addEventListener('DOMContentLoaded', scan);
  new MutationObserver(scan).observe(document.documentElement, { childList: true, subtree: true });
  // Catch attribute resets during the first seconds after load.
  var n = 0, t = setInterval(function () { scan(); if (++n > 30) clearInterval(t); }, 400);
  window.addEventListener('scroll', function () { if (!scan.q) { scan.q = true; requestAnimationFrame(function () { scan.q = false; scan(); }); } }, { passive: true });
})();
