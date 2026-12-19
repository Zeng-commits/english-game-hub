// 英语游戏馆 · 首页交互：导航状态、滚动显现、导航高亮
(function () {
  'use strict';

  var nav = document.getElementById('siteNav');
  if (nav) {
    var onScroll = function () {
      nav.classList.toggle('is-scrolled', (window.scrollY || window.pageYOffset || 0) > 8);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  var reveals = Array.prototype.slice.call(document.querySelectorAll('[data-reveal]'));
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (reduceMotion || !('IntersectionObserver' in window)) {
    reveals.forEach(function (el) { el.classList.add('in'); });
  } else {
    var revealObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          revealObs.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.08 });
    reveals.forEach(function (el) { revealObs.observe(el); });

    // 兜底：加载完成后，视口内的内容立即显示（避免任何未触发的情况）
    window.addEventListener('load', function () {
      reveals.forEach(function (el) {
        var rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight && rect.bottom > 0) el.classList.add('in');
      });
    });
  }

  // 导航当前所在区块高亮
  var spyLinks = Array.prototype.slice.call(document.querySelectorAll('.nav-links a[data-spy]'));
  var sections = spyLinks.map(function (a) {
    return document.getElementById(a.getAttribute('data-spy'));
  }).filter(Boolean);

  if ('IntersectionObserver' in window && sections.length) {
    var setCurrent = function (id) {
      spyLinks.forEach(function (a) {
        a.classList.toggle('is-current', a.getAttribute('data-spy') === id);
      });
    };
    var spyObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) setCurrent(entry.target.id);
      });
    }, { rootMargin: '-40% 0px -55% 0px', threshold: 0 });
    sections.forEach(function (s) { spyObs.observe(s); });
  }
})();
