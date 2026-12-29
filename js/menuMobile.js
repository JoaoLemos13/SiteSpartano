// assets/js/menu-mobile.js
(function () {
  function initMobileMenu() {
    const toggle = document.querySelector('.mobile-menu-toggle');
    const nav = document.querySelector('.nav');

    // Se a página não tiver esse header, não quebra nada
    if (!toggle || !nav) return;

    let isOpen = false;

    function setOpen(next) {
      isOpen = next;
      nav.classList.toggle('active', isOpen);
      toggle.classList.toggle('active', isOpen);

      // anima as 3 barras (opcional)
      const spans = toggle.querySelectorAll('span');
      if (spans.length >= 3) {
        if (isOpen) {
          spans[0].style.transform = 'rotate(45deg) translate(5px, 5px)';
          spans[1].style.opacity = '0';
          spans[2].style.transform = 'rotate(-45deg) translate(7px, -6px)';
        } else {
          spans[0].style.transform = 'none';
          spans[1].style.opacity = '1';
          spans[2].style.transform = 'none';
        }
      }
    }

    toggle.addEventListener('click', (e) => {
      e.preventDefault();
      setOpen(!isOpen);
    });

    // Fecha ao clicar em um link do menu
    nav.querySelectorAll('a').forEach((a) => {
      a.addEventListener('click', () => setOpen(false));
    });

    // Fecha ao clicar fora
    document.addEventListener('click', (e) => {
      if (!isOpen) return;
      if (!nav.contains(e.target) && !toggle.contains(e.target)) setOpen(false);
    });

    // Fecha ao redimensionar para desktop (opcional)
    window.addEventListener('resize', () => {
      if (window.innerWidth > 768) setOpen(false);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initMobileMenu);
  } else {
    initMobileMenu();
  }
})();


/* ============================================================
   Interações da UI: header no scroll, reveal, acordeão, vitrine
   ============================================================ */
(function () {
  function init() {
    /* --- Header condensa ao rolar --- */
    var header = document.querySelector('.header');
    if (header) {
      var onScroll = function () {
        header.classList.toggle('is-scrolled', window.scrollY > 24);
      };
      onScroll();
      window.addEventListener('scroll', onScroll, { passive: true });
    }

    /* --- Reveal ao entrar na viewport --- */
    var revealEls = document.querySelectorAll('[data-reveal]');
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || !('IntersectionObserver' in window)) {
      revealEls.forEach(function (el) { el.classList.add('is-visible'); });
    } else {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
      revealEls.forEach(function (el) { io.observe(el); });
    }

    /* --- Acordeão (políticas) --- */
    var accHeads = document.querySelectorAll('.acc-head');
    accHeads.forEach(function (head) {
      head.addEventListener('click', function () {
        var item = head.closest('.acc-item');
        var body = item.querySelector('.acc-body');
        var isOpen = item.classList.contains('open');

        if (isOpen) {
          item.classList.remove('open');
          body.style.maxHeight = null;
        } else {
          item.classList.add('open');
          body.style.maxHeight = body.scrollHeight + 'px';
        }
      });
    });
    // reajusta altura ao redimensionar (item aberto)
    window.addEventListener('resize', function () {
      document.querySelectorAll('.acc-item.open .acc-body').forEach(function (body) {
        body.style.maxHeight = body.scrollHeight + 'px';
      });
    });

    /* --- Hero scrollytelling: carrossel de produtos por scroll (desktop) --- */
    initHeroScroll();
    /* --- Hero swipe: carrossel arrastável (mobile) --- */
    initHeroSwipe();
  }

  function initHeroScroll() {
    var section = document.getElementById('heroScroll');
    if (!section) return;

    var copy = document.getElementById('heroCopy');
    var products = document.getElementById('heroProducts');
    var glow = products ? products.querySelector('.hp-glow') : null;
    var hps = products ? Array.prototype.slice.call(products.querySelectorAll('.hp')) : [];
    // camadas de ângulo e container de cada produto (cache)
    var layers = hps.map(function (hp) {
      return Array.prototype.slice.call(hp.querySelectorAll('.hp-img'));
    });
    var medias = hps.map(function (hp) { return hp.querySelector('.hp-media'); });
    var rail = document.getElementById('heroRail');
    var dots = rail ? Array.prototype.slice.call(rail.querySelectorAll('button')) : [];
    var hint = document.getElementById('heroHint');
    var persist = document.getElementById('heroPersistCta');

    if (!hps.length) return;

    // Respeita reduced-motion: layout estático empilhado, sem animação de scroll
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      section.classList.add('hero-static');
      return;
    }

    var N = hps.length;
    var bS = 0.17, bE = 0.95;
    var step = (bE - bS) / N;
    var centers = [];
    for (var i = 0; i < N; i++) centers.push(bS + (bE - bS) * ((i + 0.5) / N));

    var targetP = 0, curP = 0, running = false;

    function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
    function smooth(t) { return t * t * (3 - 2 * t); }
    function isMobile() { return window.innerWidth <= 980; }

    function render() {
      if (isMobile()) return; // mobile: layout estático via CSS
      // Texto some conforme o produto entra
      var cA = smooth(clamp(1 - (curP - 0.03) / 0.13, 0, 1));
      copy.style.opacity = cA;
      copy.style.transform = 'translateY(' + (-(1 - cA) * 42) + 'px) scale(' + (0.98 + cA * 0.02) + ')';
      copy.style.pointerEvents = cA < 0.1 ? 'none' : '';
      if (hint) hint.style.opacity = cA;

      var prodPhase = clamp((curP - 0.12) / 0.08, 0, 1);
      if (glow) glow.style.opacity = 0.92 * prodPhase;
      if (rail) rail.style.opacity = prodPhase;
      if (persist) persist.classList.toggle('is-on', curP > 0.16);

      var active = 0, bestd = 9;
      for (var i = 0; i < N; i++) {
        var cp = curP;
        // mantém o último produto como estado de descanso até o fim do scroll
        if (i === N - 1 && cp > centers[i]) cp = centers[i];
        var d = (cp - centers[i]) / step;        // ~[-0.5, 0.5] dentro do slot
        var ad = Math.abs(d);
        // platô: produto fica 100% opaco por quase todo o slot; só funde na borda
        var a = smooth(clamp((0.60 - ad) / 0.20, 0, 1));
        var hp = hps[i];
        hp.style.opacity = a;
        hp.style.transform = 'translateY(' + (d * -72) + 'px) scale(' + (0.86 + a * 0.14) + ')';
        hp.style.zIndex = Math.round(a * 10);
        if (medias[i]) medias[i].style.setProperty('--ry', clamp(d * 26, -16, 16) + 'deg');

        // Apenas a imagem base de cada produto (sem troca de ângulos no scroll)
        var L = layers[i];
        for (var k = 0; k < L.length; k++) {
          L[k].style.opacity = L[k].classList.contains('base') ? a : 0;
        }
        if (ad < bestd) { bestd = ad; active = i; }
      }
      for (var j = 0; j < dots.length; j++) dots[j].classList.toggle('is-active', j === active);
    }

    function tick() {
      curP += (targetP - curP) * 0.12;
      if (Math.abs(targetP - curP) < 0.0004) { curP = targetP; running = false; }
      render();
      if (running) requestAnimationFrame(tick);
    }
    function start() { if (!running) { running = true; requestAnimationFrame(tick); } }

    function computeTarget() {
      if (isMobile()) return; // mobile usa layout estático (CSS)
      var rect = section.getBoundingClientRect();
      var dist = section.offsetHeight - window.innerHeight;
      targetP = dist > 0 ? clamp(-rect.top / dist, 0, 1) : 0;
      start();
    }

    dots.forEach(function (d, i) {
      d.addEventListener('click', function () {
        if (isMobile()) return; // no mobile quem trata é o initHeroSwipe
        var dist = section.offsetHeight - window.innerHeight;
        // posiciona onde aparece a imagem 1 (ângulo 0) daquele produto
        var cp = centers[i] - 0.36 * step;
        window.scrollTo({ top: Math.round(section.offsetTop + cp * dist), behavior: 'smooth' });
      });
    });

    window.addEventListener('scroll', computeTarget, { passive: true });
    window.addEventListener('resize', computeTarget);
    computeTarget();
    render();
  }

  function initHeroSwipe() {
    var products = document.getElementById('heroProducts');
    if (!products) return;
    var hps = Array.prototype.slice.call(products.querySelectorAll('.hp'));
    var labels = hps.map(function (hp) { return hp.querySelector('.hp-label'); });
    var rail = document.getElementById('heroRail');
    var dots = rail ? Array.prototype.slice.call(rail.querySelectorAll('button')) : [];
    var prevBtn = document.getElementById('hpPrev');
    var nextBtn = document.getElementById('hpNext');
    if (!hps.length) return;
    // reduced-motion usa o fallback estático (CSS)
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    var N = hps.length;
    var pos = 0, idx = 0;
    var W = 0, slideW = 0, gap = 0;
    var dragging = false, startX = 0, startY = 0, startPos = 0, axis = null;
    var raf = null, applied = false;

    function mobile() { return window.innerWidth <= 980; }
    function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

    function measure() {
      W = products.clientWidth || products.offsetWidth;
      slideW = W * 0.82;
      gap = slideW * 0.92;      // < slideW => vizinhos aparecem (peek) nas bordas
    }

    function render() {
      for (var i = 0; i < N; i++) {
        var d = i - pos, ad = Math.abs(d);
        var x = (W - slideW) / 2 + d * gap;
        var sc = clamp(1 - ad * 0.16, 0.72, 1);
        var op = clamp(1 - ad * 0.62, 0, 1);
        var hp = hps[i];
        hp.style.width = slideW + 'px';
        hp.style.transform = 'translateX(' + x + 'px) scale(' + sc + ')';
        hp.style.opacity = op;
        hp.style.zIndex = Math.round(100 - ad * 10);
        // rótulo some mais rápido que a imagem (só o produto central mostra texto)
        if (labels[i]) labels[i].style.opacity = clamp(1 - ad * 1.9, 0, 1);
      }
      var act = Math.round(clamp(pos, 0, N - 1));
      for (var j = 0; j < dots.length; j++) dots[j].classList.toggle('is-active', j === act);
      if (prevBtn) prevBtn.hidden = act <= 0;
      if (nextBtn) nextBtn.hidden = act >= N - 1;
    }

    function clearInline() {
      // width e opacity do rótulo atrapalham o desktop; o resto o desktop sobrescreve
      hps.forEach(function (hp) { hp.style.width = ''; });
      labels.forEach(function (l) { if (l) l.style.opacity = ''; });
      if (prevBtn) prevBtn.hidden = false;
      if (nextBtn) nextBtn.hidden = false;
      applied = false;
    }

    function animateTo(target) {
      if (raf) cancelAnimationFrame(raf);
      (function step() {
        pos += (target - pos) * 0.2;
        if (Math.abs(target - pos) < 0.001) { pos = target; idx = target; render(); raf = null; return; }
        render();
        raf = requestAnimationFrame(step);
      })();
    }

    products.addEventListener('touchstart', function (e) {
      if (!mobile()) return;
      dragging = true; axis = null;
      startX = e.touches[0].clientX; startY = e.touches[0].clientY; startPos = pos;
      if (raf) { cancelAnimationFrame(raf); raf = null; }
    }, { passive: true });

    products.addEventListener('touchmove', function (e) {
      if (!dragging || !mobile()) return;
      var dx = e.touches[0].clientX - startX, dy = e.touches[0].clientY - startY;
      if (axis === null) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;   // movimento ainda pequeno: não decide
        axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      }
      if (axis !== 'x') return;            // gesto vertical => rolagem normal da página
      pos = clamp(startPos - dx / gap, -0.32, N - 1 + 0.32);
      render();
    }, { passive: true });

    function end() {
      if (!dragging) return;
      dragging = false;
      if (axis === 'x') { idx = Math.round(clamp(pos, 0, N - 1)); animateTo(idx); }
    }
    products.addEventListener('touchend', end);
    products.addEventListener('touchcancel', end);

    dots.forEach(function (dot, i) {
      dot.addEventListener('click', function () { if (mobile()) { idx = i; animateTo(i); } });
    });

    function go(delta) {
      if (!mobile()) return;
      idx = clamp(Math.round(pos) + delta, 0, N - 1);
      animateTo(idx);
    }
    if (prevBtn) prevBtn.addEventListener('click', function () { go(-1); });
    if (nextBtn) nextBtn.addEventListener('click', function () { go(1); });

    function activate() {
      if (!mobile()) { if (applied) clearInline(); return; }
      measure();
      idx = clamp(Math.round(pos), 0, N - 1); pos = idx;
      applied = true;
      render();
    }

    window.addEventListener('resize', function () {
      if (mobile()) { measure(); applied = true; render(); }
      else if (applied) { clearInline(); }
    });

    activate();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();


// assets/js/catalogo.js
document.addEventListener('DOMContentLoaded', function() {
  
  // Adiciona evento de toggle em TODOS os botões "Adicionar" automaticamente
  const addButtons = document.querySelectorAll('.product-actions .btn-primary');
  
  addButtons.forEach(button => {
    button.addEventListener('click', function(e) {
      e.preventDefault(); // impede o link por padrão
      
      const card = this.closest('.product-card');
      const listMkt = card.querySelector('.listMkt');
      const allLists = document.querySelectorAll('.listMkt.active');
      
      // Fecha outras listas abertas
      allLists.forEach(otherList => {
        if (otherList !== listMkt) {
          otherList.classList.remove('active');
          const otherBtn = otherList.closest('.product-card').querySelector('.btn-primary');
          if (otherBtn) otherBtn.innerHTML = 'Comprar';
        }
      });
      
      // Toggle da lista atual
      if (listMkt) {
        listMkt.classList.toggle('active');
        
        if (listMkt.classList.contains('active')) {
          this.innerHTML = 'Fechar';
        } else {
          this.innerHTML = 'Comprar';
        }
      }
      
      // Mantém a funcionalidade do href (vai para cotacao.html#itens)
     //// setTimeout(() => {
   //     window.location.href = this.getAttribute('href');
    //  }, 200); // delay curto para ver a animação
    });
  });
});
