// Заливка світлом: м'яке розсіяне сяйво, що лягає шарами, як шовк на тлі. Один шейдер для сторінки 8 і карток тарифів
export const LIGHT = `
float lh(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float veil(float b){ b=clamp(b,0.,1.); return b*b*b*(b*(b*6.-15.)+10.); }
// b: 0 світло ще не дійшло, 1 суцільне світло; x у ширинах картки. Три прозорі шари з плавними хвилястими краями
float lightFill(float x,float b,float t){
  b+=(.4-x)*.26*smoothstep(0.,.3,b); // світло падає трохи навскіс, як складки шовку
  float l=.40*veil(b+.10*sin(x*2.3+t*.22+.4))+.34*veil(b*1.12-.04+.13*sin(x*3.1-t*.17+2.1))+.26*veil(b*.94+.03+.16*sin(x*1.7+t*.13+4.2));
  return clamp(l+(lh(gl_FragCoord.xy)-.5)*.075*sqrt(max(l*(1.-l),0.)),0.,1.); } // дрібне зерно плівки прибирає смуги градієнта
`
const FRAG = `precision highp float; uniform vec2 uRes; uniform float uFill,uT,uRem; ${LIGHT}
void main(){
  vec2 q=vec2(gl_FragCoord.x,gl_FragCoord.y)/uRem; float H=uRes.y/uRem, W=uRes.x/uRem;      // rem від лівого нижнього кута
  float solid=min(12.6,H*.62), band=clamp((H-solid)*1.2,13.,29.), front=uFill*(solid+band);
  float b=(front-q.y)/band; 
  float l=lightFill(q.x/23.,b*1.12,uT);
  float core=exp(-dot((q-vec2(W*.34,H*.16))/vec2(W*.8,H*.42),(q-vec2(W*.34,H*.16))/vec2(W*.8,H*.42)));
  float v=mix(.86,1.,core)*mix(.92,1.,smoothstep(0.,.8,b)); l*=smoothstep(0.,.06,uFill);
  gl_FragColor=vec4(vec3(v)*l,l); }`

// Одне приховане полотно WebGL малює всі картки по черзі
export function planLight(plans) {
  const off = document.createElement('canvas'), gl = off.getContext('webgl', { premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: false })
  if (!gl) { plans.forEach((p) => p.classList.add('flat')); return () => {} }
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); return s }
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a; void main(){ gl_Position=vec4(a,0.,1.); }')); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr); gl.useProgram(pr)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'a'); gl.linkProgram(pr); gl.useProgram(pr); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  const U = Object.fromEntries(['uRes', 'uFill', 'uT', 'uRem'].map((k) => [k, gl.getUniformLocation(pr, k)]))
  const items = plans.map((p) => { const c = document.createElement('canvas'), sk = p.querySelector('.sk'); sk.append(c); return { p, sk, c, x: c.getContext('2d'), v: 0, last: -1 } })
  return (t, dt, calm) => {
    const dpr = Math.min(2, Math.max(1, devicePixelRatio)), rem = parseFloat(getComputedStyle(document.documentElement).fontSize) * dpr
    for (const it of items) {
      const goal = it.p.classList.contains('on') ? 1 : 0; it.v = calm ? goal : it.v + (goal - it.v) * (1 - Math.exp(-dt * (goal ? 4.4 : 6)))
      if (Math.abs(goal - it.v) < 0.002) it.v = goal
      if (it.v === 0) { if (it.last !== 0) { it.x.clearRect(0, 0, it.c.width, it.c.height); it.last = 0 } continue }
      const w = Math.round(it.sk.clientWidth * dpr), h = Math.round(it.sk.clientHeight * dpr); if (!w || !h) continue
      if (off.width < w || off.height < h) { off.width = Math.max(off.width, w); off.height = Math.max(off.height, h) }
      gl.viewport(0, 0, w, h); gl.uniform2f(U.uRes, w, h); gl.uniform1f(U.uFill, it.v); gl.uniform1f(U.uT, calm ? 0 : t % 600); gl.uniform1f(U.uRem, rem); gl.drawArrays(gl.TRIANGLES, 0, 3)
      if (it.c.width !== w || it.c.height !== h) { it.c.width = w; it.c.height = h } else it.x.clearRect(0, 0, w, h)
      it.x.drawImage(off, 0, off.height - h, w, h, 0, 0, w, h); it.last = it.v
    }
  }
}
