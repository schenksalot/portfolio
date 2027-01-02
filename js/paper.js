// Receipt paper engine: a verlet "cloth" strip that feeds out of a slot, rendered in WebGL with
// lighting, a soft wall shadow that follows the paper, crumples, pulling more paper out, and tearing.
// Strip coordinate u = distance (px) from the very first bottom edge, increasing toward the printer.
(function () {
  let CAP = 3600; const ROW = 12, COLS = 9, F = 1800, WALL = -30;

  // ---------- printed text, with thermal-printer imperfections ----------
  function seeded(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  function makeTexture(pw, S) {
    const paper = document.createElement("canvas"); paper.width = Math.round(pw * S); paper.height = Math.round(CAP * S);
    const ctx = paper.getContext("2d", { willReadFrequently: true });   // kept in main memory: copying a fresh strip out of it is cheap
    ctx.fillStyle = "#f7f6f1"; ctx.fillRect(0, 0, paper.width, paper.height);
    // paper fibre: faint speckle + slow tonal drift
    const rnd = seeded(7);
    for (let k = 0; k < paper.width * paper.height / (S * S * 9); k++) { ctx.fillStyle = rnd() < .5 ? "rgba(0,0,0,.035)" : "rgba(255,255,255,.5)"; ctx.fillRect(rnd() * paper.width, rnd() * paper.height, S * (.6 + rnd()), S * (.6 + rnd())); }
    for (let y = 0; y < paper.height; y += S * 40) { ctx.fillStyle = `rgba(120,110,90,${rnd() * .025})`; ctx.fillRect(0, y, paper.width, S * 40); }
    return { paper, ctx };
  }

  // lay out blocks top→bottom; returns { h, draw(ictx, top) , items:[{y0,y1,id,kind}] }
  function layoutBlocks(blocks, pw, S, measure) {
    const tw = Math.min(pw, TEXT_REF), fs = Math.max(10, tw / 360 * 13), lh = fs * 1.55, pad = Math.max(pw < 200 ? 9 : 14, Math.min(pw, tw * 1.3) * .07), inner = pw - pad * 2;
    // characters per line, counted with the wider of the regular and bold weights (bold lines can't run long) and a hair to spare
    measure.font = `500 ${fs}px "Geist Mono"`; const adv5 = measure.measureText("M").width; measure.font = `700 ${fs}px "Geist Mono"`;
    const adv = Math.max(adv5, measure.measureText("M").width), perLine = Math.floor((inner - 1) / adv); measure.font = `500 ${fs}px "Geist Mono"`;
    // words longer than a line (only on the narrowest rolls) are split rather than run off the paper
    const wrap = (s, n) => { const out = []; let line = ""; n = Math.max(4, n);
      s.split(" ").forEach((w) => { while (w.length > n) { if (line) { out.push(line); line = ""; } out.push(w.slice(0, n)); w = w.slice(n); }
        if ((line + " " + w).trim().length > n) { out.push(line); line = w; } else line = (line + " " + w).trim(); }); if (line) out.push(line);
      // no lone word on the last line: pull the word before it down with it (when that still fits and doesn't strand another)
      const L = out.length; if (L > 1 && !out[L - 1].includes(" ")) { const prev = out[L - 2].split(" ");
        if (prev.length > 2 && prev[prev.length - 1].length + 1 + out[L - 1].length <= n) { out[L - 1] = prev.pop() + " " + out[L - 1]; out[L - 2] = prev.join(" "); } }
      return out; };
    let y = pad * .9; const ops = [], items = [];
    for (const b of blocks) {
      const y0 = y;
      if (b.t === "gap") y += b.h || lh;
      else if (b.t === "c" || b.t === "tiny") { const size = b.t === "tiny" ? fs * .82 : fs; wrap(b.s, Math.floor(inner / (adv * size / fs))).forEach((ln) => { ops.push({ k: "text", s: ln, x: pw / 2, y: y + size, size, align: "c", bold: b.bold }); y += size * 1.55; }); }
      else if (b.t === "big") { const size = Math.min(fs * 1.75, inner / (b.s.length * .62)); ops.push({ k: "text", s: b.s, x: pw / 2, y: y + size * 1.05, size, align: "c", bold: true }); if (b.id) items.push({ y0: y, y1: y + size * 1.4, id: b.id, kind: "quiet" }); y += size * 1.5; }   // quiet: clickable, but no black band
      else if (b.t === "row" || b.t === "item") {
        const pl = perLine, l = b.l.toUpperCase(), r = (b.r || "").toUpperCase();
        if (l.length + r.length + 4 <= pl) { ops.push({ k: "text", s: `${l} ${".".repeat(pl - l.length - r.length - 2)} ${r}`, x: pad, y: y + fs, size: fs, bold: b.bold, tail: b.rb ? r.length : 0 }); y += lh; }
        else {   // a narrow roll: the label wraps, and the price goes on its last line if it fits, or on a line of its own
          const ls = wrap(l, pl); ls.forEach((ln, i) => { const last = i === ls.length - 1, fits = last && r && ln.length + r.length + 4 <= pl;
            ops.push({ k: "text", s: fits ? `${ln} ${".".repeat(pl - ln.length - r.length - 2)} ${r}` : ln, x: pad, y: y + fs, size: fs, bold: b.bold, tail: fits && b.rb ? r.length : 0 }); y += lh;
            if (last && r && !fits) { ops.push({ k: "text", s: `${".".repeat(Math.max(2, pl - r.length - 1))} ${r}`, x: pad, y: y + fs, size: fs, bold: b.bold, tail: b.rb ? r.length : 0 }); y += lh; } }); }
        if (b.note) wrap(b.note, Math.floor(pl * 1.12)).forEach((ln) => { ops.push({ k: "text", s: ln, x: pad, y: y + fs * .9, size: fs * .86, light: true }); y += fs * 1.4; });
        if (b.sub) wrap(b.sub, Math.floor(pl / .74)).forEach((ln) => { ops.push({ k: "text", s: ln, x: pad, y: y + fs * .95, size: fs * .74, light: true }); y += fs * 1.35; });
        if (b.id) items.push({ y0: y0 - 2, y1: y + 2, id: b.id, kind: "item" });
        y += b.t === "item" && b.sub ? fs * .9 : fs * .25;
      }
      else if (b.t === "wrap") { wrap(b.s, Math.floor(perLine * 1.1)).forEach((ln) => { ops.push({ k: "text", s: ln, x: pad, y: y + fs, size: fs * .92, light: true, nocaps: true }); y += fs * 1.45; }); y += fs * .4; }
      else if (b.t === "hr") { ops.push({ k: "hr", y: y + lh * .5 }); y += lh; }
      else if (b.t === "cut") { ops.push({ k: "cut", y: y + lh * .3 }); y += lh * 1.1; }
      else if (b.t === "bar") { ops.push({ k: "bar", y, h: fs * 3.4 }); if (b.id) items.push({ y0: y - 4, y1: y + fs * 3.4 + 4, id: b.id, kind: b.kind || "scan" }); y += fs * 3.4 + fs * .6; }
      else if (b.t === "photo") { const w = inner * (b.scale || .78), h = w * (b.ratio || 1); ops.push({ k: "photo", y, h, w, gamma: b.gamma, crop: b.crop, sharpen: b.sharpen }); y += h + fs * .4; }
      else if (b.t === "link") { ops.push({ k: "text", s: b.s.toUpperCase(), x: pw / 2, y: y + fs, size: fs, align: "c", bold: true, link: true }); items.push({ y0: y0 - 2, y1: y + lh, id: b.id, kind: "item", link: true }); y += lh; }
    }
    y += pad * .9;
    return { h: Math.ceil(y), ops, items, fs, pad, pw, photoBg: measure.photoBg };
  }

  let linkInk = 0;   // how dark the last printed link came out
  function drawOps(T, L, top, S, seed, ink0 = 1, ink1 = 1, photo = null) {
    const inkC = document.createElement("canvas"); inkC.width = T.paper.width; inkC.height = Math.ceil(L.h * S);
    const g = inkC.getContext("2d"), rnd = seeded(seed), pw = L.pw, inkAt = (y) => Math.max(0, ink0 + (ink1 - ink0) * Math.min(1, Math.max(0, y / L.h)));
    g.save(); g.scale(S, S); g.fillStyle = "#151515"; g.strokeStyle = "#151515";
    for (const o of L.ops) {
      if (o.k === "text") {
        g.font = `${o.bold === "semi" ? 650 : o.bold ? 700 : 500} ${o.size}px "Geist Mono"`; const s = o.nocaps ? o.s : o.s.toUpperCase();
        // a line never runs past the margin: if this device sets the type a touch wider than it was laid out for, the letters close up to fit
        const room = o.align === "c" ? pw - L.pad * 1.2 : pw - L.pad * .6 - o.x, adv = Math.min(g.measureText("M").width, room / Math.max(1, s.length + .2));
        let x = o.align === "c" ? o.x - adv * s.length / 2 : o.x; const dens = .86 + rnd() * .14;
        const ia = o.link ? Math.max(inkAt(o.y), L.linkFloor || 0) : inkAt(o.y); if (o.link) linkInk = ia;
        let ci = 0; for (const ch of s) { g.globalAlpha = ia * dens * (o.light ? .8 : 1) * (.8 + rnd() * .2); g.fillText(ch, x + (rnd() - .5) * .35, o.y + (rnd() - .5) * .45); if (o.bold === true || (o.tail && ci >= s.length - o.tail)) { g.fillText(ch, x + .45, o.y); g.fillText(ch, x + .2, o.y - .3); } x += adv; ci++; }
      } else if (o.k === "hr") { g.globalAlpha = .85 * inkAt(o.y); for (let x = L.pad; x < pw - L.pad; x += 7) g.fillRect(x, o.y, 4, 1.3); }
      else if (o.k === "cut") {   // - - - - - - ✂   the universal "cut here", scissors at the right facing left
        const a = .9 * inkAt(o.y), x0 = pw - L.pad, s = L.fs / 13; g.globalAlpha = a; g.lineWidth = 1.15 * s; g.lineCap = "round";
        g.beginPath(); g.arc(x0 - 3 * s, o.y - 3.2 * s, 2.3 * s, 0, 7); g.moveTo(x0 - 3 * s + 2.3 * s, o.y + 3.2 * s); g.arc(x0 - 3 * s, o.y + 3.2 * s, 2.3 * s, 0, 7); g.stroke();
        g.beginPath(); g.moveTo(x0 - 4.9 * s, o.y - 1.9 * s); g.lineTo(x0 - 14 * s, o.y + 1.6 * s); g.moveTo(x0 - 4.9 * s, o.y + 1.9 * s); g.lineTo(x0 - 14 * s, o.y - 1.6 * s); g.stroke();
        for (let x = L.pad; x < x0 - 18 * s - 4; x += 7) g.fillRect(x, o.y - .6, 4, 1.2); }
      else if (o.k === "bar") { let x = L.pad; g.globalAlpha = .92 * inkAt(o.y); while (x < pw - L.pad - 4) { const w = 1 + Math.floor(rnd() * 3.2); g.fillRect(x, o.y, w, o.h); x += w + 1 + Math.floor(rnd() * 3); } }
      else if (o.k === "photo" && photo && photo.naturalWidth) {
        // the photo set in tiny type: each character's density stands in for a patch of the picture
        const RAMP = " .,:;-~=+*cxoe%#&$@";
        const w = o.w, h = o.h, x0 = (pw - w) / 2, cfs = Math.max(2.9, w / 92), cw = cfs * .6, ch = cfs * .92;
        const nx = Math.floor(w / cw), ny = Math.floor(h / ch);
        const tc = document.createElement("canvas"); tc.width = nx; tc.height = ny; const tx = tc.getContext("2d");
        const cr = o.crop || [0, 0, 1, 1]; tx.drawImage(photo, cr[0] * photo.width, cr[1] * photo.height, cr[2] * photo.width, cr[3] * photo.height, 0, 0, nx, ny); const d = tx.getImageData(0, 0, nx, ny).data;
        const bgFn = L.photoBg || ((r, g, b) => false), bg = (k) => d[k + 3] < 90 || bgFn(d[k], d[k + 1], d[k + 2]);
        const lums = []; for (let k = 0; k < d.length; k += 4) if (!bg(k)) lums.push(d[k] * .3 + d[k + 1] * .59 + d[k + 2] * .11);
        lums.sort((a, b) => a - b); const lo = lums[Math.floor(lums.length * .04)] || 0, hi = lums[Math.floor(lums.length * .985)] || 255;
        // local contrast (unsharp mask) so features survive a flat, flash-lit face
        const Lm = new Float32Array(nx * ny); for (let q = 0; q < nx * ny; q++) Lm[q] = Math.min(1, Math.max(0, ((d[q * 4] * .3 + d[q * 4 + 1] * .59 + d[q * 4 + 2] * .11) - lo) / (hi - lo)));
        const Bl = new Float32Array(nx * ny), rad = 3;
        for (let yy = 0; yy < ny; yy++) for (let xx = 0; xx < nx; xx++) { let sm = 0, n = 0; for (let j = -rad; j <= rad; j++) for (let i = -rad; i <= rad; i++) { const X = xx + i, Y = yy + j; if (X >= 0 && Y >= 0 && X < nx && Y < ny && !bg((Y * nx + X) * 4)) { sm += Lm[Y * nx + X]; n++; } } Bl[yy * nx + xx] = n ? sm / n : Lm[yy * nx + xx]; }
        g.font = `600 ${cfs}px "Geist Mono"`; g.textBaseline = "top";
        for (let yy = 0; yy < ny; yy++) { g.globalAlpha = .95 * inkAt(o.y + yy * ch); for (let xx = 0; xx < nx; xx++) {
          const k = (yy * nx + xx) * 4;
          if (bg(k)) continue;   // sky and grass print as bare paper
          const q = yy * nx + xx, l = Math.min(1, Math.max(0, Lm[q] + (Lm[q] - Bl[q]) * (o.sharpen ?? 1.6)));
          const c = RAMP[Math.round(Math.pow(1 - l, o.gamma || .95) * (RAMP.length - 1))]; if (c !== " ") g.fillText(c, x0 + xx * cw, o.y + yy * ch); } }
        g.textBaseline = "alphabetic";
      }
    }
    g.restore();
    // wear: speckle dropouts, a few faint print-head streaks
    const y0 = top * S, H = inkC.height, Wd = inkC.width, fade = 1 + (1 - Math.min(ink0, ink1)) * 3;
    g.save(); g.globalCompositeOperation = "destination-out";
    for (let k = 0; k < Wd * H * fade / (S * S * 26); k++) { g.globalAlpha = .5 + rnd() * .5; g.fillRect(rnd() * Wd, rnd() * H, S * (.5 + rnd() * .7), S * (.5 + rnd() * .7)); }
    for (let k = 0; k < 4; k++) { g.globalAlpha = .18 + rnd() * .3; g.fillRect(rnd() * Wd, 0, S * (.6 + rnd()), H); }
    for (let k = 0; k < 3; k++) { g.globalAlpha = .12 + rnd() * .15; g.fillRect(0, rnd() * H, Wd, S * (2 + rnd() * 6)); }
    g.restore();
    // ink sits *in* the paper: a soft bleed pass plus a crisper core
    const c = T.ctx; c.save(); c.filter = `blur(${.4 * S}px)`; c.globalAlpha = .55; c.drawImage(inkC, 0, y0);
    c.filter = "none"; c.globalAlpha = .72; c.drawImage(inkC, 0, y0); c.restore();
  }

  // ---------- WebGL ----------
  const VS = () => `attribute vec3 aP; attribute vec3 aN; attribute vec2 aXU; attribute float aC;
  uniform vec2 uRes; uniform vec2 uExt; uniform float uMode; uniform vec2 uSh; uniform vec2 uJ;
  varying vec2 vXU; varying vec3 vN; varying float vC;
  void main(){ vec3 p=aP; float pz=p.z; if(uMode>.5){ float d=p.z-(${WALL.toFixed(1)}); p.xy+=uSh*d+uJ; p.z=${WALL.toFixed(1)}; }
    // the shadow is scaled as the paper is (not shrunk toward the screen's middle as if on a far wall), so it peeks out on every side
    float s=${F.toFixed(1)}/(${F.toFixed(1)}-pz); vec2 c=uRes*.5; vec2 q=c+(p.xy-c)*s;
    gl_Position=vec4(q.x/uRes.x*2.-1., 1.-(q.y+uExt.x)/(uRes.y+uExt.x+uExt.y)*2., -p.z/4000., 1.); vXU=aXU; vN=aN; vC=aC; }`;
  const FS = () => `precision highp float; uniform sampler2D uT; uniform float uMode, uA, uPW; uniform float uE[16]; uniform int uNE;
  uniform vec3 uHov; uniform vec4 uScan; varying vec2 vXU; varying vec3 vN; varying float vC;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),u.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),u.x),u.y);}
  float ridge(vec2 p){return abs(n(p)-.5)+.5*abs(n(p*2.3+7.)-.5);}
  void main(){
    float x=vXU.x, u=vXU.y, tri=abs(fract(x/9.)-.5)*2.;
    for(int i=0;i<8;i++){ if(i>=uNE) break; float a=uE[i*2], b=uE[i*2+1];
      if(u<a && u>a-5. && u>a-5.*tri) discard; if(u>b && u<b+5. && u<b+5.*(1.-tri)) discard; }
    if(uMode>.5){ gl_FragColor=vec4(0.,0.,0.,uA); return; }
    vec4 t=texture2D(uT, vec2(x/uPW, (${CAP.toFixed(1)}-u)/${CAP.toFixed(1)}));
    vec3 N=normalize(vN); bool front=N.z>=0.; vec3 col=t.rgb;
    if(!front){ col=mix(vec3(.955,.952,.94), t.rgb, .1); N=-N; }
    if(front && u>uHov.x && u<uHov.y) col=mix(col, vec3(.1)+(vec3(1.)-col)*.86, uHov.z);
    if(uScan.w>.01){
      // laser light on paper: one smooth falloff, brightest along the beam, fading softly into the sheet (no hard core line)
      float d=abs(u-uScan.z), ex=smoothstep(0.,16.,x)*smoothstep(0.,16.,uPW-x);
      float a=(pow(1.+d*d/16., -1.6)*.8 + exp(-d*d/600.)*.16)*ex*uScan.w;
      col*=mix(vec3(1.), vec3(1.,.34,.3), a);           // red light tints the paper and the ink under it
      col+=vec3(.26,.025,.015)*a*a*a + vec3(.05,.004,0.)*a; }                      // a touch of glow where it's most concentrated
    if(vC>.01){ vec2 q=vec2(x,u)*.06; float e=.6; vec2 g=vec2(ridge(q+vec2(e,0.))-ridge(q-vec2(e,0.)), ridge(q+vec2(0.,e))-ridge(q-vec2(0.,e)));
      N=normalize(N+vec3(g*1.3*vC,0.)); }
    vec3 L=normalize(vec3(-.35,-.55,.76)); float d=max(dot(N,L),0.);
    col*= .8+.26*d; col*=mix(1., .62, pow(abs(N.y), 1.6));
    gl_FragColor=vec4(col,1.); }`;

  // one soft shadow: the paper's silhouette is drawn small, blurred with a true gaussian, then laid on the wall in one go
  const BVS = `attribute vec2 aQ; varying vec2 vU; void main(){ vU=aQ*.5+.5; gl_Position=vec4(aQ,0.,1.); }`;
  const BFS = `precision mediump float; uniform sampler2D uS; uniform vec2 uD; uniform float uA, uM; varying vec2 vU;
  void main(){ if(uM>.5){ gl_FragColor=vec4(0.,0.,0.,texture2D(uS,vU).a*uA); return; }
    float a=texture2D(uS,vU).a*.2270270;
    a+=(texture2D(uS,vU+uD).a+texture2D(uS,vU-uD).a)*.1945946; a+=(texture2D(uS,vU+uD*2.).a+texture2D(uS,vU-uD*2.).a)*.1216216;
    a+=(texture2D(uS,vU+uD*3.).a+texture2D(uS,vU-uD*3.).a)*.0540541; a+=(texture2D(uS,vU+uD*4.).a+texture2D(uS,vU-uD*4.).a)*.0162162;
    gl_FragColor=vec4(0.,0.,0.,a); }`;

  // the type normally grows with the paper; a page can cap it, so a wide roll (a phone on its side) fits more words instead of bigger ones
  let TEXT_REF = Infinity; window.PaperTextRef = (v) => { TEXT_REF = v > 0 ? v : Infinity; };

  // how long a receipt prints at a given width (the page uses it to make the receipt as big as still fits)
  let mctx = null;
  window.PaperMeasure = (blocks, pw) => { mctx = mctx || document.createElement("canvas").getContext("2d"); return layoutBlocks(blocks, pw, 1, mctx).h; };

  // the page's real size, unaffected by pinch-zoom: iPhone Safari reports a zoomed-in window as smaller, which would lay everything out again mid-pinch
  let viewWH = null;
  window.PaperView = () => { const z = window.visualViewport ? visualViewport.scale : 1; if (!viewWH || z < 1.01) viewWH = [innerWidth, innerHeight]; return viewWH; };
  window.PaperSim = function (o) {
    const cv = o.canvas, gl = cv.getContext("webgl", { antialias: true, alpha: true, premultipliedAlpha: true });   // edges blend cleanly into the page: no dark (or light) rim
    if (!gl) { console.warn("no webgl"); return null; }
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(x)); return x; };
    CAP = Math.floor(Math.min(7000, gl.getParameter(gl.MAX_TEXTURE_SIZE) / 1.25) / ROW) * ROW;
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS())); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS())); gl.linkProgram(pr); gl.useProgram(pr);
    const loc = (n) => gl.getUniformLocation(pr, n), att = (n) => gl.getAttribLocation(pr, n);
    const U = { res: loc("uRes"), ext: loc("uExt"), mode: loc("uMode"), sh: loc("uSh"), j: loc("uJ"), a: loc("uA"), pw: loc("uPW"), e: loc("uE"), ne: loc("uNE"), hov: loc("uHov"), scan: loc("uScan"), t: loc("uT") };
    const bp = gl.createProgram(); gl.attachShader(bp, sh(gl.VERTEX_SHADER, BVS)); gl.attachShader(bp, sh(gl.FRAGMENT_SHADER, BFS)); gl.linkProgram(bp);
    const BU = { s: gl.getUniformLocation(bp, "uS"), d: gl.getUniformLocation(bp, "uD"), a: gl.getUniformLocation(bp, "uA"), m: gl.getUniformLocation(bp, "uM") }, aQ = gl.getAttribLocation(bp, "aQ");
    const bQ = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bQ); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const shT = [gl.createTexture(), gl.createTexture()], shF = [gl.createFramebuffer(), gl.createFramebuffer()]; let shW = 0, shH = 0;
    const SQ = 4;   // the shadow is worked out at a quarter of the screen's size: it's all blur, so nobody can tell, and it's cheap
    function shadowTargets() { const w = Math.max(1, Math.ceil(W / SQ)), h = Math.max(1, Math.ceil((H + extT + extB) / SQ)); if (w === shW && h === shH) return; shW = w; shH = h; gl.activeTexture(gl.TEXTURE1);
      for (let k = 0; k < 2; k++) { gl.bindTexture(gl.TEXTURE_2D, shT[k]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.bindFramebuffer(gl.FRAMEBUFFER, shF[k]); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, shT[k], 0); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); }
    const bP = gl.createBuffer(), bN = gl.createBuffer(), bXU = gl.createBuffer(), bC = gl.createBuffer(), bI = gl.createBuffer(), tex = gl.createTexture();
    const maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE);
    const measure = document.createElement("canvas").getContext("2d");

    let S, T, pw, slotX, slotY, W, H, dpr;
    // on a phone the paper is drawn past the bottom of the visible area too, so a long receipt carries on behind Safari's search bar
    let extT = 0, extB = 0;
    let vk, N, P, Ov, Nm, Cr, Pin, rowState, nRows, ci, cj, crest, ck, crmin, crmax, cOff, nC;
    let Rt = 0, Rv = 0, coil = null, bottomU = 0, strain = 0;
    let blinkT = -1e9, laser = 0, laserU = 0, scanU = 0, motion = 0, hint = null, lastU0 = 0; let tears, topTear, Ucur, Lt, Lj, Lv, Lmax, extraRoll, items, segSeed, printing, hold, hoverItem, scanItem, scanPhase, idx, idxLen, sx, sy;
    const api = {};

    function build(layout) {
      ({ slotX, slotY, pw } = layout); [W, H] = PaperView(); dpr = Math.min(2, devicePixelRatio || 1);
      // reach the screen's real bottom edge: 100lvh is the height with Safari's bars tucked away, so the receipt keeps going under the search bar
      const probe = document.createElement("div"); probe.style.cssText = "position:absolute;top:0;left:0;width:1px;height:100lvh;visibility:hidden;pointer-events:none";
      document.body.appendChild(probe); const lvh = probe.offsetHeight; probe.remove();
      // Safari's 100lvh still stops a little short of the glass, so on phones it also goes to the screen's own height (plus a margin)
      const coarse = matchMedia("(pointer: coarse)").matches, sLong = Math.max(screen.width, screen.height), sShort = Math.min(screen.width, screen.height);
      extT = 0; extB = Math.max(0, Math.min(600, Math.max((lvh || H) - H, coarse ? (W > H ? sShort : sLong) - H + 40 : 0)));
      cv.width = W * dpr; cv.height = (H + extB) * dpr; cv.style.width = W + "px"; cv.style.height = H + extB + "px";
      S = Math.min(dpr > 1 ? 2 : 1.6, maxTex / CAP); T = makeTexture(pw, S);
      nRows = CAP / ROW + 1; N = nRows * COLS; if (cNext.length < N) cNext = new Int32Array(N);
      P = new Float32Array(N * 3); Ov = new Float32Array(N * 3); Nm = new Float32Array(N * 3); Cr = new Float32Array(N); rowState = new Uint8Array(nRows);
      const XU = new Float32Array(N * 2); const cs = pw / (COLS - 1);
      for (let r = 0; r < nRows; r++) for (let c = 0; c < COLS; c++) { const i = r * COLS + c; XU[i * 2] = c * cs; XU[i * 2 + 1] = r * ROW; P[i * 3] = Ov[i * 3] = slotX - pw / 2 + c * cs; P[i * 3 + 1] = Ov[i * 3 + 1] = slotY - r * ROW; }
      const C = [];
      const add = (a, b, k) => { const ra = Math.floor(a / COLS), rb = Math.floor(b / COLS); const dx = XU[a * 2] - XU[b * 2], du = XU[a * 2 + 1] - XU[b * 2 + 1]; C.push([a, b, Math.hypot(dx, du), k, Math.min(ra, rb), Math.max(ra, rb)]); };
      for (let r = 0; r < nRows; r++) for (let c = 0; c < COLS; c++) { const i = r * COLS + c;
        if (c + 1 < COLS) add(i, i + 1, 1); if (r + 1 < nRows) add(i, i + COLS, 1);
        if (c + 1 < COLS && r + 1 < nRows) { add(i, i + COLS + 1, .9); add(i + 1, i + COLS, .9); }
        if (c + 2 < COLS) add(i, i + 2, .55); if (r + 2 < nRows) add(i, i + 2 * COLS, .3); }
      nC = C.length; ci = new Uint16Array(nC); cj = new Uint16Array(nC); crest = new Float32Array(nC); ck = new Float32Array(nC); crmin = new Uint16Array(nC); crmax = new Uint16Array(nC); cOff = new Uint8Array(nC);
      C.forEach((x, k) => { ci[k] = x[0]; cj[k] = x[1]; crest[k] = x[2]; ck[k] = x[3]; crmin[k] = x[4]; crmax[k] = x[5]; });
      vk = new Uint32Array(N); C.forEach((x, k) => { if (x[1] === x[0] + COLS && x[3] === 1) vk[x[0]] = k; });
      gl.bindBuffer(gl.ARRAY_BUFFER, bXU); gl.bufferData(gl.ARRAY_BUFFER, XU, gl.STATIC_DRAW);
      idx = new Uint16Array(nRows * (COLS - 1) * 6); sx = new Float32Array(N); sy = new Float32Array(N);
      tears = [-1]; topTear = -1; order = new Map(); pieces(); Ucur = 0; Rt = Rv = 0; coil = null; Lt = Lj = Lv = 0; extraRoll = o.extraRoll ?? 320; Lmax = extraRoll; items = []; segSeed = 11; printing = false; hold = null; hoverItem = null; scanItem = null; scanPhase = 0;
      upload();
    }
    // after a print only the freshly printed strip goes to the GPU, not the whole roll (which can be ~80MB on a sharp screen)
    let seg = null;
    function uploadRows(y, h) {
      const w = T.paper.width, y0 = Math.max(0, Math.floor(y - 4 * S)), y1 = Math.min(T.paper.height, Math.ceil(y + h + 4 * S)), hh = y1 - y0; if (hh <= 0) return;
      seg = seg || document.createElement("canvas"); seg.width = w; seg.height = hh;   // sized to the strip exactly
      seg.getContext("2d").drawImage(T.paper, 0, y0, w, hh, 0, 0, w, hh);
      gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y0, gl.RGBA, gl.UNSIGNED_BYTE, seg);
    }
    function upload() {
      gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, T.paper);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }

    // print a segment of blocks onto the roll; reveal=false keeps it inside the printer until pulled
    // ink runs down as the machine prints; a print can pass its own ink level (e.g. to redraw after a resize)
    let ink = o.ink ?? 1; const inkPerPx = o.inkPerPx ?? 1 / 3600;
    api.ink = () => ink; api.setInk = (v) => ink = v;
    api.print = function (blocks, { reveal = true, instant = false, inkFrom = null, floor = .04, linkFloor = 0 } = {}) {
      measure.photoBg = o.photoBg; const L = layoutBlocks(blocks, pw, S, measure); L.linkFloor = linkFloor;
      if (Ucur + L.h + 40 > CAP) return false;
      const top = CAP - Ucur - L.h; // canvas y (in px units) of this segment's top
      const i0 = inkFrom ?? ink, i1 = Math.max(Math.min(floor, i0), i0 - L.h * inkPerPx); if (inkFrom == null) ink = i1;
      drawOps(T, L, top, S, segSeed++, i0, i1, o.photo); uploadRows(top * S, L.h * S);
      lastU0 = Ucur; L.items.forEach((it) => items.push({ u0: Ucur + L.h - it.y1, u1: Ucur + L.h - it.y0, id: it.id, kind: it.kind, link: it.link }));
      Ucur += L.h; Lmax = Ucur + extraRoll;
      if (reveal) { Rt = 0; Lt = Ucur + 10; printing = true; if (instant) { Lj = Lv = Lt; settle(); } }
      return i0;
    };
    api.room = () => CAP - Ucur;
    api.linkInk = () => linkInk;
    // is any torn-off receipt still on screen (falling, or in the hand)?
    api.falling = () => { for (let r = 0; r <= topTear; r++) { if (rowState[r] !== 1) continue; for (let c = 0; c < COLS; c += 4) if (P[(r * COLS + c) * 3 + 1] < H + 20) return true; } return false; };
    // a very long receipt quietly lets go of the paper hanging far below the screen: nobody sees it, and the
    // simulation (and any later fall) stays small however many times the button is pressed
    function trimHidden() {
      if (hold) return; let k = topTear; const far = Math.max(H + 300, H * 2.5);   // well past anything scrolling could bring back into view
      for (let r = topTear + 1; r < nRows; r++) { if (rowState[r] !== 1) break; let off = true; for (let c = 0; c < COLS; c++) if (P[(r * COLS + c) * 3 + 1] < far) { off = false; break; } if (!off) break; k = r; }
      if (k - topTear < 20) return;
      tears.push(k); topTear = k; pieces();
      for (let c = 0; c < nC; c++) if (crmin[c] <= k && crmax[c] > k) cOff[c] = 1;
      for (let r = 0; r <= k; r++) rowState[r] = 2;
    }
    function settle() { for (let k = 0; k < 240; k++) step(1 / 60); }

    // let go of a torn piece: it keeps its throw, minus the sharpest of the whip inside it
    function calm(pc) { let mx = 0, my = 0, mz = 0, n = 0;
      for (let r = 0; r <= topTear; r++) { if (rowState[r] !== 1 || pieceOf[r] !== pc) continue; for (let c = 0; c < COLS; c++) { const i = (r * COLS + c) * 3; mx += P[i] - Ov[i]; my += P[i + 1] - Ov[i + 1]; mz += P[i + 2] - Ov[i + 2]; n++; } }
      if (!n) return; mx /= n; my /= n; mz /= n; const sp = Math.hypot(mx, my), cap = 16, ret = .75; if (sp > cap) { mx *= cap / sp; my *= cap / sp; }
      for (let r = 0; r <= topTear; r++) { if (rowState[r] !== 1 || pieceOf[r] !== pc) continue; for (let c = 0; c < COLS; c++) { const i = (r * COLS + c) * 3;
        Ov[i] = P[i] - (mx + (P[i] - Ov[i] - mx) * ret); Ov[i + 1] = P[i + 1] - (my + (P[i + 1] - Ov[i + 1] - my) * ret); Ov[i + 2] = P[i + 2] - (mz + (P[i + 2] - Ov[i + 2] - mz) * ret); } } }
    function tearAt(k) {
      if (k <= topTear) return;
      tears.push(k); topTear = k; Rt = Rv = 0; coil = null; pieces();
      for (let c = 0; c < nC; c++) if (crmin[c] <= k && crmax[c] > k) cOff[c] = 1;
      // a little snap: the torn piece drops and twists
      for (let r = Math.max(0, k - 6); r <= k; r++) for (let c = 0; c < COLS; c++) { const i = (r * COLS + c) * 3; Ov[i + 2] -= (c - 4) * .6; Ov[i + 1] -= 2; }
      // a ripped receipt stays in the hand until it's pulled clear of the printer (see step)
      if (hold && Math.floor(hold.i / COLS) > k) hold = null;
      Ucur = Math.max(Ucur, (k + 1) * ROW + 6); Lt = Lj = Lv; Lmax = Ucur + extraRoll;
      sfx("tear"); o.onTear && o.onTear();
    }
    api.tear = () => tearAt(Math.floor((Lv - 1) / ROW));


    // pushed-up paper: it gains height slowly and buckles into loose, uneven waves that bulge out from the wall
    const bunchH = (R) => Math.min(R, 18 + R * .34, H * .32);
    const J0 = (x) => { let m = 0; for (let t = 0; t < 24; t++) m += Math.cos(x * Math.sin((t + .5) / 24 * Math.PI)); return m / 24; };
    function bunchPath(R, cs) {
      const hB = bunchH(R), ds = 2, n = Math.ceil(R / ds) + 2, Y = new Float32Array(n * COLS), Z = new Float32Array(n * COLS);
      const trace = (th, c, store) => { let y = slotY, z = 0, ph = 0; const cc = (c - (COLS - 1) / 2) / ((COLS - 1) / 2);
        for (let j = 0; j < n; j++) { const s = j * ds; if (store) { Y[j * COLS + c] = y; Z[j * COLS + c] = z; }
          const lam = 200 + 75 * Math.sin(s * .008 + 1.3) + 40 * Math.sin(s * .021 + 4.1);
          ph += ds / lam; const skew = cc * (.05 + .04 * Math.sin(s * .017));
          const a = th * Math.sin(2 * Math.PI * (ph + skew)) * (.85 + .15 * Math.sin(s * .023 + c * .3));
          if (s < R) { y += ds * Math.cos(a); z += ds * Math.sin(a); } else y += ds; }
        return y - slotY - (n * ds - R); };
      // find how hard the paper must buckle so the centre line ends exactly hB below the slot
      let lo = 0, hi = 2.35; for (let it = 0; it < 16; it++) { const m = (lo + hi) / 2; if (trace(m, 4, false) > hB) lo = m; else hi = m; }
      for (let c = 0; c < COLS; c++) trace(lo, c, true);
      const end = Y[(n - 1) * COLS + 4] - (n * ds - R) - slotY, sc = end > 1 ? hB / end : 1;
      for (let i = 0; i < Y.length; i++) { Y[i] = slotY + Math.max(2, (Y[i] - slotY) * Math.min(1.15, sc)); if (Z[i] < 0) Z[i] *= .25; }
      const out = new Float32Array(COLS * 2);
      return { hB, at(s) { const f = Math.max(0, Math.min(n - 1.001, s / ds)), j = f | 0, t = f - j;
        for (let c = 0; c < COLS; c++) { const a = j * COLS + c, b = a + COLS;
          out[c * 2] = Y[a] + (Y[b] - Y[a]) * t; out[c * 2 + 1] = 3 + Z[a] + (Z[b] - Z[a]) * t; } return out; } };
    }

    const sfx = (t, v) => { if (o.sfx) o.sfx(t, v); };
    // how fast the paper is moving overall drives a soft rustle
    let prevY = null;
    function sfxMotion() { if (!o.sfx) return; if (!prevY || prevY.length !== nRows * 3) prevY = new Float32Array(nRows * 3); let m = 0, n = 0;
      for (let r = 0; r < nRows; r += 3) { const i = (r * COLS + 4) * 3, j = r * 3; if (rowState[r] === 1 && P[i + 1] > -50 && P[i + 1] < H + 50) { m += Math.abs(P[i] - prevY[j]) + Math.abs(P[i + 1] - prevY[j + 1]) + Math.abs(P[i + 2] - prevY[j + 2]); n++; } prevY[j] = P[i]; prevY[j + 1] = P[i + 1]; prevY[j + 2] = P[i + 2]; }
      motion = n ? Math.min(40, m / n) : 0; api.motion = motion; o.sfx("rustle", (printing ? motion * .15 : motion) + Math.abs(Rt - Rv) * .05); }

    // ---------- self-collision: paper never passes through paper ----------
    // Every particle is tested against the quads of non-neighbouring rows that lie under it on screen.
    // If it is closer than the paper's thickness, or has crossed to the other side since the last step,
    // the two are pushed apart back to the side it came from.
    let pieceOf = new Uint8Array(1), order = new Map();
    // which piece of paper a row belongs to: 0 for the first torn-off piece … up to the strip still in the printer
    function pieces() { pieceOf = new Uint8Array(nRows); for (let r = 0; r < nRows; r++) { let n = 0; for (const t of tears) if (t >= 0 && t < r) n++; pieceOf[r] = n; } }
    // Besides every particle, the middle of every quad is tested too, so a sheet can't slip through the
    // inside of another one between its corners.
    const TH = 2, GC = 16, GZ = 24, HT = 32768, cHead = new Int32Array(HT), fHead = new Int32Array(HT); let cNext = new Int32Array(8000), fNext = new Int32Array(8000);
    let QX = new Float32Array(8000), QY = new Float32Array(8000), QZ = new Float32Array(8000), QO = new Float32Array(8000), QR = new Int32Array(8000);
    const hkey = (cx, cy, cz) => (((cx * 73856093) ^ (cy * 19349663) ^ (cz * 83492791)) >>> 0) & (HT - 1);
        // collision passes are the expensive part; when paper is crumpled into a dense wad, run fewer of them
    let cCost = 0;
    function collide(optional) { if (optional && cCost > optional) return; const t0 = performance.now(); collideNow(); cCost = cCost * .8 + (performance.now() - t0) * .2; }
    // if a fold has crossed itself and the collision keeps it pinned, let that spot slip through after a moment
    // so the paper always falls open again (only once the paper is let go)
    let cN = 0, snS = new Int32Array(1), snT = new Int32Array(1), ghost = new Int32Array(1);
    function collideNow() {
      cN++;
      const top = Math.min(nRows - 1, Math.floor((Lv - .5) / ROW)), NP = N, NQ = nRows * (COLS - 1), NT = NP + NQ;
      if (cNext.length < NT) { cNext = new Int32Array(NT); fNext = new Int32Array(NT); }
      if (ghost.length < NT) { snS = new Int32Array(NT); snT = new Int32Array(NT); ghost = new Int32Array(NT); }
      if (QX.length < NQ) { QX = new Float32Array(NQ); QY = new Float32Array(NQ); QZ = new Float32Array(NQ); QO = new Float32Array(NQ); QR = new Int32Array(NQ); }
      cHead.fill(-1); fHead.fill(-1);
      for (let r = 0; r <= top; r++) { if (rowState[r] === 2) continue;
        for (let c = 0; c < COLS; c++) { const p = r * COLS + c, i = p * 3; const k = hkey(Math.floor(P[i] / GC), Math.floor(P[i + 1] / GC), Math.floor(P[i + 2] / GZ)); cNext[p] = cHead[k]; cHead[k] = p; if (rowState[r] === 1) { fNext[p] = fHead[k]; fHead[k] = p; } } }
      // quad middles as extra test points
      for (let r = 0; r < top; r++) { if (rowState[r] === 2 || rowState[r + 1] === 2) continue;
        for (let c = 0; c < COLS - 1; c++) { const a = r * COLS + c, q = r * (COLS - 1) + c;
          if (cOff[vk[a]] || cOff[vk[a + 1]]) { QR[q] = -1; continue; }
          const A = a * 3, B = A + 3, D = A + COLS * 3, E = D + 3;
          QX[q] = (P[A] + P[B] + P[D] + P[E]) / 4; QY[q] = (P[A + 1] + P[B + 1] + P[D + 1] + P[E + 1]) / 4; QZ[q] = (P[A + 2] + P[B + 2] + P[D + 2] + P[E + 2]) / 4; QO[q] = (Ov[A + 2] + Ov[B + 2] + Ov[D + 2] + Ov[E + 2]) / 4; QR[q] = r;
          const k = hkey(Math.floor(QX[q] / GC), Math.floor(QY[q] / GC), Math.floor(QZ[q] / GZ)); cNext[NP + q] = cHead[k]; cHead[k] = NP + q; if (rowState[r] === 1 || rowState[r + 1] === 1) { fNext[NP + q] = fHead[k]; fHead[k] = NP + q; } } }
      for (let r = 0; r < top; r++) {
        const sa = rowState[r], sb = rowState[r + 1]; if (sa === 2 || sb === 2) continue;
        for (let c = 0; c < COLS - 1; c++) {
          const a = r * COLS + c, b = a + 1, d = a + COLS, e = d + 1;
          if (cOff[vk[a]] || cOff[vk[b]]) continue;   // torn here: not a real quad
          const A = a * 3, B = b * 3, D = d * 3, E = e * 3;
          const z0 = Math.min(P[A + 2], P[B + 2], P[D + 2], P[E + 2]) - 16, z1 = Math.max(P[A + 2], P[B + 2], P[D + 2], P[E + 2]) + 16;
          const x0 = Math.min(P[A], P[B], P[D], P[E]), x1 = Math.max(P[A], P[B], P[D], P[E]), y0 = Math.min(P[A + 1], P[B + 1], P[D + 1], P[E + 1]), y1 = Math.max(P[A + 1], P[B + 1], P[D + 1], P[E + 1]);
          for (let cx = Math.floor(x0 / GC); cx <= Math.floor(x1 / GC); cx++) for (let cy = Math.floor(y0 / GC); cy <= Math.floor(y1 / GC); cy++) for (let cz = Math.floor(z0 / GZ); cz <= Math.floor(z1 / GZ); cz++) {
            const kin = sa === 0 && sb === 0, H0 = kin ? fHead : cHead, NX = kin ? fNext : cNext;
            for (let p = H0[hkey(cx, cy, cz)]; p >= 0; p = NX[p]) {
              const isQ = p >= NP, q = p - NP;
              let rp, sp, px, py, pz, poz;
              if (isQ) { rp = QR[q]; if (rp < 0) continue; const s0 = rowState[rp], s1 = rowState[rp + 1]; sp = s0 === 1 || s1 === 1 ? 1 : 0; px = QX[q]; py = QY[q]; pz = QZ[q]; poz = QO[q]; }
              else { rp = (p / COLS) | 0; sp = rowState[rp]; const I = p * 3; px = P[I]; py = P[I + 1]; pz = P[I + 2]; poz = Ov[I + 2]; }
              if (rp >= r - 2 && rp <= r + (isQ ? 2 : 3)) continue;
              if (ghost[p] > cN && pieceOf[rp] === pieceOf[r]) continue;
              if (sp === 0 && sa === 0 && sb === 0) continue;
              if (pz < z0 || pz > z1 || px < x0 || px > x1 || py < y0 || py > y1) continue;
              // which of the quad's two triangles is the point over?
              for (let t = 0; t < 2; t++) {
                const T1 = A, T2 = t ? E : B, T3 = t ? D : E;
                const det = (P[T2 + 1] - P[T3 + 1]) * (P[T1] - P[T3]) + (P[T3] - P[T2]) * (P[T1 + 1] - P[T3 + 1]); if (Math.abs(det) < 1e-6) continue;
                const l1 = ((P[T2 + 1] - P[T3 + 1]) * (px - P[T3]) + (P[T3] - P[T2]) * (py - P[T3 + 1])) / det, l2 = ((P[T3 + 1] - P[T1 + 1]) * (px - P[T3]) + (P[T1] - P[T3]) * (py - P[T3 + 1])) / det, l3 = 1 - l1 - l2;
                if (l1 < 0 || l2 < 0 || l3 < 0) continue;
                const zq = l1 * P[T1 + 2] + l2 * P[T2 + 2] + l3 * P[T3 + 2], dz = pz - zq;
                if (Math.abs(dz) > 16) break;   // far apart in depth: nothing to do
                const dzo = poz - (l1 * Ov[T1 + 2] + l2 * Ov[T2 + 2] + l3 * Ov[T3 + 2]);
                let side;
                const pp = pieceOf[rp], pq = pieceOf[r];
                if (pp !== pq) {
                  // two separate pieces: settle once which is in front (the one in your hand, else whichever is nearer) and keep it that way
                  const key = pp < pq ? pp * 256 + pq : pq * 256 + pp; let o = order.get(key);
                  if (o === undefined) { const hp = hold ? pieceOf[(hold.i / COLS) | 0] : -1;
                    const sP = hp === pp ? 1 : hp === pq ? -1 : (Math.abs(dz) > .05 ? Math.sign(dz) : 1); o = pp < pq ? sP : -sP; order.set(key, o); }
                  side = pp < pq ? o : -o;
                } else {
                  // same sheet folding over itself: stay on the side it was on a moment ago
                  side = Math.abs(dzo) > .05 ? Math.sign(dzo) : (Math.abs(dz) > .05 ? Math.sign(dz) : (rp > r ? 1 : -1));
                }
                let pen = TH - side * dz; if (pen <= 0) break; pen = Math.min(pen, 5);
                if (pp === pq) { if (cN - snT[p] > 8) snS[p] = cN; snT[p] = cN; if (!hold && cN - snS[p] > 250) { ghost[p] = cN + 360; snS[p] = cN; break; } }
                const fp = sp === 1, fq = (sa === 1 || sb === 1), wp = fp ? (fq ? .5 : 1) : 0, wq = fq ? (fp ? .5 : 1) : 0;
                if (wp) { const m = side * pen * wp;
                  if (isQ) { const Q0 = (rp * COLS + (q % (COLS - 1))) * 3; if (rowState[rp] === 1) { P[Q0 + 2] += m; P[Q0 + 5] += m; } if (rowState[rp + 1] === 1) { P[Q0 + COLS * 3 + 2] += m; P[Q0 + COLS * 3 + 5] += m; } QZ[q] += m; }
                  else P[p * 3 + 2] += m; }
                if (wq) { const n2 = l1 * l1 + l2 * l2 + l3 * l3, k = side * pen * wq / n2;
                  if (rowState[(T1 / 3 / COLS) | 0] === 1) P[T1 + 2] -= k * l1; if (rowState[(T2 / 3 / COLS) | 0] === 1) P[T2 + 2] -= k * l2; if (rowState[(T3 / 3 / COLS) | 0] === 1) P[T3 + 2] -= k * l3; }
                break;
              }
            }
          }
        }
      }
    }

    let stick = 0, wavePh = 0, calmT = -1e9;
    // the printer is solid: torn-off paper can't be pushed back up through the slot. It stops at the mouth where the receipt
    // comes out (and there it meets the hanging receipt, which the collisions above make give way)
    // (measured where the paper is drawn: paper lifted toward you is drawn a touch larger, so it must stop a touch lower to look right)
    const MOUTH = 30, mouthY = (z) => H / 2 + (slotY + 2 - H / 2) * (F - z) / F;
    function printerBox() {
      const x0 = slotX - pw / 2 - MOUTH, x1 = slotX + pw / 2 + MOUTH;
      for (let r = 0; r <= topTear; r++) { if (rowState[r] !== 1) continue;
        for (let c = 0; c < COLS; c++) { const i = (r * COLS + c) * 3, z = P[i + 2], s = F / (F - z), sx = W / 2 + (P[i] - W / 2) * s, sy = H / 2 + (P[i + 1] - H / 2) * s;
          if (sx > x0 && sx < x1 && sy < slotY + 2 && sy > slotY - 110) { const m = mouthY(z); P[i + 1] = m; if (Ov[i + 1] > m) Ov[i + 1] = m; Ov[i] += (P[i] - Ov[i]) * .35; } } } }
    function step(dt) {
      const g = 1850 * dt * dt, cs = pw / (COLS - 1);
      // feed: the printer ratchets out in small bursts; visual feed eases toward it
      // a cheap thermal printer: uneven ratchets, now and then a catch where the paper sticks, now and then a skip
      let burst = 0;
      if (printing && Lj < Lt) {
        if (stick > 0) stick -= dt;
        else if (Math.random() < dt * 1.3) stick = .07 + Math.random() * .2;
        else if (Math.random() < .5) { burst = 1; const f = Math.random() < dt * 2.2 ? 16 + Math.random() * 14 : 5 + Math.random() * 11; Lj = Math.min(Lt, Lj + f); sfx("feed", f); }
      }
      if (Lj >= Lt && printing) { printing = false; o.onPrinted && o.onPrinted(); }
      // close to ripping, the paper stretches a few pixels out of the slot and trembles under the strain
      // tension builds over the last stretch of the roll, then the strain past its end takes it to breaking
      const endK = extraRoll > 0 ? Math.max(0, Math.min(1, 1 - (Lmax - Lj) / (extraRoll * .3))) : 0, sk = Math.min(1, endK * .35 + Math.min(1, strain / STRAIN) * .65), give = sk * sk * 20;
      const Lp = Lv; Lv += (Lj + give - Lv) * .3;
      if (sk > .25) for (let r = topTear + 1; r < nRows; r++) { if (rowState[r] !== 1) continue; const j = (Math.random() - .5) * sk * .5; for (let c = 0; c < COLS; c++) Ov[(r * COLS + c) * 3] += j; }
      // scrolling slides the receipt up; the top bunches loosely under the slot
      // it can always be pushed up, however short it is, until only a little still hangs below the pile
      const hang = Lv - (topTear + 1) * ROW; api.rmax = Math.max(0, hang - 24); strain *= Math.pow(.993, dt * 120);   // the strain eases off over about a second
      Rt = Math.min(Rt, api.rmax); const Rp = Rv; { const d = (Rt - Rv) * .09; Rv += Math.max(-6, Math.min(6, d)); } if (Rv < .5 && Rt === 0) Rv = 0;
      // the hanging part moves with the push, so scrolling slides the receipt rather than yanking it
      // stiff paper: what the printer feeds out pushes the hanging part down with it
      if (Rv !== Rp || Lv !== Lp) { const dY = (Lv - Lp) * (performance.now() - pullT < 250 ? .95 : .55) + (Rv ? bunchH(Rv) - Rv : 0) - (Rp ? bunchH(Rp) - Rp : 0);
        for (let r = topTear + 1; r < nRows; r++) { if (rowState[r] !== 1 || r * ROW >= Math.min(Lv, Lp) - Math.max(Rv, Rp)) continue; for (let c = 0; c < COLS; c++) { const i = (r * COLS + c) * 3 + 1; P[i] += dY; Ov[i] += dY; } } }
      // printing shakes the sheet: a ripple runs down it, it twists a little about its length and the free end sways, all driven by
      // the ratchets (harder on a big burst, nothing while it's stuck); the moment the feed stops it's damped back to hanging
      if (printing && !(performance.now() - pullT < 250)) { const sp = Math.min(1.6, Math.max(0, Lv - Lp) / (dt * 420)); wavePh += dt * (.6 + .4 * sp);
        if (sp > 0) { const top = Lv - Rv, A = 14 * sp * dt, B = 16 * sp * dt, C = 3.5 * sp * dt, tw = Math.sin(wavePh * 3.3 + 1.3) + .5 * Math.sin(wavePh * 7.1), sw = Math.sin(wavePh * 2.1) + .4 * Math.sin(wavePh * 5.3 + 2);
          for (let r = topTear + 1; r < nRows; r++) { if (rowState[r] !== 1 || r * ROW >= top) continue; const d = top - r * ROW, env = Math.min(1, d / 90), far = Math.min(1, d / 420);
            const rz = A * Math.sin(wavePh * 9 - d / 48) * env;
            for (let c = 0; c < COLS; c++) { const i = (r * COLS + c) * 3, off = (c - (COLS - 1) / 2) / ((COLS - 1) / 2); Ov[i + 2] -= rz + B * tw * off * far; Ov[i] -= C * sw * far; } } } }
      if (printing) calmT = performance.now();
      if (burst) { const kz = (Math.random() - .5) * 1.2, kx = (Math.random() - .5) * 1.1;
        for (let r = topTear + 1; r < nRows; r++) { if (rowState[r] !== 1) continue; const w = Math.min(1, (Lv - r * ROW) / 400);
          for (let c = 0; c < COLS; c++) { const i = (r * COLS + c) * 3; Ov[i] -= kx * w; Ov[i + 2] -= kz * w; } } }
      // sliding the receipt up gathers the top into loose pleats under the slot (still attached to the printer)
      coil = null;
      if (Rv >= .5) coil = bunchPath(Rv, cs);
      for (let r = 0; r < nRows; r++) {
        if (rowState[r] === 2) continue;
        const u = r * ROW, attached = r > topTear, pinned = attached && u >= Lv, coiled = attached && !pinned && coil && u >= Lv - Rv;
        rowState[r] = pinned || coiled ? 0 : 1;
        if (coiled) { const q = coil.at(Lv - u);
          for (let c = 0; c < COLS; c++) { const i = (r * COLS + c) * 3;
            Ov[i] = P[i]; Ov[i + 1] = P[i + 1]; Ov[i + 2] = P[i + 2];
            P[i] = slotX - pw / 2 + c * cs; P[i + 1] = q[c * 2]; P[i + 2] = q[c * 2 + 1]; } }
        if (pinned) for (let c = 0; c < COLS; c++) { const i = (r * COLS + c) * 3; Ov[i] = P[i]; Ov[i + 1] = P[i + 1]; Ov[i + 2] = P[i + 2]; P[i] = slotX - pw / 2 + c * cs; P[i + 1] = slotY - (u - Lv); P[i + 2] = 0; }
      }
      // a fast rip used to whip the corner in your hand through the rest of the sheet: the hand can only drag a torn piece as fast as paper follows
      const heldPiece = hold && ((hold.i / COLS) | 0) <= topTear ? pieceOf[(hold.i / COLS) | 0] : -1;
      // integrate free particles: gravity, damping, air resistance across the sheet, slight curl
      // for a second after printing (nobody holding it) the hanging receipt is damped harder, so it swings back to hanging quickly
      const sinceP = performance.now() - calmT, calmNow = !hold && !printing && sinceP < 1400, dampC = .978 - .05 * Math.min(1, sinceP / 150) * (1 - sinceP / 1400);
      const hangK = hold ? 0 : printing ? .003 : sinceP < 1400 ? .009 : 0;
      for (let r = 0; r < nRows; r++) {
        if (rowState[r] !== 1) continue;
        const hang = r > topTear ? hangK : 0, gr = r <= topTear ? g * 1.14 : g;   // torn pieces drop a little quicker than the hanging receipt sways
        for (let c = 0; c < COLS; c++) {
          const p = r * COLS + c, i = p * 3;
          const dm = calmNow && r > topTear ? dampC : .978; let vx = (P[i] - Ov[i]) * dm, vy = (P[i + 1] - Ov[i + 1]) * dm, vz = (P[i + 2] - Ov[i + 2]) * dm;

          const nx = Nm[i], ny = Nm[i + 1], nz = Nm[i + 2], vn = vx * nx + vy * ny + vz * nz;
          vx -= nx * vn * .16; vy -= ny * vn * .16; vz -= nz * vn * .16;
          Ov[i] = P[i]; Ov[i + 1] = P[i + 1]; Ov[i + 2] = P[i + 2];
          const off = (c - (COLS - 1) / 2) / ((COLS - 1) / 2);
          P[i] += vx; P[i + 1] += vy + gr; P[i + 2] += vz + off * off * 18 * dt * dt;
          if (hang) P[i + 2] -= P[i + 2] * hang;   // the sheet's own stiffness eases it back to hanging flat
        }
      }
      // hanging paper can't be pushed up into itself: lifting it toward the printer gives way like a rubber band
      // once the held point is a little over halfway up the paper above it
      let ty = hold ? hold.y : 0;
      if (hold && heldPiece >= 0 && Math.abs(hold.x - slotX) < pw / 2 + MOUTH) { const m = mouthY(hold.z); if (ty < m) ty = m; }   // a torn piece stops at the printer's mouth
      if (hold && heldPiece < 0) { const hr = (hold.i / COLS) | 0, slack = Rv > .5 ? Math.max(0, Rv - bunchH(Rv)) : 0;
        const yMin = slotY + Math.max(12, (Lv - hr * ROW - slack) * .7); if (ty < yMin) ty = yMin - (yMin - ty) * .12; }
      const pull = (f, fz) => { const i = hold.i * 3; let dx = (hold.x - P[i]) * f, dy = (ty - P[i + 1]) * f;
        { const l = Math.hypot(dx, dy), m = 14; if (l > m) { dx *= m / l; dy *= m / l; } }
        if (heldPiece < 0 && dy < -3) dy = -3;   // hanging paper rises slower than it falls: a fast shove up can't crumple it   // and nothing in the hand moves faster than paper follows
        P[i] += dx; P[i + 1] += dy; if (fz) P[i + 2] += (hold.z - P[i + 2]) * fz; };
      if (hold) pull(.55, .3);
      for (let it = 0; it < 7; it++) {
        for (let k = 0; k < nC; k++) {
          if (cOff[k]) continue; const ra = rowState[crmin[k]], rb = rowState[crmax[k]];
          if (ra === 2 || rb === 2 || (ra === 0 && rb === 0)) continue;
          const a = ci[k] * 3, b = cj[k] * 3, fa = rowState[(ci[k] / COLS) | 0] === 0, fb = rowState[(cj[k] / COLS) | 0] === 0;
          const dx = P[b] - P[a], dy = P[b + 1] - P[a + 1], dz = P[b + 2] - P[a + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
          const diff = (d - crest[k]) / d * ck[k];
          const wa = fa ? 0 : fb ? 1 : .5, wb = fb ? 0 : fa ? 1 : .5;
          P[a] += dx * diff * wa; P[a + 1] += dy * diff * wa; P[a + 2] += dz * diff * wa;
          P[b] -= dx * diff * wb; P[b + 1] -= dy * diff * wb; P[b + 2] -= dz * diff * wb;
        }
        if (hold) pull(.5, 0);
        if (it === 3) collide(1.2);
      }
      collide(2.5);
      // the wall
      for (let r = 0; r < nRows; r++) { if (rowState[r] !== 1) continue; for (let c = 0; c < COLS; c++) { const i = (r * COLS + c) * 3; if (P[i + 2] < WALL + 2) { P[i + 2] = WALL + 2; Ov[i] += (P[i] - Ov[i]) * .2; Ov[i + 1] += (P[i + 1] - Ov[i + 1]) * .2; } } }
      printerBox();
      // paper doesn't stretch: walk down each column from the printer and hold every row at its rest length
      for (let r = nRows - 2; r >= 0; r--) { if (rowState[r] !== 1) continue; 
        for (let c = 0; c < COLS; c++) { const k = vk[r * COLS + c]; if (cOff[k]) continue; const a = (r * COLS + c) * 3, b = a + COLS * 3;
          const dx = P[a] - P[b], dy = P[a + 1] - P[b + 1], dz = P[a + 2] - P[b + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz), L = crest[k] * 1.004;
          if (d > L) { const f = L / d, nx = P[b] + dx * f, ny = P[b + 1] + dy * f, nz = P[b + 2] + dz * f;
            Ov[a] += nx - P[a]; Ov[a + 1] += ny - P[a + 1]; Ov[a + 2] += nz - P[a + 2]; P[a] = nx; P[a + 1] = ny; P[a + 2] = nz; } } }
      collide(); printerBox();
      // a torn receipt in the hand drops once it's pulled out past either side of the printer
      if (hold && heldPiece >= 0) { const hx = P[hold.i * 3], edge = pw / 2 + 22;
        if (hx < slotX - edge || hx > slotX + edge) { hold = null; calm(heldPiece); } }
      // pulling: straight down feeds more paper; at an angle against the tear bar it tears
      if (hold) {
        const r = (hold.i / COLS) | 0, c = hold.i % COLS;
        if (r > topTear) {
          const slack = Rv > .5 ? Math.max(0, Rv - bunchH(Rv)) : 0;
          const chain = Lv - r * ROW - slack, dx = hold.x - (slotX - pw / 2 + c * cs), dy = hold.y - slotY, excess = Math.hypot(dx, dy) - chain;
          if (excess > 6) {
            const straight = dy > 0 && Math.abs(dx) < dy * .45;
            if (straight && Rt > 0) { Rt = Math.max(0, Rt - Math.min(excess * .4, 18)); sfx("pull", 4); }
            else if (straight && Lj < Lmax) { const f = Math.min(excess * .3, 16, Lmax - Lj); sfx("pull", f); Lj += f; Lv += f; Lt = Math.max(Lt, Lj); }
            else if (excess > (straight ? 70 : 42)) tearAt(Math.floor((Lv - 1) / ROW));
          }
          for (let rr = Math.max(0, r - 2); rr <= r + 2 && excess > 0; rr++) for (let cc = 0; cc < COLS; cc++) Cr[rr * COLS + cc] = Math.min(.4, Cr[rr * COLS + cc] + .002);
        }
      }
      // torn pieces that have left the screen stop simulating
      for (let r = 0; r <= topTear; r++) { if (rowState[r] === 2) continue; let gone = true; for (let c = 0; c < COLS; c++) if (P[(r * COLS + c) * 3 + 1] < H + 200) { gone = false; break; } if (gone) rowState[r] = 2; }
    }

    function normals() {
      for (let r = 0; r < nRows; r++) { if (rowState[r] === 2) continue; for (let c = 0; c < COLS; c++) {
        const i = r * COLS + c, l = r * COLS + Math.max(0, c - 1), rt = r * COLS + Math.min(COLS - 1, c + 1), dn = Math.max(0, r - 1) * COLS + c, up = Math.min(nRows - 1, r + 1) * COLS + c;
        const tx = [P[rt * 3] - P[l * 3], P[rt * 3 + 1] - P[l * 3 + 1], P[rt * 3 + 2] - P[l * 3 + 2]], ty = [P[up * 3] - P[dn * 3], P[up * 3 + 1] - P[dn * 3 + 1], P[up * 3 + 2] - P[dn * 3 + 2]];
        let nx = ty[1] * tx[2] - ty[2] * tx[1], ny = ty[2] * tx[0] - ty[0] * tx[2], nz = ty[0] * tx[1] - ty[1] * tx[0]; const m = Math.hypot(nx, ny, nz) || 1;
        Nm[i * 3] = nx / m; Nm[i * 3 + 1] = ny / m; Nm[i * 3 + 2] = nz / m; } }
    }
    const proj = (i) => { const z = P[i * 3 + 2], s = F / (F - z); return [W / 2 + (P[i * 3] - W / 2) * s, H / 2 + (P[i * 3 + 1] - H / 2) * s]; };

    function buildIndex() {
      let n = 0; const vis = (r) => rowState[r] !== 2 && (r <= topTear || r * ROW <= Lv + ROW * 2);
      for (let r = 0; r < nRows - 1; r++) {
        if (!vis(r) || !vis(r + 1) || tears.includes(r)) continue;
        for (let c = 0; c < COLS - 1; c++) { const a = r * COLS + c, b = a + 1, d = a + COLS, e = d + 1; idx[n++] = a; idx[n++] = b; idx[n++] = d; idx[n++] = b; idx[n++] = e; idx[n++] = d; }
      }
      idxLen = n;
    }

    const bindMesh = () => { [[bP, "aP", 3], [bN, "aN", 3], [bC, "aC", 1], [bXU, "aXU", 2]].forEach(([b, n, k]) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(att(n)); gl.vertexAttribPointer(att(n), k, gl.FLOAT, false, 0, 0); }); };
    function draw() {
      gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.bindBuffer(gl.ARRAY_BUFFER, bP); gl.bufferData(gl.ARRAY_BUFFER, P, gl.DYNAMIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, bN); gl.bufferData(gl.ARRAY_BUFFER, Nm, gl.DYNAMIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, bC); gl.bufferData(gl.ARRAY_BUFFER, Cr, gl.DYNAMIC_DRAW);
      bindMesh();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bI); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx.subarray(0, idxLen), gl.DYNAMIC_DRAW);
      gl.uniform2f(U.res, W, H); gl.uniform2f(U.ext, extT, extB); gl.uniform1f(U.pw, pw);
      const E = new Float32Array(16); tears.slice(-8).forEach((k, n) => { E[n * 2] = k * ROW; E[n * 2 + 1] = (k + 1) * ROW; }); if (tears[0] === -1 && tears.length <= 8) { E[0] = -1e4; E[1] = 0; }
      gl.uniform1fv(U.e, E); gl.uniform1i(U.ne, Math.min(8, tears.length));
      // a hint (touch screens): each tappable line pulses in turn, then the laser sweeps the barcode once
      let hv = hoverItem && hoverItem.kind === "item" ? hoverItem : null, ha = hv ? 1 : 0, hs = null;
      if (hint && !hv) { const t = performance.now() - hint.t0, n = hint.list.length;
        hint.list.forEach((it, k) => { const l = (t - k * 230) / 440; if (l > 0 && l < 1) { const a = Math.sin(Math.PI * l) * .78; if (a > ha) { ha = a; hv = it; } } });
        if (hint.scan) { const l = (t - n * 230 - 150) / 800; if (l > 0 && l < 1) hs = hint.scan.u1 - (hint.scan.u1 - hint.scan.u0) * (l < .5 ? 2 * l * l : 1 - 2 * (1 - l) * (1 - l)); }
        if (t > n * 230 + 1100) hint = null; }
      gl.uniform3f(U.hov, hv ? hv.u0 : -1, hv ? hv.u1 : -1, ha);
      // pulling the trigger: the beam cuts out for an instant, then fires back a touch brighter
      const be = performance.now() - blinkT, bl = be < 110 ? 0 : be < 210 ? 1.35 : 1;
      laser += ((scanItem || hs != null || be < 500 ? 1 : 0) - laser) * .25; if (scanItem) laserU = scanU; else if (hs != null) laserU = hs;
      const lv = be < 210 ? bl : laser * (.93 + Math.random() * .07);
      gl.uniform4f(U.scan, 0, 0, laserU, lv > .01 ? lv : 0);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(U.t, 0);
      // the shadow on the wall: the silhouette, cast to the right of the paper and only a little down (further the more the paper stands off the
      // wall), blurred three times each way at a quarter size into one smooth falloff, then laid under the paper
      shadowTargets();
      gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
      gl.bindFramebuffer(gl.FRAMEBUFFER, shF[0]); gl.viewport(0, 0, shW, shH); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(U.mode, 1); gl.uniform2f(U.sh, .2, .08); gl.uniform2f(U.j, 4, 2); gl.uniform1f(U.a, 1);
      gl.drawElements(gl.TRIANGLES, idxLen, gl.UNSIGNED_SHORT, 0);
      gl.useProgram(bp); gl.bindBuffer(gl.ARRAY_BUFFER, bQ); gl.enableVertexAttribArray(aQ); gl.vertexAttribPointer(aQ, 2, gl.FLOAT, false, 0, 0);
      gl.activeTexture(gl.TEXTURE1); gl.uniform1i(BU.s, 1); gl.uniform1f(BU.m, 0);
      const sp = 1.2;
      for (let k = 0; k < 6; k++) { const from = k % 2, to = 1 - from; gl.bindFramebuffer(gl.FRAMEBUFFER, shF[to]); gl.bindTexture(gl.TEXTURE_2D, shT[from]);
        gl.uniform2f(BU.d, k % 2 ? 0 : sp / shW, k % 2 ? sp / shH : 0); gl.drawArrays(gl.TRIANGLES, 0, 3); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindTexture(gl.TEXTURE_2D, shT[0]);
      gl.uniform1f(BU.m, 1); gl.uniform1f(BU.a, (o.shadow ?? 1) * .46); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.activeTexture(gl.TEXTURE0); gl.useProgram(pr); bindMesh();
      gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.uniform1f(U.mode, 0); gl.drawElements(gl.TRIANGLES, idxLen, gl.UNSIGNED_SHORT, 0);
    }

    // ---------- input ----------
    function hit(mx, my) {
      for (let i = 0; i < N; i++) { const r = (i / COLS) | 0; if (rowState[r] === 2) continue; const q = proj(i); sx[i] = q[0]; sy[i] = q[1]; }
      for (let k = idxLen - 3; k >= 0; k -= 3) {
        const a = idx[k], b = idx[k + 1], c = idx[k + 2];
        const d = (sy[b] - sy[c]) * (sx[a] - sx[c]) + (sx[c] - sx[b]) * (sy[a] - sy[c]); if (Math.abs(d) < 1e-6) continue;
        const l1 = ((sy[b] - sy[c]) * (mx - sx[c]) + (sx[c] - sx[b]) * (my - sy[c])) / d, l2 = ((sy[c] - sy[a]) * (mx - sx[c]) + (sx[a] - sx[c]) * (my - sy[c])) / d, l3 = 1 - l1 - l2;
        if (l1 < 0 || l2 < 0 || l3 < 0) continue;
        const cs = pw / (COLS - 1), U_ = (i) => ((i / COLS) | 0) * ROW, X_ = (i) => (i % COLS) * cs;
        const u = l1 * U_(a) + l2 * U_(b) + l3 * U_(c), x = l1 * X_(a) + l2 * X_(b) + l3 * X_(c);
        const best = [a, b, c][[l1, l2, l3].indexOf(Math.max(l1, l2, l3))];
        return { u, x, i: best };
      }
      return null;
    }
    const itemAt = (h) => h && items.find((it) => h.u >= it.u0 && h.u <= it.u1 && (it.u0 > Lv - 2000) && h.u < Lv) || null;
    let down = null, last = null, laserT;
    function unproj(mx, my, z) { const s = (F - z) / F; return [W / 2 + (mx - W / 2) * s, H / 2 + (my - H / 2) * s]; }
    api.rmax = 0;
    // scrolling: down pushes the receipt up into a loose pile under the slot; up lets it back down, and once it's all
    // hanging, keeps going: more paper pulls out of the printer, and past the end of the roll it rips off at the blade

    // a gesture is one swipe (finger down to up) or one run of wheel events (a trackpad's momentum included)
    let gest = { t: 0, bunched: 0, pulled: 0, fromBunch: false, atEnd: false, dir: 0, lastA: 0, decay: false }, pullT = 0;
    const newGesture = () => { gest = { t: performance.now(), bunched: 0, pulled: 0, fromBunch: Rt > 0, atEnd: Lj >= Lmax - 3, dir: 0, lastA: 0, decay: false }; };
    const STRAIN = 200;
    // d: scroll amount (down > 0); hx: the hand's sideways motion, so a slanted pull swings the paper that way
    function scrollBy(d, hx = 0) {
      const dir = Math.sign(d); if (dir && gest.dir && dir !== gest.dir) newGesture(); if (dir) gest.dir = dir; gest.t = performance.now();
      if (d > 0) {   // bunching resists: one gesture pushes up at most about a third of the receipt
        strain = 0; const cap = Math.max(110, api.rmax * .35), add = Math.min(d * .4, 32, cap - gest.bunched);
        if (add > 0) { gest.bunched += add; Rt = Math.max(0, Math.min(api.rmax, Rt + add)); } return; }
      if (Rt > 0) { Rt = Math.max(0, Rt + d); return; }
      if (gest.fromBunch) return;                                 // unbunching settles at hanging; pulling out takes a fresh gesture
      if (topTear + 1 >= Math.floor((Lv - 1) / ROW)) return;   // nothing hanging yet
      // the roll resists: paper only gives a little at a time, and stiffer the further it's out; ripping takes a firm pull
      // each gesture draws out a modest length at most, eased (no sudden cascade); it can only rip if the paper was already all the way out
      if (Lj < Lmax) { const left = (Lmax - Lj) / Math.max(1, extraRoll), cap = Math.max(70, extraRoll * .32) - gest.pulled,
          f = Math.min(-d * (.16 + .16 * left), 4 + 8 * left, Lmax - Lj, cap);
        if (f > 0) { gest.pulled += f; Lj += f; Lt = Math.max(Lt, Lj); pullT = performance.now(); sfx("pull", f); swing(hx); } }
      else if (!gest.atEnd) return;
      else { swing(hx); if ((strain += -d * .7) > STRAIN) { strain = 0; tearAt(Math.floor((Lv - 1) / ROW)); } else sfx("pull", 1.5); }
    }
    // nudge the hanging paper sideways with the pull, more toward its free end
    function swing(hx) { let k = Math.max(-.3, Math.min(.3, hx * .02)); if (Math.abs(k) < .01) return; k = Math.sign(k) * Math.min(Math.abs(k), 2 - (gest.sw || 0)); if (k * Math.sign(k) <= 0) return; gest.sw = (gest.sw || 0) + Math.abs(k);   // a slight angle: a little swing per swipe
      for (let r = topTear + 1; r < nRows; r++) { if (rowState[r] !== 1) continue; const w = Math.min(1, (Lv - r * ROW) / 320); for (let c = 0; c < COLS; c++) Ov[(r * COLS + c) * 3] -= k * w; } }
    addEventListener("wheel", (e) => { if (o.blocked && o.blocked()) return; const a = Math.abs(e.deltaY); if (performance.now() - gest.t > 110 || (gest.decay && a > gest.lastA * 1.7 && a > 8)) newGesture();
      gest.decay = a < gest.lastA; gest.lastA = a; const u = e.deltaMode === 1 ? 16 : 1; scrollBy(e.deltaY * u, -e.deltaX * u); }, { passive: true });
    // two fingers mean a pinch-zoom: the paper lets go so the gesture belongs to the browser
    const fingers = new Set(), letGo = () => { down = null; hold = null; scanItem = null; hoverItem = null; document.body.style.cursor = ""; };
    addEventListener("pointercancel", (e) => { fingers.delete(e.pointerId); letGo(); });
    addEventListener("pointerdown", (e) => {
      if (e.pointerType === "touch") { fingers.add(e.pointerId); if (fingers.size > 1) return letGo(); }
      if (o.blocked && o.blocked()) return;
      const h = hit((e.clientX + scrollX), (e.clientY + scrollY)), touch = e.pointerType === "touch"; if (!h && !touch) return;
      // a finger on the barcode shows the laser where it lands (there's no hover on touch screens)
      if (touch && h) { const it = itemAt(h); if (it && it.kind === "scan") { clearTimeout(laserT); scanItem = it; scanU = h.u; } else if (it) { clearTimeout(laserT); hoverItem = it; hint = null; } }
      e.preventDefault(); newGesture(); const r = h ? (h.i / COLS) | 0 : 0; down = { x: (e.clientX + scrollX), y: (e.clientY + scrollY), ly: (e.clientY + scrollY), h, moved: false, pinned: !h || rowState[r] === 0, touch, mode: touch ? null : "grab",
        bunch: !!h && rowState[r] === 0 && r > topTear && r * ROW < Lv && Rv >= .5 };
      document.body.style.cursor = "grabbing";
    });
    addEventListener("pointermove", (e) => {
      if (down) {
        // the bunched pile: a sideways yank tears at the blade; up and down slides the pile like scrolling
        if (down.bunch) { const dx = (e.clientX + scrollX) - down.x, dy = (e.clientY + scrollY) - down.y;
          if (Math.abs(dx) > 26 && Math.abs(dx) > Math.abs(dy) * .9) { down.bunch = false; down.moved = true; down.mode = "grab"; down.pinned = false;
            const gi = down.h.i, gz = P[gi * 3 + 2]; tearAt(Math.floor((Lv - 1) / ROW));
            // the freed pile carries the yank's momentum, and the grabbed point stays in the hand
            const kx = Math.max(-14, Math.min(14, dx * .12));
            for (let r = 0; r < nRows; r++) { if (r > topTear || rowState[r] === 2) continue; for (let c = 0; c < COLS; c++) Ov[(r * COLS + c) * 3] -= kx * .5; }
            const [hx, hy] = unproj((e.clientX + scrollX), (e.clientY + scrollY), gz); hold = { i: gi, x: hx, y: hy, z: Math.max(gz, 8) }; return; }
          if (!down.touch && down.mode === "grab" && Math.abs(dy) > 6 && Math.abs(dy) > Math.abs(dx)) down.mode = "scroll"; }
        if (down.touch && !down.mode && Math.hypot((e.clientX + scrollX) - down.x, (e.clientY + scrollY) - down.y) > 6) down.mode = (down.pinned || Math.abs((e.clientY + scrollY) - down.y) > Math.abs((e.clientX + scrollX) - down.x) * 1.3) ? "scroll" : "grab";
        if (down.touch && down.mode) { scanItem = null; hoverItem = null; }
        if (down.mode === "scroll") { down.moved = true; scrollBy(-((e.clientY + scrollY) - down.ly), (e.clientX + scrollX) - (down.lx ?? down.x)); down.ly = (e.clientY + scrollY); down.lx = (e.clientX + scrollX); return; }
        if (down.mode !== "grab") return;
        if (!down.moved && Math.hypot((e.clientX + scrollX) - down.x, (e.clientY + scrollY) - down.y) > 5 && !down.pinned) { down.moved = true; hold = { i: down.h.i, x: 0, y: 0, z: P[down.h.i * 3 + 2] }; hoverItem = null; }
        if (hold) { const [x, y] = unproj((e.clientX + scrollX), (e.clientY + scrollY), hold.z); hold.x = x; hold.y = y; hold.z = Math.max(hold.z, 8); }
        return;
      }
      // a passing cursor stirs the air a little
      if (last) { const vx = (e.clientX + scrollX) - last.x, vy = (e.clientY + scrollY) - last.y;
        for (let r = 0; r < nRows; r++) { if (rowState[r] !== 1) continue; for (let c = 0; c < COLS; c++) { const i = (r * COLS + c) * 3, dx = P[i] - (e.clientX + scrollX), dy = P[i + 1] - (e.clientY + scrollY), d2 = dx * dx + dy * dy; if (d2 < 8100) { const f = (1 - d2 / 8100) * .05; Ov[i] -= vx * f; Ov[i + 1] -= vy * f * .6; Ov[i + 2] -= Math.hypot(vx, vy) * f * .4; } } } }
      last = { x: (e.clientX + scrollX), y: (e.clientY + scrollY) };
      const h = hit((e.clientX + scrollX), (e.clientY + scrollY)), it = itemAt(h);
      hoverItem = it; scanItem = it && it.kind === "scan" ? it : null; if (scanItem) scanU = h.u;
      document.body.style.cursor = it ? "pointer" : h ? "grab" : "";
    });
    addEventListener("pointerup", (e) => {
      fingers.delete(e.pointerId);
      if (down && down.touch && (scanItem || hoverItem)) { clearTimeout(laserT); laserT = setTimeout(() => { if (!down) { scanItem = null; hoverItem = null; } }, scanItem ? 900 : 420); }
      if (down && !down.moved && down.h) { const it = itemAt(down.h); if (it) { o.onItem && o.onItem(it.id); } }
      if (hold && ((hold.i / COLS) | 0) <= topTear) calm(pieceOf[(hold.i / COLS) | 0]);
      down = null; hold = null; document.body.style.cursor = "";
    });
    let raf, lastT = performance.now();
    let trimN = 0;
    function frame(t) { const dt = Math.min(1 / 30, (t - lastT) / 1000); lastT = t; if (++trimN % 30 === 0) trimHidden(); step(dt / 2); step(dt / 2); normals(); buildIndex(); sfxMotion(); draw(); raf = requestAnimationFrame(frame); }
    api.start = (layout) => { cancelAnimationFrame(raf); build(layout); normals(); buildIndex(); lastT = performance.now(); raf = requestAnimationFrame(frame); };
    api.settleNow = () => { Lj = Lv = Lt; settle(); };
    api.blink = () => { blinkT = performance.now(); };
    api.state = () => ({ Lv, Lt, Ucur, topTear, printing, Rv, Rt, bunch: coil && coil.hB, slotY, held: !!hold });
    api.tex = () => T;
    api.hover = () => hoverItem && hoverItem.id;
    api.hint = () => { const mine = items.filter((it) => it.u0 >= lastU0 && it.u1 <= Lv);
      hint = { t0: performance.now(), list: mine.filter((it) => it.kind === "item").sort((a, b) => b.u0 - a.u0), scan: mine.find((it) => it.kind === "scan") || null };
      return hint.list.length * 230 + (hint.scan ? 950 : 210); };   // how long the pulses (and the scan) take, in ms
    api.hitAt = (x, y) => !!hit(x + scrollX, y + scrollY);
    window.__paper = api;
    return api;
  };
})();
