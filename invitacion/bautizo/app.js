(function () {
  'use strict';
  const D = window.BAUTIZO, yo = Invitado.lee(location.search);
  const $ = id => document.getElementById(id), cuerpo = document.body;
  const di = (uno, varios) => yo.plural ? varios : uno;

  /* ---------- Textos según el invitado ---------- */
  const para = document.querySelector('[data-invitado]'), n = yo.texto.length;
  para.textContent = yo.texto ? yo.texto + ',' : '';
  para.style.setProperty('--talla', n > 40 ? '6.6vw' : n > 22 ? '8vw' : n > 12 ? '9.6vw' : '12vw');
  if (yo.texto) $('abrir').setAttribute('aria-label', yo.texto + ', abre la invitación');

  const carta = [
    (yo.texto ? yo.texto + ', todavía' : 'Todavía') + ' no digo muchas palabras. Por eso miro tanto.',
    'Ese día me van a mojar la cabeza con agua bendita, y quiero abrir los ojos y ' + di('encontrarte', 'encontrarlos') + ' ahí.'
  ];
  const palabras = [];
  carta.forEach((linea, k) => {
    const p = document.createElement('p');
    const suyas = k === 0 && yo.texto ? yo.texto.split(' ').length : 0;
    linea.split(' ').forEach((w, i) => {
      const s = document.createElement('span');
      s.textContent = w;
      if (i < suyas) s.className = 'quien';
      p.append(s, ' '); palabras.push(s);
    });
    $('carta').append(p);
  });

  $('pregunta').textContent = di('¿Vienes?', '¿Vienen?');
  $('confirmar').textContent = di('Sí, ahí estaré', 'Sí, ahí estaremos');
  $('direccion').textContent = D.direccion;
  $('mapa').href = D.mapa;
  $('iglesia').textContent = D.iglesia.nombre;
  $('iglesiaDir').textContent = D.iglesia.direccion;
  $('iglesiaMapa').href = D.iglesia.mapa;

  const msg = `¡Hola! ${di('Confirmo', 'Confirmamos')} que ${di('voy', 'vamos')} al bautizo de ${D.nombre} el domingo 27 de diciembre.${yo.texto ? '\n' + yo.texto : ''}`;
  $('confirmar').href = 'https://wa.me/' + D.whatsapp + '?text=' + encodeURIComponent(msg);

  /* ---------- Fecha ---------- */
  const [aa, mm, dd] = D.fecha.split('-').map(Number);
  function cuenta() {
    const h = new Date();
    const dias = Math.round((Date.UTC(aa, mm - 1, dd) - Date.UTC(h.getFullYear(), h.getMonth(), h.getDate())) / 864e5);
    const ver = di('verte', 'verlos');
    const [a, b] =
      dias > 1 ? [`Faltan ${dias} días`, `y ya quiero ${ver}.`] :
      dias === 1 ? ['¡Es mañana!', `Ya casi voy a ${ver}.`] :
      dias === 0 ? ['¡Es hoy!', di('Te estoy esperando.', 'Los estoy esperando.')] :
      ['Gracias', 'por ser parte de mi bautizo.'];
    $('cuenta').textContent = a; $('nota').textContent = b;
  }
  cuenta();

  const dia = D.fecha.replace(/-/g, '');
  let fechas = dia + '/' + new Date(Date.UTC(aa, mm - 1, dd + 1)).toISOString().slice(0, 10).replace(/-/g, '');
  if (D.hora) {
    const [hh, mi] = D.hora.split(':').map(Number), z = x => String(x).padStart(2, '0');
    $('hora').hidden = false;
    $('hora').textContent = D.horaTexto;
    fechas = `${dia}T${z(hh)}${z(mi)}00/${dia}T${z(Math.min(hh + 5, 23))}${z(mi)}00`;
  }
  const ios = /iP(hone|ad|od)/.test(navigator.userAgent);
  $('calendario').href = ios ? 'bautizo-miranda.ics' :
    'https://calendar.google.com/calendar/render?action=TEMPLATE&ctz=America/Mexico_City&text=' + encodeURIComponent('Bautizo de ' + D.nombre) +
    '&dates=' + fechas + '&location=' + encodeURIComponent(D.iglesia.nombre + ', ' + D.iglesia.direccion) +
    '&details=' + encodeURIComponent(`Después de la misa, la fiesta es en ${D.lugar}: ${D.direccion}`);

  /* ---------- Escenas ----------
     pie: altura de la foto (0 a 1) que debe quedar justo sobre la línea de agua. */
  const fotos = [
    { src: 'img/miranda-1.webp', asp: 746 / 1600, cx: .52, pie: .575 },
    { src: 'img/miranda-2.webp', asp: 747 / 1600, cx: .5, pie: .52 },
    { src: 'img/terraza.webp', asp: 1200 / 2133, cx: .5, pie: .69, llena: true },
    { src: 'img/miranda-3.webp', asp: 719 / 1540, cx: .47, pie: .56 }
  ];
  const escenas = [...document.querySelectorAll('section')].map(el => {
    const nivel = +el.dataset.nivel, foto = +el.dataset.foto;
    el.style.setProperty('--nivel', nivel);
    return { el, nivel, foto, dentro: el.firstElementChild, top: 0, alto: 0, o: -1 };
  });
  const letras = [...$('titulo').children];
  letras.forEach((l, i) => l.style.setProperty('--i', i));

  const agua = window.Agua($('agua'), fotos);
  const S = () => agua ? agua.S : innerHeight;
  let centros = [];
  function coloca() {
    escenas.forEach(e => { e.top = e.el.offsetTop; e.alto = e.el.offsetHeight; });
    // Antes de abrir solo se lee "Mira", centrada; al abrir se completa "Miranda".
    const t = $('titulo'), mueve = (t.offsetWidth - (letras[4].offsetLeft - letras[0].offsetLeft)) / 2;
    t.style.setProperty('--mira', mueve + 'px');
    const extra = t.offsetLeft + (cuerpo.classList.contains('cerrada') ? mueve : 0);
    const dentro = letras[0].offsetParent === t ? extra : extra - t.offsetLeft;
    centros = letras.map(l => dentro + l.offsetLeft + l.offsetWidth / 2);
  }
  coloca();
  new ResizeObserver(coloca).observe($('titulo'));
  let ancho = innerWidth, alto = innerHeight;
  addEventListener('resize', () => {
    // La barra del navegador móvil cambia el alto al deslizar; eso no es un cambio de tamaño.
    if (innerWidth === ancho && Math.abs(innerHeight - alto) < 130) return;
    ancho = innerWidth; alto = innerHeight;
    if (agua) agua.mide();
    coloca();
  });

  const suave = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const lleno = $('lleno');
  let yPrevio = 0, fase = 'portada', caida = 0;

  function recorre(dt, t) {
    const y = Math.max(0, scrollY), vh = S(), E = agua && agua.est;
    let i = escenas.length - 1;
    while (i > 0 && y < escenas[i].top) i--;
    const a = escenas[i], b = escenas[i + 1];
    const k = b ? Math.max(0, Math.min(1, (y - (a.top + a.alto - vh)) / vh)) : 0;

    if (E && fase === 'abierta') {
      let nivel = a.nivel, quien = a;
      if (b) {
        nivel += (b.nivel - a.nivel) * suave(k);
        // Entre dos fotos el agua sube, cambia la foto sin que se vea, y vuelve a bajar.
        if (a.foto !== b.foto && a.nivel < 1 && b.nivel < 1) nivel += Math.pow(Math.sin(Math.PI * k), .8) * 1.15;
        if (k > .5) quien = b;
      }
      E.meta = nivel; E.foto = quien.foto;
      const vis = escenas.find(e => e.foto === quien.foto && e.nivel < 1);
      E.base = vis.nivel;
      const av = (y - vis.top) / Math.max(1, vis.alto - vh);
      E.zoom = 1.09 - .07 * Math.max(-1, Math.min(1.2, av));
      const v = (y - yPrevio) / Math.max(dt, .008);
      if (Math.abs(v) > 60 && !agua.quieto) agua.empuja(Math.random() * agua.W, Math.max(-1, Math.min(1, v / 2600)) * 1.3, agua.W * .22);
    }
    yPrevio = y;

    escenas.forEach((e, j) => {
      const o = j === i ? 1 - suave((k - .12) / .5) : j === i + 1 ? suave((k - .45) / .5) : 0;
      if (e.o !== o) { e.o = o; e.dentro.style.opacity = o; e.dentro.style.visibility = o ? 'visible' : 'hidden'; }
    });

    const c = escenas[1], pc = (y - c.top + vh * .35) / (c.alto - vh * .9);
    palabras.forEach((s, j) => s.classList.toggle('ya', pc * palabras.length > j));

    const f = escenas[2];
    if (f.o) {
      const pf = suave((y - f.top + vh * .3) / (f.alto - vh * .95));
      lleno.style.backgroundPosition = `${((t || 0) * 46 % 320).toFixed(1)}px ${(lleno.offsetHeight * (.9 - pf * .86)).toFixed(1)}px`;
    }
    if (agua && escenas[0].o) letras.forEach((l, j) => {
      const x = centros[j], g = (agua.altura(x + 14) - agua.altura(x - 14)) / 28;
      l.style.transform = `translate3d(0,${agua.altura(x).toFixed(2)}px,0) rotate(${(Math.atan(g) * .7).toFixed(4)}rad)`;
    });
  }

  /* ---------- Sonido: la canción de cuna de Brahms, en caja de música ---------- */
  let ctx, sala, eco, callado = false, turno, paso = 0, sig = 0;
  // [nota MIDI, duración en corcheas]
  const CUNA = [[76,1],[76,1],[79,3],[76,1],[76,2],[79,4],[76,1],[79,1],[84,2],[83,3],[81,1],[81,2],[79,2],[74,1],[76,1],[77,2],[74,2],[74,1],[76,1],[77,4],[74,1],[77,1],[83,1],[81,1],[79,2],[83,2],[84,4],[72,1],[72,1],[84,4],[81,1],[77,1],[79,4],[76,1],[72,1],[77,2],[79,2],[81,2],[79,4],[72,1],[72,1],[84,4],[81,1],[77,1],[79,4],[76,1],[72,1],[77,2],[76,2],[74,2],[72,6]];
  function audio() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (ctx || !AC) return;
    ctx = new AC();
    sala = ctx.createGain(); sala.gain.value = .5; sala.connect(ctx.destination);
    eco = ctx.createDelay(1); eco.delayTime.value = .31;
    const vuelta = ctx.createGain(), filtro = ctx.createBiquadFilter();
    vuelta.gain.value = .34; filtro.type = 'lowpass'; filtro.frequency.value = 1900;
    eco.connect(filtro); filtro.connect(vuelta); vuelta.connect(eco); vuelta.connect(sala);
  }
  function nota(midi, cuando, vol) {
    const f = 440 * Math.pow(2, (midi - 69) / 12);
    [[1, 1, 1.9], [2.76, .22, .5], [5.4, .07, .22]].forEach(([m, g, d]) => {
      const o = ctx.createOscillator(), a = ctx.createGain();
      o.frequency.value = f * m;
      a.gain.setValueAtTime(0, cuando);
      a.gain.linearRampToValueAtTime(vol * g, cuando + .004);
      a.gain.exponentialRampToValueAtTime(.0001, cuando + d);
      o.connect(a); a.connect(sala); a.connect(eco); o.start(cuando); o.stop(cuando + d + .05);
    });
  }
  function plop(vol, tono) {
    if (!ctx || callado) return;
    const t = ctx.currentTime, o = ctx.createOscillator(), a = ctx.createGain();
    o.frequency.setValueAtTime(tono, t); o.frequency.exponentialRampToValueAtTime(tono * 2.6, t + .09);
    a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(vol, t + .006); a.gain.exponentialRampToValueAtTime(.0001, t + .2);
    o.connect(a); a.connect(sala); a.connect(eco); o.start(t); o.stop(t + .25);
  }
  function cuna() {
    // Agenda solo las notas próximas, para poder callar al instante.
    while (sig < ctx.currentTime + .6) {
      const [m, d] = CUNA[paso], cuando = Math.max(sig, ctx.currentTime);
      nota(m - 2, cuando, .13);
      if (d > 2) nota(m - 14, cuando, .06);
      sig += d * .36;
      if (++paso === CUNA.length) { paso = 0; sig += 3; }
    }
    turno = setTimeout(cuna, 200);
  }
  function suena(si) {
    if (!ctx) return;
    clearTimeout(turno);
    if (si) { ctx.resume(); sig = ctx.currentTime + .1; cuna(); } else ctx.suspend();
  }
  $('sonido').addEventListener('click', () => {
    callado = !callado;
    $('sonido').textContent = callado ? 'Activar sonido' : 'Silenciar';
    suena(!callado);
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) cuenta();
    if (!callado && fase === 'abierta') suena(!document.hidden);
  });

  /* ---------- Abrir ---------- */
  function abierta() {
    fase = 'abierta';
    cuerpo.classList.remove('cerrada');
    $('abrir').classList.add('fuera');
    scrollTo(0, 0);
    coloca();
    if (agua) [1, 2, 3].forEach(agua.carga);
    setTimeout(() => { if (!callado && !document.hidden) suena(true); }, 1400);
  }
  $('abrir').addEventListener('click', () => {
    if (fase !== 'portada') return;
    try { audio(); if (ctx) ctx.resume(); } catch (e) { ctx = null; }
    $('abrir').classList.add('tocada');
    if (!agua || agua.quieto) {
      if (agua) { agua.est.gota = null; agua.est.ver = 1; }
      return abierta();
    }
    fase = 'cae';
  });

  function portada(dt, t) {
    const E = agua.est, vh = S(), r = Math.min(agua.W * .185, vh * .098);
    if (fase === 'portada') {
      E.gota = { x: agua.W / 2 + Math.sin(t * .9) * 2, y: vh * .425 + Math.sin(t * 1.3) * 5, r: r * (1 + Math.sin(t * 2.1) * .012), h: 1.62 + Math.sin(t * 1.7) * .05 };
    } else if (fase === 'cae') {
      caida += vh * 2.6 * dt; E.gota.y += caida * dt; E.gota.h = Math.min(2.1, E.gota.h + dt * 1.5);
      if (E.gota.y > agua.linea() - r * .2) {
        E.gota = null;
        agua.empuja(agua.W / 2, 10, agua.W * .09);
        agua.onda(agua.W / 2, agua.linea() + 34, 1.1, 34);
        agua.salpica(agua.W / 2, 12);
        plop(.5, 210); setTimeout(() => plop(.25, 420), 130);
        fase = 'impacto'; caida = 0;
      }
    } else if (fase === 'impacto') {
      caida += dt;
      if (caida > .42) { fase = 'inunda'; E.meta = 1.5; E.ritmo = 3.4; }
    } else if (fase === 'inunda' && E.nivel > 1.3) {
      E.ver = 1; E.ritmo = 1.7;
      abierta();
      setTimeout(() => { E.ritmo = 9; }, 2600);
    }
  }

  /* ---------- Tocar el agua ---------- */
  let ultimo = 0;
  function toca(x, y, inicio) {
    if (!agua || agua.quieto || fase !== 'abierta') return;
    const bajo = y > agua.linea() + agua.altura(x);
    if (bajo) agua.onda(x, y, inicio ? .9 : .28, inicio ? 24 : 15);
    else if (inicio) agua.suelta(x, y, 8);
    if (inicio && performance.now() - ultimo > 120) { ultimo = performance.now(); plop(.16, 260 + (1 - y / S()) * 420); }
  }
  addEventListener('pointerdown', e => toca(e.clientX, e.clientY, true), { passive: true });
  addEventListener('pointermove', e => toca(e.clientX, e.clientY, false), { passive: true });

  // El agua se ladea con el teléfono, donde no haga falta pedir permiso.
  if (agua && window.DeviceOrientationEvent && !DeviceOrientationEvent.requestPermission)
    addEventListener('deviceorientation', e => {
      if (e.gamma != null) agua.est.inclina = -Math.max(-28, Math.min(28, e.gamma)) / 28 * agua.W * .09;
    });

  /* ---------- Arranque ---------- */
  if (agua) {
    agua.carga(0);
    agua.cada((dt, t) => { portada(dt, t); recorre(dt, t); });
    agua.arranca();
  } else {
    cuerpo.classList.add('singl');
    document.querySelector('.toca').textContent = 'Toca para abrir';
    escenas.forEach(e => {
      if (e.nivel < 1) { e.el.dataset.img = ''; e.el.style.setProperty('--img', `url(${fotos[e.foto].src})`); }
    });
    (function bucle(ms) { recorre(.016, ms / 1000); requestAnimationFrame(bucle); })(0);
  }
})();
