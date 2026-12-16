/* Lee y escribe el invitado en la URL. Lo usan la invitación y el generador.
   ?n=Ana            una persona
   ?n=Ana&n=Luis     dos personas
   ?t=Familia López  texto libre (se trata en plural)
   sin parámetros    invitación sin nombre */
window.Invitado = (function () {
  const limpia = (s, max) => (s || '').replace(/\s+/g, ' ').trim().slice(0, max);

  // "Ana y Luis", pero "Ana e Irene"
  function une(a, b) {
    const suenaI = /^(i|hi(?!e))/i.test(b.normalize('NFD').replace(/[̀-ͯ]/g, ''));
    return a + (suenaI ? ' e ' : ' y ') + b;
  }
  function crea(nombres, texto) {
    const n = (nombres || []).map(x => limpia(x, 40)).filter(Boolean).slice(0, 2);
    const t = limpia(texto, 70);
    if (t) return { texto: t, plural: true, query: '?t=' + encodeURIComponent(t) };
    if (!n.length) return { texto: '', plural: false, query: '' };
    return {
      texto: n.length === 2 ? une(n[0], n[1]) : n[0],
      plural: n.length === 2,
      query: '?' + n.map(x => 'n=' + encodeURIComponent(x)).join('&')
    };
  }
  function lee(search) {
    const p = new URLSearchParams(search);
    return crea(p.getAll('n'), p.get('t'));
  }
  return { crea, lee };
})();
