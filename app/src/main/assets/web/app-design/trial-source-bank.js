/* Reviewed source papers; variable counts, original question types, metadata only in help. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(()=>require('./thermal-source-bank.js'),()=>require('./jiangnanhui-source-bank.js'),()=>require('./math-source-bank.js'));else root.GrowingTrialSourceBank=factory(()=>root.GrowingThermalSourceBank,()=>root.GrowingJiangnanhuiSource,()=>root.GrowingMathSourceBank);})(globalThis,(thermal,additional,native)=>{
 'use strict';
 const revision="jiangnanhui-trial-20261130-v1";
 const units={"math-8a-05": ["function-variable", "linear-function", "line-graph", "line-monotone", "line-coefficients", "line-model", "line-system"], "physics-8a-01": ["phy-source", "phy-medium", "phy-echo", "phy-pitch", "phy-loudness", "phy-timbre", "phy-noise", "phy-ultrasound"]};
 const data=[
  {
    "id": "jnh26-159826-1",
    "sourceId": "159826-1",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "line-system",
    "level": "basic",
    "prompt": "如图，已知直线y＝ax+2与直线y＝mx+b的交点的横坐标是﹣2．根据图象有下列四个结论：①a＞0；②b＜0；③方程ax+2＝mx+b的解是x＝﹣2；④不等式ax﹣b＞mx﹣2的解集是x＞﹣2．其中正确的结论个数是（　　）",
    "type": "choice",
    "originalType": "choice",
    "options": [
      "1",
      "2",
      "3",
      "4"
    ],
    "answer": 3,
    "explanation": "图中a>0、b<0。交点横坐标为−2，故方程ax+2=mx+b的解为x=−2。交点右侧ax+2>mx+b，移项即ax−b>mx−2。四项都正确。",
    "source": {
      "title": "2025-2026学年第一学期初二数学第二十一周滚动练习《一次函数》",
      "url": "https://szzx100.cn/Item/159826.aspx",
      "documentId": "159826",
      "questionNumber": "1",
      "page": 1,
      "pages": [
        1
      ],
      "year": 2025,
      "originalQuestionYear": null,
      "note": "原题号：1。"
    },
    "knowledgePoints": [
      "line-system",
      "line-graph"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 2,
    "unitId": "math-8a-05",
    "subject": "math",
    "diagram": "<img src=\"trial-source-assets/ae0c80986f2f705dbfcc.png\" width=\"157.47\" height=\"134.53\" alt=\"题目公式或图形\">",
    "questionImages": [
      "trial-source-assets/ae0c80986f2f705dbfcc.png"
    ],
    "questionImage": "trial-source-assets/ae0c80986f2f705dbfcc.png",
    "signature": "bd29b4b1c47956f25393e4aa810d4e1109e581aef74a9d6b18f0d72e403a6162"
  },
  {
    "id": "jnh26-159826-2",
    "sourceId": "159826-2",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "line-system",
    "level": "basic",
    "prompt": "如图，在同一平面直角坐标坐标系中，一次函数y₁＝kx+b与y₂＝mx+n的图象分别为l₁，l₂，下列结论正确的是（　　）",
    "type": "choice",
    "originalType": "choice",
    "options": [
      "bn＞0",
      "km＜0",
      "y₁＞y₂；",
      "关于x的方程kx+b＝mx+n的解是一个负数。"
    ],
    "answer": 3,
    "explanation": "两直线斜率均正，故km>0；纵截距异号，故bn<0。两直线有交点，y₁与y₂的大小随x变化。交点在y轴左侧，方程的解为负数。",
    "source": {
      "title": "2025-2026学年第一学期初二数学第二十一周滚动练习《一次函数》",
      "url": "https://szzx100.cn/Item/159826.aspx",
      "documentId": "159826",
      "questionNumber": "2",
      "page": 1,
      "pages": [
        1
      ],
      "year": 2025,
      "originalQuestionYear": null,
      "note": "原题号：2。"
    },
    "knowledgePoints": [
      "line-system"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 2,
    "unitId": "math-8a-05",
    "subject": "math",
    "diagram": "<img src=\"trial-source-assets/280b5187df926f49ada7.png\" width=\"141.93\" height=\"140.13\" alt=\"题目公式或图形\">",
    "questionImages": [
      "trial-source-assets/280b5187df926f49ada7.png"
    ],
    "questionImage": "trial-source-assets/280b5187df926f49ada7.png",
    "signature": "5ffe2c4cec486901a1e079f615669d3b06a9d6a2ebadcb513ee9aea055ee514a"
  },
  {
    "id": "jnh26-159826-3",
    "sourceId": "159826-3",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "line-system",
    "level": "basic",
    "prompt": "如图，直线l₁：y＝x+n与直线l₂：y＝kx+m交于点P，下列结论错误的是（　　）",
    "type": "choice",
    "originalType": "choice",
    "options": [
      "k＜0，m＞0",
      "关于x的方程x+n＝kx+m的解为x＝3",
      "关于x的不等式x+n＞kx+m的解集为x＜3",
      "直线l₁上有两点（x₁，y₁），（x₂，y₂），若x₁＜x₂时，则y₁＜y₂"
    ],
    "answer": 2,
    "explanation": "下降直线k<0且纵截距m>0。交点横坐标3，故方程解为3。上升直线在交点右侧较高，x+n>kx+m应为x>3，C错误。",
    "source": {
      "title": "2025-2026学年第一学期初二数学第二十一周滚动练习《一次函数》",
      "url": "https://szzx100.cn/Item/159826.aspx",
      "documentId": "159826",
      "questionNumber": "3",
      "page": 1,
      "pages": [
        1
      ],
      "year": 2025,
      "originalQuestionYear": null,
      "note": "原题号：3。"
    },
    "knowledgePoints": [
      "line-system"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 2,
    "unitId": "math-8a-05",
    "subject": "math",
    "diagram": "<img src=\"trial-source-assets/714410496f611cce0bfc.png\" width=\"155.07\" height=\"115.0\" alt=\"题目公式或图形\">",
    "questionImages": [
      "trial-source-assets/714410496f611cce0bfc.png"
    ],
    "questionImage": "trial-source-assets/714410496f611cce0bfc.png",
    "signature": "9f27a7de13cdd1f4ed827ea4f32d63778849c574ef1e786725c8ae8a3cb6b0a5"
  },
  {
    "id": "jnh26-159826-4",
    "sourceId": "159826-4",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "line-system",
    "level": "basic",
    "prompt": "如图，已知直线y＝ax﹣2与直线y＝mx+b的交点的横坐标为﹣5，根据图象，下列结论中错误的是（　　）",
    "type": "choice",
    "originalType": "choice",
    "options": [
      "a＜0",
      "方程ax﹣2＝mx+b的解是x＝﹣5",
      "b＞0",
      "不等式mx+b≥ax﹣2的解集是x≤﹣5。"
    ],
    "answer": 3,
    "explanation": "两直线交点横坐标−5。图中a<0，b>0；交点右侧mx+b≥ax−2，因此解集x≥−5，D错误。",
    "source": {
      "title": "2025-2026学年第一学期初二数学第二十一周滚动练习《一次函数》",
      "url": "https://szzx100.cn/Item/159826.aspx",
      "documentId": "159826",
      "questionNumber": "4",
      "page": 1,
      "pages": [
        1
      ],
      "year": 2025,
      "originalQuestionYear": null,
      "note": "原题号：4。"
    },
    "knowledgePoints": [
      "line-system"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 2,
    "unitId": "math-8a-05",
    "subject": "math",
    "diagram": "<img src=\"trial-source-assets/0be7c98a0df3b03ab058.png\" width=\"133.4\" height=\"121.0\" alt=\"题目公式或图形\">",
    "questionImages": [
      "trial-source-assets/0be7c98a0df3b03ab058.png"
    ],
    "questionImage": "trial-source-assets/0be7c98a0df3b03ab058.png",
    "signature": "63e1ea74d6736c32d2cc0687d136123f1627745e1455de20d420f3853b1145fe"
  },
  {
    "id": "jnh26-159826-5",
    "sourceId": "159826-5",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "line-graph",
    "level": "improved",
    "prompt": "如图，直线y＝2x+2与直线y＝﹣x+5相交于点A，将直线y＝2x+2绕点A旋转45°后所得直线与x轴的交点坐标为（　　）",
    "type": "choice",
    "originalType": "choice",
    "options": [
      "（﹣8，0）",
      "（3，0）",
      "（﹣11，0），（\\(\\frac{7}{3}\\)，0）",
      "（﹣10，0），（2，0）"
    ],
    "answer": 2,
    "explanation": "联立2x+2=−x+5得A=(1,4)。将原直线方向(1,2)旋转±45°，所得斜率为−3或1/3。两条新直线为y=−3x+7和y=x/3+11/3，分别令y=0，得x=7/3或−11。",
    "source": {
      "title": "2025-2026学年第一学期初二数学第二十一周滚动练习《一次函数》",
      "url": "https://szzx100.cn/Item/159826.aspx",
      "documentId": "159826",
      "questionNumber": "5",
      "page": 1,
      "pages": [
        1
      ],
      "year": 2025,
      "originalQuestionYear": null,
      "note": "原题号：5。旋转/全等综合，非基础图象题。题图按原题关系重新绘制，原图来源水印不进入学生题面。"
    },
    "knowledgePoints": [
      "line-graph",
      "line-coefficients"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 2,
    "unitId": "math-8a-05",
    "subject": "math",
    "diagram": "<img src=\"trial-source-assets/trial-redraw-159826-5.png\" width=\"456\" height=\"300\" alt=\"已核对题目几何图\">",
    "questionImages": [
      "trial-source-assets/trial-redraw-159826-5.png"
    ],
    "questionImage": "trial-source-assets/trial-redraw-159826-5.png",
    "signature": "f91e5aef577599a818aaa75f045f9bebbd9c98594b047b20b067b5a711ab77a9"
  },
  {
    "id": "jnh26-159826-7",
    "sourceId": "159826-7",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "line-monotone",
    "level": "basic",
    "prompt": "直线l₁：y＝kx+b（k，b为常数，k≠0且b＞3）与直线l₂：y＝（m+1）x+m（m为常数，且m≠﹣1）交于点A（1，3）．则下列四个结论：①m＝1；②l₂向左平移2个单位后的表达式为y＝2x+3；③直线l₁中y随着x的增大而减小；④两条直线l₁，l₂分别与y轴交于点B和点C，若△ABC的面积为2，则l₁的表达式为y＝﹣2x+5．正确的结论有（　　）",
    "type": "choice",
    "originalType": "choice",
    "options": [
      "1个",
      "2个",
      "3个",
      "4个"
    ],
    "answer": 2,
    "explanation": "由3=(m+1)+m得m=1，l₂:y=2x+1；左移2得y=2(x+2)+1=2x+5，②错。由3=k+b且b>3得k<0，③对。面积=(b−1)×1/2=2得b=5、k=−2，④对。故①③④正确。",
    "source": {
      "title": "2025-2026学年第一学期初二数学第二十一周滚动练习《一次函数》",
      "url": "https://szzx100.cn/Item/159826.aspx",
      "documentId": "159826",
      "questionNumber": "7",
      "page": 1,
      "pages": [
        1
      ],
      "year": 2025,
      "originalQuestionYear": null,
      "note": "原题号：7。"
    },
    "knowledgePoints": [
      "line-monotone",
      "line-graph",
      "line-coefficients"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 2,
    "unitId": "math-8a-05",
    "subject": "math",
    "signature": "909edf59fd2da7b5f791f581c5e676076d403f352337b906620bc576ee88ae82"
  },
  {
    "id": "jnh26-159826-8",
    "sourceId": "159826-8",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "line-graph",
    "level": "basic",
    "prompt": "将一次函数y＝2x+1的图象向下平移2个单位后，下列对得到的新图象描述正确的是（　　）",
    "type": "choice",
    "originalType": "choice",
    "options": [
      "y随x的增大而减小",
      "图象与直线y＝2x平行",
      "点（﹣1，﹣1）在函数图象上",
      "图象经过第一、二、三象限。"
    ],
    "answer": 1,
    "explanation": "下移2个单位得y=2x−1，与y=2x斜率相同而截距不同，故平行。新图象递增，点(−1,−1)不在图象上，经过第一、三、四象限。",
    "source": {
      "title": "2025-2026学年第一学期初二数学第二十一周滚动练习《一次函数》",
      "url": "https://szzx100.cn/Item/159826.aspx",
      "documentId": "159826",
      "questionNumber": "8",
      "page": 1,
      "pages": [
        1
      ],
      "year": 2025,
      "originalQuestionYear": null,
      "note": "原题号：8。与第10题重复，仅选项顺序/干扰项有区别；保留一题。"
    },
    "knowledgePoints": [
      "line-graph"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 2,
    "unitId": "math-8a-05",
    "subject": "math",
    "signature": "69eb166fe1476446289a3a6f3ee0a0404e7ee32a049a734dab5bc6ece37f9a56"
  },
  {
    "id": "jnh26-159826-9",
    "sourceId": "159826-9",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "line-monotone",
    "level": "basic",
    "prompt": "已知将直线y＝﹣x﹣1向上平移2个单位长度后得到直线y＝kx+b，则下列关于直线y＝kx+b的说法错误的是（　　）",
    "type": "choice",
    "originalType": "choice",
    "options": [
      "经过第一、二、四象限",
      "与x轴交于（1，0）",
      "与y轴交于（0，1）",
      "与直线y＝﹣x平行，y随x的增大而增大。"
    ],
    "answer": 3,
    "explanation": "平移后y=−x+1。斜率为−1，y随x增大而减小；x轴截距和y轴截距均为1，图象经过第一、二、四象限。因此D的后半句错误。",
    "source": {
      "title": "2025-2026学年第一学期初二数学第二十一周滚动练习《一次函数》",
      "url": "https://szzx100.cn/Item/159826.aspx",
      "documentId": "159826",
      "questionNumber": "9",
      "page": 1,
      "pages": [
        1
      ],
      "year": 2025,
      "originalQuestionYear": null,
      "note": "原题号：9。"
    },
    "knowledgePoints": [
      "line-monotone",
      "line-graph"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 2,
    "unitId": "math-8a-05",
    "subject": "math",
    "signature": "d965dc99acfdb7b85de8e89797d221ff69a8383dffdb61c6b55badc4349a2413"
  },
  {
    "id": "jnh26-159826-11",
    "sourceId": "159826-11",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "line-graph",
    "level": "basic",
    "prompt": "如图，P是直线y\\(=\\frac{3}{4}\\)x上一动点，若点A、B的坐标分别为（5，0）、（9，3），则△PAB的面积为 　                 　 ．",
    "type": "fill",
    "originalType": "fill",
    "options": [],
    "answer": "15/2",
    "explanation": "AB的斜率=(3−0)/(9−5)=3/4，故AB与P所在直线平行。AB长5，直线AB:y=3x/4−15/4，与过原点的平行线距离为3。因此面积=5×3/2=15/2。",
    "source": {
      "title": "2025-2026学年第一学期初二数学第二十一周滚动练习《一次函数》",
      "url": "https://szzx100.cn/Item/159826.aspx",
      "documentId": "159826",
      "questionNumber": "11",
      "page": 2,
      "pages": [
        2
      ],
      "year": 2025,
      "originalQuestionYear": null,
      "note": "原题号：11。题图按原题关系重新绘制，原图来源水印不进入学生题面。"
    },
    "knowledgePoints": [
      "line-graph"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 4,
    "unitId": "math-8a-05",
    "subject": "math",
    "diagram": "<img src=\"trial-source-assets/trial-redraw-159826-11.png\" width=\"456\" height=\"300\" alt=\"已核对题目几何图\">",
    "questionImages": [
      "trial-source-assets/trial-redraw-159826-11.png"
    ],
    "questionImage": "trial-source-assets/trial-redraw-159826-11.png",
    "signature": "7ded9f71885f3a176173ede5a02dbe28119a0937ea376d1f779adbcf4b65a42a"
  },
  {
    "id": "jnh26-159826-13",
    "sourceId": "159826-13",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "line-monotone",
    "level": "basic",
    "prompt": "已知A（x₁，y₁），B（x₂，y₂）是直线y＝（m﹣1）x+3上的相异两点，若（x₁﹣x₂）（y₁﹣y₂）＜0，则m的取值范围是 　      　 ．",
    "type": "fill",
    "originalType": "fill",
    "options": [],
    "answer": "m<1",
    "explanation": "y₁−y₂=(m−1)(x₁−x₂)，故乘积=(m−1)(x₁−x₂)²<0。两点不同使平方项为正，因此m−1<0，即m<1。",
    "source": {
      "title": "2025-2026学年第一学期初二数学第二十一周滚动练习《一次函数》",
      "url": "https://szzx100.cn/Item/159826.aspx",
      "documentId": "159826",
      "questionNumber": "13",
      "page": 2,
      "pages": [
        2
      ],
      "year": 2025,
      "originalQuestionYear": null,
      "note": "原题号：13。"
    },
    "knowledgePoints": [
      "line-monotone"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 4,
    "unitId": "math-8a-05",
    "subject": "math",
    "fillRule": {
      "kind": "aliases",
      "values": [
        "m<1",
        "1>m"
      ]
    },
    "signature": "a302e77df66f02b31f9b84e0cc551ddcfec745e68be50714b40d9b673a1a4465"
  },
  {
    "id": "jnh26-159826-14",
    "sourceId": "159826-14",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "line-monotone",
    "level": "basic",
    "prompt": "若一次函数y＝（2﹣m）x+b的图象经过点P（x₁，y₁）和点Q（x₂，y₂），当x₁＜x₂时，y₁＞y₂，则m的取值范围是 　      　 ．",
    "type": "fill",
    "originalType": "fill",
    "options": [],
    "answer": "m>2",
    "explanation": "由x₁<x₂而y₁>y₂可知斜率为负，即2−m<0，所以m>2。截距b不影响增减性。",
    "source": {
      "title": "2025-2026学年第一学期初二数学第二十一周滚动练习《一次函数》",
      "url": "https://szzx100.cn/Item/159826.aspx",
      "documentId": "159826",
      "questionNumber": "14",
      "page": 2,
      "pages": [
        2
      ],
      "year": 2025,
      "originalQuestionYear": null,
      "note": "原题号：14。解析将截距b误抄成−4、P/Q抄为A/B，不影响结论；解析需校正。"
    },
    "knowledgePoints": [
      "line-monotone"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 4,
    "unitId": "math-8a-05",
    "subject": "math",
    "fillRule": {
      "kind": "aliases",
      "values": [
        "m>2",
        "2<m"
      ]
    },
    "signature": "816f604fd29d3a9a11c8e5d461cfd726afb277e5556b5e40e7ba2e9416200dd9"
  },
  {
    "id": "jnh26-159826-15",
    "sourceId": "159826-15",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "line-coefficients",
    "level": "improved",
    "prompt": "如图，点C的坐标是（2，3），A为坐标原点，CB⊥x轴于点B，CD⊥y轴于点D，过点A的直线y＝3x交线段DC于点E，作∠FEA＝∠DEA交线段BC于点F，则点F的坐标为　                  　 ．",
    "type": "fill",
    "originalType": "fill",
    "options": [],
    "answer": "(2,9/4)",
    "explanation": "E=(1,3)。延长EF交x轴于Q，由角平分及全等关系可得QA=QE。设Q=(q,0)，则q²=(q−1)²+9，解得q=5。过E、Q的直线为y=−3x/4+15/4；F在x=2处，故F=(2,9/4)。",
    "source": {
      "title": "2025-2026学年第一学期初二数学第二十一周滚动练习《一次函数》",
      "url": "https://szzx100.cn/Item/159826.aspx",
      "documentId": "159826",
      "questionNumber": "15",
      "page": 2,
      "pages": [
        2
      ],
      "year": 2025,
      "originalQuestionYear": null,
      "note": "原题号：15。全等/角平分线综合，提高题。题图按原题关系重新绘制，原图来源水印不进入学生题面。"
    },
    "knowledgePoints": [
      "line-coefficients"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 4,
    "unitId": "math-8a-05",
    "subject": "math",
    "diagram": "<img src=\"trial-source-assets/trial-redraw-159826-15.png\" width=\"456\" height=\"300\" alt=\"已核对题目几何图\">",
    "questionImages": [
      "trial-source-assets/trial-redraw-159826-15.png"
    ],
    "questionImage": "trial-source-assets/trial-redraw-159826-15.png",
    "signature": "a3f1fd6bf81a966252324290c6fb836982d734378f8c3d40c78a6a87c68da7c7"
  },
  {
    "id": "jnh26-159826-17",
    "sourceId": "159826-17",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "line-system",
    "level": "advanced",
    "prompt": "我们把对角线互相垂直且相等的四边形称为“和谐四边形”如图，在平面直角坐标系xOy中，已知A（0，4），B（4，0）两点，C是线段AB上一点，且\\(AC=\\sqrt{2}\\)，点P（a，b）是直线\\(y=-\\frac{1}{2}x\\)上的动点，若在△OAB内部（不包含边界）始终有一点Q，使得四边形APQC为“和谐四边形”，则a的取值范围是 　                  　 ．",
    "type": "fill",
    "originalType": "fill",
    "options": [],
    "answer": "-3<a<-4/3",
    "explanation": "C=(1,3)。对角线AQ和PC垂直且相等，旋转向量PC可得可能的Q=(3+a/2,3+a)或Q=(−3−a/2,5−a)。后者不能落入△OAB内。前者满足x>0、y>0、x+y<4，化简得a>−3、a<−4/3。因此−3<a<−4/3。",
    "source": {
      "title": "2025-2026学年第一学期初二数学第二十一周滚动练习《一次函数》",
      "url": "https://szzx100.cn/Item/159826.aspx",
      "documentId": "159826",
      "questionNumber": "17",
      "page": 2,
      "pages": [
        2
      ],
      "year": 2025,
      "originalQuestionYear": null,
      "note": "原题号：17。新定义四边形与全等/坐标综合，难题；解析中AG/CG表述有局部笔误，不能逐字照抄。"
    },
    "knowledgePoints": [
      "line-system"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 4,
    "unitId": "math-8a-05",
    "subject": "math",
    "diagram": "<img src=\"trial-source-assets/377d2bd8464acaa443e3.png\" width=\"164.13\" height=\"120.0\" alt=\"题目公式或图形\">",
    "questionImages": [
      "trial-source-assets/377d2bd8464acaa443e3.png"
    ],
    "questionImage": "trial-source-assets/377d2bd8464acaa443e3.png",
    "fillRule": {
      "kind": "aliases",
      "values": [
        "-3<a<-4/3",
        "-4/3>a>-3",
        "a>-3且a<-4/3"
      ]
    },
    "signature": "f51e5eb92eeb7dc0adf1a83a3ebec2475bf1ced79e62be58584b1ee00d16a901"
  },
  {
    "id": "jnh26-159826-20",
    "sourceId": "159826-20",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "line-monotone",
    "level": "improved",
    "prompt": "已知一次函数y＝（2m+4）x+（3﹣m）．\n（1）若y随x的增大而减小，求m的取值范围．\n（2）当m为何值时，函数图象经过原点？\n（3）若函数图象经过第一、二、三象限，求m的取值范围．",
    "type": "solution",
    "originalType": "solution",
    "options": [],
    "answer": "（1）m<−2；（2）m=3；（3）−2<m<3",
    "explanation": "（1）递减要求2m+4<0，得m<−2。（2）经过原点要求3−m=0，得m=3，此时斜率10非零。（3）经过第一、二、三象限要求斜率及纵截距均为正，联立2m+4>0和3−m>0得−2<m<3。",
    "source": {
      "title": "2025-2026学年第一学期初二数学第二十一周滚动练习《一次函数》",
      "url": "https://szzx100.cn/Item/159826.aspx",
      "documentId": "159826",
      "questionNumber": "20",
      "page": 2,
      "pages": [
        2
      ],
      "year": 2025,
      "originalQuestionYear": null,
      "note": "原题号：20。"
    },
    "knowledgePoints": [
      "line-monotone",
      "linear-function",
      "line-graph"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 10,
    "unitId": "math-8a-05",
    "subject": "math",
    "signature": "5dd20e9013e17aabc6be13662afdbc13be20f6373435c537f4ee95b4d8e250c0"
  },
  {
    "id": "jnh26-159826-21",
    "sourceId": "159826-21",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "line-model",
    "level": "improved",
    "prompt": "一辆货车和一辆轿车先后从A地出发沿同一直道去B地．已知A、B两地相距180km，轿车的速度为120km/h，图中OC、DE分别表示货车、轿车离A地的距离s（km）与时间t（h）之间的函数关系．\n（1）货车的速度是 　     　 km/h；\n（2）求两车相遇时离A地的距离；\n（3）在轿车行驶过程中，当t＝　                  　 h时，两车相距20km．",
    "type": "solution",
    "originalType": "solution",
    "options": [],
    "answer": "（1）60km/h；（2）120km；（3）5/3h或7/3h",
    "explanation": "货车3h行180km，速度60km/h，s货=60t。轿车在t=1h出发，s轿=120(t−1)，1≤t≤2.5。相遇时60t=120t−120得t=2、s=120km。相距20km时|60t−(120t−120)|=20，得t=5/3或7/3，均在轿车行驶区间。",
    "source": {
      "title": "2025-2026学年第一学期初二数学第二十一周滚动练习《一次函数》",
      "url": "https://szzx100.cn/Item/159826.aspx",
      "documentId": "159826",
      "questionNumber": "21",
      "page": 3,
      "pages": [
        3
      ],
      "year": 2025,
      "originalQuestionYear": null,
      "note": "原题号：21。题图包含出发延时1h和货车3h抵达，必须保留。"
    },
    "knowledgePoints": [
      "line-model"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 10,
    "unitId": "math-8a-05",
    "subject": "math",
    "diagram": "<img src=\"trial-source-assets/de329e993320e20297f5.png\" width=\"155.07\" height=\"110.2\" alt=\"题目公式或图形\">",
    "questionImages": [
      "trial-source-assets/de329e993320e20297f5.png"
    ],
    "questionImage": "trial-source-assets/de329e993320e20297f5.png",
    "signature": "74e51ce28861cf114f9ddb027ae1025a93414d9890232697191d2641dc3b67e9"
  },
  {
    "id": "jnh26-159826-23",
    "sourceId": "159826-23",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "line-coefficients",
    "level": "improved",
    "prompt": "已知一次函数y＝kx+b的图象经过点A（﹣1，3）和点B（1，﹣1）．\n（1）求此一次函数的表达式；\n（2）若点C（a，2）向右平移3个单位后恰好落在直线AB上，求a的值．",
    "type": "solution",
    "originalType": "solution",
    "options": [],
    "answer": "（1）y=−2x+1；（2）a=−7/2",
    "explanation": "把A、B代入得−k+b=3，k+b=−1，解得k=−2、b=1。C右移后为(a+3,2)，代入2=−2(a+3)+1，得a=−7/2。",
    "source": {
      "title": "2025-2026学年第一学期初二数学第二十一周滚动练习《一次函数》",
      "url": "https://szzx100.cn/Item/159826.aspx",
      "documentId": "159826",
      "questionNumber": "23",
      "page": 3,
      "pages": [
        3
      ],
      "year": 2025,
      "originalQuestionYear": null,
      "note": "原题号：23。"
    },
    "knowledgePoints": [
      "line-coefficients"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 10,
    "unitId": "math-8a-05",
    "subject": "math",
    "signature": "4a4651f375f9a28b034ed7054389c100d6dfb5805b4b20983b5c4c58ad490004"
  },
  {
    "id": "jnh26-159826-24",
    "sourceId": "159826-24",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "line-model",
    "level": "improved",
    "prompt": "某书店在“读书节”之前，图书按标价销售，在“读书节”期间制定了活动计划．\n（1）“读书节”之前小明发现：购买5本A图书和8本B图书共花335元，购买10本A图书比购买6本B图书多花120元，请求出A、B图书的标价；\n（2）“读书节”期间书店计划购进A、B图书共200本，且A图书不少于40本．不多于60本，A、B两种图书进价分别为20元、18元；销售时准备A图书每本降价1.5元，B图书价格不变，那么书店如何进货才能使利润最大，最大是多少？",
    "type": "solution",
    "originalType": "solution",
    "options": [],
    "answer": "（1）A图书27元，B图书25元；（2）A40本、B160本，最大利润1340元",
    "explanation": "设A、B标价为x、y元，列5x+8y=335、10x−6y=120，得x=27、y=25。设购A图书a本，利润w=(27−1.5−20)a+(25−18)(200−a)=1400−1.5a。40≤a≤60，w递减，故a=40时最大，购B160本，利润1340元。",
    "source": {
      "title": "2025-2026学年第一学期初二数学第二十一周滚动练习《一次函数》",
      "url": "https://szzx100.cn/Item/159826.aspx",
      "documentId": "159826",
      "questionNumber": "24",
      "page": 3,
      "pages": [
        3
      ],
      "year": 2025,
      "originalQuestionYear": null,
      "note": "原题号：24。"
    },
    "knowledgePoints": [
      "line-model",
      "line-system",
      "line-monotone"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 10,
    "unitId": "math-8a-05",
    "subject": "math",
    "signature": "8a3190bfe8d5b117e45368c4697a36ae80d8e1679985c143f8a4862e5ab832ff"
  },
  {
    "id": "jnh26-159826-25",
    "sourceId": "159826-25",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "line-graph",
    "level": "improved",
    "prompt": "问题探究：小明根据学习函数的经验，对函数y＝﹣|x|+3的图象与性质进行了探究．\n下面是小明的探究过程，请你解决相关问题：\n（1）如表y与x的几组对应值：\n（1）a＝ 　   　 ；\n（2）如图，在平面直角坐标系中，描出以上表中各对对应值为坐标的点，并根据描出的点，画出该函数的图象：\n①该函数有 　      　 （填“最大值”或“最小值”），并写出这个值为 　   　 ；\n②观察函数y＝﹣|x|+3的图象，写出该图象（除①外）的一条性质．\n③若A（b，﹣7），B（10，﹣7）为该函数图象上不同的两点，则b＝ 　      　 ；",
    "type": "solution",
    "originalType": "solution",
    "options": [],
    "answer": "a=0；最大值3；关于y轴对称，x<0时递增、x>0时递减；b=−10",
    "explanation": "x=3时y=0。图象是顶点(0,3)的倒V形：x≤0时y=x+3，x≥0时y=−x+3；最大值3，关于y轴对称，左侧递增、右侧递减。−|b|+3=−7得b=±10；A与B不同，故b=−10。",
    "source": {
      "title": "2025-2026学年第一学期初二数学第二十一周滚动练习《一次函数》",
      "url": "https://szzx100.cn/Item/159826.aspx",
      "documentId": "159826",
      "questionNumber": "25",
      "page": 3,
      "pages": [
        3,
        4
      ],
      "year": 2025,
      "originalQuestionYear": null,
      "note": "原题号：25。绝对值分段函数探究；不是全定义域一次函数，可作综合拓展，不能当线性函数基本概念例。"
    },
    "knowledgePoints": [
      "line-graph"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 10,
    "unitId": "math-8a-05",
    "subject": "math",
    "diagram": "<img src=\"trial-source-assets/trial-table-4cf70c85bb967aaa.png\" width=\"746\" height=\"106\" alt=\"题目数据表\"><img src=\"trial-source-assets/0b05fdbc5bb8d22b4e8e.png\" width=\"200.67\" height=\"202.33\" alt=\"题目公式或图形\">",
    "questionImages": [
      "trial-source-assets/trial-table-4cf70c85bb967aaa.png",
      "trial-source-assets/0b05fdbc5bb8d22b4e8e.png"
    ],
    "questionImage": "trial-source-assets/trial-table-4cf70c85bb967aaa.png",
    "signature": "747b919c6963753168636df286616d1c9703dfb75391efb8c4e05545f12a57cc"
  },
  {
    "id": "jnh26-159826-26",
    "sourceId": "159826-26",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "line-coefficients",
    "level": "advanced",
    "prompt": "如图1，在平面直角坐标系xOy中，O为坐标原点，直线AB：y＝kx+3与直线AC：y＝﹣2x+b交于点A（2，n），与x轴分别交于点B（﹣6，0）和点C．点D为线段BC上一动点，将△ABD沿直线AD翻折得到△ADE，线段AE交x轴于点F．\n（1）填空：k＝　                　 ；n＝　   　 ；b＝　   　 ；\n（2）求△ABC的面积；\n（3）当点E落在y轴上时，求点E的坐标；\n（4）若△DEF为直角三角形，求点D的坐标．",
    "type": "solution",
    "originalType": "solution",
    "options": [],
    "answer": "k=1/2，n=4，b=8；面积20；E=(0,4−2√19)；D=(−2,0)或(4−2√5,0)",
    "explanation": "由B=(−6,0)得−6k+3=0，k=1/2；A的纵坐标n=4，再得b=8，C=(4,0)。BC=10、高4，面积20。折叠使AE=AB=4√5，E在y轴且线段AE与x轴相交，故E在负半轴；(yE−4)²+2²=80，取yE=4−2√19。若∠EDF=90°，折叠角关系给AD与x轴夹角45°，D=(−2,0)；若∠DFE=90°，F=(2,0)，设DE=m，则BD=DE=m、DF=8−m、EF=4√5−4，勾股得m=2√5−2，故xD=m−6=4−2√5。∠DEF不能为直角。",
    "source": {
      "title": "2025-2026学年第一学期初二数学第二十一周滚动练习《一次函数》",
      "url": "https://szzx100.cn/Item/159826.aspx",
      "documentId": "159826",
      "questionNumber": "26",
      "page": 4,
      "pages": [
        4
      ],
      "year": 2025,
      "originalQuestionYear": null,
      "note": "原题号：26。折叠/直角三角形分类综合；需保留AE线段与x轴相交约束，否则E另支易误增。"
    },
    "knowledgePoints": [
      "line-coefficients"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 10,
    "unitId": "math-8a-05",
    "subject": "math",
    "diagram": "<img src=\"trial-source-assets/8213c6f688c6baf34b67.png\" width=\"480.73\" height=\"191.6\" alt=\"题目公式或图形\">",
    "questionImages": [
      "trial-source-assets/8213c6f688c6baf34b67.png"
    ],
    "questionImage": "trial-source-assets/8213c6f688c6baf34b67.png",
    "signature": "21718e90850eaa8a548bf700ceb5f216b05291d05e91164bd1b5da65bbc0038b"
  },
  {
    "id": "jnh26-159826-27",
    "sourceId": "159826-27",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "line-system",
    "level": "advanced",
    "prompt": "如图，在平面直角坐标系中，直线y＝x+2与x轴、y轴分别交A、B两点，与直线y\\(=-\\frac{1}{2}x+b\\)相交于点C（2，m）．\n（1）求m和b的值；\n（2）若直线\\(y=-\\frac{1}{2}x+b\\)与x轴相交于点D，动点P从点D开始，以每秒1个单位的速度向x轴负方向运动，设点P的运动时间为t秒．\n①若点P在线段DA上，且△ACP的面积为10，求t的值；\n②是否存在t的值，使△ACP为等腰三角形？若存在，求出t的值；若不存在，请说明理由．",
    "type": "solution",
    "originalType": "solution",
    "options": [],
    "answer": "m=4，b=5；t=7；等腰条件t=4、8、12−4√2、12+4√2",
    "explanation": "A=(−2,0)，C=(2,4)，故m=4、b=5，D=(10,0)。在线段DA上时AP=12−t，高4，面积2(12−t)=10得t=7。等腰分三类：AC=CP给P横坐标6（另一个−2使P=A退化），得t=4；AC=AP给|12−t|=4√2，得t=12±4√2；AP=CP列(12−t)²=(8−t)²+16，得t=8。",
    "source": {
      "title": "2025-2026学年第一学期初二数学第二十一周滚动练习《一次函数》",
      "url": "https://szzx100.cn/Item/159826.aspx",
      "documentId": "159826",
      "questionNumber": "27",
      "page": 4,
      "pages": [
        4
      ],
      "year": 2025,
      "originalQuestionYear": null,
      "note": "原题号：27。一次函数+等腰分类综合，非基础题。题图按原题关系重新绘制，原图来源水印不进入学生题面。"
    },
    "knowledgePoints": [
      "line-system"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 10,
    "unitId": "math-8a-05",
    "subject": "math",
    "diagram": "<img src=\"trial-source-assets/trial-redraw-159826-27.png\" width=\"456\" height=\"300\" alt=\"已核对题目几何图\">",
    "questionImages": [
      "trial-source-assets/trial-redraw-159826-27.png"
    ],
    "questionImage": "trial-source-assets/trial-redraw-159826-27.png",
    "signature": "3ca6dfcdf1ee9cbf3df50cfcc8ce8ff1652a2fa12c2a03ec2b2e35217184e010"
  },
  {
    "id": "jnh26-159234-a1",
    "sourceId": "159234-a1",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "line-coefficients",
    "level": "basic",
    "prompt": "已知点A（1，5），B（3，﹣1），点M在x轴上，当AM﹣BM最大时，点M的坐标为　                  　 ．",
    "type": "fill",
    "originalType": "fill",
    "options": [],
    "answer": "(7/2,0)",
    "explanation": "将B关于x轴反射为B′=(3,1)，BM=B′M。三角形两边差不超过第三边，AM−B′M≤AB′，当A、B′、M依次共线时取等号。AB′为y=−2x+7，与x轴交于(7/2,0)。",
    "source": {
      "title": "2025年八上数学第19周《一次函数综合》",
      "url": "https://szzx100.cn/Item/159234.aspx",
      "documentId": "159234",
      "questionNumber": "首组1",
      "page": 1,
      "pages": [
        1
      ],
      "year": 2025,
      "originalQuestionYear": 2022,
      "note": "原题号：首组1。原题标注年份2022；按用户最新要求不设年份门槛。"
    },
    "knowledgePoints": [
      "line-coefficients"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 4,
    "unitId": "math-8a-05",
    "subject": "math",
    "signature": "f0a57859fa19bbe230ee7cebbb0641c20c133f23438a515b009b04804e3dc4b2"
  },
  {
    "id": "jnh26-159234-a2",
    "sourceId": "159234-a2",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "line-graph",
    "level": "basic",
    "prompt": "在平面直角坐标系中，已知A、B、C、D四点的坐标依次为（0，0）、（6，0）、（8，6）、（2，6），若一次函数y＝m（x﹣6）的图象将四边形ABCD的面积分成1：3两部分，则m的值为 　                  　 ．",
    "type": "fill",
    "originalType": "fill",
    "options": [],
    "answer": "-3/5或-6",
    "explanation": "ABCD为平行四边形，总面积36。过B的直线切出面积9的小三角形时，分别过AD中点M=(1,3)或CD中点N=(5,6)。代入y=m(x−6)得m=−3/5或−6。",
    "source": {
      "title": "2025年八上数学第19周《一次函数综合》",
      "url": "https://szzx100.cn/Item/159234.aspx",
      "documentId": "159234",
      "questionNumber": "首组2",
      "page": 1,
      "pages": [
        1
      ],
      "year": 2025,
      "originalQuestionYear": 2024,
      "note": "原题号：首组2。原题标注年份2024；按用户最新要求不设年份门槛。"
    },
    "knowledgePoints": [
      "line-graph"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 4,
    "unitId": "math-8a-05",
    "subject": "math",
    "fillRule": {
      "kind": "number-set",
      "values": [
        -0.6,
        -6
      ]
    },
    "signature": "cbcbb74c9371c89a2f4652bd7d8cd84abd70b13f263e99518d9a75ecff3c19fc"
  },
  {
    "id": "jnh26-159234-a3",
    "sourceId": "159234-a3",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "line-monotone",
    "level": "basic",
    "prompt": "已知﹣2＜k＜1时，代数式kx+2k+1的值恒大于0，则x的取值范围为　                  　 ．",
    "type": "fill",
    "originalType": "fill",
    "options": [],
    "answer": "-3≤x≤-3/2",
    "explanation": "写成(x+2)k+1。k在开区间(−2,1)变化，要内部恒正，两端极限须非负：−2x−3≥0且x+3≥0，得−3≤x≤−3/2。端点x=−3时为1−k>0；x=−3/2时为1+k/2>0，故两端均可取。",
    "source": {
      "title": "2025年八上数学第19周《一次函数综合》",
      "url": "https://szzx100.cn/Item/159234.aspx",
      "documentId": "159234",
      "questionNumber": "首组3",
      "page": 1,
      "pages": [
        1
      ],
      "year": 2025,
      "originalQuestionYear": 2025,
      "note": "原题号：首组3。原答案−3<x<−3/2错误；k不取−2、1，x=−3时1−k>0，x=−3/2时1+k/2>0，端点应包含。原题标注年份2025；按用户最新要求不设年份门槛。本题参考答案已按独立验算纠正，题干未改（首组10仅去除明显多余竖线排版字符）。"
    },
    "knowledgePoints": [
      "line-monotone"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 4,
    "unitId": "math-8a-05",
    "subject": "math",
    "fillRule": {
      "kind": "aliases",
      "values": [
        "-3≤x≤-3/2",
        "-3≤x≤-1.5",
        "-3/2≥x≥-3",
        "x≥-3且x≤-3/2"
      ]
    },
    "signature": "02b2d3d778989e237c38230cff5c159068303ef0eca87fc5d00b4f64badec460"
  },
  {
    "id": "jnh26-159234-a4",
    "sourceId": "159234-a4",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "line-graph",
    "level": "improved",
    "prompt": "对于给定实数a，记M（a）是三数a，6﹣a，2a+4中最小的数，则M（a）的最大值是　   　 ．",
    "type": "fill",
    "originalType": "fill",
    "options": [],
    "answer": "3",
    "explanation": "M(a)≤min(a,6−a)≤3。a=3时，三数为3、3、10，最小数恰为3，所以上界可以达到，最大值3。",
    "source": {
      "title": "2025年八上数学第19周《一次函数综合》",
      "url": "https://szzx100.cn/Item/159234.aspx",
      "documentId": "159234",
      "questionNumber": "首组4",
      "page": 1,
      "pages": [
        1
      ],
      "year": 2025,
      "originalQuestionYear": 2025,
      "note": "原题号：首组4。原题标注年份2025；按用户最新要求不设年份门槛。"
    },
    "knowledgePoints": [
      "line-graph"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 4,
    "unitId": "math-8a-05",
    "subject": "math",
    "signature": "3a425c019b8e633c3e736ff1711075c7f9906463766318b6437f9fc5cc9a3c31"
  },
  {
    "id": "jnh26-159234-a5",
    "sourceId": "159234-a5",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "line-model",
    "level": "basic",
    "prompt": "一辆快车和一辆慢车将一批物资从甲地运往乙地，其中快车送达后立即沿原路返回，且往返速度的大小不变，两车离甲地的距离y（单位：km）与慢车行驶时间t（单位：h）的函数关系如图，则两车先后两次相遇的间隔时间是（　　）",
    "type": "choice",
    "originalType": "choice",
    "options": [
      "\\(\\frac{5}{3}\\)h",
      "\\(\\frac{3}{2}\\)h",
      "\\(\\frac{7}{5}\\)h",
      "\\(\\frac{4}{3}\\)h"
    ],
    "answer": 1,
    "explanation": "由图慢车速度为a/6，快车在t=2出发，单程2h，速度a/2。去程相遇满足at/6=a(t−2)/2，t=3；返程满足at/6=a(6−t)/2，t=4.5。间隔1.5h。",
    "source": {
      "title": "2025年八上数学第19周《一次函数综合》",
      "url": "https://szzx100.cn/Item/159234.aspx",
      "documentId": "159234",
      "questionNumber": "首组5",
      "page": 1,
      "pages": [
        1
      ],
      "year": 2025,
      "originalQuestionYear": 2021,
      "note": "原题号：首组5。原题标注年份2021；按用户最新要求不设年份门槛。"
    },
    "knowledgePoints": [
      "line-model"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 2,
    "unitId": "math-8a-05",
    "subject": "math",
    "diagram": "<img src=\"trial-source-assets/9c46d1db1629404cb50a.png\" width=\"181.53\" height=\"143.0\" alt=\"题目公式或图形\">",
    "questionImages": [
      "trial-source-assets/9c46d1db1629404cb50a.png"
    ],
    "questionImage": "trial-source-assets/9c46d1db1629404cb50a.png",
    "signature": "c19c7378b27f62ce8eb429937dbcaf9817c1122373b86f3a6dc10081a328a367"
  },
  {
    "id": "jnh26-159234-a6",
    "sourceId": "159234-a6",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "line-coefficients",
    "level": "basic",
    "prompt": "如图，在平面直角坐标系中，线段AB的端点为A（1，0），B（5，8）．\n（1）直线AB的函数表达式为 　         　 ；\n（2）某同学设计了一个动画：在函数y＝﹣2x+b中，输入b（b＞0）的值，得到直线CD，其中点C在x轴上，点D在y轴上，当直线CD与线段AB有交点时，直线CD就会发红光，则此时输入的b的取值范围是 　         　 ．",
    "type": "fill",
    "originalType": "fill",
    "options": [],
    "answer": "y=2x-2；2≤b≤18",
    "explanation": "由A、B得斜率(8−0)/(5−1)=2，截距−2，所以y=2x−2。另一条直线经过线段上的点时b=y+2x=4x−2，1≤x≤5，故2≤b≤18。",
    "source": {
      "title": "2025年八上数学第19周《一次函数综合》",
      "url": "https://szzx100.cn/Item/159234.aspx",
      "documentId": "159234",
      "questionNumber": "首组6",
      "page": 1,
      "pages": [
        1
      ],
      "year": 2025,
      "originalQuestionYear": 2025,
      "note": "原题号：首组6。原题标注年份2025；按用户最新要求不设年份门槛。"
    },
    "knowledgePoints": [
      "line-coefficients"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 4,
    "unitId": "math-8a-05",
    "subject": "math",
    "diagram": "<img src=\"trial-source-assets/40e97f2188a58548c633.png\" width=\"113.38\" height=\"108.93\" alt=\"题目公式或图形\">",
    "questionImages": [
      "trial-source-assets/40e97f2188a58548c633.png"
    ],
    "questionImage": "trial-source-assets/40e97f2188a58548c633.png",
    "fillRule": {
      "kind": "aliases",
      "values": [
        "y=2x-2；2≤b≤18",
        "y=2x-2;2≤b≤18",
        "y=2x-2，2≤b≤18",
        "y=2x-2,2≤b≤18",
        "y=2x-2、2≤b≤18",
        "y=2x-2 2≤b≤18",
        "y=2x-2；18≥b≥2",
        "y=2x-2;18≥b≥2",
        "y=2x-2，18≥b≥2",
        "y=2x-2,18≥b≥2",
        "y=2x-2、18≥b≥2",
        "y=2x-2 18≥b≥2",
        "2x-2；2≤b≤18",
        "2x-2;2≤b≤18",
        "2x-2，2≤b≤18",
        "2x-2,2≤b≤18",
        "2x-2、2≤b≤18",
        "2x-2 2≤b≤18",
        "2x-2；18≥b≥2",
        "2x-2;18≥b≥2",
        "2x-2，18≥b≥2",
        "2x-2,18≥b≥2",
        "2x-2、18≥b≥2",
        "2x-2 18≥b≥2"
      ]
    },
    "signature": "f6169b1fd643f08b2fafdfd5d7f8d51152f22af4dd16177f6e00306d8f44501a"
  },
  {
    "id": "jnh26-159234-a8",
    "sourceId": "159234-a8",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "line-coefficients",
    "level": "improved",
    "prompt": "小亮在学习了《光的反射定律》后，知道入射光线经过反射后形成反射光线．如图1，ON是法线，垂直于反射面，其中入射角等于反射角，入射光线上一点P关于反射面的对称点P′在反射光线的反向延长线上．同时，他还发现可以用一次函数的图象来刻画光线的反射．如图2，一束光线从点A（﹣2，5）出发，经过y轴上的点B（0，1）反射后经过点C（m，n），请用两种不同的方法求2m﹣n的值．",
    "type": "solution",
    "originalType": "solution",
    "options": [],
    "answer": "2m−n=−1",
    "explanation": "方法一：将入射光线上的A关于y轴反射为A′=(2,5)，A′、B与反射光线共线，直线A′B为y=2x+1，因此n=2m+1，2m−n=−1。方法二：利用反射角等于入射角，反射直线斜率与入射直线y=−2x+1的斜率相反，且均过B，故仍得y=2x+1，结论相同。",
    "source": {
      "title": "2025年八上数学第19周《一次函数综合》",
      "url": "https://szzx100.cn/Item/159234.aspx",
      "documentId": "159234",
      "questionNumber": "首组8",
      "page": 1,
      "pages": [
        1
      ],
      "year": 2025,
      "originalQuestionYear": 2025,
      "note": "原题号：首组8。解析方法一中间行误写y=2x−1，随后用y=2x+1得正确结论；需修解析笔误。原题标注年份2025；按用户最新要求不设年份门槛。"
    },
    "knowledgePoints": [
      "line-coefficients"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 10,
    "unitId": "math-8a-05",
    "subject": "math",
    "diagram": "<img src=\"trial-source-assets/f5d05924de4645af2268.png\" width=\"271.62\" height=\"180.0\" alt=\"题目公式或图形\">",
    "questionImages": [
      "trial-source-assets/f5d05924de4645af2268.png"
    ],
    "questionImage": "trial-source-assets/f5d05924de4645af2268.png",
    "signature": "73de9d72fc4dbbb667bcfeaef9ba1ec8baea2730dad548fc754d2308c2f3b654"
  },
  {
    "id": "jnh26-159234-a9",
    "sourceId": "159234-a9",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "line-model",
    "level": "improved",
    "prompt": "某快递公司为提高效率，计划购买A、B两种型号的机器人来搬运货物，已知每台A型机器人比每台B型机器人每天多搬运25吨，并且3台A型机器人和2台B型机器人每天共搬运货物450吨．\n（1）求每台A型机器人和每台B型机器人每天分别搬运货物多少吨？\n（2）每台A型机器人售价3万元，每台B型机器人售价2.5万元，该公司计划采购A、B两种型号的机器人共20台，同时厂家要求A型机器人购买量不得少于10台．请报据以上要求，求出A、B两种机器人分别采购多少台时，所需费用最低？最低费用是多少？",
    "type": "solution",
    "originalType": "solution",
    "options": [],
    "answer": "（1）A每天100吨，B每天75吨；（2）各10台，最低55万元",
    "explanation": "设每天每台A、B搬运x、y吨，x−y=25、3x+2y=450，得x=100、y=75。设买A型a台，则B为20−a台，费用w=3a+2.5(20−a)=50+0.5a万元。a≥10且a≤20，w递增，a=10最省，费用55万元。",
    "source": {
      "title": "2025年八上数学第19周《一次函数综合》",
      "url": "https://szzx100.cn/Item/159234.aspx",
      "documentId": "159234",
      "questionNumber": "首组9",
      "page": 2,
      "pages": [
        2
      ],
      "year": 2025,
      "originalQuestionYear": 2025,
      "note": "原题号：首组9。原题标注年份2025；按用户最新要求不设年份门槛。"
    },
    "knowledgePoints": [
      "line-model"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 10,
    "unitId": "math-8a-05",
    "subject": "math",
    "signature": "fa64d675c14cf1b12b01281cafa158f6fe235eecfa0b310ab483657a3cca5f9e"
  },
  {
    "id": "jnh26-159234-a10",
    "sourceId": "159234-a10",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "line-graph",
    "level": "advanced",
    "prompt": "学习“一次函数”时，我们从“数”和“形”两方面研究一次函数的性质，请运用积累的经验和方法，对函数y＝﹣2|x﹣1|+3的图象与性质进行探究，并解决相关问题：\n【初步感知】\n（1）补全表格中横线部分的数据，并在图1所给的坐标系中画出函数y＝﹣2|x﹣1|+3的图象．\n【探究性质】（2）观察函数y＝﹣2|x﹣1|+3的图象，判断下列关于该函数性质的命题：\n①当x≥1时，y的值随x的值增大而减小；②当y＝0时，\\(x=\\frac{5}{2}\\)；③该函数存在最小值，最小值为3；④该函数图象是轴对称图形．\n其中正确的是　     　 ．（请写出所有正确命题的序号）\n（3）当﹣3≤x＜10时，求y的取值范围．\n【类比应用】（4）在平面内构造△DEF，其中点D（﹣1，2），E（2，﹣2），F（4，4），当函数y＝﹣2|x﹣1|+m 的图象与△DEF的边有2个公共点时请直接写出m的取值范围．",
    "type": "solution",
    "originalType": "solution",
    "options": [],
    "answer": "（1）1、−1；（2）①④；（3）−15<y≤3；（4）−2/3<m<14/5或6<m<10",
    "explanation": "（1）x=0、3时分别为1、−1；图象顶点(1,3)，左支y=2x+1、右支y=−2x+5。（2）①④正确；零点为−1/2及5/2，最大值为3。（3）x∈[−3,10)，最大值3；当x趋近10时y趋近−15但不能取到，故−15<y≤3。（4）DE:y=−4x/3+2/3，DF:y=2x/5+12/5，EF:y=3x−8。倒V顶点经过DE、DF时m分别为−2/3、14/5；左支经过D时m=6，右支经过F时m=10。逐段数与三边的不同交点：在(−2/3,14/5)及(6,10)内各为2个；边界有1个或3个，故端点不取。",
    "source": {
      "title": "2025年八上数学第19周《一次函数综合》",
      "url": "https://szzx100.cn/Item/159234.aspx",
      "documentId": "159234",
      "questionNumber": "首组10",
      "page": 2,
      "pages": [
        2
      ],
      "year": 2025,
      "originalQuestionYear": 2025,
      "note": "原题号：首组10。原(3)−15≤y≤3错误：x=10不取；原(4)解析混入正文未问“过(2,5)直线无交点”子题，须剔除；绝对值分段/三角形相交属拓展。原题标注年份2025；按用户最新要求不设年份门槛。本题参考答案已按独立验算纠正，题干未改（首组10仅去除明显多余竖线排版字符）。"
    },
    "knowledgePoints": [
      "line-graph"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 10,
    "unitId": "math-8a-05",
    "subject": "math",
    "diagram": "<img src=\"trial-source-assets/trial-table-b4ecabda38e74929.png\" width=\"498\" height=\"106\" alt=\"题目数据表\"><img src=\"trial-source-assets/b60407059ab3a3cbbb59.png\" width=\"457.41\" height=\"232.84\" alt=\"题目公式或图形\">",
    "questionImages": [
      "trial-source-assets/trial-table-b4ecabda38e74929.png",
      "trial-source-assets/b60407059ab3a3cbbb59.png"
    ],
    "questionImage": "trial-source-assets/trial-table-b4ecabda38e74929.png",
    "signature": "a77d0a9660de4e20e868b366fc376c361e9cfa3ccc17a3e90567767c6fb07733"
  },
  {
    "id": "jnh26-159234-b1",
    "sourceId": "159234-b1",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "line-model",
    "level": "improved",
    "prompt": "小明和爸爸从家沿同一直道骑车去公园．爸爸先出发，一段时间后小明再出发，设爸爸骑行的时间为x（h），两人离家的距离y（km）与x的关系如图①所示，两人之间的距离s与x的关系如图②所示．\n请结合图象信息，解答下列问题：\n（1）爸爸的速度为 　     　 km/h，小明的速度为 　     　 km/h；\n（2）直接写出点P的坐标，并解释该坐标的实际意义；\n（3）爸爸出发多长时间后，两人相距3.5km？",
    "type": "solution",
    "originalType": "solution",
    "options": [],
    "answer": "12km/h、18km/h；P=(1.75,6)；4/3h或47/24h",
    "explanation": "爸爸速度3/0.25=12km/h，全程12×2.25=27km；小明速度27/(1.75−0.25)=18km/h。P横坐标1.75，纵坐标27−12×1.75=6，即爸爸出发1.75h后小明到终点，两人相距6km。途中小明领先3.5km时18(t−0.25)−12t=3.5，得t=4/3；小明到终点后27−12t=3.5，得t=47/24。",
    "source": {
      "title": "2025年八上数学第19周《一次函数综合》",
      "url": "https://szzx100.cn/Item/159234.aspx",
      "documentId": "159234",
      "questionNumber": "典型例题1（答案12）",
      "page": 3,
      "pages": [
        3
      ],
      "year": 2025,
      "originalQuestionYear": 2024,
      "note": "原题号：典型例题1（答案12）。解析说“小明1.75h到达”应明确爸爸出发后1.75h，小明骑行1.5h。原题标注年份2024；按用户最新要求不设年份门槛。"
    },
    "knowledgePoints": [
      "line-model"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 10,
    "unitId": "math-8a-05",
    "subject": "math",
    "diagram": "<img src=\"trial-source-assets/cb057c5301a90fad2797.png\" width=\"357.11\" height=\"123.52\" alt=\"题目公式或图形\">",
    "questionImages": [
      "trial-source-assets/cb057c5301a90fad2797.png"
    ],
    "questionImage": "trial-source-assets/cb057c5301a90fad2797.png",
    "signature": "5ebdfc9aec6b241400cf89caff4641ab9ac4551d455127c5fab0e426d71695af"
  },
  {
    "id": "jnh26-159234-b2",
    "sourceId": "159234-b2",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "line-model",
    "level": "improved",
    "prompt": "如图①，一辆货车从南京出发匀速驶往上海，途经苏州；同时，一列轿车从苏州出发匀速驶往南京，到达南京后停留1小时，然后原速返回苏州，两车同时到达目的地．设货车行驶xh时，货车与苏州的距离为y₁km，轿车与苏州的距离为y₂km，y₁，y₂与x的函数图象如图②所示．\n（1）货车的速度是 　     　 km/h，轿车的速度是 　      　 km/h；\n（2）通过计算，分别解释点G，H的实际意义；\n（3）设轿车、货车的距离为skm，在图③中画出s与x的函数图象（标明必要的数据）．",
    "type": "solution",
    "originalType": "solution",
    "options": [],
    "answer": "70km/h、105km/h；G=(1.2,126)，H=(4.2,84)；距离图象见解析",
    "explanation": "货车速度210/3=70km/h，轿车速度420/(5−1)=105km/h。G由210−70x=105x得(1.2,126)，是两车在苏州同侧相遇；H由70x−210=525−105x得(4.2,84)，只表示距苏州均84km，二车在两侧并未相遇。两车间距离s的折线依次连(0,210)、(1.2,0)、(2,140)、(3,210)、(5,140)：s=210−175x（0≤x≤1.2）、175x−210（1.2≤x≤2）、70x（2≤x≤3）、315−35x（3≤x≤5）。",
    "source": {
      "title": "2025年八上数学第19周《一次函数综合》",
      "url": "https://szzx100.cn/Item/159234.aspx",
      "documentId": "159234",
      "questionNumber": "典型例题2（答案13）",
      "page": 3,
      "pages": [
        3
      ],
      "year": 2025,
      "originalQuestionYear": 2023,
      "note": "原题号：典型例题2（答案13）。两车分处苏州两侧时不能把距离苏州相同当作相遇；需保留图③答案折线。原题标注年份2023；按用户最新要求不设年份门槛。"
    },
    "knowledgePoints": [
      "line-model"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 10,
    "unitId": "math-8a-05",
    "subject": "math",
    "diagram": "<img src=\"trial-source-assets/87d0bd2e914e68d55058.png\" width=\"408.0\" height=\"245.23\" alt=\"题目公式或图形\">",
    "questionImages": [
      "trial-source-assets/87d0bd2e914e68d55058.png"
    ],
    "questionImage": "trial-source-assets/87d0bd2e914e68d55058.png",
    "signature": "2e11a68d80b9381ac5e4797eed6f2c78bf9cede9050b9810b07b5d9474fdf73a"
  },
  {
    "id": "jnh26-159234-b3",
    "sourceId": "159234-b3",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "line-model",
    "level": "improved",
    "prompt": "小明从家出发，沿一条直道跑步，经过一段时间原路返回，刚好在第16min回到家中．设小明出发第tmin时的速度为vm/min，离家的距离为sm，v与t之间的函数关系如图所示（图中的空心圈表示不包含这一点）．\n（1）小明出发第2min时离家的距离为　      　 m；\n（2）当2＜t≤5时，求s与t之间的函数表达式；\n（3）画出s与t之间的函数图象．",
    "type": "solution",
    "originalType": "solution",
    "options": [],
    "answer": "200m；s=160t−120（2<t≤5）；完整分段图象见解析",
    "explanation": "前2min路程100×2=200m；2<t≤5时s=200+160(t−2)=160t−120。全程路程200+480+80×11=1560m，折返时距家780m，发生在t=5+(780−680)/80=6.25min。s依次为100t（0≤t≤2）、160t−120（2<t≤5）、80t+280（5<t≤6.25）、1280−80t（6.25<t≤16）。图象顺次连(0,0)、(2,200)、(5,680)、(6.25,780)、(16,0)。",
    "source": {
      "title": "2025年八上数学第19周《一次函数综合》",
      "url": "https://szzx100.cn/Item/159234.aspx",
      "documentId": "159234",
      "questionNumber": "典型例题3（正文题号缺失，答案14）",
      "page": 3,
      "pages": [
        3
      ],
      "year": 2025,
      "originalQuestionYear": 2025,
      "note": "原题号：典型例题3（正文题号缺失，答案14）。正文漏题号，可用本地稳定ID和原页定位，不冒称原有编号。原题标注年份2025；按用户最新要求不设年份门槛。"
    },
    "knowledgePoints": [
      "line-model"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 10,
    "unitId": "math-8a-05",
    "subject": "math",
    "diagram": "<img src=\"trial-source-assets/d5014259a16e7fa87f7f.png\" width=\"227.76\" height=\"121.83\" alt=\"题目公式或图形\">",
    "questionImages": [
      "trial-source-assets/d5014259a16e7fa87f7f.png"
    ],
    "questionImage": "trial-source-assets/d5014259a16e7fa87f7f.png",
    "signature": "f16dccb81c38166d30ee2cede79ed113204c4431b9ce7d0ec836d82ea119bad7"
  },
  {
    "id": "jnh26-159234-b4",
    "sourceId": "159234-b4",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "line-coefficients",
    "level": "improved",
    "prompt": "如图，直线l₁：y＝x﹣4与x轴交于点A，与y轴交于点B，直线l₂：y＝kx+b与x轴交于点C（1，0），与y轴交于点D（0，2），直线l₁，l₂交于点E．\n（1）求直线l₂的函数表达式；\n（2）试说明CD＝CE．\n（3）若P为直线l₁上一点，当∠POB＝∠BDE时，求点P的坐标．",
    "type": "solution",
    "originalType": "solution",
    "options": [],
    "answer": "y=−2x+2；CD=CE=√5；P=(4/3,−8/3)或(−4,−8)",
    "explanation": "过C=(1,0)、D=(0,2)得l₂:y=−2x+2。联立x−4=−2x+2得E=(2,−2)。CD²=1²+2²=5，CE²=1²+(−2)²=5，故CD=CE。∠POB=∠BDE时OP的两支所在直线为y=±2x，分别与y=x−4联立得P=(4/3,−8/3)或(−4,−8)。",
    "source": {
      "title": "2025年八上数学第19周《一次函数综合》",
      "url": "https://szzx100.cn/Item/159234.aspx",
      "documentId": "159234",
      "questionNumber": "典型例题4（答案15）",
      "page": 4,
      "pages": [
        4
      ],
      "year": 2025,
      "originalQuestionYear": 2023,
      "note": "原题号：典型例题4（答案15）。原题标注年份2023；按用户最新要求不设年份门槛。"
    },
    "knowledgePoints": [
      "line-coefficients"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 10,
    "unitId": "math-8a-05",
    "subject": "math",
    "diagram": "<img src=\"trial-source-assets/290319aeaa6ee7ef0e46.png\" width=\"362.82\" height=\"173.25\" alt=\"题目公式或图形\">",
    "questionImages": [
      "trial-source-assets/290319aeaa6ee7ef0e46.png"
    ],
    "questionImage": "trial-source-assets/290319aeaa6ee7ef0e46.png",
    "signature": "eea52503f54c3646dd889f70bdc5d2c1124c94480a8a2bfa5324aa8a3e0f2552"
  },
  {
    "id": "jnh26-159234-b5",
    "sourceId": "159234-b5",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "line-system",
    "level": "advanced",
    "prompt": "在平面直角坐标系xOy中，P、Q为平面内不重合的两个点，其中P（x₁，y₁），Q（x₂，y₂），若有2（x₁﹣y₁）＝x₂﹣y₂，则称点Q为点P的“两倍差点”．\n（1）在点A（0，2）、B（3，﹣1）、\\(C(\\sqrt{2}+1，\\sqrt{2}-1)\\)、D（1，﹣1）中，点　      　 是点E（2，1）的“两倍差点”；\n（2）已知点M的坐标为（﹣1，2）：\n①若点N是直线y＝2x+3上一点，且点M是点N的“两倍差点”；求点N的坐标；\n②若点H的坐标为（2，0），点T是点M的“两倍差点”，当线段HT距离最小时，点T的坐标为　         　 ；\n（3）若将直线\\(y=-\\frac{1}{2}x+\\frac{3}{2}\\)在y轴左侧的图象沿x轴翻折，其余图象保持不变，所形成的新的图象记为图形W，若图形W上恰好有点P（m，0）的两个“两倍差点”，则m的取值范围为　                  　 ．",
    "type": "solution",
    "originalType": "solution",
    "options": [],
    "answer": "C、D；N=(−3/2,0)；T=(−2,4)；−3/4≤m<3/4",
    "explanation": "（1）E的坐标差为1，两倍为2，满足x−y=2的是C、D。（2）①设N=(x,2x+3)，2[x−(2x+3)]=−3，得N=(−3/2,0)。②T在y=x+6上，H到该直线的垂足是(−2,4)，距离最短。（3）右支点横坐标u=4m/3+1，须u≥0，得m≥−3/4；左支点横坐标v=4m−3，须v<0，得m<3/4。两支各一点，故−3/4≤m<3/4。",
    "source": {
      "title": "2025年八上数学第19周《一次函数综合》",
      "url": "https://szzx100.cn/Item/159234.aspx",
      "documentId": "159234",
      "questionNumber": "典型例题5（答案16）",
      "page": 4,
      "pages": [
        4
      ],
      "year": 2025,
      "originalQuestionYear": 2025,
      "note": "原题号：典型例题5（答案16）。答案区填空排除−3/4，与同页后续推导冲突；取m=−3/4时两点(0,3/2)、(−6,−9/2)均满足，应包含左端点。原题标注年份2025；按用户最新要求不设年份门槛。本题参考答案已按独立验算纠正，题干未改（首组10仅去除明显多余竖线排版字符）。"
    },
    "knowledgePoints": [
      "line-system"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 10,
    "unitId": "math-8a-05",
    "subject": "math",
    "signature": "a26b496d6c760cd7693f1fcfa8e7c4f37041c5281d039f88870a9276fd48db82"
  },
  {
    "id": "jnh26-159234-b6",
    "sourceId": "159234-b6",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "line-coefficients",
    "level": "advanced",
    "prompt": "如图，一次函数y＝x+4与x轴、y轴交于A、B两点，过点A的直线AC交y轴于点C，且OB＝2OC．\n（1）求直线AC的函数表达式；\n（2）在线段AC上找点P，使得S△ABP＝2S△ACO，求P点的坐标；\n（3）在x轴上是否存在点Q，使得∠OQC﹣∠OAC＝45°，若存在，请求出Q点坐标；若不存在，请说明理由．",
    "type": "solution",
    "originalType": "solution",
    "options": [],
    "answer": "y=−x/2−2；P=(−4/3,−4/3)；Q=(−2/3,0)或(2/3,0)",
    "explanation": "A=(−4,0)，B=(0,4)；图示C在y轴负半轴且OC=2，故C=(0,−2)，AC:y=−x/2−2。SACO=4，SABC=12，SABP=8意味着SBCP=4，故3(−xP)=4，P=(−4/3,−4/3)。作AH⊥AC且AH=AC，取H在第二象限，由一线三直角的全等关系得H=(−2,4)。CH与x轴交于Q，等腰直角△ACH使∠ACQ=45°，符合角差条件。CH为y=−3x−2，得Q=(−2/3,0)；关于y轴对称的Q′=(2/3,0)也符合，共两解。",
    "source": {
      "title": "2025年八上数学第19周《一次函数综合》",
      "url": "https://szzx100.cn/Item/159234.aspx",
      "documentId": "159234",
      "questionNumber": "典型例题6（答案17）",
      "page": 4,
      "pages": [
        4
      ],
      "year": 2025,
      "originalQuestionYear": 2025,
      "note": "原题号：典型例题6（答案17）。C在负半轴由图给出，正文只有OB=2OC不足以独立唯一确定，必须保留图。原题标注年份2025；按用户最新要求不设年份门槛。"
    },
    "knowledgePoints": [
      "line-coefficients"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 10,
    "unitId": "math-8a-05",
    "subject": "math",
    "diagram": "<img src=\"trial-source-assets/c9fa223b4e9e9474219c.png\" width=\"351.06\" height=\"155.21\" alt=\"题目公式或图形\">",
    "questionImages": [
      "trial-source-assets/c9fa223b4e9e9474219c.png"
    ],
    "questionImage": "trial-source-assets/c9fa223b4e9e9474219c.png",
    "signature": "48e23e8619c70a622efc32fe9ad39f2244b4a2eb3d706dc01fbd67c2fd51bbfb"
  },
  {
    "id": "jnh26-159234-c1",
    "sourceId": "159234-c1",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "line-coefficients",
    "level": "basic",
    "prompt": "如图，已知直线y＝kx+b交x轴于点A（5，0），交y轴于点B，直线y＝2x﹣4与直线AB相交于点C（m，2），则直线AB的解析式是　         　 ．",
    "type": "fill",
    "originalType": "fill",
    "options": [],
    "answer": "y=-x+5",
    "explanation": "2m−4=2得m=3，C=(3,2)。AB经过(5,0)、(3,2)，斜率−1，截距5，故y=−x+5。",
    "source": {
      "title": "2025年八上数学第19周《一次函数综合》",
      "url": "https://szzx100.cn/Item/159234.aspx",
      "documentId": "159234",
      "questionNumber": "巩固练习1（答案18）",
      "page": 5,
      "pages": [
        5
      ],
      "year": 2025,
      "originalQuestionYear": 2025,
      "note": "原题号：巩固练习1（答案18）。原题标注年份2025；按用户最新要求不设年份门槛。"
    },
    "knowledgePoints": [
      "line-coefficients"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 4,
    "unitId": "math-8a-05",
    "subject": "math",
    "diagram": "<img src=\"trial-source-assets/d7600d00d36dffa44e3a.png\" width=\"117.89\" height=\"119.26\" alt=\"题目公式或图形\">",
    "questionImages": [
      "trial-source-assets/d7600d00d36dffa44e3a.png"
    ],
    "questionImage": "trial-source-assets/d7600d00d36dffa44e3a.png",
    "fillRule": {
      "kind": "aliases",
      "values": [
        "y=-x+5",
        "-x+5",
        "y=5-x",
        "5-x"
      ]
    },
    "signature": "77c9e89aa55f5c81a94a188ea1d5f51ead390838d879747e850fef65ad1849c0"
  },
  {
    "id": "jnh26-159234-c2",
    "sourceId": "159234-c2",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "line-coefficients",
    "level": "advanced",
    "prompt": "在直角坐标系中，等腰直角三角形A₁B₁O、A₂B₂B₁、A₃B₃B₂、…AnBnBn﹣₁按如图所示的方式放置，其中点A₁、A₂、A₃、…、An均在一次函数y＝kx+b的图象上，点B₁、B₂、B₃、…、Bn均在x轴上．若点B₁的坐标为（1，0），点B₂的坐标为（3，0），则点A₂₀₂₅的坐标为（　　）",
    "type": "choice",
    "originalType": "choice",
    "options": [
      "（2²⁰²⁴，2²⁰²⁴）",
      "（2²⁰²⁴，2²⁰²⁴﹣1）",
      "（2²⁰²⁴，2²⁰²⁴+1）",
      "（2²⁰²⁴﹣1，2²⁰²⁴）"
    ],
    "answer": 3,
    "explanation": "由等腰直角三角形得A₁=(0,1)、A₂=(1,2)，故直线y=x+1。Bₙ横坐标满足bₙ=2bₙ₋₁+1、b₁=1，得bₙ=2ⁿ−1。A₂₀₂₅的横坐标是B₂₀₂₄的横坐标2²⁰²⁴−1，纵坐标2²⁰²⁴。",
    "source": {
      "title": "2025年八上数学第19周《一次函数综合》",
      "url": "https://szzx100.cn/Item/159234.aspx",
      "documentId": "159234",
      "questionNumber": "巩固练习2（答案19）",
      "page": 5,
      "pages": [
        5
      ],
      "year": 2025,
      "originalQuestionYear": 2025,
      "note": "原题号：巩固练习2（答案19）。指数上标不得降为普通字符；规律归纳难题。原题标注年份2025；按用户最新要求不设年份门槛。"
    },
    "knowledgePoints": [
      "line-coefficients"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 2,
    "unitId": "math-8a-05",
    "subject": "math",
    "diagram": "<img src=\"trial-source-assets/48f630b64ed04699a515.png\" width=\"182.83\" height=\"127.7\" alt=\"题目公式或图形\">",
    "questionImages": [
      "trial-source-assets/48f630b64ed04699a515.png"
    ],
    "questionImage": "trial-source-assets/48f630b64ed04699a515.png",
    "signature": "5d74d43dd6f8e8160155d01e68937d252fcac09f5fda2848ea2a847c2f716a52"
  },
  {
    "id": "jnh26-159234-c3",
    "sourceId": "159234-c3",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "line-system",
    "level": "improved",
    "prompt": "已知直线\\({y}_{1}=-x，{y}_{2}=-\\frac{1}{2}x+2，{y}_{3}=\\frac{2}{3}x+3\\)的图象如图所示．若无论x取何值，y总取y₁，y₂，y₃中的最大值，则y的最小值是（　　）",
    "type": "choice",
    "originalType": "choice",
    "options": [
      "4",
      "3",
      "\\(\\frac{17}{7}\\)",
      "\\(\\frac{9}{5}\\)"
    ],
    "answer": 2,
    "explanation": "上包络的最低点是y₂与y₃交点。解−x/2+2=2x/3+3得x=−6/7，y=17/7，此处y₁=6/7较低。交点左侧y₂随x减小而增大，右侧y₃随x增大而增大，所以最低值17/7。",
    "source": {
      "title": "2025年八上数学第19周《一次函数综合》",
      "url": "https://szzx100.cn/Item/159234.aspx",
      "documentId": "159234",
      "questionNumber": "巩固练习3（答案20）",
      "page": 5,
      "pages": [
        5
      ],
      "year": 2025,
      "originalQuestionYear": 2025,
      "note": "原题号：巩固练习3（答案20）。原题标注年份2025；按用户最新要求不设年份门槛。"
    },
    "knowledgePoints": [
      "line-system"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 2,
    "unitId": "math-8a-05",
    "subject": "math",
    "diagram": "<img src=\"trial-source-assets/089ef165ec7425bc6c98.png\" width=\"164.29\" height=\"119.89\" alt=\"题目公式或图形\">",
    "questionImages": [
      "trial-source-assets/089ef165ec7425bc6c98.png"
    ],
    "questionImage": "trial-source-assets/089ef165ec7425bc6c98.png",
    "signature": "952d9a505dceb0cff162e81d0c45b8478c14dd92f0d4b9162a0956d2fba57032"
  },
  {
    "id": "jnh26-159234-c4",
    "sourceId": "159234-c4",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "line-graph",
    "level": "improved",
    "prompt": "八个边长为1的正方形如图摆放在平面直角坐标系中，经过原点的一条直线l将这八个正方形分成面积相等的两部分，则直线l的解析式为 　                  　 ．",
    "type": "fill",
    "originalType": "fill",
    "options": [],
    "answer": "y=9x/10",
    "explanation": "8个单位正方形总面积8，每边分得4。图示可补成底为3的直角三角形，所需面积为4+1=5，因此横向边长为10/3，直线过(10/3,3)，斜率3÷(10/3)=9/10。",
    "source": {
      "title": "2025年八上数学第19周《一次函数综合》",
      "url": "https://szzx100.cn/Item/159234.aspx",
      "documentId": "159234",
      "questionNumber": "巩固练习4（答案21）",
      "page": 5,
      "pages": [
        5
      ],
      "year": 2025,
      "originalQuestionYear": 2025,
      "note": "原题号：巩固练习4（答案21）。2025中考三模题，题图布局是必要条件；可作初二知识综合但不是初二校考试卷原题。原题标注年份2025；按用户最新要求不设年份门槛。"
    },
    "knowledgePoints": [
      "line-graph"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 4,
    "unitId": "math-8a-05",
    "subject": "math",
    "diagram": "<img src=\"trial-source-assets/a4b8599e8e47bf7e9a2a.png\" width=\"108.17\" height=\"85.73\" alt=\"题目公式或图形\">",
    "questionImages": [
      "trial-source-assets/a4b8599e8e47bf7e9a2a.png"
    ],
    "questionImage": "trial-source-assets/a4b8599e8e47bf7e9a2a.png",
    "fillRule": {
      "kind": "aliases",
      "values": [
        "y=9x/10",
        "y=0.9x",
        "9x/10",
        "0.9x",
        "y=(9/10)x"
      ]
    },
    "signature": "d69787c5de853f8afe7551b1864ea199587c515aa2c8fad5fa5466f7ad6b7890"
  },
  {
    "id": "jnh26-168579-1",
    "sourceId": "168579-1",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "phy-loudness",
    "level": "basic",
    "prompt": "学校举办文艺汇演，同学们合唱《我和我的祖国》，歌声“响彻校园”。“响彻校园”描述的是声音的（　　）",
    "type": "choice",
    "originalType": "choice",
    "options": [
      "音调",
      "响度",
      "音色",
      "频率"
    ],
    "answer": 1,
    "explanation": "“响彻校园”强调声音很大，描述响度；音调是高低，音色是声音的特色。",
    "source": {
      "title": "2026-2027学年第一学期八年级物理第一章《声现象》单元测试",
      "url": "https://szzx100.cn/Item/168579.aspx",
      "documentId": "168579",
      "questionNumber": "1",
      "page": 1,
      "pages": [
        1
      ],
      "year": 2026,
      "originalQuestionYear": null,
      "note": "题文、题图、答案按本地原卷核对；保留原题型及全部小问。"
    },
    "knowledgePoints": [
      "phy-loudness"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 2,
    "unitId": "physics-8a-01",
    "subject": "physics",
    "signature": "b37479236a441ed89b314175fbc12ca56ec9112800ae58f0b37280100736d859"
  },
  {
    "id": "jnh26-168579-2",
    "sourceId": "168579-2",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "phy-pitch",
    "level": "basic",
    "prompt": "律管是古人用于乐器定音的工具（如图所示）。用十二根长度不同的律管可吹出高低不同的标准音。这十二根律管吹出的声音（　　）",
    "type": "choice",
    "originalType": "choice",
    "options": [
      "音色不同",
      "音调不同",
      "响度不同",
      "振幅不同"
    ],
    "answer": 1,
    "explanation": "律管长度不同，有效空气柱长度不同，振动频率不同，因此音调不同。",
    "source": {
      "title": "2026-2027学年第一学期八年级物理第一章《声现象》单元测试",
      "url": "https://szzx100.cn/Item/168579.aspx",
      "documentId": "168579",
      "questionNumber": "2",
      "page": 1,
      "pages": [
        1
      ],
      "year": 2026,
      "originalQuestionYear": null,
      "note": "题文、题图、答案按本地原卷核对；保留原题型及全部小问。"
    },
    "knowledgePoints": [
      "phy-pitch"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 2,
    "unitId": "physics-8a-01",
    "subject": "physics",
    "diagram": "<img src=\"trial-source-assets/5212c72531d98cfefb76.png\" width=\"139.0\" height=\"109.0\" alt=\"题目公式或图形\">",
    "questionImages": [
      "trial-source-assets/5212c72531d98cfefb76.png"
    ],
    "questionImage": "trial-source-assets/5212c72531d98cfefb76.png",
    "signature": "7f70acf18a241d4084f5b2fb7551a07ff8f9b923b856b25a16401bed71ee4fce"
  },
  {
    "id": "jnh26-168579-4",
    "sourceId": "168579-4",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "phy-ultrasound",
    "level": "basic",
    "prompt": "安静的午后，小狗竖起耳朵警觉地谛听。这是（　　）",
    "type": "choice",
    "originalType": "choice",
    "options": [
      "小狗在谛听无线电波",
      "小狗在谛听火星发出的声音",
      "小狗听到人耳所不能觉察的某些频率的声音",
      "小狗在偷听远处人们手机的对话"
    ],
    "answer": 2,
    "explanation": "狗与人的听觉频率范围不同，狗可能听到人耳听觉范围之外的声音。无线电波不是声波；真空不能把火星声音传到地球。",
    "source": {
      "title": "2026-2027学年第一学期八年级物理第一章《声现象》单元测试",
      "url": "https://szzx100.cn/Item/168579.aspx",
      "documentId": "168579",
      "questionNumber": "4",
      "page": 1,
      "pages": [
        1
      ],
      "year": 2026,
      "originalQuestionYear": null,
      "note": "题文、题图、答案按本地原卷核对；保留原题型及全部小问。"
    },
    "knowledgePoints": [
      "phy-ultrasound"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 2,
    "unitId": "physics-8a-01",
    "subject": "physics",
    "signature": "504f3c93b614c67c947691ce854e6d4564c5d33c095000526eba5d8c2487a1a3"
  },
  {
    "id": "jnh26-168579-5",
    "sourceId": "168579-5",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "phy-medium",
    "level": "basic",
    "prompt": "小红晚上睡觉时，将机械式手表放在枕头下，她的耳朵在枕头上能比在空气中更清晰地听到手表秒针走动时的“嘀嗒”声，这现象说明（　　）",
    "type": "choice",
    "originalType": "choice",
    "options": [
      "只有固体才能传声",
      "固体传声效果比空气好",
      "声音在固体中传声时音色比空气中好",
      "声音在固体中传播时音调比在空气中高"
    ],
    "answer": 1,
    "explanation": "机械表的振动可经枕头等固体传到耳朵，这条途径在本实验中传声效果较好；不能推出只有固体传声，也不改变声源频率。",
    "source": {
      "title": "2026-2027学年第一学期八年级物理第一章《声现象》单元测试",
      "url": "https://szzx100.cn/Item/168579.aspx",
      "documentId": "168579",
      "questionNumber": "5",
      "page": 1,
      "pages": [
        1
      ],
      "year": 2026,
      "originalQuestionYear": null,
      "note": "题文、题图、答案按本地原卷核对；保留原题型及全部小问。"
    },
    "knowledgePoints": [
      "phy-medium"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 2,
    "unitId": "physics-8a-01",
    "subject": "physics",
    "signature": "c12aa50650f83ff3d14dc6424226fac372d708641fde6d5dda1afdd2f79197fc"
  },
  {
    "id": "jnh26-168579-6",
    "sourceId": "168579-6",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "phy-source",
    "level": "basic",
    "prompt": "某校组织开展“弘扬长征精神缅怀革命先烈”主题春日远足拉练活动，在最后5公里路程中，师生们共同高唱《团结就是力量》。下列说法正确的是（　　）",
    "type": "choice",
    "originalType": "choice",
    "options": [
      "歌声是由声带振动产生的",
      "不同的人发出声音的音色相同",
      "歌声可以在真空中传播",
      "歌声在空气中的传播速度是3×10⁸m/s"
    ],
    "answer": 0,
    "explanation": "人唱歌时声带振动，空气把声音传播给听众。不同人的音色通常不同，真空不能传声，常温空气声速约340m/s。",
    "source": {
      "title": "2026-2027学年第一学期八年级物理第一章《声现象》单元测试",
      "url": "https://szzx100.cn/Item/168579.aspx",
      "documentId": "168579",
      "questionNumber": "6",
      "page": 1,
      "pages": [
        1
      ],
      "year": 2026,
      "originalQuestionYear": null,
      "note": "题文、题图、答案按本地原卷核对；保留原题型及全部小问。"
    },
    "knowledgePoints": [
      "phy-source"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 2,
    "unitId": "physics-8a-01",
    "subject": "physics",
    "signature": "e7660b437b91702b65468c6f7d9a32aba284589a4cdca13620e85004e00afe8c"
  },
  {
    "id": "jnh26-168579-7",
    "sourceId": "168579-7",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "phy-source",
    "level": "basic",
    "prompt": "以下与声现象有关的几个实验中，能说明声音产生原因的是（　　）实验：①放在钟罩内的闹钟正在响铃，在抽取钟罩内的空气的过程中，铃声逐渐减小；②将正在发声的音叉轻轻插入水里，看到水花飞溅；③吹笛子时，手指按住不同的孔会发出不同的声音；④在吊着的大钟上固定一支细小的笔，把钟敲响后，用纸在笔尖上迅速拖过，可以在纸上画出一条来回弯曲的细线。",
    "type": "choice",
    "originalType": "choice",
    "options": [
      "①②",
      "②④",
      "③④",
      "①③"
    ],
    "answer": 1,
    "explanation": "音叉激起水花、钟上的笔画出弯曲线，都把发声体的振动显示出来，说明声音由振动产生。抽气实验研究传播介质，按笛孔研究音调。",
    "source": {
      "title": "2026-2027学年第一学期八年级物理第一章《声现象》单元测试",
      "url": "https://szzx100.cn/Item/168579.aspx",
      "documentId": "168579",
      "questionNumber": "7",
      "page": 2,
      "pages": [
        2
      ],
      "year": 2026,
      "originalQuestionYear": null,
      "note": "题文、题图、答案按本地原卷核对；保留原题型及全部小问。"
    },
    "knowledgePoints": [
      "phy-source"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 2,
    "unitId": "physics-8a-01",
    "subject": "physics",
    "signature": "ddae779cdd57097d58e8ebfae84c732a84a3c338c8fc6f1bda30745a067be6d8"
  },
  {
    "id": "jnh26-168579-8",
    "sourceId": "168579-8",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "phy-pitch",
    "level": "basic",
    "prompt": "小明用收音机听广播节目，他按下慢速按键后，广播里主持人的声音由“女声”变成了“男声”，导致声音发生变化的主要原因可能是（　　）",
    "type": "choice",
    "originalType": "choice",
    "options": [
      "振幅不同",
      "响度不同",
      "音色不同",
      "频率不同"
    ],
    "answer": 3,
    "explanation": "慢速播放使单位时间内的振动次数减少，频率降低、音调降低，听起来较低沉。",
    "source": {
      "title": "2026-2027学年第一学期八年级物理第一章《声现象》单元测试",
      "url": "https://szzx100.cn/Item/168579.aspx",
      "documentId": "168579",
      "questionNumber": "8",
      "page": 2,
      "pages": [
        2
      ],
      "year": 2026,
      "originalQuestionYear": null,
      "note": "题文、题图、答案按本地原卷核对；保留原题型及全部小问。"
    },
    "knowledgePoints": [
      "phy-pitch"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 2,
    "unitId": "physics-8a-01",
    "subject": "physics",
    "signature": "51add453a5d2557cfc600e9c1bf21a619b942989910328d81d733dcd51bcfd92"
  },
  {
    "id": "jnh26-168579-9",
    "sourceId": "168579-9",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "phy-pitch",
    "level": "basic",
    "prompt": "国家级非物质文化遗产潮汕英歌舞气势磅礴。表演中，舞者手中的双棒敲击时，通过调整敲击棒的长短来改变振动频率，从而发出高低不同的声响。这里改变的是声音的（　　）",
    "type": "choice",
    "originalType": "choice",
    "options": [
      "响度",
      "音调",
      "音色",
      "传播速度"
    ],
    "answer": 1,
    "explanation": "声音高低称音调，音调由振动频率决定。题目明确调整长短改变频率，故选音调。",
    "source": {
      "title": "2026-2027学年第一学期八年级物理第一章《声现象》单元测试",
      "url": "https://szzx100.cn/Item/168579.aspx",
      "documentId": "168579",
      "questionNumber": "9",
      "page": 2,
      "pages": [
        2
      ],
      "year": 2026,
      "originalQuestionYear": null,
      "note": "题文、题图、答案按本地原卷核对；保留原题型及全部小问。"
    },
    "knowledgePoints": [
      "phy-pitch"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 2,
    "unitId": "physics-8a-01",
    "subject": "physics",
    "signature": "22c18668bc6c53bd712e727efc7d29326a3bcc081d1cd1806b532b7a04a54ed2"
  },
  {
    "id": "jnh26-168579-10",
    "sourceId": "168579-10",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "phy-ultrasound",
    "level": "basic",
    "prompt": "在地震发生前，某些动物能感觉到地震之前发出的声波，而人耳却听不见，这是因为此声波（　　）",
    "type": "choice",
    "originalType": "choice",
    "options": [
      "具有能量",
      "在海水中传播速度为340m/s",
      "振动频率低于20Hz",
      "为超声波"
    ],
    "answer": 2,
    "explanation": "题设所指地震前声波是频率低于20Hz的次声波，低于人耳通常听觉下限，某些动物可以感知。",
    "source": {
      "title": "2026-2027学年第一学期八年级物理第一章《声现象》单元测试",
      "url": "https://szzx100.cn/Item/168579.aspx",
      "documentId": "168579",
      "questionNumber": "10",
      "page": 2,
      "pages": [
        2
      ],
      "year": 2026,
      "originalQuestionYear": null,
      "note": "题文、题图、答案按本地原卷核对；保留原题型及全部小问。"
    },
    "knowledgePoints": [
      "phy-ultrasound"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 2,
    "unitId": "physics-8a-01",
    "subject": "physics",
    "signature": "6a9780f41faf7bba16e1edb4837ae8db155983c1bf72bffd9f6bfdeea218fc0d"
  },
  {
    "id": "jnh26-168579-11",
    "sourceId": "168579-11",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "phy-noise",
    "level": "basic",
    "prompt": "下列措施是在声音传播过程中减弱噪声的是（　　）",
    "type": "choice",
    "originalType": "choice",
    "options": [
      "道路两旁种植树木",
      "阅览室禁止大声喧哗",
      "机场工作人员佩戴耳罩",
      "禁止鸣笛"
    ],
    "answer": 0,
    "explanation": "道路树木位于声源和接收者之间，作用在传播过程中；禁止喧哗/鸣笛在声源处，佩戴耳罩在人耳处。",
    "source": {
      "title": "2026-2027学年第一学期八年级物理第一章《声现象》单元测试",
      "url": "https://szzx100.cn/Item/168579.aspx",
      "documentId": "168579",
      "questionNumber": "11",
      "page": 2,
      "pages": [
        2
      ],
      "year": 2026,
      "originalQuestionYear": null,
      "note": "题文、题图、答案按本地原卷核对；保留原题型及全部小问。"
    },
    "knowledgePoints": [
      "phy-noise"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 2,
    "unitId": "physics-8a-01",
    "subject": "physics",
    "signature": "a0cb39c362d5a7ef478749b76bf7fc0624902e5a550e5e962cc997c62adf5b7a"
  },
  {
    "id": "jnh26-168579-12",
    "sourceId": "168579-12",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "phy-medium",
    "level": "basic",
    "prompt": "地震预警系统为保护人民生命财产安全赢得了宝贵时间。其原理在于地震产生的地震波与声波性质相近，也称为地声波，系统通过利用地震波中纵波与横波传播速度的差异，实现对震源位置的监测。如图所示的两条直线分别表示这两种波从震源传播的距离与时间的关系，在某次地震中，震源距离最近的监测站为120km。下列说法正确的是（　　）\n①纵波的速度为5km/h；\n②横波比纵波传播速度更快；\n③横波从震源传播到监测站需要40s；\n④某次监测站收到纵波和横波时间差为18s，则震源到该监测站的距离为135km。",
    "type": "choice",
    "originalType": "choice",
    "options": [
      "①②",
      "②③",
      "③④",
      "只有③"
    ],
    "answer": 2,
    "explanation": "由图得纵波速度5km/s、横波3km/s，①的单位km/h错误，②错误。横波走120km需120/3=40s，③对。设距离s，有s/3−s/5=18，得s=135km，④对。",
    "source": {
      "title": "2026-2027学年第一学期八年级物理第一章《声现象》单元测试",
      "url": "https://szzx100.cn/Item/168579.aspx",
      "documentId": "168579",
      "questionNumber": "12",
      "page": 2,
      "pages": [
        2
      ],
      "year": 2026,
      "originalQuestionYear": null,
      "note": "题文、题图、答案按本地原卷核对；保留原题型及全部小问。"
    },
    "knowledgePoints": [
      "phy-medium"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 2,
    "unitId": "physics-8a-01",
    "subject": "physics",
    "diagram": "<img src=\"trial-source-assets/7aab5d069c9113c8e7ac.png\" width=\"191.0\" height=\"134.53\" alt=\"题目公式或图形\">",
    "questionImages": [
      "trial-source-assets/7aab5d069c9113c8e7ac.png"
    ],
    "questionImage": "trial-source-assets/7aab5d069c9113c8e7ac.png",
    "signature": "d896e67f8952c02fdf6dc2fb0251fb24ebb0fb74eb2d513c2ad47cfa8abd2d69"
  },
  {
    "id": "jnh26-168579-13",
    "sourceId": "168579-13",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "phy-noise",
    "level": "basic",
    "prompt": "在校运会期间，为了给运动员创造一个良好的比赛环境，保安人员通知跳广场舞的附近居民，这段时间不得跳舞影响运动员。从声现象角度看，这是从　      　控制噪声的干扰；跳舞时吵人的音乐主要通过　      　（选填“音调”、“响度”或“音色”）干扰人们的生活。",
    "type": "fill",
    "originalType": "fill",
    "options": [],
    "answer": "声源处；响度",
    "explanation": "禁止在该时段跳舞是减少声源的发声，属于声源处控制。音乐很吵主要是响度过大。",
    "source": {
      "title": "2026-2027学年第一学期八年级物理第一章《声现象》单元测试",
      "url": "https://szzx100.cn/Item/168579.aspx",
      "documentId": "168579",
      "questionNumber": "13",
      "page": 3,
      "pages": [
        3
      ],
      "year": 2026,
      "originalQuestionYear": null,
      "note": "题文、题图、答案按本地原卷核对；保留原题型及全部小问。"
    },
    "knowledgePoints": [
      "phy-noise"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 4,
    "unitId": "physics-8a-01",
    "subject": "physics",
    "fillRule": {
      "kind": "aliases",
      "values": [
        "声源处；响度",
        "声源处;响度",
        "声源处，响度",
        "声源处,响度",
        "声源处、响度",
        "声源处 响度",
        "声源；响度",
        "声源;响度",
        "声源，响度",
        "声源,响度",
        "声源、响度",
        "声源 响度"
      ]
    },
    "signature": "d12706290f8461562bfecb3022da149683df61a8aff2d38c20f57c208946d25e"
  },
  {
    "id": "jnh26-168579-14",
    "sourceId": "168579-14",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "phy-timbre",
    "level": "basic",
    "prompt": "打电话时，很容易分辨出朋友的声音，这主要是根据声音的　      　来判断的；一名女高音歌手正在轻声细语，这里的“高”是指　      　，蝴蝶1min振翅300次，则其翅膀振动频率　      　Hz，人耳　      　（能/不能）听到这种声音。",
    "type": "fill",
    "originalType": "fill",
    "options": [],
    "answer": "音色；音调；5；不能",
    "explanation": "识别人声依靠音色；“女高音”的高指音调。1min=60s，频率300/60=5Hz，小于20Hz，因此人耳不能听到该振动产生的声音。",
    "source": {
      "title": "2026-2027学年第一学期八年级物理第一章《声现象》单元测试",
      "url": "https://szzx100.cn/Item/168579.aspx",
      "documentId": "168579",
      "questionNumber": "14",
      "page": 3,
      "pages": [
        3
      ],
      "year": 2026,
      "originalQuestionYear": null,
      "note": "题文、题图、答案按本地原卷核对；保留原题型及全部小问。"
    },
    "knowledgePoints": [
      "phy-timbre"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 4,
    "unitId": "physics-8a-01",
    "subject": "physics",
    "fillRule": {
      "kind": "aliases",
      "values": [
        "音色；音调；5；不能",
        "音色;音调;5;不能",
        "音色，音调，5，不能",
        "音色,音调,5,不能",
        "音色、音调、5、不能",
        "音色 音调 5 不能",
        "音色；音调；5Hz；不能",
        "音色;音调;5Hz;不能",
        "音色，音调，5Hz，不能",
        "音色,音调,5Hz,不能",
        "音色、音调、5Hz、不能",
        "音色 音调 5Hz 不能"
      ]
    },
    "signature": "c3cfc545aebf2950603df018ac73be355695cd5b60711847683c4ba83c547c5f"
  },
  {
    "id": "jnh26-168579-15",
    "sourceId": "168579-15",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "phy-noise",
    "level": "basic",
    "prompt": "如图甲、乙所示是两种声音的波形图，从图形可知：图　   是噪声的波形，图　   是乐音的波形。",
    "type": "fill",
    "originalType": "fill",
    "options": [],
    "answer": "乙；甲",
    "explanation": "甲的波形有规则，对应乐音；乙的波形杂乱无规则，对应物理学意义上的噪声。",
    "source": {
      "title": "2026-2027学年第一学期八年级物理第一章《声现象》单元测试",
      "url": "https://szzx100.cn/Item/168579.aspx",
      "documentId": "168579",
      "questionNumber": "15",
      "page": 3,
      "pages": [
        3
      ],
      "year": 2026,
      "originalQuestionYear": null,
      "note": "题文、题图、答案按本地原卷核对；保留原题型及全部小问。"
    },
    "knowledgePoints": [
      "phy-noise"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 4,
    "unitId": "physics-8a-01",
    "subject": "physics",
    "diagram": "<img src=\"trial-source-assets/a98ebd84f24f0d0212b8.png\" width=\"285.0\" height=\"127.0\" alt=\"题目公式或图形\">",
    "questionImages": [
      "trial-source-assets/a98ebd84f24f0d0212b8.png"
    ],
    "questionImage": "trial-source-assets/a98ebd84f24f0d0212b8.png",
    "fillRule": {
      "kind": "aliases",
      "values": [
        "乙；甲",
        "乙;甲",
        "乙，甲",
        "乙,甲",
        "乙、甲",
        "乙 甲"
      ]
    },
    "signature": "97c9d051d0e93161620bda45ae21beb759ffa64270f62385322cf508b9184c90"
  },
  {
    "id": "jnh26-168579-16",
    "sourceId": "168579-16",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "phy-source",
    "level": "basic",
    "prompt": "豫剧是我国的非物质文化遗产。用梆子进行伴奏时，梆子受到敲击由于　        而发声，并通过空气传播到观众处，观众可根据声音的 　     　 分辨不同的乐器。",
    "type": "fill",
    "originalType": "fill",
    "options": [],
    "answer": "振动；音色",
    "explanation": "受到敲击的梆子振动发声；乐器的材料和结构不同，音色不同，可据此分辨。",
    "source": {
      "title": "2026-2027学年第一学期八年级物理第一章《声现象》单元测试",
      "url": "https://szzx100.cn/Item/168579.aspx",
      "documentId": "168579",
      "questionNumber": "16",
      "page": 3,
      "pages": [
        3
      ],
      "year": 2026,
      "originalQuestionYear": null,
      "note": "题文、题图、答案按本地原卷核对；保留原题型及全部小问。"
    },
    "knowledgePoints": [
      "phy-source"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 4,
    "unitId": "physics-8a-01",
    "subject": "physics",
    "fillRule": {
      "kind": "aliases",
      "values": [
        "振动；音色",
        "振动;音色",
        "振动，音色",
        "振动,音色",
        "振动、音色",
        "振动 音色"
      ]
    },
    "signature": "0084e071855962c969e8427f20921e4508af8de02fad227613f9bfab6687b2f3"
  },
  {
    "id": "jnh26-168579-17",
    "sourceId": "168579-17",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "phy-echo",
    "level": "basic",
    "prompt": "在闻名遐迩的南京夫子庙里，有一处独特的声学建筑：聚星亭。当游客在亭中说话时，听到的声音格外响亮，这是建筑师利用声音的反射，使____与原声混在一起，声音得到加强造成的音响效果。",
    "type": "fill",
    "originalType": "fill",
    "options": [],
    "answer": "回声",
    "explanation": "说话声经建筑表面反射形成回声。回声与原声到达时间间隔较小时混合，使听到的声音增强。",
    "source": {
      "title": "2026-2027学年第一学期八年级物理第一章《声现象》单元测试",
      "url": "https://szzx100.cn/Item/168579.aspx",
      "documentId": "168579",
      "questionNumber": "17",
      "page": 3,
      "pages": [
        3
      ],
      "year": 2026,
      "originalQuestionYear": null,
      "note": "空格错置；应为“使____与原声混在一起，声音得到加强”。本版本已按复核结论修正空格位置/标准答案/解析，原试卷留存可复核。"
    },
    "knowledgePoints": [
      "phy-echo"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 4,
    "unitId": "physics-8a-01",
    "subject": "physics",
    "fillRule": {
      "kind": "aliases",
      "values": [
        "回声"
      ]
    },
    "signature": "e0a03a2e23d98c4767c523e0e98f14ef55bf4a77a1d4c5ad2ee1219d0d1e56be"
  },
  {
    "id": "jnh26-168579-18",
    "sourceId": "168579-18",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "phy-echo",
    "level": "basic",
    "prompt": "有一峡谷宽1500m，两旁都是峭壁，小李在峡谷内放一枪，他听到头两声回声间隔为3s，则他距较近的一侧峭壁和较远的一侧峭壁的距离分别是　      　m和　      　m。（声速为340m/s）",
    "type": "fill",
    "originalType": "fill",
    "options": [],
    "answer": "495；1005",
    "explanation": "设较近距离x，较远1500−x。两次回声均往返传播：2(1500−x)/340−2x/340=3，解得x=495m，较远距离1005m。",
    "source": {
      "title": "2026-2027学年第一学期八年级物理第一章《声现象》单元测试",
      "url": "https://szzx100.cn/Item/168579.aspx",
      "documentId": "168579",
      "questionNumber": "18",
      "page": 3,
      "pages": [
        3
      ],
      "year": 2026,
      "originalQuestionYear": null,
      "note": "题文、题图、答案按本地原卷核对；保留原题型及全部小问。"
    },
    "knowledgePoints": [
      "phy-echo"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 4,
    "unitId": "physics-8a-01",
    "subject": "physics",
    "fillRule": {
      "kind": "aliases",
      "values": [
        "495；1005",
        "495;1005",
        "495，1005",
        "495,1005",
        "495、1005",
        "495 1005",
        "495；1005m",
        "495;1005m",
        "495，1005m",
        "495,1005m",
        "495、1005m",
        "495 1005m",
        "495m；1005",
        "495m;1005",
        "495m，1005",
        "495m,1005",
        "495m、1005",
        "495m 1005",
        "495m；1005m",
        "495m;1005m",
        "495m，1005m",
        "495m,1005m",
        "495m、1005m",
        "495m 1005m"
      ]
    },
    "signature": "0c1a168d25118bf9df8f6d87ddf018d35083a2807195d93327b3758a6820f264"
  },
  {
    "id": "jnh26-168579-19",
    "sourceId": "168579-19",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "phy-echo",
    "level": "basic",
    "prompt": "已知人耳能区分两次声音的时间间隔为0.1s以上（回声）。现有一根长为20m的木棍，如果你将耳朵贴在木棍的一端让另一个人去敲击一下木棍的另一端，假设声音在空气中的传播速度约为340m/s，在木棍中传播速度约为3000m/s，则敲击声由空气传入你的耳朵需要多少　      　s，你会听到　      　次敲打的声音",
    "type": "fill",
    "originalType": "fill",
    "options": [],
    "answer": "1/17；1",
    "explanation": "空气传播用时t=20/340=1/17s≈0.0588s。木棍传播用时20/3000≈0.00667s，两路时间差约0.05216s<0.1s，不能分辨为两声，所以听到1次。",
    "source": {
      "title": "2026-2027学年第一学期八年级物理第一章《声现象》单元测试",
      "url": "https://szzx100.cn/Item/168579.aspx",
      "documentId": "168579",
      "questionNumber": "19",
      "page": 3,
      "pages": [
        3
      ],
      "year": 2026,
      "originalQuestionYear": null,
      "note": "问空气传声用时，原答0.053s却是舍入后的介质时间差。空气用时20/340≈0.0588s；两路差约0.05216s<0.1s，仍只听一次。本版本已按复核结论修正空格位置/标准答案/解析，原试卷留存可复核。"
    },
    "knowledgePoints": [
      "phy-echo"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 4,
    "unitId": "physics-8a-01",
    "subject": "physics",
    "fillRule": {
      "kind": "aliases",
      "values": [
        "1/17；1",
        "1/17;1",
        "1/17，1",
        "1/17,1",
        "1/17、1",
        "1/17 1",
        "1/17；一次",
        "1/17;一次",
        "1/17，一次",
        "1/17,一次",
        "1/17、一次",
        "1/17 一次",
        "1/17；1次",
        "1/17;1次",
        "1/17，1次",
        "1/17,1次",
        "1/17、1次",
        "1/17 1次",
        "20/340；1",
        "20/340;1",
        "20/340，1",
        "20/340,1",
        "20/340、1",
        "20/340 1",
        "20/340；一次",
        "20/340;一次",
        "20/340，一次",
        "20/340,一次",
        "20/340、一次",
        "20/340 一次",
        "20/340；1次",
        "20/340;1次",
        "20/340，1次",
        "20/340,1次",
        "20/340、1次",
        "20/340 1次",
        "0.0588；1",
        "0.0588;1",
        "0.0588，1",
        "0.0588,1",
        "0.0588、1",
        "0.0588 1",
        "0.0588；一次",
        "0.0588;一次",
        "0.0588，一次",
        "0.0588,一次",
        "0.0588、一次",
        "0.0588 一次",
        "0.0588；1次",
        "0.0588;1次",
        "0.0588，1次",
        "0.0588,1次",
        "0.0588、1次",
        "0.0588 1次",
        "0.059；1",
        "0.059;1",
        "0.059，1",
        "0.059,1",
        "0.059、1",
        "0.059 1",
        "0.059；一次",
        "0.059;一次",
        "0.059，一次",
        "0.059,一次",
        "0.059、一次",
        "0.059 一次",
        "0.059；1次",
        "0.059;1次",
        "0.059，1次",
        "0.059,1次",
        "0.059、1次",
        "0.059 1次",
        "0.06；1",
        "0.06;1",
        "0.06，1",
        "0.06,1",
        "0.06、1",
        "0.06 1",
        "0.06；一次",
        "0.06;一次",
        "0.06，一次",
        "0.06,一次",
        "0.06、一次",
        "0.06 一次",
        "0.06；1次",
        "0.06;1次",
        "0.06，1次",
        "0.06,1次",
        "0.06、1次",
        "0.06 1次",
        "0.0588s；1",
        "0.0588s;1",
        "0.0588s，1",
        "0.0588s,1",
        "0.0588s、1",
        "0.0588s 1",
        "0.0588s；一次",
        "0.0588s;一次",
        "0.0588s，一次",
        "0.0588s,一次",
        "0.0588s、一次",
        "0.0588s 一次",
        "0.0588s；1次",
        "0.0588s;1次",
        "0.0588s，1次",
        "0.0588s,1次",
        "0.0588s、1次",
        "0.0588s 1次",
        "1/17s；1",
        "1/17s;1",
        "1/17s，1",
        "1/17s,1",
        "1/17s、1",
        "1/17s 1",
        "1/17s；一次",
        "1/17s;一次",
        "1/17s，一次",
        "1/17s,一次",
        "1/17s、一次",
        "1/17s 一次",
        "1/17s；1次",
        "1/17s;1次",
        "1/17s，1次",
        "1/17s,1次",
        "1/17s、1次",
        "1/17s 1次"
      ]
    },
    "signature": "4def96a430c4683f1739695e40044f77f3b8079cb010827292c2fb8580dca4d6"
  },
  {
    "id": "jnh26-168579-20",
    "sourceId": "168579-20",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "phy-noise",
    "level": "basic",
    "prompt": "小明家临街而住，于是在家装了一个噪声监测仪，监测仪测量的是声音的　     　（填“音调”、“响度”或“音色”）．如图所示，在监测仪上看到显示的数字，请你替它补上单位：54.4　         　，利用噪声监测仪　     　（选填“能”或“不能”）减弱噪声。",
    "type": "fill",
    "originalType": "fill",
    "options": [],
    "answer": "响度；dB；不能",
    "explanation": "噪声监测仪显示声级，初中题目归为反映响度，单位是分贝dB。监测仪只测量，不能直接减弱噪声。",
    "source": {
      "title": "2026-2027学年第一学期八年级物理第一章《声现象》单元测试",
      "url": "https://szzx100.cn/Item/168579.aspx",
      "documentId": "168579",
      "questionNumber": "20",
      "page": 3,
      "pages": [
        3
      ],
      "year": 2026,
      "originalQuestionYear": null,
      "note": "题文、题图、答案按本地原卷核对；保留原题型及全部小问。"
    },
    "knowledgePoints": [
      "phy-noise"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 4,
    "unitId": "physics-8a-01",
    "subject": "physics",
    "diagram": "<img src=\"trial-source-assets/d5ff98121b9207f84fb6.png\" width=\"130.0\" height=\"91.0\" alt=\"题目公式或图形\">",
    "questionImages": [
      "trial-source-assets/d5ff98121b9207f84fb6.png"
    ],
    "questionImage": "trial-source-assets/d5ff98121b9207f84fb6.png",
    "fillRule": {
      "kind": "aliases",
      "values": [
        "响度；dB；不能",
        "响度;dB;不能",
        "响度，dB，不能",
        "响度,dB,不能",
        "响度、dB、不能",
        "响度 dB 不能",
        "响度；分贝；不能",
        "响度;分贝;不能",
        "响度，分贝，不能",
        "响度,分贝,不能",
        "响度、分贝、不能",
        "响度 分贝 不能",
        "响度；分贝(dB)；不能",
        "响度;分贝(dB);不能",
        "响度，分贝(dB)，不能",
        "响度,分贝(dB),不能",
        "响度、分贝(dB)、不能",
        "响度 分贝(dB) 不能"
      ]
    },
    "signature": "18d715f4b0958fd21a51951f72f5d4d5371336d17fe8420973a5f73c9ddba30d"
  },
  {
    "id": "jnh26-168579-21",
    "sourceId": "168579-21",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "phy-pitch",
    "level": "improved",
    "prompt": "小明同学学习了声现象后，自己进行了一些探究：\n（1）图甲实验说明声音是由　     （选填“乒乓球”或“音叉”）振动产生的；此实验用到了　      （选填“转换法”或“控制变量法”）；\n（2）多次敲击不同音叉，用同一示波器分别记录音叉发声波形，如图乙中的A、B、C所示，从波形可以看出，音调最低的是 　   　 ，响度最小的是 　   　 ；（选填“A”、“B”或“C”）\n（3）小明用如图丙所示的装置继续进行探究，将正在发声的音乐芯片悬挂在广口瓶内。在瓶口塞上插有玻璃管的软木塞。用抽气筒不停地向外抽气，发现听到闹铃的声音越来越小，由此可以推断当瓶内被抽成真空时 　     　 （选填“仍能”或“不能”）听到微弱的铃声，该实验 　      　 （选填“可以”或“不可以”）直接证明真空不能传声的结论。\n（4）在月球上进行甲实验时，乒乓球 　   　 （选填“会”或“不会”）被弹起。",
    "type": "solution",
    "originalType": "experiment",
    "options": [],
    "answer": "音叉；转换法；C；A；不能；不可以；会",
    "explanation": "（1）音叉振动弹开乒乓球，用乒乓球的明显运动显示微小振动，是转换法。（2）同时间窗内C振动次数最少，音调最低；A振幅最小，响度最小。（3）理想真空不能传声，抽气实验只能逐渐逼近真空，不能直接完全证实，只能推理。（4）没有空气不妨碍音叉自身振动和接触传力，乒乓球仍会被弹起。",
    "source": {
      "title": "2026-2027学年第一学期八年级物理第一章《声现象》单元测试",
      "url": "https://szzx100.cn/Item/168579.aspx",
      "documentId": "168579",
      "questionNumber": "21",
      "page": 4,
      "pages": [
        4
      ],
      "year": 2026,
      "originalQuestionYear": null,
      "note": "题文、题图、答案按本地原卷核对；保留原题型及全部小问。"
    },
    "knowledgePoints": [
      "phy-pitch"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 10,
    "unitId": "physics-8a-01",
    "subject": "physics",
    "diagram": "<img src=\"trial-source-assets/6271442597eb4b0e10d7.png\" width=\"567.0\" height=\"123.0\" alt=\"题目公式或图形\">",
    "questionImages": [
      "trial-source-assets/6271442597eb4b0e10d7.png"
    ],
    "questionImage": "trial-source-assets/6271442597eb4b0e10d7.png",
    "signature": "5f87444da80c9f999466ac32efe5aa3f94cdbd1a2726373e6a0e77c267e8eecd"
  },
  {
    "id": "jnh26-168579-22",
    "sourceId": "168579-22",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "phy-source",
    "level": "improved",
    "prompt": "在“探究声音的产生与传播”的实验时，小明同学做了如下实验。\n（1）如图甲所示，用悬挂着的泡沫小球接触正在发声的音叉，可观察到泡沫小球被弹开，这说明了发声的物体在　     　 ；\n（2）如图乙所示，把正在响铃的闹钟放在玻璃罩内逐渐抽出其中的空气，听到的声音将越来越小，由此推理可知：　                  　 。",
    "type": "solution",
    "originalType": "experiment",
    "options": [],
    "answer": "振动；真空不能传声",
    "explanation": "（1）小球被音叉弹开，把音叉振动显示出来。（2）随着空气减少，声音越来越弱，推理可得真空不能传声。",
    "source": {
      "title": "2026-2027学年第一学期八年级物理第一章《声现象》单元测试",
      "url": "https://szzx100.cn/Item/168579.aspx",
      "documentId": "168579",
      "questionNumber": "22",
      "page": 4,
      "pages": [
        4
      ],
      "year": 2026,
      "originalQuestionYear": null,
      "note": "题文、题图、答案按本地原卷核对；保留原题型及全部小问。"
    },
    "knowledgePoints": [
      "phy-source"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 10,
    "unitId": "physics-8a-01",
    "subject": "physics",
    "diagram": "<img src=\"trial-source-assets/1c02df409c268055de5e.png\" width=\"243.0\" height=\"172.0\" alt=\"题目公式或图形\">",
    "questionImages": [
      "trial-source-assets/1c02df409c268055de5e.png"
    ],
    "questionImage": "trial-source-assets/1c02df409c268055de5e.png",
    "signature": "95363b80e18d0e930872ebef89c530dd7f67c7fb30f192a4a369554a6f09fd4b"
  },
  {
    "id": "jnh26-168579-23",
    "sourceId": "168579-23",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "phy-source",
    "level": "improved",
    "prompt": "用音叉和乒乓球进行如下实验：\n（1）如图1：①轻敲音叉，用悬吊着的乒乓球接触发声的叉股，发现乒乓球也被弹开，说明声音是由物体　     　 产生的。\n②重敲同一音叉，听到更大的声音，同时乒乓球被弹开得更远，说明声音的响度与发声体的　     有关。\n（2）如图2：敲响乙音叉时，与甲音叉接触的乒乓球会弹起来，这一现象说明声音可以在　     　中传播；声波具有　     　。\n（3）若在月球表面上进行这两个实验，则图1实验　   　 （选填“能”或“不能”）观察到上述现象，图2实验　     　 （选填“能”或“不能”）观察到上述现象。",
    "type": "solution",
    "originalType": "experiment",
    "options": [],
    "answer": "振动；振幅；空气；能量；能；不能",
    "explanation": "（1）音叉振动使球弹开；敲击更重时振幅更大、响度更大。（2）乙的振动经空气传给甲，使甲振动并推动球，说明空气能传声、声波具有能量。（3）月球表面缺少大气，接触音叉的实验仍可显示振动，两个分离音叉之间不能靠空气传声。",
    "source": {
      "title": "2026-2027学年第一学期八年级物理第一章《声现象》单元测试",
      "url": "https://szzx100.cn/Item/168579.aspx",
      "documentId": "168579",
      "questionNumber": "23",
      "page": 4,
      "pages": [
        4
      ],
      "year": 2026,
      "originalQuestionYear": null,
      "note": "题文、题图、答案按本地原卷核对；保留原题型及全部小问。"
    },
    "knowledgePoints": [
      "phy-source"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 10,
    "unitId": "physics-8a-01",
    "subject": "physics",
    "diagram": "<img src=\"trial-source-assets/15a86157020f25deda23.png\" width=\"302.0\" height=\"176.0\" alt=\"题目公式或图形\">",
    "questionImages": [
      "trial-source-assets/15a86157020f25deda23.png"
    ],
    "questionImage": "trial-source-assets/15a86157020f25deda23.png",
    "signature": "d633094de1e3db21e55edb40ea1b9aff48d90daff2b0f2bec177c3889b35ad36"
  },
  {
    "id": "jnh26-168579-24",
    "sourceId": "168579-24",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "phy-pitch",
    "level": "improved",
    "prompt": "下面是探究声现象的两个实验情景，请回答相关问题：\n（1）如图甲所示，将一把钢尺紧按在桌面上，一端伸出桌边拨动钢尺，听它振动发出的声音，同时注意钢尺振动的快慢。改变钢尺伸出桌边的长度，用大小相同的力再次拨动钢尺。观察两种情况下钢尺振动的 　     　 （选填“频率”或“振幅”），可以探究声音的 　     　 （选填“音调”或“响度”）与钢尺振动的关系。\n（2）如图乙所示，在8个相同的玻璃瓶中灌入不同高度的水，用相同大小的力向瓶内吹气，就可以发出声音，音调最高的是 　   　（选填瓶子序号）瓶；若是敲击瓶子，发声体为 　         （选填“空气柱”或“瓶和瓶内的水”）。",
    "type": "solution",
    "originalType": "experiment",
    "options": [],
    "answer": "频率；音调；a；瓶和瓶内的水",
    "explanation": "（1）用相同力度改变钢尺伸出长度，观察振动频率与声音音调的对应。（2）吹气时空气柱振动，图中a瓶水最多、空气柱最短、频率最高。敲击时主要是瓶和瓶内水振动。",
    "source": {
      "title": "2026-2027学年第一学期八年级物理第一章《声现象》单元测试",
      "url": "https://szzx100.cn/Item/168579.aspx",
      "documentId": "168579",
      "questionNumber": "24",
      "page": 5,
      "pages": [
        5
      ],
      "year": 2026,
      "originalQuestionYear": null,
      "note": "题文、题图、答案按本地原卷核对；保留原题型及全部小问。"
    },
    "knowledgePoints": [
      "phy-pitch"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 10,
    "unitId": "physics-8a-01",
    "subject": "physics",
    "diagram": "<img src=\"trial-source-assets/e85127615778012de079.png\" width=\"383.0\" height=\"122.0\" alt=\"题目公式或图形\">",
    "questionImages": [
      "trial-source-assets/e85127615778012de079.png"
    ],
    "questionImage": "trial-source-assets/e85127615778012de079.png",
    "signature": "8240978651d9b42dad6854bc0342e3cd0cdacd2b6762c1318cd840c073c020ae"
  },
  {
    "id": "jnh26-168579-25",
    "sourceId": "168579-25",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "phy-pitch",
    "level": "improved",
    "prompt": "在学习演奏小提琴的过程中，小明和同学们发现弦乐器的琴弦发出声音的音调受很多因素的影响，他们决定对这种现象进行探究，经讨论后提出以下猜想：\n猜想一：琴弦发出声音的音调可能与弦的材料有关；\n猜想二：琴弦发出声音的音调可能与弦的长短有关；\n猜想三：琴弦发出声音的音调可能与弦的横截面积有关。\n为了验证以上猜想是否正确，他们找到了一些不同规格的琴弦，如下表：\n（1）为了验证猜想一，应选用编号为 　   　 、　   　 的琴弦进行实验；\n（2）为了验证猜想二，应选用编号为 　   　 、　   　 的琴弦进行实验；\n（3）为了验证猜想三，小明选用编号为A、B的琴弦进行实验，则表中缺少的数据应为 　     　 ；\n（4）上述实验所运用的主要研究问题的方法是 　       　 法。",
    "type": "solution",
    "originalType": "experiment",
    "options": [],
    "answer": "（1）C、E；（2）D、E（补齐B后B、C亦可）；（3）20cm；（4）控制变量法",
    "explanation": "材料对比需控制长度、横截面积相同，选C/E。长度对比需材料及横截面积相同，可选D/E；第(3)问补B长度20cm后B/C也可对比。横截面积对比A/B须等长，B填20。研究一个因素而控制其他因素不变，称控制变量法；实际操作也应控制张紧程度。",
    "source": {
      "title": "2026-2027学年第一学期八年级物理第一章《声现象》单元测试",
      "url": "https://szzx100.cn/Item/168579.aspx",
      "documentId": "168579",
      "questionNumber": "25",
      "page": 5,
      "pages": [
        5
      ],
      "year": 2026,
      "originalQuestionYear": null,
      "note": "选D/E可直接探究长度；根据第(3)空补B=20cm后B/C也满足材料及截面积相同，评分不宜排斥。实施时应保持张紧程度相同。"
    },
    "knowledgePoints": [
      "phy-pitch"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 10,
    "unitId": "physics-8a-01",
    "subject": "physics",
    "diagram": "<img src=\"trial-source-assets/trial-table-2060284053de435b.png\" width=\"572\" height=\"210\" alt=\"题目数据表\">",
    "questionImages": [
      "trial-source-assets/trial-table-2060284053de435b.png"
    ],
    "questionImage": "trial-source-assets/trial-table-2060284053de435b.png",
    "signature": "8eb1c67c1ba2be9838227d53cd66e76da4e48cb814a5d319a5a8436fd218600d"
  },
  {
    "id": "jnh26-168579-26",
    "sourceId": "168579-26",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "phy-source",
    "level": "improved",
    "prompt": "2024年6月10日，中国传统龙舟赛在贵州铜仁碧江大明边城龙舟基地举行，在比赛前还举行了盛大的龙舟游江活动，图甲为小明在瓦窑河大桥下观看游江盛况和激烈比赛现场，和平稿坪古寨龙舟队以1min37s完成500m赛道夺冠，其龙舟长28m，瓦窑河大桥桥宽22m。（计算结果保留一位小数）\n（1）观众听到的鼓声是鼓面 　     　 产生的；\n（2）和平稿坪古寨龙舟队在此次比赛过程中的平均速度为多少m/s？\n（3）和平稿坪古寨龙舟队以平均速度全部通过瓦窑河大桥需要的时间为多少秒？",
    "type": "solution",
    "originalType": "solution",
    "options": [],
    "answer": "（1）振动；（2）5.2m/s；（3）9.7s",
    "explanation": "（1）鼓面振动产生鼓声。（2）1min37s=97s，平均速度v=500/97≈5.2m/s。（3）完全过桥需走船长加桥宽，即28+22=50m，使用未提前舍入的平均速度，t=50×97/500=9.7s。",
    "source": {
      "title": "2026-2027学年第一学期八年级物理第一章《声现象》单元测试",
      "url": "https://szzx100.cn/Item/168579.aspx",
      "documentId": "168579",
      "questionNumber": "26",
      "page": 6,
      "pages": [
        6
      ],
      "year": 2026,
      "originalQuestionYear": null,
      "note": "原解先把平均速度舍入5.2再算过桥时间，答9.6s。保留中间精度：(28+22)×97/500=9.7s。2024仅为情境事件日期，不等于出题年份。本版本已按复核结论修正空格位置/标准答案/解析，原试卷留存可复核。"
    },
    "knowledgePoints": [
      "phy-source"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 10,
    "unitId": "physics-8a-01",
    "subject": "physics",
    "diagram": "<img src=\"trial-source-assets/9f9d6156d1e56d0fdb65.png\" width=\"378.0\" height=\"116.0\" alt=\"题目公式或图形\">",
    "questionImages": [
      "trial-source-assets/9f9d6156d1e56d0fdb65.png"
    ],
    "questionImage": "trial-source-assets/9f9d6156d1e56d0fdb65.png",
    "signature": "f3fbb545465474a0ed65e1111ecb9697531287a0861b6dd3146268beafd7a961"
  },
  {
    "id": "jnh26-168579-28",
    "sourceId": "168579-28",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "phy-ultrasound",
    "level": "improved",
    "prompt": "贵州花江峡谷大桥是世界第一高桥，于2025年9月28日正式通车。全长2890m，桥面距峡谷底部垂直高度达625m。主缆采用高强度钢丝制造，桥面设有观光廊道和应急广播系统。（已知声音在空气中的传播速度为340m/s）\n（1）花江峡谷大桥在强风天气下，有时会发出一种声波，这种声波的频率低于20Hz，属于　      　 （选填“超声波”或“次声波”）。\n（2）若警示声从广播器传到游客人耳处需要0.5s，求该广播器与游客之间的距离。\n（3）一辆工程车以20m/s的速度匀速完全通过一座长1090m的隧道，用了60s，求该工程车仍以20m/s的速度完全通过花江峡谷大桥所用的时间。\n（4）此前峡谷两岸绕行到对面的路程约80km，通车后经过此大桥到达对面的路程仅2.89km。若某货车以60km/h的速度行驶，经过此大桥到对面比绕行节省多少时间？（计算过程中的结果均保留2位小数）",
    "type": "solution",
    "originalType": "solution",
    "options": [],
    "answer": "（1）次声波；（2）170m；（3）150s；（4）1.28h",
    "explanation": "（1）频率低于20Hz为次声波。（2）s=vt=340×0.5=170m。（3）工程车长20×60−1090=110m，完全过桥路程2890+110=3000m，t=3000/20=150s。（4）按题设中间结果保留两位：绕行80/60≈1.33h，过桥2.89/60≈0.05h，节省1.33−0.05=1.28h。",
    "source": {
      "title": "2026-2027学年第一学期八年级物理第一章《声现象》单元测试",
      "url": "https://szzx100.cn/Item/168579.aspx",
      "documentId": "168579",
      "questionNumber": "28",
      "page": 7,
      "pages": [
        7
      ],
      "year": 2026,
      "originalQuestionYear": null,
      "note": "整题包含较多速度/车辆过桥知识；声现象对应(1)(2)，需按综合题保留其他条件。数据推出110m长工程车，情境真实性待核，也可能涉及工程列车或车组，不据此判错。中间结果两位规则下1.28h符合原题，不应误改成直接算得的1.29h。"
    },
    "knowledgePoints": [
      "phy-ultrasound"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 10,
    "unitId": "physics-8a-01",
    "subject": "physics",
    "diagram": "<img src=\"trial-source-assets/fbd0854f7239bcde812f.png\" width=\"191.0\" height=\"160.0\" alt=\"题目公式或图形\">",
    "questionImages": [
      "trial-source-assets/fbd0854f7239bcde812f.png"
    ],
    "questionImage": "trial-source-assets/fbd0854f7239bcde812f.png",
    "signature": "2919bd925d72c108b74862c30537956e3aa704357226c643f54d5d60c8a0e6cb"
  },
  {
    "id": "jnh26-154797-1",
    "sourceId": "154797-1",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "phy-pitch",
    "level": "basic",
    "prompt": "如图所示，风铃的铜管粗细相同、长短不同。用大小相同的力敲击铜管，铜管发出的声音（　　）",
    "type": "choice",
    "originalType": "choice",
    "options": [
      "音色不同",
      "音调不同",
      "响度不同",
      "速度不同"
    ],
    "answer": 1,
    "explanation": "粗细相同而长短不同的铜管，振动频率不同，所以音调不同；长度较短通常频率较高。",
    "source": {
      "title": "2025-2026学年第一学期八年级物理第一章《声现象》检测卷",
      "url": "https://szzx100.cn/Item/154797.aspx",
      "documentId": "154797",
      "questionNumber": "1",
      "page": 1,
      "pages": [
        1
      ],
      "year": 2025,
      "originalQuestionYear": null,
      "note": "题文、题图、答案按本地原卷核对；保留原题型及全部小问。"
    },
    "knowledgePoints": [
      "phy-pitch"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 2,
    "unitId": "physics-8a-01",
    "subject": "physics",
    "diagram": "<img src=\"trial-source-assets/c6d9540ef42fd075c99e.png\" width=\"59.0\" height=\"201.0\" alt=\"题目公式或图形\">",
    "questionImages": [
      "trial-source-assets/c6d9540ef42fd075c99e.png"
    ],
    "questionImage": "trial-source-assets/c6d9540ef42fd075c99e.png",
    "signature": "03e3cba934c0fac8f473912bb7f10b13abae4fa9fa521a6c7d859ac7ff3277c4"
  },
  {
    "id": "jnh26-154797-2",
    "sourceId": "154797-2",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "phy-timbre",
    "level": "basic",
    "prompt": "“春天到，春意浓。千山万树绿葱葱，布谷鸟儿声声唱，布谷布谷快播种……”，这是《布谷催春》中跨越千年的天籁。下列相关说法正确的是（　　）",
    "type": "choice",
    "originalType": "choice",
    "options": [
      "布谷鸟不需要振动就能发声",
      "人们根据音色识别布谷鸟声音的",
      "布谷布谷快播种，因声传播不需要介质",
      "人们能听到天籁，是通过固体传播声音的"
    ],
    "answer": 1,
    "explanation": "人辨别布谷鸟的声音主要依靠音色。鸟类发声器官主要是鸣管，其振动产生声音，不能说无需振动；声音需要介质，此情境主要经空气传到人耳。",
    "source": {
      "title": "2025-2026学年第一学期八年级物理第一章《声现象》检测卷",
      "url": "https://szzx100.cn/Item/154797.aspx",
      "documentId": "154797",
      "questionNumber": "2",
      "page": 1,
      "pages": [
        1
      ],
      "year": 2025,
      "originalQuestionYear": null,
      "note": "正确选项B不变。原解析称布谷鸟声带振动不准确；鸟类主要由鸣管发声，应写发声器官振动。本版本已按复核结论修正空格位置/标准答案/解析，原试卷留存可复核。"
    },
    "knowledgePoints": [
      "phy-timbre"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 2,
    "unitId": "physics-8a-01",
    "subject": "physics",
    "signature": "304edcfa25fea3a38505dba1d1875c5d5d8af38cb9fddd50c6c23642a4006537"
  },
  {
    "id": "jnh26-154797-3",
    "sourceId": "154797-3",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "phy-timbre",
    "level": "basic",
    "prompt": "具身智能是利用AI与人形机器人结合发展的技术，使得它们拥有像人一样感知、学习和与环境动态交互的能力。语音交互是其中重要的技术，机器人能分辨主人的声音，主要是依据声音的（　　）",
    "type": "choice",
    "originalType": "choice",
    "options": [
      "音调",
      "响度",
      "音色",
      "传播速度"
    ],
    "answer": 2,
    "explanation": "音色反映声源的特征，机器人根据人声的不同特征分辨主人；音调和响度相同也可能来自不同的人。",
    "source": {
      "title": "2025-2026学年第一学期八年级物理第一章《声现象》检测卷",
      "url": "https://szzx100.cn/Item/154797.aspx",
      "documentId": "154797",
      "questionNumber": "3",
      "page": 1,
      "pages": [
        1
      ],
      "year": 2025,
      "originalQuestionYear": null,
      "note": "题文、题图、答案按本地原卷核对；保留原题型及全部小问。"
    },
    "knowledgePoints": [
      "phy-timbre"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 2,
    "unitId": "physics-8a-01",
    "subject": "physics",
    "signature": "50700e0a9c77759008ac3dc95b8c2d657e77704b7595463a2b7c6c8e6ef45b41"
  },
  {
    "id": "jnh26-154797-4",
    "sourceId": "154797-4",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "phy-timbre",
    "level": "basic",
    "prompt": "如图，汽车利用AI（人工智能）语音助手，实现“人与车”全场景自然交互。在使用该语音助手的过程中，下列说法正确的是（　　）",
    "type": "choice",
    "originalType": "choice",
    "options": [
      "减小音量的实质是降低音调",
      "发出的声音不是由振动产生的",
      "切换不同人的声音，音色不同",
      "识别语音指令，说明声音传递的是能量"
    ],
    "answer": 2,
    "explanation": "切换不同人的声音改变音色；减小音量是降低响度；声音由振动产生；语音指令主要向系统传递信息。",
    "source": {
      "title": "2025-2026学年第一学期八年级物理第一章《声现象》检测卷",
      "url": "https://szzx100.cn/Item/154797.aspx",
      "documentId": "154797",
      "questionNumber": "4",
      "page": 1,
      "pages": [
        1
      ],
      "year": 2025,
      "originalQuestionYear": null,
      "note": "题文、题图、答案按本地原卷核对；保留原题型及全部小问。"
    },
    "knowledgePoints": [
      "phy-timbre"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 2,
    "unitId": "physics-8a-01",
    "subject": "physics",
    "diagram": "<img src=\"trial-source-assets/e144e0ea8f53310b3750.png\" width=\"173.0\" height=\"120.0\" alt=\"题目公式或图形\">",
    "questionImages": [
      "trial-source-assets/e144e0ea8f53310b3750.png"
    ],
    "questionImage": "trial-source-assets/e144e0ea8f53310b3750.png",
    "signature": "873c1234c254b429c26dd3c22fead4e05bc8d19fe21b208312e074f44ce826e0"
  },
  {
    "id": "jnh26-154797-5",
    "sourceId": "154797-5",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "phy-source",
    "level": "basic",
    "prompt": "下列关于声现象的说法，正确的是（　　）",
    "type": "choice",
    "originalType": "choice",
    "options": [
      "图甲中，拨动张紧的橡皮筋，能听到声音，说明声音是由物体的振动产生的",
      "图乙中，逐渐抽出真空罩内的空气，闹钟的铃声逐渐增强",
      "图丙中，用大小不同的力敲击同一个编钟，发出声音的响度相同",
      "图丁中，用超声波清洗机清洗眼镜，说明声可以传递信息"
    ],
    "answer": 0,
    "explanation": "张紧的橡皮筋振动发声，所以A正确。抽气会使铃声减弱；敲击力度不同通常响度不同；超声清洗体现声传递能量。",
    "source": {
      "title": "2025-2026学年第一学期八年级物理第一章《声现象》检测卷",
      "url": "https://szzx100.cn/Item/154797.aspx",
      "documentId": "154797",
      "questionNumber": "5",
      "page": 1,
      "pages": [
        1
      ],
      "year": 2025,
      "originalQuestionYear": null,
      "note": "题文、题图、答案按本地原卷核对；保留原题型及全部小问。"
    },
    "knowledgePoints": [
      "phy-source"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 2,
    "unitId": "physics-8a-01",
    "subject": "physics",
    "diagram": "<img src=\"trial-source-assets/8006dd1d0103f24f002b.png\" width=\"490.0\" height=\"105.0\" alt=\"题目公式或图形\">",
    "questionImages": [
      "trial-source-assets/8006dd1d0103f24f002b.png"
    ],
    "questionImage": "trial-source-assets/8006dd1d0103f24f002b.png",
    "signature": "2bd2128856b50743a84fa3e42ff9f35a373c5c8172bddcad161b89467c1e8e9b"
  },
  {
    "id": "jnh26-154797-6",
    "sourceId": "154797-6",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "phy-noise",
    "level": "basic",
    "prompt": "从物理学角度看，乐音和噪声的主要区别在于（　　）",
    "type": "choice",
    "originalType": "choice",
    "options": [
      "两者在同一种物质中传播的速度不同",
      "两者的响度不同",
      "两者的声源的振动形式不同",
      "两者的振幅不同"
    ],
    "answer": 2,
    "explanation": "从物理学看，乐音的声源振动较有规则，噪声的振动杂乱无规则。它们可具有相同响度或振幅，在相同介质条件下传播速度也不是主要区别。",
    "source": {
      "title": "2025-2026学年第一学期八年级物理第一章《声现象》检测卷",
      "url": "https://szzx100.cn/Item/154797.aspx",
      "documentId": "154797",
      "questionNumber": "6",
      "page": 2,
      "pages": [
        2
      ],
      "year": 2025,
      "originalQuestionYear": null,
      "note": "题文、题图、答案按本地原卷核对；保留原题型及全部小问。"
    },
    "knowledgePoints": [
      "phy-noise"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 2,
    "unitId": "physics-8a-01",
    "subject": "physics",
    "signature": "d25f282f15ebc74e6680950fbded3740e1be860bc58c3f9a97551b57a917cb57"
  },
  {
    "id": "jnh26-154797-7",
    "sourceId": "154797-7",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "phy-pitch",
    "level": "basic",
    "prompt": "张超同学利用声音传感器分别采集到钢琴和长笛演奏某段歌曲时的波形图，如图所示，根据波形图判断下列说法正确的是（　　）",
    "type": "choice",
    "originalType": "choice",
    "options": [
      "两种声音的音色相同",
      "两种声音的音调相同",
      "两种声音的振幅不同",
      "两种声音的响度不同"
    ],
    "answer": 1,
    "explanation": "图中两种波形同时间内周期数相同，所以频率相同、音调相同；波形形状不同说明音色不同。图示振幅相同，不能据此说响度不同。",
    "source": {
      "title": "2025-2026学年第一学期八年级物理第一章《声现象》检测卷",
      "url": "https://szzx100.cn/Item/154797.aspx",
      "documentId": "154797",
      "questionNumber": "7",
      "page": 2,
      "pages": [
        2
      ],
      "year": 2025,
      "originalQuestionYear": null,
      "note": "题文、题图、答案按本地原卷核对；保留原题型及全部小问。"
    },
    "knowledgePoints": [
      "phy-pitch"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 2,
    "unitId": "physics-8a-01",
    "subject": "physics",
    "diagram": "<img src=\"trial-source-assets/75ce60a522f230544d3e.png\" width=\"297.0\" height=\"130.0\" alt=\"题目公式或图形\">",
    "questionImages": [
      "trial-source-assets/75ce60a522f230544d3e.png"
    ],
    "questionImage": "trial-source-assets/75ce60a522f230544d3e.png",
    "signature": "016b1f581a4389d4f165797ccdaa3be31b9d3a236e67725c74729121da0a2091"
  },
  {
    "id": "jnh26-154797-8",
    "sourceId": "154797-8",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "phy-source",
    "level": "basic",
    "prompt": "在探究“声是怎样产生的”实验中，将正在发声的音叉紧靠悬线下的乒乓球，发现乒乓球被多次弹开，这样做是为了（   ）",
    "type": "choice",
    "originalType": "choice",
    "options": [
      "使音叉振动时间延长",
      "使音叉振动尽快停下",
      "把音叉的微小振动放大，便于观察",
      "使声波多次反射形成回声"
    ],
    "answer": 2,
    "explanation": "音叉微小振动不易直接观察，乒乓球被弹开把振动效果放大，这是转换法。",
    "source": {
      "title": "2025-2026学年第一学期八年级物理第一章《声现象》检测卷",
      "url": "https://szzx100.cn/Item/154797.aspx",
      "documentId": "154797",
      "questionNumber": "8",
      "page": 2,
      "pages": [
        2
      ],
      "year": 2025,
      "originalQuestionYear": null,
      "note": "题文、题图、答案按本地原卷核对；保留原题型及全部小问。"
    },
    "knowledgePoints": [
      "phy-source"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 2,
    "unitId": "physics-8a-01",
    "subject": "physics",
    "diagram": "<img src=\"trial-source-assets/d13b7ba6efaac22c165e.png\" width=\"118.0\" height=\"127.0\" alt=\"题目公式或图形\">",
    "questionImages": [
      "trial-source-assets/d13b7ba6efaac22c165e.png"
    ],
    "questionImage": "trial-source-assets/d13b7ba6efaac22c165e.png",
    "signature": "140bd5413356f9b798323f54a17e57cb99cbe50f3c2ce757c7adf0a59f5007d1"
  },
  {
    "id": "jnh26-154797-9",
    "sourceId": "154797-9",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "phy-ultrasound",
    "level": "basic",
    "prompt": "据下图分析，下列说法正确的是（　　）",
    "type": "choice",
    "originalType": "choice",
    "options": [
      "大象之间的“交谈”人都可以听见",
      "静谧的夜晚我们身边的狗有时突然耳朵一竖并转动几下，这可能是狗听到了人听不见的声音",
      "家人之间说悄悄话，身边的狗无动于衷，因为悄悄话狗听不见",
      "因为大象的听觉频率和狗的发声频率没有重叠区，所以狗的叫声大象永远也听不见"
    ],
    "answer": 1,
    "explanation": "从图可见狗的听觉范围比人宽，可以听到人听不到的部分高频声音。大象发声的低频部分人不能听到；听不听到不仅由是否悄悄话决定，狗与大象相应频率范围也并非完全不重叠。",
    "source": {
      "title": "2025-2026学年第一学期八年级物理第一章《声现象》检测卷",
      "url": "https://szzx100.cn/Item/154797.aspx",
      "documentId": "154797",
      "questionNumber": "9",
      "page": 2,
      "pages": [
        2
      ],
      "year": 2025,
      "originalQuestionYear": null,
      "note": "题文、题图、答案按本地原卷核对；保留原题型及全部小问。"
    },
    "knowledgePoints": [
      "phy-ultrasound"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 2,
    "unitId": "physics-8a-01",
    "subject": "physics",
    "diagram": "<img src=\"trial-source-assets/026faf1088b8ef754680.png\" width=\"217.0\" height=\"129.0\" alt=\"题目公式或图形\">",
    "questionImages": [
      "trial-source-assets/026faf1088b8ef754680.png"
    ],
    "questionImage": "trial-source-assets/026faf1088b8ef754680.png",
    "signature": "318996e3da571b0e12c449301055cc8a57ddf1a1c6f521dbc4bc52457eda588a"
  },
  {
    "id": "jnh26-154797-10",
    "sourceId": "154797-10",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "phy-loudness",
    "level": "basic",
    "prompt": "2025年7月20日，火遍全网的“苏超”——江苏省城市足球联赛，扬州队主场对阵南京队。陕西榆林腰鼓队跨越千里，献上精彩表演。头扎白羊肚手巾、身背腰鼓，随着节奏跳跃、旋转，动作刚劲有力，红绸飘舞，彩带飞扬……下列说法正确的是（　　）",
    "type": "choice",
    "originalType": "choice",
    "options": [
      "鼓声是由空气振动产生的",
      "观众通过音调来判断鼓声和锣声",
      "锣鼓声如雷贯耳说明鼓声音调高",
      "敲击鼓面的力越大，鼓声的响度越大"
    ],
    "answer": 3,
    "explanation": "鼓面是声源，鼓面振动发声。敲击力度越大，鼓面振幅通常越大，鼓声响度越大；区分鼓锣靠音色，“如雷贯耳”形容响度。",
    "source": {
      "title": "2025-2026学年第一学期八年级物理第一章《声现象》检测卷",
      "url": "https://szzx100.cn/Item/154797.aspx",
      "documentId": "154797",
      "questionNumber": "10",
      "page": 3,
      "pages": [
        3
      ],
      "year": 2025,
      "originalQuestionYear": null,
      "note": "题文、题图、答案按本地原卷核对；保留原题型及全部小问。"
    },
    "knowledgePoints": [
      "phy-loudness"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 2,
    "unitId": "physics-8a-01",
    "subject": "physics",
    "diagram": "<img src=\"trial-source-assets/7b9a3b8d7398b292033d.png\" width=\"182.0\" height=\"118.0\" alt=\"题目公式或图形\">",
    "questionImages": [
      "trial-source-assets/7b9a3b8d7398b292033d.png"
    ],
    "questionImage": "trial-source-assets/7b9a3b8d7398b292033d.png",
    "signature": "e6d14a1b4deb59fa68cfd2ad115c767361cfd9447ad862309d840ff56f0253e0"
  },
  {
    "id": "jnh26-154797-11",
    "sourceId": "154797-11",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "phy-pitch",
    "level": "basic",
    "prompt": "第九届亚洲冬季运动会在哈尔滨举行，汽车匀速行驶在赛区亚雪公路上，轮胎经过特定设计的凹凸路面时，发出乐音。当轮胎匀速先后经过如图所示的甲、乙两种路面时，发出的声音（　　）",
    "type": "choice",
    "originalType": "choice",
    "options": [
      "频率变大，音调变高",
      "频率变大，音调变低",
      "频率不变，音调不变",
      "频率变小，音调变低"
    ],
    "answer": 0,
    "explanation": "同样车速下经过更密的凹凸路面，单位时间受激振动次数更多，频率变大、音调变高。",
    "source": {
      "title": "2025-2026学年第一学期八年级物理第一章《声现象》检测卷",
      "url": "https://szzx100.cn/Item/154797.aspx",
      "documentId": "154797",
      "questionNumber": "11",
      "page": 3,
      "pages": [
        3
      ],
      "year": 2025,
      "originalQuestionYear": null,
      "note": "题文、题图、答案按本地原卷核对；保留原题型及全部小问。"
    },
    "knowledgePoints": [
      "phy-pitch"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 2,
    "unitId": "physics-8a-01",
    "subject": "physics",
    "diagram": "<img src=\"trial-source-assets/6f3f7b7f325a60dbd982.png\" width=\"541.0\" height=\"46.0\" alt=\"题目公式或图形\">",
    "questionImages": [
      "trial-source-assets/6f3f7b7f325a60dbd982.png"
    ],
    "questionImage": "trial-source-assets/6f3f7b7f325a60dbd982.png",
    "signature": "9aca3ccea860f96ede7c25785fc4d2095d992b281a7bd1e804cde2733b2bddba"
  },
  {
    "id": "jnh26-154797-12",
    "sourceId": "154797-12",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "phy-medium",
    "level": "basic",
    "prompt": "如图所示是贾湖骨笛，它是以鹤类鸟的翅膀骨头制成的，是世界上最早的可吹奏的乐器，比古埃及出现的笛子要早2000年。关于骨笛的说法不正确的是（　　）",
    "type": "choice",
    "originalType": "choice",
    "options": [
      "悠扬的笛声无法在真空中传播",
      "吹奏出的笛声是由于空气柱振动产生的",
      "按住不同的笛孔发出笛声的音调不同",
      "吹奏骨笛发出的音调越高，声音传播的速度越快"
    ],
    "answer": 3,
    "explanation": "骨笛内空气柱振动产生声音，按不同笛孔改变有效空气柱长度而改变音调。真空不能传声；在相同空气条件下，音调高低不会使声速改变，所以D不正确。",
    "source": {
      "title": "2025-2026学年第一学期八年级物理第一章《声现象》检测卷",
      "url": "https://szzx100.cn/Item/154797.aspx",
      "documentId": "154797",
      "questionNumber": "12",
      "page": 3,
      "pages": [
        3
      ],
      "year": 2025,
      "originalQuestionYear": null,
      "note": "题文、题图、答案按本地原卷核对；保留原题型及全部小问。"
    },
    "knowledgePoints": [
      "phy-medium"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 2,
    "unitId": "physics-8a-01",
    "subject": "physics",
    "diagram": "<img src=\"trial-source-assets/792e9dc486114acf65f1.png\" width=\"224.0\" height=\"90.0\" alt=\"题目公式或图形\">",
    "questionImages": [
      "trial-source-assets/792e9dc486114acf65f1.png"
    ],
    "questionImage": "trial-source-assets/792e9dc486114acf65f1.png",
    "signature": "4fd7f767ca100f496a47c679be2d5a59e8ab3f8fca3bbc3941df34b60a1ed451"
  },
  {
    "id": "jnh26-154797-13",
    "sourceId": "154797-13",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "phy-source",
    "level": "basic",
    "prompt": "如图所示，小红敲击音叉发声，再使它与悬挂着的乒乓球      ，观察到乒乓球被弹开，说明声音是由物体      产生的。",
    "type": "fill",
    "originalType": "fill",
    "options": [],
    "answer": "接触；振动",
    "explanation": "发声音叉接触乒乓球后使其弹开，说明音叉在振动，从而说明声音由物体振动产生。",
    "source": {
      "title": "2025-2026学年第一学期八年级物理第一章《声现象》检测卷",
      "url": "https://szzx100.cn/Item/154797.aspx",
      "documentId": "154797",
      "questionNumber": "13",
      "page": 4,
      "pages": [
        4
      ],
      "year": 2025,
      "originalQuestionYear": null,
      "note": "题文、题图、答案按本地原卷核对；保留原题型及全部小问。"
    },
    "knowledgePoints": [
      "phy-source"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 4,
    "unitId": "physics-8a-01",
    "subject": "physics",
    "diagram": "<img src=\"trial-source-assets/2ebad7d17e176a0f7ff2.png\" width=\"132.0\" height=\"88.0\" alt=\"题目公式或图形\">",
    "questionImages": [
      "trial-source-assets/2ebad7d17e176a0f7ff2.png"
    ],
    "questionImage": "trial-source-assets/2ebad7d17e176a0f7ff2.png",
    "fillRule": {
      "kind": "aliases",
      "values": [
        "接触；振动",
        "接触;振动",
        "接触，振动",
        "接触,振动",
        "接触、振动",
        "接触 振动",
        "轻轻接触；振动",
        "轻轻接触;振动",
        "轻轻接触，振动",
        "轻轻接触,振动",
        "轻轻接触、振动",
        "轻轻接触 振动"
      ]
    },
    "signature": "29c4685f5d2cbaf8d146c079caef76e361f5224fe57fa18be6ab97a04b1def73"
  },
  {
    "id": "jnh26-154797-14",
    "sourceId": "154797-14",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "phy-pitch",
    "level": "basic",
    "prompt": "昆虫在飞行时抖动翅膀发出声音，苍蝇每10s翅膀振动3520次，蜜蜂每20s翅膀振动8800次，蚊子每5s翅膀振动3200次，那么它们翅膀振动频率最大的是           ，音调最高的是           。",
    "type": "fill",
    "originalType": "fill",
    "options": [],
    "answer": "蚊子；蚊子",
    "explanation": "频率分别为3520/10=352Hz、8800/20=440Hz、3200/5=640Hz。蚊子频率最大、音调最高。",
    "source": {
      "title": "2025-2026学年第一学期八年级物理第一章《声现象》检测卷",
      "url": "https://szzx100.cn/Item/154797.aspx",
      "documentId": "154797",
      "questionNumber": "14",
      "page": 4,
      "pages": [
        4
      ],
      "year": 2025,
      "originalQuestionYear": null,
      "note": "题文、题图、答案按本地原卷核对；保留原题型及全部小问。"
    },
    "knowledgePoints": [
      "phy-pitch"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 4,
    "unitId": "physics-8a-01",
    "subject": "physics",
    "fillRule": {
      "kind": "aliases",
      "values": [
        "蚊子；蚊子",
        "蚊子;蚊子",
        "蚊子，蚊子",
        "蚊子,蚊子",
        "蚊子、蚊子",
        "蚊子 蚊子"
      ]
    },
    "signature": "d8216375ac41f0b783821ff41c585eee7cfd79aec6d2e16b5d88c112c76ea3d7"
  },
  {
    "id": "jnh26-154797-15",
    "sourceId": "154797-15",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "phy-source",
    "level": "basic",
    "prompt": "2023年5月28日，如图所示的国产大飞机C919首次执飞，此次航班从上海起飞，在首都机场平稳降落。中国大飞机飞出安全，更飞出志气和希望。乘客听到的广播声是扬声器音圈         产生的；为了安静地休息，乘客戴上了耳罩，这是在          减弱噪声。",
    "type": "fill",
    "originalType": "fill",
    "options": [],
    "answer": "振动；人耳处",
    "explanation": "扬声器音圈与相连振膜振动产生广播声。耳罩直接阻止声音进入耳朵，属于在人耳处减弱噪声。",
    "source": {
      "title": "2025-2026学年第一学期八年级物理第一章《声现象》检测卷",
      "url": "https://szzx100.cn/Item/154797.aspx",
      "documentId": "154797",
      "questionNumber": "15",
      "page": 4,
      "pages": [
        4
      ],
      "year": 2025,
      "originalQuestionYear": null,
      "note": "题文、题图、答案按本地原卷核对；保留原题型及全部小问。"
    },
    "knowledgePoints": [
      "phy-source"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 4,
    "unitId": "physics-8a-01",
    "subject": "physics",
    "diagram": "<img src=\"trial-source-assets/437e5e207e45f3bb726e.png\" width=\"236.0\" height=\"120.0\" alt=\"题目公式或图形\">",
    "questionImages": [
      "trial-source-assets/437e5e207e45f3bb726e.png"
    ],
    "questionImage": "trial-source-assets/437e5e207e45f3bb726e.png",
    "fillRule": {
      "kind": "aliases",
      "values": [
        "振动；人耳处",
        "振动;人耳处",
        "振动，人耳处",
        "振动,人耳处",
        "振动、人耳处",
        "振动 人耳处",
        "振动；人耳",
        "振动;人耳",
        "振动，人耳",
        "振动,人耳",
        "振动、人耳",
        "振动 人耳"
      ]
    },
    "signature": "cbafd4fddc6b9ec90c429858862ee078b08be7f4e9125151d9be19491ad71dc0"
  },
  {
    "id": "jnh26-154797-16",
    "sourceId": "154797-16",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "phy-source",
    "level": "basic",
    "prompt": "用手拨动绷紧的橡皮筋，橡皮筋嗡嗡作响时，同时观察到橡皮筋变“胖”变“虚”了，这说明橡皮筋在      ；说话时声带在      。大量的观察、分析表明，声音是由物体的      产生的。请你再列举一个实例说明发声体在振动：      。",
    "type": "fill",
    "originalType": "fill",
    "options": [],
    "answer": "振动；振动；振动；发声音叉将接触的乒乓球弹开",
    "explanation": "橡皮筋变虚、变胖是快速往复振动的视觉效果；声带振动发声。共同结论是声音由物体振动产生。实例可举正在发声的音叉接触乒乓球把球弹开，或发声的音叉接触水面激起水花。",
    "source": {
      "title": "2025-2026学年第一学期八年级物理第一章《声现象》检测卷",
      "url": "https://szzx100.cn/Item/154797.aspx",
      "documentId": "154797",
      "questionNumber": "16",
      "page": 4,
      "pages": [
        4
      ],
      "year": 2025,
      "originalQuestionYear": null,
      "note": "题文、题图、答案按本地原卷核对；保留原题型及全部小问。"
    },
    "knowledgePoints": [
      "phy-source"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 4,
    "unitId": "physics-8a-01",
    "subject": "physics",
    "diagram": "<img src=\"trial-source-assets/b5abe2ba729aae4fe8ce.png\" width=\"174.0\" height=\"156.0\" alt=\"题目公式或图形\">",
    "questionImages": [
      "trial-source-assets/b5abe2ba729aae4fe8ce.png"
    ],
    "questionImage": "trial-source-assets/b5abe2ba729aae4fe8ce.png",
    "fillRule": {
      "kind": "aliases",
      "values": [
        "振动；振动；振动；发声音叉将接触的乒乓球弹开",
        "振动;振动;振动;发声音叉将接触的乒乓球弹开",
        "振动，振动，振动，发声音叉将接触的乒乓球弹开",
        "振动,振动,振动,发声音叉将接触的乒乓球弹开",
        "振动、振动、振动、发声音叉将接触的乒乓球弹开",
        "振动 振动 振动 发声音叉将接触的乒乓球弹开",
        "振动；振动；振动；发声音叉接触水面激起水花",
        "振动;振动;振动;发声音叉接触水面激起水花",
        "振动，振动，振动，发声音叉接触水面激起水花",
        "振动,振动,振动,发声音叉接触水面激起水花",
        "振动、振动、振动、发声音叉接触水面激起水花",
        "振动 振动 振动 发声音叉接触水面激起水花",
        "振动；振动；振动；发声的音叉接触水面激起水花",
        "振动;振动;振动;发声的音叉接触水面激起水花",
        "振动，振动，振动，发声的音叉接触水面激起水花",
        "振动,振动,振动,发声的音叉接触水面激起水花",
        "振动、振动、振动、发声的音叉接触水面激起水花",
        "振动 振动 振动 发声的音叉接触水面激起水花",
        "振动；振动；振动；敲鼓时鼓面振动",
        "振动;振动;振动;敲鼓时鼓面振动",
        "振动，振动，振动，敲鼓时鼓面振动",
        "振动,振动,振动,敲鼓时鼓面振动",
        "振动、振动、振动、敲鼓时鼓面振动",
        "振动 振动 振动 敲鼓时鼓面振动"
      ]
    },
    "signature": "408be2c774f3b361290703ad794774289469ea760ff2c3164bf87969a0a19ba2"
  },
  {
    "id": "jnh26-154797-17",
    "sourceId": "154797-17",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "phy-medium",
    "level": "basic",
    "prompt": "如图所示，将正在响铃的闹钟放在玻璃罩中，用抽气机将玻璃罩内的空气慢慢抽出，我们听到闹铃声的响度越来越小，说明      ，进一步可推理得出真空      （选填“能”或“不能”）传声。",
    "type": "fill",
    "originalType": "fill",
    "options": [],
    "answer": "声音传播需要介质；不能",
    "explanation": "抽出空气使声音越来越弱，说明传播需要介质；进一步推理理想真空不能传声。",
    "source": {
      "title": "2025-2026学年第一学期八年级物理第一章《声现象》检测卷",
      "url": "https://szzx100.cn/Item/154797.aspx",
      "documentId": "154797",
      "questionNumber": "17",
      "page": 4,
      "pages": [
        4
      ],
      "year": 2025,
      "originalQuestionYear": null,
      "note": "题文、题图、答案按本地原卷核对；保留原题型及全部小问。"
    },
    "knowledgePoints": [
      "phy-medium"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 4,
    "unitId": "physics-8a-01",
    "subject": "physics",
    "diagram": "<img src=\"trial-source-assets/cba8219e52c43d7e7b2a.png\" width=\"168.0\" height=\"122.0\" alt=\"题目公式或图形\">",
    "questionImages": [
      "trial-source-assets/cba8219e52c43d7e7b2a.png"
    ],
    "questionImage": "trial-source-assets/cba8219e52c43d7e7b2a.png",
    "fillRule": {
      "kind": "aliases",
      "values": [
        "声音传播需要介质；不能",
        "声音传播需要介质;不能",
        "声音传播需要介质，不能",
        "声音传播需要介质,不能",
        "声音传播需要介质、不能",
        "声音传播需要介质 不能",
        "声音的传播需要介质；不能",
        "声音的传播需要介质;不能",
        "声音的传播需要介质，不能",
        "声音的传播需要介质,不能",
        "声音的传播需要介质、不能",
        "声音的传播需要介质 不能",
        "声音传播需要空气；不能",
        "声音传播需要空气;不能",
        "声音传播需要空气，不能",
        "声音传播需要空气,不能",
        "声音传播需要空气、不能",
        "声音传播需要空气 不能",
        "空气可以传声；不能",
        "空气可以传声;不能",
        "空气可以传声，不能",
        "空气可以传声,不能",
        "空气可以传声、不能",
        "空气可以传声 不能",
        "声音可以在空气中传播；不能",
        "声音可以在空气中传播;不能",
        "声音可以在空气中传播，不能",
        "声音可以在空气中传播,不能",
        "声音可以在空气中传播、不能",
        "声音可以在空气中传播 不能"
      ]
    },
    "signature": "ce5f3822785ea5c0263c0f1575aa1c3ddcd55f126cbaea2e1eb1442f5e11af76"
  },
  {
    "id": "jnh26-154797-18",
    "sourceId": "154797-18",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "phy-pitch",
    "level": "basic",
    "prompt": "如图，让弹性薄片在书页上刮动（选用纸页较厚实的书），可以听到弹性薄片振动发出的声音，可视为弹性薄片每滑过一页便振动一次，当弹性薄片迅速在书页上刮动时，可以听到“吱……吱……”的响声，这时弹性薄片振动的频率           ，音调           ；当薄片慢慢地在书上刮动时，则听到“晰……晰……”的响声，这时弹性薄片振动的频率           ，音调           。实验说明音调的高低是由           来决定的。",
    "type": "fill",
    "originalType": "fill",
    "options": [],
    "answer": "高；高；低；低；振动频率",
    "explanation": "每滑过一页振动一次，快速刮动单位时间滑过页数更多，频率较高、音调较高；慢刮频率较低、音调较低。音调由振动频率决定。",
    "source": {
      "title": "2025-2026学年第一学期八年级物理第一章《声现象》检测卷",
      "url": "https://szzx100.cn/Item/154797.aspx",
      "documentId": "154797",
      "questionNumber": "18",
      "page": 5,
      "pages": [
        5
      ],
      "year": 2025,
      "originalQuestionYear": null,
      "note": "题文、题图、答案按本地原卷核对；保留原题型及全部小问。"
    },
    "knowledgePoints": [
      "phy-pitch"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 4,
    "unitId": "physics-8a-01",
    "subject": "physics",
    "diagram": "<img src=\"trial-source-assets/10ff1dab55c44acb4137.png\" width=\"104.0\" height=\"103.0\" alt=\"题目公式或图形\">",
    "questionImages": [
      "trial-source-assets/10ff1dab55c44acb4137.png"
    ],
    "questionImage": "trial-source-assets/10ff1dab55c44acb4137.png",
    "fillRule": {
      "kind": "aliases",
      "values": [
        "高；高；低；低；振动频率",
        "高;高;低;低;振动频率",
        "高，高，低，低，振动频率",
        "高,高,低,低,振动频率",
        "高、高、低、低、振动频率",
        "高 高 低 低 振动频率",
        "高；高；低；低；频率",
        "高;高;低;低;频率",
        "高，高，低，低，频率",
        "高,高,低,低,频率",
        "高、高、低、低、频率",
        "高 高 低 低 频率",
        "高；高；小；低；振动频率",
        "高;高;小;低;振动频率",
        "高，高，小，低，振动频率",
        "高,高,小,低,振动频率",
        "高、高、小、低、振动频率",
        "高 高 小 低 振动频率",
        "高；高；小；低；频率",
        "高;高;小;低;频率",
        "高，高，小，低，频率",
        "高,高,小,低,频率",
        "高、高、小、低、频率",
        "高 高 小 低 频率",
        "大；高；低；低；振动频率",
        "大;高;低;低;振动频率",
        "大，高，低，低，振动频率",
        "大,高,低,低,振动频率",
        "大、高、低、低、振动频率",
        "大 高 低 低 振动频率",
        "大；高；低；低；频率",
        "大;高;低;低;频率",
        "大，高，低，低，频率",
        "大,高,低,低,频率",
        "大、高、低、低、频率",
        "大 高 低 低 频率",
        "大；高；小；低；振动频率",
        "大;高;小;低;振动频率",
        "大，高，小，低，振动频率",
        "大,高,小,低,振动频率",
        "大、高、小、低、振动频率",
        "大 高 小 低 振动频率",
        "大；高；小；低；频率",
        "大;高;小;低;频率",
        "大，高，小，低，频率",
        "大,高,小,低,频率",
        "大、高、小、低、频率",
        "大 高 小 低 频率"
      ]
    },
    "signature": "eba00f5dee1bed964be2057b4183e2017647f01b8c6c6111a1244da96d461f41"
  },
  {
    "id": "jnh26-154797-19",
    "sourceId": "154797-19",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "phy-noise",
    "level": "basic",
    "prompt": "如图所示是小丽从示波器观察铁钉刮玻璃时产生的噪声波形，并与音叉声音的波形比较，从图形可知：           图是音叉声音的波形；           图是铁钉刮玻璃时产生的噪声波形。",
    "type": "fill",
    "originalType": "fill",
    "options": [],
    "answer": "甲；乙",
    "explanation": "甲图波形有规则，是音叉的声音；乙图杂乱无规则，是刮玻璃产生的噪声。",
    "source": {
      "title": "2025-2026学年第一学期八年级物理第一章《声现象》检测卷",
      "url": "https://szzx100.cn/Item/154797.aspx",
      "documentId": "154797",
      "questionNumber": "19",
      "page": 5,
      "pages": [
        5
      ],
      "year": 2025,
      "originalQuestionYear": null,
      "note": "题文、题图、答案按本地原卷核对；保留原题型及全部小问。"
    },
    "knowledgePoints": [
      "phy-noise"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 4,
    "unitId": "physics-8a-01",
    "subject": "physics",
    "diagram": "<img src=\"trial-source-assets/25e1482d2616285313ae.png\" width=\"259.0\" height=\"117.0\" alt=\"题目公式或图形\">",
    "questionImages": [
      "trial-source-assets/25e1482d2616285313ae.png"
    ],
    "questionImage": "trial-source-assets/25e1482d2616285313ae.png",
    "fillRule": {
      "kind": "aliases",
      "values": [
        "甲；乙",
        "甲;乙",
        "甲，乙",
        "甲,乙",
        "甲、乙",
        "甲 乙"
      ]
    },
    "signature": "3c3f537ee58cc97a2bf5823e5f5f8d8b49152b4a4c335f427113267151c49baa"
  },
  {
    "id": "jnh26-154797-20",
    "sourceId": "154797-20",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "phy-source",
    "level": "improved",
    "prompt": "为研究声音是如何产生的，小明同学进行系列的实验研究。\n(1)如图甲所示，用发声的音叉接触竖直悬挂的乒乓球时，乒乓球会被弹起，这个现象说明           ；\n(2)如图乙所示，敲击右边的音叉，左边完全相同的音叉会把乒乓球弹起，这个现象可以说明           、           。\n(3)若在月球上做上述甲、乙两个实验，           实验乒乓球会弹起。\n(4)石头落入水中，产生的水波向四周传播；发声的音叉接触水面，激起水波向四周传播。通过水波来研究声波，这种研究问题的方法为___________。（选填字母）\nA．理想实验法　B．类比法　C．控制变量法　D．转换法",
    "type": "solution",
    "originalType": "experiment",
    "options": [],
    "answer": "物体振动；空气能传声；声有能量；甲；B（类比法）",
    "explanation": "（1）音叉弹开乒乓球说明物体振动发声。（2）另一个音叉在空气中被激起振动并推动球，说明空气能传声、声有能量。（3）月球上接触弹球的甲实验仍可进行；分离音叉不能经空气传声。（4）用水波的传播来帮助理解声波，是类比法，选B。",
    "source": {
      "title": "2025-2026学年第一学期八年级物理第一章《声现象》检测卷",
      "url": "https://szzx100.cn/Item/154797.aspx",
      "documentId": "154797",
      "questionNumber": "20",
      "page": 5,
      "pages": [
        5
      ],
      "year": 2025,
      "originalQuestionYear": null,
      "note": "题文、题图、答案按本地原卷核对；保留原题型及全部小问。"
    },
    "knowledgePoints": [
      "phy-source"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 10,
    "unitId": "physics-8a-01",
    "subject": "physics",
    "diagram": "<img src=\"trial-source-assets/87fb07d947c790f03733.png\" width=\"281.0\" height=\"126.0\" alt=\"题目公式或图形\">",
    "questionImages": [
      "trial-source-assets/87fb07d947c790f03733.png"
    ],
    "questionImage": "trial-source-assets/87fb07d947c790f03733.png",
    "signature": "1a99100f94e48135ffc2d491aa872324f9e80b743e5bbb1920ed80f8652a4a12"
  },
  {
    "id": "jnh26-154797-21",
    "sourceId": "154797-21",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "phy-pitch",
    "level": "improved",
    "prompt": "小华在“探究音调与哪些因素有关”的实验中，器材有纸盒和一些长短、粗细、材料不同的琴弦。琴弦的长度、材料如图1所示，琴弦的直径关系为\\({ \\rm{ a } }={ \\rm{ c } }={ \\rm{ d } } < { \\rm{ b } }\\)，且每根琴弦固定在“音箱”上的松紧程度一致。\n(1)若选择琴弦a和琴弦      ，则可以探究音调高低与材料的关系。\n(2)为了探究音调高低与长度的关系，小华      （选填“能”或“不能”）选择琴弦c和d进行实验，因为      。\n(3)小华查询相关资料得知，琴弦的振动频率与琴弦长度的关系如图2所示，则琴弦      振动时比琴弦a振动时发出声音的音调高。",
    "type": "solution",
    "originalType": "experiment",
    "options": [],
    "answer": "c；不能，材料不同；d",
    "explanation": "（1）a、c等长等粗而材料不同，选c。（2）c、d材料不同，不能只用它们研究长度影响。（3）d与a材料、直径相同而更短，频率更高，音调更高。",
    "source": {
      "title": "2025-2026学年第一学期八年级物理第一章《声现象》检测卷",
      "url": "https://szzx100.cn/Item/154797.aspx",
      "documentId": "154797",
      "questionNumber": "21",
      "page": 6,
      "pages": [
        6
      ],
      "year": 2025,
      "originalQuestionYear": null,
      "note": "题文、题图、答案按本地原卷核对；保留原题型及全部小问。"
    },
    "knowledgePoints": [
      "phy-pitch"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 10,
    "unitId": "physics-8a-01",
    "subject": "physics",
    "diagram": "<img src=\"trial-source-assets/9dcfb596ca65877631e4.png\" width=\"354.0\" height=\"124.0\" alt=\"题目公式或图形\">",
    "questionImages": [
      "trial-source-assets/9dcfb596ca65877631e4.png"
    ],
    "questionImage": "trial-source-assets/9dcfb596ca65877631e4.png",
    "signature": "514537823b1098cffdd3fc1b79906aa14e9f8fba1fdc1a2b7368a337dcaed1e0"
  },
  {
    "id": "jnh26-154797-22",
    "sourceId": "154797-22",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "phy-pitch",
    "level": "improved",
    "prompt": "班里要举行一场“自制乐器”的小型音乐会，小东同学准备自制“水瓶琴”出场。\n(1)如图所示，他从左至右依次敲击3个瓶子，发出的声音为“1（do）”、“3（mi）”、“5（sol）”音调逐渐变高，          （选填“瓶子和水”或“空气柱”）振动发声。\n(2)请你画出剩余两个水瓶的水面大致高度。（液体涂黑）\n(3)小东由此联想到，往保温瓶里灌开水的过程中，听声音就能判断壶里的水位的高低，因为           。",
    "type": "solution",
    "originalType": "experiment",
    "options": [],
    "answer": "瓶子和水；后两瓶水位依次降低；灌水时空气柱变短，音调升高",
    "explanation": "（1）敲击时瓶子和水共同振动。（2）想从左到右音调越来越高，水量应逐渐减少：中间瓶水位低于左瓶，右瓶低于中间瓶。（3）灌水使瓶内空气柱逐渐变短，频率变高、音调升高。",
    "source": {
      "title": "2025-2026学年第一学期八年级物理第一章《声现象》检测卷",
      "url": "https://szzx100.cn/Item/154797.aspx",
      "documentId": "154797",
      "questionNumber": "22",
      "page": 6,
      "pages": [
        6
      ],
      "year": 2025,
      "originalQuestionYear": null,
      "note": "题文、题图、答案按本地原卷核对；保留原题型及全部小问。"
    },
    "knowledgePoints": [
      "phy-pitch"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 10,
    "unitId": "physics-8a-01",
    "subject": "physics",
    "diagram": "<img src=\"trial-source-assets/8ddecb0d05ef6f12a373.png\" width=\"87.0\" height=\"91.0\" alt=\"题目公式或图形\">",
    "questionImages": [
      "trial-source-assets/8ddecb0d05ef6f12a373.png"
    ],
    "questionImage": "trial-source-assets/8ddecb0d05ef6f12a373.png",
    "signature": "43afcdb6b02b917bc2788804b4c04c6daead45e55680b8f2574b1640f03a900e"
  },
  {
    "id": "jnh26-154797-23",
    "sourceId": "154797-23",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "phy-echo",
    "level": "improved",
    "prompt": "为探究声音的传播特点，小明同学进行实验研究。在玻璃圆筒内放一块机械表，当耳朵水平移动离开玻璃圆筒口一段距离后，图甲所示的位置恰好听不见表声；在玻璃圆筒口正上方放一块镜子，调整镜子的角度直到眼睛能从镜面里看到表，如图乙所示，此时耳朵又能清晰地听见表声了，再换用其他物体得到实验结果如下表。\n(1)用海绵代替镜子，听见的声音明显减弱，说明海绵反射声音的能力      于镜子；（选填“强”或“弱”）\n(2)带孔泡沫吸收声音的能力      （选填“强”或“弱”）于无孔泡沫；\n(3)猜想一个有关小孔吸音能力的影响因素，如：小孔的数量、      等；\n(4)下列例子中能减小声音的反射的有（　　）\nA．音乐厅里修得凹凸不平的墙壁\nB．北京天坛公园的回音壁\nC．大雪天后四处铺满的厚厚雪花\nD．窗户上安装的双层玻璃",
    "type": "solution",
    "originalType": "experiment",
    "options": [],
    "answer": "弱；强；小孔大小/形状；AC",
    "explanation": "（1）同样布置海绵使接收声减弱，反射能力弱于镜子。（2）带孔泡沫使接收声更弱，按实验条件可判断其吸声能力更强。（3）还可考虑孔的大小、形状。（4）按题意选A、C：专门设计的凹凸墙面能散射声，结合吸声材料减小集中反射；疏松多孔的积雪有吸声作用。回音壁加强反射。双层玻璃主要讨论隔声，普通中空玻璃不必是真空，不能据此说它靠真空减少反射。",
    "source": {
      "title": "2025-2026学年第一学期八年级物理第一章《声现象》检测卷",
      "url": "https://szzx100.cn/Item/154797.aspx",
      "documentId": "154797",
      "questionNumber": "23",
      "page": 6,
      "pages": [
        6
      ],
      "year": 2025,
      "originalQuestionYear": null,
      "note": "AC符合原题意；解析称双层玻璃中间必为真空不准确，普通中空玻璃含空气或惰性气体。粗糙墙面主要涉及散射/吸声设计，不应笼统说所有凹凸墙面都吸收声能。本版本已按复核结论修正空格位置/标准答案/解析，原试卷留存可复核。"
    },
    "knowledgePoints": [
      "phy-echo"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 10,
    "unitId": "physics-8a-01",
    "subject": "physics",
    "diagram": "<img src=\"trial-source-assets/trial-table-114c9a5cb3115e68.png\" width=\"468\" height=\"106\" alt=\"题目数据表\"><img src=\"trial-source-assets/6f0d3fe5549366a59f4a.png\" width=\"260.0\" height=\"161.0\" alt=\"题目公式或图形\">",
    "questionImages": [
      "trial-source-assets/trial-table-114c9a5cb3115e68.png",
      "trial-source-assets/6f0d3fe5549366a59f4a.png"
    ],
    "questionImage": "trial-source-assets/trial-table-114c9a5cb3115e68.png",
    "signature": "07139544116a93dc1bc1726ed3cb04a4d00869b820782ccdf4627fb32746e540"
  },
  {
    "id": "jnh26-154797-25",
    "sourceId": "154797-25",
    "bankRevision": "jiangnanhui-trial-20261130-v1",
    "topic": "phy-echo",
    "level": "improved",
    "prompt": "有一山谷宽度为1700m，两旁都是竖直峭壁，在山谷内敲打石块，2s后听到从左边峭壁反射回来的第一次回声，声音传播的路径如图所示，当时的声速为340m/s。求：\n(1)敲石处距左边峭壁的距离；\n(2)敲石处距右边峭壁的距离；\n(3)敲打石块后多长时间听到从右边峭壁反射回的第一次回声。",
    "type": "solution",
    "originalType": "solution",
    "options": [],
    "answer": "340m；1360m；8s",
    "explanation": "回声的传播路程是声源到峭壁距离的2倍。（1）左距=340×2/2=340m。（2）右距=1700−340=1360m。（3）右侧回声时间=2×1360/340=8s。",
    "source": {
      "title": "2025-2026学年第一学期八年级物理第一章《声现象》检测卷",
      "url": "https://szzx100.cn/Item/154797.aspx",
      "documentId": "154797",
      "questionNumber": "25",
      "page": 7,
      "pages": [
        7
      ],
      "year": 2025,
      "originalQuestionYear": null,
      "note": "题文、题图、答案按本地原卷核对；保留原题型及全部小问。"
    },
    "knowledgePoints": [
      "phy-echo"
    ],
    "application": true,
    "reviewStatus": "verified",
    "minutes": 10,
    "unitId": "physics-8a-01",
    "subject": "physics",
    "diagram": "<img src=\"trial-source-assets/90d11b8c88898aa0c613.png\" width=\"379.0\" height=\"137.0\" alt=\"题目公式或图形\">",
    "questionImages": [
      "trial-source-assets/90d11b8c88898aa0c613.png"
    ],
    "questionImage": "trial-source-assets/90d11b8c88898aa0c613.png",
    "signature": "9f98146756f14b484ea6a355356c9664fb564d3e2e05ee0f73b6beea1b0503b4"
  }
];
 const clone=value=>JSON.parse(JSON.stringify(value));
 function questions(nodeId){const selected=forNode(nodeId);return selected?clone(selected.questions.filter(q=>q.topic===nodeId&&q.application)):[];}
 function baseBank(unit){if(unit==='physics-8a-04')return thermal()?.bank(unit)||null;if(!units[unit])return null;return {unit,subject:unit.startsWith('math')?'math':'physics',revision,variableCount:true,nodes:units[unit].slice(),questions:clone(data.filter(q=>q.unitId===unit))};}
 function bank(unit){const base=baseBank(unit),pack=additional();if(!pack?.has(unit))return base;const old=base||native()?.bank(unit);return pack.bank(unit,base?base:old?{...old,preserveDiagnostics:true}:null);}
 function forNode(nodeId){const unit=Object.keys(units).find(id=>units[id].includes(nodeId))||additional()?.unitForNode(nodeId);if(unit)return bank(unit);const extra=thermal()?.bank('physics-8a-04');return extra?.nodes.includes(nodeId)?bank('physics-8a-04'):null;}
 return {revision,bank,questions,forNode};
});
