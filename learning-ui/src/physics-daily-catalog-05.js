// Reviewed physics-8a-05 source excerpts; phy-length retains its accepted legacy sets.
export default [
  {
    "unitId": "physics-8a-05",
    "nodeId": "phy-error",
    "title": "误差不是错误",
    "profiles": [
      {
        "id": "jnhphysics-157008-7",
        "hash": "1cd1a1c8",
        "slot": 0,
        "type": "choice",
        "reason": "基础辨析：误差不可消除，更精密的仪器只能减小误差。",
        "rubric": "选B得2分；其他选项、多选或未答得0分，不要求步骤。"
      },
      {
        "id": "jnhphysics-171019-focus1-variant-1-2",
        "hash": "2695750f",
        "slot": 0,
        "type": "choice",
        "reason": "原题标记phy-length；所选内容实际考查误差不是错误。基础辨析：正确测量仍有误差，多次测量求平均值可减小估读误差。",
        "rubric": "选C得2分；其他选项、多选或未答得0分，不要求步骤。"
      },
      {
        "id": "jnhphysics-157007-15",
        "hash": "620b3239",
        "slot": 1,
        "type": "fill",
        "reason": "基础数据筛查与求平均，保留原题四空。",
        "rubric": "按题干空序，全部答对“5.93cm；1mm；多次测量求平均值；5.73”得2分，否则0分。接受等价单位、科学记数法及物理含义相同的表述；题干已给单位不必重复。",
        "sourcePart": "全题；规范填空标记",
        "prompt": "用一把刻度尺测量物体长度，记录为5.72cm、5.73cm、5.93cm、5.73cm。明显错误的数据是_____；刻度尺的分度值是_____；为减小误差可采用_____的方法，所得平均值为_____cm。",
        "answer": "5.93cm；1mm；多次测量求平均值；5.73",
        "explanation": "5.93cm偏离其他数据，应剔除；有效数据估读到0.01cm，对应分度值1mm。平均值(5.72+5.73+5.73)/3≈5.73cm。",
        "diagram": "",
        "questionImages": []
      },
      {
        "id": "jnhphysics-98283-14",
        "hash": "18dfd36e",
        "slot": 1,
        "type": "fill",
        "reason": "基础：排除异常记录，四次有效读数求平均并保留原精度。",
        "rubric": "按题干空序，全部答对“14.82cm；14.72cm”得2分，否则0分。接受等价单位、科学记数法及物理含义相同的表述；题干已给单位不必重复。"
      },
      {
        "id": "jnhphysics-171019-focus1-variant-1-1",
        "hash": "e99d96fc",
        "slot": 2,
        "type": "solution",
        "reason": "原题标记phy-length；所选内容实际考查误差不是错误。选择题改为基础手写计算，检验排除错误数据后求平均。",
        "rubric": "指出18.10cm应排除得0.5分；写出三个有效值相加除以3得0.5分；结果18.50cm得1分，其中数值0.5分、正确单位和小数位0.5分。各项独立，接受等价单位。",
        "sourcePart": "原选择题情境改为手写：只问错误数据及最终长度",
        "prompt": "小明四次测量物理课本宽度，结果为18.51cm、18.50cm、18.10cm、18.50cm。指出明显错误的数据，并写出求最终测量结果的计算过程。",
        "answer": "排除18.10cm；(18.51+18.50+18.50)/3≈18.50cm。",
        "explanation": "18.10cm明显偏离其余记录；只对三次有效测量求平均，结果保留到0.01cm。",
        "diagram": "",
        "questionImages": []
      },
      {
        "id": "jnhphysics-157007-23",
        "hash": "4110a5be",
        "slot": 2,
        "type": "solution",
        "reason": "原题标记phy-length；所选内容实际考查误差不是错误。仅取纸厚的三次有效测量，补充说明求平均的目的，不涉及累积测量装置。",
        "rubric": "列出三数之和除以3得0.5分；0.087mm得0.5分；说明可减小误差得0.5分；说明不能消除误差得0.5分。各项独立。",
        "sourcePart": "第（2）问末空改为手写计算，并补充求平均的目的；去掉表格和其他小问",
        "prompt": "某同学三次测得一张纸的厚度为0.086mm、0.088mm、0.087mm。写出最终厚度的计算过程，并说明多次测量求平均值能否消除误差。",
        "answer": "平均厚度0.087mm；求平均值可以减小误差，不能消除误差。",
        "explanation": "(0.086+0.088+0.087)/3=0.087mm。正确测量仍有误差，求平均值只能减小误差。",
        "diagram": "",
        "questionImages": []
      },
      {
        "id": "jnhphysics-98284-1",
        "hash": "21861e92",
        "slot": 3,
        "type": "solution",
        "reason": "提高：区分记录精度不合要求与明显离群数据，再计算并解释剩余差异。",
        "rubric": "指出4.215cm得0.5分并解释多估读一位得0.5分；指出4.53cm得0.5分并说明明显偏离得0.5分；正确平均算式0.5分，4.23cm（精度、单位正确）0.5分；判断不都是错误0.5分，联系正确测量仍有估读误差说明理由0.5分。",
        "sourcePart": "原选择题改为手写数据分析；补充不能把合理差异都判为错误的理由",
        "prompt": "哲贤用分度值1mm的刻度尺测量长度，五次记录为4.22cm、4.23cm、4.215cm、4.53cm、4.23cm。指出不宜采用的两条记录并分别说明理由，计算最终长度；其余有效数据略有不同，是否都属于错误？说明理由。",
        "answer": "不采用4.215cm（多估读一位）和4.53cm（明显离群）；长度4.23cm；有效数据的微小差异属于测量误差，不应都判为错误。",
        "explanation": "毫米刻度尺记录到0.01cm。有效数据平均值(4.22+4.23+4.23)/3≈4.23cm；正确测量也存在估读等造成的误差。",
        "diagram": "",
        "questionImages": []
      },
      {
        "id": "jnhphysics-171019-focus1-example-2",
        "hash": "4e64944c",
        "slot": 3,
        "type": "solution",
        "reason": "原题标记phy-length；所选内容实际考查误差不是错误。提高：独立摘取袖长测量，识别精度不合要求的记录，分析保留位数及误差。",
        "rubric": "找出58.8cm得0.5分，说明少记录一位且不采用得0.5分；有效四数之和除以4得1分；58.83cm得1分（数值0.5分、单位0.5分）；说明保留两位小数与原记录精度一致得0.5分；说明减小而不能消除误差得0.5分。",
        "sourcePart": "仅第（2）问改为手写分析，补充记录精度与求平均作用；移除第（1）问题图",
        "prompt": "小波用同一把刻度尺测量袖长，五次记录为58.84cm、58.83cm、58.8cm、58.84cm、58.82cm。哪条记录的精度与其他记录不一致？应怎样处理？计算最终袖长，说明结果应保留的小数位数，以及求平均值对误差的作用。",
        "answer": "58.8cm少记录一位，本题不采用；袖长58.83cm，保留两位小数；求平均值只能减小误差，不能消除误差。",
        "explanation": "其余记录到0.01cm，58.8cm的记录精度不一致。四次有效值平均为58.8325cm，按原精度记为58.83cm。",
        "diagram": "",
        "questionImages": []
      }
    ]
  },
  {
    "unitId": "physics-8a-05",
    "nodeId": "phy-time",
    "title": "计时与累积测量",
    "profiles": [
      {
        "id": "jnhphysics-157007-6",
        "hash": "da604562",
        "slot": 0,
        "type": "choice",
        "reason": "基础时间量级估测：心跳一次约1s。",
        "rubric": "选C得2分；其他选项、多选或未答得0分，不要求步骤。"
      },
      {
        "id": "jnhphysics-170699-regular-2",
        "hash": "b2ee8ce6",
        "slot": 0,
        "type": "choice",
        "reason": "原题标记phy-length；所选内容实际考查计时与累积测量。基础时间估测：脉搏一次约0.8s合理，中学生百米8s明显不合理；长度估测为已学先修。",
        "rubric": "选D得2分；其他选项、多选或未答得0分，不要求步骤。"
      },
      {
        "id": "jnhphysics-170699-regular-4",
        "hash": "93e452b",
        "slot": 1,
        "type": "fill",
        "reason": "原题标记phy-length；所选内容实际考查计时与累积测量。基础停表读数，裁出乙图并保留两个放大表盘。",
        "rubric": "按题干空序，全部答对“92”得2分，否则0分。接受等价单位、科学记数法及物理含义相同的表述；题干已给单位不必重复。",
        "sourcePart": "仅乙图停表读数；去掉长度测量",
        "prompt": "图中停表的读数为_____s。",
        "answer": "92",
        "explanation": "小盘在1～2min之间且已过1.5min；大盘读32s，所以总时间1×60+32=92s。",
        "diagram": "<img src=\"jiangnanhui-source-assets/physics/daily-all-05-170699-regular-4.png\" alt=\"计时表盘\">",
        "questionImages": [
          "jiangnanhui-source-assets/physics/daily-all-05-170699-regular-4.png"
        ],
        "figureCrop": {
          "file": "daily-all-05-170699-regular-4.png",
          "source": "fa3150f4a3031a84680382f8.png",
          "sourceSHA256": "fa3150f4a3031a84680382f8671fc3dd8ff3fd7de0fd1df1a22f5a81de4cd3e4",
          "box": [
            860,
            0,
            1435,
            548
          ],
          "coordinateSystem": "left,top,right,bottom; source pixels",
          "originalSize": [
            1435,
            548
          ]
        }
      },
      {
        "id": "jnhphysics-170699-regular-6",
        "hash": "e2c2cc8a",
        "slot": 1,
        "type": "fill",
        "reason": "原题标记phy-length；所选内容实际考查计时与累积测量。基础双表盘读取，保留分与秒的两个空。",
        "rubric": "按题干空序，全部答对“5；38.5”得2分，否则0分。接受等价单位、科学记数法及物理含义相同的表述；题干已给单位不必重复。",
        "sourcePart": "仅图乙停表；去掉甲图刻度尺",
        "prompt": "图中机械停表的读数是_____min_____s。",
        "answer": "5；38.5",
        "explanation": "小盘过5.5min但未到6min，大盘应读38.5s，读数为5min38.5s。",
        "diagram": "<img src=\"jiangnanhui-source-assets/physics/daily-all-05-170699-regular-6.png\" alt=\"计时表盘\">",
        "questionImages": [
          "jiangnanhui-source-assets/physics/daily-all-05-170699-regular-6.png"
        ],
        "figureCrop": {
          "file": "daily-all-05-170699-regular-6.png",
          "source": "2fbaf1efc37aaa3656e52d0a.png",
          "sourceSHA256": "2fbaf1efc37aaa3656e52d0a5c38f9b1f3ed11bd5520a86f9118697be33b7852",
          "box": [
            580,
            0,
            1564,
            716
          ],
          "coordinateSystem": "left,top,right,bottom; source pixels",
          "originalSize": [
            1564,
            716
          ]
        }
      },
      {
        "id": "jnhphysics-170699-regular-5",
        "hash": "bd9ef67a",
        "slot": 2,
        "type": "solution",
        "reason": "原题标记phy-length；所选内容实际考查计时与累积测量。基础停表读数改为手写分秒合成，检查换算过程。",
        "rubric": "分钟数5min得0.5分；秒数37.5s得0.5分；写出5×60+37.5得0.5分；总时间337.5s得0.5分。各项独立。",
        "sourcePart": "仅第（2）问改为手写读数与换算，裁出图2",
        "prompt": "读出图中秒表的分钟数和秒数，并写出换算为秒的过程。",
        "answer": "5min37.5s=337.5s。",
        "explanation": "小盘在5～6min之间且已过半分，大盘读37.5s，总时间5×60+37.5=337.5s。",
        "diagram": "<img src=\"jiangnanhui-source-assets/physics/daily-all-05-170699-regular-5.png\" alt=\"计时表盘\">",
        "questionImages": [
          "jiangnanhui-source-assets/physics/daily-all-05-170699-regular-5.png"
        ],
        "figureCrop": {
          "file": "daily-all-05-170699-regular-5.png",
          "source": "d0a8eb5fc73b82744faa0567.png",
          "sourceSHA256": "d0a8eb5fc73b82744faa0567d81403ac5291cfaa85dbf6c26391f4049c0709c0",
          "box": [
            282,
            0,
            507,
            270
          ],
          "coordinateSystem": "left,top,right,bottom; source pixels",
          "originalSize": [
            507,
            270
          ]
        }
      },
      {
        "id": "jnhphysics-98284-16",
        "hash": "fa75945f",
        "slot": 2,
        "type": "solution",
        "reason": "仅提取每分钟心跳次数，改为一次心跳平均时间；累积计时除以次数，不引入后续速度公式。",
        "rubric": "1min=60s得0.5分；60次÷60s=1次/s得0.5分；总时间除以总次数的算式60s÷60得0.5分；每次平均1s得0.5分。",
        "sourcePart": "仅首个条件与第一空改为手写累积计时分析；不选心电图走纸速度与乙心跳问题，删除原图",
        "prompt": "医生记录被检者甲在1min内心跳60次。求甲每秒心跳的次数和每次心跳的平均时间，写出单位换算与计算过程。",
        "answer": "每秒1次；每次平均1s。",
        "explanation": "1min=60s，60次÷60s=1次/s；平均每次心跳时间为60s÷60=1s。",
        "diagram": "",
        "questionImages": []
      },
      {
        "id": "jnhphysics-98283-20",
        "hash": "d237aeee",
        "slot": 3,
        "type": "solution",
        "reason": "原题标记phy-average；所选内容实际考查计时与累积测量。提高：从降落伞实验提取计时工具、难点和延长测量时间的设计，不考速度计算。",
        "rubric": "选秒表得0.5分；说明短时间难测得0.5分；联系启停反应造成计时偏差得1分；选择较高得0.5分；解释下落时间延长得0.5分；说明同样大小的计时偏差相对影响减小得1分。各项独立，不要求术语“相对误差”。",
        "sourcePart": "第（1）（2）问中与计时有关部分改为解释；删去快慢比较、参照物及制作题，无须原示意图",
        "prompt": "在自制降落伞模型比赛中，需要测量降落伞从释放到着地的时间。应使用什么计时工具？为什么较短的下落时间难以准确测出？为便于计时，应统一从较高还是较低的楼层释放？结合时间测量解释这一选择。",
        "answer": "秒表；下落时间短，启停反应等带来的计时偏差占比大；选较高楼层，延长下落时间以减小计时偏差的相对影响。",
        "explanation": "测短时间时启停反应的影响相对较大；增加下落高度可延长观测时间，便于测量。本题讨论实验设计，不要求学生实际在楼层抛物。",
        "diagram": "",
        "questionImages": []
      },
      {
        "id": "jnhphysics-157007-17",
        "hash": "deef19d0",
        "slot": 3,
        "type": "solution",
        "reason": "原题标记phy-speed；所选内容实际考查计时与累积测量。提高：计时起点选择与偏差方向，利用已学光速大于声速解释，不涉及后续运动速度计算。",
        "rubric": "指出光速大于声速得1分；说明看到烟雾更接近真正发令时刻得1分；判断时间偏小得1分；以开始较晚而停止相同（或漏计一段时间）解释得1分。各项独立，每项理由不完整可得0.5分。",
        "sourcePart": "仅末空改为手写因果分析；去掉运动员位置比较及原图",
        "prompt": "百米赛跑的终点计时员应在看到发令枪冒烟时开始计时，而不是听到枪声时开始。解释这样做的原因；若听到枪声才开始、仍在运动员到达终点时停止，所测时间会偏大还是偏小？为什么？",
        "answer": "光传播比声音快，看到冒烟更接近发令时刻；听到枪声才开始会晚启动，停止时刻相同，所测时间偏小。",
        "explanation": "声音传播到终点需要时间，光传播的时间相比之下可忽略。听声计时漏记声音传播期间的一段运动时间。",
        "diagram": "",
        "questionImages": []
      }
    ]
  },
  {
    "unitId": "physics-8a-05",
    "nodeId": "phy-speed",
    "title": "速度计算与单位换算",
    "profiles": [
      {
        "id": "jnhphysics-98283-3",
        "hash": "de2d9e84",
        "slot": 0,
        "type": "choice",
        "reason": "基础速度比较，先统一为m/s：10、15、20。",
        "rubric": "选A得2分；其他选项、多选或未答得0分，不要求步骤。"
      },
      {
        "id": "jnhphysics-98284-2",
        "hash": "612d162a",
        "slot": 0,
        "type": "choice",
        "reason": "虽然源卷标提高，实际只辨析单位时间内路程与速度关系，适合基础选择。",
        "rubric": "选B得2分；其他选项、多选或未答得0分，不要求步骤。"
      },
      {
        "id": "jnhphysics-98283-12",
        "hash": "35baaf09",
        "slot": 1,
        "type": "fill",
        "reason": "原题标记phy-length；所选内容实际考查速度计算与单位换算。基础速度单位换算，独立首空，无需刻度尺和速度表题图。",
        "rubric": "按题干空序，全部答对“15”得2分，否则0分。接受等价单位、科学记数法及物理含义相同的表述；题干已给单位不必重复。",
        "sourcePart": "仅第一空，保留54km/h原数值",
        "prompt": "完成单位换算：54km/h=_____m/s。",
        "answer": "15",
        "explanation": "1km/h=1000m/3600s，54÷3.6=15m/s。",
        "diagram": "",
        "questionImages": []
      },
      {
        "id": "jnhphysics-98284-12",
        "hash": "c61c17ad",
        "slot": 1,
        "type": "fill",
        "reason": "原题标记phy-length；所选内容实际考查速度计算与单位换算。基础换算后一次时间计算，保留原题匀速模型及数据。",
        "rubric": "按题干空序，全部答对“0.04”得2分，否则0分。接受等价单位、科学记数法及物理含义相同的表述；题干已给单位不必重复。",
        "sourcePart": "仅第二空；删除长度换算、口罩测量及原图",
        "prompt": "按题设匀速模型，某飞沫以180km/h的速度运动，传播2m需_____s。",
        "answer": "0.04",
        "explanation": "180km/h=50m/s，t=s/v=2/50=0.04s；这里采用题设匀速模型。",
        "diagram": "",
        "questionImages": []
      },
      {
        "id": "jnhphysics-170699-regular-16",
        "hash": "10411fa7",
        "slot": 2,
        "type": "solution",
        "reason": "原题标记phy-average；所选内容实际考查速度计算与单位换算。选择题摘取旗鱼速度换算，要求写出单位定义和换算步骤。",
        "rubric": "写出1km=1000m得0.5分，1h=3600s得0.5分（写108÷3.6且含单位换算含义可合得1分）；数值30得0.5分；单位m/s得0.5分。",
        "sourcePart": "仅旗鱼速度条件改为手写换算；去掉其他动物及比较选项",
        "prompt": "旗鱼的游动速度可达108km/h。把这个速度换算为m/s，写出换算过程。",
        "answer": "108km/h=30m/s。",
        "explanation": "108km/h=108×1000m/3600s=30m/s。",
        "diagram": "",
        "questionImages": []
      },
      {
        "id": "jnhphysics-98283-23",
        "hash": "1f547100",
        "slot": 2,
        "type": "solution",
        "reason": "原题标记phy-average；所选内容实际考查速度计算与单位换算。仅保留上学的直接时间计算，不引入追及过程。",
        "rubric": "公式t=s/v得0.5分；代入1.5÷5得0.5分；数值0.3（或18）得0.5分；对应单位h（或min）得0.5分。",
        "sourcePart": "仅第（1）问",
        "prompt": "小明家离学校1.5km，每天以5km/h的速度步行上学。求正常上学所需时间，写出计算过程。",
        "answer": "0.3h，即18min。",
        "explanation": "t=s/v=1.5km÷5km/h=0.3h=18min。",
        "diagram": "",
        "questionImages": []
      },
      {
        "id": "jnhphysics-157007-29",
        "hash": "3f6b2f1e",
        "slot": 3,
        "type": "solution",
        "reason": "提高：帧数求时间、速度计算及与限速比较；删除需要三角函数的首问。",
        "rubric": "列帧数÷帧率并得2s共1分（算式0.5、结果含单位0.5）；v=s/t并代入60/2得0.5分，30m/s得0.5分；换算×3.6得0.5分，108km/h得0.5分；比较108<120得0.5分，判断不超速得0.5分。",
        "sourcePart": "仅第（2）问改为手写计算，保留帧率、帧数、路程及限速；删除无关照片",
        "prompt": "无人机摄像机每秒拍摄11000帧，拍到一辆小轿车通过60m的过程中共22000帧。拍摄时长按帧数除以帧率计算。该路段限速120km/h，求轿车速度（用m/s和km/h表示），并判断是否超速。",
        "answer": "时间2s；速度30m/s=108km/h；不超速。",
        "explanation": "t=22000/11000=2s，v=60/2=30m/s，30×3.6=108km/h，小于120km/h。",
        "diagram": "",
        "questionImages": []
      },
      {
        "id": "jnhphysics-98284-21",
        "hash": "dcd97abc",
        "slot": 3,
        "type": "solution",
        "reason": "提高：车长与隧道长相加、速度单位换算和时间公式的综合，保留原题数据。",
        "rubric": "90km/h=25m/s得1分（换算关系与结果各0.5）；说明车尾也要离开出口得0.5分；列200+5=205m得0.5分；公式t=s/v得0.5分，代入205/25得0.5分；8.2s得1分（数值0.5、单位0.5）。",
        "sourcePart": "仅第（2）问改为独立手写计算；去掉导弹背景与首问",
        "prompt": "一辆长5m的导弹车以90km/h的速度匀速行驶，完全通过长200m的隧道。求所需时间，并说明为什么计算路程时需要考虑车长。",
        "answer": "8.2s；完全通过时车头从洞口前进隧道长与车长之和205m。",
        "explanation": "90km/h=25m/s，完全通过时车尾也要离开出口，车头路程200+5=205m，因此t=205/25=8.2s。",
        "diagram": "",
        "questionImages": []
      }
    ]
  },
  {
    "unitId": "physics-8a-05",
    "nodeId": "phy-uniform",
    "title": "匀速直线运动与s—t图",
    "profiles": [
      {
        "id": "jnhphysics-157007-10",
        "hash": "b712632d",
        "slot": 0,
        "type": "choice",
        "reason": "基础概念：匀速直线运动的速度恒定，不能把定义式误解为因果关系。",
        "rubric": "选B得2分；其他选项、多选或未答得0分，不要求步骤。"
      },
      {
        "id": "jnhphysics-157008-9",
        "hash": "d06faf5b",
        "slot": 0,
        "type": "choice",
        "reason": "基础概念：速度恒定时路程与时间成正比。",
        "rubric": "选C得2分；其他选项、多选或未答得0分，不要求步骤。"
      },
      {
        "id": "jnhphysics-98283-18",
        "hash": "239610f5",
        "slot": 1,
        "type": "fill",
        "reason": "基础实验工具、计时条件与匀速判据，题干已独立描述实验，无需装置图。",
        "rubric": "按题干空序，全部答对“秒表；慢；正”得2分，否则0分。接受等价单位、科学记数法及物理含义相同的表述；题干已给单位不必重复。",
        "sourcePart": "全题规范为文字填空，删除不承载数值的装置示意图",
        "prompt": "研究气泡沿直线运动的规律，需要的测量工具是刻度尺和_____；为便于测量时间，应使气泡运动较_____（快/慢）；若路程与时间成_____比，可将运动看作匀速直线运动。",
        "answer": "秒表；慢；正",
        "explanation": "秒表测时间；运动较慢能延长计时时间；匀速运动s=vt，速度不变，s与t成正比。",
        "diagram": "",
        "questionImages": []
      },
      {
        "id": "jnhphysics-170699-advanced-2",
        "hash": "ddec3dd7",
        "slot": 1,
        "type": "fill",
        "reason": "基础频闪图：识别等时间距不等与5个时间间隔，原图保留。",
        "rubric": "按题干空序，全部答对“变速；2”得2分，否则0分。接受等价单位、科学记数法及物理含义相同的表述；题干已给单位不必重复。",
        "sourcePart": "全题规范填空标记；保留原频闪图",
        "prompt": "图中甲、乙两球从A点竖直下落到B点，频闪照相机每隔0.02s曝光一次。甲球做_____（变速/匀速）直线运动；A、B相距0.2m，乙球从A到B的速度为_____m/s。",
        "answer": "变速；2",
        "explanation": "甲的相邻位置间距不等，为变速；乙的6个位置构成5个时间间隔，t=5×0.02=0.1s，v=0.2/0.1=2m/s。",
        "diagram": "<div><img alt=\"题目公式或图形\" height=\"151.0\" src=\"jiangnanhui-source-assets/physics/cf07cf0479916908de0ce2bf.png\" width=\"115.0\"/></div>",
        "questionImages": [
          "jiangnanhui-source-assets/physics/cf07cf0479916908de0ce2bf.png"
        ]
      },
      {
        "id": "jnhphysics-98283-7",
        "hash": "48a1d885",
        "slot": 2,
        "type": "solution",
        "reason": "基础概念解释：固定较长时间间隔路程相同，不足以保证每时每刻速度恒定。",
        "rubric": "判断不能得0.5分；指出每分钟内部可快慢变化得0.5分；说明匀速要求任意相等时间内路程相等或速度始终不变得1分。",
        "sourcePart": "仅原选项C改为手写判断说明；不添加虚构实验数字",
        "prompt": "汽车沿平直公路每分钟行驶的路程都是1000m，能否断定汽车一定做匀速直线运动？说明理由。",
        "answer": "不能；每分钟内仍可能先快后慢，须在任意相等时间内通过相等路程。",
        "explanation": "固定每分钟的路程相同，只说明这些分钟内的平均速度相同，不能排除每分钟内部速度变化。",
        "diagram": "",
        "questionImages": []
      },
      {
        "id": "jnhphysics-171019-advanced-17",
        "hash": "892f8969",
        "slot": 2,
        "type": "solution",
        "reason": "基础累计时间差与区间速度，摘取一段计算，不带整份复杂实验。",
        "rubric": "累计时间作差10.1−5.1得0.5分；5.0s得0.5分；区间路程20cm并列v=20/5.0得0.5分；4.0cm/s得0.5分。",
        "sourcePart": "仅第（2）问20～40cm区间；所需累计时间已在题干给出，删除原装置及图像",
        "prompt": "气泡沿直线从O点运动到20cm处累计用时5.1s，到40cm处累计用时10.1s。求20～40cm这段的运动时间及平均速度（用cm/s表示），写出过程。",
        "answer": "5.0s；4.0cm/s。",
        "explanation": "区间时间10.1-5.1=5.0s，区间路程40-20=20cm，v=20/5.0=4.0cm/s。",
        "diagram": "",
        "questionImages": []
      },
      {
        "id": "jnhphysics-157008-25",
        "hash": "13dd505c",
        "slot": 3,
        "type": "solution",
        "reason": "提高：用实验表格作s—t图，再依据图线判断运动规律；保留题库已核验的cm单位。",
        "rubric": "横t纵s且标明s、cm单位得0.5分，刻度均匀合理得0.5分；六个点位置全部正确得1分，正确3～5个点得0.5分；连成过原点的直线得1分；判断匀速直线运动得0.5分；用等时等距或s/t恒定说明得0.5分。不因画线不美观扣分，单位等价且尺度一致也可。",
        "sourcePart": "仅第（4）（5）问；提供原数据，手写自建坐标轴，删除无关装置和空坐标纸",
        "prompt": "研究气泡沿直线运动，测得数据如下。以t为横轴、s为纵轴，画出s—t图像，并说明气泡做什么运动及判断依据。\n\n|t/s|0|1.25|2.50|3.75|5.00|6.25|\n|---|---|---|---|---|---|---|\n|s/cm|0|10|20|30|40|50|",
        "answer": "图像为经过原点及(1.25s,10cm)、(2.50s,20cm)、(3.75s,30cm)、(5.00s,40cm)、(6.25s,50cm)的直线；气泡近似做匀速直线运动。",
        "explanation": "相等的1.25s内均通过10cm，s/t=8cm/s恒定。实验图线为过原点的倾斜直线。",
        "diagram": "",
        "questionImages": []
      },
      {
        "id": "jnhphysics-171019-focus4-example-1",
        "hash": "1fb469a4",
        "slot": 3,
        "type": "solution",
        "reason": "提高：比较s—t图斜率的变化并反推计时起点；仅保留实际需要的图乙。",
        "rubric": "第一组匀速0.5分，依据直线或等时等距0.5分；第二组初始加速0.5分，依据图线变陡或等时路程增大0.5分；O点较近得1分；解释计时尚处于启动加速阶段得1分。各项独立。",
        "sourcePart": "仅第（3）问改为手写分析，原实验中计时起点的差异条件保留；裁出图乙",
        "prompt": "两组同学研究气泡沿直线运动，记录得到图中的s—t图像。第一组的气泡做什么运动？第二组最初做什么运动？分别说明图像依据。已知第二组图像开始弯曲的原因是两组计时起点O与管口的距离不同，第二组的O点离管口较近还是较远？说明理由。",
        "answer": "第一组匀速直线；第二组最初加速；第二组O点较近，计时时气泡尚处于刚启动的加速阶段。",
        "explanation": "第一组图线为直线，相同时间内路程增量相同；第二组开始图线逐渐变陡，相同时间内路程增量增大。O点较近会将启动时的加速阶段也计入。",
        "diagram": "<img src=\"jiangnanhui-source-assets/physics/daily-all-05-171019-focus4-example-1.png\" alt=\"气泡运动路程—时间图像\">",
        "questionImages": [
          "jiangnanhui-source-assets/physics/daily-all-05-171019-focus4-example-1.png"
        ],
        "figureCrop": {
          "file": "daily-all-05-171019-focus4-example-1.png",
          "source": "c9622268355119c26c6420a0.png",
          "sourceSHA256": "c9622268355119c26c6420a0def63502f4ada67d4943d26e16599ea0d2aefb71",
          "box": [
            268,
            0,
            520,
            210
          ],
          "coordinateSystem": "left,top,right,bottom; source pixels",
          "originalSize": [
            520,
            210
          ]
        }
      }
    ]
  },
  {
    "unitId": "physics-8a-05",
    "nodeId": "phy-average",
    "title": "平均速度与列车过桥",
    "profiles": [
      {
        "id": "jnhphysics-170699-regular-22",
        "hash": "d8ce10d6",
        "slot": 0,
        "type": "choice",
        "reason": "基础：全程100m除以12.5s，排除把几个时刻速度平均的干扰。",
        "rubric": "选D得2分；其他选项、多选或未答得0分，不要求步骤。"
      },
      {
        "id": "jnhphysics-98283-6",
        "hash": "b05ea307",
        "slot": 0,
        "type": "choice",
        "reason": "基础：龟兔赛跑比较相同路程所用时间，睡眠时间也计入全程。",
        "rubric": "选C得2分；其他选项、多选或未答得0分，不要求步骤。"
      },
      {
        "id": "jnhphysics-170699-regular-14",
        "hash": "945d05c",
        "slot": 1,
        "type": "fill",
        "reason": "基础配速与路程，清除源题同一距离被排版成重复空的情况。",
        "rubric": "按题干空序，全部答对“相同路程比时间；慢；4”得2分，否则0分。接受等价单位、科学记数法及物理含义相同的表述；题干已给单位不必重复。",
        "sourcePart": "全题整理：运动手表信息写入题干，距离只保留一个作答空",
        "prompt": "小明的运动手表记录：用时40min，步数5826，配速10min/km。“配速”采用_____（相同时间比路程/相同路程比时间）的方法比较快慢；配速数值越大，运动越_____；此次路程为_____km。",
        "answer": "相同路程比时间；慢；4",
        "explanation": "10min/km表示每1km用时10min，同路程用时越多越慢，40÷10=4km。",
        "diagram": "",
        "questionImages": []
      },
      {
        "id": "jnhphysics-170699-advanced-5",
        "hash": "1e077232",
        "slot": 1,
        "type": "fill",
        "reason": "基础列车过人：只取整列车经过固定点的时间，删除复杂鸣笛追声问题。",
        "rubric": "按题干空序，全部答对“45”得2分，否则0分。接受等价单位、科学记数法及物理含义相同的表述；题干已给单位不必重复。",
        "sourcePart": "仅第一空，保留列车长90m和速度2m/s",
        "prompt": "龙龙站在站台上，一列长90m的列车以2m/s的速度匀速驶过。整列车经过龙龙需要_____s。",
        "answer": "45",
        "explanation": "车头从到达龙龙处到车尾离开，列车行驶一个车长90m，t=90/2=45s。",
        "diagram": "",
        "questionImages": []
      },
      {
        "id": "jnhphysics-98284-22",
        "hash": "a8222037",
        "slot": 2,
        "type": "solution",
        "reason": "基础全程平均速度，独立一次计算。",
        "rubric": "写v平均=s总/t总得0.5分；代入24/0.75得0.5分；数值32得0.5分；单位km/h得0.5分。",
        "sourcePart": "仅第（1）问",
        "prompt": "徐州地铁二号线全程24km，单程运行时间0.75h。求列车全程平均速度，写出计算过程。",
        "answer": "32km/h。",
        "explanation": "平均速度等于总路程除以总时间，24÷0.75=32km/h。",
        "diagram": "",
        "questionImages": []
      },
      {
        "id": "jnhphysics-157008-11",
        "hash": "4ef43e78",
        "slot": 2,
        "type": "solution",
        "reason": "选择题改基础手写计算：先求两段路程再除以总时间，避免直接平均速度。",
        "rubric": "前段路程30m得0.5分；后段路程45m得0.5分；列总路程除以总时间(30+45)/15得0.5分；5m/s得0.5分。",
        "sourcePart": "原选择题改为手写，保留两个时段及速度",
        "prompt": "物体做直线运动，前5s平均速度6m/s，后10s平均速度4.5m/s。求15s全程的平均速度，写出计算过程。",
        "answer": "5m/s。",
        "explanation": "两段路程分别6×5=30m、4.5×10=45m，总路程75m，平均速度75/15=5m/s。",
        "diagram": "",
        "questionImages": []
      },
      {
        "id": "jnhphysics-157008-27",
        "hash": "4f2740e8",
        "slot": 3,
        "type": "solution",
        "reason": "原题标记phy-speed；所选内容实际考查平均速度与列车过桥。提高：区分整列火车过隧道和乘客过隧道，题干给足几何长度，原示意图非必需。",
        "rubric": "将3km化为3000m得0.5分；整车路程3000+200=3200m得0.5分；列v=3200/40得0.5分，80m/s得0.5分；乘客路程3000m得0.5分；列t=3000/80得0.5分；37.5s得1分（数值0.5、单位0.5）。",
        "sourcePart": "全题文字化；去掉“如图”及不提供额外条件的示意图",
        "prompt": "一列长200m的火车匀速驶过长3km的隧道，完全通过需要40s。（1）求火车速度；（2）坐在车内的小明从刚进入隧道到刚离开隧道，经历多长时间？写出计算过程。",
        "answer": "（1）80m/s；（2）37.5s。",
        "explanation": "整列车通过时行驶3000+200=3200m，v=3200/40=80m/s；乘客通过的路程仅3000m，t=3000/80=37.5s。",
        "diagram": "",
        "questionImages": []
      },
      {
        "id": "jnhphysics-98283-21",
        "hash": "cefc6d20",
        "slot": 3,
        "type": "solution",
        "reason": "提高：反求列车长度，再用隧道长减车长求全车在洞内的时间；省去无关时刻表。",
        "rubric": "速度20m/s和时间120s各0.5分；写总路程20×120并减隧道长得0.5分；车长400m得0.5分；用隧道长减车长得1600m共1分（关系0.5、数值单位0.5）；列t=1600/20得0.5分；80s得0.5分。",
        "sourcePart": "仅第（2）问，独立保留速度、隧道长度、完全通过用时",
        "prompt": "一列动车以72km/h匀速行驶，2min完全穿过长2000m的隧道。求动车长度，以及整列动车全部在隧道内的时间。写出过程。",
        "answer": "动车长400m；全部在隧道内80s。",
        "explanation": "72km/h=20m/s，2min=120s。完全通过行驶20×120=2400m，车长2400-2000=400m。全车在洞内时车头路程2000-400=1600m，时间1600/20=80s。",
        "diagram": "",
        "questionImages": []
      }
    ]
  },
  {
    "unitId": "physics-8a-05",
    "nodeId": "phy-reference",
    "title": "先选参照物再说动静",
    "profiles": [
      {
        "id": "jnhphysics-157007-5",
        "hash": "cae95fed",
        "slot": 0,
        "type": "choice",
        "reason": "基础参照物选择，不将参照物误限定为地面或静止物体。",
        "rubric": "选D得2分；其他选项、多选或未答得0分，不要求步骤。"
      },
      {
        "id": "jnhphysics-98283-4",
        "hash": "c365fd89",
        "slot": 0,
        "type": "choice",
        "reason": "基础判断返回器相对地面的位置改变。",
        "rubric": "选B得2分；其他选项、多选或未答得0分，不要求步骤。"
      },
      {
        "id": "jnhphysics-170699-regular-41",
        "hash": "c7c014ea",
        "slot": 1,
        "type": "fill",
        "reason": "基础：对接前后，相对同一参照物的位置关系改变。",
        "rubric": "按题干空序，全部答对“运动；静止”得2分，否则0分。接受等价单位、科学记数法及物理含义相同的表述；题干已给单位不必重复。"
      },
      {
        "id": "jnhphysics-157008-18",
        "hash": "ac0a11fb",
        "slot": 1,
        "type": "fill",
        "reason": "基础三空：同步卫星、汽车行驶、路边树后退各自的参照物；接受原解析等价表达。",
        "rubric": "按题干空序，全部答对“地面；树木；车”得2分，否则0分。接受等价单位、科学记数法及物理含义相同的表述；题干已给单位不必重复。"
      },
      {
        "id": "jnhphysics-171019-focus2-variant-3-1",
        "hash": "cbaa2119",
        "slot": 2,
        "type": "solution",
        "reason": "选择题改基础解释，同一条船对不同参照物动静不同。",
        "rubric": "船与小明相对位置不变得0.5分；船与亭子相对位置改变得0.5分；明确同一物体在不同参照物下动静可不同得0.5分；相对性结论得0.5分。",
        "sourcePart": "原情境及正确选项D改为手写判断和理由",
        "prompt": "小明与家人在玄武湖划船。以小明为参照物船是静止的，以岸上的亭子为参照物船是运动的。分别说明两种判断的依据，并指出这说明运动和静止具有什么性质。",
        "answer": "船与小明位置不变，与岸上亭子位置改变；运动和静止具有相对性。",
        "explanation": "动静由研究对象相对所选参照物的位置是否改变决定，同一物体选不同参照物可有不同结论。",
        "diagram": "",
        "questionImages": []
      },
      {
        "id": "jnhphysics-157007-3",
        "hash": "9957de35",
        "slot": 2,
        "type": "solution",
        "reason": "基础机械运动定义辨析；仅使用原现象，不要求解释星光闪烁的光学机制。",
        "rubric": "判断海水奔腾属于机械运动得0.5分；海水相对岸边位置变化得0.5分；判断星光闪烁本身不属于机械运动得0.5分；指出描述的是亮暗而非位置变化得0.5分。",
        "sourcePart": "原选项“海水奔腾”和“星光闪烁”改为手写分析",
        "prompt": "“海水奔腾”和“星光闪烁”这两种现象中，哪一种属于机械运动？根据机械运动的定义分别说明判断依据。",
        "answer": "海水奔腾属于机械运动，海水位置发生变化；星光闪烁描述亮暗变化，并非星体位置变化。",
        "explanation": "机械运动是物体相对其他物体的位置变化，不能把所有变化都叫机械运动。",
        "diagram": "",
        "questionImages": []
      },
      {
        "id": "jnhphysics-157008-6",
        "hash": "d8a4213f",
        "slot": 3,
        "type": "solution",
        "reason": "提高：三个不同场景识别参照物并联系相对位置，最后纠正参照物只能选地面的误解。",
        "rubric": "每个场景正确参照物0.5分、对应位置变化或不变的理由0.5分，三场景共3分；判断不只能选地面0.5分；说明可选研究对象外的适当物体0.5分。",
        "sourcePart": "原选项B、C、D改为手写解释，结合选项A归纳；未改变原场景",
        "prompt": "分别指出下列描述所选的参照物并说明理由：（1）看到月亮在云朵里穿行；（2）看到五星红旗徐徐升起；（3）宇航员感觉舱内物体静止。由此说明参照物是否只能选地面。",
        "answer": "（1）云朵，月亮相对云朵位置改变；（2）旗杆，红旗相对旗杆位置改变；（3）飞船，舱内物体相对飞船位置不变；参照物不只能选地面。",
        "explanation": "参照物应是研究对象以外的物体，可根据描述选取；动静依据与该参照物的位置关系判断。",
        "diagram": "",
        "questionImages": []
      },
      {
        "id": "jnhphysics-170699-advanced-3",
        "hash": "48c65cae",
        "slot": 3,
        "type": "solution",
        "reason": "提高：同向追近的速度关系与对接后的不同动静描述，两阶段因果解释。",
        "rubric": "判断飞船速度大得0.5分；解释同向后方追近、间距缩小得1分；参照物飞船得0.5分；核心舱与飞船位置不变得1分；地球与飞船位置改变得1分。各理由物理含义不完整可给0.5分。",
        "sourcePart": "全题由填空改为手写理由分析，保留原题对接情境",
        "prompt": "对接前，飞船和核心舱沿同一方向运动，飞船从后方缓慢靠近核心舱。谁的速度较大？说明理由。对接成功后，航天员看到核心舱纹丝不动、地球缓缓转动，他选取了什么参照物？分别说明两种观察的依据。",
        "answer": "飞船速度较大，同向从后方接近说明相对向前；参照物为飞船，核心舱相对飞船位置不变，地球相对飞船位置变化。",
        "explanation": "同向运动时后方飞船能缩小与核心舱的距离，说明飞船更快；对接后飞船和核心舱相对静止。",
        "diagram": "",
        "questionImages": []
      }
    ]
  }
];
