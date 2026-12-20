// A trefoil in R³. Draw filaments in short, depth-sorted sections so that
// the crossings remain intact when the reader rotates the sculpture.
(() => {
  const canvas = document.querySelector('#sculpt'), ctx = canvas.getContext('2d')
  const spin = document.querySelector('#spin'), {sin, cos, PI, hypot} = Math
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  let running = !motion.matches, visible = false, yaw = -.08, pitch = .23, drag, frame, tick = 0
  let seed = 2049
  function random() {seed = (Math.imul(1664525,seed)+1013904223)>>>0; return seed/4294967296}
  const n = 400, threads = []
  for(let i=0; i<152; i++){
    const a = i*2.4, loose = i>128, r=loose ? .69+random()*.42 : .49+random()*.17
    const phase=random()*6.28, radius=loose?.22:.065
    const path = []
    for(let j=0;j<=n;j++){
      const t=2*PI*j/n
      const x=1.36*sin(t)+2*sin(2*t), y=1.36*cos(t)-2*cos(2*t), z=-1.19*sin(3*t)
      const dx=1.36*cos(t)+4*cos(2*t), dy=-1.36*sin(t)+4*sin(2*t), dz=-3.57*cos(3*t)
      const h=hypot(dx,dy), l=hypot(h,dz)
      const angle = a + t + .26*sin(3*t) + radius*sin(t*5+phase)
      const u=r*cos(angle)*(.91+.09*cos(3*t+.5)), v=r*sin(angle)
      path.push([x+u*dy/h+v*dx*dz/h/l, y-u*dx/h+v*dy*dz/h/l, z-v*h/l])
    }
    threads.push({path, width:loose?.55:.84+random()*1.15, alpha:loose?.27:.64+random()*.36, tint:random()})
  }
  const dust=Array.from({length:2700},()=>{
    const [x,y,z]=threads[~~(random()*threads.length)].path[~~(random()*n)]
    const h=random()**2*2.25
    return [x+h*(random()-.5)*2,y+h*(random()-.5)*2,z+h*(random()-.5),random()**3*1.45+.29]
  })
  // Read the two filament palettes only at startup and on theme changes.
  let primary, secondary, background
  function readPalette(){
    const style=getComputedStyle(canvas)
    primary=style.getPropertyValue('--knot-primary').trim().split(/\s+/)
    secondary=style.getPropertyValue('--knot-secondary').trim().split(/\s+/)
    background=style.getPropertyValue('--bg').trim()
  }
  readPalette()
  function draw(){
    const w=canvas.width,h=canvas.height
    const scale=Math.min(w/8.65,h/7.2)
    ctx.setTransform(1,0,0,1,0,0)
    ctx.clearRect(0,0,w,h)
    ctx.translate(w*.50,h*.50)
    const b=yaw+.13*sin(tick),a=pitch+.11*sin(.78*tick),c=-.29+.06*sin(1.21*tick)
    const ca=cos(a),sa=sin(a),cb=cos(b),sb=sin(b),cc=cos(c),sc=sin(c)
    function project([x,y,z]){
      const y1=y*ca-z*sa,z1=z*ca+y*sa
      const x1=x*cb+z1*sb,z2=z1*cb-x*sb,s=scale*(1+z2*.04)
      return [s*(x1*cc-y1*sc),s*(x1*sc+y1*cc),z2]
    }
    const points=threads.map(t=>t.path.map(project))
    let left=Infinity, right=-Infinity, top=Infinity, bottom=-Infinity
    for (const path of points) for (const [x,y] of path) {
      left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y)
    }
    const zoom=Math.min(w*.906/(right-left),h*.88/(bottom-top))
    ctx.scale(zoom,zoom);ctx.translate(-(right+left)*.5,-(top+bottom)*.5)
    const unit=scale/74
    ctx.lineCap='round'
    const parts=[]
    for(let i=0;i<threads.length;i++)for(let j=0;j<n;j+=10)
      parts.push([points[i][j+5][2],i,j])
    parts.sort((u,v)=>u[0]-v[0])
    for(const [z,i,j] of parts){
      const thread=threads[i], p=points[i]
      const q=sin((j+5)/n*2*PI+.75+thread.tint*1.65)
      const hot=q>-.14
      const k=thread.tint
      ctx.strokeStyle=hot ? primary[k>.77?0:k>.43?1:k>.22?2:3] : secondary[k>.76?0:k>.25?1:2]
      if (i<129 && i%9===0) {
        const col=ctx.strokeStyle
        ctx.globalAlpha=.70
        ctx.strokeStyle=background
        ctx.lineWidth=6.5*unit
        ctx.beginPath();ctx.moveTo(p[j][0],p[j][1])
        for(let m=j+1;m<=j+10;m++)ctx.lineTo(p[m][0],p[m][1])
        ctx.stroke()
        ctx.strokeStyle=col
      }
      ctx.globalAlpha=thread.alpha*(.87+.09*z)
      ctx.lineWidth=thread.width*unit
      ctx.beginPath();ctx.moveTo(p[j][0],p[j][1])
      for(let m=j+1;m<=j+10;m++)ctx.lineTo(p[m][0],p[m][1])
      ctx.stroke()
    }
    for(const point of dust){
      const [x,y,z] = project(point)
      ctx.fillStyle=point[0]>.2?primary[1]:secondary[0]
      ctx.globalAlpha=Math.min(.82,.3+.08*z+.18*point[3])
      ctx.beginPath();ctx.arc(x,y,point[3]*unit,0,PI*2);ctx.fill()
    }
    ctx.globalAlpha=1
  }
  let last=0
  function loop(time){
    if(!running || !visible || document.hidden)return
    if(time-last>65){tick+=Math.min(time-last,125)*.0004;last=time;draw()}
    frame=requestAnimationFrame(loop)
  }
  function update(){
    cancelAnimationFrame(frame)
    spin.setAttribute('aria-pressed',String(running))
    if(running && visible)frame=requestAnimationFrame(loop)
  }
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;update()}).observe(canvas)
  new ResizeObserver(()=>{
    const d=Math.min(2,window.devicePixelRatio||1)
    canvas.width=canvas.clientWidth*d;canvas.height=canvas.clientHeight*d;draw()
  }).observe(canvas)
  spin.onclick=()=>{running=!running;update()}
  motion.onchange=()=>{running=!motion.matches;update()}
  document.addEventListener('visibilitychange', update)
  document.addEventListener('themechange',()=>{readPalette();draw()})
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,yaw,pitch]
  }
  canvas.onpointermove=e=>{
    if(!drag)return
    running=false;update()
    yaw=drag[2]+(e.clientX-drag[0])*.011;pitch=drag[3]-(e.clientY-drag[1])*.011;draw()
  }
  canvas.onlostpointercapture=()=>{drag=null}
  canvas.ondblclick=()=>{pitch=.23;yaw=-.08;tick=0;draw()}
  canvas.onkeydown=e=>{
    if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return
    e.preventDefault();running=false;update()
    yaw+=(e.key==='ArrowLeft'?-.15:e.key==='ArrowRight'?.15:0)
    pitch+=(e.key==='ArrowUp'?.15:e.key==='ArrowDown'?-.15:0);draw()
  }
  update()
})()
