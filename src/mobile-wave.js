// Дві стрічки з тонких ліній за логотипом. Усю форму рахує вершинний шейдер, процесор передає лише час.
// Кожна лінія — вузька смужка зі згладженим краєм, тому вона не рябить на жодному екрані.
const SEG = 110, A = 34, B = 30, N = A + B
const VS = `attribute vec3 a; uniform vec2 uR; uniform float uT,uW; varying float vS,vB;
float line(float x,float k,float r){ float s=k*2.-1., t=uT;
  if(r<.5){ float w=17.*sin(x*6.6+t*.34+.5)*(.75+.25*sin(x*2.1-t*.21)); return 27.*sin(x*9.4-t*.42+2.1)*(.7+.3*sin(x*2.6+t*.17))+s*w+s*s*5.*sin(x*5.+t*.3); }
  float w=46.*sin(x*3.05-t*.23+.55)*(.7+.3*sin(x*1.7+t*.19)); return 15.*sin(x*3.9+t*.29+.4)+s*w+s*s*9.*cos(x*2.3-t*.2)+6.; }
void main(){ float r=step(${A}.,a.y), k=r<.5?a.y/${A - 1}.:(a.y-${A}.)/${B - 1}., x=a.x, e=.004, y=line(x,k,r), d=(line(x+e,k,r)-y)/(e*uR.x);
  vec2 n=normalize(vec2(-d,1.)), p=vec2(x*uR.x,uR.y*.5+y)+n*a.z*uW; vS=a.z;
  float side=smoothstep(0.,.1,x)*.35+.65, mid=1.-.35*smoothstep(.22,0.,abs(x-.5)); vB=(r<.5?.30:.125)*mid*side*(.72+.28*sin(x*6.+uT*.5+r*2.));
  gl_Position=vec4(p.x/uR.x*2.-1.,1.-p.y/uR.y*2.,0.,1.); }`
const FS = `precision mediump float; varying float vS,vB; void main(){ float c=vB*(1.-smoothstep(.15,1.,abs(vS))); gl_FragColor=vec4(c*.96,c*.97,c,c); }`

export function createWave(cv) {
  const gl = cv.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true, depth: false, stencil: false, powerPreference: 'low-power' }); if (!gl) return null
  let U, still = matchMedia('(prefers-reduced-motion: reduce)').matches, on = false, id = 0, t0 = 0, at = 6, W = 1, H = 1, live = true
  function build() {
    const p = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o) }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return false; gl.useProgram(p)
    const v = new Float32Array(N * (SEG + 1) * 6), ix = new Uint16Array(N * SEG * 6); let q = 0, j = 0
    for (let l = 0; l < N; l++) for (let i = 0; i <= SEG; i++) { for (const z of [-1, 1]) { v[q++] = i / SEG; v[q++] = l; v[q++] = z } if (i < SEG) { const o = (l * (SEG + 1) + i) * 2; ix.set([o, o + 1, o + 2, o + 1, o + 3, o + 2], j); j += 6 } }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW)
    const a = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 3, gl.FLOAT, false, 0, 0)
    U = { R: gl.getUniformLocation(p, 'uR'), T: gl.getUniformLocation(p, 'uT'), W: gl.getUniformLocation(p, 'uW') }; gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); return true
  }
  const draw = () => { gl.viewport(0, 0, cv.width, cv.height); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform2f(U.R, W, H); gl.uniform1f(U.T, at); gl.uniform1f(U.W, 0.95); gl.drawElements(gl.TRIANGLES, N * SEG * 6, gl.UNSIGNED_SHORT, 0) }
  const frame = (t) => { if (!on || !live) return; at += Math.min(50, t - t0) / 1000; t0 = t; draw(); id = requestAnimationFrame(frame) }
  const size = () => { const r = Math.min(devicePixelRatio, 2.5), w = cv.clientWidth, h = cv.clientHeight; if (!w || (w === W && h === H)) return; W = w; H = h; cv.width = Math.round(w * r); cv.height = Math.round(h * r); if (live) draw() }
  if (!build()) return null
  size(); new ResizeObserver(size).observe(cv)
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); live = false }); cv.addEventListener('webglcontextrestored', () => { live = build(); if (live) { draw(); if (on) { on = false; run(true) } } })
  const run = (v) => { v = v && !still; if (v === on) return; on = v; cancelAnimationFrame(id); if (on) { t0 = performance.now(); id = requestAnimationFrame(frame) } }
  return { run, get on() { return on } }
}

// Хвиля голосу в панелі «Що слухає Forma»
export function createEq(cv) {
  const c = cv.getContext('2d'), n = 58; let on = false, id = 0, W = 0, H = 0; const calm = matchMedia('(prefers-reduced-motion: reduce)')
  const draw = (t) => {
    c.clearRect(0, 0, W, H); c.fillStyle = '#e9e9ec'; c.beginPath()
    for (let i = 0; i < n; i++) { const q = (i - (n - 1) / 2) / (n / 2), v = Math.abs(Math.sin(i * 1.9 + t * 1.7) * 0.6 + Math.sin(i * 0.71 - t * 2.3) * 0.5), h = Math.max(2, H * (0.05 + 0.95 * v * Math.exp(-q * q * 5.5))), w = 2, x = (i + 0.5) * W / n - w / 2; c.roundRect(x, (H - h) / 2, w, h, 1) }
    c.fill()
  }
  const frame = (ms) => { if (!on) return; draw(ms / 1000); id = requestAnimationFrame(frame) }
  return { run(v) {
    on = v; cancelAnimationFrame(id); if (!v) return
    const r = Math.min(devicePixelRatio, 3); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * r; cv.height = H * r; c.setTransform(r, 0, 0, r, 0, 0)
    if (calm.matches) draw(2.1); else id = requestAnimationFrame(frame)
  } }
}
