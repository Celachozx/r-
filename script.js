/* ---------- ROSA 3D ---------- */
const lienzo = document.getElementById('rosa');
const gl = lienzo.getContext('webgl', {antialias:true});

const vs = `
precision highp float;
attribute vec2 p;            // p.x = ángulo en espiral, p.y = base→borde
uniform float abrir, giro;
varying vec3 pos; varying vec2 dato;
const float PI = 3.14159265;

vec3 petalo(float t, float x){
  float fi = PI/2.0 * exp(-t/(8.0*PI)) * mix(0.12, 1.0, abrir);
  float m = 1.0 - mod(3.6*t, 2.0*PI)/PI;
  float q = 1.25*m*m - 0.25;
  float X = 1.0 - 0.5*q*q;
  float k = 1.27689*x - 1.0;
  float y = 1.95653*x*x*k*k*sin(fi);
  float r = X*(x*sin(fi) + y*cos(fi));
  float h = X*(x*cos(fi) - y*sin(fi));
  return vec3(r*sin(t), h - 0.35, r*cos(t));
}
vec3 mover(vec3 v){
  float c = cos(giro), s = sin(giro);
  v = vec3(c*v.x + s*v.z, v.y, c*v.z - s*v.x);
  c = cos(0.85); s = sin(0.85);                 // inclinación hacia la cámara
  return vec3(v.x, c*v.y - s*v.z, s*v.y + c*v.z);
}
void main(){
  pos = mover(petalo(p.x, p.y));
  dato = p;
  float e = mix(0.55, 1.0, abrir) * 0.9;
  gl_Position = vec4(pos.xy*e, -pos.z*0.5, 1.0 - pos.z*0.08);
}`;

const fs = `
#extension GL_OES_standard_derivatives : enable
precision highp float;
varying vec3 pos; varying vec2 dato;
void main(){
  vec3 n = normalize(cross(dFdx(pos), dFdy(pos)));
  if(n.z < 0.0) n = -n;
  vec3 luz = normalize(vec3(-0.4, 0.7, 0.6));
  float dif = max(dot(n, luz), 0.0);
  float brillo = pow(max(dot(reflect(-luz, n), vec3(0,0,1)), 0.0), 18.0);
  float x = dato.y;
  vec3 color = mix(vec3(0.28,0.0,0.05), vec3(0.93,0.04,0.22), smoothstep(0.15,0.9,x));
  color *= 0.35 + 0.85*dif;
  color += vec3(1.0,0.45,0.6) * (smoothstep(0.93,1.0,x)*0.45 + brillo*0.3);
  color += 0.025*sin(dato.x*90.0)*x;            // venas suaves
  gl_FragColor = vec4(color, 1.0);
}`;

let uAbrir, uGiro, total = 0;
if (gl) {
  gl.getExtension('OES_standard_derivatives');
  const prog = gl.createProgram();
  [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(([tipo, codigo]) => {
    const s = gl.createShader(tipo);
    gl.shaderSource(s, codigo);
    gl.compileShader(s);
    gl.attachShader(prog, s);
  });
  gl.linkProgram(prog);
  gl.useProgram(prog);

  // Malla de la rosa
  const NT = 1400, NX = 22, T0 = -2*Math.PI, T1 = 15*Math.PI, v = [];
  const t = i => T0 + (T1-T0)*i/NT;
  for (let i = 0; i < NT; i++)
    for (let j = 0; j < NX; j++) {
      const a = t(i), b = t(i+1), c = j/NX, d = (j+1)/NX;
      v.push(a,c, b,c, a,d,  a,d, b,c, b,d);
    }
  total = v.length/2;
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  uAbrir = gl.getUniformLocation(prog, 'abrir');
  uGiro = gl.getUniformLocation(prog, 'giro');
  gl.enable(gl.DEPTH_TEST);
}

/* ---------- LLUVIA DE PÉTALOS, CORAZONES Y DESTELLOS ---------- */
const fondo = document.getElementById('lluvia');
const ctx = fondo.getContext('2d');
let W, H, cosas = [];

function ajustar(){
  W = fondo.width = innerWidth;
  H = fondo.height = innerHeight;
  const lado = Math.round(lienzo.clientWidth * Math.min(devicePixelRatio, 2));
  lienzo.width = lienzo.height = lado;
  if (gl) gl.viewport(0, 0, lado, lado);
}
addEventListener('resize', ajustar);
ajustar();

const azar = (a,b) => a + Math.random()*(b-a);
for (let i = 0; i < 80; i++) cosas.push({
  tipo: i % 8 === 0 ? 'corazon' : i % 2 ? 'petalo' : 'destello',
  x: azar(0,W), y: azar(-H,H), r: azar(4,11), v: azar(.4,1.6), f: azar(0,6.28)
});

function dibujarLluvia(s){
  ctx.clearRect(0,0,W,H);
  for (const c of cosas) {
    c.y += c.v;
    c.x += Math.sin(s + c.f)*0.6;
    if (c.y > H + 20) { c.y = -20; c.x = azar(0,W); }
    const r = c.r;
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.beginPath();
    if (c.tipo === 'petalo') {
      ctx.rotate(s + c.f);
      ctx.scale(1, Math.abs(Math.sin(s*1.5 + c.f))*0.7 + 0.3);
      ctx.moveTo(0,-r);
      ctx.bezierCurveTo(r*1.4,-r, r, r, 0, r);
      ctx.bezierCurveTo(-r, r, -r*1.4,-r, 0,-r);
      ctx.fillStyle = '#e8285ccc';
    } else if (c.tipo === 'corazon') {
      ctx.moveTo(0, r);
      ctx.bezierCurveTo(-r*2,-r*.3, -r*.6,-r*1.6, 0,-r*.5);
      ctx.bezierCurveTo(r*.6,-r*1.6, r*2,-r*.3, 0, r);
      ctx.fillStyle = '#ff8fabbb';
    } else {
      const k = r*(0.35 + 0.35*Math.abs(Math.sin(s*3 + c.f)));
      ctx.moveTo(0,-k);
      for (const [x,y] of [[k,0],[0,k],[-k,0],[0,-k]]) ctx.quadraticCurveTo(0,0,x,y);
      ctx.fillStyle = '#fff3c4';
      ctx.shadowColor = '#ffd86b';
      ctx.shadowBlur = 10;
    }
    ctx.fill();
    ctx.restore();
  }
}

/* ---------- ANIMACIÓN ---------- */
let inicio = performance.now();
function animar(ahora){
  const s = ahora/1000;
  const a = Math.min(Math.max((ahora - inicio - 600)/4000, 0), 1);
  const abrir = a*a*(3 - 2*a);
  if (gl) {
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform1f(uAbrir, abrir);
    gl.uniform1f(uGiro, (1-abrir)*3 + Math.sin(s*0.5)*0.45);
    gl.drawArrays(gl.TRIANGLES, 0, total);
  }
  lienzo.style.opacity = Math.min(a*5, 1);
  dibujarLluvia(s);
  requestAnimationFrame(animar);
}
requestAnimationFrame(animar);

// Tocar la pantalla: la rosa vuelve a florecer
addEventListener('click', () => inicio = performance.now());
