(function () {
  var root = document.documentElement; root.classList.add('js');
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  var mq = document.querySelector('.marquee'); if (mq) mq.innerHTML += mq.innerHTML.replace(/<li>/g, '<li aria-hidden="true">');

  // Reveal: things rise in as they arrive, siblings slightly staggered.
  var rv = [].slice.call(document.querySelectorAll('.rv'));
  rv.forEach(function (el) {
    var sib = [].slice.call(el.parentNode.children).filter(function (c) { return c.classList.contains('rv'); });
    el.style.setProperty('--d', Math.min(sib.indexOf(el), 5) * 0.07 + 's');
  });
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -8% 0px' });
  rv.forEach(function (el) { io.observe(el); });

  // The page takes the colour of the project on screen, like Folio takes your wallpaper's.
  var secs = [].slice.call(document.querySelectorAll('[data-acc]'));
  var tabs = document.querySelector('.tabs'), glide = tabs.querySelector('.glide'), links = [].slice.call(tabs.querySelectorAll('a'));
  var cur, lock = 0;
  function mark(id) {
    if (id === cur) return; cur = id;
    var on = null;
    links.forEach(function (l) { var y = l.getAttribute('href') === '#' + id; l.classList.toggle('on', y); if (y) on = l; });
    if (!on) { glide.style.opacity = 0; return; }
    glide.style.opacity = 1; glide.style.width = on.offsetWidth + 'px'; glide.style.transform = 'translateX(' + on.offsetLeft + 'px)';
  }
  function spy() {
    var mid = innerHeight * .45, act = secs[0];
    secs.forEach(function (s) { if (s.getBoundingClientRect().top <= mid) act = s; });
    document.body.style.setProperty('--acc', act.dataset.acc);
    if (Date.now() > lock) mark(act.id || null);
  }
  addEventListener('scroll', function () { requestAnimationFrame(spy); }, { passive: true });
  addEventListener('resize', function () { var c = cur; cur = undefined; mark(c); });
  links.concat([].slice.call(document.querySelectorAll('a[href^="#"]:not(.tabs a)'))).forEach(function (l) {
    l.addEventListener('click', function (e) {
      // Read the address at click time: a link that was '#' at load (the Ko-fi button) may point elsewhere now.
      var href = l.getAttribute('href') || '';
      if (href.charAt(0) !== '#' || href.length < 2) return;
      var id = href.slice(1), t = id === 'top' ? null : document.getElementById(id);
      e.preventDefault();
      if (links.indexOf(l) >= 0) { mark(id); lock = Date.now() + 1200; }
      scrollTo({ top: t ? t.getBoundingClientRect().top + scrollY - 70 : 0, behavior: calm ? 'auto' : 'smooth' });
    });
  });
  spy();

  // Videos play only while on screen.
  var vio = new IntersectionObserver(function (es) {
    es.forEach(function (e) { var v = e.target; if (e.isIntersecting && !calm) { v.preload = 'auto'; v.play().catch(function () {}); } else v.pause(); });
  }, { threshold: .25 });
  document.querySelectorAll('video').forEach(function (v) { vio.observe(v); });

  // Folio's film switcher: cross-fade to the picked feature.
  var vid = document.getElementById('folioVid'), fb = [].slice.call(document.querySelectorAll('.films button'));
  fb.forEach(function (b) {
    b.addEventListener('click', function () {
      if (b.getAttribute('aria-selected') === 'true') return;
      fb.forEach(function (x) { x.setAttribute('aria-selected', x === b); });
      vid.classList.add('swap');
      setTimeout(function () {
        vid.poster = b.dataset.poster; vid.src = b.dataset.src;
        vid.play().catch(function () {});
        vid.classList.remove('swap');
      }, 320);
    });
  });

  // Support: Ko-fi first (most visitors aren't in Syria), ShamCash second. Put the Ko-fi page URL here when it exists.
  var KOFI_URL = 'https://ko-fi.com/sammynashed';
  var tk = document.getElementById('tabKofi'), ts = document.getElementById('tabSham');
  var pk = document.getElementById('payKofi'), ps = document.getElementById('paySham'), qr = document.getElementById('shamQr');
  function pay(sham) { tk.setAttribute('aria-selected', !sham); ts.setAttribute('aria-selected', sham); pk.hidden = sham; ps.hidden = !sham; qr.hidden = !sham; }
  tk.addEventListener('click', function () { pay(false); }); ts.addEventListener('click', function () { pay(true); });
  document.getElementById('toSham').addEventListener('click', function () { pay(true); ts.focus(); });
  if (KOFI_URL) { var kb = document.getElementById('kofiBtn'); kb.href = KOFI_URL; kb.hidden = false; document.getElementById('kofiSoon').hidden = true; }
  document.getElementById('copySham').addEventListener('click', function (e) {
    var b = e.currentTarget, a = document.getElementById('shamAddr').textContent.trim();
    var done = function () { b.textContent = 'Copied'; setTimeout(function () { b.textContent = 'Copy address'; }, 1600); };
    if (navigator.clipboard) navigator.clipboard.writeText(a).then(done, done); else done();
  });

  // RATL card: a recitation waveform, drawn once.
  var g = document.querySelector('.ratl-art g');
  if (g) {
    var n = 60, html = '';
    for (var i = 0; i < n; i++) {
      var h = 10 + Math.abs(Math.sin(i * .55) * Math.cos(i * .13)) * 90 + (i % 7) * 2;
      html += '<rect x="' + (i * 4) + '" y="' + (60 - h / 2) + '" width="2.4" height="' + h + '" rx="1.2"><animate attributeName="height" values="' + h + ';' + (h * .45) + ';' + h + '" dur="' + (1.4 + (i % 5) * .2) + 's" repeatCount="indefinite"/><animate attributeName="y" values="' + (60 - h / 2) + ';' + (60 - h * .225) + ';' + (60 - h / 2) + '" dur="' + (1.4 + (i % 5) * .2) + 's" repeatCount="indefinite"/></rect>';
    }
    if (!calm) g.innerHTML = html; else g.innerHTML = html.replace(/<animate[^>]*\/>/g, '');
  }
})();
