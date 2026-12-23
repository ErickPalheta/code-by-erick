(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = matchMedia('(prefers-reduced-motion: reduce)');
  var mouse = matchMedia('(hover: hover) and (pointer: fine)').matches;
  var paused = reduce.matches;
  var scenes = [];

  /* Cada cena só roda enquanto está visível e com as animações ligadas. */
  function scene(el, draw) {
    var s = { visible: false, raf: 0 };
    function frame(t) {
      s.raf = 0;
      draw(t);
      s.sync();
    }
    s.sync = function () {
      var run = s.visible && !paused && !document.hidden;
      if (run && !s.raf) s.raf = requestAnimationFrame(frame);
      if (!run && s.raf) { cancelAnimationFrame(s.raf); s.raf = 0; }
    };
    new IntersectionObserver(function (e) { s.visible = e[e.length - 1].isIntersecting; s.sync(); }).observe(el);
    scenes.push(s);
    return s;
  }

  function syncAll() { scenes.forEach(function (s) { s.sync(); }); }
  document.addEventListener('visibilitychange', syncAll);

  /* ---------- Botão de pausar ---------- */
  function initMotionButton() {
    var b = $('#motion');
    if (!b) return;
    function paint() {
      var label = paused ? 'Retomar animações' : 'Pausar animações';
      b.setAttribute('aria-pressed', paused);
      b.setAttribute('aria-label', label);
      b.title = label;
    }
    b.addEventListener('click', function () { paused = !paused; paint(); syncAll(); });
    reduce.addEventListener('change', function () { paused = reduce.matches; paint(); syncAll(); });
    paint();
  }

  /* ---------- Partículas: Debian, Tux e prompt ---------- */
  function initParticles() {
    var cv = $('#particles');
    if (!cv || !window.SHAPES) return;
    var ctx = cv.getContext('2d');
    var RED = [168, 0, 48], INK = [23, 33, 38];
    var N = innerWidth < 760 ? 1300 : 2600;
    var W, H, cx, cy, size, shape = 0, changed = 0, color = RED.slice();
    var ptr = { x: -9999, y: -9999 };

    function sample(paint) {
      var S = 240, c = document.createElement('canvas');
      c.width = c.height = S;
      var g = c.getContext('2d', { willReadFrequently: true });
      paint(g, S);
      var d = g.getImageData(0, 0, S, S).data, pts = [], out = [];
      for (var i = 0; i < S * S; i++) if (d[i * 4 + 3] > 128) pts.push(i);
      for (var k = 0; k < N; k++) {
        var p = pts[Math.floor((k + Math.random()) / N * pts.length)];
        out.push([(p % S + Math.random()) / S - .5, (Math.floor(p / S) + Math.random()) / S - .5]);
      }
      return out;
    }
    function icon(d) {
      return function (g, S) { g.scale(S / 24, S / 24); g.fill(new Path2D(d)); };
    }
    var shapes = [
      { pts: sample(icon(SHAPES.debian)), color: RED },
      { pts: sample(icon(SHAPES.tux)), color: INK },
      { pts: sample(function (g, S) {
        g.lineWidth = S * .11; g.lineCap = g.lineJoin = 'round';
        g.beginPath();
        g.moveTo(S * .14, S * .26); g.lineTo(S * .4, S * .5); g.lineTo(S * .14, S * .74);
        g.moveTo(S * .5, S * .76); g.lineTo(S * .86, S * .76);
        g.stroke();
      }), color: RED }
    ];
    var dots = shapes[0].pts.map(function () {
      return { x: 0, y: 0, vx: 0, vy: 0, r: .8 + Math.random() * 1.1, k: .012 + Math.random() * .022, f: Math.random() * 6.28 };
    });

    function resize() {
      var dpr = Math.min(devicePixelRatio || 1, 2);
      W = cv.clientWidth; H = cv.clientHeight;
      cv.width = W * dpr; cv.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (W < 760) { size = Math.min(W * .74, H * .4); cx = W * .56; cy = 84 + size / 2; }
      else { size = Math.min(W * .4, H * .7); cx = W * .75; cy = H * .46; }
    }
    function render() {
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = 'rgb(' + color.map(Math.round).join(',') + ')';
      ctx.beginPath();
      dots.forEach(function (d) { ctx.moveTo(d.x + d.r, d.y); ctx.arc(d.x, d.y, d.r, 0, 6.2832); });
      ctx.fill();
    }
    function settle() {
      dots.forEach(function (d, i) {
        var p = shapes[shape].pts[i];
        d.x = cx + p[0] * size; d.y = cy + p[1] * size; d.vx = d.vy = 0;
      });
      color = shapes[shape].color.slice();
      render();
    }
    function draw(t) {
      if (!changed) changed = t;
      if (t - changed > 6500) { shape = (shape + 1) % shapes.length; changed = t; }
      var s = shapes[shape];
      for (var c = 0; c < 3; c++) color[c] += (s.color[c] - color[c]) * .04;
      dots.forEach(function (d, i) {
        var p = s.pts[i];
        var tx = cx + p[0] * size + Math.sin(t / 1100 + d.f) * 1.6;
        var ty = cy + p[1] * size + Math.cos(t / 1300 + d.f) * 1.6;
        d.vx += (tx - d.x) * d.k; d.vy += (ty - d.y) * d.k;
        var dx = d.x - ptr.x, dy = d.y - ptr.y, q = dx * dx + dy * dy;
        if (q < 12000) { var f = (1 - q / 12000) * 2.6 / (Math.sqrt(q) + 1); d.vx += dx * f; d.vy += dy * f; }
        d.vx *= .84; d.vy *= .84; d.x += d.vx; d.y += d.vy;
      });
      render();
    }

    resize();
    settle();
    if (!paused) dots.forEach(function (d) { d.x = Math.random() * W; d.y = Math.random() * H; });
    var w = innerWidth;
    addEventListener('resize', function () {
      if (innerWidth === w && !mouse) return; // barra de endereço do celular
      w = innerWidth; resize(); settle();
    });
    if (mouse) {
      cv.parentNode.addEventListener('pointermove', function (e) {
        var r = cv.getBoundingClientRect(); ptr.x = e.clientX - r.left; ptr.y = e.clientY - r.top;
      });
      cv.parentNode.addEventListener('pointerleave', function () { ptr.x = ptr.y = -9999; });
    }
    scene(cv, draw);
  }

  /* ---------- Mapa da stack ---------- */
  function initMap() {
    var map = $('#map');
    if (!map) return;
    var svg = $('.wires', map), NS = 'http://www.w3.org/2000/svg';
    var W, H, held = null, ptr = { x: -9999, y: -9999 }, byId = {};
    map.classList.add('live');

    var nodes = $$('li', map).map(function (el, i) {
      var n = { el: el, x: 0, y: 0, vx: 0, vy: 0, i: i, to: el.dataset.to, id: el.dataset.id };
      if (n.id) byId[n.id] = n;
      return n;
    });
    var links = nodes.filter(function (n) { return n.to; }).map(function (n, i) {
      var path = svg.appendChild(document.createElementNS(NS, 'path'));
      var l = { a: byId[n.to], b: n, path: path, dot: null, at: (i * .37) % 1 };
      if (i % 3 === 0) { l.dot = svg.appendChild(document.createElementNS(NS, 'circle')); l.dot.setAttribute('r', 3.5); }
      return l;
    });

    function measure() {
      W = map.clientWidth; H = map.clientHeight;
      nodes.forEach(function (n) {
        var p = n.el.dataset[innerWidth <= 760 ? 'm' : 'd'].split(',');
        n.w = n.el.offsetWidth; n.h = n.el.offsetHeight;
        n.ax = Math.max(n.w / 2, Math.min(W - n.w / 2, W * p[0] / 100));
        n.ay = H * p[1] / 100;
      });
    }
    function place() {
      nodes.forEach(function (n) {
        n.el.style.transform = 'translate(' + (n.x - n.w / 2) + 'px,' + (n.y - n.h / 2) + 'px)';
      });
      links.forEach(function (l) {
        var a = l.a, b = l.b;
        var mx = (a.x + b.x) / 2 + (b.y - a.y) * .13, my = (a.y + b.y) / 2 - (b.x - a.x) * .13;
        // a linha termina antes do logo
        var dx = mx - b.x, dy = my - b.y, q = Math.hypot(dx, dy) || 1;
        var gap = Math.min(q, 6 + Math.min(b.w / 2 / (Math.abs(dx / q) || .001), b.h / 2 / (Math.abs(dy / q) || .001)));
        var ex = b.x + dx / q * gap, ey = b.y + dy / q * gap;
        l.path.setAttribute('d', 'M' + a.x + ' ' + a.y + 'Q' + mx + ' ' + my + ' ' + ex + ' ' + ey);
        if (l.dot) {
          var t = l.at, u = 1 - t;
          l.dot.setAttribute('cx', u * u * a.x + 2 * u * t * mx + t * t * ex);
          l.dot.setAttribute('cy', u * u * a.y + 2 * u * t * my + t * t * ey);
        }
      });
    }
    function settle() {
      measure();
      nodes.forEach(function (n) { n.x = n.ax; n.y = n.ay; n.vx = n.vy = 0; });
      place();
    }
    function draw(t) {
      nodes.forEach(function (n) {
        if (n === held) return;
        n.vx += (n.ax + Math.sin(t / 1700 + n.i * 1.7) * 7 - n.x) * .02;
        n.vy += (n.ay + Math.cos(t / 2100 + n.i * 2.3) * 7 - n.y) * .02;
        n.vx *= .88; n.vy *= .88; n.x += n.vx; n.y += n.vy;
      });
      if (held) {
        // os vizinhos acompanham o logo arrastado
        links.forEach(function (l) {
          var o = l.a === held ? l.b : l.b === held ? l.a : null;
          if (o) { o.vx += (held.x - held.ax) * .006; o.vy += (held.y - held.ay) * .006; }
        });
      }
      links.forEach(function (l) { l.at = (l.at + .0035) % 1; });
      place();
    }
    function focus(n) {
      map.classList.toggle('focus', !!n);
      nodes.forEach(function (m) { m.el.classList.toggle('on', m === n); });
      links.forEach(function (l) {
        var on = !!n && (l.a === n || l.b === n);
        l.path.classList.toggle('on', on);
        if (on) { l.a.el.classList.add('on'); l.b.el.classList.add('on'); }
      });
    }

    if (mouse) {
      nodes.forEach(function (n) {
        n.el.addEventListener('pointerenter', function () { if (!held) focus(n); });
        n.el.addEventListener('pointerleave', function () { if (!held) focus(null); });
        n.el.addEventListener('pointerdown', function (e) {
          if (e.button) return;
          e.preventDefault();
          held = n; n.el.setPointerCapture(e.pointerId);
          ptr.x = e.clientX - n.x; ptr.y = e.clientY - n.y;
        });
        n.el.addEventListener('pointermove', function (e) {
          if (held !== n) return;
          n.x = Math.max(0, Math.min(W, e.clientX - ptr.x));
          n.y = Math.max(0, Math.min(H, e.clientY - ptr.y));
          n.vx = n.vy = 0;
          if (paused) place();
        });
        n.el.addEventListener('lostpointercapture', function () { held = null; focus(null); });
      });
    }
    settle();
    addEventListener('resize', settle);
    addEventListener('load', settle);
    if (document.fonts) document.fonts.ready.then(settle);
    scene(map, draw);
  }

  /* ---------- Terminal ---------- */
  var DEBIAN = [
    '       _,met$$$$$gg.',
    '    ,g$$$$$$$$$$$$$$$P.',
    '  ,g$$P"     """Y$$.".',
    " ,$$P'              `$$$.",
    "',$$P       ,ggs.     `$$b:",
    "`d$$'     ,$P\"'   .    $$$",
    " $$P      d$'     ,    $$P",
    " $$:      $$.   -    ,d$$'",
    " $$;      Y$b._   _,d$P'",
    " Y$$.    `.`\"Y$$$$P\"'",
    ' `$$b      "-.__',
    '  `Y$$',
    '   `Y$$.',
    '     `$$b.',
    '       `Y$$b.',
    '          `"Y$b._',
    '              `"""'
  ].join('\n');

  function initTerminal() {
    var term = $('#term');
    if (!term) return;
    var out = $('#out'), form = $('#prompt'), input = $('#cmd'), past = [], at = 0, typing = 0;

    function el(tag, text, cls) {
      var e = document.createElement(tag);
      if (text) e.textContent = text;
      if (cls) e.className = cls;
      return e;
    }
    function link(text, href) {
      var a = el('a', text); a.href = href;
      if (/^http/.test(href)) { a.target = '_blank'; a.rel = 'noopener'; }
      return a;
    }
    function print() {
      var d = el('div');
      Array.prototype.forEach.call(arguments, function (x) { d.append(x); });
      out.append(d);
    }
    var commands = {
      ajuda: function () {
        print('neofetch   resumo do perfil\nwhoami     quem é o Erick\nstack      tecnologias por área\nprojetos   o que já foi publicado\ncontato    e-mail e redes\nclear      limpa a tela');
      },
      whoami: function () {
        print('Erick Palheta, analista de TI pleno.\nServidores Linux, redes, cloud e desenvolvimento de software.');
      },
      neofetch: function () {
        var box = el('div', '', 'fetch'), pre = el('pre', DEBIAN), dl = el('dl');
        pre.setAttribute('aria-hidden', 'true');
        [['cargo', 'Analista de TI pleno'], ['sistemas', 'Debian, Ubuntu Server'], ['virtual', 'Proxmox, Docker'], ['monitora', 'Zabbix, Grafana'], ['cloud', 'AWS'],
          ['código', 'Java, Python'], ['backend', 'Spring Boot, APIs REST'], ['bancos', 'MySQL, PostgreSQL']].forEach(function (r) {
          dl.append(el('dt', r[0]), el('dd', r[1]));
        });
        box.append(pre, dl); out.append(box);
      },
      stack: function () {
        print('infra/     Linux, Debian, Ubuntu, Proxmox, Docker, Zabbix, Grafana\nredes/     redes de computadores, AWS\nsoftware/  Java, Spring Boot, Python, APIs REST, estruturas de dados e algoritmos\nbancos/    MySQL, PostgreSQL');
      },
      projetos: function () {
        print(link('Elite Pet Company', 'https://elitepetcompany.com.br/'), '\nE-commerce em WordPress');
        print(link('Gerador de QR Code', 'https://github.com/ErickPalheta/qrcode-generator'), '\nJava, Spring Boot e Docker');
      },
      contato: function () {
        print(link('erick.palhetadp@gmail.com', 'mailto:erick.palhetadp@gmail.com'));
        print(link('linkedin.com/in/dev-erickpalheta', 'https://www.linkedin.com/in/dev-erickpalheta/'));
        print(link('github.com/ErickPalheta', 'https://github.com/ErickPalheta'));
      },
      clear: function () { out.textContent = ''; }
    };
    var alias = { help: 'ajuda', ls: 'stack', 'ls stack': 'stack', fastfetch: 'neofetch', limpar: 'clear', contact: 'contato' };

    function echo(text) {
      var d = el('div', '', 'echo'), t = el('span', text);
      d.append(el('span', 'erick@debian', 'ps'), ':~$ ', t);
      out.append(d);
      return t;
    }
    function exec(raw) {
      var c = raw.trim().toLowerCase();
      c = Object.prototype.hasOwnProperty.call(alias, c) ? alias[c] : c;
      if (Object.prototype.hasOwnProperty.call(commands, c)) commands[c]();
      else if (/^sudo\b/.test(c)) print('visitante não está no arquivo sudoers. Este incidente será reportado.');
      else if (/^rm\b/.test(c)) print('rm: permissão negada. O Tux está de olho.');
      else if (c) print('bash: ' + raw.trim() + ': comando não encontrado. Digite ajuda.');
      out.scrollTop = out.scrollHeight;
      if (window.gsap && !paused) gsap.fromTo('.tux-body', { y: 0 }, { y: -12, duration: .16, repeat: 1, yoyo: true, ease: 'power2.out', overwrite: true });
    }
    function run(raw) {
      clearTimeout(typing);
      echo(raw); exec(raw);
      if (raw.trim()) past.push(raw);
      at = past.length;
    }

    form.addEventListener('submit', function (e) { e.preventDefault(); run(input.value); input.value = ''; });
    input.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
      e.preventDefault();
      at = Math.max(0, Math.min(past.length, at + (e.key === 'ArrowUp' ? -1 : 1)));
      input.value = past[at] || '';
    });
    $$('[data-cmd]', term).forEach(function (b) { b.addEventListener('click', function () { run(b.dataset.cmd); }); });
    out.addEventListener('click', function (e) {
      if (mouse && !e.target.closest('a') && !String(getSelection())) input.focus({ preventScroll: true });
    });

    // digita o primeiro comando quando o terminal aparece
    var io = new IntersectionObserver(function (e) {
      if (!e[0].isIntersecting) return;
      io.disconnect();
      if (out.childNodes.length) return;
      if (paused) return run('neofetch');
      var t = echo(''), word = 'neofetch', i = 0;
      (function key() {
        if (!t.isConnected) return;
        t.textContent = word.slice(0, ++i);
        typing = setTimeout(i < word.length ? key : function () { exec(word); }, i < word.length ? 75 : 260);
      })();
    }, { threshold: .35 });
    io.observe(out);
  }

  /* ---------- Tux acompanha o cursor ---------- */
  function initTux() {
    var tux = $('#tux');
    if (!tux || !mouse) return;
    var eyes = $('.pupils', tux);
    addEventListener('pointermove', function (e) {
      if (paused) return;
      var r = tux.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      var dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height * .26), q = Math.hypot(dx, dy) || 1;
      var m = Math.min(1, q / 160);
      eyes.setAttribute('transform', 'translate(' + dx / q * 6 * m + ' ' + dy / q * 8 * m + ')');
    }, { passive: true });
  }

  /* ---------- Entradas e rolagem ---------- */
  function initScroll() {
    if (!window.gsap || !window.ScrollTrigger) return;
    gsap.registerPlugin(ScrollTrigger);
    gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', function () {
      if ($('.hero')) {
        gsap.from('.hero h1 span', { yPercent: 40, opacity: 0, duration: 1.1, stagger: .12, ease: 'expo.out' });
        gsap.from('.role, .lead', { y: 20, opacity: 0, duration: .9, delay: .35, stagger: .1, ease: 'power3.out' });
      }
      $$('.say').forEach(function (p) {
        gsap.fromTo($$('.w, .in', p), { opacity: .22 }, { opacity: 1, stagger: .1, ease: 'none', scrollTrigger: { trigger: p, start: 'top 88%', end: 'bottom 62%', scrub: .4 } });
      });
      $$('.project').forEach(function (p, i) {
        gsap.from($('h3', p), { xPercent: i % 2 ? 14 : -14, ease: 'none', scrollTrigger: { trigger: p, start: 'top bottom', end: 'top 45%', scrub: .6 } });
      });
      ScrollTrigger.refresh();
    });
  }
  function splitWords() {
    $$('.say').forEach(function (p) {
      Array.prototype.slice.call(p.childNodes).forEach(function (n) {
        if (n.nodeType === 1) { if (n.tagName === 'B') n.classList.add('w'); return; }
        var f = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(function (s) {
          if (!s.trim()) return f.append(s);
          var w = document.createElement('span'); w.className = 'w'; w.textContent = s; f.append(w);
        });
        n.replaceWith(f);
      });
    });
  }
  function initNav() {
    var links = $$('.top nav a[href^="#"]');
    if (!links.length) return;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var a = $('.top nav a[href="#' + e.target.id + '"]');
        if (e.isIntersecting) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      });
    }, { rootMargin: '-45% 0px -54% 0px' });
    links.forEach(function (a) { io.observe($(a.getAttribute('href'))); });
  }

  initMotionButton();
  initParticles();
  initMap();
  initTerminal();
  initTux();
  splitWords();
  initScroll();
  initNav();
})();
