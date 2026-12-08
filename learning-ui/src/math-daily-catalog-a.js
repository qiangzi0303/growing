// Reuse verified source-bank questions; preserve existing profiles and source answers.
export default [
  {
    "unitId": "math-8a-01",
    "nodeId": "tri-lines",
    "title": "中线、高与角平分线",
    "profiles": [
      {
        "id": "jnh-153705-4",
        "sourceUnitId": "math-8a-01",
        "slot": 0,
        "hash": "e1255df0",
        "reason": "两次利用中线平分面积，12÷2÷2=3，基础面积关系。",
        "rubric": "答案全部正确得2分，否则0分；不要求推导，等价表达可接受。"
      },
      {
        "id": "jnh-165360-3",
        "sourceUnitId": "math-8a-01",
        "slot": 0,
        "hash": "7f081401",
        "reason": "识别从对顶点到对边所在直线的垂线段，含延长线上垂足。",
        "rubric": "答案全部正确得2分，否则0分；不要求推导，等价表达可接受。"
      },
      {
        "id": "jnh-154158-14",
        "sourceUnitId": "math-8a-01",
        "slot": 1,
        "hash": "2d1e15e5",
        "reason": "中线给AB=8，周长差给AC=5，周长22，直接代入。",
        "rubric": "答案全部正确得2分，否则0分；不要求推导，等价表达可接受。"
      },
      {
        "id": "jnh-168850-12",
        "sourceUnitId": "math-8a-01",
        "slot": 1,
        "hash": "2b6d77d1",
        "reason": "两次识别中线；直角三角形斜边中线性质给BD=AD=6。属本单元中线性质复习。",
        "rubric": "答案全部正确得2分，否则0分；不要求推导，等价表达可接受。"
      },
      {
        "id": "jnh-165360-23",
        "sourceUnitId": "math-8a-01",
        "slot": 2,
        "hash": "65d9c39c",
        "reason": "只取中线与周长差的一问，不含作图和面积。",
        "rubric": "写出BD=DC及周长差为5得1分；结果20cm得1分。",
        "prompt": "如图，AD为三角形ABC的中线，BE为三角形ABD的中线。（1）已知AB−AC=5cm，三角形ABD周长为25cm，求三角形ADC周长；",
        "answer": "20cm",
        "explanation": "BD=DC且AD公共，两周长差为AB−AC=5，故25−5=20cm。",
        "sourcePart": "原题独立摘选（范围以题干快照为准）"
      },
      {
        "id": "jnh-168850-17",
        "sourceUnitId": "math-8a-01",
        "slot": 2,
        "hash": "1506e605",
        "reason": "摘第（2）问，同一三角形两组底高计算，基础。",
        "rubric": "列出4×6=8×AD或等价面积式得1分；AD=3cm得1分。",
        "prompt": "如图，AD，CE是△ABC的两条高．\n（2）AB＝4cm，BC＝8cm，CE＝6cm，求AD的长．",
        "answer": "3cm",
        "explanation": "同一三角形面积满足AB×CE=BC×AD，AD=4×6÷8=3cm。",
        "sourcePart": "原题独立摘选（范围以题干快照为准）"
      },
      {
        "id": "jnh-154158-21",
        "sourceUnitId": "math-8a-01",
        "slot": 3,
        "hash": "405aadef",
        "reason": "摘前两问，从具体角到含参数的角平分线与高夹角，适度提高。",
        "rubric": "第（1）问正确推导角度得1分，15°得1分；第（2）问写出两个角的式子得1分，差角(β−α)/2得1分。",
        "prompt": "（24-25八年级上·广东·校考期中）已知：在\\(\\vartriangle ABC\\)中，\\(∠C>∠B\\)，\\(AE\\)平分\\(∠BAC\\)交\\(BC\\)于点\\(E\\)．\n(1)如图①，\\(AD\\perp BC\\)于点\\(D\\)，若\\(∠C=60°,∠B=30°\\)，求\\(∠DAE\\)的度数；\n(2)如图①，\\(AD\\perp BC\\)于点\\(D\\)，若\\(∠B=α,∠C=β\\)，求\\(∠DAE\\)的度数（用含\\(α,β\\)的式子表示）；",
        "answer": "（1）15°；（2）(β−α)/2。",
        "explanation": "∠CAE=(180°−α−β)/2，∠CAD=90°−β，相减得(β−α)/2；代入30°、60°得15°。",
        "sourcePart": "原题独立摘选（范围以题干快照为准）"
      },
      {
        "id": "jnh-168839-3",
        "sourceUnitId": "math-8a-01",
        "slot": 3,
        "hash": "f2929eaf",
        "reason": "前两问倍长中线构造全等，再用三边关系；不含旋转拓展。",
        "rubric": "第（1）问AC=BM、AC∥BM各0.5分；第（2）问倍长中线及全等转化1分，4<2AD<20得1分，严格范围2<AD<10得1分。",
        "prompt": "为了进一步探究三角形中线的作用，数学兴趣小组合作交流时，小丽在组内做了如下尝试：如图1，在△ABC中，AD是BC边上的中线，延长AD到M，使DM＝AD，连接BM．\n\n（1）【探究发现】图1中，AC与BM的数量关系是__________ ，位置关系是__________ ；\n（2）【初步应用】如图2，在△ABC中，若AB＝12，AC＝8，求BC边上的中线AD的取值范围；",
        "answer": "（1）AC=BM，AC∥BM；（2）2<AD<10。",
        "explanation": "SAS得△ADC≌△MDB，故AC=BM且AC∥BM。△ABM中4<AM<20，AM=2AD，所以2<AD<10。",
        "sourcePart": "原题独立摘选（范围以题干快照为准）"
      }
    ]
  },
  {
    "unitId": "math-8a-01",
    "nodeId": "tri-angles",
    "title": "三角形内角与外角",
    "profiles": [
      {
        "id": "jnh-153705-9",
        "sourceUnitId": "math-8a-01",
        "slot": 0,
        "hash": "d7a678b2",
        "reason": "复用已核对的等腰三角形标签题；由旋转给出的等边关系，结合内角和、直角与角的差求角，作为本单元基础角运算。",
        "rubric": "答案全部正确得2分，否则0分；不要求推导。"
      },
      {
        "id": "jnh-153705-15",
        "sourceUnitId": "math-8a-01",
        "slot": 1,
        "hash": "601cec56",
        "reason": "复用已核对的等边三角形标签题；先用平角求两梯位置的夹角，再识别等边三角形，保留原填空及答案解析。",
        "rubric": "答案全部正确得2分，否则0分；不要求推导。"
      },
      {
        "id": "jnh-168850-9",
        "sourceUnitId": "math-8a-01",
        "slot": 1,
        "hash": "608d7d00",
        "reason": "复用已核对的等边三角形标签题；内角和与等腰三角形角关系直接判断三角均为60°，保留原四项判断。",
        "rubric": "四个序号全部填写正确得2分，否则0分；不要求推导。"
      },
      {
        "id": "jnh-154158-3",
        "sourceUnitId": "math-8a-01",
        "slot": 0,
        "hash": "e4d8eac5",
        "reason": "逐项用180°内角和或外角求第三角，并判断有无两角相等；不要求全等判定。",
        "rubric": "答案全部正确得2分，否则0分；不要求推导，等价表达可接受。"
      },
      {
        "id": "jnh-154158-21",
        "sourceUnitId": "math-8a-01",
        "slot": 2,
        "hash": "405aadef",
        "reason": "只取已知30°、60°求高与角平分线夹角，基础角运算。",
        "rubric": "∠CAE=45°及∠CAD=30°各0.5分；差角15°得1分。",
        "prompt": "（24-25八年级上·广东·校考期中）已知：在\\(\\vartriangle ABC\\)中，\\(∠C>∠B\\)，\\(AE\\)平分\\(∠BAC\\)交\\(BC\\)于点\\(E\\)．\n(1)如图①，\\(AD\\perp BC\\)于点\\(D\\)，若\\(∠C=60°,∠B=30°\\)，求\\(∠DAE\\)的度数；",
        "answer": "15°",
        "explanation": "∠A=90°，∠CAE=45°，∠CAD=30°，故∠DAE=15°。",
        "sourcePart": "原题独立摘选（范围以题干快照为准）"
      },
      {
        "id": "jnh-168850-17",
        "sourceUnitId": "math-8a-01",
        "slot": 2,
        "hash": "1506e605",
        "reason": "两条高形成直角，利用互余角求∠CAD。",
        "rubric": "由∠B=50°求∠BCE=40°得0.5分；∠BCA=30°得0.5分；∠CAD=60°得1分。",
        "prompt": "如图，AD，CE是△ABC的两条高．\n\n（1）若∠B＝50°，∠ACE＝10°，求∠CAD的度数；",
        "answer": "60°",
        "explanation": "CE⊥AB，∠BCE=40°；按原图∠BCA=40°−10°=30°，所以∠CAD=60°。",
        "sourcePart": "原题独立摘选（范围以题干快照为准）"
      },
      {
        "id": "jnh-153705-20",
        "sourceUnitId": "math-8a-01",
        "slot": 3,
        "hash": "5e28421c",
        "reason": "全等建立对应角后，使用外角定理求60°；本单元角关系综合。",
        "rubric": "第（1）问指出ABC等边及三组SAS条件得1分，正确全等对应得1分；第（2）问外角等于两内角和并替换对应角得1分，∠BGF=60°得1分。"
      },
      {
        "id": "jnh-165360-19",
        "sourceUnitId": "math-8a-01",
        "slot": 3,
        "hash": "62e5b358",
        "reason": "用公共角相减建立SAS，再由外角关系求55°，提高角追踪。",
        "rubric": "第（1）问∠BAE=∠CAD得1分，结合两边相等证明SAS全等得1分；第（2）问说明对应角及外角关系得1分，∠3=55°得1分。"
      }
    ]
  },
  {
    "unitId": "math-8a-01",
    "nodeId": "tri-inequality",
    "title": "三角形三边关系",
    "profiles": [
      {
        "id": "jnh-153705-1",
        "sourceUnitId": "math-8a-01",
        "slot": 0,
        "hash": "2ad10ddf",
        "reason": "检验两短边之和大于最长边，2+2>3为唯一成立项。",
        "rubric": "答案全部正确得2分，否则0分；不要求推导，等价表达可接受。"
      },
      {
        "id": "jnh-165360-2",
        "sourceUnitId": "math-8a-01",
        "slot": 0,
        "hash": "56904659",
        "reason": "直接检验4+6>9，区别严格大于与等于。",
        "rubric": "答案全部正确得2分，否则0分；不要求推导，等价表达可接受。"
      },
      {
        "id": "jnh-153705-12",
        "sourceUnitId": "math-8a-01",
        "slot": 1,
        "hash": "2aa2c955",
        "reason": "由1<x<5取奇整数3，一步范围筛选。",
        "rubric": "答案全部正确得2分，否则0分；不要求推导，等价表达可接受。"
      },
      {
        "id": "jnh-154158-26",
        "sourceUnitId": "math-8a-01",
        "slot": 1,
        "hash": "77eb9e31",
        "reason": "原题给出倍长中线的全等转化，只需在1<AC<7中找奇整数；保留原填空。",
        "rubric": "答案全部正确得2分，否则0分；不要求推导，等价表达可接受。",
        "prompt": "（24-25七年级下·河南郑州·期中）【背景问题】：老师提出了如下问题：\n如图1，在\\(\\vartriangle ABC\\)中，\\(AD\\)是\\(BC\\)边上的中线，\\(AB=3\\)，\\(AD=2\\)，若\\(AC\\)边的长度为奇数，求\\(AC\\)的长．\n小明在组内经过合作交流，得到了如下的解决方法：延长\\(AD\\)至点E，使\\(AD=DE\\)，连接\\(BE.\\)由已知和作图能得到\\(\\vartriangle EDB\\cong \\vartriangle ADC\\)，所以\\(AC=BE\\)．\n（1）请根据小明的方法思考，直接写出\\(AC\\)可能的长\\(=\\)______（写一个即可）；",
        "answer": "3或5（任写一个）",
        "explanation": "AE=4，AB=3，BE=AC；三边关系给1<AC<7，因此奇整数3或5。",
        "sourcePart": "原题独立摘选（范围以题干快照为准）",
        "type": "fill"
      },
      {
        "id": "jnh-168839-2",
        "sourceUnitId": "math-8a-01",
        "slot": 3,
        "hash": "584666b7",
        "reason": "需自主倍长中线，把两边差和界转成中线范围，判为提高。",
        "rubric": "倍长CM到N且MN=CM得0.5分；SAS证明△AMC≌△BMN得1分；BN=8、CN=2CM得0.5分；写4<2CM<20得1分；严格范围2<CM<10得1分。"
      },
      {
        "id": "jnh-168839-3",
        "sourceUnitId": "math-8a-01",
        "slot": 3,
        "hash": "f2929eaf",
        "reason": "只取独立第（2）问；自主倍长中线并严格处理端点。",
        "rubric": "倍长中线并证明SAS全等得1.5分；说明BM=8、AM=2AD得0.5分；列4<2AD<20得1分；严格范围2<AD<10得1分。",
        "prompt": "（2）【初步应用】如图2，在△ABC中，若AB＝12，AC＝8，求BC边上的中线AD的取值范围；",
        "answer": "2<AD<10",
        "explanation": "倍长AD到M，SAS得BM=AC=8。△ABM中12−8<AM<12+8，且AM=2AD，所以2<AD<10。",
        "sourcePart": "原题独立摘选（范围以题干快照为准）"
      }
    ]
  },
  {
    "unitId": "math-8a-01",
    "nodeId": "congruence",
    "title": "全等与对应关系",
    "profiles": [
      {
        "id": "jnh-165360-1",
        "sourceUnitId": "math-8a-01",
        "slot": 0,
        "hash": "eb7fd81b",
        "reason": "只识别形状大小完全相同的星形，不推理判据。",
        "rubric": "答案全部正确得2分，否则0分；不要求推导，等价表达可接受。"
      },
      {
        "id": "jnh-165360-4",
        "sourceUnitId": "math-8a-01",
        "slot": 0,
        "hash": "6f3f1cc5",
        "reason": "从全等给出的对应角相等消去公共角，35°。",
        "rubric": "答案全部正确得2分，否则0分；不要求推导，等价表达可接受。"
      },
      {
        "id": "jnh-168850-10",
        "sourceUnitId": "math-8a-01",
        "slot": 1,
        "hash": "4a33b082",
        "reason": "从题设全等次序直接读出BC=6、BE=4，差为2。",
        "rubric": "答案全部正确得2分，否则0分；不要求推导，等价表达可接受。"
      },
      {
        "id": "jnh-165360-12",
        "sourceUnitId": "math-8a-01",
        "slot": 1,
        "hash": "bbe51845",
        "reason": "网格中两直角边互换，判全等得到两锐角互余；已核对原网格。",
        "rubric": "答案全部正确得2分，否则0分；不要求推导，等价表达可接受。"
      },
      {
        "id": "jnh-165360-17",
        "sourceUnitId": "math-8a-01",
        "slot": 2,
        "hash": "fa53750",
        "reason": "由线段加法补第三对应边，按顶点次序得到对应角，标准全等应用。",
        "rubric": "AC=AD+DC=CF+DC=DF得0.5分；结合另两组边以SSS证明全等得1分；对应角∠B=∠E得0.5分。"
      },
      {
        "id": "jnh-153705-21",
        "sourceUnitId": "math-8a-01",
        "slot": 2,
        "hash": "eba66173",
        "reason": "仅取网格第一问，检查ECB与ABC的顶点对应，不含其余两幅作图。",
        "rubric": "准确定位E格点得1分；连接EC、EB形成与ABC按ECB顺序对应的三角形得1分；不要求写作法。",
        "prompt": "（10分）作图题：\n\n如图①、图②、图③均是\\(4\\times 4\\)的正方形网格，每个小正方形的边长均为\\(1\\)．每个小正方形的顶点叫做格点，\\(\\triangle ABC\\)的顶点均在格点上，点\\(D\\)是图③的一个格点．只用无刻度的直尺，在给定的网格中按要求画图，所画图形的顶点均在格点上，不要求写出画法，并保留作图痕迹．\n(1)在图①中画\\(\\triangle ECB\\)，使\\(\\triangle ECB\\cong \\triangle ABC\\)；",
        "answer": "取图①左下角为原点时E=(2,3)，连接EC、EB。",
        "explanation": "原图A=(1,3)、B=(0,0)、C=(3,0)，关于x=1.5反射A得E=(2,3)，并交换B、C。",
        "sourcePart": "原题独立摘选（范围以题干快照为准）"
      },
      {
        "id": "jnh-153705-17",
        "sourceUnitId": "math-8a-01",
        "slot": 3,
        "hash": "b055f43e",
        "reason": "补线段相等后判全等，再利用对应角证明平行，强化对应次序与证明链。",
        "rubric": "由AF=CE加FE得AE=CF得1分；平行线及已知角给AAS全等得1分；对应角∠BEA=∠DFC得1分；内错角相等推出BE∥DF得1分。"
      },
      {
        "id": "jnh-168850-24",
        "sourceUnitId": "math-8a-01",
        "slot": 3,
        "hash": "d44e53f4",
        "reason": "两种位置建立对应全等，再用对应中线相等判等腰，提高对应关系迁移。",
        "rubric": "第（1）问夹角相等及SAS得1分，BE=CD得1分；第（2）问旋转后仍SAS全等并利用中点得1分，AM=AN且AMN等腰得1分。"
      }
    ]
  },
  {
    "unitId": "math-8a-01",
    "nodeId": "cong-sss",
    "title": "边边边判定 SSS",
    "profiles": [
      {
        "id": "jnh-168850-11",
        "sourceUnitId": "math-8a-01",
        "slot": 1,
        "hash": "bf1b4560",
        "reason": "两组标记等边加公共边OC，直接识别SSS。",
        "rubric": "答案全部正确得2分，否则0分；不要求推导，等价表达可接受。"
      },
      {
        "id": "jnh-165360-9",
        "sourceUnitId": "math-8a-01",
        "slot": 1,
        "hash": "aaf8804c",
        "reason": "三角形稳定性是三条边确定三角形的直接应用，桥梁图无需其它判据。",
        "rubric": "答案全部正确得2分，否则0分；不要求推导，等价表达可接受。"
      },
      {
        "id": "jnh-165360-17",
        "sourceUnitId": "math-8a-01",
        "slot": 2,
        "hash": "fa53750",
        "reason": "需一次线段相加补足第三边，标准SSS证明，按本节点属基础。",
        "rubric": "AC=AD+DC=CF+DC=DF得0.5分；结合另两组等边以SSS证全等得1分；∠B=∠E得0.5分。"
      },
      {
        "id": "jnh-154158-25",
        "sourceUnitId": "math-8a-01",
        "slot": 3,
        "hash": "730a2be5",
        "reason": "摘用已核对题的独立第（3）问；现成解析以SSS证明角平分关系，再用SAS转移所求角，作为同单元全等综合提高题。",
        "rubric": "正确写出原题结论得4分，否则0分；按原题“直接写出”的要求，不强制书写证明。",
        "prompt": "【问题解决】（3）如图③，在\\(\\vartriangle ABC\\)中，\\(AB=AC\\)，点\\(E\\)为\\(\\vartriangle ABC\\)外一点，且\\(∠EAB=3∠EAC=60°\\)，\\(∠EBC=30°\\)，直接写出\\(∠AEC\\)的度数．",
        "answer": "（3）30°。",
        "explanation": "（3）由题设A角80°，B角50°，∠ABE=80°。在BE取G使AG=AB，则∠BAG=20°，∠GAE=∠AEG=40°，所以AG=EG。延长AB至F使AF=AE，则AFE等边，SSS判△FAG≌△FEG，FG平分60°角，∠AFG=30°。又AF=AE、AG=AC、∠FAG=∠EAC=20°，SAS判△AFG≌△AEC，∠AEC=30°。",
        "sourcePart": "仅第（3）问；题干、答案与解析均摘自已核对题库"
      },
      {
        "id": "jnh-153705-24",
        "sourceUnitId": "math-8a-01",
        "slot": 3,
        "hash": "257d20ab",
        "reason": "摘第（2）问；先截长用SAS得到CF=DF，再以CE=DE和公共EF构成SSS，最后推出角相等。SSS是末问关键，属提高。",
        "rubric": "①截AF=AB并SAS得DF=CF得1分，求∠ACD=25°得1分；②完整列三组等边并以SSS判△ECF≌△EDF得1分，结合AD平分∠BDF及共线关系推出∠ACE=∠BDE得1分。",
        "prompt": "（12分）如图1，点\\(D\\)在\\(\\angle BAC\\)的平分线\\(AN\\)上．\n(2)如图2，若\\(AC=AB+BD\\)．\n①已知\\(\\angle ABD={50}^{∘}\\)，求\\(\\angle ACD\\)的度数．\n②点\\(E\\)在射线\\(DN\\)上（位置如图2），若\\(CE=DE\\)，求证：\\(\\angle ACE=\\angle BDE\\)．",
        "answer": "①25°；②∠ACE=∠BDE。",
        "explanation": "在AC取AF=AB，由SAS得DF=BD、∠AFD=50°；AC=AB+BD给CF=DF，等腰△CDF底角均25°。又CE=DE、CF=DF、EF公共，SSS得△ECF≌△EDF，∠ECF=∠EDF。前面的SAS又给AD平分∠BDF，E在DN上，故∠BDE=∠FDE，最终∠ACE=∠BDE。",
        "sourcePart": "原题独立摘选（范围以题干快照为准）"
      }
    ]
  },
  {
    "unitId": "math-8a-01",
    "nodeId": "cong-sas",
    "title": "边角边判定 SAS",
    "profiles": [
      {
        "id": "jnh-153705-6",
        "sourceUnitId": "math-8a-01",
        "slot": 0,
        "hash": "fe1ca003",
        "reason": "根据图中露出的两边夹角识别SAS，与ASA作基础比较。",
        "rubric": "答案全部正确得2分，否则0分；不要求推导，等价表达可接受。"
      },
      {
        "id": "jnh-153705-5",
        "sourceUnitId": "math-8a-01",
        "slot": 0,
        "hash": "fe828210",
        "reason": "复用已核对的SAS标签题；角平分线和公共边构成一次SAS，再用本单元三边关系选择长度，保留原选项及解析。",
        "rubric": "答案全部正确得2分，否则0分；不要求推导。"
      },
      {
        "id": "jnh-153705-11",
        "sourceUnitId": "math-8a-01",
        "slot": 1,
        "hash": "77d4114f",
        "reason": "AC公共边及给定夹角，补AD=CB即SAS；原题允许任一有效条件。",
        "rubric": "补AD=CB或其它确能推出题设对应全等的条件得2分，否则0分；也接受∠CAB=∠ACD、∠ABC=∠CDA，不强迫唯一答案。"
      },
      {
        "id": "jnh-168839-3",
        "sourceUnitId": "math-8a-01",
        "slot": 1,
        "hash": "f2929eaf",
        "reason": "摘原第（1）问的两个填空，用两中点条件与对顶角直接SAS。",
        "rubric": "答案全部正确得2分，否则0分；不要求推导，等价表达可接受。",
        "prompt": "为了进一步探究三角形中线的作用，数学兴趣小组合作交流时，小丽在组内做了如下尝试：如图1，在△ABC中，AD是BC边上的中线，延长AD到M，使DM＝AD，连接BM．\n\n（1）【探究发现】图1中，AC与BM的数量关系是__________ ，位置关系是__________ ；",
        "answer": "AC=BM；AC∥BM",
        "explanation": "CD=BD、AD=MD、对顶角相等，SAS全等，故对应边相等且对应角相等推出平行。",
        "sourcePart": "原题独立摘选（范围以题干快照为准）",
        "type": "fill"
      },
      {
        "id": "jnh-153705-18",
        "sourceUnitId": "math-8a-01",
        "slot": 2,
        "hash": "c08c76d0",
        "reason": "只证明CF∥AB，中点加对顶角形成一次SAS。",
        "rubric": "列出两边及夹角相等得0.5分；SAS全等得0.5分；对应角相等并说明平行得1分。",
        "prompt": "（6分）（24-25八年级下·四川成都·期末）如图所示，在\\(\\triangle ABC\\)中，D为\\(AB\\)上一点，E为\\(AC\\)中点，连接\\(DE\\)并延长至点F，使得\\(EF=ED\\)，连接\\(CF\\)．\n(1)求证：\\(CF\\parallel AB\\)；",
        "answer": "CF∥AB",
        "explanation": "AE=CE、DE=FE、∠AED=∠CEF，SAS得△AED≌△CEF，由∠DAE=∠FCE得CF∥AB。",
        "sourcePart": "原题独立摘选（范围以题干快照为准）"
      },
      {
        "id": "jnh-165360-19",
        "sourceUnitId": "math-8a-01",
        "slot": 2,
        "hash": "62e5b358",
        "reason": "只取第一问，公共角相减后SAS，基础证明。",
        "rubric": "夹角相等得1分；两边条件与正确SAS全等对应得1分。",
        "prompt": "如图，AB=AC，AD=AE，\\(\\angle BAC=\\angle EAD\\)，\\(\\angle1=25^\\circ,\\angle2=30^\\circ\\)。（1）证明\\(\\triangle ABE\\cong\\triangle ACD\\)；",
        "answer": "△ABE≌△ACD",
        "explanation": "由∠BAC=∠EAD减公共∠EAC得∠BAE=∠CAD，再用AB=AC、AE=AD作SAS。",
        "sourcePart": "原题独立摘选（范围以题干快照为准）"
      },
      {
        "id": "jnh-153705-20",
        "sourceUnitId": "math-8a-01",
        "slot": 3,
        "hash": "5e28421c",
        "reason": "SAS全等结合外角计算60°，两步提高。",
        "rubric": "ABC等边及AB=CA得0.5分；夹角相等、AE=CF并SAS全等得1.5分；用对应角和外角和关系得1分；∠BGF=60°得1分。"
      },
      {
        "id": "jnh-168850-24",
        "sourceUnitId": "math-8a-01",
        "slot": 3,
        "hash": "d44e53f4",
        "reason": "旋转前后两种配置保持SAS，再用对应中线判等腰。",
        "rubric": "第（1）问夹角相等及SAS全等得1分，BE=CD得1分；第（2）问旋转后仍全等得1分，结合M、N中点得AM=AN并判等腰得1分。"
      }
    ]
  },
  {
    "unitId": "math-8a-01",
    "nodeId": "cong-asa",
    "title": "角边角与角角边",
    "profiles": [
      {
        "id": "jnh-153705-6",
        "sourceUnitId": "math-8a-01",
        "slot": 0,
        "hash": "fe1ca003",
        "reason": "遮挡图识别可确定三角形的两角夹边，比较ASA和AAS。",
        "rubric": "答案全部正确得2分，否则0分；不要求推导，等价表达可接受。"
      },
      {
        "id": "jnh-168850-6",
        "sourceUnitId": "math-8a-01",
        "slot": 0,
        "hash": "1733a82e",
        "reason": "两个直角与一对互余锐角对应、斜边相等，一次AAS转为墙高和20。",
        "rubric": "答案全部正确得2分，否则0分；不要求推导，等价表达可接受。"
      },
      {
        "id": "jnh-165360-10",
        "sourceUnitId": "math-8a-01",
        "slot": 1,
        "hash": "a33fb3a9",
        "reason": "公共对应边BC与已知角，补另一对应角即AAS。",
        "rubric": "∠ABC=∠DCB或∠ACB=∠DBC等有效补充条件得2分，否则0分；只写SSA理由而无有效条件不得分。"
      },
      {
        "id": "jnh-153705-11",
        "sourceUnitId": "math-8a-01",
        "slot": 1,
        "hash": "77d4114f",
        "reason": "可补∠CAB=∠ACD形成ASA，或第三组对应角形成AAS；原题答案不唯一。",
        "rubric": "任一有效补充条件得2分，否则0分；接受∠CAB=∠ACD、∠ABC=∠CDA，也接受AD=CB。"
      },
      {
        "id": "jnh-168850-22",
        "sourceUnitId": "math-8a-01",
        "slot": 2,
        "hash": "3289ec09",
        "reason": "一组对顶角加已知角边，ASA后线段相加，标准基础。",
        "rubric": "对顶角相等并用ASA判△ABE≌△DCE得1分；AE=DE得0.5分；相加得到AC=DB得0.5分。"
      },
      {
        "id": "jnh-168850-20",
        "sourceUnitId": "math-8a-01",
        "slot": 2,
        "hash": "263f4877",
        "reason": "第一问由平行线得对应角，ASA后直接取对应边。",
        "rubric": "平行线推出角相等得0.5分；正确ASA全等得1分；AC=DB得0.5分。",
        "prompt": "如图，点A、B、C、D在同一条直线上，点E、F分别在直线AB的两侧，且AE＝BF，AE∥BF，∠AEC＝∠BFD．\n\n（1）求证：AC＝DB；",
        "answer": "AC=DB",
        "explanation": "AE∥BF得∠EAC=∠FBD；AE=BF、∠AEC=∠BFD，ASA得△AEC≌△BFD，AC=DB。",
        "sourcePart": "原题独立摘选（范围以题干快照为准）"
      },
      {
        "id": "jnh-153705-17",
        "sourceUnitId": "math-8a-01",
        "slot": 3,
        "hash": "b055f43e",
        "reason": "线段相加、AAS全等与平行判定连续使用，提高证明链。",
        "rubric": "由AF=CE加FE得AE=CF得1分；平行线给角相等并结合∠B=∠D，AAS全等得1分；对应角∠BEA=∠DFC得1分；内错角相等得BE∥DF得1分。"
      },
      {
        "id": "jnh-154158-24",
        "sourceUnitId": "math-8a-01",
        "slot": 3,
        "hash": "e7585bf9",
        "reason": "只取直角配置及钝角推广前两问，AAS互余/角和转换。",
        "rubric": "第（1）问角关系与AAS全等得1分，线段和结论得1分；第（2）问角关系与AAS全等得1分，DE=AD+BE得1分。",
        "prompt": "（24-25七年级下·四川成都·期中）如图①，在\\(\\vartriangle ABC\\)中，\\(∠ACB{ \\rm{ = } }90°\\)，\\(AC{ \\rm{ = } }BC\\)，过点C在\\(\\vartriangle ABC\\)外作直线l，\\(AM\\perp l\\)于点M，\\(BN\\perp l\\)于点N．\n\n(1)试说明：\\(MN{ \\rm{ = } }AM+BN\\)；(2)如图②，将（1）中条件改为\\(∠ADC=∠CEB=∠ACB=α\\)（\\(90° < α < 180°\\)），\\(AC=BC\\)，请问（1）中的结论\\(DE=AD+BE\\)是否还成立？请说明理由.",
        "answer": "（1）MN=AM+BN；（2）DE=AD+BE仍成立。",
        "explanation": "第一问AAS得△ACM≌△CBN，CM=BN、CN=AM，故MN=AM+BN。第二问两角和180°−α得∠BCE=∠DAC，AAS全等给DC=BE、CE=AD，DE=AD+BE。",
        "sourcePart": "原题独立摘选（范围以题干快照为准）"
      }
    ]
  },
  {
    "unitId": "math-8a-01",
    "nodeId": "cong-hl",
    "title": "直角三角形 HL",
    "profiles": [
      {
        "id": "jnh-153705-8",
        "sourceUnitId": "math-8a-01",
        "slot": 0,
        "hash": "4d486783",
        "reason": "公共斜边AB，规格相同矩形给直角边AC=AD，直接HL。",
        "rubric": "答案全部正确得2分，否则0分；不要求推导，等价表达可接受。"
      },
      {
        "id": "jnh-168850-3",
        "sourceUnitId": "math-8a-01",
        "slot": 0,
        "hash": "40b46dba",
        "reason": "斜边公共及一条直角边相等，判断HL可推结论；30°无依据。",
        "rubric": "答案全部正确得2分，否则0分；不要求推导，等价表达可接受。"
      },
      {
        "id": "jnh-165360-22",
        "sourceUnitId": "math-8a-01",
        "slot": 2,
        "hash": "debd5398",
        "reason": "角平分线与中垂线性质提供斜边和直角边，标准HL证边等。",
        "rubric": "CA=CB与CE=CF各0.5分；HL判△CEA≌△CFB得0.5分；AE=BF得0.5分。"
      },
      {
        "id": "jnh-153705-19",
        "sourceUnitId": "math-8a-01",
        "slot": 2,
        "hash": "6ba4014b",
        "reason": "仅取第一问，HL得到角平分线后等腰三线合一证明平分BE。",
        "rubric": "HL全等得1分；推出角平分线得0.5分；等腰性质给PB=PE得0.5分。",
        "prompt": "（8分）如图，在\\(Rt\\triangle ABC\\)中，\\(\\angle ABC=90°\\)，\\(D\\)是\\(BC\\)上的一点，过点\\(D\\)作\\(AC\\)的垂线交\\(AC\\)于点\\(E,AE=AB\\)，连接\\(AD,BE\\)，交于点\\(P\\)．\n(1)求证：\\(AD\\)平分\\(BE\\)；",
        "answer": "PB=PE",
        "explanation": "Rt△AED与Rt△ABD公共斜边AD且AE=AB，HL全等，AD平分∠EAB；等腰△AEB三线合一，PB=PE。",
        "sourcePart": "原题独立摘选（范围以题干快照为准）"
      },
      {
        "id": "jnh-168850-23",
        "sourceUnitId": "math-8a-01",
        "slot": 3,
        "hash": "853a2084",
        "reason": "两次HL，先证补角关系再作线段差求12，提高证明链。",
        "rubric": "第（1）问HL得△BED≌△CFD得1分；对应角及反向射线推出补角得1分；第（2）问DE=DF再HL得AE=AF得1分；AF=15、BE=3、AB=12得1分。"
      },
      {
        "id": "jnh-154158-22",
        "sourceUnitId": "math-8a-01",
        "slot": 3,
        "hash": "eac0caa5",
        "reason": "摘前两问，等距性质给HL条件，两次全等导出数量关系。",
        "rubric": "第（1）问两等距条件得1分，HL及BF=CG得1分；第（2）问第二次HL得AF=AG得1分，正确列线段和推出2AF=AB+AC得1分。",
        "prompt": "（24-25八年级上·湖北襄阳·期末）如图，在\\(\\vartriangle ABC\\)中，\\(D\\)为\\(BC\\)的中点，\\(DE\\perp BC\\)交\\(∠BAC\\)的平分线\\(AE\\)于\\(E\\)，\\(EF\\perp AB\\)于\\(F\\)，\\(EG\\perp AC\\)交\\(AC\\)延长线于\\(G\\).(1)求证：\\(BF=CG\\).(2)猜想\\(AB\\)、\\(AC\\)、\\(AF\\)的数量有什么关系？并证明你的猜想；",
        "answer": "（1）BF=CG；（2）2AF=AB+AC。",
        "explanation": "BE=CE、EF=EG，HL得Rt△BFE≌Rt△CGE，BF=CG。再HL得AF=AG，用AF=AB−BF、AG=AC+CG相加。",
        "sourcePart": "原题独立摘选（范围以题干快照为准）"
      }
    ]
  },
  {
    "unitId": "math-8a-01",
    "nodeId": "perp-bisector",
    "title": "线段垂直平分线",
    "profiles": [
      {
        "id": "jnh-165360-5",
        "sourceUnitId": "math-8a-01",
        "slot": 0,
        "hash": "f3eb9857",
        "reason": "中垂线给DA=DB，周长化为AC+BC=13，直接性质。",
        "rubric": "答案全部正确得2分，否则0分；不要求推导，等价表达可接受。"
      },
      {
        "id": "jnh-168850-8",
        "sourceUnitId": "math-8a-01",
        "slot": 0,
        "hash": "ab866355",
        "reason": "中垂线将CM换成AM，再用垂线段最短；只涉及已学三角形面积，最小高6。",
        "rubric": "答案全部正确得2分，否则0分；不要求推导，等价表达可接受。"
      },
      {
        "id": "jnh-168850-13",
        "sourceUnitId": "math-8a-01",
        "slot": 1,
        "hash": "4b85a189",
        "reason": "中垂线等距把周长转为AB+BC=6，一步代换。",
        "rubric": "答案全部正确得2分，否则0分；不要求推导，等价表达可接受。"
      },
      {
        "id": "jnh-154158-15",
        "sourceUnitId": "math-8a-01",
        "slot": 1,
        "hash": "8d572edd",
        "reason": "两条中垂线等距，周长=AC+2GE，GE=5；基础线段和。",
        "rubric": "答案全部正确得2分，否则0分；不要求推导，等价表达可接受。"
      },
      {
        "id": "jnh-165360-20",
        "sourceUnitId": "math-8a-01",
        "slot": 2,
        "hash": "c3a7903f",
        "reason": "摘第二问，作对称轴即AP中垂线，基础尺规。",
        "rubric": "正确等半径圆弧及两个交点得1分；连线l垂直平分AP得1分；不要求写作法。",
        "prompt": "用无刻度直尺和圆规作图（不写作法，保留作图痕迹）。\n（2）图②，作直线l，使A关于l的对称点是P。",
        "answer": "AP的垂直平分线l",
        "explanation": "以A、P为圆心作等半径且大于AP/2的弧，连接两交点。",
        "sourcePart": "原题独立摘选（范围以题干快照为准）"
      },
      {
        "id": "jnh-154158-20",
        "sourceUnitId": "math-8a-01",
        "slot": 2,
        "hash": "dc9f61b4",
        "reason": "只取第（1）问作AB中垂线，不含角平分线作图。",
        "rubric": "保留正确双圆弧及交点M、N得1分；连接MN并标E得1分。",
        "prompt": "（24-25七年级下·江苏扬州·期中）如图，等腰\\(\\vartriangle ABC\\)中，\\(AB=AC=5,BC=6\\)．用无刻度直尺和圆规完成下列作图任务，保留作图痕迹（铅笔作图）．(1)作线段\\(AB\\)的垂直平分线\\(MN\\)交\\(BC\\)于点\\(E\\)；",
        "answer": "作AB的垂直平分线MN，交BC于E。",
        "explanation": "以A、B为圆心、同一大于AB/2半径作弧，连两交点M、N，标出与BC交点E。",
        "sourcePart": "原题独立摘选（范围以题干快照为准）"
      },
      {
        "id": "jnh-168850-21",
        "sourceUnitId": "math-8a-01",
        "slot": 3,
        "hash": "5d0a20b4",
        "reason": "双中垂线等距结合周长和角和，两个结论综合。",
        "rubric": "AD=BD、AE=CE得1分，BC=8得1分；∠BAD=∠B、∠CAE=∠C并列∠A=∠B+∠C+60°得1分；由内角和得∠A=120°得1分。"
      },
      {
        "id": "jnh-153705-18",
        "sourceUnitId": "math-8a-01",
        "slot": 3,
        "hash": "c08c76d0",
        "reason": "先用SAS建立AD=CF，再识别BE为AC中垂线求BC，跨标签但目标性质是第二问核心。",
        "rubric": "第（1）问SAS全等得1分，对应角推出平行得1分；第（2）问AD=CF=3且AB=5得1分，BE为AC中垂线推出BC=5得1分。"
      }
    ]
  },
  {
    "unitId": "math-8a-01",
    "nodeId": "angle-bisector",
    "title": "角平分线的等距性质",
    "profiles": [
      {
        "id": "jnh-165360-6",
        "sourceUnitId": "math-8a-01",
        "slot": 0,
        "hash": "a6a618bb",
        "reason": "等距性质直接给DE=DC=10−6=4。",
        "rubric": "答案全部正确得2分，否则0分；不要求推导，等价表达可接受。"
      },
      {
        "id": "jnh-154158-4",
        "sourceUnitId": "math-8a-01",
        "slot": 0,
        "hash": "5457e8d9",
        "reason": "角平分线交点到三边距离相等，面积比等于底边比4:5:6。",
        "rubric": "答案全部正确得2分，否则0分；不要求推导，等价表达可接受。"
      },
      {
        "id": "jnh-165360-13",
        "sourceUnitId": "math-8a-01",
        "slot": 1,
        "hash": "d6b08ce1",
        "reason": "角平分线的两垂距相等，距离15−9=6。",
        "rubric": "答案全部正确得2分，否则0分；不要求推导，等价表达可接受。"
      },
      {
        "id": "jnh-168850-14",
        "sourceUnitId": "math-8a-01",
        "slot": 1,
        "hash": "cbc05d4a",
        "reason": "关于角平分线折叠可得A与对称点中点P，共底高比2，面积14。",
        "rubric": "答案全部正确得2分，否则0分；不要求推导，等价表达可接受。"
      },
      {
        "id": "jnh-154158-23",
        "sourceUnitId": "math-8a-01",
        "slot": 2,
        "hash": "fb15f8e",
        "reason": "第一问等距与面积相加，直接求垂距2。",
        "rubric": "DE=DF得0.5分；列面积关系得0.5分；DE=2得1分。",
        "prompt": "（24-25八年级上·湖南长沙·阶段练习）在\\(\\vartriangle ABC\\)中，AD是角平分线．\n(1)如图1，\\(DE\\perp AB\\)，\\(DF\\perp AC\\)．已知\\(AB=6\\)，\\(AC=4\\)，\\(S_{ \\triangle ABC }  =10\\)，求\\(DE\\)的长；",
        "answer": "DE=2",
        "explanation": "DE=DF，10=(6+4)DE/2，故DE=2。",
        "sourcePart": "原题独立摘选（范围以题干快照为准）"
      },
      {
        "id": "jnh-165360-22",
        "sourceUnitId": "math-8a-01",
        "slot": 2,
        "hash": "debd5398",
        "reason": "角平分线提供两垂距相等，再与中垂线性质结合做一次HL。",
        "rubric": "CE=CF及CA=CB各0.5分；HL全等得0.5分；AE=BF得0.5分。"
      },
      {
        "id": "jnh-154158-22",
        "sourceUnitId": "math-8a-01",
        "slot": 3,
        "hash": "eac0caa5",
        "reason": "前两问用角平分线等距与HL，导出边长平均关系。",
        "rubric": "EF=EG、BE=CE得1分；HL得BF=CG得1分；第二次HL得AF=AG得1分；线段关系推出2AF=AB+AC得1分。",
        "prompt": "（24-25八年级上·湖北襄阳·期末）如图，在\\(\\vartriangle ABC\\)中，\\(D\\)为\\(BC\\)的中点，\\(DE\\perp BC\\)交\\(∠BAC\\)的平分线\\(AE\\)于\\(E\\)，\\(EF\\perp AB\\)于\\(F\\)，\\(EG\\perp AC\\)交\\(AC\\)延长线于\\(G\\).(1)求证：\\(BF=CG\\).(2)猜想\\(AB\\)、\\(AC\\)、\\(AF\\)的数量有什么关系？并证明你的猜想；",
        "answer": "（1）BF=CG；（2）2AF=AB+AC。",
        "explanation": "角平分线得EF=EG，中垂线得BE=CE，HL得BF=CG；再HL得AF=AG，线段相加得2AF=AB+AC。",
        "sourcePart": "原题独立摘选（范围以题干快照为准）"
      },
      {
        "id": "jnh-153705-19",
        "sourceUnitId": "math-8a-01",
        "slot": 3,
        "hash": "6ba4014b",
        "reason": "HL反推角平分线并利用等腰性质；再用角和判等边，属于性质综合。",
        "rubric": "第（1）问HL及AD平分顶角得1分，等腰性质推出PB=PE得1分；第（2）问∠C=30°、∠BAE=60°得1分，结合AE=AB判等边得1分。"
      }
    ]
  },
  {
    "unitId": "math-8a-01",
    "nodeId": "isosceles",
    "title": "等腰三角形",
    "profiles": [
      {
        "id": "jnh-154158-2",
        "sourceUnitId": "math-8a-01",
        "slot": 0,
        "hash": "e75a046e",
        "reason": "直接辨析等边等角及大边大角四个命题，均真。",
        "rubric": "答案全部正确得2分，否则0分；不要求推导，等价表达可接受。"
      },
      {
        "id": "jnh-153705-2",
        "sourceUnitId": "math-8a-01",
        "slot": 0,
        "hash": "95e376eb",
        "reason": "折叠给角平分线，兼具高，由三线合一逆向或ASA判等腰。",
        "rubric": "答案全部正确得2分，否则0分；不要求推导，等价表达可接受。"
      },
      {
        "id": "jnh-165360-15",
        "sourceUnitId": "math-8a-01",
        "slot": 1,
        "hash": "be46a35b",
        "reason": "按腰上中线分周长作两种分类，再用三边关系排除腰4底10，底2。",
        "rubric": "答案全部正确得2分，否则0分；不要求推导，等价表达可接受。"
      },
      {
        "id": "jnh-154158-12",
        "sourceUnitId": "math-8a-01",
        "slot": 1,
        "hash": "da7b8278",
        "reason": "已有AB=AC，补底边等腰边或任一60°角，使等腰变等边；基础性质辨析。",
        "rubric": "填AC=BC、AB=BC或任一内角60°等充分条件得2分，否则0分。"
      },
      {
        "id": "jnh-168850-18",
        "sourceUnitId": "math-8a-01",
        "slot": 2,
        "hash": "b37de2e1",
        "reason": "只求等腰三角形顶角120°时的底角。",
        "rubric": "说明两底角相等并列(180°−120°)/2得1分；30°得1分。",
        "prompt": "如图，在△ABC中，AB＝AC，∠BAC＝120°，点P为BC边的中点，PD⊥AC于点D．\n\n（1）求∠C的度数；",
        "answer": "30°",
        "explanation": "AB=AC，∠B=∠C=(180°−120°)/2=30°。",
        "sourcePart": "原题独立摘选（范围以题干快照为准）"
      },
      {
        "id": "jnh-165360-21",
        "sourceUnitId": "math-8a-01",
        "slot": 2,
        "hash": "558566e6",
        "reason": "斜边中点给MB=MD，再用等腰底边中线垂直性质，基础性质串联。",
        "rubric": "连接MB、MD并说明MB=MD=AC/2得1分；N为BD中点，等腰三线合一推出MN⊥BD得1分。"
      },
      {
        "id": "jnh-154158-19",
        "sourceUnitId": "math-8a-01",
        "slot": 3,
        "hash": "dbde57e1",
        "reason": "只取第（1）问的①②，等腰性质与大边大角、倍长中线综合；去掉内部动点拓展。",
        "rubric": "①构造AF=AC并用等腰底角与外角证明得2分；②倍长中线及SAS转化得1分，大边对大角得所证不等式得1分。",
        "prompt": "（2025·江苏连云港·模拟预测）（1）如图（1），在\\(\\vartriangle ABC\\)中，已知\\(AB>AC\\)．\n①求证\\(∠C>∠B\\)；②若\\(D\\)是\\(BC\\)边的中点，连接\\(AD\\)，求证\\(∠BAD < ∠CAD\\)．",
        "answer": "①∠C>∠B；②∠BAD<∠CAD。",
        "explanation": "①在AB上取AF=AC，等腰△AFC结合外角得∠C>∠ACF=∠AFC>∠B。②倍长AD至E，SAS得BE=AC、∠BED=∠CAD；AB>BE，由大边对大角得∠CAD>∠BAD。",
        "sourcePart": "原题独立摘选（范围以题干快照为准）"
      },
      {
        "id": "jnh-153705-19",
        "sourceUnitId": "math-8a-01",
        "slot": 3,
        "hash": "6ba4014b",
        "reason": "等腰三线合一将角平分线转为平分底边，再以60°判等边。",
        "rubric": "第（1）问HL全等得到角平分线得1分，等腰三线合一得PB=PE得1分；第（2）问求∠BAE=60°得1分，结合AE=AB判等边得1分。"
      }
    ]
  },
  {
    "unitId": "math-8a-01",
    "nodeId": "equilateral",
    "title": "等边三角形",
    "profiles": [
      {
        "id": "jnh-153705-3",
        "sourceUnitId": "math-8a-01",
        "slot": 0,
        "hash": "f3b6d4c2",
        "reason": "中垂线给等腰，再分别检查60°、半顶角30°和第三等边条件，均可。",
        "rubric": "答案全部正确得2分，否则0分；不要求推导，等价表达可接受。"
      },
      {
        "id": "jnh-168850-9",
        "sourceUnitId": "math-8a-01",
        "slot": 1,
        "hash": "608d7d00",
        "reason": "四种等边判定的基础辨析，各内角60°或三边等长。",
        "rubric": "答案全部正确得2分，否则0分；不要求推导，等价表达可接受。"
      },
      {
        "id": "jnh-154158-12",
        "sourceUnitId": "math-8a-01",
        "slot": 1,
        "hash": "da7b8278",
        "reason": "由已知等腰补一个等边条件，基础判定。",
        "rubric": "填AC=BC、AB=BC、∠A=60°、∠B=60°、∠C=60°等任一充分条件得2分，否则0分。"
      },
      {
        "id": "jnh-153705-19",
        "sourceUnitId": "math-8a-01",
        "slot": 2,
        "hash": "6ba4014b",
        "reason": "摘第（2）问；题设AE=AB保留，直角角和直接得顶角60°判等边。",
        "rubric": "求∠C=30°及∠BAE=60°得1分；结合AE=AB判等边得1分。",
        "prompt": "（8分）如图，在\\(Rt\\triangle ABC\\)中，\\(\\angle ABC=90°\\)，\\(D\\)是\\(BC\\)上的一点，过点\\(D\\)作\\(AC\\)的垂线交\\(AC\\)于点\\(E,AE=AB\\)，连接\\(AD,BE\\)，交于点\\(P\\)．\n(2)若\\(\\angle CDE=60°\\)，试判断\\(\\triangle ABE\\)的形状，并说明理由．",
        "answer": "△ABE是等边三角形。",
        "explanation": "∠CDE=60°、∠CED=90°得∠C=30°，故∠BAE=60°；AE=AB，等腰三角形顶角60°，所以等边。",
        "sourcePart": "原题独立摘选（范围以题干快照为准）"
      },
      {
        "id": "jnh-168108-典例2",
        "sourceUnitId": "math-8a-01",
        "slot": 2,
        "hash": "efcbe7c5",
        "reason": "只取图1，两个等边图形提供两组等边与相等夹角，一次SAS。",
        "rubric": "两组等边及夹角相等得1分；正确SAS全等及AD=BE得1分。",
        "prompt": "（25-26七年级下·上海·期末）\\(\\triangle ABC\\)与\\(\\triangle CDE\\)是有公共顶点\\(C\\)的两个等边三角形，将\\(\\triangle CDE\\)绕点\\(C\\)顺时针旋转至以下各位置：\n\n(1)如图1，当\\(E\\)在\\(BC\\)下方时，说明\\(AD=BE\\)．",
        "answer": "AD=BE",
        "explanation": "等边给CA=CB、CD=CE；图1两夹角均为60°减∠BCD，SAS得△ACD≌△BCE，因此AD=BE。",
        "sourcePart": "原题独立摘选（范围以题干快照为准）"
      },
      {
        "id": "jnh-153705-20",
        "sourceUnitId": "math-8a-01",
        "slot": 3,
        "hash": "5e28421c",
        "reason": "先由两角60°判等边，再SAS及外角求角，三层综合。",
        "rubric": "ABC等边及SAS条件得1分，△ABE≌△CAF得1分；对应角用于外角和得1分；∠BGF=60°得1分。"
      },
      {
        "id": "jnh-168850-19",
        "sourceUnitId": "math-8a-01",
        "slot": 3,
        "hash": "17d80a99",
        "reason": "先由垂直角关系判内部等边，再AAS与30°直角边关系求BP=5。",
        "rubric": "第（1）问证明三个角均60°并判等边得2分；第（2）问AAS得BP=AN得1分，AP=2AN且AB=3BP=15求BP=5得1分。"
      }
    ]
  },
  {
    "unitId": "math-8a-02",
    "nodeId": "square-root",
    "title": "平方根与算术平方根",
    "profiles": [
      {
        "id": "jnh-169824-1",
        "sourceUnitId": "math-8a-02",
        "slot": 0,
        "hash": "3b854cec",
        "reason": "1/4开平方保留正负号，基本定义。",
        "rubric": "答案全部正确得2分，否则0分；不要求推导，等价表达可接受。"
      },
      {
        "id": "jnh-165361-3",
        "sourceUnitId": "math-8a-02",
        "slot": 0,
        "hash": "733b00d5",
        "reason": "正数2的唯一非负平方根为√2，基本定义。",
        "rubric": "答案全部正确得2分，否则0分；不要求推导，等价表达可接受。"
      },
      {
        "id": "jnh-165361-9",
        "sourceUnitId": "math-8a-02",
        "slot": 1,
        "hash": "c4899c08",
        "reason": "代入x=4后√4=2，一步计算。",
        "rubric": "答案全部正确得2分，否则0分；不要求推导，等价表达可接受。"
      },
      {
        "id": "jnh-152594-15",
        "sourceUnitId": "math-8a-02",
        "slot": 1,
        "hash": "a8111020",
        "reason": "按定义代入得√(1+15)=4，域条件满足。",
        "rubric": "答案全部正确得2分，否则0分；不要求推导，等价表达可接受。"
      },
      {
        "id": "jnh-152594-17",
        "sourceUnitId": "math-8a-02",
        "slot": 2,
        "hash": "f0c872e6",
        "reason": "只取第一问，12x²=36，直接开平方。",
        "rubric": "x²=3得1分；两根±√3完整得1分，仅一个根得0.5分。",
        "prompt": "（本题6分）求出下列等式中x的值：\n(1)\\(12x ^ { 2 } =36\\)",
        "answer": "x=±√3",
        "explanation": "两边除12得x²=3，故x=±√3。",
        "sourcePart": "原题独立摘选（范围以题干快照为准）"
      },
      {
        "id": "jnh-165361-19",
        "sourceUnitId": "math-8a-02",
        "slot": 2,
        "hash": "dad37b73",
        "reason": "只取第一问，平方式开方后移项。",
        "rubric": "写x+1=±5得1分；每个正确根0.5分。",
        "prompt": "求\\(x\\)的值。（1）\\((x+1)^2=25\\)；",
        "answer": "x=4或−6",
        "explanation": "x+1=±5，所以x=4或−6。",
        "sourcePart": "原题独立摘选（范围以题干快照为准）"
      },
      {
        "id": "jnh-152594-20",
        "sourceUnitId": "math-8a-02",
        "slot": 3,
        "hash": "c20d9493",
        "reason": "两小问分别反求参数、用根式定义域锁定数值，再开根。",
        "rubric": "第（1）问a=1、b=12各0.5分，√(a+2b)=5得1分；第（2）问两根号定义域锁定x=3得1分，y=8且∛27=3得1分。"
      },
      {
        "id": "jnh-169824-19",
        "sourceUnitId": "math-8a-02",
        "slot": 3,
        "hash": "4c7a1190",
        "reason": "平方根、立方根与非负性、估值综合，均不需要二次根式运算法则。",
        "rubric": "第（1）问由定义求b=−3、a=9/2各0.5分，平方根±√6得1分；第（2）问非负项为0求x=3、y=4得1分，z=3及结果√2得1分。"
      }
    ]
  },
  {
    "unitId": "math-8a-02",
    "nodeId": "root-estimate",
    "title": "估计平方根",
    "profiles": [
      {
        "id": "jnh-168580-2",
        "sourceUnitId": "math-8a-02",
        "slot": 0,
        "hash": "28c33f58",
        "reason": "25<26<36给相邻整数5、6，相加11。",
        "rubric": "答案全部正确得2分，否则0分；不要求推导，等价表达可接受。"
      },
      {
        "id": "jnh-154160-3",
        "sourceUnitId": "math-8a-02",
        "slot": 0,
        "hash": "7c01c143",
        "reason": "9<13<16得整数部分3，直接估值辨析。",
        "rubric": "答案全部正确得2分，否则0分；不要求推导，等价表达可接受。"
      },
      {
        "id": "jnh-152594-14",
        "sourceUnitId": "math-8a-02",
        "slot": 1,
        "hash": "83d974c8",
        "reason": "先比较平方49与47，再负号反向，基础大小比较。",
        "rubric": "答案全部正确得2分，否则0分；不要求推导，等价表达可接受。"
      },
      {
        "id": "jnh-165361-15",
        "sourceUnitId": "math-8a-02",
        "slot": 1,
        "hash": "3400ab60",
        "reason": "3²<13<4²，连续整数和7，直接估值。",
        "rubric": "答案全部正确得2分，否则0分；不要求推导，等价表达可接受。"
      },
      {
        "id": "jnh-154160-22",
        "sourceUnitId": "math-8a-02",
        "slot": 2,
        "hash": "d6ec51c",
        "reason": "只摘第一问求√19整数和小数部分，去掉作差比较。",
        "rubric": "给出16<19<25得1分；整数4、小数部分√19−4各0.5分。",
        "prompt": "(1)请表示出\\(\\sqrt { 19 }\\)的整数部分和小数部分；",
        "answer": "整数部分4；小数部分√19−4。",
        "explanation": "16<19<25，所以4<√19<5；小数部分等于原数减整数4。",
        "sourcePart": "原题独立摘选（范围以题干快照为准）"
      },
      {
        "id": "jnh-154160-24",
        "sourceUnitId": "math-8a-02",
        "slot": 2,
        "hash": "74af6f93",
        "reason": "只摘前两问，独立的整数/小数部分估计，不含近似面积模型。",
        "rubric": "第（1）问平方界及整数2共1分；第（2）问平方界及小数部分√85−9共1分；只写结果各0.5分。",
        "prompt": "(1)利用材料一中的方法，求\\(\\sqrt { 5 }\\)的整数部分；(2)利用材料一中的方法，求\\(\\sqrt { 85 }\\)的小数部分；",
        "answer": "（1）2；（2）√85−9。",
        "explanation": "4<5<9得整数部分2；81<85<100得整数部分9，小数部分√85−9。",
        "sourcePart": "原题独立摘选（范围以题干快照为准）"
      },
      {
        "id": "jnh-152594-21",
        "sourceUnitId": "math-8a-02",
        "slot": 3,
        "hash": "a297f44f",
        "reason": "估√15整数部分，同时反求平方根、立方根参数，三步综合。",
        "rubric": "两平方根相反求a=4得1分；b+1=−8求b=−9得1分；9<15<16得c=3得1分；√(4+9+3)=4得1分。"
      },
      {
        "id": "ms26-01-1-2",
        "sourceUnitId": "math-8b-11",
        "slot": 3,
        "hash": "1083dbab",
        "reason": "跨二次根式单元仅摘（2）（3）问，实际只用整数/小数部分及分配律、相反数，无后续根式法则。",
        "rubric": "第（2）问平方界并求a、b得1分，ab=4√5−8得1分；第（3）问x=3、y=√3−1得1分，相反数√3−4得1分。",
        "prompt": "（2）你能求出\\(\\sqrt{5}+2\\)的整数部分a和小数部分b吗？并求ab的值；\n（3）已知\\(\\sqrt{3}+2=x+y\\)，其中x是整数，且0＜y＜1，试求出x﹣y的相反数．",
        "answer": "（2）a=4，b=√5−2，ab=4√5−8；（3）√3−4。",
        "explanation": "2<√5<3，所以4<√5+2<5；a=4，b=√5−2，ab=4√5−8。1<√3<2，所以x=3、y=√3−1，相反数y−x=√3−4。",
        "sourcePart": "原题独立摘选（范围以题干快照为准）"
      }
    ]
  },
  {
    "unitId": "math-8a-02",
    "nodeId": "cube-root",
    "title": "立方根",
    "profiles": [
      {
        "id": "jnh-152594-1",
        "sourceUnitId": "math-8a-02",
        "slot": 0,
        "hash": "eb03d69d",
        "reason": "辨析负数立方根与平方根定义，负数立方根仍负。",
        "rubric": "答案全部正确得2分，否则0分；不要求推导，等价表达可接受。"
      },
      {
        "id": "jnh-152594-6",
        "sourceUnitId": "math-8a-02",
        "slot": 0,
        "hash": "fb997554",
        "reason": "−8与8的立方根互为相反数，检查0也是不动点。",
        "rubric": "答案全部正确得2分，否则0分；不要求推导，等价表达可接受。"
      },
      {
        "id": "jnh-165361-11",
        "sourceUnitId": "math-8a-02",
        "slot": 1,
        "hash": "987eb8c3",
        "reason": "∛27=3，与2直接比较。",
        "rubric": "答案全部正确得2分，否则0分；不要求推导，等价表达可接受。"
      },
      {
        "id": "jnh-168580-6",
        "sourceUnitId": "math-8a-02",
        "slot": 1,
        "hash": "85181cfc",
        "reason": "摘原第二问填空；立方根扩大10倍对应被开方数扩大1000倍。",
        "rubric": "答案全部正确得2分，否则0分；不要求推导，等价表达可接受。",
        "prompt": "（2）已知 \\(\\sqrt[3] { 0.3 }≈0.669,\\sqrt[3] { x }≈6.69,\\)则\\(x≈\\) ________．",
        "answer": "300",
        "explanation": "6.69=10×0.669，因此x约为0.3×1000=300。",
        "sourcePart": "原题独立摘选（范围以题干快照为准）",
        "type": "fill"
      },
      {
        "id": "jnh-152594-19",
        "sourceUnitId": "math-8a-02",
        "slot": 2,
        "hash": "dad858db",
        "reason": "只取第（1）问，负小数开立方。",
        "rubric": "写出开立方或验算(−0.4)³=−0.064得1分；x=−0.4得1分。",
        "prompt": "（本题9分）求下列各式中x的值：\n(1)\\(x ^ { 3 } =-0.064\\)；",
        "answer": "x=−0.4",
        "explanation": "(−0.4)³=−0.064，故x=−0.4。",
        "sourcePart": "原题独立摘选（范围以题干快照为准）"
      },
      {
        "id": "jnh-169824-17",
        "sourceUnitId": "math-8a-02",
        "slot": 2,
        "hash": "921cc0c1",
        "reason": "只取第二问，先除8再开立方和移项，基础方程。",
        "rubric": "化为立方等式并开立方得1分；x=9/2得1分。",
        "prompt": "求x：\n（2）8(x-2)³-125=0。",
        "answer": "x=9/2",
        "explanation": "(x−2)³=125/8，x−2=5/2，x=9/2。",
        "sourcePart": "原题独立摘选（范围以题干快照为准）"
      },
      {
        "id": "jnh-168580-变式3-2",
        "sourceUnitId": "math-8a-02",
        "slot": 3,
        "hash": "dab9d4cd",
        "reason": "平方根及立方根反求参数，再求表达式立方根，短综合。",
        "rubric": "2a−3=9求a=6得1分；a−5b+1=−8求b=3得1分；5a−b=27得1分；立方根3得1分。"
      },
      {
        "id": "jnh-168580-典例3",
        "sourceUnitId": "math-8a-02",
        "slot": 3,
        "hash": "efee92ea",
        "reason": "平方根、立方根定义建立二元方程组，解后求两平方根。",
        "rubric": "正确列2a−b=−8及3a+2b=9得1分；解a=−1、b=6得1分；b−10a=16得1分；平方根±4完整得1分。"
      }
    ]
  },
  {
    "unitId": "math-8a-02",
    "nodeId": "real-types",
    "title": "有理数与无理数",
    "profiles": [
      {
        "id": "jnh-152594-8",
        "sourceUnitId": "math-8a-02",
        "slot": 0,
        "hash": "74faf650",
        "reason": "辨认有限、循环及无限不循环小数，√4为有理数，无理数2个。",
        "rubric": "答案全部正确得2分，否则0分；不要求推导，等价表达可接受。"
      },
      {
        "id": "jnh-165361-2",
        "sourceUnitId": "math-8a-02",
        "slot": 0,
        "hash": "351e99c9",
        "reason": "√9=3，指定非循环小数与√5、π/2为三无理数。",
        "rubric": "答案全部正确得2分，否则0分；不要求推导，等价表达可接受。"
      },
      {
        "id": "jnh-165361-10",
        "sourceUnitId": "math-8a-02",
        "slot": 1,
        "hash": "952fe525",
        "reason": "开放填空构造3与4之间的无理数，基本定义与平方估值。",
        "rubric": "填写任一满足3<x<4的无理数得2分，如√10、√11、√12、√13、√14、√15、π；否则0分，不限参考答案。"
      },
      {
        "id": "ms26-10-12-1",
        "sourceUnitId": "math-8b-11",
        "slot": 1,
        "hash": "363cf062",
        "reason": "跨二次根式单元的开放构造题，选x=0即用乘零性质得到有理数；无需有理化。",
        "rubric": "任一使(√3+1)x为有理数的实数x得2分，如0、√3−1；等价的r/(√3+1)且r为有理数也接受，否则0分。"
      },
      {
        "id": "jnh-152594-22",
        "sourceUnitId": "math-8a-02",
        "slot": 2,
        "hash": "a2ec0e44",
        "reason": "按整数、非负实数、无理数三集合分类；无需复杂根式运算。",
        "rubric": "整数①⑧得0.5分；非负①③④⑤⑦⑧得0.5分；无理数②④⑤得1分，各集合必须完整且无多选；原题不要求解释。"
      },
      {
        "id": "jnh-165361-20",
        "sourceUnitId": "math-8a-02",
        "slot": 2,
        "hash": "69cf2ce4",
        "reason": "按正实数、无理数、整数、分数分类，先化简平方根与幂。",
        "rubric": "正实数②④、无理数③④、整数②⑤⑦、分数①⑥，每个集合完全正确得0.5分，共2分；不要求说明。"
      },
      {
        "id": "jnh-154160-21",
        "sourceUnitId": "math-8a-02",
        "slot": 3,
        "hash": "a5353504",
        "reason": "用有理与无理的区别使两系数为0，再保留x的两个根，阅读型提高。",
        "rubric": "说明无理数√5的系数必须为0得1分；求y=3得1分；x²=16且x=±4得1分；x^y=±64得1分。"
      },
      {
        "id": "ms26-01-1-2",
        "sourceUnitId": "math-8b-11",
        "slot": 3,
        "hash": "1083dbab",
        "reason": "跨二次根式单元保留材料1与第（1）问，仿反证法证明√5无理，只需整除和互质知识。",
        "rubric": "假设为互质分数并列n²=5m²得1分；说明n为5倍数得1分；代回说明m为5倍数得1分；与互质矛盾并得无理结论得1分。",
        "prompt": "阅读下列材料：\n材料1：“为什么\\(\\sqrt{2}\\)不是有理数”．\n假设\\(\\sqrt{2}\\)是有理数，那么存在两个互质的正整数m，n，使得\\(\\sqrt{2}=\\frac{n}{m}\\)，\n于是有\\(2m^{2}\\)＝\\(n^{2}\\)．\n∵\\(2m^{2}\\)是偶数，∴\\(n^{2}\\)也是偶数，∴n是偶数．\n设n＝2t（t是正整数），则\\(n^{2}\\)＝\\(4t^{2}\\)，即\\(4t^{2}\\)＝\\(2m^{2}\\)，\n∴\\(2t^{2}\\)＝\\(m^{2}\\)，\n∴m也是偶数，\n∴m，n都是偶数，不互质，与假设矛盾．\n∴假设错误，\n∴\\(\\sqrt{2}\\)不是有理数．\n请解答：\n（1）用类似的方法，请证明\\(\\sqrt{5}\\)是无理数；",
        "answer": "√5是无理数。",
        "explanation": "假设√5=n/m且m、n互质正整数，则n²=5m²。平方被5整除则整数被5整除（可列模5平方余数0、1、4），故n=5k；代回m²=5k²，m也被5整除，与互质矛盾。",
        "sourcePart": "原题独立摘选（范围以题干快照为准）"
      }
    ]
  },
  {
    "unitId": "math-8a-02",
    "nodeId": "real-line",
    "title": "实数与数轴",
    "profiles": [
      {
        "id": "jnh-165361-6",
        "sourceUnitId": "math-8a-02",
        "slot": 0,
        "hash": "cc6510a",
        "reason": "数轴上1<√3<2，定位对应点H。",
        "rubric": "答案全部正确得2分，否则0分；不要求推导，等价表达可接受。"
      },
      {
        "id": "jnh-165361-1",
        "sourceUnitId": "math-8a-02",
        "slot": 0,
        "hash": "18728741",
        "reason": "数轴实数大小顺序，唯一负数−2最小；不涉及分类拓展。",
        "rubric": "答案全部正确得2分，否则0分；不要求推导，等价表达可接受。"
      },
      {
        "id": "jnh-154160-12",
        "sourceUnitId": "math-8a-02",
        "slot": 1,
        "hash": "d86fac5e",
        "reason": "实数大小比较，用正数平方比较和差的符号；无需化简复杂根式。",
        "rubric": "答案全部正确得2分，否则0分；不要求推导，等价表达可接受。"
      },
      {
        "id": "jnh-154160-11",
        "sourceUnitId": "math-8a-02",
        "slot": 1,
        "hash": "441f9e0d",
        "reason": "从数轴读取b<a<0<c后将平方根还原绝对值，去绝对值合并为c−2b。",
        "rubric": "答案全部正确得2分，否则0分；不要求推导，等价表达可接受。"
      },
      {
        "id": "jnh-154167-a9",
        "sourceUnitId": "math-8a-02",
        "slot": 2,
        "hash": "5897e11f",
        "reason": "√2在1右侧，去绝对值后只需立方根与整数运算。",
        "rubric": "判断1−√2<0并写|1−√2|=√2−1得1分；正确计算(−1)^2025=−1、∛(−8)=−2并化简到√2得1分。"
      },
      {
        "id": "jnh-154167-b2",
        "sourceUnitId": "math-8a-02",
        "slot": 2,
        "hash": "f659e235",
        "reason": "先在数轴判断√2<3，再去绝对值，基础实数运算。",
        "rubric": "判断√2−3<0并去绝对值得1分；∛27=3、√25=5，最终√2−5得1分。"
      },
      {
        "id": "jnh-165361-25",
        "sourceUnitId": "math-8a-02",
        "slot": 3,
        "hash": "9e89a3ea",
        "reason": "利用正方形面积构造根号长度，区别点坐标与到原点距离；不调用勾股。",
        "rubric": "第（1）问B数形结合得0.5分；第（2）问长度√2+1、√2−1及坐标√2+1、1−√2全对得1.5分；第（3）问以−2为圆心、面积5正方形边长为半径作弧得1分，正确标出正侧P及必要线段长度得1分。"
      },
      {
        "id": "jnh-168580-12",
        "sourceUnitId": "math-8a-02",
        "slot": 3,
        "hash": "7f6094d0",
        "reason": "前两问将数轴平移所得实数定位到0与1之间，再去两个绝对值；去掉不相关非负性第三问。",
        "rubric": "第（1）问右移加2的式子得1分，m=2−√2得1分；第（2）问0<m<1且正确去两个绝对值得1分，结果2得1分。",
        "prompt": "（25-26七年级下·安徽芜湖·期中）如图，一只蚂蚁从点\\(A\\)沿数轴向右爬行了2个单位长度到达点\\(B\\)，点\\(A\\)表示\\(-\\sqrt { 2 }\\)，设点\\(B\\)所表示的实数为\\(m\\)．\n\n(1)实数\\(m\\)的值是__________；\n(2)化简：\\(\\left | { m+1 } \\right  |+\\left | { m-1 } \\right  |=\\)_________；",
        "answer": "（1）2−√2；（2）2。",
        "explanation": "右移2得m=2−√2；1<√2<2，所以0<m<1，|m+1|+|m−1|=(m+1)+(1−m)=2。",
        "sourcePart": "原题独立摘选（范围以题干快照为准）"
      }
    ]
  },
  {
    "unitId": "math-8a-02",
    "nodeId": "approximate",
    "title": "近似值与精确度",
    "profiles": [
      {
        "id": "jnh-165361-5",
        "sourceUnitId": "math-8a-02",
        "slot": 0,
        "hash": "dd0d534e",
        "reason": "3.5万末位代表1000，识别精确数位。",
        "rubric": "答案全部正确得2分，否则0分；不要求推导，等价表达可接受。"
      },
      {
        "id": "jnh-169824-7",
        "sourceUnitId": "math-8a-02",
        "slot": 0,
        "hash": "69aa2891",
        "reason": "四舍五入至百分位反推半单位区间，1.695可取、1.705不可取。",
        "rubric": "答案全部正确得2分，否则0分；不要求推导，等价表达可接受。"
      },
      {
        "id": "jnh-152594-12",
        "sourceUnitId": "math-8a-02",
        "slot": 1,
        "hash": "3036b614",
        "reason": "π精确到千分位，第四位5进位为3.142。",
        "rubric": "答案全部正确得2分，否则0分；不要求推导，等价表达可接受。"
      },
      {
        "id": "jnh-154160-9",
        "sourceUnitId": "math-8a-02",
        "slot": 1,
        "hash": "a2d09ecb",
        "reason": "21.0975精确到百分位为21.10，必须保留末尾0。",
        "rubric": "填写21.10得2分，否则0分；21.1不能表示所要求的精确位数。"
      },
      {
        "id": "jnh-165361-17",
        "sourceUnitId": "math-8a-02",
        "slot": 2,
        "hash": "4fe09b07",
        "reason": "四组数辨认末位精度，含单位万及末尾0。",
        "rubric": "十分位、万分位、百位、个位每项正确得0.5分，共2分；原题不要求推导。"
      },
      {
        "id": "jnh-168580-6",
        "sourceUnitId": "math-8a-02",
        "slot": 2,
        "hash": "85181cfc",
        "reason": "摘第（1）问，已知平方根近似值按小数点移动，简单近似计算。",
        "rubric": "指出被开方数缩小100倍、根缩小10倍得1分；近似值0.2646得1分。",
        "prompt": "（25-26七年级下·宁夏吴忠·期中）（1）已知\\(\\sqrt { 7 }≈2.646\\)，则\\(\\sqrt { 0.07 }≈\\)_______；",
        "answer": "0.2646",
        "explanation": "0.07=7/100，算术平方根缩小10倍，2.646/10=0.2646。",
        "sourcePart": "原题独立摘选（范围以题干快照为准）"
      },
      {
        "id": "jnh-154160-24",
        "sourceUnitId": "math-8a-02",
        "slot": 3,
        "hash": "74af6f93",
        "reason": "只保留材料二和第（3）问，按原文提供的面积分块方法推算近似值；强调粗略近似不等于四舍五入。",
        "rubric": "画出边长2+x的分块图并标明数据得1分；列4+4x+x²=5得1分；按材料忽略x²求x≈1/4得1分；写√5≈2.25得1分，不可使用等号表示精确值。",
        "prompt": "材料二：我们还可以用以下方法求一个无理数的近似值．\n我们知道面积是2的正方形的边长是\\(\\sqrt { 2 }\\)，易知\\(\\sqrt { 2 }>1\\)，因此可设\\(\\sqrt { 2 }=1+x\\)可画出如图示意图．\n\n解：由图中面积计算，\\(S_{ \\text{正方形} }  =x ^ { 2 } +2\\times 1\\cdot x+1\\)，\n∵\\(S_{ \\text{正方形} }  =2\\)，∴\\(x ^ { 2 } +2\\times 1\\cdot x+1=2\\)．\n∵x是\\(\\sqrt { 2 }\\)的小数部分，小数部分的平方很小，直接省略\\(x ^ { 2 }\\)，\n∴得方程\\(2x+1=2\\)，解得\\(x=0.5\\)，即\\(\\sqrt { 2 }≈1.5\\)．\n(3)利用材料二中的方法，借助面积为5的正方形探究\\(\\sqrt { 5 }\\)的近似值．（画出示意图，标明数据，并写出求解过程）",
        "answer": "按材料方法√5≈2.25。",
        "explanation": "画边长2+x正方形并分为4、2x、2x、x²四块，4+4x+x²=5；按材料忽略x²得x≈1/4，√5≈2.25。这是偏大的粗略近似，不能说是保留两位小数的准确四舍五入。",
        "sourcePart": "原题独立摘选（范围以题干快照为准）"
      },
      {
        "id": "jnh-165361-24",
        "sourceUnitId": "math-8a-02",
        "slot": 3,
        "hash": "7de61dbe",
        "reason": "保留第（3）问给定的近似数，考查立方根数量级、取整区间及正方体表面积的四舍五入。",
        "rubric": "①写缩放关系与区间12、13得1分；②缩放100倍并得12.26得1分；③边长1.226并列6a²得1分，9.02平方米得1分。",
        "prompt": "（3）根据你发现的规律解答：①已知\\(\\sqrt[3]{0.214}\\approx0.5981\\)，\\(\\sqrt[3]{2.14}\\approx1.289\\)，\\(\\sqrt[3]{21.4}\\approx2.776\\)，则\\(\\sqrt[3]{2140}\\)介于哪两个整数之间？②已知\\(\\sqrt[3]{0.001843}\\approx0.1226\\)，则\\(\\sqrt[3]{1843}\\approx\\)______；③用铁皮制作一个封闭的正方体，它的体积是1.843立方米，问需要多大面积的铁皮？（结果精确到0.01平方米）",
        "answer": "①12和13；②约12.26；③约9.02平方米。",
        "explanation": "①∛2140=10∛2.14≈12.89，在12与13之间。②1843=0.001843×10⁶，根扩大100倍，约12.26。③边长≈1.226米，6×1.226²=9.018456平方米，精确到0.01平方米为9.02；使用更准确的边长也得9.02。",
        "sourcePart": "原题独立摘选（范围以题干快照为准）"
      }
    ]
  }
];
