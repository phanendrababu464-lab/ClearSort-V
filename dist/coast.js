// Reassemble displaced image fragments when the pointer leaves each tile.
const scene = document.querySelector('.coast');
const photo = scene.querySelector('img');
const canvas = scene.querySelector('canvas');
const ctx = canvas.getContext('2d');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
let pointer, frame, lastTime;
const fragments = new Map();
function draw(time) {
  const dt = Math.min((time - (lastTime || time)) / 1000, .05);
  lastTime = time;
  const width = scene.clientWidth, height = scene.clientHeight;
  if (!width || !height || motion.matches || !photo.naturalWidth) { reset(); return; }
  const scale = Math.min(devicePixelRatio, 2);
  if (canvas.width !== Math.round(width * scale) || canvas.height !== Math.round(height * scale)) {
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
  }
  ctx.setTransform(scale,0,0,scale,0,0);
  ctx.clearRect(0,0,width,height);
  const zoom = Math.max(width/photo.naturalWidth,height/photo.naturalHeight);
  const ox = (photo.naturalWidth*zoom-width)/2, oy = (photo.naturalHeight*zoom-height)/2;
  const tile = 7, radius = Math.min(width*.22,95);
  if (pointer) {
    for (let y=Math.max(0,Math.floor((pointer.y-radius)/tile)*tile); y<Math.min(height,pointer.y+radius); y+=tile) {
      for (let x=Math.max(0,Math.floor((pointer.x-radius)/tile)*tile); x<Math.min(width,pointer.x+radius); x+=tile) {
        const force=1-Math.hypot(x-pointer.x,y-pointer.y)/radius;
        if(force<=0) continue;
        const key=x+','+y;
        const part=fragments.get(key)||{x,y,p:0,angle:Math.sin(x*19+y*13)*Math.PI*2};
        part.p=Math.min(force,part.p+dt*4) > part.p ? Math.min(force,part.p+dt*4) : part.p;
        fragments.set(key,part);
      }
    }
  }
  for(const [key,f] of fragments){
    f.p=Math.max(0,f.p-dt*.85);
    if(!f.p){ fragments.delete(key); continue; }
    ctx.fillStyle='rgba(39,38,61,'+f.p+')';ctx.fillRect(f.x,f.y,tile,tile);
  }
  for(const f of fragments.values()){
    const depth=1/(1-.38*f.p), drift=65*f.p;
    ctx.save();
    ctx.translate(f.x+Math.cos(f.angle)*drift*depth,f.y+(Math.sin(f.angle)-.6)*drift*depth);
    ctx.rotate(f.p*Math.sin(f.angle));ctx.scale(depth,depth);
    ctx.drawImage(photo,(f.x+ox)/zoom,(f.y+oy)/zoom,tile/zoom,tile/zoom,0,0,tile,tile);
    ctx.restore();
  }
  frame=pointer||fragments.size ? requestAnimationFrame(draw) : 0;
}
function reset(){cancelAnimationFrame(frame);frame=0;lastTime=0;pointer=null;fragments.clear();ctx.clearRect(0,0,canvas.width,canvas.height);}
function interact(e){
  if(motion.matches || !photo.naturalWidth)return;
  const box=scene.getBoundingClientRect();pointer={x:e.clientX-box.left,y:e.clientY-box.top};
  if(!frame)frame=requestAnimationFrame(draw);
}
scene.addEventListener('pointermove',interact);
scene.addEventListener('pointerdown',interact);
for(const event of ['pointerleave','pointerup','pointercancel'])scene.addEventListener(event,()=>{pointer=null});
motion.addEventListener('change',reset);
