/* December monthly exam. Clean retry prompts only, no personal answers or grades. */
(function(root){
 'use strict';
 const paper='physics-monthly-202612';
 const items=[
  {unit:2,number:17,topic:'phy-spectrum',type:'solution',originalType:'fill',minutes:3,level:'improved',
   prompt:'太阳光进入球形水滴，经内壁反射后再折射到空气中。图中虚线为法线，①和②为红、紫两色光。①是____光，出射角 α ____ β（填 ＞、＜ 或 ＝）。',
   figure:'红光和紫光在球形水滴中的光路',answer:'紫；＝',
   explanation:'紫光进入水滴后偏折更明显，更靠近法线，沿较下方的折射光路追踪，出射为①。水滴的半径是法线，每段弦和两条半径组成等腰三角形。结合反射定律与光路可逆，每束光的出射角都等于最初的入射角。两束光入射角相同，所以 α＝β。'},
  {unit:2,number:21,topic:'phy-reflection',type:'fill',minutes:3,level:'improved',
   prompt:'太阳在定日镜右上方，阳光与水平面成 60°。镜面上端向左倾斜，与竖直方向的夹角为 b。要将光反射到右下方的导光管内，b 须小于____°。',
   answer:'30',aliases:['30','30°','30度'],explanation:'反射光刚好水平向右时，法线平分朝向太阳的射线与反射光之间的 60°，与水平线成 30°。镜面垂直于法线，所以临界夹角也是 30°。再减小 b，反射光就向下。'},
  {unit:2,number:24,topic:'phy-mirror',type:'solution',originalType:'drawing',minutes:6,level:'improved',
   prompt:'按图从左到右作图，保留作图痕迹。① 画出芦苇 AB 在水中的倒影。② 画出人眼 E 看到烛焰 A 在竖直平面镜中所成像的光路。③ 补全凸透镜的两条折射光线。',
   figure:'水平水面、竖直平面镜和凸透镜作图底图',answer:'① B′ 与 B 重合，虚线箭头由 B 指向水面下的 A′。② 实际光路 A → 反射点 → E。③ 上方光线平行主轴射出，下方光线通过右焦点。',
   explanation:'① 作 A 关于水面的对称点 A′，垂直且等距，虚像用虚线。② 作镜后对称点 A′，连 EA′ 交镜面于反射点，镜后延长线用虚线，镜前两段用实线并标方向。③ 过物方焦点的光折射后平行主轴，平行主轴的光折射后通过像方焦点，均标向右的箭头。'},
  {unit:3,number:8,topic:'phy-applications',type:'choice',minutes:2,level:'basic',
   prompt:'用焦距为 5 cm 的凸透镜模拟摄像头采集人像。蜡烛放在 10 cm 刻度处。下列哪组透镜和光屏的大致位置符合成像规律？',
   options:['透镜 20 cm，光屏 30 cm','透镜 15 cm，光屏 30 cm','透镜 22 cm，光屏 30 cm','透镜 22 cm，光屏 40 cm'],answer:2,
   explanation:'摄像头成倒立、缩小的实像。物距大于 10 cm，像距在 5 cm 与 10 cm 之间。C 中物距约 12 cm，像距约 8 cm，两项条件都满足。'},
  {unit:3,number:29,topic:'phy-focus',type:'solution',minutes:3,level:'basic',
   prompt:'如图用三角尺夹住凸透镜 M。① M 的直径为____cm。② 将 M 正对太阳，前后移动直至光斑最小最亮，此时光斑到透镜中心的距离为 10.0 cm。M 的焦距为____cm。',
   figure:'两把三角尺紧靠镜片的两侧，刻度单位为厘米',answer:'4.0 cm；10.0 cm',
   explanation:'两侧读数相减得 9.0 cm − 5.0 cm ＝ 4.0 cm，保留估读位。太阳光近似平行，最小最亮光斑在焦点附近，测得的距离就是焦距。'},
  {unit:4,number:25,topic:'phy-temperature',type:'fill',minutes:1,level:'basic',
   prompt:'简易气体温度计的密封瓶内装有气体，瓶口接一根水平向左开口的细管，管内有一段液柱。周围温度升高时，液柱向____移动（填左或右）。',
   answer:'左',aliases:['左','向左','左侧','左边'],explanation:'瓶内气体受热膨胀，把液柱推向细管的开口端，开口在左侧。'},
  {unit:4,number:26,topic:'phy-evaporation',type:'solution',originalType:'experiment',minutes:4,level:'improved',
   prompt:'① 两块相同的玻璃板上各有一滴等质量、等表面积的水，水面上方空气流速相同。仅加热其中一滴，它先蒸发完。写出包含控制条件的结论。② 在相同环境下比较一滴水和两滴水，两滴铺得更开。除质量外还有什么量不同？能否仅凭谁先干判断蒸发快慢？说明理由。',
   answer:'① 水的表面积和水面上方空气流速相同时，水温越高，蒸发越快。② 表面积不同。不能。',
   explanation:'第二次比较时水量和表面积都改变了。先干的那份可能只是初始水量少，应控制其他条件，比较相同时间内蒸发掉的质量。'},
  {unit:4,number:27,topic:'phy-melting',type:'solution',originalType:'experiment',minutes:4,level:'improved',
   prompt:'① 甲用水浴加热试管里的冰，冰受热更____，升温较____，便于记录。② 冰熔化时持续____热量。③ 乙直接加热，发现温度一直上升，便说冰是非晶体。结合甲的温度图像评价乙的判断。',
   figure:'甲组水浴加热冰时的温度与时间关系',answer:'均匀；慢；吸收。乙的判断不正确。',
   explanation:'第 1 至 6 分钟，甲持续加热，冰水共存，温度保持在 0 ℃，说明冰有固定熔点，属于晶体。直接加热可能使冰受热不均、升温过快。'},
  {unit:4,number:28,topic:'phy-boiling',type:'solution',originalType:'experiment',minutes:7,level:'advanced',
   prompt:'用酒精灯加热烧杯里的水，已备好温度计，还需要哪种测量工具？从第 0 分钟到第 10 分钟，每分钟测得的水温依次为 90、91、92、93、94、95、96、97、98、98、98 ℃。① 描点并连成温度随时间变化的图线。② 气压不变时，水沸腾需要持续____热，温度____。气泡在水中上升时为何变大？③ 写出加热至沸腾用时较长的一种可能原因。④ 移走酒精灯后，水还能沸腾片刻。为什么？',
   figure:'水温随时间变化的空白作图网格',answer:'秒表。① 第 8 分钟达到 98 ℃，此后水平。② 吸；保持不变。③ 如水量较多。④ 余热仍能供热。',
   explanation:'第 7 分钟仍是 97 ℃，从（8，98）到（10，98）连水平线。气泡上升时周围水的压强减小，水不断汽化进入气泡。相同条件下水量越大，升至沸点需要的热量越多。撤去酒精灯后，陶土网和杯底仍比水热，水能继续吸热。'},
  {unit:5,number:12,topic:'phy-uniform',type:'choice',minutes:2,level:'improved',
   prompt:'各楼层等高。甲从 10 楼向下，乙从 1 楼向上，两电梯同时以相同速率匀速到 4 楼。以 1 楼地面为高度零点，哪幅高度与时间关系图正确？',
   figure:'四组电梯高度随时间变化的图像，横轴为时间，纵轴为高度',options:['图 A','图 B','图 C','图 D'],answer:0,
   explanation:'甲下降 6 层，乙上升 3 层。速率相同，甲用时是乙的两倍。终点都在距一楼地面 3 层楼高处。'},
  {unit:5,number:13,topic:'phy-length',type:'fill',minutes:1,level:'basic',
   prompt:'按图中毫米刻度尺读数，物体的长度是____cm。',
   figure:'物体两端对齐下方刻度尺',answer:'2.80',aliases:['2.80','2.80cm','2.80厘米'],explanation:'分度值为 1 mm，用厘米记录时估读到百分位。右端对齐 2.8 cm 刻度，估读位写 0，记为 2.80 cm。'},
  {unit:5,number:15,topic:'phy-error',type:'solution',originalType:'fill',minutes:2,level:'basic',
   prompt:'同一物体的四次长度测量结果为 2.34 cm、2.36 cm、2.63 cm、2.36 cm。错误的数据是____，该物体的长度为____。',
   answer:'2.63 cm；2.35 cm',explanation:'先剔除明显偏离的 2.63 cm，再把其余三次测量值相加除以 3，保留到 0.01 cm。两空后均未给单位，必须自行写出。'},
  {unit:5,number:22,topic:'phy-speed',type:'solution',originalType:'fill',minutes:2,level:'improved',
   prompt:'跑步时，用步数除以运动时间得到的物理量是____。图中配速表示跑每公里需要的分钟数。t₁、t₂、t₃ 三个时刻中跑得最慢的是____。',
   figure:'跑步配速随时间的变化',answer:'平均步频；t₂',explanation:'步数除以时间的单位是步/分。配速越大，同样路程用时越长。t₂ 处配速最大，速度最小。'},
  {unit:5,number:23,topic:'phy-average',type:'fill',minutes:1,level:'basic',
   prompt:'测量纸锥竖直下落的高度和所用时间，求它下落的平均速度。实验原理是____（用公式表示）。',
   answer:'v＝s/t',aliases:['v=s/t','v=s÷t','v=h/t','v=h÷t','平均速度=路程/时间','速度=路程/时间'],explanation:'用竖直下落的路程除以所用时间可得平均速度。比较快慢是目的，求速度的公式才是实验原理。'}
 ];
 function questions(bank){
  if(bank?.subject!=='physics')return [];
  return items.filter(q=>bank.unit==='physics-8a-0'+q.unit).map(({unit,figure,aliases,...q})=>{
   const id=paper+'-q'+q.number;
   return {...q,id,signature:id,subject:'physics',unitId:bank.unit,bankRevision:bank.revision,reviewStatus:'verified',application:false,
    paperNumber:q.number,source:{title:'八年级物理月考 · 2026 年 12 月',number:q.number},
    ...(aliases?{fillRule:{kind:'aliases',values:aliases,exhaustive:q.number!==23}}:{}),
    ...(figure?{diagram:'<img src="physics-exam-figures/'+id+'.svg" alt="'+figure+'" width="'+(q.number===24?564:q.number===12?472:340)+'">'}:{})};
  });
 }
 if(typeof module==='object'&&module.exports)module.exports={questions};
 else root.GrowingPhysicsExamReview={questions};
})(globalThis);
