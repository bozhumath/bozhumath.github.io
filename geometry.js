const root = document.documentElement;
const toggle = document.querySelector('#language');
const canvas = document.querySelector('canvas');
const reset = document.querySelector('#reset-view');
const url = new URL(location.href);

function language(zh) {
  root.lang = zh ? 'zh' : 'en';
  document.title = zh ? '朱波 · 清华大学丘成桐数学科学中心' : 'Bo Zhu 朱波 · Mathematics at Tsinghua University';
  canvas.setAttribute('aria-label', zh ? '悬链面。拖动或用方向键旋转，按 Home 键复位。' :
    'A catenoid. Rotate with the arrow keys or drag. Press Home to reset.');
  reset.title = zh ? '恢复初始视角' : 'Reset view';
  reset.setAttribute('aria-label',reset.title);
  toggle.setAttribute('aria-label',zh ? 'Switch to English' : '切换至中文');
  document.querySelector('nav').setAttribute('aria-label',zh ? '主导航' : 'Main');
  document.querySelector('.skip').textContent=zh ? '跳到正文' : 'Skip to content';
}
language(url.searchParams.get('lang') === 'zh');
toggle.hidden = false;
toggle.onclick = () => {
  const zh = root.lang !== 'zh';
  language(zh);
  const here = new URL(location.href);
  if (zh) here.searchParams.set('lang','zh');
  else here.searchParams.delete('lang');
  if (/^https?:$/.test(location.protocol)) history.replaceState(null,'',here);
};

// Orthographic view of X(u,v) = (cosh(v) cos(u), cosh(v) sin(u), v).
const ctx = canvas.getContext('2d');
const {sin,cos,cosh,sinh,hypot,PI} = Math;
const N = 80, M = 40, V = 1.45;
let tilt, roll, drag, pending;
const cells = Array.from({length:M+1},(_,j) => {
  const v = (2*j/M-1)*V;
  return Array.from({length:N+1},(_,i) => {
    const u = i/N*2*PI;
    return [cosh(v)*cos(u),cosh(v)*sin(u),v,sin(u)/cosh(v),-sinh(v)/cosh(v)];
  });
});

function line(a,b,color,w) {
  ctx.strokeStyle=color;
  ctx.lineWidth=w;
  ctx.beginPath();
  ctx.moveTo(a.x,a.y);
  ctx.lineTo(b.x,b.y);
  ctx.stroke();
}

function render() {
  pending = false;
  const scale = Math.min(3,devicePixelRatio || 1);
  const width = Math.round(canvas.clientWidth*scale);
  if (!width) return;
  if (width !== canvas.width) {
    canvas.width=width;
    canvas.height=Math.round(width*72/95);
  }
  const S=sin(tilt), C=cos(tilt), A=sin(roll), B=cos(roll);
  const project=([x,y,z,ny,nz])=>{
    const p = y*S-z*C;
    return {x:x*B-p*A,y:x*A+p*B,d:y*C+z*S,n:ny*C+nz*S};
  };
  const points=cells.map(row=>row.map(project));
  const size=Math.min(98,220/(V*C*Math.abs(A)+cosh(V)*hypot(B,S*A)),
    169/(V*C*Math.abs(B)+cosh(V)*hypot(A,S*B)));
  const ratio=canvas.width/475;
  ctx.setTransform(ratio,0,0,ratio,0,0);
  ctx.clearRect(0,0,475,361);
  ctx.translate(237.5,180);
  ctx.scale(size,size);
  ctx.setLineDash([3/size,5/size]);
  line(project([0,0,-2.5]),project([0,0,2.5]),'#6c999588',.9/size);
  ctx.setLineDash([]);

  // Draw translucent strips back to front. The central parallel is a geodesic.
  const faces=[];
  for(let j=0;j<M;j++) for(let i=0;i<N;i++) {
    const a=points[j][i],b=points[j][i+1],c=points[j+1][i+1],d=points[j+1][i];
    faces.push({a,b,c,d,i,j,depth:a.d+c.d});
  }
  faces.sort((p,q)=>p.depth-q.depth);
  ctx.lineJoin='round';
  ctx.lineCap='round';
  for(const {a,b,c,d,i,j,depth} of faces) {
    const visible=(a.n+c.n)/2;
    const shade=Math.min(1,Math.abs(visible));
    ctx.fillStyle='rgba(22,132,123,'+(.038+.21*(1-shade)**2+Math.max(0,depth)*.018)+')';
    ctx.beginPath();
    ctx.moveTo(a.x,a.y);
    ctx.lineTo(b.x,b.y);
    ctx.lineTo(c.x,c.y);
    ctx.lineTo(d.x,d.y);
    ctx.closePath();
    ctx.fill();
    const ink='rgba(0,84,82,'+Math.max(.16,.5+.117*depth)+')';
    line(a,d,ink,(i%2?.53:.86)/size);
    if (j===M/2) line(a,b,depth<0?'#c47d4d':'#bd4b14',2.2/size);
    else line(a,b,j===0?'#095d58':ink,(j===0?1.6:.82)/size);
    if(j===M-1) line(c,d,'#095d58',1.6/size);
  }
  const dot=points[M/2][N/8];
  ctx.beginPath();
  ctx.arc(dot.x,dot.y,4.7/size,0,2*PI);
  ctx.fillStyle='#c4531e'; ctx.fill();
  ctx.strokeStyle='#fffaf0'; ctx.lineWidth=1.3/size; ctx.stroke();
}
function update() {
  tilt=Math.max(-1.46,Math.min(1.46,tilt));
  if(!pending) { pending=true; requestAnimationFrame(render); }
}
function restore() { tilt=.31; roll=.31; update(); }
canvas.onpointerdown = e => {
  if (!e.isPrimary || e.button!==0) return;
  canvas.setPointerCapture(e.pointerId);
  drag={x:e.clientX,y:e.clientY,tilt,roll,id:e.pointerId};
};
canvas.onpointermove = e => {
  if (drag?.id !== e.pointerId) return;
  roll=drag.roll+4*(e.clientX-drag.x)/canvas.clientWidth;
  tilt=drag.tilt+3*(e.clientY-drag.y)/canvas.clientWidth;
  update();
};
canvas.onlostpointercapture = () => {drag=null};
canvas.onkeydown = e => {
  switch(e.key) {
    case 'ArrowRight': roll+=.12; break;
    case 'ArrowLeft': roll-=.12; break;
    case 'ArrowUp': tilt-=.09; break;
    case 'ArrowDown': tilt+=.09; break;
    case 'Home': restore(); break;
    default: return;
  }
  e.preventDefault(); update();
};
reset.onclick=restore;
document.querySelector('figure').hidden=false;
restore();
new ResizeObserver(update).observe(canvas);
