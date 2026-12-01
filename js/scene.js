/* =====================================================================
   SYGNELS — hero 3D scene (Three.js r149, global THREE)
   A vintage oscilloscope standing on a printed circuit board, with an
   analog meter and discrete components. Everything is procedural, so no
   model or texture files are needed and nothing can 404.
   Exposes window.SygnelsScene.init(container, opts) -> { ok, destroy }
   ===================================================================== */
(function () {
  'use strict';

  var PAL = { cream: '#efe4cc', amber: '#ffb02e', green: '#5fd38d', teal: '#3cc6c6', red: '#c9483c' };

  /* ---------- shared waveform drawing (also used by the 2D fallback) ---------- */
  function drawScope(ctx, w, h, t, opts) {
    opts = opts || {};
    ctx.fillStyle = '#041009';
    ctx.fillRect(0, 0, w, h);
    // graticule
    ctx.strokeStyle = 'rgba(95,211,141,.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (var i = 1; i < 10; i++) { var x = Math.round(w * i / 10) + .5; ctx.moveTo(x, 0); ctx.lineTo(x, h); }
    for (var j = 1; j < 8; j++) { var y = Math.round(h * j / 8) + .5; ctx.moveTo(0, y); ctx.lineTo(w, y); }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(95,211,141,.34)';
    ctx.beginPath(); ctx.moveTo(0, h / 2 + .5); ctx.lineTo(w, h / 2 + .5); ctx.moveTo(w / 2 + .5, 0); ctx.lineTo(w / 2 + .5, h); ctx.stroke();
    // centre-axis ticks
    ctx.strokeStyle = 'rgba(95,211,141,.5)';
    ctx.beginPath();
    for (var k = 0; k <= 50; k++) { var tx = w * k / 50, th = k % 5 === 0 ? 7 : 3; ctx.moveTo(tx, h / 2 - th); ctx.lineTo(tx, h / 2 + th); }
    ctx.stroke();
    // trace: a carrier with a slow amplitude envelope
    var mid = h / 2, amp = h * 0.28;
    function trace(color, width, blur, off) {
      ctx.save();
      ctx.shadowColor = color; ctx.shadowBlur = blur;
      ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineJoin = 'round';
      ctx.beginPath();
      for (var px = 0; px <= w; px += 2) {
        var u = px / w;
        var env = 0.62 + 0.38 * Math.sin(u * 3.1 + t * 0.7 + off);
        var phase = u * 26 - t * 3.2 + off;
var v;

if (opts.mode === 1) {
  v = Math.sin(phase) * env +
      Math.sin(u * 85 + t * 9) * 0.32;
}
else if (opts.mode === 2) {
  v = Math.sin(phase) > 0 ? 0.8 : -0.8;
  v += Math.sin(u * 120 + t * 15) * 0.12;
}
else {
  v = Math.sin(phase) * env +
      0.22 * Math.sin(u * 61 + t * 1.3);
}
        var yy = mid - v * amp;
        if (px === 0) ctx.moveTo(px, yy); else ctx.lineTo(px, yy);
      }
      ctx.stroke(); ctx.restore();
    }
    trace('rgba(95,211,141,.9)', 2.4, 14, 0);
    if (!opts.single) trace('rgba(255,176,46,.55)', 1.4, 8, 1.7);
    // readouts
    ctx.font = '600 ' + Math.round(h * 0.052) + 'px ui-monospace, Menlo, Consolas, monospace';
    ctx.fillStyle = 'rgba(95,211,141,.85)';
    ctx.textBaseline = 'top';
    ctx.fillText('CH1  2V/div', w * 0.04, h * 0.04);
    ctx.fillStyle = 'rgba(255,176,46,.85)';
    ctx.fillText('CH2  1V/div', w * 0.04, h * 0.04 + h * 0.07);
    ctx.fillStyle = 'rgba(239,228,204,.8)';
    ctx.textAlign = 'right';
    ctx.fillText('5ms   TRIG\u2009\u25B2', w * 0.96, h * 0.04);
    ctx.textBaseline = 'bottom';
    ctx.fillText("SYGNELS'26", w * 0.96, h * 0.96);
    ctx.textAlign = 'left';
    // faint scan line sweeping down
    var sy = ((t * 0.12) % 1) * h;
    var g = ctx.createLinearGradient(0, sy - 30, 0, sy + 30);
    g.addColorStop(0, 'rgba(95,211,141,0)'); g.addColorStop(.5, 'rgba(95,211,141,.05)'); g.addColorStop(1, 'rgba(95,211,141,0)');
    ctx.fillStyle = g; ctx.fillRect(0, sy - 30, w, 60);
  }

  function canvasTex(c) {
    var t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding;
    t.anisotropy = 4;
    return t;
  }
  function mk(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  /* ---------- detail textures ---------- */
  // PCB traces live in world units so the travelling pulse can follow a drawn trace.
  var PCB_W = 9.6, PCB_D = 6.4;
  var PULSE_PATH = [[-4.6, 2.75], [-2.7, 2.75], [-2.2, 2.25], [2.1, 2.25], [2.6, 1.75], [2.6, -0.9], [3.3, -1.6], [4.6, -1.6]];
  var TRACES = [
    PULSE_PATH,
    [[-4.6, 2.0], [-3.4, 2.0], [-3.0, 1.6], [-3.0, -0.4], [-3.6, -1.0], [-4.6, -1.0]],
    [[-4.6, -2.2], [-1.5, -2.2], [-1.0, -2.7], [3.2, -2.7], [3.7, -2.2], [4.6, -2.2]],
    [[4.6, 2.6], [3.6, 2.6], [3.2, 2.2], [3.2, 0.8], [4.6, 0.8]],
    [[-4.6, 0.3], [-3.7, 0.3]], [[3.9, 0.2], [4.6, 0.2]], [[-1.0, -3.2], [-1.0, -2.7]], [[1.6, -3.2], [1.6, -2.7]]
  ];
  function pcbTexture(size) {
    var W = size, H = Math.round(size * PCB_D / PCB_W);
    var c = mk(W, H), x = c.getContext('2d');
    var g = x.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#0e3a2e'); g.addColorStop(1, '#0a2a22');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    // faint fibre-weave noise
    x.globalAlpha = .05; x.fillStyle = '#9fe0b8';
    for (var i = 0; i < H; i += 3) x.fillRect(0, i, W, 1);
    x.globalAlpha = 1;
    function P(p) { return [(p[0] + PCB_W / 2) / PCB_W * W, (p[1] + PCB_D / 2) / PCB_D * H]; }
    var lw = W / PCB_W * 0.075;
    x.lineCap = 'round'; x.lineJoin = 'round';
    TRACES.forEach(function (tr, n) {
      x.strokeStyle = n === 0 ? '#d9a24a' : '#b8863d';
      x.lineWidth = lw; x.beginPath();
      tr.forEach(function (p, k) { var q = P(p); if (k) x.lineTo(q[0], q[1]); else x.moveTo(q[0], q[1]); });
      x.stroke();
      [tr[0], tr[tr.length - 1]].forEach(function (p) { var q = P(p); x.fillStyle = '#e6c27a'; x.beginPath(); x.arc(q[0], q[1], lw * 1.5, 0, 7); x.fill(); x.fillStyle = '#0a2a22'; x.beginPath(); x.arc(q[0], q[1], lw * .55, 0, 7); x.fill(); });
    });
    // silkscreen
    x.fillStyle = 'rgba(239,228,204,.72)';
    x.font = Math.round(W * 0.016) + 'px ui-monospace, Menlo, Consolas, monospace';
    x.fillText("SYGNELS-26  REV.A", W * 0.04, H * 0.93);
    x.fillText('IC1', P([0.5, 3.05])[0], P([0.5, 3.05])[1]);
    x.fillText('C1', P([-1.3, 2.95])[0], P([-1.3, 2.95])[1]);
    x.fillText('R1  R2', P([2.15, 3.0])[0], P([2.15, 3.0])[1]);
    x.strokeStyle = 'rgba(239,228,204,.4)'; x.lineWidth = 2; x.strokeRect(W * .015, H * .02, W * .97, H * .96);
    return canvasTex(c);
  }

  function panelTexture() {
    var W = 1024, H = 800, c = mk(W, H), x = c.getContext('2d');
    var g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#d2c5a3'); g.addColorStop(1, '#bfb08c');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    for (var i = 0; i < 1400; i++) { x.fillStyle = 'rgba(' + (i % 2 ? '0,0,0' : '255,255,255') + ',.025)'; x.fillRect(Math.random() * W, Math.random() * H, 2, 1); }
    function px(a) { return (a + 1.6) / 3.2 * W; }
    function py(b) { return (1.25 - b) / 2.5 * H; }
    x.fillStyle = '#2a2f33';
    x.font = '700 40px Georgia, serif'; x.fillText('SYGNELS 2000', px(-1.45), py(1.1));
    x.font = '500 20px ui-monospace, Menlo, Consolas, monospace';
    x.fillText('DUAL TRACE  \u00B7  20 MHz', px(0.02), py(1.1));
    x.font = '600 17px ui-monospace, Menlo, Consolas, monospace';
    x.textAlign = 'center';
    [['VOLTS', 0.85, 0.7], ['TIME', 1.3, 0.7], ['LEVEL', 0.85, 0.1], ['FOCUS', 1.3, 0.1]].forEach(function (l) { x.fillText(l[0], px(l[1]), py(l[2] + 0.32)); });
    [['CH1', 0.75, -0.7], ['CH2', 1.05, -0.7], ['EXT', 1.35, -0.7], ['IN 1', 0.85, -1.1], ['IN 2', 1.3, -1.1]].forEach(function (l) { x.fillText(l[0], px(l[1]), py(l[2] - 0.0)); });
    x.textAlign = 'left';
    x.fillText('POWER', px(-1.38), py(-1.12));
    x.strokeStyle = 'rgba(42,47,51,.55)'; x.lineWidth = 2;
    x.beginPath(); x.moveTo(px(0.62), py(1.0)); x.lineTo(px(0.62), py(-1.22)); x.stroke();
    // amber accent stripe
    x.fillStyle = '#c98a1d'; x.fillRect(px(0.68), py(1.14), px(1.5) - px(0.68), 5);
    return canvasTex(c);
  }

  function meterTexture() {
    var W = 320, H = 240, c = mk(W, H), x = c.getContext('2d');
    x.fillStyle = '#efe4cc'; x.fillRect(0, 0, W, H);
    var g = x.createRadialGradient(W / 2, H * .95, 10, W / 2, H * .95, W * .8);
    g.addColorStop(0, 'rgba(255,240,200,.9)'); g.addColorStop(1, 'rgba(160,130,80,.35)');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    var cx = W / 2, cy = H * 0.92, R = H * 0.74;
    x.strokeStyle = '#2a2f33'; x.fillStyle = '#2a2f33'; x.lineWidth = 2;
    x.beginPath(); x.arc(cx, cy, R, Math.PI * 1.2, Math.PI * 1.8); x.stroke();
    for (var i = 0; i <= 20; i++) {
      var a = Math.PI * 1.2 + (Math.PI * 0.6) * i / 20, long = i % 5 === 0;
      x.lineWidth = long ? 2.4 : 1.2;
      x.beginPath(); x.moveTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
      x.lineTo(cx + Math.cos(a) * (R - (long ? 16 : 9)), cy + Math.sin(a) * (R - (long ? 16 : 9))); x.stroke();
      if (long) { x.font = '700 18px Georgia, serif'; x.textAlign = 'center'; x.fillText(String(i / 5 * 25), cx + Math.cos(a) * (R - 34), cy + Math.sin(a) * (R - 34) + 6); }
    }
    x.strokeStyle = '#a3382d'; x.lineWidth = 7;
    x.beginPath(); x.arc(cx, cy, R + 6, Math.PI * 1.68, Math.PI * 1.8); x.stroke();
    x.fillStyle = '#2a2f33'; x.font = '600 15px ui-monospace, Menlo, Consolas, monospace'; x.textAlign = 'center';
    x.fillText('SIGNAL  dB', cx, H * 0.5); x.fillText('SYG', cx, H * 0.64);
    return canvasTex(c);
  }

  function icLabelTexture() {
    var c = mk(256, 96), x = c.getContext('2d');
    x.fillStyle = '#15171a'; x.fillRect(0, 0, 256, 96);
    x.fillStyle = 'rgba(239,228,204,.85)'; x.font = '700 30px ui-monospace, Menlo, Consolas, monospace';
    x.fillText('SYG-555', 16, 42); x.font = '500 18px ui-monospace, Menlo, Consolas, monospace';
    x.fillText('ECE 26A  TIMER', 16, 74);
    x.fillStyle = '#0a0b0d'; x.beginPath(); x.arc(240, 48, 8, 0, 7); x.fill();
    return canvasTex(c);
  }

  /* ---------- component builders ---------- */
  var M = {};
  function materials() {
    M.metal = new THREE.MeshStandardMaterial({ color: 0xc9cdd1, metalness: 1, roughness: .32 });
    M.brass = new THREE.MeshStandardMaterial({ color: 0xc89a4a, metalness: 1, roughness: .35 });
    M.black = new THREE.MeshStandardMaterial({ color: 0x15171a, metalness: .1, roughness: .55 });
    M.rubber = new THREE.MeshStandardMaterial({ color: 0x1b1d20, metalness: 0, roughness: .85 });
    M.case = new THREE.MeshStandardMaterial({ color: 0x1f272c, metalness: .2, roughness: .6 });
    M.cream = new THREE.MeshStandardMaterial({ color: 0xe7dbbd, metalness: 0, roughness: .6 });
    M.knob = new THREE.MeshStandardMaterial({ color: 0x24282c, metalness: .35, roughness: .4 });
  }

  function knob(r) {
    var g = new THREE.Group();
    var skirt = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.18, r * 1.25, r * .35, 32), M.black);
    var body = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.08, r * .85, 40), M.knob);
    body.position.y = r * .55;
    var cap = new THREE.Mesh(new THREE.CylinderGeometry(r * .78, r * .78, r * .12, 40), M.metal);
    cap.position.y = r * 1.0;
    var ptr = new THREE.Mesh(new THREE.BoxGeometry(r * .12, r * .1, r * .7), M.cream);
    ptr.position.set(0, r * 1.08, -r * .38);
    g.add(skirt, body, cap, ptr);
    g.rotation.x = Math.PI / 2; // axis towards +z
    g.userData.pointer = ptr;
    return g;
  }

  function bnc() {
    var g = new THREE.Group();
    var a = new THREE.Mesh(new THREE.CylinderGeometry(.13, .13, .16, 24), M.metal);
    var b = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, .1, 24), M.brass); b.position.y = .12;
    var c = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, .09, 16), M.black); c.position.y = .16;
    var pin = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .12, 8), M.brass); pin.position.y = .2;
    g.add(a, b, c, pin); g.rotation.x = Math.PI / 2; return g;
  }

  function resistor() {
    var g = new THREE.Group();
    var body = new THREE.Mesh(new THREE.CylinderGeometry(.085, .085, .46, 20), new THREE.MeshStandardMaterial({ color: 0xd8b878, roughness: .7 }));
    body.rotation.z = Math.PI / 2; g.add(body);
    var ends = [0xb97a2e, 0x15171a, 0xa3382d, 0xd4a84a];
    [-.14, -.07, 0, .12].forEach(function (px, i) {
      var band = new THREE.Mesh(new THREE.CylinderGeometry(.092, .092, .028, 20), new THREE.MeshStandardMaterial({ color: ends[i], roughness: .6 }));
      band.rotation.z = Math.PI / 2; band.position.x = px; g.add(band);
    });
    [-1, 1].forEach(function (s) {
      var lead = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .34, 8), M.metal);
      lead.rotation.z = Math.PI / 2; lead.position.x = s * .4; g.add(lead);
    });
    return g;
  }

  function electrolytic() {
    var g = new THREE.Group();
    var body = new THREE.Mesh(new THREE.CylinderGeometry(.24, .24, .6, 36), new THREE.MeshStandardMaterial({ color: 0x1b3a66, roughness: .45, metalness: .15 }));
    body.position.y = .3; g.add(body);
    var stripe = new THREE.Mesh(new THREE.CylinderGeometry(.243, .243, .58, 24, 1, true, 0.6, 0.9), new THREE.MeshStandardMaterial({ color: 0xb9c4d0, roughness: .5, side: THREE.DoubleSide }));
    stripe.position.y = .3; g.add(stripe);
    var top = new THREE.Mesh(new THREE.CylinderGeometry(.22, .24, .04, 36), M.metal); top.position.y = .62; g.add(top);
    var k1 = new THREE.Mesh(new THREE.BoxGeometry(.3, .012, .014), M.black); k1.position.y = .645;
    var k2 = k1.clone(); k2.rotation.y = Math.PI / 2; g.add(k1, k2);
    [-.09, .09].forEach(function (px) { var l = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .12, 8), M.metal); l.position.set(px, -.02, 0); g.add(l); });
    return g;
  }

  function dip(tex) {
    var g = new THREE.Group();
    var body = new THREE.Mesh(new THREE.BoxGeometry(1.0, .16, .36), M.black); body.position.y = .17; g.add(body);
    var top = new THREE.Mesh(new THREE.PlaneGeometry(.92, .32), new THREE.MeshStandardMaterial({ map: tex, roughness: .5 }));
    top.rotation.x = -Math.PI / 2; top.position.y = .252; g.add(top);
    var pinGeo = new THREE.BoxGeometry(.045, .02, .1), legGeo = new THREE.BoxGeometry(.045, .12, .02);
    for (var i = 0; i < 8; i++) {
      var px = -.42 + i * .12;
      [-1, 1].forEach(function (s) {
        var foot = new THREE.Mesh(pinGeo, M.metal); foot.position.set(px, .06, s * .21); g.add(foot);
        var leg = new THREE.Mesh(legGeo, M.metal); leg.position.set(px, .12, s * .185); g.add(leg);
      });
    }
    return g;
  }

  function transistor() {
    var g = new THREE.Group();
    var half = new THREE.Mesh(new THREE.CylinderGeometry(.11, .11, .26, 24, 1, false, 0, Math.PI), M.black);
    half.rotation.y = Math.PI / 2; half.position.y = .3; g.add(half);
    var flat = new THREE.Mesh(new THREE.BoxGeometry(.22, .26, .004), M.black); flat.position.y = .3; g.add(flat);
    [-.08, 0, .08].forEach(function (px) { var l = new THREE.Mesh(new THREE.CylinderGeometry(.01, .01, .3, 6), M.metal); l.position.set(px, .1, -.0); g.add(l); });
    return g;
  }

  function led() {
    var g = new THREE.Group();
    var mat = new THREE.MeshStandardMaterial({ color: 0xa3281c, emissive: 0xff3b1f, emissiveIntensity: 1.2, roughness: .25, transparent: true, opacity: .96 });
    var b = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, .14, 24), mat); b.position.y = .17;
    var d = new THREE.Mesh(new THREE.SphereGeometry(.09, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat); d.position.y = .24;
    var r = new THREE.Mesh(new THREE.CylinderGeometry(.115, .115, .025, 24), mat); r.position.y = .105;
    g.add(b, d, r); g.userData.mat = mat; return g;
  }

  /* ---------- scope ---------- */
  function buildScope(screenCanvas) {
    var scope = new THREE.Group(), parts = { knobs: [], leds: [] };
    var W = 3.2, H = 2.5, D = 2.8, Y = 0.14 + H / 2;
    var rear = new THREE.Mesh(new THREE.BoxGeometry(W - .1, H - .12, D), M.case);
    rear.position.set(0, Y, -.1); rear.castShadow = rear.receiveShadow = true; scope.add(rear);
    var shell = new THREE.Mesh(new THREE.BoxGeometry(W, H, D - .8), M.case);
    shell.position.set(0, Y, -.55); shell.castShadow = true; scope.add(shell);
    // front panel (textured)
    var front = new THREE.Mesh(new THREE.BoxGeometry(W, H, .12), [M.cream, M.cream, M.cream, M.cream, new THREE.MeshStandardMaterial({ map: panelTexture(), roughness: .6 }), M.cream]);
    front.position.set(0, Y, D / 2 - .1 - .04 + .0); front.castShadow = true; scope.add(front);
    var fz = D / 2 - .1 - .04 + .06; // z of front face
    // perforated side vents
    for (var v = 0; v < 7; v++) [-1, 1].forEach(function (s) {
      var slot = new THREE.Mesh(new THREE.BoxGeometry(.012, .08, 1.5), M.black);
      slot.position.set(s * (W / 2 + .001), Y + .55 - v * .15, -.5); scope.add(slot);
    });
    // CRT bezel + curved glass
    var bez = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.65, .16), M.black);
    bez.position.set(-.4, Y + .15, fz - .02); scope.add(bez);
    var rim = new THREE.Mesh(new THREE.BoxGeometry(2.06, 1.71, .05), M.rubber);
    rim.position.set(-.4, Y + .15, fz - .1); scope.add(rim);
    var geo = new THREE.PlaneGeometry(1.82, 1.46, 28, 22), pos = geo.attributes.position;
    for (var i = 0; i < pos.count; i++) { var u = pos.getX(i) / .91, w = pos.getY(i) / .73; pos.setZ(i, .07 * (1 - .5 * (u * u + w * w))); }
    geo.computeVertexNormals();
    var tex = canvasTex(screenCanvas);
    var screen = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 1.15, roughness: .25, metalness: 0 }));
    screen.position.set(-.4, Y + .15, fz + .04); scope.add(screen);
    var glass = new THREE.Mesh(geo.clone(), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: .07, roughness: .05, clearcoat: 1, clearcoatRoughness: .05 }));
    glass.position.set(-.4, Y + .15, fz + .062); scope.add(glass);
    parts.screenTex = tex;
    // knobs
    [[.85, .7], [1.3, .7], [.85, .1], [1.3, .1]].forEach(function (p) {
      var k = knob(.17); k.position.set(p[0], Y + p[1], fz + .06); scope.add(k); parts.knobs.push(k);
    });
    // buttons
    [.75, 1.05, 1.35].forEach(function (bx, i) {
      var b = new THREE.Mesh(new THREE.BoxGeometry(.2, .14, .08), i === 0 ? new THREE.MeshStandardMaterial({ color: 0x2a2f33, roughness: .5 }) : M.knob);
      b.position.set(bx, Y - .45, fz + .04); scope.add(b);
    });
    // BNC connectors
    [[.85, -.95], [1.3, -.95]].forEach(function (p) { var b = bnc(); b.position.set(p[0], Y + p[1] + .05, fz + .08); scope.add(b); });
    // power switch + LED
    var sw = new THREE.Mesh(new THREE.BoxGeometry(.18, .26, .08), M.black); sw.position.set(-1.1, Y - 1.0, fz + .04); scope.add(sw);
    var l = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, .05, 16), new THREE.MeshStandardMaterial({ color: 0x1c7a45, emissive: 0x5fd38d, emissiveIntensity: 1.6 }));
    l.rotation.x = Math.PI / 2; l.position.set(-.75, Y - 1.0, fz + .05); scope.add(l); parts.leds.push(l.material);
    // handle
    var hMat = M.rubber;
    var handle = new THREE.Mesh(new THREE.TorusGeometry(.85, .06, 12, 40, Math.PI), hMat);
    handle.rotation.set(0, 0, 0); handle.position.set(0, Y + H / 2 - .02, -.3); handle.rotation.y = Math.PI / 2; handle.scale.set(1, .22, 1);
    scope.add(handle);
    // feet
    [[-1.25, 1.0], [1.25, 1.0], [-1.25, -1.1], [1.25, -1.1]].forEach(function (f) {
      var foot = new THREE.Mesh(new THREE.CylinderGeometry(.14, .16, .14, 20), M.rubber); foot.position.set(f[0], .07, f[1]); foot.castShadow = true; scope.add(foot);
    });
    scope.userData = parts;
    return scope;
  }

  function buildMeter() {
    var g = new THREE.Group();
    var body = new THREE.Mesh(new THREE.BoxGeometry(1.1, .9, .6), M.case); body.position.y = .5; body.castShadow = body.receiveShadow = true; g.add(body);
    var bez = new THREE.Mesh(new THREE.BoxGeometry(.96, .74, .06), M.black); bez.position.set(0, .52, .3); g.add(bez);
    var face = new THREE.Mesh(new THREE.PlaneGeometry(.86, .64), new THREE.MeshStandardMaterial({ map: meterTexture(), roughness: .4 }));
    face.position.set(0, .52, .335); g.add(face);
    var glass = new THREE.Mesh(new THREE.PlaneGeometry(.86, .64), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: .09, roughness: .05, clearcoat: 1 }));
    glass.position.set(0, .52, .36); g.add(glass);
    var pivot = new THREE.Group(); pivot.position.set(0, .52 - .64 * .5 + .64 * .08, .345);
    var needle = new THREE.Mesh(new THREE.BoxGeometry(.012, .46, .006), new THREE.MeshStandardMaterial({ color: 0xa3382d, roughness: .4 }));
    needle.position.y = .23; pivot.add(needle);
    var hub = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, .02, 16), M.black); hub.rotation.x = Math.PI / 2; pivot.add(hub);
    g.add(pivot);
    [-.3, 0, .3].forEach(function (px, i) {
      var k = knob(.09); k.position.set(px, .1, .3); g.add(k);
    });
    g.userData.needle = pivot; return g;
  }

  /* ---------- main ---------- */
  function init(container, opts) {
    opts = opts || {};
    var tier = opts.tier || 'high', reduced = !!opts.reduced;
    if (!window.THREE) return { ok: false };
    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: tier === 'high', alpha: true, powerPreference: 'high-performance' });
    } catch (e) { return { ok: false }; }
    if (!renderer.getContext()) return { ok: false };

    var maxDpr = tier === 'high' ? 2 : 1.5;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = tier === 'high';
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.setAttribute('aria-hidden', 'true');
    container.appendChild(renderer.domElement);

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(32, 1, .1, 60);
    materials();

    // lights
    scene.add(new THREE.HemisphereLight(0x6f8fa8, 0x1a1208, .75));
    var key = new THREE.DirectionalLight(0xffc98a, 2.1);
    key.position.set(-4.5, 8, 6);
    if (renderer.shadowMap.enabled) {
      key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
      var s = key.shadow.camera; s.left = -7; s.right = 7; s.top = 6; s.bottom = -6; s.near = 1; s.far = 24;
      key.shadow.bias = -0.0004; key.shadow.radius = 4;
    }
    scene.add(key);
    var rim = new THREE.DirectionalLight(0x3cc6c6, 1.1); rim.position.set(6, 4, -5); scene.add(rim);
    var glow = new THREE.PointLight(0x5fd38d, 1.4, 6, 2); glow.position.set(-.4, 1.9, 2.6); scene.add(glow);

    // PCB board
    var edge = new THREE.MeshStandardMaterial({
  color: 0x0a2a22,
  roughness: .75,
  transparent: true,
  opacity: .78
});

var top = new THREE.MeshStandardMaterial({
  map: pcbTexture(tier === 'high' ? 2048 : 1024),
  roughness: .65,
  metalness: .05,
  transparent: true,
  opacity: .78
});
    top.map.anisotropy = tier === 'high' ? 8 : 2;
    var pcb = new THREE.Mesh(new THREE.BoxGeometry(PCB_W, .12, PCB_D), [edge, edge, top, edge, edge, edge]);
    pcb.position.y = -.06; pcb.receiveShadow = true; scene.add(pcb);

    // scope + meter
    var screenCanvas = mk(640, 512), sctx = screenCanvas.getContext('2d');
    var scope = buildScope(screenCanvas); scope.position.set(.7, 0, -.4); scene.add(scope);
    // CRT signal interaction
var signalMode = 0;

var signalNames = [
  'NORMAL SIGNAL',
  'DISTORTED SIGNAL',
  'SYNC LOST'
];
    // Interactive CRT movement settings
    var crtBaseRotation = {
     x: scope.rotation.x,
     y: scope.rotation.y,
     z: scope.rotation.z
    };

var crtHover = 0;
var crtReact = 0;
    var meter = buildMeter(); meter.position.set(-2.55, 0, 1.0); meter.rotation.y = .35; scene.add(meter);

    // components
    var floaters = [], low = tier !== 'high';
    function place(o, x, y, z, ry, hover) {
      o.position.set(x, y, z); o.rotation.y = ry || 0;
      o.traverse(function (n) { if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; } });
      scene.add(o); if (hover) floaters.push({ o: o, y: y, ph: Math.random() * 6, amp: hover });
      return o;
    }
    var ic = place(dip(icLabelTexture()), .8, .0, 2.45, 0);
    place(electrolytic(), -1.0, 0, 2.2, 0);
    var r1 = place(resistor(), 2.6, .09, 2.55, Math.PI / 2);
    place(resistor(), 2.6, .09, 2.1, Math.PI / 2);
    var led1 = place(led(), 3.6, 0, 1.6, 0);
    if (!low) {
      place(transistor(), -3.6, 0, 2.2, .6);
      place(transistor(), 1.9, 0, 2.9, -.3);
      place(resistor(), -3.4, .55, 1.3, .8, .06);   // hovering, slowly
      place(resistor(), 3.9, .62, -.5, -.6, .07);
      place(electrolytic(), 3.8, 0, -2.0, 0);
      place(dip(icLabelTexture()), -3.4, .0, -1.6, .15);
    }

    // travelling signal pulse along the drawn trace
    var segs = [], total = 0;
    for (var i = 1; i < PULSE_PATH.length; i++) {
      var a = PULSE_PATH[i - 1], b = PULSE_PATH[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      segs.push({ a: a, b: b, l: l, s: total }); total += l;
    }
    function pathAt(d) {
      d = ((d % total) + total) % total;
      for (var i = 0; i < segs.length; i++) if (d <= segs[i].s + segs[i].l) { var t = (d - segs[i].s) / segs[i].l, sg = segs[i]; return [sg.a[0] + (sg.b[0] - sg.a[0]) * t, sg.a[1] + (sg.b[1] - sg.a[1]) * t]; }
      return PULSE_PATH[0];
    }
    var pulseMat = new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true });
    var pulses = [];
    for (var n = 0; n < (low ? 3 : 6); n++) {
      var m = new THREE.Mesh(new THREE.SphereGeometry(.075 - n * .008, 12, 8), pulseMat.clone());
      m.material.opacity = 1 - n * .17; scene.add(m); pulses.push(m);
    }

    // ----- sizing / camera framing -----
    var aspect = 1, pointer = { x: 0, y: 0, tx: 0, ty: 0 }, scrollP = 0;
    function resize() {
      var w = container.clientWidth || 1, h = container.clientHeight || 1;
      renderer.setSize(w, h, false);
      aspect = w / h; camera.aspect = aspect;
      // keep ~6.6 world units across the frame regardless of aspect
      var fit = 8.2, dist = (fit / 2) / (Math.tan(camera.fov * Math.PI / 360) * Math.min(aspect, 1.3));
      camera.userData.dist = Math.max(dist, 9.5);
      camera.updateProjectionMatrix();
      renderOnce();
    }
    function frame(t) {
      var d = camera.userData.dist || 9;
      var yaw = pointer.x * .22 + (scrollP * -.18) + .12, pitch = .46 - pointer.y * .06 + scrollP * .08;
      camera.position.set(Math.sin(yaw) * d * Math.cos(pitch) + .3, Math.sin(pitch) * d + .3, Math.cos(yaw) * d * Math.cos(pitch));
      camera.lookAt(-.2, .9, .3);
      // CRT floating and interaction movement
scope.rotation.y =
  crtBaseRotation.y +
  Math.sin(t * 0.45) * 0.035 +
  pointer.x * 0.035;

scope.rotation.x =
  crtBaseRotation.x +
  Math.sin(t * 0.35) * 0.018 -
  pointer.y * 0.018;

scope.rotation.z =
  crtBaseRotation.z +
  Math.sin(t * 0.6) * 0.012;

scope.position.y =
  Math.sin(t * 0.7) * 0.045 +
  crtReact * 0.12;

crtReact *= 0.92;
      // screen
      drawScope(sctx, 640, 512, t, {
  mode: signalMode
});
      scope.userData.screenTex.needsUpdate = true;
      glow.intensity = 1.25 + Math.sin(t * 2.1) * .12;
      // meter needle
      meter.userData.needle.rotation.z = -(.2 + .55 * (.5 + .5 * Math.sin(t * .9) * Math.sin(t * .37 + 1))) + .5;
      // knobs (tiny drift, not continuous spinning)
      scope.userData.knobs.forEach(function (k, i) { k.rotation.y = Math.sin(t * .35 + i * 1.7) * .5; });
      // LEDs
      var blink = .6 + .4 * Math.sin(t * 3.2);
      led1.userData.mat.emissiveIntensity = .5 + 1.4 * blink;
      scope.userData.leds.forEach(function (m) { m.emissiveIntensity = 1.4; });
      // floating parts
      floaters.forEach(function (f) { f.o.position.y = f.y + Math.sin(t * .8 + f.ph) * f.amp; f.o.rotation.z = Math.sin(t * .5 + f.ph) * .05; });
      // pulse
      pulses.forEach(function (m, i) { var p = pathAt(t * 1.5 - i * .22); m.position.set(p[0], .13, p[1]); });
    }
    function renderOnce() { frame(reduced ? 2.4 : (performance.now() / 1000)); renderer.render(scene, camera); }

    // ----- loop (runs only while visible) -----
    var running = false, raf = 0, last = 0, inView = true, interval = tier === 'high' ? 0 : 1000 / 30;
    function loop(now) {
      raf = requestAnimationFrame(loop);
      if (interval && now - last < interval) return;
      last = now;
      pointer.x += (pointer.tx - pointer.x) * .05; pointer.y += (pointer.ty - pointer.y) * .05;
      frame(now / 1000); renderer.render(scene, camera);
    }
    function start() { if (running || reduced) return; running = true; raf = requestAnimationFrame(loop); }
    function stop() { running = false; cancelAnimationFrame(raf); }
    function sync() { if (inView && !document.hidden) start(); else stop(); }

    var io = new IntersectionObserver(function (e) { inView = e[0].isIntersecting; sync(); }, { threshold: 0 });
    io.observe(container);
    document.addEventListener('visibilitychange', sync);
    var ro = new ResizeObserver(resize); ro.observe(container);

    function onMove(e) { var r = container.getBoundingClientRect(); pointer.tx = ((e.clientX - r.left) / r.width - .5) * 2; pointer.ty = ((e.clientY - r.top) / r.height - .5) * 2; }
    // Click / touch interaction with CRT
var raycaster = new THREE.Raycaster();
var mouse = new THREE.Vector2();

function onCRTClick(e) {
  var rect = renderer.domElement.getBoundingClientRect();

  mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

  raycaster.setFromCamera(mouse, camera);

  var hits = raycaster.intersectObject(scope, true);

  if (hits.length > 0) {
    signalMode = (signalMode + 1) % 3;
    crtReact = 1;

    if (opts.onSignalChange) {
      opts.onSignalChange(signalNames[signalMode]);
    }

    renderOnce();
  }
}

renderer.domElement.addEventListener(
  'pointerdown',
  onCRTClick
);
    if (!reduced) {
      window.addEventListener('pointermove', onMove, { passive: true });
      window.addEventListener('scroll', function () { scrollP = Math.min(1, window.scrollY / Math.max(1, container.offsetHeight)); }, { passive: true });
    }
    var lost = false;
    renderer.domElement.addEventListener('webglcontextlost', function (e) { e.preventDefault(); lost = true; stop(); if (opts.onLost) opts.onLost(); });

    resize(); sync();
    return { ok: true, destroy: function () { stop(); io.disconnect(); ro.disconnect(); renderer.dispose(); if (renderer.domElement.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement); } };
  }

  window.SygnelsScene = { init: init, drawScope: drawScope };
})();
