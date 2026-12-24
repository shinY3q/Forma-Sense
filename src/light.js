// Заливка світлом: суцільне сяйво, що на краю розсипається на зерна. Один шейдер для сторінки 8 і карток тарифів
export const LIGHT = `
float lh(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float ln2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(lh(i),lh(i+vec2(1.,0.)),f.x),mix(lh(i+vec2(0.,1.)),lh(i+vec2(1.,1.)),f.x),f.y); }
// шар зерен: p у ширинах картки, n зерен на ширину, dens частка ввімкнених, px розмір пікселя в тих самих одиницях
float grains(vec2 p,float n,float dens,float t,float px){
  float an=n*.37; vec2 g=mat2(cos(an),sin(an),-sin(an),cos(an))*p*n; g.x+=lh(vec2(floor(g.y),n))*7.; vec2 id=floor(g), f=fract(g)-.5; // повернута зсунута сітка: рядів не видно
  float a=lh(id), b=lh(id+71.7), c=lh(id+143.3), aa=max(px*n,.02);
  float r=mix(.13,.40,b*b), d=length(f-(vec2(b,c)-.5)*(1.-2.*r)*.9);
  float on=smoothstep(a-.05,a+.05,dens*1.1-.05), tw=.72+.28*sin(t*(1.2+c*2.)+a*40.);
  return on*tw*(1.-smoothstep(r-aa,r+aa*.6,d))*mix(1.,.55,smoothstep(.35,1.,aa)); }
// b: 0 світло ще не дійшло, 1 суцільне світло
float lightFill(vec2 p,float b,float t,float px){
  b+=(ln2(p*4.+t*.05)-.5)*.22*smoothstep(-.3,.1,b)*(1.-smoothstep(.9,1.25,b));
  float k=clamp(b,0.,1.), base=smoothstep(.42,1.,k), haze=k*k*.34;
  float g=1.-(1.-grains(p,120.,smoothstep(.05,.80,k),t,px))*(1.-.95*grains(p+3.1,66.,smoothstep(-.05,.70,k)*.62,t,px))*(1.-grains(p+7.7,34.,smoothstep(-.25,.55,b)*.20,t,px));
  return 1.-(1.-base)*(1.-haze)*(1.-g*.96); }
`
const FRAG = `precision highp float; uniform vec2 uRes; uniform float uFill,uT,uRem; ${LIGHT}
void main(){
  vec2 q=vec2(gl_FragCoord.x,gl_FragCoord.y)/uRem; float H=uRes.y/uRem, W=uRes.x/uRem;      // rem від лівого нижнього кута
  float solid=min(13.4,H*.66), band=clamp(H-solid,7.5,21.), front=uFill*(solid+band);
  float b=(front-q.y)/band; vec2 p=(q-vec2(0.,uT*.10))/23.;
  float l=lightFill(p,b,uT,1./uRem/23.);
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
