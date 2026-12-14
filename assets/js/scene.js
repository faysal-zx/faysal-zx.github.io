/*
 * The scene: 3,600 boxes that rearrange themselves for each discipline.
 * Plain WebGL 2, instanced cubes, planar shadows. No libraries.
 */
(() => {
  'use strict';
  const canvas = document.getElementById('scene');
  const gl = canvas && canvas.getContext('webgl2', { antialias: true, alpha: true, stencil: true, premultipliedAlpha: true });
  if (!gl) { document.documentElement.classList.add('no-scene'); return; }

  const N = 3600, TAU = Math.PI * 2;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  /* Colour slots: 0 white box, 1 grey box, 2 graphite, 3 accent, 4 second accent */
  const shape = () => ({ p: new Float32Array(N * 3), s: new Float32Array(N * 3).fill(.88), c: new Uint8Array(N) });
  const put = (f, i, x, y, z, c, s = .88) => {
    f.p[i * 3] = x; f.p[i * 3 + 1] = y; f.p[i * 3 + 2] = z;
    f.s[i * 3] = f.s[i * 3 + 1] = f.s[i * 3 + 2] = s; f.c[i] = c;
  };

  /* Warehouse: racks of stock, orders moving through the aisles */
  const warehouse = (() => {
    const f = shape(), movers = 150, rows = 9, pitch = 5.4, bays = 3, bay = 10;
    const length = bays * bay + (bays - 1) * 2.6, zMid = (rows - 1) * pitch / 2;
    let i = 0;
    const spots = [];
    for (let r = 0; r < rows; r++) for (let b = 0; b < bays; b++) for (let x = 0; x < bay; x++) for (let d = 0; d < 2; d++)
      spots.push([b * (bay + 2.6) + x - length / 2 + .5, r * pitch - zMid + d - .5, r * 100 + b * 31 + (x >> 1)]);
    const room = N - movers;
    const tall = spots.map(([, , k]) => 4 + Math.floor(hash(k) * 5));
    let sum = tall.reduce((a, b) => a + b, 0), n = 0;
    while (sum !== room) { const k = n++ % tall.length; if (sum < room) { if (hash(n) > .5) { tall[k]++; sum++; } } else if (tall[k] > 2) { tall[k]--; sum--; } }
    /* One tone per lot, so a rack reads as stock and not as noise */
    spots.forEach(([x, z, lot], k) => {
      const h = hash(lot * 3.1), tone = h < .66 ? 0 : h < .92 ? 1 : 2;
      for (let y = 0; y < tall[k]; y++) { put(f, i, x, y + .5, z, tone === 2 && y > 2 ? 0 : tone); i++; }
    });
    const first = i;
    f.live = t => {
      for (let m = 0; m < movers; m++) {
        const k = first + m, aisle = m % (rows - 1), way = aisle % 2 ? 1 : -1, span = length + 8;
        const at = (hash(m + 5) * span + t * (2.2 + hash(m) * 1.6)) % span;
        put(f, k, way * (at - span / 2), .42, aisle * pitch - zMid + pitch / 2 + (m % 3 - 1) * .8, m % 5 === 0 ? 4 : 3, .72);
      }
    };
    f.cam = { yaw: .72, pitch: .6, dist: 140, y: 1, x: 0 };
    return f;
  })();

  /* ERP: a core and six modules exchanging records */
  const modules = (() => {
    const f = shape(), sizes = [[8, 6, 8], [12, 4, 8], [8, 8, 6], [4, 8, 12], [6, 4, 16], [4, 12, 8]];
    let i = 0;
    const block = (cx, cz, [w, h, d], colour) => {
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let z = 0; z < d; z++)
        put(f, i++, cx + x - (w - 1) / 2, y + .5, cz + z - (d - 1) / 2, colour(x, y, z, h));
    };
    block(0, 0, [12, 7, 12], () => 2);
    const seats = sizes.map((s, k) => { const a = k / 6 * TAU + .26; return [Math.cos(a) * 20, Math.sin(a) * 20]; });
    sizes.forEach((s, k) => block(seats[k][0], seats[k][1], s, (x, y, z, h) => y === h - 1 && k % 3 === 0 ? 1 : hash(k * 9 + y) < .25 ? 1 : 0));
    const first = i, links = N - first;
    f.live = t => {
      for (let m = 0; m < links; m++) {
        const k = m % 6, u = (Math.floor(m / 6) / Math.floor(links / 6) + t * .07) % 1, v = k % 2 ? u : 1 - u;
        put(f, first + m, seats[k][0] * v, .35 + Math.sin(v * Math.PI) * .2, seats[k][1] * v, k % 3 === 1 ? 4 : 3, .5);
      }
    };
    f.cam = { yaw: .6, pitch: .66, dist: 124, y: 1, x: 0 };
    return f;
  })();

  /* Database: three platters, with an indexed lookup sweeping through them */
  const database = (() => {
    const f = shape(), cells = [], angle = new Float32Array(N), rest = new Uint8Array(N);
    for (let x = -14; x <= 14; x++) for (let z = -14; z <= 14; z++) cells.push([x, z, Math.hypot(x, z)]);
    cells.sort((a, b) => a[2] - b[2]);
    let i = 0;
    for (let disc = 0; disc < 3; disc++) for (let layer = 0; layer < 3; layer++) for (let k = 0; k < 400; k++) {
      const [x, z, r] = cells[k];
      rest[i] = r > 10.3 ? 2 : hash(i) < .22 ? 1 : 0; angle[i] = Math.atan2(z, x);
      put(f, i, x, .5 + layer + disc * 5.6, z, rest[i]); i++;
    }
    f.live = t => {
      for (let k = 0; k < N; k++) {
        const disc = Math.floor(k / 1200), gap = Math.abs(((angle[k] - t * (.5 + disc * .16) + disc * 2) % TAU + TAU + Math.PI) % TAU - Math.PI);
        f.c[k] = gap < .1 ? 3 : rest[k];
      }
    };
    f.cam = { yaw: .7, pitch: .46, dist: 84, y: 7, x: 0 };
    return f;
  })();

  /* Balance: an uneven pair evens itself out */
  const balance = (() => {
    const f = shape(), per = 144, gap = 10.5;
    const spot = (n, side) => [side * gap + n % 12 - 5.5, .5 + Math.floor(n / per), Math.floor(n % per / 12) - 5.5];
    f.live = (t, age) => {
      for (let i = 0; i < N; i++) {
        const layer = Math.floor(i / per), n = i % per;
        if (layer < 16) {                               /* left starts with 16 layers, right with 8 */
          const shade = hash(layer * 3 + (n >> 2)) < .24 ? 1 : 0;
          if (layer < 12) { const [x, y, z] = spot(i, -1); put(f, i, x, y, z, shade); continue; }
          const order = (15 - layer) * per + n, q = calm ? 1 : ease(clamp((age - 1.5 - order / 576 * 2.2) / 1));
          const [x1, y1, z1] = spot(i, -1), [x2, y2, z2] = spot((8 + 15 - layer) * per + n, 1);
          put(f, i, x1 + (x2 - x1) * q, y1 + (y2 - y1) * q + Math.sin(q * Math.PI) * 5, z1 + (z2 - z1) * q, 3);
        } else if (layer < 24) {
          const [x, y, z] = spot(i - 16 * per, 1); put(f, i, x, y, z, hash(layer * 5 + (n >> 2)) < .24 ? 1 : 0);
        } else put(f, i, (n - per / 2 + .5) * .229, .1, 8, 2, .2);
      }
    };
    f.cam = { yaw: .5, pitch: .42, dist: 104, y: 5.5, x: 0 };
    return f;
  })();

  /* APIs: one service core, four clients, traffic both ways */
  const traffic = (() => {
    const f = shape(), seats = [[-17, -9], [15, -14], [17, 10], [-13, 16]];
    let i = 0;
    for (let y = 0; y < 9; y++) for (let x = 0; x < 8; x++) for (let z = 0; z < 8; z++) put(f, i++, x - 3.5, y + .5, z - 3.5, 2);
    seats.forEach(([a, b], k) => { for (let y = 0; y < 5; y++) for (let x = 0; x < 6; x++) for (let z = 0; z < 6; z++) put(f, i++, a + x - 2.5, y + .5, b + z - 2.5, hash(k * 7 + y * 3) < .3 ? 1 : 0); });
    const first = i, flow = N - first;
    f.live = t => {
      for (let m = 0; m < flow; m++) {
        const k = m % 4, back = m % 8 > 3, u = (hash(m) + t * (.07 + hash(m + 9) * .03)) % 1, v = back ? 1 - u : u;
        const [a, b] = seats[k], lane = (back ? 1.1 : -1.1) + (hash(m + 3) - .5) * 1.1, len = Math.hypot(a, b);
        const lift = Math.sin(v * Math.PI) * (6 + hash(m + 4) * 1.4) + 3 + v * 2.5;
        put(f, first + m, a * (1 - v) - b / len * lane, lift, b * (1 - v) + a / len * lane, back ? (m % 3 ? 1 : 4) : (m % 3 ? 0 : 3), .42);
      }
    };
    f.cam = { yaw: .74, pitch: .5, dist: 116, y: 4, x: 0 };
    return f;
  })();

  /* Infrastructure: six racks, status lights, traffic on the floor */
  const racks = (() => {
    const f = shape(), lamps = [];
    let i = 0;
    for (let r = 0; r < 6; r++) {
      const cx = (r % 3 - 1) * 11.5, cz = r < 3 ? -6 : 6.5;
      for (let y = 0; y < 18; y++) for (let x = 0; x < 8; x++) for (let z = 0; z < 4; z++) {
        const front = z === 3, lamp = front && y % 3 === 1 && x > 4;
        if (lamp) lamps.push(i);
        put(f, i++, cx + x - 3.5, y * .92 + Math.floor(y / 3) * .34 + .5, cz + z - 1.5, y % 3 === 2 ? 1 : front ? 0 : 2);
      }
    }
    const first = i, pulses = N - first;
    f.live = t => {
      lamps.forEach((k, n) => { f.c[k] = hash(n + Math.floor(t * 1.7 + hash(n) * 9)) > .6 ? (n % 4 ? 4 : 3) : 2; });
      for (let m = 0; m < pulses; m++) {
        const u = (m / pulses + t * .035) % 1, w = 40, d = 26, per = u * 2 * (w + d);
        const x = per < w ? per - w / 2 : per < w + d ? w / 2 : per < 2 * w + d ? w / 2 - (per - w - d) : -w / 2;
        const z = per < w ? d / 2 : per < w + d ? d / 2 - (per - w) : per < 2 * w + d ? -d / 2 : -d / 2 + (per - 2 * w - d);
        put(f, first + m, x, .3, z, 3, .45);
      }
    };
    f.cam = { yaw: .52, pitch: .4, dist: 112, y: 7, x: 0 };
    return f;
  })();

  const forms = [warehouse, modules, database, balance, traffic, racks];

  /* ---------- GPU ---------- */
  const compile = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl.VERTEX_SHADER, `#version 300 es
    layout(location=0) in vec3 corner; layout(location=1) in vec3 normal;
    layout(location=2) in vec3 pos; layout(location=3) in vec3 size; layout(location=4) in vec3 tint;
    uniform mat4 view; uniform bool shadow; uniform vec3 shade; uniform vec4 dusk;
    out vec4 colour;
    void main(){
      vec3 w = pos + corner * size;
      if (shadow) { w = vec3(w.x - w.y * .46, 0., w.z + w.y * .24); colour = dusk; }
      else {
        float l = normal.y > .5 ? 1. : abs(normal.x) > .5 ? shade.x : shade.y;
        float ground = mix(shade.z, 1., clamp(w.y / 5., 0., 1.));
        colour = vec4(tint * l * (normal.y > .5 ? 1. : ground), 1.);
      }
      gl_Position = view * vec4(w, 1.);
    }`));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, `#version 300 es
    precision mediump float; in vec4 colour; out vec4 o; void main(){ o = colour; }`));
  gl.linkProgram(program); gl.useProgram(program);
  const at = n => gl.getUniformLocation(program, n), U = { view: at('view'), shadow: at('shadow'), shade: at('shade'), cast: at('dusk') };

  const verts = [];
  [[0, 1, 2, 1], [0, 1, 2, -1], [1, 2, 0, 1], [1, 2, 0, -1], [2, 0, 1, 1], [2, 0, 1, -1]].forEach(([n, a, b, s]) => {
    [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].forEach(([p, q]) => {
      const v = [0, 0, 0], k = [0, 0, 0]; v[n] = s * .5; v[a] = p * .5 * s; v[b] = q * .5; k[n] = s; verts.push(...v, ...k);
    });
  });
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
  [0, 1].forEach(l => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 3, gl.FLOAT, false, 24, l * 12); });
  const data = new Float32Array(N * 9), live = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, live);
  gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
  [2, 3, 4].forEach((l, k) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 3, gl.FLOAT, false, 36, k * 12); gl.vertexAttribDivisor(l, 1); });
  gl.enable(gl.CULL_FACE); gl.enable(gl.DEPTH_TEST);

  /* ---------- Theme ---------- */
  let palette = [], shade = [.8, .62, .84], cast = [0, 0, 0, .16];
  const rgb = v => { const h = v.trim().replace('#', ''); return [0, 2, 4].map(k => parseInt(h.slice(k, k + 2), 16) / 255); };
  function theme() {
    const s = getComputedStyle(document.documentElement);
    palette = ['--box-1', '--box-2', '--box-3', '--accent-box', '--second-box'].map(k => rgb(s.getPropertyValue(k)));
    const dark = document.documentElement.dataset.theme === 'dark';
    shade = dark ? [.7, .5, .78] : [.84, .68, .86]; cast = dark ? [0, 0, 0, .42] : [.03, .04, .06, .15];
  }
  theme();

  /* ---------- State ---------- */
  const pos = new Float32Array(N * 3), size = new Float32Array(N * 3), tint = new Float32Array(N * 3);
  const fromP = new Float32Array(N * 3), fromS = new Float32Array(N * 3), delay = new Float32Array(N), arc = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    delay[i] = hash(i + 77); arc[i] = 3 + hash(i + 13) * 9;
    const a = hash(i) * TAU, r = 60 + hash(i + 1) * 60;          /* before the first build: scattered far out */
    fromP[i * 3] = Math.cos(a) * r; fromP[i * 3 + 1] = 10 + hash(i + 2) * 50; fromP[i * 3 + 2] = Math.sin(a) * r;
    fromS[i * 3] = fromS[i * 3 + 1] = fromS[i * 3 + 2] = .05;
    const c = palette[0]; tint.set(c, i * 3);
  }
  pos.set(fromP); size.set(fromS);
  let index = 0, began = performance.now(), length = 2600, visible = true, last = began, painted = false;
  const cam = { ...warehouse.cam }, pointer = { x: 0, y: 0, on: 0, want: 0 };
  let width = 1, height = 1, shift = [0, 0], zoom = 1;

  function resize() {
    const r = canvas.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
    width = r.width; height = r.height;
    canvas.width = Math.max(1, Math.round(width * d)); canvas.height = Math.max(1, Math.round(height * d));
    const wide = innerWidth > 900;
    shift = wide ? [.42, -.02] : [0, -.04];
    zoom = wide ? Math.max(1, 1.62 / (width / height)) : Math.max(.82, 1.12 / (width / height));
    painted = false;
  }
  new ResizeObserver(resize).observe(canvas);

  function go(n) {
    if (n === index) return;
    fromP.set(pos); fromS.set(size); index = n; began = performance.now(); length = 1900; painted = false;
  }

  function camera() {
    const cp = Math.cos(cam.pitch), yaw = cam.yaw + (calm ? 0 : pointer.x * .09 * pointer.on);
    const dist = cam.dist * zoom, eye = [Math.sin(yaw) * cp * dist + cam.x, Math.sin(cam.pitch) * dist + cam.y, Math.cos(yaw) * cp * dist];
    const f = [-Math.sin(yaw) * cp, -Math.sin(cam.pitch), -Math.cos(yaw) * cp], r = [Math.cos(yaw), 0, -Math.sin(yaw)];
    const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
    const tan = Math.tan(.24), sx = 1 / (tan * width / height), sy = 1 / tan, near = 10, far = 600, dot = v => -(v[0] * eye[0] + v[1] * eye[1] + v[2] * eye[2]);
    const a = (far + near) / (near - far), b = 2 * far * near / (near - far);
    const m = new Float32Array(16), rows = [[...r, dot(r)], [...u, dot(u)], [-f[0], -f[1], -f[2], -dot(f)]];
    for (let c = 0; c < 4; c++) {
      const z = rows[2][c];
      m[c * 4] = sx * rows[0][c] - shift[0] * z; m[c * 4 + 1] = sy * rows[1][c] - shift[1] * z;
      m[c * 4 + 2] = a * z + (c === 3 ? b : 0); m[c * 4 + 3] = -z;
    }
    /* Where the pointer touches the floor */
    const px = (pointer.x - shift[0]) / sx, py = (pointer.y - shift[1]) / sy;
    const ray = [0, 1, 2].map(k => f[k] + r[k] * px + u[k] * py), hit = (3 - eye[1]) / ray[1];
    return { m, hx: eye[0] + ray[0] * hit, hz: eye[2] + ray[2] * hit };
  }

  function frame(now) {
    requestAnimationFrame(frame);
    if (!visible || document.hidden || width < 2) { last = now; return; }
    if (calm && painted) return;
    const dt = Math.min(.05, (now - last) / 1000), t = calm ? 4 : now / 1000, form = forms[index]; last = now;
    const k = calm ? 1 : clamp((now - began) / length), soft = calm ? 1 : 1 - Math.exp(-dt * 3.2);
    form.live(t, (now - began) / 1000);
    for (const key in cam) cam[key] += (form.cam[key] - cam[key]) * soft;
    pointer.on += (pointer.want - pointer.on) * (calm ? 0 : 1 - Math.exp(-dt * 5));
    const view = camera(), tone = calm ? 1 : 1 - Math.exp(-dt * 6);

    for (let i = 0, j = 0, o = 0; i < N; i++, j += 3, o += 9) {
      const q = k === 1 ? 1 : ease(clamp(k * 1.6 - delay[i] * .6));
      let x = fromP[j] + (form.p[j] - fromP[j]) * q, y = fromP[j + 1] + (form.p[j + 1] - fromP[j + 1]) * q, z = fromP[j + 2] + (form.p[j + 2] - fromP[j + 2]) * q;
      if (q < 1) y += Math.sin(q * Math.PI) * arc[i];
      pos[j] = x; pos[j + 1] = y; pos[j + 2] = z;
      for (let a = 0; a < 3; a++) size[j + a] = fromS[j + a] + (form.s[j + a] - fromS[j + a]) * q;
      if (pointer.on > .02) {
        const dx = x - view.hx, dz = z - view.hz, d = dx * dx + dz * dz;
        if (d < 49) { const p = 1 - d / 49; y += p * p * 3.2 * pointer.on; }
      }
      const c = palette[form.c[i]];
      data[o] = x; data[o + 1] = y; data[o + 2] = z;
      for (let a = 0; a < 3; a++) { tint[j + a] += (c[a] - tint[j + a]) * tone; data[o + 3 + a] = size[j + a]; data[o + 6 + a] = tint[j + a]; }
    }
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, data);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
    gl.uniformMatrix4fv(U.view, false, view.m); gl.uniform3fv(U.shade, shade); gl.uniform4fv(U.cast, cast.map((v, n) => n < 3 ? v * cast[3] : v));
    /* Shadows first, each floor pixel darkened once */
    gl.disable(gl.CULL_FACE); gl.disable(gl.DEPTH_TEST); gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.EQUAL, 0, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR);
    gl.uniform1i(U.shadow, 1); gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, N);
    gl.disable(gl.STENCIL_TEST); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE);
    gl.uniform1i(U.shadow, 0); gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, N);
    painted = true;
  }

  addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    const r = canvas.getBoundingClientRect();
    pointer.x = (e.clientX - r.left) / r.width * 2 - 1; pointer.y = 1 - (e.clientY - r.top) / r.height * 2;
    pointer.want = e.clientY < r.bottom && e.clientY > r.top ? 1 : 0;
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { pointer.want = 0; });
  new IntersectionObserver(e => { visible = e[0].isIntersecting; }).observe(canvas);

  window.Scene = {
    go, theme() { theme(); painted = false; },
    centre() { const r = canvas.getBoundingClientRect(); return { x: r.left + r.width * (.5 + shift[0] / 2), y: r.top + r.height * (.5 - shift[1] / 2), r: Math.min(r.width, r.height) * .36, low: r.bottom, on: visible && r.bottom > 80 }; }
  };
  requestAnimationFrame(frame);
})();
