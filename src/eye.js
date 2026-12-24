// Око, яке не бачить вікна Forma під час демонстрації екрана. Повіки матові, райдужку, кільце й бліки рахує шейдер.
// b: 0 око бачить, 1 осліпло. Спалах проходить навскіс, за ним райдужка стає гладкою сірою лінзою
import * as THREE from 'three'

const HEAD = `varying vec3 vE; uniform float uB,uPu;
  float hs(float n){ return fract(sin(n*127.1)*43758.5453); }
  float wr(float i,float per){ return i-per*floor((i+.5)/per); }
  float ns(float x,float per){ float i=floor(x), f=x-i; f=f*f*(3.-2.*f); return mix(hs(wr(i,per)+per),hs(wr(i+1.,per)+per),f); }`
const IRIS = `
  vec3 e=normalize(vE); float th=acos(clamp(e.z,-1.,1.)), an=atan(e.y,e.x)/6.2831853+.5, R=.535, q=th/R, aw=max(fwidth(th),1e-4)*1.1;
  vec3 vw=normalize(vViewPosition); vec2 nv=(normal-vw*dot(normal,vw)).xy;                                                          // бліки стоять на місці, коли око повертається
  float pu=mix(uPu,.12,smoothstep(0.,.35,uB)), r=clamp((th-pu)/(R*.965-pu),0.,1.);
  // волокна: пучки різної довжини, у кожному тонкі промені. Дрібні зникають раніше, ніж стануть тонші за піксель
  float cell=aw/(6.2831853*max(sin(th),.05)), k2=1.-smoothstep(.14,.42,cell*116.), k3=1.-smoothstep(.14,.42,cell*210.);
  float bend=an+.0009*sin(r*5.+an*43.98230);
  float g1=ns(bend*29.,29.), g2=ns(bend*83.+.4,83.), f2=mix(.5,ns(bend*116.,116.),k2), f3=mix(.5,ns(bend*210.,210.),k3), g4=ns(bend*61.+.7,61.);
  float tuft=smoothstep(.10,.85,g1*.45+g2*.55), ray=pow(clamp(f2*.60+f3*.56,0.,1.),2.)*1.55, len=mix(.55,1.5,g2*.45+g1*.55);
  float ir=(.34+.78*tuft)*mix(.32,1.,ray)*mix(1.,.36,smoothstep(len*.35,len,r));  // світло йде від зіниці й гасне до кільця
  ir*=mix(1.,.55+.45*g4,smoothstep(.45,1.,r)); ir+=.10*ray*smoothstep(.5,0.,r); ir*=smoothstep(0.,.05,r)*.35+.65; ir*=smoothstep(-aw,aw*1.5+.016,th-pu);
  ir*=mix(.80,1.06,smoothstep(.45,-.35,e.y));
  // осліпла лінза: гладка, світліша донизу праворуч, темніє лише біля кільця
  float lens=mix(.55,.71,smoothstep(-.8,.7,dot(e.xy,vec2(.62,-.78))/.5)); lens*=1.-.42*smoothstep(.72,1.,q)*mix(1.,.35,smoothstep(-.3,.4,dot(e.xy,vec2(.62,-.78))));
  float d=dot(e.xy,normalize(vec2(1.,-.55))), front=mix(-1.25,1.25,clamp(uB/.5,0.,1.)), done=smoothstep(front+.10,front-.22,d);
  float flash=exp(-pow((d-front)/.20,2.))*smoothstep(0.,.05,uB)*(1.-smoothstep(.46,.60,uB));
  float in1=1.-smoothstep(-aw-.022,aw+.006,th-R*.965), c=mix(ir,lens*mix(1.,.90,smoothstep(.55,1.,uB)),done)*in1;
  // металеве кільце: одна м'яка лінія завширшки в кілька пікселів, тому не мерехтить під час руху
  float rl=.62+.38*sin(an*12.56637+2.2), rw=max(.0125,aw*1.5); c+=exp(-(th-R)*(th-R)/(rw*rw))*mix(.46,.70,rl);
  c+=flash*1.05;
  // дуга світла ліворуч угорі й м'яке світло на боках кулі
  vec2 A=vec2(-.79,.36), B=vec2(-.35,.615), D=B-A; float L=length(D), s=dot(nv-A,D)/(L*L), h=dot(nv-A,vec2(-D.y,D.x)/L)-.150*s*(1.-s);
  float body=smoothstep(0.,.38,s)*smoothstep(1.,.52,s), aa=max(fwidth(h),1e-4), arc=body*(1.-smoothstep(.002,.018+aa*2.,abs(h)))*.95+body*exp(-h*h/.0011)*.16;
  float side=smoothstep(.80,1.,abs(nv.x))*smoothstep(.55,.05,abs(nv.y+.05))*.34;
  float dot1=exp(-dot(nv-vec2(-.285,.300),nv-vec2(-.285,.300))/.00085)*done*in1*.75;
  c+=(arc+side)*(1.-.4*in1)+dot1;
  totalEmissiveRadiance=vec3(pow(clamp(c,0.,1.35),1.9)*.92);`
// корпус: темний матовий метал, світло лише по контуру й зверху; на нижній повіці вигравійовано ////
const BODY = `
  vec3 w=normalize(vE); float nd=clamp(dot(normal,normalize(vViewPosition)),0.,1.), fr=pow(1.-nd,4.6), up=normal.y*.5+.5;
  float body=.0095+.044*pow(up,3.), lit=body+fr*mix(.36,.70,smoothstep(.15,.95,up));
  lit=mix(.012,lit,smoothstep(.02,.23,nd));                                 // світло гасне перед самим контуром, і край не блимає
  outgoingLight=vec3(lit)+outgoingLight*.05;
  float ph=atan(-vE.y,vE.z)*1.07, ew=max(fwidth(ph),1e-4)*1.6, cut=0.;
  if(vE.y<0.&&vE.z>0.) for(int i=0;i<4;i++){ vec2 a=vec2(.345+float(i)*.050,-.262), b=a+vec2(.052,.098), p=vec2(vE.x,-ph), u=b-a; float t=clamp(dot(p-a,u)/dot(u,u),0.,1.); cut=max(cut,1.-smoothstep(.0055-ew*.5,.0060+ew,length(p-a-u*t))); }
  outgoingLight+=cut*.085;
  if(!gl_FrontFacing) outgoingLight=vec3(.003);
  #include <opaque_fragment>`

// край повік: сіра полиця, по її середині м'яка світла лінія. До обох країв полиця темніє, тому межа з кулею не мерехтить
const LIP = `float lr=length(vE), lx=mix(.35,1.,smoothstep(1.05,.15,abs(vE.x+.12))), lw=.0125;
  outgoingLight=vec3(.010+.085*smoothstep(1.016,1.044,lr)*smoothstep(1.080,1.060,lr)+.42*exp(-(lr-1.052)*(lr-1.052)/(lw*lw)))*lx;
  #include <opaque_fragment>`

export function createEye(root) {
  const at = (n) => root.getObjectByName(n), up = at('g_up'), low = at('g_low'), ball = at('g_ball'), u = { uB: { value: 0 }, uPu: { value: 0.18 } }, mats = {}
  root.traverse((o) => { if (o.isMesh) { o.receiveShadow = o.castShadow = true; mats[o.material.name] ??= o.material; o.material = mats[o.material.name] } })
  const Q = { shell: [0.62, 1, 0x4a4a4a], rim: [0.5, 1, 0x808080], edge: [0.5, 1, 0xd0d0d0], hinge: [0.62, 1, 0x262626], inner: [0.9, 0, 0x020202], eyeball: [0.5, 0, 0x000000] }
  for (const n in Q) { const m = mats[n], q = Q[n]; m.roughness = q[0]; m.metalness = q[1]; m.color.set(q[2]); m.dithering = true }
  mats.shell.side = THREE.DoubleSide
  const hook = (m, key, head, a, b) => {
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u)
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vE;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvE=position;')
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${head}`).replace(a, b); if (key === 'eyeball') s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight=totalEmissiveRadiance;\n#include <opaque_fragment>')
    }
    m.customProgramCacheKey = () => key
  }
  hook(mats.eyeball, 'eyeball', HEAD, '#include <emissivemap_fragment>', IRIS); hook(mats.rim, 'eye-rim', 'varying vec3 vE;', '#include <opaque_fragment>', LIP); hook(mats.edge, 'eye-edge', 'varying vec3 vE;', '#include <opaque_fragment>', LIP); hook(mats.shell, 'eye-shell', 'varying vec3 vE;', '#include <opaque_fragment>', BODY)
  let gx = 0, gy = 0, blink = 0
  return { root, update(t, dt, s, mx, my) {
    const b = s.b, see = 1 - Math.min(1, b * 2.2), k = Math.min(1, dt * 7)
    // поки бачить, стежить за курсором; осліпле дивиться прямо й ледь рухається
    gx += ((mx * 0.34 + s.lx) * see - gx) * k; gy += ((my * 0.15 + s.ly) * see - gy) * k
    ball.rotation.set(-gy + (1 - see) * Math.sin(t * 1.3) * 0.008, gx + (1 - see) * Math.sin(t * 0.9) * 0.014, 0)
    const c = (t % 5.2) / 0.34, auto = c < 1 ? Math.sin(c * Math.PI) ** 2 : 0
    blink = Math.max(auto * see * s.open, 0.62 * Math.sin(Math.PI * Math.min(1, Math.max(0, (b - 0.04) / 0.5))) ** 2) // від спалаху око мружиться
    const o = s.open * (1 - blink)
    up.rotation.x = -(0.012 + 0.575 * o + gy * 0.25 * o); low.rotation.x = 0.012 + 0.55 * o - gy * 0.12 * o
    u.uB.value = b; u.uPu.value = 0.188 + 0.014 * Math.sin(t * 0.8)
  } }
}
