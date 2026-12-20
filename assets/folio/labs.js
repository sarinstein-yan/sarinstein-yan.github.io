// Each story runs a small, local model. The diagram, its accessible description
// and the explanatory text update from the same controls. Nothing is sent out.
document.querySelectorAll('[data-lab]').forEach(lab => {
  const zh=document.documentElement.lang.startsWith('zh'), t=(en,cn)=>zh?cn:en
  const root=lab.querySelector('.visual'), controls=lab.querySelector('.controls')
  const note=lab.nextElementSibling, output=lab.querySelector('.output')
  const red='var(--red)', blue='var(--blue)', ink='var(--ink)', muted='var(--muted)', paper='var(--bg)', line='var(--line)'
  const {abs,sin,cos,sqrt,exp,round,PI,log2}=Math
  const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
  const pct=x=>(100*x).toFixed(1).replace(/\.0$/,'')+'%'
  const pos=x=>round(x*100)/100
  function text(x,y,s,color=ink,size=22,anchor='middle'){
    return '<text x="'+x+'" y="'+y+'" fill="'+color+'" text-anchor="'+anchor+'" font-size="'+size+'">'+s+'</text>'
  }
  const path=(d,col=ink,w=3,fill='none',op=1,dash='')=>'<path d="'+d+'" stroke="'+col+'" stroke-width="'+w+'" stroke-linejoin="round" stroke-linecap="round" fill="'+fill+'" opacity="'+op+'" stroke-dasharray="'+dash+'"/>'
  const edge=(x,y,u,v,col,w,op=1,dash='')=>path('M'+[x,y]+'L'+[u,v],col,w,'none',op,dash)
  const dot=(x,y,r,col=ink,outline='none',w=2)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+col+'" stroke="'+outline+'" stroke-width="'+w+'"/>'
  const rect=(x,y,w,h,col,r=5,opacity=1)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+col+'" opacity="'+opacity+'"/>'
  const trace=(n,f)=>seq(n+1,i=>(i?'L':'M')+f(i/n).map(pos))
  const legend=(a,b,y=340)=>dot(54,y-7,7,red)+text(72,y,a,ink,21,'start')+dot(317,y-7,7,blue)+text(335,y,b,ink,21,'start')
  function show(svg,answer,caption){
    root.innerHTML='<svg role="img" viewBox="0 0 600 370" xmlns="http://www.w3.org/2000/svg">'+svg+'</svg>'
    root.firstChild.setAttribute('aria-label',answer)
    output.textContent=answer
    note.textContent=caption
    note.hidden=false
  }
  let update,resetters=[]
  function slider(name,min,max,initial,step=1,format=String){
    const label=document.createElement('label')
    label.className='slider'
    label.innerHTML='<span>'+name+'</span><b></b><input type="range" aria-label="'+name+'" min="'+min+'" max="'+max+'" step="'+step+'">'
    controls.append(label)
    const input=label.querySelector('input')
    function display(){label.querySelector('b').textContent=format(+input.value);input.setAttribute('aria-valuetext',format(+input.value))}
    function reset(){input.value=initial;display()}
    reset();resetters.push(reset)
    input.oninput=()=>{display();update()}
    return ()=>+input.value
  }
  function buttons(labels,action){
    const row=document.createElement('div')
    row.className='choices'
    controls.append(row)
    return labels.map((label,i)=>{
      const b=document.createElement('button')
      b.type='button';b.textContent=label
      b.onclick=()=>{action(i);update()}
      row.append(b)
      return b
    })
  }
  function choice(labels,initial=0){
    let state
    function set(i){state=i;all.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))}
    const all=buttons(labels,set)
    set(initial);resetters.push(()=>set(initial))
    return ()=>state
  }
  function race(a,b,x,up,legend1,legend2){
    const X=i=>48+502*i,Y=v=>293-v*242
    let s=seq(5,j=>edge(48,Y(j/4),550,Y(j/4),line,1.3))
    s+=text(48,33,up,muted,20,'start')+text(550,320,t('Time','时间'),muted,19,'end')
    for(const [f,color] of [[a,red],[b,blue]]){
      s+=path(trace(100,q=>[X(q),Y(f(q))]),color,2,'none',.46,'5 7')
      s+=path(trace(100,q=>[X(x*q),Y(f(x*q))]),color,5)
    }
    s+=edge(X(x),46,X(x),293,muted,1.7,.8,'4 6')
    return s+dot(X(x),Y(a(x)),8,red,paper,3)+dot(X(x),Y(b(x)),8,blue,paper,3)+legend(legend1,legend2,354)
  }
  const demos = {
    fermi(){
      // Two unit circles in perpendicular planes. A connector joins their
      // inward x extrema. Moving the centers beyond two radii unlinks the pair.
      const apart=choice([t('Linked','相扣'),t('Unlinked','分开')])
      const turn=slider(t('View angle','视角'),-85,85,21,1,v=>v+'°')
      const radius=slider(t('Tube thickness','管径'),0,100,62,1,n=>n+'%')
      return ()=>{
        const d=apart()?1.32:.61, a=turn()*PI/180, tilt=.83
        const spanY=d*abs(sin(a)*sin(tilt))+Math.max(sin(tilt),Math.hypot(sin(a)*sin(tilt),cos(tilt)))
        const zoom=Math.min(apart()?104:129,133/spanY), tube=7+radius()*.37
        function project(x,y,z){
          const u=x*cos(a)+z*sin(a),v=z*cos(a)-x*sin(a)
          return [pos(300+zoom*u),pos(161+zoom*(y*cos(tilt)-v*sin(tilt))),v*cos(tilt)+y*sin(tilt)]
        }
        const pieces=[]
        function strand(f,c,n){
          for(let j=0;j<n;j++){
            const p=f(j/n), q=f((j+1)/n)
            pieces.push({p,q,c,depth:(p[2]+q[2])/2})
          }
        }
        strand(t=>project(-d+cos(t*PI*2),sin(t*PI*2),0),blue,176)
        strand(t=>project(d+cos(t*PI*2),0,sin(t*PI*2)),red,176)
        strand(t=>project((1-d)*(1-2*t),0,0),ink,26)
        const junctions=[project(1-d,0,0),project(d-1,0,0)]
        for(const p of junctions)pieces.push({p,depth:p[2]+.024})
        let s=''
        for(const {p,q,c} of pieces.sort((a,b)=>a.depth-b.depth)){
          if(!q){s+=dot(p[0],p[1],8,ink,paper,3);continue}
          const [x,y]=p,[u,v]=q
          s+=edge(x,y,u,v,paper,tube+3)+edge(x,y,u,v,c,tube)
          if(tube>10)s+=edge(x,y-tube*.16,u,v-tube*.16,'#ffffff',tube*.39,.23)
        }
        // Keep the branch points on top of their adjoining tubes in a side view.
        if(abs(turn())<48)for(const p of junctions)s+=dot(p[0],p[1],8,ink,paper,3)
        const lk=apart()?0:1
        s+=text(300,350,t('Absolute linking number  ','环绕数的绝对值 |Lk|  ')+lk,ink,23)
        show(s,lk?t('The loops are interlocked. Even with the bridge removed, you could not pull them apart without a cut.','两个环彼此相扣。即使拆掉桥，也得剪断其中一个环才能分开。'):t('Same two junctions, same bridge. This time removing the bridge would free the two loops.','还是两个连接点、一座桥。这一次拆掉桥，就能让两环各自分开。'),t('Two illustrative embeddings of a handcuff graph. Shrinking the tubes reveals the graph. Switching between the two embeddings changes its topology.','这是同一张手铐图在三维空间中的两种嵌入。这里用两环的环绕数（linking number）来区分它们。取绝对值后，读数与给两个环选取的方向无关。'))
      }
    },
    tib2(){
      // Supplement, Table tib2_qo. Rows are [outer F, inner F, outer Rs, inner Rs].
      // Frequencies in kT, g = 2. First-harmonic stationary-phase approximation.
      const rows=[
        [[5.624,3.525,-.43,-.05],[5.504,3.681,-.85,-.56]],
        [[5.750,3.342,-.41,.05],[5.668,3.460,-.66,-.21]],
        [[5.712,3.360,-.41,.03],[5.620,3.510,-.71,-.30]]
      ]
      const angle=choice(['B ∥ c',t('6.5° toward a','向 a 轴偏转 6.5°')])
      const model=choice([t('Reference','参考模型'),'PBE','PBEsol'])
      const equal=choice([t('TiB₂','TiB₂'),t('Equal Berry phases','假设 Berry 相位相同')])
      return ()=>{
        const [outer,inner,so,si]=rows[model()][angle()]
        const sign=(so*si>0?1:-1)*(equal()?-1:1)
        const phase=(sign>0?'+':'−')+'π/2'
        const n=equal()?2:3
        let s=dot(133,124,97,red,'none')+dot(133,124,92,paper)+dot(133,124,63,blue)+dot(133,124,58,paper)
        for(let i=0;i<n;i++){
          const a=i*2*PI/3-.5,x=133+79*cos(a),y=124+79*sin(a)
          s+=edge(x-6,y-6,x+6,y+6,ink,3.5)+edge(x-6,y+6,x+6,y-6,ink,3.5)
        }
        s+=text(133,111,t('Berry Δφ','Berry Δφ'),ink,19)+text(133,155,equal()?'0':'π',ink,28)
        s+=text(265,56,t('Outer','外轨道'),red,21,'start')+text(565,56,outer.toFixed(3)+' kT',red,23,'end')
        s+=text(265,97,t('Inner','内轨道'),blue,21,'start')+text(565,97,inner.toFixed(3)+' kT',blue,23,'end')
        s+=edge(265,118,565,118,line,2)+text(265,154,t('Oscillation phase offset','振荡相位差（外减内）'),muted,20,'start')
        s+=text(265,202,phase,ink,39,'start')
        s+=edge(39,285,562,285,muted,1)
        // Normalized, extrapolated intercepts. Only the phase difference matters.
        for(const [freq,off,col] of [[outer,sign*PI/2,red],[inner,0,blue]])
          s+=path(trace(220,t=>[39+523*t,285-39*cos(2*PI*freq*.81*t+off)]),col,3)
        s+=text(300,361,t('Inverse field (schematic)','磁场强度的倒数（示意）'),muted,20)
        const prefix=equal()?t('Control: even parity, same two frequencies. ','假设有偶数条节线穿过环带，保持两个频率不变。'):t('Three nodal strands pierce the annulus. ','三条节线穿过环带。')
        const result=angle()?t('All three models agree on ','三种计算得到的振荡相位差均为 ')+phase+t(' at this tilt.','。'):t('Near the spin zero this model gives ','此处接近自旋零点，当前模型给出的振荡相位差为 ')+phase+t('. Try the other models.','。换个模型试试。')
        show(s,prefix+result,t('TiB₂ model predictions, not measurements. Crosses mark nodal strands schematically. Curves show normalized fundamentals versus inverse field with an arbitrary common phase.','图中数值来自 TiB₂ 的理论计算。叉号示意节线穿过环带的位置。两条曲线表示归一化的磁化振荡基频分量，共同相位参考点可任意选取。'))
      }
    },
    witness(){
      const key=choice([t('Green key','绿钥匙'),t('Red key','红钥匙')])
      const ada=t('Ada','小安'),ben=t('Ben','小林')
      return ()=>{
        const yes=key(),c=yes?red:'var(--green)'
        let s=rect(65,23,470,55,paper,27)+text(300,58,t('Hint: Ada has the red key','提示说小安拿了红钥匙'),ink,22)
        s+=seq(2,i=>{
          const y=151+i*116,color=i?c:blue
          const x=241
          return edge(107,y,470,y,muted,2,1,'6 6')+dot(95,y,40,paper,ink)+text(95,y+7,i?ben:ada)+rect(214,y-36,177,72,color,11)+dot(x,y,10,'none',paper,4)+edge(x+10,y,x+34,y,paper,4)+edge(x+29,y,x+29,y+9,paper,4)+text(332,y+7,i?(yes?t('Red','红色'):t('Green','绿色')):t('Blue','蓝色'),paper)+rect(446,y-34,110,68,paper,10)+text(501,y+7,i?t('Apple','苹果'):t('Pear','梨'))
        })
        if(yes)s+=path('M455 50C550 50 418 86 418 130S430 208 383 232',red,3,'none',1,'5 7')
        show(s,yes?t('Ben now backs up the color in the bad hint. Ada still gets a pear, and Ben still gets an apple.','小林的钥匙和便条写的颜色相同，便条却说错了人。小安依然拿到梨，小林依然拿到苹果。'):t('Neither key matches the hint. Both the green and red lockers hold an apple, so switching Ben’s key will preserve both lunches.','两把钥匙都与提示不符。绿柜和红柜都装着苹果，给小林换钥匙不会改变任何人的午餐。'),t('A two-step lookup puzzle. The diagram shows the facts given to a model, without predicting a model’s answer.','这是一个需要查两次表的例子。图中只展示题设信息，模型实际如何回答请看下文。'))
      }
    },
    magic(){
      const time=slider(t('Time','时间'),0,100,42,1,v=>v+'%')
      const a=x=>.09+.8*(1-exp(-6.7*x)), b=x=>.48+.22*(1-exp(-3.8*x))
      return ()=>{
        const x=time()/100
        show(race(a,b,x,t('Quantum magic','Quantum magic'),t('Less at first','起初较少'),t('More at first','起初较多')),x<.001?t('The blue state starts ahead.','蓝线的初始值更高。'):a(x)<b(x)?t('Orange is catching up. Blue still leads.','橙线正在追赶，蓝线仍然领先。'):x<.63?t('Orange has overtaken blue. Each state is heading for its own plateau.','橙线已经反超。两条曲线正逐渐接近各自的稳定值。'):t('Orange levels off first and finishes higher. The finish lines are different.','橙线先趋于平稳，最终的 magic 也更高。'),t('Schematic curves in relative units. Experimental traces from IBM processors are in the paper.','这里用示意曲线展示反超过程，IBM 处理器上的实测结果见论文。'))
      }
    },
    dipole(){
      const gain=slider(t('Relative gain','相对增益'),0,100,68,1,n=>pct(n/100))
      return ()=>{
        const g=gain()/100
        const share=x=>1/(1+4*exp(-11*g*x))
        const a=x=>.95*((1-share(x))*exp(-1.9*x)+share(x)*exp(-6*x)), b=x=>.6*exp(-2.7*x)
        show(race(a,b,1,t('Distance from symmetry','偏离对称性的程度'),t('Further at first','起点更远'),t('Closer at first','起点更近')),t('Mobile share at the end: ','演化结束时，弛豫较快的那组状态占 ')+pct(share(1))+(a(1)<b(1)?t('. Orange finishes closer despite starting further away.','。橙线起初更高，最后却更接近对称状态。'):t('. Orange is still further away at the end.','。演化结束时，橙线仍然更高，偏离对称状态也更多。')),t('Two illustrative decay channels with changing weights. These curves are a conceptual example.','橙线由一快一慢两个弛豫过程加权得到。曲线仅用于演示，纵轴越低，局部对称性恢复得越好。'))
      }
    },
    hsg(){
      const mode=choice([t('Spatial','保留曲线'),t('Count only','只看条数'),t('Simple','简单图')])
      return ()=>{
        const m=mode()
        let s=path('M45 120L127 180L68 280M470 180L547 95M470 180L550 270',ink,4)
        const roads=['M127 180C228 135 360 243 470 180','M127 180C139 305 424 305 470 180','M127 180C253 43 403 13 470 180']
        if(!m)roads.forEach((d,i)=>{s+=path(d,[red,blue,ink][i],5)})
        else s+=edge(127,180,470,180,red,5)+text(300,147,m===1?'× 3':'× 1',ink,30)
        for(const [x,y] of [[45,120],[68,280],[547,95],[550,270]])s+=dot(x,y,9,ink)
        s+=dot(127,180,12,ink,paper,3)+dot(470,180,12,ink,paper,3)+text(112,145,'A')+text(488,145,'B')
        show(s+text(300,340,m===2?t('1 edge','1 条边'):t('3 edges','3 条边'),ink,26),
          [t('Three curves share the same endpoints. The map knows where each one goes.','三条曲线连接相同的端点，图中保留了每条路的走向。'),t('We kept the number three. The bends are gone.','我们还知道有三条路，但沿途的转弯已经消失。'),t('Only a connection remains. One route and three routes now look identical.','只剩下是否相连。一条路和三条路现在看起来一模一样。')][m],t('An invented spectral map to illustrate which information survives each representation.','用虚构的能谱图比较不同表示方法保留下来的信息。'))
      }
    },
    line(){
      const pick=choice(['A','B','C','D'],1)
      const nodes=[[42,78],[134,178],[37,268],[227,95],[265,246]],edges=[[0,1],[1,3],[1,2],[3,4]]
      const dual=[[356,87],[462,174],[351,259],[557,91]]
      const adjacent=(i,j)=>i!==j&&edges[i].some(v=>edges[j].includes(v))
      return ()=>{
        const k=pick(),color=i=>i===k?red:adjacent(i,k)?blue:muted
        let s=edge(300,52,300,293,line,2)
        edges.forEach(([a,b],i)=>{
          s+=edge(...nodes[a],...nodes[b],color(i),i===k?9:5)
          s+=text((nodes[a][0]+nodes[b][0])/2+(i===3?-29:1),(nodes[a][1]+nodes[b][1])/2+(i===2?32:-20),'ABCD'[i],color(i),24)
          dual.forEach((p,j)=>{if(i<j&&adjacent(i,j))s+=edge(...dual[i],...p,(k===i||k===j)?blue:line,4)})
        })
        nodes.forEach(p=>{s+=dot(...p,11,ink,paper,3)})
        dual.forEach(([x,y],i)=>{s+=dot(x,y,23,paper,color(i),4)+text(x,y+8,'ABCD'[i],color(i),24)})
        const near=[0,1,2,3].filter(i=>adjacent(k,i)).map(i=>'ABCD'[i])
        show(s+text(144,331,t('Roads','原图'))+text(449,331,t('Line graph','线图')),t('Road ','道路 ')+'ABCD'[k]+t(' meets ',' 与 ')+near.join(' / ')+t('. Every blue road becomes a direct neighbor of the selected point.',' 相接。蓝色的路都成了右图中所选点的邻居。'),t('Exact line graph of a five-junction example.','一张有五个路口的道路图和它对应的线图。'))
      }
    },
    life(){
      const w=30,h=17
      const strength=slider(t('Update strength λ','更新强度 λ'),55,100,85,1,x=>(x/100).toFixed(2))
      let cells,gen
      function reset(){
        let seed=31
        gen=0;cells=Array.from({length:w*h},()=>((seed=seed*16807%2147483647)%100<36?1:0))
      }
      resetters.push(reset);reset()
      function step(){
        const r=strength()/100
        cells=cells.map((s,i)=>{
          let m=0
          const x=i%w,y=Math.floor(i/w)
          for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++)if(j||k)m+=cells[(x+j+w)%w+w*((y+k+h)%h)]
          return m<1.5||m>3.5?s*(1-r):m<2.5?s:s*(1-r)+r
        })
        gen++
      }
      buttons([t('Step','演化 1 代'),t('10 steps','演化 10 代'),t('Restart grid','恢复初始图案')],i=>{
        if(i===2)reset()
        else for(let j=0;j<(i?10:1);j++)step()
      })
      return ()=>{
        const avg=cells.reduce((a,b)=>a+b,0)/cells.length
        const s=seq(cells.length,i=>rect(31+18*(i%w),12+18*Math.floor(i/w),16,16,cells[i]>.75?red:blue,2,.07+.93*cells[i]))
        show(s+text(300,352,t('Generation ','第 ')+gen+(zh?' 代':'')),t('Mean brightness is ','平均亮度为 ')+pct(avg)+t('. Restart the grid after changing λ to compare from the beginning.','。改动 λ 后恢复初始图案，可以从相同的起点比较。'),t('Logistic update on a 30 × 17 grid with wrapping edges. A short run cannot locate a critical point.','30 × 17 周期边界网格上的连续生命游戏。短时间演示无法确定临界点。'))
      }
    },
    knot(){
      const depth=slider(t('Crossings','交叉数'),1,16,7)
      return ()=>{
        const n=depth()
        let s=''
        for(let i=0;i<3;i++){
          const x=120+180*i,y=113
          s+=dot(x,y,71,paper,line)
          const paths=['M-46 -44 Q0 0 46 -44M-46 44 Q0 0 46 44','M-46 -44L46 44M-46 44L46 -44','M-46 -44Q0 0 -46 44M46 -44Q0 0 46 44']
          s+='<g transform="translate('+x+' '+y+')">'+path(paths[i],i===1?red:blue,5)+'</g>'
          if(i===1)s+=dot(x,y,8,ink)
          s+=text(x,222,'+'+i,ink,23)
        }
        s+=text(159,295,(3**n).toLocaleString('en-US'),red,38)+text(439,295,2*n+1,blue,38)
        s+=text(159,332,t('All histories','选法总数'))+text(439,332,t('Distinct sums','不同总分的个数'))
        show(s,t('Give each choice a score of 0, 1 or 2. After ','三种处理方式分别记 0、1、2 分。经过 ')+n+t(' crossings the sums run from 0 to ',' 处交叉，总分从 0 到 ')+2*n+t('. Many histories can reach the same sum.','。不同路径可以得到相同的总分。'),t('Counting analogy only. The three local replacements are shown above. Sums stand in for shared states, not polynomial values.','总分只用于说明哪些计算可以合并。计算 Yamada 多项式时，要比较的是剩余图的连接关系。'))
      }
    },
    mitigate(){
      const err=slider(t('Readout error','读出错误率'),0,48,22,1,n=>n+'%')
      return ()=>{
        const e=err()/100,p=.8,q=p*(1-e)+(1-p)*e,sd=sqrt(q*(1-q)/400),adj=(q-e)/(1-2*e)
        const upper=adj+sd/(1-2*e)>1?1.5:1
        const X=v=>180+356*v/upper
        let s=edge(180,292,536,292,muted,1.7)
        for(let j=0;j<=upper;j+=.5)s+=text(X(j),328,pct(j),muted,20)
        ;[p,q,adj].forEach((v,i)=>{
          const y=77+i*80,c=[ink,red,blue][i],ds=[0,sd,sd/(1-2*e)][i]
          s+=text(155,y+7,[t('Source','原始信号'),t('Readout','观测读数'),t('Corrected','校正结果')][i],ink,21,'end')
          s+=edge(180,y,536,y,line,3)+edge(X(v-ds),y,X(v+ds),y,c,5)+dot(X(v),y,10,c,paper,2)
          s+=text(X(v),y-20,pct(v),ink,20)
        })
        show(s,t('The mean returns to 80%. The corrected standard error is ','校正把期望值恢复到 80%。校正后的标准误差为 ')+(100*sd/(1-2*e)).toFixed(1)+t(' percentage points.',' 个百分点。'),t('400 independent shots with known symmetric flips. Whiskers show one standard error about the expectation. Estimates can go outside the physical range.','假设独立测量 400 次，两个方向的翻转概率相同且已知。线段表示期望值上下各一个标准误差，估计可能超出物理范围。'))
      }
    },
    calibrate(){
      const angle=slider(t('Position','位置'),0,360,52,1,v=>v+'°')
      const compensation=slider(t('Correction gain','校正增益'),10,50,30,1,v=>(v/10).toFixed(1)+'×')
      return ()=>{
        const a=angle()/360,g=.25*compensation()/10
        const X=v=>48+504*v,Y=(v,f)=>179-105*f*cos(2*PI*v)
        let s=edge(48,179,552,179,muted,1.5)
        for(const [f,c] of [[1,muted],[.25,red],[g,blue]]){
          s+=path(trace(100,u=>[X(u),Y(u,f)]),c,f===1?2:5,'none',1,f===1?'5 7':'')
          s+=dot(X(a),Y(a,f),7,c,paper)
        }
        s+=legend(t('Measured','测量'),t('Corrected','校正'),350)
        const slope=-sin(2*PI*a)
        show(s,t('Slope per radian: reference ','以弧度为单位，参考曲线的斜率为 ')+slope.toFixed(2)+t(', measured ','，测量值 ')+(slope*.25).toFixed(2)+t(', corrected ','，校正值 ')+(slope*g).toFixed(2)+t('. A gain of 4 matches this particular reference.','。在这个例子里，增益为 4 时，校正后的斜率与参考曲线一致。'),t('A cosine with its amplitude reduced to a quarter. The dashed curve is the ideal signal. The paper calibrates multiple features with regularization.','图中把余弦信号的振幅压缩到原来的四分之一。虚线为理想信号。论文使用带正则化的多特征校准方法。'))
      }
    },
    magicq(){
      const angle=slider(t('Rotation','旋转角度'),0,90,32,1,v=>v+'°')
      return ()=>{
        const a=PI*angle()/180
        const entropy=v=>-log2((1+cos(v)**4+sin(v)**4)/2)
        let s=dot(170,177,118,'none',muted,2)+edge(29,177,309,177,muted,2)+edge(170,42,170,312,muted,2)
        s+=text(316,163,'X')+text(152,38,'Y')
        const x=170+118*cos(a),y=177-118*sin(a)
        s+=path(trace(65,q=>[170+118*cos(a*q),177-118*sin(a*q)]),red,6)
        s+=edge(170,177,x,y,ink,3)+dot(x,y,10,red,paper)
        s+=text(455,121,t('Magic, bits','magic（比特）'))+text(455,188,entropy(a).toFixed(3),blue,50)
        s+=rect(360,222,190,15,line)+rect(360,222,190*entropy(a)/entropy(PI/4),15,blue)
        show(s,angle()===45?t('The maximum on this arc is log₂(4/3), about 0.415 bits.','这段圆弧上的最大值为 log₂(4/3)，约 0.415 比特。'):angle()%90===0?t('On either axis the state is a stabilizer state. Its magic is zero.','在坐标轴上，量子态是稳定子态，magic 为零。'):t('The state is off the axes. Compare it with the point at 45°.','量子态偏离了坐标轴。和 45° 的点比一比。'),t('Exact second stabilizer Rényi entropy for a pure qubit on the equator of the Bloch sphere, using base-two logarithms.','这里精确计算了 Bloch 球赤道上单量子比特纯态的二阶稳定子 Rényi 熵，对数以 2 为底。'))
      }
    },
    boundary(){
      const wiring=choice([t('Neither','均不接线'),t('Strong only','仅左图接线'),t('Both','两图均接线')],1)
      // Two fixed nested subsets of a square lattice. Follow connectivity
      // from the marked site, with or without a wired bottom edge.
      const links=[[0,5],[5,6],[6,11],[11,16],[16,21],[1,2],[4,9],[9,14],[14,19],[19,24],[13,14],[12,17],[7,8],[10,15],[15,20],[3,8],[8,13],[17,22]]
      return ()=>{
        const mode=wiring(),counts=[]
        const s=seq(2,q=>{
          const edges=links.slice(0,q?15:18),wired=mode>q
          if(wired)for(let k=20;k<24;k++)edges.push([k,k+1])
          const active=new Set([20])
          for(let i=0;i<25;i++)for(const [a,b] of edges)if(active.has(a)||active.has(b)){active.add(a);active.add(b)}
          counts.push([...active].filter(x=>x<5).length)
          const point=i=>[54+48*(i%5)+q*300,76+49*Math.floor(i/5)]
          let part=text(150+300*q,37,q?t('Weak','弱对称性'):t('Strong','强对称性'))
          for(const [a,b] of edges)part+=edge(...point(a),...point(b),active.has(a)?blue:muted,4)
          part+=seq(25,i=>dot(...point(i),i===20?12:8,i===20?red:active.has(i)?blue:paper,active.has(i)?blue:muted,2))
          return part+text(150+300*q,329,wired?t('Wired','已接线'):t('Free','自由边界'),wired?blue:muted)
        })
        show(s,t('Reachable top sites: strong ','顶行可达的点数，左图为 ')+counts[0]+t(', weak ','，右图为 ')+counts[1]+t('. Wiring changes which paths connect to the orange start.','。初始接线决定哪些路能通到橙色起点。'),t('Two fixed examples of nested bond networks. This is a connectivity exercise, not a fit of critical exponents.','两张固定的嵌套网络示意，用来探索连通性，不能据此估计临界指数。'))
      }
    },
    cycle(){
      const names=[t('Tea','茶'),t('Coffee','咖啡'),t('Juice','果汁')]
      const first=choice(names,1)
      let flip=false
      buttons([t('Swap last two','交换后两名')],()=>{flip=!flip})
      resetters.push(()=>{flip=false})
      const vectors=[[3,0],[-1,2],[-1,-1.5]]
      const rank=(k,rev)=>[k,(k+(rev?2:1))%3,(k+(rev?1:2))%3]
      function polygon(ids){
        let a=0,x=0,y=0
        const points=[[x,y]]
        for(const id of ids){
          const [u,v]=vectors[id]
          a+=x*v-y*u;x+=u;y+=v;points.push([x,y])
        }
        return {area:a/2,points}
      }
      const best=Math.max(...[0,1,2].flatMap(k=>[false,true].map(r=>polygon(rank(k,r)).area)))
      return ()=>{
        const ids=rank(first(),flip),{area,points}=polygon(ids)
        const xs=points.map(p=>p[0]),ys=points.map(p=>p[1])
        const cx=(Math.max(...xs)+Math.min(...xs))/2,cy=(Math.max(...ys)+Math.min(...ys))/2
        const p=points.map(([x,y])=>[300+84*(x-cx),164-84*(y-cy)])
        let s=path('M'+p.join('L')+'Z','none',0,area<0?red:blue,.13)
        p.forEach(([x,y],i)=>{
          const [u,v]=p[(i+1)%4]
          s+=edge(x,y,u,v,i===3?muted:[red,blue,ink][ids[i]],i===3?3:5,1,i===3?'5 7':'')
          if(i<3){
            const X=100+200*i
            s+=dot(X-49,335,8,[red,blue,ink][ids[i]])+text(X+17,342,names[ids[i]],ink,22)
          }
        })
        p.forEach(([x,y],i)=>{s+=dot(x,y,i?6:10,i?ink:red,paper,2)})
        show(s,t('Signed area ','有向面积为 ')+area+(area===best?t('. This reaches the best score among all six orders.','。这时的有向面积在六种排列中最大。'):t('. The best of the six orders reaches ','。六种排列中，有向面积最大为 ')+best+t('.','。')),t('Illustrative vectors (3, 0), (−1, 2), (−1, −1.5). Start at the orange dot and close along the dashed edge. Counterclockwise area is positive.','示例向量为 (3, 0)、(−1, 2)、(−1, −1.5)。从橙点出发，沿虚线回到起点。按逆时针方向围出的面积取正值。'))
      }
    },
    novel(){
      const penalty=slider(t('Repeat penalty','重复主题扣分比例'),0,100,40,1,v=>v+'%')
      const topics=[t('Beach','海滩'),t('Museum','博物馆'),t('Market','市集')]
      return ()=>{
        const q=1-penalty()/100
        const entries=[[10,9,8,7],[6,4],[5,3]].flatMap((scores,i)=>scores.map((v,k)=>({i,k,gain:v*q**k})))
        const top=entries.sort((a,b)=>b.gain-a.gain).slice(0,4)
        const s=top.map(({i,k,gain},j)=>{
          const y=47+j*77
          return text(40,y+25,j+1,muted)+text(166,y+25,topics[i]+' '+(k+1),ink,21,'end')+rect(187,y,292,34,line)+rect(187,y,gain*29.2,34,[red,blue,muted][i])+text(561,y+25,gain.toFixed(1),ink,22,'end')
        }).join('')
        show(s,t('Topics in the top four: ','前四条结果涵盖的主题数为 ')+new Set(top.map(a=>a.i)).size+t('. Each repeat multiplies the previous discount factor by ','。同一主题每重复一次，折扣系数就乘以 ')+pct(q)+t('.','。'),t('An exact merge for eight single-topic results. Bars show gains after the novelty penalty and before the position discount.','对八条单主题搜索结果做精确排序。图中得分已扣除主题重复的影响，尚未按排名位置打折。'))
      }
    },
    cone(){
      const win=slider(t('Window, including self','窗口宽度（含自身）'),1,7,3)
      const layers=slider(t('Attention layers','注意力层数'),2,7,5)
      return ()=>{
        const w=win(),d=layers(),n=18
        let count=0
        let s=seq(d+1,j=>{
          const size=Math.min(1+j*(w-1),n),y=43+j*(238/d)
          count+=size
          return text(53,y+19,j===d?t('Input','输入'):'L'+(d-j),muted,19)+seq(n,k=>rect(92+26*k,y,22,23,k<n-size?line:j&&k>=n-(w-1)?blue:red,4))
        })
        s+=legend(t('Required','需要计算'),t('Also feeds cache','也供缓存使用'),346)
        show(s,t('Required positions including inputs: ','计入输入层，需要处理的位置数为 ')+count+' / '+(n*(d+1))+t('. Each layer below can add up to ','。每往下追溯一层，需要计算的范围最多向左扩展 ')+(w-1)+t(' positions on the left.',' 个位置。'),t('Exact dependency widths for a toy local decoder with one final logit position. Blue rows feed keys and values for later steps. This count measures positions, not runtime.','各层注意力窗口等宽，只在最后一个位置预测下一个词元。蓝格还为后续解码提供键和值。位置数不能直接换算成运行时间。'))
      }
    },
    power(){
      // Thirds of a percent keep the 2:1 example and an even draw exact.
      const p=slider(t('Share of red','红球占比'),3,297,200,1,v=>pct(v/300))
      return ()=>{
        const x=p()/300
        const repeat=x*x+2*x*(1-x)*x,target=x*x/(x*x+(1-x)**2)
        const s=[x,repeat,target].map((v,i)=>{
          const y=41+109*i
          return text(40,y,[t('Original','原始分布'),t('First repeat','最先重复的颜色'),t('Exact square','平方后归一化')][i],ink,21,'start')+text(558,y,pct(v),ink,23,'end')+rect(40,y+17,520,38,blue,0)+rect(40,y+17,v*520,38,red,0)
        }).join('')
        show(s,t('The gap is ','后两行的红球概率相差 ')+(abs(repeat-target)*100).toFixed(2)+t(' percentage points. Try a fair draw, then move just off center.',' 个百分点。试试把红球占比调到 50%，再把滑块向一侧挪一点。'),t('Exact probabilities for two colors with independent draws. Orange marks the red-ball probability. The bottom bar gives the target, without running the sampler.','每次抽球彼此独立。橙色部分表示红球的概率。图中直接用公式计算概率，最后一行是目标分布。'))
      }
    },
    router(){
      const disagreement=slider(t('Editor disagreement','编辑分歧'),0,100,72,1,v=>v+'%')
      const pref=slider(t('Preference for brevity','偏好简短回答的程度'),0,100,65,1,v=>v+'%')
      const H=p=>p===0||p===1?0:-p*log2(p)-(1-p)*log2(1-p)
      return ()=>{
        const d=disagreement()/100,p=.5+d/2,a=pref()/100
        const score=1-H(p)
        const s=[p,1-p,a*p+(1-a)*(1-p)].map((v,i)=>{
          const y=40+i*90
          return text(44,y,[t('Brief editor','偏好简短'),t('Detailed editor','偏好详细'),t('Your weighted mix','按用户偏好加权')][i],ink,21,'start')+text(556,y,pct(v),ink,22,'end')+rect(44,y+12,512,30,blue,0)+rect(44,y+12,v*512,30,red,0)
        }).join('')
        show(s+legend(t('Stop','收笔'),t('Add an example','举例')),t('Disagreement: ','分歧为 ')+score.toFixed(3)+t(' bits. Your preference changes the mix while leaving the two editors’ disagreement intact.',' 比特。偏好改变混合比例，两位编辑的分歧保持不变。'),t('Two-token illustration with equal-weight Jensen–Shannon divergence. The mix visualizes preference only. The full router also uses calibration and the base model.','两个词元的示例，计算等权 Jensen–Shannon 散度。混合比例仅展示偏好，完整算法还要用到校准和基础模型。'))
      }
    },
    switch(){
      const busy=slider(t('Experts assigned work','分到任务的专家数'),1,8,4)
      return ()=>{
        const n=busy(),unused=8-n
        const winner=1/(1+unused)+(unused ? .001 : 0)
        const soft=winner/n,second=unused?(1-winner)/unused:0
        const loss=8*soft,limit=Math.max(1/n,second)
        let s=edge(37,270,565,270,muted,2)
        for(let j=0;j<8;j++){
          const x=52+65*j,lo=j<n?1/n:0,pr=j<n?soft:second
          s+=rect(x,270-178*lo/limit,22,178*lo/limit,red,3)+rect(x+24,270-178*pr/limit,22,178*pr/limit,blue,3)+text(x+22,301,j+1,muted,20)
        }
        s+=text(300,48,t('Switch loss  ','Switch 损失  ')+loss.toFixed(3),ink,31)
        show(s+legend(t('Job share','任务占比'),t('Mean probability','平均概率'),353),t('Idle experts: ','闲置专家数为 ')+unused+(loss<1?t('. The loss beats the balanced score of 1 even though some experts get no work.','。有些专家从未被选中，损失却低于均匀分配时的 1。'):n===8?t('. Every expert gets an eighth of the jobs.','。每位专家分得八分之一的任务。'):t('. Try assigning work to four experts.','。试试只让四位专家处理任务。')),t('Eight experts, top-one routing. Active experts split jobs evenly. The chosen expert gets just over an equal share with the idle ones. Bars rescale with the largest share.','八位专家，每次只选一位。活跃专家均分任务。每次路由时，入选专家的概率略高于每位闲置专家。纵轴按当前最大占比缩放。'))
      }
    }
  }
  update=demos[lab.dataset.lab]()
  lab.querySelector('.reset').onclick=()=>{resetters.forEach(fn=>fn());update()}
  update()
  lab.hidden=false
})
