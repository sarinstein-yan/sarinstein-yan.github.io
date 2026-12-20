// Each story runs a small, local model. The diagram, its accessible description
// and the explanatory text update from the same controls. Nothing is sent out.
(() => {
  const lab=document.querySelector('[data-lab]')
  if(!lab)return
  const zh=document.documentElement.lang.startsWith('zh'), t=(en,cn)=>zh?cn:en
  const root=lab.querySelector('.visual'), controls=lab.querySelector('.controls')
  const note=document.querySelector('.labnote'), output=lab.querySelector('.output')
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
      const level=slider(t('Energy','能量'),20,190,73,1,n=>(n/100).toFixed(2))
      // Contours of the two-well dispersion E=(x²−1)²+y².
      function contour(e){
        const outer=sqrt(1+sqrt(e)),inner=sqrt(Math.max(0,1-sqrt(e)))
        function loop(l,r){
          return trace(244,u=>{
            const x=(l+r)/2+(r-l)*cos(u*2*PI)/2
            return [300+x*146,179+(u<.5?-1:1)*sqrt(Math.max(0,e-(x*x-1)**2))*90]
          })+'Z'
        }
        return e<1?loop(-outer,-inner)+loop(inner,outer):loop(-outer,outer)
      }
      const backdrop=seq(27,i=>path(contour(.024+i*.086),blue,1.05,'none',.34))
      return ()=>{
        const e=level()/100
        const label=e<1?t('Two pockets','两个口袋'):e===1?t('Just touching','刚好接触'):t('One pocket','一个口袋')
        const fig=backdrop+path(contour(e),'none',0,red,.17)+path(contour(e),red,4)+dot(300,179,6,ink,paper,2)+edge(300,165,300,64,ink,1.5,1,'4 6')+text(300,47,t('Saddle','鞍点'),ink,22)+text(300,351,label,ink,25)
        show(fig,e<1?t('Two separate pockets. Raise the energy to 1.00 to bring their tips together.','两个口袋彼此分开。把能量升到 1.00，尖端就会相遇。'):e===1?t('Right at the saddle the two boundaries meet. One more step opens a neck.','两条边界刚好在鞍点相遇。再升一点，就会出现连通的颈部。'):t('One connected pocket. The new bridge is the signature of a change in topology.','两个口袋连成一个。中间长出的桥，就是拓扑改变的标志。'),t('Illustrative 2D energy contours. The highlighted line traces a constant energy in a two-well model.','二维双阱模型示意。高亮曲线连接所有能量相同的点。'))
      }
    },
    witness(){
      const key=choice([t('Green key','绿钥匙'),t('Red key','红钥匙')])
      const ada=t('Ada','小安'),ben=t('Ben','小林')
      return ()=>{
        const yes=key(),c=yes?red:'#428b63'
        let s=rect(65,23,470,55,paper,27)+text(300,58,t('Hint: Ada has the red key','提示说小安拿了红钥匙'),ink,22)
        s+=seq(2,i=>{
          const y=151+i*116,color=i?c:blue
          const x=241
          return edge(107,y,470,y,muted,2,1,'6 6')+dot(95,y,40,paper,ink)+text(95,y+7,i?ben:ada)+rect(214,y-36,177,72,color,11)+dot(x,y,10,'none','#fff',4)+edge(x+10,y,x+34,y,'#fff',4)+edge(x+29,y,x+29,y+9,'#fff',4)+text(332,y+7,i?(yes?t('Red','红色'):t('Green','绿色')):t('Blue','蓝色'),'#fff')+rect(446,y-34,110,68,paper,10)+text(501,y+7,i?t('Apple','苹果'):t('Pear','梨'))
        })
        if(yes)s+=path('M455 50C585 50 440 225 377 229',red,3,'none',1,'5 7')
        show(s,yes?t('Ben now backs up the color in the bad hint. Ada still gets a pear, and Ben still gets an apple.','小林的钥匙颜色恰好支持了错误提示。小安依然拿到梨，小林依然拿到苹果。'):t('Neither key matches the hint. Both the green and red lockers hold an apple, so switching Ben’s key will preserve both lunches.','两把钥匙都与提示不符。绿柜和红柜都装着苹果，给小林换钥匙不会改变任何人的午餐。'),t('A two-step lookup puzzle. The diagram shows the facts given to a model, without predicting a model’s answer.','两步查表示例。图中展示输入给模型的事实，不推测模型的实际回答。'))
      }
    },
    magic(){
      const time=slider(t('Time','时间'),0,100,42,1,v=>v+'%')
      const a=x=>.09+.8*(1-exp(-6.7*x)), b=x=>.48+.22*(1-exp(-3.8*x))
      return ()=>{
        const x=time()/100
        show(race(a,b,x,t('Quantum magic','量子魔力'),t('Less at first','起初较少'),t('More at first','起初较多')),x<.001?t('The blue state starts ahead.','蓝色状态起步领先。'):a(x)<b(x)?t('Orange is catching up. Blue still leads.','橙色状态积累得更快，蓝色仍然领先。'):x<.63?t('Orange has overtaken blue. Each state is heading for its own plateau.','橙色已经反超。两种状态正走向各自的平台。'):t('Orange levels off first and finishes higher. The finish lines are different.','橙色先趋于平稳，最终也更高。两者的终点不同。'),t('Schematic curves in relative units. Experimental traces from IBM processors are in the paper.','曲线为相对单位示意。IBM 处理器的实验曲线见论文。'))
      }
    },
    dipole(){
      const gain=slider(t('Relative gain','相对增益'),0,100,68,1,n=>pct(n/100))
      return ()=>{
        const g=gain()/100
        const share=x=>1/(1+4*exp(-11*g*x))
        const a=x=>.95*((1-share(x))*exp(-1.9*x)+share(x)*exp(-6*x)), b=x=>.6*exp(-2.7*x)
        show(race(a,b,1,t('Distance from symmetry','偏离对称性的程度'),t('Further at first','起点更远'),t('Closer at first','起点更近')),t('Mobile share at the end: ','末时刻活跃组占比为 ')+pct(share(1))+(a(1)<b(1)?t('. Orange finishes closer despite starting further away.','。橙色起点更远，结束时却更接近对称状态。'):t('. Orange is still further away at the end.','。到最后，橙色依然离对称状态更远。')),t('Two illustrative decay channels with changing weights. These curves are a conceptual example.','两个弛豫通道的加权示意，用于说明机制。'))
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
          [t('Three curves share the same endpoints. The map knows where each one goes.','三条曲线连接相同的端点，地图记得每条路具体怎么走。'),t('We kept the number three. The bends are gone.','我们还知道有三条路，但沿途的转弯已经消失。'),t('Only a connection remains. One route and three routes now look identical.','只剩下是否相连。一条路和三条路现在看起来一模一样。')][m],t('An invented spectral map to illustrate which information survives each representation.','用虚构的能谱图比较不同表示方法保留下来的信息。'))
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
        show(s+text(144,331,t('Roads','原图'))+text(449,331,t('Line graph','线图')),t('Road ','道路 ')+'ABCD'[k]+t(' meets ',' 与 ')+near.join(' / ')+t('. Every blue road becomes a direct neighbor of the selected point.',' 相接。蓝色的路都成了右图中所选点的邻居。'),t('Exact line graph of a five-junction example.','一个五路口小图及其对应的线图。'))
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
      buttons([t('Step','走一代'),t('10 steps','走十代'),t('Restart grid','重开网格')],i=>{
        if(i===2)reset()
        else for(let j=0;j<(i?10:1);j++)step()
      })
      return ()=>{
        const avg=cells.reduce((a,b)=>a+b,0)/cells.length
        const s=seq(cells.length,i=>rect(31+18*(i%w),12+18*Math.floor(i/w),16,16,cells[i]>.75?red:blue,2,.07+.93*cells[i]))
        show(s+text(300,352,t('Generation ','第 ')+gen+(zh?' 代':'')),t('Mean brightness is ','平均亮度为 ')+pct(avg)+t('. Restart the grid after changing λ to compare from the beginning.','。改动 λ 后重开网格，可以从相同的起点比较。'),t('Logistic update on a 30 × 17 grid with wrapping edges. A short run cannot locate a critical point.','30 × 17 周期边界网格上的连续生命游戏。短时间演示无法确定临界点。'))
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
        s+=text(159,332,t('All histories','所有选择'))+text(439,332,t('Distinct sums','不同的和'))
        show(s,t('Give each choice a score of 0, 1 or 2. After ','给三种选择分别记 0、1、2 分。经过 ')+n+t(' crossings the sums run from 0 to ',' 处交叉，总分从 0 到 ')+2*n+t('. Many histories can reach the same sum.','。不同路径可以得到相同的总分。'),t('Counting analogy only. The three local replacements are shown above. Sums stand in for shared states, not polynomial values.','计数类比。图中给出三种局部替换，分数仅用来类比合并状态，不能用来计算山田多项式。'))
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
        show(s,t('Slope per radian: reference ','每弧度斜率，参照值 ')+slope.toFixed(2)+t(', measured ','，测量值 ')+(slope*.25).toFixed(2)+t(', corrected ','，校正值 ')+(slope*g).toFixed(2)+t('. A gain of 4 matches this particular reference.','。在此例中，增益为 4 时恰好恢复参照值。'),t('A cosine with its amplitude reduced to a quarter. The dashed curve is the ideal signal. The paper calibrates multiple features with regularization.','余弦信号被压缩至四分之一的示意。虚线为理想信号。论文使用带正则化的多特征校准方法。'))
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
        s+=text(455,121,t('Magic, bits','魔力（比特）'))+text(455,188,entropy(a).toFixed(3),blue,50)
        s+=rect(360,222,190,15,line)+rect(360,222,190*entropy(a)/entropy(PI/4),15,blue)
        show(s,angle()===45?t('The maximum on this arc is log₂(4/3), about 0.415 bits.','这段圆弧上的最大值为 log₂(4/3)，约 0.415 比特。'):angle()%90===0?t('On either axis the state is a stabilizer state. Its magic is zero.','落在坐标轴上时为稳定子态，魔力为零。'):t('The state is off the axes. Compare it with the point at 45°.','量子态偏离了坐标轴。和 45° 的点比一比。'),t('Exact second stabilizer Rényi entropy for a pure qubit on the equator of the Bloch sphere, using base-two logarithms.','精确计算布洛赫球赤道上单量子比特纯态的二阶稳定子 Rényi 熵，对数以 2 为底。'))
      }
    },
    boundary(){
      const wiring=choice([t('Neither','都不接'),t('Strong only','只接强对称'),t('Both','都接')],1)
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
          let part=text(150+300*q,37,q?t('Weak','弱对称'):t('Strong','强对称'))
          for(const [a,b] of edges)part+=edge(...point(a),...point(b),active.has(a)?blue:muted,4)
          part+=seq(25,i=>dot(...point(i),i===20?12:8,i===20?red:active.has(i)?blue:paper,active.has(i)?blue:muted,2))
          return part+text(150+300*q,329,wired?t('Wired','已接线'):t('Free','自由边界'),wired?blue:muted)
        })
        show(s,t('Reachable top sites: strong ','可达顶点数，强对称 ')+counts[0]+t(', weak ','，弱对称 ')+counts[1]+t('. Wiring changes which paths connect to the orange start.','。初始接线决定哪些路能通到橙色起点。'),t('Two fixed examples of nested bond networks. This is a connectivity exercise, not a fit of critical exponents.','两张固定的嵌套网络示意，用来探索连通性，不能据此估计临界指数。'))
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
        show(s,t('Signed area ','有向面积为 ')+area+(area===best?t('. This reaches the best score among all six orders.','。这是六种排列里的最高分。'):t('. The best of the six orders reaches ','。六个顺序中的最高分为 ')+best+t('.','。')),t('Illustrative vectors (3, 0), (−1, 2), (−1, −1.5). Start at the orange dot and close along the dashed edge. Counterclockwise area is positive.','示例向量为 (3, 0)、(−1, 2)、(−1, −1.5)。从橙点出发，沿虚线闭合。逆时针面积为正。'))
      }
    },
    novel(){
      const penalty=slider(t('Repeat penalty','重复折扣率'),0,100,40,1,v=>v+'%')
      const topics=[t('Beach','海滩'),t('Museum','博物馆'),t('Market','市集')]
      return ()=>{
        const q=1-penalty()/100
        const entries=[[10,9,8,7],[6,4],[5,3]].flatMap((scores,i)=>scores.map((v,k)=>({i,k,gain:v*q**k})))
        const top=entries.sort((a,b)=>b.gain-a.gain).slice(0,4)
        const s=top.map(({i,k,gain},j)=>{
          const y=47+j*77
          return text(40,y+25,j+1,muted)+text(166,y+25,topics[i]+' '+(k+1),ink,21,'end')+rect(187,y,292,34,line)+rect(187,y,gain*29.2,34,[red,blue,muted][i])+text(561,y+25,gain.toFixed(1),ink,22,'end')
        }).join('')
        show(s,t('Topics in the top four: ','前四名的主题数为 ')+new Set(top.map(a=>a.i)).size+t('. Each repeat multiplies the previous discount factor by ','。每多出现一次该主题，折扣系数就乘以 ')+pct(q)+t('.','。'),t('An exact merge for eight single-topic results. Bars show gains after the novelty penalty and before the position discount.','对八条单主题结果做精确合并。条形表示考虑新颖性之后、按排名位置折扣之前的收益。'))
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
        show(s,t('Required positions including inputs: ','含输入层共需 ')+count+' / '+(n*(d+1))+t('. Each layer below can add up to ',' 个位置。每向下一层最多增加 ')+(w-1)+t(' positions on the left.',' 个左侧位置。'),t('Exact dependency widths for a toy local decoder with one final logit position. Blue rows feed keys and values for later steps. This count measures positions, not runtime.','等宽局部窗口、只需末位预测的示例。蓝格也为后续解码提供键和值。图中精确统计依赖位置，无法直接换算耗时。'))
      }
    },
    power(){
      const p=slider(t('Share of red','红球占比'),1,99,72,1,v=>v+'%')
      return ()=>{
        const x=p()/100
        const repeat=x*x+2*x*(1-x)*x,target=x*x/(x*x+(1-x)**2)
        const s=[x,repeat,target].map((v,i)=>{
          const y=41+109*i
          return text(40,y,[t('Original','原始分布'),t('First repeat','先重复者胜'),t('Exact square','精确平方目标')][i],ink,21,'start')+text(558,y,pct(v),ink,23,'end')+rect(40,y+17,520,38,blue,0)+rect(40,y+17,v*520,38,red,0)
        }).join('')
        show(s,t('The gap is ','两者相差 ')+(abs(repeat-target)*100).toFixed(2)+t(' percentage points. Try a fair draw, then move just off center.',' 个百分点。试试五五开，再向一边稍微移动。'),t('Exact probabilities for two colors with independent draws. Orange marks the red-ball probability. The bottom bar gives the target, without running the sampler.','独立抽取两种颜色时的精确概率。橙色代表红球，最下面一行直接显示目标分布。'))
      }
    },
    router(){
      const disagreement=slider(t('Editor disagreement','编辑分歧'),0,100,72,1,v=>v+'%')
      const pref=slider(t('Preference for brevity','偏向简短'),0,100,65,1,v=>v+'%')
      const H=p=>p===0||p===1?0:-p*log2(p)-(1-p)*log2(1-p)
      return ()=>{
        const d=disagreement()/100,p=.5+d/2,a=pref()/100
        const score=1-H(p)
        const s=[p,1-p,a*p+(1-a)*(1-p)].map((v,i)=>{
          const y=40+i*90
          return text(44,y,[t('Brief editor','简短派'),t('Detailed editor','详细派'),t('Your weighted mix','按偏好混合')][i],ink,21,'start')+text(556,y,pct(v),ink,22,'end')+rect(44,y+12,512,30,blue,0)+rect(44,y+12,v*512,30,red,0)
        }).join('')
        show(s+legend(t('Stop','收笔'),t('Add an example','举例')),t('Disagreement: ','分歧为 ')+score.toFixed(3)+t(' bits. Your preference changes the mix while leaving the two editors’ disagreement intact.',' 比特。偏好改变混合比例，两位编辑的分歧保持不变。'),t('Two-token illustration with equal-weight Jensen–Shannon divergence. The mix visualizes preference only. The full router also uses calibration and the base model.','两个词元的示例，计算等权 Jensen–Shannon 散度。混合比例仅展示偏好，完整算法还要用到校准和基础模型。'))
      }
    },
    switch(){
      const busy=slider(t('Experts assigned work','实际接单人数'),1,8,4)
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
        s+=text(300,48,t('Switch loss  ','均衡损失  ')+loss.toFixed(3),ink,31)
        show(s+legend(t('Job share','任务占比'),t('Mean probability','平均概率'),353),t('Idle experts: ','空闲专家数为 ')+unused+(loss<1?t('. The loss beats the balanced score of 1 even though some experts get no work.','。有人一单未接，损失却比均分时的 1 还低。'):n===8?t('. Every expert gets an eighth of the jobs.','。每人分得八分之一的任务。'):t('. Try assigning work to four experts.','。试着只让四个人接单。')),t('Eight experts, top-one routing. Active experts split jobs evenly. The chosen expert gets just over an equal share with the idle ones. Bars rescale with the largest share.','八位专家，每次只选一位。活跃专家均分任务，赢家的候选概率比闲置者略高。纵轴按当前最大占比缩放。'))
      }
    }
  }
  update=demos[lab.dataset.lab]()
  lab.querySelector('.reset').onclick=()=>{resetters.forEach(fn=>fn());update()}
  update()
  lab.hidden=false
})()
