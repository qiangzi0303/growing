/* Original SVG schematics. Distances and apparatus are illustrative unless stated. */
(() => {
  'use strict';
  const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const text=(x,y,s,color='#29495c',size=20)=>`<text x="${x}" y="${y}" fill="${color}" font-size="${size}" text-anchor="middle">${esc(s)}</text>`;
  const line=(x1,y1,x2,y2,color='#477c9e',dash=false)=>`<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${color}" stroke-width="3" fill="none" ${dash?'stroke-dasharray="7 5"':''}/>`;
  const arrow=(x1,y1,x2,y2,color='#477c9e',dash=false)=>{const a=Math.atan2(y2-y1,x2-x1),s=9;return line(x1,y1,x2,y2,color,dash)+`<path d="M${x2-s*Math.cos(a-.45)} ${y2-s*Math.sin(a-.45)}L${x2} ${y2}L${x2-s*Math.cos(a+.45)} ${y2-s*Math.sin(a+.45)}" stroke="${color}" stroke-width="3" fill="none"/>`;};
  function flow(labels,notes=[]){return labels.map((s,i)=>`<rect x="${20+i*185}" y="65" width="150" height="75" rx="12" fill="${i===1?'#dceaf0':'#eaf1e6'}"/>${text(95+i*185,109,s)}${text(95+i*185,178,notes[i]||'', '#5a6c75',17)}`).join('')+arrow(175,102,200,102)+arrow(360,102,385,102);}
  const pair=(left,right,sub1,sub2)=>`<rect x="30" y="45" width="230" height="140" rx="12" fill="#e8f0f5"/><rect x="300" y="45" width="230" height="140" rx="12" fill="#edf1e6"/>${text(145,95,left)}${text(415,95,right)}${text(145,140,sub1,'#58748a',18)}${text(415,140,sub2,'#647951',18)}`;
  const axes=(vertical,horizontal='t / s')=>arrow(70,195,510,195)+arrow(70,195,70,25)+text(68,19,vertical,'#29495c',18)+text(510,225,horizontal,'#29495c',18);
  function trace(y,amp,cycles,color){let d='';for(let i=0;i<=400;i++){const x=85+i,v=y-amp*Math.sin(i/400*cycles*2*Math.PI);d+=(i?'L':'M')+x.toFixed(1)+' '+v.toFixed(1);}return `<path d="${d}" fill="none" stroke="${color}" stroke-width="3"/>`;}
  const waves=(kind)=>text(280,25,'振动位移随时间的示意（不是声波传播形状）','#5a6c75',17)+line(80,83,490,83,'#aebec6',true)+line(80,166,490,166,'#aebec6',true)+trace(83,kind==='loudness'?12:24,kind==='pitch'?3:4,'#497b9c')+trace(166,kind==='loudness'?30:24,kind==='pitch'?6:4,'#af7843')+text(280,220,kind==='pitch'?'相同时间：下面振动次数多，频率大、音调高':kind==='loudness'?'相同条件：下面振幅大，通常听起来更响':'音调、响度相近，也可因音色不同辨出声源', '#29495c',18);
  const lensShape=(x=280)=>`<path d="M${x} 40Q${x-28} 120 ${x} 210Q${x+28} 120 ${x} 40Z" fill="#d9eaf1" stroke="#477c9e" stroke-width="2"/>`;
  const captions={
    'lower-mass':'质量表示物体所含物质的多少。',
    'lower-balance':'空盘时先调平衡，称量时用砝码和游码配平。',
    'lower-density':'同种均匀物质在相同状态和温度下，质量与体积的比值通常不变。',
    'lower-volume':'所称质量和所读体积必须属于同一份物质。',
    'lower-hollow':'先求材料实际占有的体积，再与整个物体的外形体积比较。',
    'lower-materials':'选材要先明确用途，再比较硬度、导热性、导电性、磁性和延展性等属性。',
    'lower-insulation':'用相同时间内的温度变化检验保温效果，还要考虑防水、抗压与运输。',
    'lower-force':'力是物体对物体的作用，能改变物体的形状或运动状态。',
    'lower-spring':'发生弹性形变的物体要恢复原状，会对与它接触的物体产生弹力。',
    'lower-weight':'地球附近的物体受到地球的吸引，重力方向竖直向下。',
    'lower-fbd':'力的大小、方向和作用点共同决定作用效果，画力前先选研究对象。',
    'lower-friction':'滑动摩擦力阻碍接触面间的相对滑动。其他条件相同时，压力越大或接触面越粗糙，滑动摩擦力通常越大。',
    'lower-wheel':'先判断摩擦是帮助还是妨碍目标运动，再选择增大或减小摩擦的方法。',
    'lower-action':'两个物体间的相互作用力同时产生、大小相等、方向相反，在同一直线上，分别作用在两个物体上。',
    'lower-equal':'同一物体只受两个力时，等大、反向、共线才会平衡。',
    'lower-pairforces':'看力落在哪个物体上，就能区分平衡力与相互作用力。',
    'lower-coast':'物体不受外力时，总保持静止状态或匀速直线运动状态。',
    'lower-inertia':'物体保持原来运动状态的性质叫惯性。惯性的大小只与质量有关。',
    'lower-net':'如果一个力能产生与几个力共同作用相同的效果，这个力就是它们的合力。',
    'lower-accelerate':'合力改变运动状态，不能只凭运动方向判断合力方向。',
    'lower-bridge':'用相同跨度和加载方式比较桥梁模型，观察载荷怎样经桥面和支撑传至桥墩。',
    'lower-press':'压力是垂直作用在物体表面并指向受压物体的力。',
    'lower-stress':'压强表示压力的作用效果，等于压力与受力面积之比。',
    'lower-depth':'静止的同种液体中，同一深度向各方向的压强相等，越深压强越大。',
    'lower-vessels':'上端开口、下部相连的容器，装同一种静止液体且各液面上方气压相同时，液面相平。',
    'lower-air':'空气会对接触面产生压强，许多吸附现象来自内外气压差。',
    'lower-flowair':'在适用的稳定流动条件下，同一流线附近等高处，流速较大的地方静压较小。',
    'lower-buoy':'浸在液体或气体中的物体通常受到竖直向上的浮力，静止悬挂时可用称重法测量。',
    'lower-overflow':'浮力大小等于物体排开的液体或气体所受重力，F浮＝G排＝ρ液gV排。',
    'lower-float':'只受重力和浮力的物体从静止释放时，浮力大于重力就上浮，小于重力就下沉，二力相等时保持平衡。',
    'lower-hydro':'同一支密度计竖直漂浮时重力不变，液体越密，浸入越浅，液面在杆上的读数位置越靠下。',
    'lower-diffuse':'物质由微粒构成，分子间有空隙，分子一直在做无规则运动。',
    'lower-molf':'分子间同时存在引力和斥力，距离改变时两种作用的强弱变化不同。',
    'lower-charge':'同种电荷互相排斥，异种电荷互相吸引，带电体还可以吸引轻小的中性物体。',
    'lower-transfer':'常见的摩擦起电是电子在两种材料间转移，系统的电荷总量保持不变。',
    'lower-atom':'原子由原子核与核外电子构成，原子核很小，集中了正电荷和原子的绝大部分质量。',
    'lower-solar':'地球是绕太阳公转的行星，月球是绕地球运行的天然卫星，太阳是一颗恒星。',
    'lower-space':'光年是光在真空中一年传播的距离。看得越远，接收到的往往是越早发出的光。',
    lever:'水平杠杆平衡。力臂量到竖直力的作用线，左、右力臂分别是 10 cm、15 cm。',
    pulley:'动滑轮两侧各有一段绳承重。动轮上升 h 时，自由端需收绳 2h。',
    work:'分别观察向上的提力和位移。只有左图的提力做了正功。',
    power:'两人完成相同的功，用时越短，平均功率越大。',
    efficiency:'100 J 输入功中，80 J 用于提升货物，其余 20 J 用于额外功。',
    ramp:'同一小球从不同高度由静止滚下，保持水平面和木块不变，比较木块移动距离。',
    swing:'忽略阻力，摆球从左端到最低点时，重力势能减小，动能增大。',
    heat:'用薄壁分隔两侧的水，自发传热方向由温差决定。',
    calorimetry:'等质量、吸热功率相同。相同时间内，升温越慢的物质比热容越大。',
    engine:'四冲程汽油机的两个能量转化环节。箭头表示活塞运动方向。',
    loop:'开关断开时不能形成回路。合上开关后，电流从电源正极经灯泡回到负极。',
    branches:'两条支路共用一对节点。电流在左侧分流，在右侧汇合。',
    current:'电流表串入回路，电流从正接线柱流入。不要直接把电流表接到电源两端。',
    voltage:'电压表并联在被测元件两端。先看接线柱确定量程，再读数。',
    series:'电阻串联时电流相等。两段分压相加为电源电压，2 V＋4 V＝6 V。',
    wire:'材料、温度相同。先比较同粗细不同长度，再比较同长度不同粗细。',
    slider:'左下端 A 接入，滑片 P 到 A 之间的电阻丝有效。滑片右移，阻值增大。',
    ohm:'示例数据。横轴为电压，纵轴为电流，同电压下电流越大，电阻越小。',
    measure:'电流表串联，电压表跨接在待测电阻两端，串联变阻器用于调节电流。',
    sensor:'热敏电阻与保护电阻串联，电压表测保护电阻两端的电压。',
    source:'把音叉的小振动转换成小球的明显运动，建立“振动—发声”的证据。',
    medium:'声源与接收者之间需要传声介质；抽气实验从声音减弱推测真空不传声。',
    echo:'回声计时包含去、回两段；同处收发时单程距离d=vt/2。',
    pitch:'比较相同时间内的振动次数，判断频率与音调；振幅保持相同。',
    loudness:'保持频率和接收距离等条件相同，比较振幅对响度的影响。',
    timbre:'高低、强弱与声音特色是不同维度，不能互相代替。',
    noise:'按“声源—传播—接收”的路径选择降噪措施。',
    frequency:'20 Hz与20000 Hz只是通常听觉范围的近似边界，实际因人而异。',
    spectrum:'三棱镜分开白光中的多种色光；光谱示意不按实际偏折角比例。',
    rgb:'色光相加与颜料混合规则不同；三原色光的适当比例可叠加成白光。',
    pinhole:'同种均匀介质中，物体上下端的光穿过小孔后上下交换位置，形成倒像。',
    mirror:'对应点沿镜面法线等距对称，虚像用虚线表示；不是光在镜后真实会聚。',
    'mirror-lab':'棋子A的像与相同棋子B重合，用B替代像确定位置和比较大小。',
    reflection:'图中入射角与反射角均为45°，两个角都从法线量起。',
    diffuse:'粗糙表面各处法线方向不同，但每条反射光仍遵守反射定律。',
    refraction:'从空气斜射入水，折射光偏向法线；垂直入射时方向不变。',
    shallow:'从水底到眼睛追踪光路，再反向延长出水光线：看起来的位置更浅。',
    lens:'同样的平行入射光，凸透镜使其会聚，凹透镜使其发散。',
    focus:'焦距是光心O到单侧焦点F的距离；两焦点间距为2f。',
    imaging:'按u与f、2f的大小比较分类，注意u=f的特殊情况。',
    'lens-lab':'实像范围内物近像远像变大；三中心大致同高，光屏移动到最清晰的位置。',
    applications:'同一凸透镜的用途随物距改变，不能用“放大镜”名称代替成像条件。',
    eye:'近视用凹透镜使会聚位置后移；远视用凸透镜使会聚位置前移。',
    instruments:'图示为本课开普勒望远镜与光学显微镜的成像流程；望远镜还有其他结构。',
    invisible:'红外线与紫外线位于可见光谱两端之外，眼睛看不见但能传递能量。',
    temperature:'普通实验液体温度计应留在液体中等稳定后读数，玻璃泡不碰容器底壁。',
    cooling:'原创冷却数据(0,80)、(2,70)、(4,63)：等时间内温降变小，趋势趋缓。',
    evaporation:'每次只改变一个条件，才能判断温度、表面积或空气流动的影响。',
    boiling:'一定气压下，沸腾平台温度不变，但仍须持续吸热。',
    liquid:'先判断气到液，再命名为液化并判断放热；白气不是可见的气态水。',
    melting:'晶体熔化平台处固液共存、吸热而温度不变；示意平台为0 ℃的冰。',
    sublimation:'固态与气态直接互变，不经过液态；先辨状态，再判断吸放热。',
    'water-cycle':'水循环的简化路径：每一步分别判断状态变化，降雨和径流还包含位置变化。',
    length:'分度值1 mm，估读到0.01 cm；从2.00 cm起测需减去初读数，得3.35 cm。',
    error:'对同一对象重复规范测量可减小某些随机误差，不能消除全部误差或代替纠错。',
    time:'20个完整来回共32.0 s，一个完整来回平均1.60 s；次数不是单程数。',
    speed:'速度公式的路程与时间必须属于同一过程，单位须配套。',
    uniform:'原创s—t数据(0,0)、(2,6)、(4,12)：斜率3 m/s，直线图像不是运动轨迹。',
    average:'列车完全过桥，车头运动路程是桥长加车长；平均速度用总路程除以总时间。',
    reference:'同一乘客，相对车厢静止，相对地面运动；两种判断的参照物不同。'
  };
  const ink='#285576',warm='#b34a22',cool='#187765';
  const box=(x,y,w,h,fill='#e2f0fa')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" stroke="${ink}" stroke-width="2" fill="${fill}"/>`;
  const dot=(x,y,r=6,fill=ink)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${ink}" stroke-width="2"/>`;
  const circuit=(kind)=>{
    const parallel=kind==='branches',meter=['voltage','measure','sensor'].includes(kind);
    const ammeter=kind==='measure'||kind==='current';
    const y=70;
    let fig=line(65,y,65,218)+line(65,218,270,218)+line(290,218,495,218)+line(495,218,495,y)
      +line(270,192,270,244)+line(290,204,290,232)+text(246,244,'＋',warm)+text(313,244,'−',ink)
      +line(65,y,495,y)+arrow(65,176,65,113,warm);
    const resistor=(x,h,name)=>box(x-45,h-15,90,30,'#fff')+text(x,h+7,name,ink,18);
    if(kind==='loop'){
      fig+=box(117,47,100,46,'#f3f8fb').replace('stroke-width="2"','stroke-width="0"')+line(115,y,124,y)+line(124,y,203,35)+dot(124,y)+dot(212,y)+line(212,y,222,y)
        +dot(346,y,28,'#fff')+line(326,50,366,90)+line(326,90,366,50)+text(165,112,'开关')+text(346,132,'小灯泡');
      return fig.replace(arrow(65,176,65,113,warm),'');
    }
    if(parallel)return fig+line(143,y,143,155)+line(143,155,417,155)+line(417,155,417,y)+dot(143,y)+dot(417,y)
      +resistor(280,y,'R₁')+resistor(280,155,'R₂')+arrow(160,y,210,y,cool)+arrow(160,155,210,155,cool)+text(280,34,'两端共用同一对节点');
    if(ammeter)fig+=dot(124,y,24,'#fff')+text(124,77,'A')+text(92,49,'＋',warm)+text(155,49,'−');
    if(kind==='series')return fig+resistor(176,y,'10 Ω')+resistor(390,y,'20 Ω')+text(176,125,'2 V')+text(390,125,'4 V')+text(280,183,'6 V');
    if(kind==='sensor')fig+=resistor(153,y,'热敏电阻');
    if(kind==='measure')fig+=resistor(229,y,'')+arrow(196,106,262,34,cool)+text(229,27,'变阻器',ink,17);
    const x=kind==='measure'||kind==='sensor'?385:301;
    fig+=resistor(x,y,kind==='sensor'?'保护电阻':'R');
    if(meter)fig+=line(x-80,y,x-80,151)+line(x-80,151,x+80,151)+line(x+80,151,x+80,y)+dot(x-80,y)+dot(x+80,y)
      +dot(x,151,24,'#fff')+text(x,158,'V')+text(x-35,134,'＋',warm)+text(x+35,134,'−');
    return fig;
  };
  function meterDial(id){
    if(id!=='phy-ammeter'&&id!=='phy-voltmeter')return '';
    const current=id==='phy-ammeter',mark=current?18:16,unit=current?'A':'V';
    const point=(i,r)=>[280+r*Math.sin((i-15)*Math.PI/45),272-r*Math.cos((i-15)*Math.PI/45)];
    let scale='';
    for(let i=0;i<=30;i++){
      scale+=line(...point(i,i%5?190:178),...point(i,200),ink);
      if(i%5===0){
        scale+=text(...point(i,222),String(i/(current?50:10)),cool,21);
        scale+=text(...point(i,156),String(i/(current?10:2)),ink,21);
      }
    }
    const note=current?'接 0～0.6 A 量程，读外圈，第 18 格。':'接 0～3 V 量程，读外圈，第 16 格。';
    return '<figure class="lesson-figure physics-figure"><svg viewBox="0 0 560 304" role="img" aria-label="'+note+'两圈共用 30 小格。">'
      +text(280,23,'外圈 '+(current?'0.6':'3')+' '+unit+'　内圈 '+(current?'3':'15')+' '+unit,ink,20)
      +scale+arrow(280,272,...point(mark,198),warm)+dot(280,272,8)+text(218,254,unit,ink,28)
      +'</svg><figcaption>'+note+'</figcaption></figure>';
  }
  // 八下图示按物理情境绘制。坐标和箭头沿用整册图形的标注与对比色。
  const both=fn=>[135,425].map((x,i)=>fn(x,i)).join('');
  const floor=(x,y,r=95)=>line(x-r,y,x+r,y,ink);
  const fluid=(x,top=81)=>box(x-78,top,156,213-top,'#d8edf7')+line(x-78,top-35,x-78,213)+line(x+78,top-35,x+78,213);
  const blockForce=(l,r,y=130)=>box(230,y-32,100,64)+floor(280,y+32,228)+dot(280,y)+arrow(280,y,280-l,y,warm)+arrow(280,y,280+r,y,cool);
  const lowerDraw={
    mass:()=>both((x,i)=>box(x-82,60,164,127,'#eff7fa')+(i?box(x-73,142,146,38):[0,1,2].map(j=>box(x-65+j*45,125-j*15,40,40)).join(''))+text(x,37,i?'融化后':'融化前')+text(x,230,'密封 · 200 g')),
    balance:()=>line(95,84,465,84)+line(280,65,280,213)+floor(280,214,60)+both((x,i)=>line(x,84,x-63,152)+line(x,84,x+63,152)+floor(x,152,65)+text(x,186,i?'20 g ＋ 5 g':'被测物体'))+box(247,72,18,25,'#ffc58c')+text(280,40,'游码示数 2.4 g')+text(280,252,'总质量 27.4 g'),
    density:()=>axes('m / g','V / cm³')+line(70,195,406,41,cool)+line(238,118,238,195,ink,true)+line(406,41,406,195,ink,true)+text(238,221,'10')+text(406,221,'20')+text(180,107,'27 g')+text(401,31,'54 g')+text(284,255,'斜率表示密度'),
    volume:()=>both((x,i)=>fluid(x,i?65:117)+(i?dot(x,165,32,'#93afbf')+line(x,20,x,133):'')+text(x,i?53:101,i?'60 mL':'40 mL')+text(x,249,i?'排水 20 mL':'初始读数')),
    hollow:()=>both((x,i)=>dot(x,118,78,'#b8d2df')+(i?dot(x,118,41,'#fff')+text(x,124,'空腔'):'')+text(x,235,i?'材料只占一部分':'材料填满外形')),
    materials:()=>both((x,i)=>fluid(x,128)+line(x,177,x,52,i?warm:cool)+dot(x,52,16,i?'#ffa975':'#c0d6d8')+text(x,24,i?'金属勺':'木勺')+text(x,248,i?'勺柄升温较快':'勺柄升温较慢')),
    insulation:()=>box(105,43,350,181,'#c6d9c9')+box(139,72,282,124,'#fff')+box(163,92,234,86,'#ffdfb6')+box(93,32,374,23)+text(280,141,'等量温水')+text(280,253,'外壳　隔热层　内胆')+arrow(32,120,119,120)+text(53,97,'夹层'),
    force:()=>both((x,i)=>box(x-70,i?115:65,140,i?68:118,'#ffe2ad')+floor(x,184)+(i?arrow(x,30,x,114,warm):'')+text(x,226,i?'受压形变':'原来形状')),
    spring:()=>both((x,i)=>floor(x,33,71)+Array.from({length:10},(_,j)=>line(x+(j%2?14:-14),33+j*(i?14:9),x+(j%2?-14:14),33+(j+1)*(i?14:9))).join('')+box(x-27,i?173:123,54,i?39:23)+text(x,251,i?'拉力大，伸长多':'拉力小，伸长少')),
    weight:()=>line(65,213,476,76)+dot(272,107,35,'#dce8ed')+dot(272,107)+arrow(272,107,272,238,warm)+text(352,229,'G 竖直向下'),
    fbd:()=>box(182,89,196,86)+floor(280,175,175)+dot(280,132)+arrow(280,132,280,26,cool)+arrow(280,132,280,238,warm)+text(388,43,'支持力 5 N')+text(372,235,'重力 5 N'),
    friction:()=>floor(280,177,225)+box(133,87,160,89)+arrow(293,128,472,128,cool)+arrow(210,174,31,174,warm)+text(402,109,'拉力')+text(94,148,'摩擦力')+arrow(177,47,295,47)+text(386,54,'向右匀速')+text(280,225,'水平拉力与滑动摩擦力等大'),
    wheel:()=>both((x,i)=>floor(x,188)+box(x-78,i?87:126,156,61)+(i?[-48,0,48].map(z=>dot(x+z,168,19,'#e0f1e3')).join(''):'')+arrow(x-55,54,x+60,54)+text(x,229,i?'滚动':'滑动')),
    action:()=>both((x,i)=>box(x-63,98,126,78)+text(x,143,i?'乙':'甲')+arrow(x,87,x+(i?105:-105),87,warm)+text(x,61,i?'甲推乙':'乙推甲'))+text(280,227,'大小相等 · 受力物体不同'),
    equal:()=>blockForce(150,150)+text(280,62,'相反方向，同一直线')+text(131,105,'5 N')+text(430,105,'5 N')+text(280,218,'合力为零'),
    pairforces:()=>box(110,113,340,29,'#ffe4be')+floor(280,142,235)+arrow(260,142,260,32,cool)+arrow(300,142,300,252,warm)+text(365,49,'桌托书')+text(206,245,'书压桌'),
    coast:()=>[0,1,2].map(i=>text(72,60+78*i,['毛巾','棉布','木板'][i])+line(126,75+i*78,514,75+i*78)+arrow(126,54+i*78,207+104*i,54+i*78)+box(211+104*i,34+i*78,57,40)).join(''),
    inertia:()=>box(88,136,370,45)+dot(165,201,20,'#d3e6ed')+dot(395,201,20,'#d3e6ed')+box(222,68,87,68,'#ffd5a3')+arrow(317,99,481,99,warm)+text(392,78,'继续向前')+arrow(204,165,48,165,cool)+text(117,135,'车减速')+text(280,245,'原来一起向右运动'),
    net:()=>blockForce(100,160)+text(162,109,'5 N')+text(431,109,'8 N')+arrow(280,49,340,49,warm)+text(240,56,'合力')+text(280,225,'8 N − 5 N ＝ 3 N，向右'),
    accelerate:()=>[0,1,2].map(i=>{const x=103+174*i;return dot(x,115,23,'#dae8f1')+arrow(x,115,x,199,warm)+(i===1?'':arrow(x-36,115,x-36,i?172:58,cool))+text(x,234,['上升减速','瞬间静止','下落加速'][i]);}).join('')+text(280,28,'橙色表示重力，绿色表示速度'),
    bridge:()=>box(48,160,464,16)+box(60,176,35,48)+box(465,176,35,48)+[0,1,2,3].map(i=>line(80+i*100,159,130+i*100,77)+line(130+i*100,77,180+i*100,159)).join('')+line(130,77,430,77)+arrow(280,16,280,152,warm)+text(333,35,'载荷')+text(280,249,'比较相同跨度下的变形'),
    press:()=>both((x,i)=>box(x-54,75,108,90)+(i?line(x+55,28,x+55,210)+arrow(x+55,120,x+117,120,warm):floor(x,166)+arrow(x,166,x,216,warm))+text(x,249,i?'压墙，方向水平':'压桌，方向向下')),
    stress:()=>both((x,i)=>box(x-105,166,210,33)+box(x-(i?30:80),i?36:117,i?60:160,i?130:49,'#ffdfaa')+arrow(x,i?53:83,x,154,warm)+text(x,236,i?'面积小，压强大':'面积大，压强小')),
    depth:()=>fluid(165,50)+fluid(395,50)+[165,395].map((x,i)=>dot(x,i?174:110)+arrow(x-33,51,x-33,i?174:110)+text(x+24,i?177:114,i?'乙':'甲')).join('')+text(280,248,'同种液体，乙的位置更深'),
    vessels:()=>box(91,166,378,47)+[91,226,379].map((x,i)=>box(x,81,[70,108,90][i],88)+line(x,36,x,166)+line(x+[70,108,90][i],36,x+[70,108,90][i],166)).join('')+line(49,81,511,81,warm,true)+text(280,27,'各液面上方气压相等')+text(280,250,'底部连通 · 同种液体静止'),
    air:()=>box(92,61,355,130,'#e4f0f5')+box(215,61,18,130,'#95acbf')+line(233,126,510,126)+arrow(488,126,547,126,cool)+[82,126,170].map(y=>arrow(367,y,235,y,warm)).join('')+text(157,133,'低气压')+text(375,37,'外界大气压')+text(280,240,'拉力与气压差产生的力相平衡'),
    flowair:()=>line(190,42,228,206)+line(370,42,332,206)+[261,280,299].map(x=>arrow(x,33,x,193,cool)).join('')+arrow(80,136,205,136,warm)+arrow(480,136,355,136,warm)+text(280,246,'纸间流速较大，两纸靠拢'),
    buoy:()=>fluid(280,38)+box(240,99,80,67)+line(280,13,280,99)+arrow(265,133,265,89,cool)+arrow(296,133,296,222,warm)+text(185,83,'浮力')+text(386,199,'重力')+text(340,26,'拉力')+arrow(291,99,291,54)+text(280,247,'悬挂静止时，G＝F拉＋F浮'),
    overflow:()=>fluid(169,72)+box(131,97,77,95,'#ffc492')+line(169,98,169,14)+line(247,72,369,130)+arrow(369,130,405,167,cool)+fluid(420,170)+text(280,251,'浮力大小等于排开液体的重力'),
    float:()=>[0,1,2].map(i=>fluid(98+182*i,80)+box(68+182*i,[52,116,166][i],60,46,'#ffc492')+text(98+182*i,247,['漂浮','悬浮','沉底'][i])).join(''),
    hydro:()=>both((x,i)=>fluid(x,91)+box(x-15,i?18:38,30,150,'#fff')+box(x-13,i?144:164,26,22,'#8294a0')+line(x-18,91,x+18,91,warm)+text(x,246,i?'盐水 · 浸得浅':'清水 · 浸得深')),
    diffuse:()=>both((x,i)=>fluid(x,62)+Array.from({length:25},(_,j)=>dot(x+((j*43)%137)-68,i?74+(j*43)%129:165+(j*7)%40,5,warm)).join('')+text(x,250,i?'静置一段时间后':'开始时')),
    molf:()=>both((x,i)=>[-1,1].map(sign=>dot(x+sign*(i?29:64),119,25,'#daedf8')+arrow(x+sign*(i?53:40),119,x+sign*(i?102:4),119,warm)).join('')+text(x,205,i?'很近 · 斥力占优':'稍远 · 引力占优')),
    charge:()=>both((x,i)=>[-1,1].map(k=>dot(x+k*54,115,26,'#e9f1f3')+text(x+k*54,122,i&&k===1?'−':'＋')+arrow(x+k*(i?26:80),115,x+k*(i?3:115),115,warm)).join('')+text(x,208,i?'异种相吸':'同种相斥')),
    transfer:()=>both((x,i)=>box(x-85,65,170,101)+text(x,126,i?'得到电子':'失去电子')+text(x,211,i?'带负电':'带正电'))+arrow(221,113,339,113,warm)+text(280,88,'电子'),
    atom:()=>dot(280,126,93,'#f4f9fe')+dot(280,126,24,'#ffdcad')+text(280,133,'＋')+dot(373,126,9,cool)+text(441,132,'电子')+text(280,181,'原子核')+text(280,252,'示意图，未按真实比例绘制'),
    solar:()=>dot(87,135,48,'#ffe0a0')+text(87,142,'太阳')+dot(329,135,29,'#c5e7eb')+text(329,142,'地球')+dot(454,135,15,'#d5d8db')+text(454,174,'月球')+line(136,135,299,135,ink,true)+line(359,135,438,135,ink,true)+text(280,232,'恒星　　行星　　天然卫星'),
    space:()=>[0,1,2].map(i=>dot(279,134,118-i*37,['#eff3f9','#dce9fa','#c2e1ef'][i])+text(279,43+44*i,['宇宙','银河系','太阳系'][i],ink,18)).join('')
  };
  const drawings={
    ...Object.fromEntries(Object.entries(lowerDraw).map(([key,draw])=>['lower-'+key,draw])),
    ...Object.fromEntries(['loop','branches','current','voltage','series','measure','sensor'].map(k=>[k,()=>circuit(k)])),
    lever:()=>box(80,95,398,10)+`<polygon points="240,105 216,145 264,145" fill="${cool}"/>`+text(240,174,'支点 O')+arrow(100,106,100,218,warm)+arrow(450,106,450,181,warm)+text(100,248,'3 N')+text(450,211,'2 N')+line(100,66,450,66)+[100,240,450].map(x=>line(x,55,x,95)).join('')+text(170,46,'10 cm')+text(345,46,'15 cm'),
    pulley:()=>line(118,32,245,32)+line(192,32,192,133)+dot(252,133,60,'#d8eaf4')+dot(252,133)+line(312,133,312,37)+line(252,133,252,209)+box(201,209,102,44)+text(252,239,'货物')+arrow(192,116,192,57,cool)+arrow(312,116,312,57,cool)+arrow(357,132,357,25,warm)+text(431,77,'收绳 2h')+arrow(140,180,140,128,warm)+text(103,158,'h'),
    work:()=>[143,394].map((x,i)=>box(x-32,148,64,44)+arrow(x,148,x,48,warm)+text(x+26,46,'F',warm)+arrow(x+43,145,i?x+136:x+43,i?145:74,cool)+text(x,233,i?'水平移动':'向上提升')).join(''),
    power:()=>text(275,36,'同样做功 1 500 J')+box(100,74,180,36)+box(100,147,360,36)+text(62,99,'甲')+text(62,173,'乙')+text(190,99,'10 s')+text(280,173,'20 s')+text(280,235,'甲 150 W　　乙 75 W'),
    efficiency:()=>text(280,56,'总功 100 J')+box(50,96,368,64,'#ceeadd')+box(418,96,92,64,'#ffe3c6')+text(234,135,'有用功 80 J')+text(464,135,'20 J')+text(280,218,'机械效率　80%'),
    ramp:()=>line(38,42,280,203)+line(280,203,524,203)+dot(69,40,18,'#d8eaf4')+dot(181,115,18,'#d8eaf4')+box(302,151,57,51)+arrow(376,177,489,177,warm)+text(118,37,'A')+text(231,114,'B')+text(408,238,'比较木块的位移'),
    swing:()=>[[-145,157],[0,214],[145,157]].map(([x,y],i)=>line(280,27,280+x,27+y)+dot(280+x,27+y,18,i===1?'#ffce9c':'#d7edf2')).join('')+text(88,145,'最高点')+text(463,145,'最高点')+text(380,249,'速度最大'),
    heat:()=>box(47,65,233,131,'#ffe1c8')+box(280,65,233,131)+text(155,120,'60 ℃',warm)+text(405,120,'20 ℃',ink)+arrow(210,152,350,152,warm)+text(280,239,'热传递方向'),
    calorimetry:()=>axes('温度','时间')+line(70,170,402,40,warm)+line(70,170,402,105,cool)+text(446,43,'液体乙',warm)+text(443,108,'水',cool)+line(402,40,402,195,ink,true),
    engine:()=>[140,420].map((x,i)=>box(x-74,46,148,140,i?'#ffe1c8':'#ddedf5')+box(x-74,131,148,20,'#aabdc8')+arrow(x, i?66:122,x,i?123:60,warm)+text(x,221,i?'做功冲程':'压缩冲程')+text(x,251,i?'内能 → 机械能':'机械能 → 内能')).join(''),
    wire:()=>[0,1,2].map(i=>box(118,54+i*65,i?338:169,i===2?28:12)+text(73,69+i*65,['甲','乙','丙'][i])).join('')+text(280,249,'同材料，同温度'),
    slider:()=>box(72,122,416,40)+box(72,122,210,40,'#ffce9c')+line(72,67,488,67)+arrow(282,67,282,123,warm)+text(282,45,'滑片 P')+text(72,197,'A')+text(488,197,'B')+text(166,237,'接入部分',warm)+text(72,43,'C')+text(488,43,'D'),
    ohm:()=>axes('I / A','U / V')+line(70,195,352,41,cool)+line(70,195,352,118,warm)+line(352,41,352,195,ink,true)+text(402,46,'10 Ω',cool)+text(402,123,'20 Ω',warm)+text(352,223,'2')+text(42,47,'0.2')+text(42,125,'0.1')+text(48,218,'0'),
    source:()=>flow(['音叉振动','小球被弹开','观察到证据'],['真实声源','放大可见变化','转换法']),
    medium:()=>flow(['声源振动','介质传声','接收者'],['产生声音','固体 / 液体 / 气体','真空不能传声']),
    echo:()=>`<rect x="450" y="35" width="25" height="160" fill="#b5c7cf"/>${text(95,65,'原地收发')}${text(463,220,'障碍物')}${arrow(110,100,440,100)}${arrow(440,160,110,160,'#af7843')}${text(280,80,'去程d')}${text(280,191,'回程d')}${text(280,240,'vt = 2d','#29495c',23)}`,
    pitch:()=>waves('pitch'),loudness:()=>waves('loudness'),
    timbre:()=>flow(['音调：高低','响度：强弱','音色：特色'],['频率','振幅、距离等','材料、结构等']),
    noise:()=>flow(['声源处','传播途中','接收处'],['禁止鸣笛','隔声屏、隔声窗','耳罩、耳塞']),
    frequency:()=>`<rect x="30" y="80" width="130" height="65" fill="#e4ecf5"/><rect x="160" y="80" width="240" height="65" fill="#e6efdc"/><rect x="400" y="80" width="130" height="65" fill="#f3e6d6"/>${text(95,120,'次声')}${text(280,120,'通常可听范围')}${text(465,120,'超声')}${text(160,180,'20 Hz')}${text(400,180,'20000 Hz')}${text(280,225,'频率由低到高 →','#5a6c75',18)}`,
    spectrum:()=>{const colors=['#cb4f49','#de8c3f','#d7b538','#6f9551','#4e8bb6','#625396','#9c62b3'];return arrow(25,120,220,120,'#8a969b')+`<path d="M220 50L300 185H170Z" fill="#d9eaf1" stroke="#7391a4"/>`+colors.map((v,i)=>line(250,120,480,45+i*25,v)+text(515,50+i*25,['红','橙','黄','绿','蓝','靛','紫'][i],v,17)).join('')+text(95,90,'白光');},
    rgb:()=>`<circle cx="245" cy="95" r="62" fill="#d45e58" fill-opacity=".75"/><circle cx="205" cy="155" r="62" fill="#78a76b" fill-opacity=".75"/><circle cx="285" cy="155" r="62" fill="#6798c0" fill-opacity=".75"/><circle cx="245" cy="135" r="15" fill="white"/>${text(245,70,'红','#fff')}${text(177,175,'绿','#fff')}${text(318,175,'蓝','#fff')}${text(445,118,'三原色光')}${text(445,154,'适当比例→白光','#58748a',18)}`,
    pinhole:()=>arrow(70,185,70,55)+line(275,20,275,115,'#8199a5')+line(275,125,275,220,'#8199a5')+line(70,55,490,188,'#af7843')+line(70,185,490,52)+arrow(490,52,490,188,'#af7843')+text(70,225,'物')+text(275,247,'小孔')+text(490,225,'倒立实像'),
    mirror:()=>line(280,25,280,225,'#668c9f')+arrow(140,170,140,75)+arrow(420,170,420,75,'#af7843',true)+line(140,180,420,180,'#a9b7be',true)+text(210,210,'d')+text(350,210,'d')+text(140,50,'物')+text(420,50,'虚像')+text(280,248,'镜面'),
    'mirror-lab':()=>line(280,30,280,210,'#668c9f')+`<rect x="115" y="102" width="46" height="68" rx="8" fill="#7ca0b5"/><rect x="399" y="102" width="46" height="68" rx="8" fill="#d7c0a4" stroke="#af7843" stroke-dasharray="5 4"/>`+text(138,80,'棋子A')+text(422,80,'B与像重合')+arrow(160,190,278,190)+arrow(399,190,282,190)+text(215,222,'等距')+text(345,222,'等距')+text(280,25,'竖直玻璃板','#29495c',18),
    reflection:()=>line(60,170,500,170,'#668c9f')+line(280,15,280,220,'#a5b5bf',true)+arrow(130,20,280,170,'#af7843')+arrow(280,170,430,20)+text(236,115,'i=45°','#af7843',18)+text(327,115,'r=45°','#477c9e',18)+text(280,245,'角度从法线量起')+text(320,35,'法线','#5a6c75',17),
    diffuse:()=>{let svg=`<path d="M40 175L150 158L260 190L370 151L510 180" stroke="#668c9f" stroke-width="4" fill="none"/>`;for(const [x,x0,y0,dx,dy] of [[110,40,175,110,-17],[235,150,158,110,32],[390,370,151,140,29]]){const y=y0+(x-x0)*dy/dx,t=Math.hypot(dx,dy),tx=dx/t,ty=dy/t,vx=.18,vy=1,dot=vx*tx+vy*ty,rx=2*dot*tx-vx,ry=2*dot*ty-vy,k=(45-y)/ry;svg+=arrow(x-vx*(y-40),40,x,y,'#af7843')+arrow(x,y,x+k*rx,45);}return svg+text(280,230,'平行入射，各处按局部法线反射');},
    refraction:()=>`<rect x="30" y="120" width="500" height="110" fill="#e0eff6"/>`+line(30,120,530,120,'#98b5c6')+line(280,15,280,230,'#a3b4be',true)+arrow(120,20,280,120,'#af7843')+arrow(280,120,350,230)+text(470,75,'空气')+text(470,170,'水')+text(200,247,'入水偏向法线','#29495c',20),
    shallow:()=>`<rect x="30" y="120" width="500" height="115" fill="#e0eff6"/>`+line(30,120,530,120,'#98b5c6')+arrow(170,210,280,120)+arrow(280,120,460,30)+line(280,120,170,175,'#af7843',true)+`<circle cx="170" cy="210" r="7" fill="#477c9e"/><circle cx="170" cy="175" r="7" fill="none" stroke="#af7843"/>`+text(115,221,'实物')+text(108,168,'虚像')+text(480,27,'眼睛')+text(455,185,'水中')+text(280,251,'虚像比实物浅'),
    lens:()=>pair('凸透镜','凹透镜','中央厚 → 会聚','中央薄 → 发散')+arrow(80,207,210,207)+arrow(350,207,480,207)+text(280,245,'比较同样的平行入射光','#5a6c75',18),
    focus:()=>line(30,135,530,135,'#9db2be',true)+lensShape()+arrow(30,65,280,65)+arrow(280,65,420,135)+arrow(30,205,280,205)+arrow(280,205,420,135)+text(280,158,'O')+text(420,160,'F')+text(140,160,'F')+line(280,185,420,185,'#af7843')+text(350,215,'f = OF'),
    imaging:()=>'',
    'lens-lab':()=>flow(['烛焰中心','透镜光心','光屏中心'],['物距u从光心量','三中心大致同高','像距v从光心量'])+text(280,230,'物近 → 像远、像大（仅在实像范围）','#29495c',19),
    applications:()=>flow(['照相','放大投影','放大镜'],['u > 2f','f < u < 2f','u < f'])+text(280,225,'缩小实像 → 放大实像 → 放大虚像','#29495c',19),
    eye:()=>pair('近视：远物像偏前','远视：近物像偏后','凹透镜 → 向后移','凸透镜 → 向前移')+text(280,235,'目标：清晰实像落在视网膜上','#29495c',19),
    instruments:()=>flow(['远处物体','物镜成实像','目镜放大观察'],['开普勒望远镜','先缩小','增大视角'])+text(280,230,'显微镜：物镜先放大，再由目镜放大','#29495c',19),
    invisible:()=>flow(['红外线','可见光','紫外线'],['热成像、遥控','红 → 紫','荧光、消毒'])+text(280,230,'不可见 ≠ 没有能量','#af7843',22),
    temperature:()=>`<path d="M125 35v115a28 28 0 1 0 24 0V35Z" fill="#e7edf0" stroke="#6f91a5" stroke-width="3"/><path d="M137 75v92" stroke="#bf725e" stroke-width="9"/><circle cx="137" cy="177" r="17" fill="#bf725e"/>`+[-10,0,10,20].map((s,i)=>line(159,137-i*28,173,137-i*28)+text(204,144-i*28,s+' ℃','#29495c',18)).join('')+text(395,85,'测前：量程、分度值')+text(395,130,'测中：浸没、不碰底壁')+text(395,175,'读数：稳定、视线相平'),
    cooling:()=>axes('温度/℃','t / min')+line(70,45,250,95,'#af7843')+line(250,95,430,130,'#af7843')+text(91,40,'80')+text(250,83,'70')+text(430,118,'63')+text(70,221,'0')+text(250,221,'2')+text(430,221,'4'),
    evaporation:()=>flow(['提高温度','增大表面积','加快空气流动'],['其他条件相同','一次研究一个因素','表面汽化、吸热'])+text(280,230,'蒸发不要求达到沸点','#29495c',20),
    boiling:()=>axes('温度/℃')+line(70,175,260,70,'#af7843')+line(260,70,465,70,'#af7843')+text(360,52,'沸腾平台')+text(360,119,'温度不变')+text(360,153,'持续吸热')+text(220,245,'沸点与气压有关','#5a6c75',17),
    liquid:()=>flow(['气态水蒸气','遇冷液化','小水滴'],['看不见','气态 → 液态，放热','白气、雾、露']),
    melting:()=>axes('温度/℃')+line(70,175,180,115,'#af7843')+line(180,115,370,115,'#af7843')+line(370,115,470,45,'#af7843')+text(135,195,'冰')+text(277,98,'0 ℃：冰水共存')+text(430,105,'水')+text(285,155,'熔化吸热')+text(250,245,'温度不变 ≠ 不吸热','#5a6c75',18),
    sublimation:()=>pair('固态 → 气态','气态 → 固态','升华：吸热','凝华：放热')+text(280,235,'“直接”变化，不经过液态','#29495c',20),
    'water-cycle':()=>flow(['地表液态水','大气水蒸气','云中小水滴'],['蒸发吸热','遇冷液化放热','降雨、径流返回'])+arrow(465,200,95,200,'#72905c')+text(280,237,'还可能有冰晶、积雪等固态水','#5a6c75',18),
    length:()=>{let s=`<rect x="50" y="140" width="440" height="50" fill="#e9dec8"/><rect x="190" y="85" width="234.5" height="35" fill="#7ea0b4"/>`;for(let i=0;i<=60;i++){const x=50+i*7;s+=line(x,140,x,i%10?i%5?150:158:165,'#7c7460');if(i%10===0)s+=text(x,185,String(i/10),'#655d4b',16);}return s+line(190,80,190,141,'#af7843',true)+line(424.5,80,424.5,141,'#af7843',true)+text(190,65,'2.00 cm')+text(424,65,'5.35 cm')+text(280,232,'5.35 − 2.00 = 3.35 cm');},
    error:()=>flow(['3.41 cm','3.43 cm','3.42 cm'],['同一物体','规范重复测量','相同单位'])+text(280,230,'平均 = 3.42 cm；误差并未完全消失','#29495c',19),
    time:()=>flow(['20个完整来回','共32.0 s','平均1.60 s'],['同一方向起止计数','总时间','总时间 ÷ 次数']),
    speed:()=>pair('v = s / t','1 m/s = 3.6 km/h','快慢看比值','km/h → m/s：÷3.6')+text(280,235,'s = vt；t = s/v','#29495c',23),
    uniform:()=>axes('s / m')+line(70,195,430,45)+text(70,220,'0')+text(250,220,'2')+text(430,220,'4')+text(42,124,'6')+text(42,49,'12')+line(70,120,250,120,'#a5b7bf',true)+line(250,120,250,195,'#a5b7bf',true)+text(360,132,'斜率 = 3 m/s'),
    average:()=>{return `<rect x="200" y="125" width="300" height="35" fill="#d8e5ec"/><rect x="100" y="75" width="100" height="40" rx="8" fill="#bd9c74"/>`+text(150,58,'车长100 m')+text(350,190,'桥长300 m')+arrow(100,220,500,220)+text(300,250,'车头共走400 m');},
    reference:()=>`<rect x="110" y="55" width="320" height="100" rx="15" fill="#dbe8ef"/><circle cx="165" cy="167" r="16" fill="#617d8c"/><circle cx="375" cy="167" r="16" fill="#617d8c"/><circle cx="260" cy="90" r="12" fill="#af7843"/>`+text(270,137,'乘客相对车厢静止')+arrow(450,100,530,100)+line(40,190,520,190,'#8f9a7f')+text(280,230,'乘客相对地面运动')
  };
  window.GrowingPhysicsFigure=n=>{
    if(!drawings[n.figure])throw Error('缺少物理示意图：'+n.figure);
    const caption=captions[n.figure];
    if(n.figure==='imaging')return `<figure class="lesson-figure physics-figure"><div class="physics-table-wrap"><table class="physics-table"><caption>凸透镜成像分类</caption><thead><tr><th>物距</th><th>像的性质</th><th>像的位置</th></tr></thead><tbody>${[['u>2f','倒立缩小实像','另一侧，f<v<2f'],['u=2f','倒立等大实像','另一侧，v=2f'],['f<u<2f','倒立放大实像','另一侧，v>2f'],['u=f','有限距离屏上无清晰实像','特殊分界'],['u<f','正立放大虚像','与物同侧']].map(row=>'<tr>'+row.map(s=>'<td>'+esc(s)+'</td>').join('')+'</tr>').join('')}</tbody></table></div><figcaption>${esc(caption)}</figcaption></figure>`;
    const styled=markup=>markup.replace(/<(path|rect|circle|text|polygon)\b([^>]*)>/g,(_,tag,attrs)=>{
      const styles=['stroke:none','fill:none'];
      for(const prop of ['stroke','stroke-width','fill','fill-opacity','font-size']){const match=attrs.match(new RegExp('(?:^|\\s)'+prop+'="([^"]+)"'));if(match)styles.push(prop+':'+match[1]+(prop==='font-size'?'px':''));}
      return '<'+tag+attrs.replace(/\/$/,'')+' style="'+styles.join(';')+'"'+(attrs.endsWith('/')?'/':'')+'>';
    });
    return `<figure class="lesson-figure physics-figure"><svg viewBox="0 0 560 270" role="img" aria-labelledby="figure-${n.id}" xmlns="http://www.w3.org/2000/svg"><title id="figure-${n.id}">${esc(n.title+'：'+caption)}</title>${styled(drawings[n.figure]())}</svg><figcaption>${esc(caption)}</figcaption></figure>`+styled(meterDial(n.id));
  };
})();
