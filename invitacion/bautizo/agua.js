/* El agua: un solo lienzo detrás de toda la invitación.
   - Superficie (1D): columnas con resortes; salpica, se mece y sostiene las letras.
   - Ondas (2D): rejilla que se calcula en CPU y refracta la foto bajo el agua.
   - El shader dibuja foto, línea de agua, luz en el fondo, la gota y las salpicaduras. */
window.Agua = function (canvas, fotos) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;

  const VS = `#version 300 es
  void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}`;

  const FS = `#version 300 es
  precision highp float;
  out vec4 o;
  uniform vec2 R;            // lienzo en px css
  uniform float E,T,Y,V,F,S; // escala, tiempo, linea de agua, foto visible, bordes difusos, alto util
  uniform vec4 P;            // foto: x,y,w,h en px
  uniform vec4 G;            // gota: x,y,radio,estiron
  uniform vec4 Q[12];        // salpicaduras
  uniform int NQ;
  uniform sampler2D A,N,U;
  const vec3 NIEBLA=vec3(.905,.957,.943), CLARA=vec3(.80,.918,.895), HONDA=vec3(.53,.765,.742), TINTA=vec3(.04,.23,.235);

  float surf(float x){
    float f=clamp(x/R.x,0.,1.)*95.; int i=int(f);
    return mix(texelFetch(U,ivec2(i,0),0).r,texelFetch(U,ivec2(min(i+1,95),0),0).r,smoothstep(0.,1.,fract(f)));
  }
  vec3 niebla(vec2 p){return mix(NIEBLA,vec3(.83,.925,.905),smoothstep(0.,1.,p.y/S));}
  vec3 foto(vec2 p){
    vec2 u=(p-P.xy)/P.zw;
    vec3 c=texture(A,u).rgb;
    float g=dot(c,vec3(.3,.59,.11));
    c=mix(vec3(g),c,.9);
    c=mix(c,c*c*(3.-2.*c),.18)+vec3(.0,.012,.012);
    if(F>.5){float b=smoothstep(0.,.2,u.x)*smoothstep(1.,.8,u.x);c=mix(niebla(p),c,b);}
    return mix(niebla(p),c,V);
  }
  float causticas(vec2 p,float t){
    p=mod(p*6.28318,6.28318)-250.; vec2 i=p; float c=1.;
    for(int n=0;n<4;n++){
      float k=t*(1.-3.5/float(n+1));
      i=p+vec2(cos(k-i.x)+sin(k+i.y),sin(k-i.y)+cos(k+i.x));
      c+=1./length(vec2(p.x*.005/sin(i.x+k),p.y*.005/cos(i.y+k)));
    }
    c=1.17-pow(c/4.,1.4);
    return min(pow(abs(c),8.),1.4);
  }
  float lagrima(vec2 p,float h){      // capsula desigual con la punta afinada
    p.x=abs(p.x)*(1.+.55*smoothstep(.35,h,p.y));
    float b=.97/h,a=sqrt(max(1.-b*b,.0)),k=dot(p,vec2(-b,a));
    if(k<0.)return length(p)-1.;
    if(k>a*h)return length(p-vec2(0.,h))-.03;
    return dot(p,vec2(a,b))-1.;
  }
  void main(){
    vec2 p=vec2(gl_FragCoord.x,R.y*E-gl_FragCoord.y)/E;
    float px=1./E, s=surf(p.x), d=p.y-(Y+s), dn=d/S;
    vec3 col=foto(p);

    // cara posterior de la superficie: una lamina fina que da volumen
    float atras=p.y-(Y+surf(R.x-p.x)*.55-S*.013-sin(p.x*.012+T*.7)*2.);
    col=mix(col,mix(col,vec3(.93,.985,.975),.62),smoothstep(-px,px,atras));

    if(d>-2.*px){
      vec4 n=texture(N,p/R);
      vec2 m=n.xy*26.;
      m+=vec2(sin(p.y*.035+T*1.1)+sin(p.y*.013-T*.8+p.x*.01),cos(p.x*.028+T*.9))*3.2;
      m*=smoothstep(0.,.05,dn);
      vec2 q=p+m;
      vec3 w=vec3(foto(q+m*.18).r,foto(q).g,foto(q-m*.18).b);
      float f=1.-exp(-(.5+max(dn,0.)*9.));
      vec3 tono=mix(CLARA,HONDA,smoothstep(0.,1.9,dn));
      float c=causticas(q/S*1.25+vec2(0.,T*.006),T*.42+3.);
      float rayo=sin(p.x*.011+dn*1.5+T*.21)*sin(p.x*.023-dn*2.+T*.13);
      w=mix(w,tono,f);
      w+=c*.34*smoothstep(.0,.12,dn)*mix(1.,.6,smoothstep(0.,1.8,dn));
      w+=rayo*.028*smoothstep(0.,.3,dn);
      w+=clamp(n.z*.5+(n.x-n.y)*.9,-.14,.26);
      w=mix(w,HONDA*.82,.5*exp(-max(d,0.)/(S*.007)));            // sombra bajo el menisco
      w=mix(w,vec3(1.),.92*(1.-smoothstep(1.,2.6,d)));           // filo de luz
      col=mix(col,w,smoothstep(-px,px,d));
    }

    // gota con su retrato dentro
    if(G.z>0.){
      vec2 q=(p-G.xy)/G.z; q.y=-q.y;
      float a=lagrima(q,G.w),aa=px/G.z;
      col+=.045*exp(-max(a,0.)*5.);
      if(a<aa){
        float e=clamp(-a,0.,1.),borde=1.-smoothstep(0.,.42,e);
        vec2 u=vec2(.575,.415)+vec2(q.x,-q.y*.466)*(.375+.16*borde*borde);
        vec3 c=texture(A,u).rgb;
        c=mix(c,mix(HONDA,TINTA,.25),borde*borde*.72);
        c+=vec3(.9,1.,.98)*pow(borde,2.)*smoothstep(.1,-.95,q.y+q.x*.25)*.42;
        c=mix(c,HONDA*.8,(1.-smoothstep(0.,.07,e))*.55);
        c=mix(c,CLARA,smoothstep(.75,1.35,q.y)*.75);
        c+=smoothstep(.17,.06,length((q-vec2(-.46,.42))*vec2(1.,.62)))*.9;
        c+=smoothstep(.06,.02,length(q-vec2(-.6,.12)))*.7;
        col=mix(c,col,smoothstep(-aa,aa,a));
      }
    }
    for(int i=0;i<NQ;i++){
      vec4 k=Q[i]; vec2 q=(p-k.xy)/k.z; q.y*=k.w; float a=length(q);
      if(a<1.){
        vec3 c=mix(foto(k.xy+vec2(-q.x,-q.y)*k.z*3.),CLARA,.35);
        c=mix(c,HONDA*.75,smoothstep(.45,1.,a)*.65)+smoothstep(.35,.1,length(q+vec2(.35,.4)));
        col=mix(c,col,smoothstep(1.-1.5*px/k.z,1.,a));
      }
    }
    col+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)*.012;
    o=vec4(col,1.);
  }`;

  function shader(tipo, codigo) {
    const h = gl.createShader(tipo); gl.shaderSource(h, codigo); gl.compileShader(h);
    if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(h));
    return h;
  }
  let u = {}, texN, texU, texs = [];
  const imgs = [], listas = [];

  function tex(filtro, borde) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filtro);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filtro);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, borde);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, borde);
    return t;
  }
  function sube(i) {
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texs[i]);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, imgs[i]);
    listas[i] = true;
  }
  function prepara() {
    const pr = gl.createProgram();
    gl.attachShader(pr, shader(gl.VERTEX_SHADER, VS));
    gl.attachShader(pr, shader(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(pr); gl.useProgram(pr);
    u = {};
    for (const k of ['R', 'E', 'T', 'Y', 'V', 'F', 'S', 'P', 'G', 'Q', 'NQ', 'A', 'N', 'U']) u[k] = gl.getUniformLocation(pr, k);
    gl.uniform1i(u.A, 0); gl.uniform1i(u.N, 1); gl.uniform1i(u.U, 2);
    gl.bindVertexArray(gl.createVertexArray());
    texN = tex(gl.LINEAR, gl.CLAMP_TO_EDGE);
    texU = tex(gl.NEAREST, gl.CLAMP_TO_EDGE);
    texs = fotos.map(() => {
      const t = tex(gl.LINEAR, gl.MIRRORED_REPEAT);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([214, 233, 228]));
      return t;
    });
    fotos.forEach((_, i) => { if (listas[i]) sube(i); });
  }
  try { prepara(); } catch (e) { console.error(e); return null; }

  function carga(i) {
    if (imgs[i]) return;
    const im = imgs[i] = new Image();
    im.onload = () => sube(i);
    im.onerror = () => { imgs[i] = null; };
    im.src = fotos[i].src;
  }

  /* ---------- Medidas ---------- */
  const sonda = document.getElementById('svh');
  let W, H, S, E, calidad = 1, sx, sy, h0, h1, datos;
  function mide() {
    W = canvas.clientWidth; H = canvas.clientHeight; S = sonda.offsetHeight || H;
    E = Math.min(devicePixelRatio || 1, 1.75) * calidad;
    canvas.width = Math.round(W * E); canvas.height = Math.round(H * E);
    gl.viewport(0, 0, canvas.width, canvas.height);
    const celda = Math.max(W, H) / 190;
    sx = Math.ceil(W / celda); sy = Math.ceil(H / celda);
    h0 = new Float32Array(sx * sy); h1 = new Float32Array(sx * sy); datos = new Float32Array(sx * sy * 4);
  }

  /* ---------- Superficie ---------- */
  const N = 96, alt = new Float32Array(N), vel = new Float32Array(N), sup = new Float32Array(N);
  const est = { nivel: .41, meta: .41, ritmo: 9, ver: 0, foto: 0, zoom: 1, base: .41, gota: null, inclina: 0 };
  let incl = 0, inclV = 0, t = 0;

  function pasoSuperficie() {
    for (let i = 0; i < N; i++) {
      const a = alt[i ? i - 1 : 0], b = alt[i < N - 1 ? i + 1 : N - 1];
      vel[i] += (a + b - 2 * alt[i]) * .24 - alt[i] * .006;
      vel[i] *= .978;
    }
    for (let i = 0; i < N; i++) alt[i] += vel[i];
    inclV += (est.inclina - incl) * .02; inclV *= .94; incl += inclV;
  }
  function pasoOndas() {
    for (let y = 1; y < sy - 1; y++) for (let x = 1, i = y * sx + 1; x < sx - 1; x++, i++)
      h0[i] = ((h1[i - 1] + h1[i + 1] + h1[i - sx] + h1[i + sx]) * .5 - h0[i]) * .982;
    const q = h0; h0 = h1; h1 = q;
  }
  function calculaDatos() {
    for (let y = 1; y < sy - 1; y++) for (let x = 1, i = y * sx + 1; x < sx - 1; x++, i++) {
      const k = i * 4;
      datos[k] = h1[i - 1] - h1[i + 1]; datos[k + 1] = h1[i - sx] - h1[i + sx]; datos[k + 2] = h1[i];
    }
    const g = quieto ? 0 : 1;
    for (let i = 0; i < N; i++) {
      const x = i / (N - 1) * W;
      sup[i] = alt[i] + g * (Math.sin(x * .014 + t * 1.15) * 3.2 + Math.sin(x * .031 - t * 1.7) * 1.5) + incl * (i / (N - 1) - .5);
    }
  }
  function altura(x) {
    const f = Math.max(0, Math.min(.9999, x / W)) * (N - 1), i = f | 0;
    return sup[i] + (sup[i + 1] - sup[i]) * (f - i);
  }
  const linea = () => (1 - est.nivel) * S;

  function empuja(x, fuerza, ancho) {
    const c = x / W * (N - 1), a = ancho / W * (N - 1);
    for (let i = 0; i < N; i++) { const z = (i - c) / a; vel[i] += fuerza * Math.exp(-z * z); }
  }
  function onda(x, y, fuerza, radio) {
    const cx = x / W * sx, cy = y / H * sy, r = radio / W * sx;
    for (let j = Math.max(1, cy - r | 0); j < Math.min(sy - 1, cy + r + 1); j++)
      for (let i = Math.max(1, cx - r | 0); i < Math.min(sx - 1, cx + r + 1); i++) {
        const q = Math.hypot(i - cx, j - cy) / r;
        if (q < 1) h1[j * sx + i] += fuerza * (Math.cos(q * Math.PI) + 1) * .5;
      }
  }

  /* ---------- Gotas sueltas ---------- */
  let gotas = [];
  const qbuf = new Float32Array(48);
  function suelta(x, y, r, vx, vy) { if (gotas.length < 12) gotas.push({ x, y, r, vx: vx || 0, vy: vy || 0, e: 0 }); }
  function salpica(x, n) {
    for (let i = 0; i < n; i++) {
      const a = (i + .5) / n * 2 - 1;
      suelta(x + a * 26, linea() - 6, 3 + Math.random() * 6, a * 150 + (Math.random() - .5) * 60, -S * (.55 + Math.random() * .5) * (1 - Math.abs(a) * .35));
    }
  }
  function pasoGotas(dt) {
    const g = S * 2.1;
    gotas = gotas.filter(q => {
      q.vy += g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.e += dt;
      if (q.y > linea() + altura(q.x) && q.vy > 0) {
        empuja(q.x, q.r * .28, 16); onda(q.x, q.y + 8, q.r * .07, 16);
        return false;
      }
      return q.e < 3;
    });
  }

  /* ---------- Cuadro ---------- */
  function marco() {
    const f = fotos[est.foto], ancha = W / H > .8 && !f.llena;
    let h = ancha ? H * 1.3 : Math.max(H, W / f.asp), w = h * f.asp;
    w *= est.zoom; h *= est.zoom;
    const x = ancha ? W / 2 - w * f.cx : Math.min(0, Math.max(W - w, W / 2 - w * f.cx));
    const y = Math.min(0, (1 - est.base) * S - f.pie * h);
    return [x, y, w, h, ancha ? 1 : 0];
  }
  let previo = 0, acum = 0, lentos = 0, cuadros = 0;
  const antes = [];
  function cuadro(ms) {
    requestAnimationFrame(cuadro);
    const real = (ms - previo) / 1000, dt = Math.max(0, Math.min(real, .05)); previo = ms;
    if (gl.isContextLost()) return;
    // Si el teléfono no alcanza, baja la resolución del lienzo, no la fluidez.
    if (real < .2 && ++cuadros > 30) {
      if (real > .026) lentos++;
      if (cuadros > 90) { if (lentos > 35 && calidad > .55) { calidad *= .8; mide(); } cuadros = lentos = 0; }
    }
    t += quieto ? 0 : dt; acum += dt;
    antes.forEach(fn => fn(dt, t));
    est.nivel += (est.meta - est.nivel) * (quieto ? 1 : 1 - Math.exp(-dt * est.ritmo));
    while (acum >= 1 / 60) { if (!quieto) { pasoSuperficie(); pasoOndas(); } acum -= 1 / 60; }
    pasoGotas(dt);
    calculaDatos();

    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texN);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, sx, sy, 0, gl.RGBA, gl.FLOAT, datos);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, texU);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, N, 1, 0, gl.RED, gl.FLOAT, sup);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texs[est.foto]);
    const m = marco(), g = est.gota;
    gl.uniform2f(u.R, W, canvas.height / E); gl.uniform1f(u.E, E); gl.uniform1f(u.T, t);
    gl.uniform1f(u.Y, linea()); gl.uniform1f(u.V, est.ver); gl.uniform1f(u.F, m[4]); gl.uniform1f(u.S, S);
    gl.uniform4f(u.P, m[0], m[1], m[2], m[3]);
    gl.uniform4f(u.G, g ? g.x : 0, g ? g.y : 0, g && listas[0] ? g.r : 0, g ? g.h : 1.5);
    gotas.forEach((q, i) => {
      qbuf[i * 4] = q.x; qbuf[i * 4 + 1] = q.y; qbuf[i * 4 + 2] = q.r;
      qbuf[i * 4 + 3] = 1 / (1 + Math.min(Math.abs(q.vy) / S * .25, .5));
    });
    gl.uniform4fv(u.Q, qbuf); gl.uniform1i(u.NQ, gotas.length);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  canvas.addEventListener('webglcontextlost', e => e.preventDefault());
  canvas.addEventListener('webglcontextrestored', () => { prepara(); mide(); });
  mide();

  return {
    est, carga, mide, altura, linea, empuja, onda, suelta, salpica, quieto,
    cada: fn => antes.push(fn),
    arranca: () => requestAnimationFrame(ms => { previo = ms; cuadro(ms); }),
    get W() { return W; }, get S() { return S; }
  };
};
