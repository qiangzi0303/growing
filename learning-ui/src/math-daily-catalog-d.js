// 人工逐题核准的真实题源；指纹不匹配时须重新审核。
export default [
  {
    "unitId": "math-8b-09",
    "nodeId": "factor",
    "title": "提公因式法",
    "profiles": [
      {
        "id": "jnh-168955-3",
        "sourceUnitId": "math-8b-09",
        "slot": 0,
        "hash": "82e9672",
        "reason": "直接取系数最大公因数与公共字母最低次数，基础提公因式。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。"
      },
      {
        "id": "jnh-168956-3",
        "sourceUnitId": "math-8b-09",
        "slot": 0,
        "hash": "57305b36",
        "reason": "直接取系数最大公因数与公共字母最低次数，基础提公因式。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。"
      },
      {
        "id": "jnh-168955-9",
        "sourceUnitId": "math-8b-09",
        "slot": 1,
        "hash": "257410e8",
        "reason": "一次提公因式或识别单项式公因式，已核算a(9-a)、4x²y³。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。"
      },
      {
        "id": "jnh-168956-9",
        "sourceUnitId": "math-8b-09",
        "slot": 1,
        "hash": "b2ae9434",
        "reason": "一次提公因式或识别单项式公因式，已核算a(9-a)、4x²y³。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。"
      },
      {
        "id": "jnh-168955-19",
        "sourceUnitId": "math-8b-09",
        "slot": 2,
        "hash": "f8d3f4da",
        "reason": "只取第一问，单项式公因式3ma直接提取。",
        "rubric": "公因式3ma得1分；完整结果3ma(a²+2a-4)得1分。",
        "prompt": "因式分解．\n(1)\\(3ma ^ { 3 } +6ma ^ { 2 } -12ma\\)",
        "sourcePart": "仅第（1）问",
        "answer": "3ma(a²+2a-4)",
        "explanation": "三项分别除以3ma得a²、2a、-4，展开恢复原式。"
      },
      {
        "id": "jnh-168956-19",
        "sourceUnitId": "math-8b-09",
        "slot": 2,
        "hash": "b4d50fdc",
        "reason": "只取第一问，系数与指数的直接约减。",
        "rubric": "公因式8ab得1分；8ab(3a²c²-b)得1分。",
        "prompt": "因式分解：\n(1)\\(24a ^ { 3 } bc ^ { 2 } -8ab ^ { 2 }\\)；",
        "sourcePart": "仅第（1）问",
        "answer": "8ab(3a²c²-b)",
        "explanation": "24a³bc²与-8ab²的公因式是8ab，提取后为3a²c²-b。"
      },
      {
        "id": "jnh-168966-7",
        "sourceUnitId": "math-8b-09",
        "slot": 3,
        "hash": "8e3d378d",
        "reason": "第二问含相反多项式、偶次幂及负号，需要先整理再提整体因式。",
        "rubric": "说明(2n-3m)²=(3m-2n)²得1分；提出(3m-2n)²得1分；剩余因式-3m+2n+2得1分；完整乘积得1分。",
        "prompt": "把下列各式因式分解：\n(2)\\(-\\left ( { 3m-2n } \\right ) ^ { 3 } +2\\left ( { 2n-3m } \\right ) ^ { 2 }\\)．",
        "sourcePart": "仅第（2）问",
        "answer": "(3m-2n)²(-3m+2n+2)",
        "explanation": "令T=3m-2n，则原式=-T³+2T²=T²(2-T)，还原即得。"
      },
      {
        "id": "jnh-168966-8",
        "sourceUnitId": "math-8b-09",
        "slot": 3,
        "hash": "6f24a2bf",
        "reason": "两问分别统一相反因式和提出整体平方，两层提公因式综合。",
        "rubric": "(1)统一为(x-y)[x-y]得1分，结果(x-y)²得1分；(2)提出(x-y)²得1分，结果(x-y)²(5x-y)得1分。",
        "prompt": "把下列各式分解因式：\n(1)\\(x\\left ( { x-y } \\right )+y\\left ( { y-x } \\right )\\)．\n(2)\\((x-y) ^ { 3 } +4x(x-y) ^ { 2 }\\)．",
        "answer": "（1）\\(\\left(x - y\\right)^{2}\\)；（2）\\(\\left(x - y\\right)^{2} \\left(5 x - y\\right)\\)",
        "explanation": "先整理符号、提取公因式，再按平方差或完全平方公式继续分解；展开各结果可恢复原式。\n（1）\\(x \\left(x - y\\right) + y \\left(- x + y\\right)\\)=\\(\\left(x - y\\right)^{2}\\)。\n（2）\\(4 x \\left(x - y\\right)^{2} + \\left(x - y\\right)^{3}\\)=\\(\\left(x - y\\right)^{2} \\left(5 x - y\\right)\\)。",
        "sourcePart": "全题（去原卷分数或来源前缀）"
      }
    ]
  },
  {
    "unitId": "math-8b-09",
    "nodeId": "factor-concept",
    "title": "因式分解的概念",
    "profiles": [
      {
        "id": "jnh-168967-3",
        "sourceUnitId": "math-8b-09",
        "slot": 0,
        "hash": "1405158e",
        "reason": "根据多项式变为整式乘积的定义，辨别和式、展开式及含分式的伪分解。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。",
        "prompt": "下列从左到右的变形，是因式分解的是（   ）",
        "answer": 3,
        "explanation": "D提出ab为整式积；C括号有分式，不符合定义。",
        "sourcePart": "全题（去原卷分数或来源前缀）"
      },
      {
        "id": "jnh-169087-1",
        "sourceUnitId": "math-8b-09",
        "slot": 0,
        "hash": "767ebce6",
        "reason": "根据多项式变为整式乘积的定义，辨别和式、展开式及含分式的伪分解。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。"
      },
      {
        "id": "jnh-168955-16",
        "sourceUnitId": "math-8b-09",
        "slot": 1,
        "hash": "d6805dd8",
        "reason": "利用因式为零则积为零求系数，仅需整式代入与一次方程；b=4、m=1。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。"
      },
      {
        "id": "jnh-169087-12",
        "sourceUnitId": "math-8b-09",
        "slot": 1,
        "hash": "32f1f9b6",
        "reason": "利用因式为零则积为零求系数，仅需整式代入与一次方程；b=4、m=1。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。"
      },
      {
        "id": "jnh-168967-4-occ2",
        "sourceUnitId": "math-8b-09",
        "slot": 2,
        "hash": "5358c393",
        "reason": "逐项依据定义判断，不需要高级分解方法。",
        "rubric": "(1)不是且指出仍为和得0.5分；(2)是且乘积展开正确得0.5分；(3)不是且指出4/m不是整式得1分。",
        "prompt": "下列从左到右的等式变形是不是因式分解？如果不是，请说明理由．\n(1)\\(a ^ { 2 } -2a+1=a\\left ( { a-2 } \\right )+1\\)；\n(2)\\(x ^ { 2 } +5x-6=\\left ( { x-1 } \\right )\\left ( { x+6 } \\right )\\)；\n(3)\\(m+4=m\\left ( { 1+\\frac { 4 } { m } } \\right )\\)．",
        "answer": "（1）不是，结果仍是和；（2）是；（3）不是，含分式。",
        "explanation": "（1）结果仍是和；（2）展开乘积为x²+5x-6，是因式分解；（3）含4/m，非整式因式且m=0原式有定义。",
        "sourcePart": "全题（去原卷分数或来源前缀）"
      },
      {
        "id": "jnh-168966-2",
        "sourceUnitId": "math-8b-09",
        "slot": 2,
        "hash": "28d22e39",
        "reason": "利用分解与乘法互逆，比较一次项和常数项。",
        "rubric": "设另一因式a+t并比较得t=1得1分；另一因式a+1且b=3得1分。",
        "prompt": "二次三项式\\(a ^ { 2 } +4a+b\\)可分解为两个因式的积，且其中一个因式为\n\\((a+3)\\)．求另一个因式及b的值．",
        "answer": "另一个因式为a+1，b=3。",
        "explanation": "设另一个因式为a+t。展开\\((a+3)(a+t)=a^2+(t+3)a+3t\\)，比较一次项得t=1，常数项得b=3。",
        "sourcePart": "全题（去原卷分数或来源前缀）"
      },
      {
        "id": "jnh-168966-1",
        "sourceUnitId": "math-8b-09",
        "slot": 3,
        "hash": "51324b8",
        "reason": "从两份错误分解中辨认未看错的系数，需要两次展开和信息筛选。",
        "rubric": "甲展开x²-5x-6得1分，确定a=-5得1分；乙展开并确定b=6得1分；a+b=1得1分。",
        "prompt": "在分解因式\\(x ^ { 2 } +ax+b\\)时，甲看错了\\(b\\)，分解结果为\\(\\left ( { x+1 } \\right )\\left ( { x-6 } \\right )\\)；乙看错了\\(a\\)，分解结果为\\(\\left ( { x+2 } \\right )\\left ( { x+3 } \\right )\\)，求\\(a+b\\)的值．",
        "answer": "1",
        "explanation": "甲没有看错一次项系数，展开\\((x+1)(x-6)=x^2-5x-6\\)，故a=-5；乙没有看错常数项，展开\\((x+2)(x+3)=x^2+5x+6\\)，故b=6。因此a+b=1。",
        "sourcePart": "全题（去原卷分数或来源前缀）"
      },
      {
        "id": "jnh-168966-4",
        "sourceUnitId": "math-8b-09",
        "slot": 3,
        "hash": "e61c8fa0",
        "reason": "仅末尾独立问题；按乘法互逆从常数项、一次项反求两个参数。",
        "rubric": "设另一因式ux+v得0.5分；-2v=-8求v=4得1分；3v-2u=10求u=1得1分；因式x+4得0.5分，m=3得1分。",
        "prompt": "请你理解并运用材料提供的方法，解答以下问题：已知关于x的整式\\(mx ^ { 2 } +10x-8\\)可以写成两个因式的积，其中一个因式是\\(3x-2\\)．求另一个因式和m的值．",
        "sourcePart": "仅摘选末尾独立问题",
        "answer": "另一个因式x+4，m=3。",
        "explanation": "展开(3x-2)(ux+v)，由-2v=-8得v=4，由3v-2u=10得u=1，二次项系数m=3u=3。"
      }
    ]
  },
  {
    "unitId": "math-8b-09",
    "nodeId": "factor-difference",
    "title": "平方差公式分解",
    "profiles": [
      {
        "id": "jnh-168955-8",
        "sourceUnitId": "math-8b-09",
        "slot": 0,
        "hash": "dc968bdd",
        "reason": "平方差分解并检查乘积；90³-90=90×89×91，计算量小。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。"
      },
      {
        "id": "jnh-168967-1-occ7",
        "sourceUnitId": "math-8b-09",
        "slot": 0,
        "hash": "c77d0813",
        "reason": "平方差分解并检查乘积；90³-90=90×89×91，计算量小。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。",
        "prompt": "\\(90 ^ { 3 }\\)-90能被(   )整除．",
        "answer": 1,
        "explanation": "90³-90=90×89×91，其中89为因子；其余选项均不整除。",
        "sourcePart": "全题（去原卷分数或来源前缀）"
      },
      {
        "id": "jnh-168955-10",
        "sourceUnitId": "math-8b-09",
        "slot": 1,
        "hash": "354c271d",
        "reason": "直接平方差，第二题先提数字2，不涉及未学方法。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。"
      },
      {
        "id": "jnh-168955-14",
        "sourceUnitId": "math-8b-09",
        "slot": 1,
        "hash": "5120bfce",
        "reason": "直接平方差，第二题先提数字2，不涉及未学方法。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。"
      },
      {
        "id": "jnh-161969-19",
        "sourceUnitId": "math-8b-09",
        "slot": 2,
        "hash": "9b7ce4a0",
        "reason": "原topic为factor，但第一问4x²-9直接考平方差。",
        "rubric": "识别(2x)²-3²得1分；(2x-3)(2x+3)得1分。",
        "prompt": "分解因式：\n(1)\\(4x ^ { 2 } -9\\)；",
        "sourcePart": "仅第（1）问",
        "answer": "(2x-3)(2x+3)",
        "explanation": "4x²-9=(2x)²-3²，应用A²-B²=(A-B)(A+B)。"
      },
      {
        "id": "jnh-168966-15",
        "sourceUnitId": "math-8b-09",
        "slot": 2,
        "hash": "c7b7de42",
        "reason": "只取第二问，直接代入平方差公式。",
        "rubric": "正确辨认2a与3b得1分；(2a-3b)(2a+3b)得1分。",
        "prompt": "因式分解：\n(2)\\(4a ^ { 2 } -9b ^ { 2 }\\)．",
        "sourcePart": "仅第（2）问",
        "answer": "(2a-3b)(2a+3b)",
        "explanation": "4a²-9b²=(2a)²-(3b)²。"
      },
      {
        "id": "jnh-168966-13",
        "sourceUnitId": "math-8b-09",
        "slot": 3,
        "hash": "bf8a718f",
        "reason": "第三问以多项式整体应用平方差，再整理两个因式。",
        "rubric": "辨认3(a+b)、2(a-b)得1分；列差乘和得1分；两个因式分别化为a+5b、5a+b各1分。",
        "prompt": "利用平方差公式分解因式：\n(3)\\(9\\left ( { a+b } \\right ) ^ { 2 } -4\\left ( { a-b } \\right ) ^ { 2 }\\)．",
        "sourcePart": "仅第（3）问",
        "answer": "(a+5b)(5a+b)",
        "explanation": "[3(a+b)-2(a-b)][3(a+b)+2(a-b)]=(a+5b)(5a+b)。"
      },
      {
        "id": "jnh-168966-14",
        "sourceUnitId": "math-8b-09",
        "slot": 3,
        "hash": "3f84811",
        "reason": "平方差结构与非负性综合；仅用已学整式运算和平方非负。",
        "rubric": "(1)令t=5a+b并得t²+1得1分，说明≥1故不为负得1分；(2)用(M-N)(M+N)得1分，60a+12b得1分。",
        "prompt": "已知多项式\\(M=5a+b+3\\)，\\(N=5a+b-3\\)，\\(a\\)，\\(b\\)为任意实数．\n(1)\\(MN+10\\)的值可能为负数吗？请说明理由．\n(2)化简：\\(M ^ { 2 } -N ^ { 2 }\\)．",
        "answer": "（1）不可能；（2）60a+12b。",
        "explanation": "令t=5a+b，则\\(MN+10=(t+3)(t-3)+10=t^2+1\\ge1\\)，不能为负。又\\(M^2-N^2=(M-N)(M+N)=6(10a+2b)=60a+12b\\)。",
        "sourcePart": "全题（去原卷分数或来源前缀）"
      }
    ]
  },
  {
    "unitId": "math-8b-09",
    "nodeId": "factor-perfect",
    "title": "完全平方公式分解",
    "profiles": [
      {
        "id": "jnh-161969-4",
        "sourceUnitId": "math-8b-09",
        "slot": 0,
        "hash": "975973e4",
        "reason": "检查首尾平方与中项二倍积；第二题必须保留±18。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。",
        "prompt": "下列各多项式中，可以用完全平方公式分解因式的是（　　）",
        "answer": 2,
        "explanation": "\\(9-6y+y^2=(3-y)^2\\)。A中间项应为±4ab，B应为±12mn，D的最后一项符号不符。",
        "sourcePart": "全题（去原卷分数或来源前缀）"
      },
      {
        "id": "jnh-168955-7",
        "sourceUnitId": "math-8b-09",
        "slot": 0,
        "hash": "b9d141c6",
        "reason": "检查首尾平方与中项二倍积；第二题必须保留±18。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。"
      },
      {
        "id": "jnh-168955-11",
        "sourceUnitId": "math-8b-09",
        "slot": 1,
        "hash": "c6f1ee90",
        "reason": "直接完全平方补项或代入整体平方，结果9/16与3/4、16。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。"
      },
      {
        "id": "jnh-168955-12",
        "sourceUnitId": "math-8b-09",
        "slot": 1,
        "hash": "62f6440",
        "reason": "直接完全平方补项或代入整体平方，结果9/16与3/4、16。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。"
      },
      {
        "id": "jnh-168966-16",
        "sourceUnitId": "math-8b-09",
        "slot": 2,
        "hash": "3fa1a8cc",
        "reason": "两道直接完全平方公式，计算短。",
        "rubric": "每小问1分：识别二倍积0.5分，正确平方形式0.5分；答案(a+1/2)²、(2x-5y)²。",
        "prompt": "把下列完全平方式因式分解：\n(1)\\(a ^ { 2 } +a+\\frac { 1 } { 4 }\\)；\n(2)\\(4x ^ { 2 } -20xy+25y ^ { 2 }\\)．",
        "answer": "（1）\\(\\left(a + \\frac{1}{2}\\right)^{2}\\)；（2）\\(\\left(2 x - 5 y\\right)^{2}\\)",
        "explanation": "对照首尾平方项，中间项分别为2·a·(1/2)和-2·2x·5y，使用完全平方公式。\n（1）\\(a^{2} + a + \\frac{1}{4}\\)=\\(\\left(a + \\frac{1}{2}\\right)^{2}\\)。\n（2）\\(4 x^{2} - 20 x y + 25 y^{2}\\)=\\(\\left(2 x - 5 y\\right)^{2}\\)。",
        "sourcePart": "全题（去原卷分数或来源前缀）"
      },
      {
        "id": "jnh-168966-26",
        "sourceUnitId": "math-8b-09",
        "slot": 2,
        "hash": "71a034cf",
        "reason": "数值完全平方简算，不直接逐项大数相乘。",
        "rubric": "写成(172+28)²得1分；40000得1分。",
        "prompt": "利用因式分解简化计算：\\(172 ^ { 2 } +56\\times 172+28 ^ { 2 }\\)．",
        "answer": "40000",
        "explanation": "\\(172^2+56\\times172+28^2=(172+28)^2=200^2=40000\\)。",
        "sourcePart": "全题（去原卷分数或来源前缀）"
      },
      {
        "id": "jnh-168955-22",
        "sourceUnitId": "math-8b-09",
        "slot": 3,
        "hash": "239caa13",
        "reason": "先提ab，再识别完全平方，最后条件代入。",
        "rubric": "提出ab得1分；括号a²-2ab+b²得1分；化为ab(a-b)²得1分；代入得2得1分。",
        "prompt": "先因式分解，然后计算求值．\n已知\\(a-b=\\frac { 1 } { 2 }\\)，\\(ab=8\\)，求\\(-2a ^ { 2 } b ^ { 2 } +ab ^ { 3 } +a ^ { 3 } b\\)的值．",
        "answer": "ab(a-b)²，值为2",
        "explanation": "提ab得ab(a²-2ab+b²)=ab(a-b)²=8×(1/2)²=2。",
        "sourcePart": "全题（去原卷分数或来源前缀）"
      },
      {
        "id": "jnh-168955-23",
        "sourceUnitId": "math-8b-09",
        "slot": 3,
        "hash": "8161e9b6",
        "reason": "仅第二问，两层整体完全平方，提高但无需新增定理。",
        "rubric": "设T=x²-6x得1分；T²+18T+81=(T+9)²得1分；T+9=(x-3)²得1分；最终(x-3)⁴得1分。",
        "prompt": "(2)因式分解：\\(\\left ( { x ^ { 2 } -6x } \\right )\\left ( { x ^ { 2 } -6x+18 } \\right )+81\\)；",
        "sourcePart": "仅第（2）问",
        "answer": "(x-3)⁴",
        "explanation": "T=x²-6x，T(T+18)+81=(T+9)²=(x²-6x+9)²=(x-3)⁴。"
      }
    ]
  },
  {
    "unitId": "math-8b-10",
    "nodeId": "definition",
    "title": "分式的定义",
    "profiles": [
      {
        "id": "jnh-160475-1",
        "sourceUnitId": "math-8b-10",
        "slot": 0,
        "hash": "97ade81",
        "reason": "按原式分母是否含字母判断；π是常数，不能约分后再改判。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。"
      },
      {
        "id": "jnh-168957-1",
        "sourceUnitId": "math-8b-10",
        "slot": 0,
        "hash": "db790926",
        "reason": "按原式分母是否含字母判断；π是常数，不能约分后再改判。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。"
      },
      {
        "id": "jnh-168971-5",
        "sourceUnitId": "math-8b-10",
        "slot": 1,
        "hash": "618f22aa",
        "reason": "逐个检查原分母，有4个分式，2a/a仍按原形式归类。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。",
        "prompt": "下列代数式\\(\\frac { 1 } { 4 }\\left ( { 1-x } \\right )\\)，\\(\\frac { x } { 3 }\\)，\\(\\frac { 1 } { x-y }\\)，\\(\\frac { x-2 } { x ^ { 2 } +1 }\\)，\\(\\frac { x-1 } { { \\rm{ \\pi  } } }\\)，\\(\\frac { 2a } { a }\\)，\\(\\frac { 10x } { y ^ { 2 }  }\\)，其中分式共有______个．",
        "answer": "\\(4\\)",
        "explanation": "分母含字母的有1/(x-y)、(x-2)/(x²+1)、2a/a、10x/y²，共4个；能约成整式仍按原形式判断。",
        "sourcePart": "全题（去原卷分数或来源前缀）"
      },
      {
        "id": "jnh-160475-26",
        "sourceUnitId": "math-8b-10",
        "slot": 1,
        "hash": "d02f0d29",
        "reason": "摘选原有填空与题给真/假分式定义；只比较次数，不引入后续运算。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。",
        "prompt": "我们知道，分子比分母小的分数叫做“真分数”，分子大于或等于分母的分数，叫做“假分数”．类似的，我们定义：在分式中，当分子的次数大于或等于分母的次数时，我们称之为“假分式”；当分子的次数小于分母的次数时，我们称之为“真分式”．(1)分式\\(\\frac { x } { x+3 }\\)是______\\((\\)填“真分式”或“假分式”\\()\\)；",
        "answer": "假分式",
        "explanation": "x与x+3的次数同为1，符合题给分子次数大于等于分母次数的假分式定义。",
        "sourcePart": "仅真/假分式定义和第（1）问，删除带分式示例",
        "type": "fill"
      }
    ]
  },
  {
    "unitId": "math-8b-10",
    "nodeId": "meaning",
    "title": "分式有意义",
    "profiles": [
      {
        "id": "jnh-134931-1",
        "sourceUnitId": "math-8b-10",
        "slot": 0,
        "hash": "5fdde85b",
        "reason": "判断原分母非零；x²+3恒正，x-2需排除2。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。"
      },
      {
        "id": "jnh-168957-2",
        "sourceUnitId": "math-8b-10",
        "slot": 0,
        "hash": "403d931e",
        "reason": "判断原分母非零；x²+3恒正，x-2需排除2。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。"
      },
      {
        "id": "jnh-160475-9",
        "sourceUnitId": "math-8b-10",
        "slot": 1,
        "hash": "fe1d14bc",
        "reason": "一次分母零点排除，分别x≠3、x≠7。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。"
      },
      {
        "id": "jnh-168958-9",
        "sourceUnitId": "math-8b-10",
        "slot": 1,
        "hash": "ef0e302e",
        "reason": "一次分母零点排除，分别x≠3、x≠7。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。"
      },
      {
        "id": "jnh-168971-6",
        "sourceUnitId": "math-8b-10",
        "slot": 2,
        "hash": "490da913",
        "reason": "只摘第一问，避免将值为零混入有意义入门题。",
        "rubric": "写出x-1≠0得1分；x≠1得1分。",
        "prompt": "当\\(x\\)取什么值时，分式\\(\\frac { x ^ { 2 } -1 } { x-1 }\\)．\n(1)分式有意义；",
        "sourcePart": "仅第（1）问",
        "answer": "x≠1",
        "explanation": "原分母x-1必须非零，故x≠1，不能先约分再放回禁值。"
      }
    ]
  },
  {
    "unitId": "math-8b-10",
    "nodeId": "zero",
    "title": "分式的值为零",
    "profiles": [
      {
        "id": "jnh-168971-3",
        "sourceUnitId": "math-8b-10",
        "slot": 0,
        "hash": "489ecf16",
        "reason": "同时检查分子为零与原分母非零；表格题仅需代入两处值。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。",
        "prompt": "根据下列表格中的信息，y代表的分式可能是（   ）\nx=-1时y=0；x=1时y无意义；x=-2、0、2处表中均以*表示（未给出具体值）。",
        "answer": 1,
        "explanation": "x=-1值0需分子含x+1，x=1无意义需分母x-1，B符合。",
        "sourcePart": "全题（去原卷分数或来源前缀）"
      },
      {
        "id": "jnh-168971-1-occ2",
        "sourceUnitId": "math-8b-10",
        "slot": 0,
        "hash": "71ef2890",
        "reason": "同时检查分子为零与原分母非零；表格题仅需代入两处值。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。",
        "prompt": "若分式\\(\\frac { x-2 } { x+2 }\\)的值为0，则\\(x\\)的值是（   ）",
        "answer": 1,
        "explanation": "分子x-2=0得2，分母4不为0。",
        "sourcePart": "全题（去原卷分数或来源前缀）"
      },
      {
        "id": "jnh-160475-10",
        "sourceUnitId": "math-8b-10",
        "slot": 1,
        "hash": "a1c02d4d",
        "reason": "分子为零后筛去原分母零点；答案-2、0。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。"
      },
      {
        "id": "jnh-168957-9",
        "sourceUnitId": "math-8b-10",
        "slot": 1,
        "hash": "bde668c8",
        "reason": "分子为零后筛去原分母零点；答案-2、0。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。"
      },
      {
        "id": "jnh-168971-6",
        "sourceUnitId": "math-8b-10",
        "slot": 2,
        "hash": "490da913",
        "reason": "只摘第二问，用平方差和分母排除得到唯一零点。",
        "rubric": "解x²-1=0得到±1得1分；排除1并给x=-1得1分。",
        "prompt": "当\\(x\\)取什么值时，分式\\(\\frac { x ^ { 2 } -1 } { x-1 }\\)．\n(2)分式的值为0．",
        "sourcePart": "仅第（2）问",
        "answer": "x=-1",
        "explanation": "x²-1=0给x=±1；分母x-1非零排除1，保留-1。"
      },
      {
        "id": "jnh-168971-6-occ2",
        "sourceUnitId": "math-8b-10",
        "slot": 2,
        "hash": "58871979",
        "reason": "只摘第一问，不引入后一问分式符号不等式。",
        "rubric": "分子x-3=0求x=3得1分；验证1-2×3=-5≠0得1分。",
        "prompt": "已知分式\\(\\frac { x-3 } { 1-2x }\\)，回答下列问题．\n(1)若分式的值是零，求\\(x\\)的值；",
        "sourcePart": "仅第（1）问",
        "answer": "x=3",
        "explanation": "分子为0得x=3，此时分母1-2x=-5非零，符合。"
      }
    ]
  },
  {
    "unitId": "math-8b-10",
    "nodeId": "property",
    "title": "分式基本性质",
    "profiles": [
      {
        "id": "jnh-160475-3",
        "sourceUnitId": "math-8b-10",
        "slot": 0,
        "hash": "161fa428",
        "reason": "比较分子分母的同比放大，直接应用同乘非零数保持值。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。"
      },
      {
        "id": "jnh-168971-1-occ3",
        "sourceUnitId": "math-8b-10",
        "slot": 0,
        "hash": "7ce62f49",
        "reason": "比较分子分母的同比放大，直接应用同乘非零数保持值。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。",
        "prompt": "如果把分式\\(\\frac { 2x } { x+y }\\)中的\\(x\\)和\\(y\\)都扩大3倍，那么分式的值（    ）",
        "answer": 3,
        "explanation": "代入3x、3y，分子分母同乘3，值不变。",
        "sourcePart": "全题（去原卷分数或来源前缀）"
      },
      {
        "id": "jnh-168957-11",
        "sourceUnitId": "math-8b-10",
        "slot": 1,
        "hash": "438a84d",
        "reason": "原topic meaning的x≠0是同乘因子非零条件；另一题分子4倍分母2倍得16。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。"
      },
      {
        "id": "jnh-168971-5-occ3",
        "sourceUnitId": "math-8b-10",
        "slot": 1,
        "hash": "e3412fd8",
        "reason": "原topic meaning的x≠0是同乘因子非零条件；另一题分子4倍分母2倍得16。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。",
        "prompt": "若分式\\(\\frac { 2x ^ { 2 }  } { x-y }\\)的值为8，当\\(x\\)，\\(y\\)都扩大为原来2倍后，所得分式的值是______．",
        "answer": "16",
        "explanation": "分子扩大4倍、分母2倍，整体2倍，由8变16。",
        "sourcePart": "全题（去原卷分数或来源前缀）"
      },
      {
        "id": "jnh-168971-6-occ3",
        "sourceUnitId": "math-8b-10",
        "slot": 2,
        "hash": "87e2e117",
        "reason": "原topic reduce；第一问只是分子分母同除单项式6abc，直接应用基本性质。",
        "rubric": "说明同除6abc得1分；结果6b²/c得1分。原a、b、c均非零。",
        "prompt": "将下列分式化简\n(1)\\(\\frac { 36ab ^ { 3 } c } { 6abc ^ { 2 }  }\\)",
        "sourcePart": "仅第（1）问",
        "answer": "6b²/c（a、b、c均非零）",
        "explanation": "分子分母同除非零6abc，36ab³c/(6abc²)=6b²/c。"
      },
      {
        "id": "jnh-168971-6-occ4",
        "sourceUnitId": "math-8b-10",
        "slot": 2,
        "hash": "77a50adf",
        "reason": "原topic common；第一问仅将两个分式同乘b/b、a/a，作为基本性质的直接应用。",
        "rubric": "1/a化为b/(ab)得1分、1/b化为a/(ab)得1分；各含同步乘法步骤0.5分、结果0.5分。",
        "prompt": "通分\n(1)\\(\\frac { 1 } { a },\\frac { 1 } { b }\\)",
        "sourcePart": "仅第（1）问",
        "answer": "b/(ab)，a/(ab)（a、b非零）",
        "explanation": "第一个分子分母同乘b，第二个同乘a，分别为b/(ab)、a/(ab)。"
      },
      {
        "id": "jnh-134931-24",
        "sourceUnitId": "math-8b-10",
        "slot": 3,
        "hash": "1f692e2",
        "reason": "只取拓展问；同比参数代入后用基本性质约去同一非零参数，涉及的整式平方已先修。",
        "rubric": "设x=3t,y=-2t,z=4t且t≠0得1分；分子25t²得1分；分母36t²得1分；约得25/36得1分。",
        "prompt": "（2）【拓展应用】已知\\(\\frac { x } { 3 }=-\\frac { y } { 2 }=\\frac { z } { 4 }\\)，求分式\\(\\frac { x ^ { 2 } -2xy+y ^ { 2 }  } { y ^ { 2 } +4yz+4z ^ { 2 }  }\\)的值．",
        "sourcePart": "仅第（2）问",
        "answer": "25/36",
        "explanation": "由公共比t，x=3t,y=-2t,z=4t。分子(x-y)²=25t²，分母(y+2z)²=36t²，t≠0时约得25/36。"
      },
      {
        "id": "jnh-160475-24",
        "sourceUnitId": "math-8b-10",
        "slot": 3,
        "hash": "4d5edc9",
        "reason": "跨reduce，只保留独立第一问；以非零条件和同除x将条件转成x-1/x=2，再用先修乘法公式；不需要分式通分或分式方程算法。",
        "rubric": "指出x非零并由条件求x-1/x=2得1分；平方求x²+1/x²=6得1分；再次平方减2得1分；x⁴+1/x⁴=34得1分。",
        "prompt": "(1)已知\\(\\frac { x } { x ^ { 2 } -x-1 }=1\\)，求\\(x ^ { 2 } +\\frac { 1 } { x ^ { 2 }  }\\)及\\(x ^ { 4 } +\\frac { 1 } { x ^ { 4 }  }\\)的值；",
        "sourcePart": "仅第（1）问",
        "answer": "6；34",
        "explanation": "已知分式等于1，所以x=x²-x-1且x非零。等式同除x得x-1/x=2；平方加2得6，再平方减2得34。"
      }
    ]
  },
  {
    "unitId": "math-8b-10",
    "nodeId": "sign",
    "title": "分式符号变化",
    "profiles": [
      {
        "id": "jnh-168958-5",
        "sourceUnitId": "math-8b-10",
        "slot": 0,
        "hash": "c42e3aea",
        "reason": "跨reduce/property映射：前题-x/[x(x-y)]=-1/(x-y)=1/(y-x)；后题需辨别-a+b=-(a-b)，并判断基本性质。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。"
      },
      {
        "id": "jnh-168957-4",
        "sourceUnitId": "math-8b-10",
        "slot": 0,
        "hash": "9437a040",
        "reason": "跨reduce/property映射：前题-x/[x(x-y)]=-1/(x-y)=1/(y-x)；后题需辨别-a+b=-(a-b)，并判断基本性质。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。"
      },
      {
        "id": "jnh-168971-4-occ5",
        "sourceUnitId": "math-8b-10",
        "slot": 1,
        "hash": "e4a77685",
        "reason": "跨reduce映射：相反因式产生负号，分别(1-a)、-1/(a²+1)代a=0.5得-4/5。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。",
        "prompt": "化简：\\(\\frac { a ^ { 2 } -2a+1 } { 1-a }=\\) ___________．",
        "answer": "\\(1-a\\)",
        "explanation": "(a-1)²/(1-a)=1-a，a≠1。",
        "sourcePart": "全题（去原卷分数或来源前缀）"
      },
      {
        "id": "jnh-168971-4-occ3",
        "sourceUnitId": "math-8b-10",
        "slot": 1,
        "hash": "4c4d7c84",
        "reason": "跨reduce映射：相反因式产生负号，分别(1-a)、-1/(a²+1)代a=0.5得-4/5。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。",
        "prompt": "\\(a=0.5\\)时，分式\\(\\frac { 1-a ^ { 2 }  } { a ^ { 4 } -1 }\\)的值为________．",
        "answer": "\\(-\\frac { 4 } { 5 }\\)",
        "explanation": "原式=-(a²-1)/[(a²-1)(a²+1)]=-1/(a²+1)，代0.5得-4/5，原a≠±1。",
        "sourcePart": "全题（去原卷分数或来源前缀）"
      },
      {
        "id": "jnh-168971-6-occ3",
        "sourceUnitId": "math-8b-10",
        "slot": 2,
        "hash": "87e2e117",
        "reason": "只取第二问，核心是1-a²=(1-a)(1+a)与(a-1)²=(1-a)²；使用先修因式分解及基本性质。",
        "rubric": "正确变号/分解得1分；结果(1-a)/(1+a)得1分。",
        "prompt": "将下列分式化简\n(2)\\(\\frac { a ^ { 2 } -2a+1 } { 1-a ^ { 2 }  }\\)",
        "sourcePart": "仅第（2）问",
        "answer": "(1-a)/(1+a)，a≠±1",
        "explanation": "(a-1)²=(1-a)²，1-a²=(1-a)(1+a)，同除1-a得(1-a)/(1+a)，保留a≠±1。"
      },
      {
        "id": "jnh-168957-19",
        "sourceUnitId": "math-8b-10",
        "slot": 2,
        "hash": "1d16b06b",
        "reason": "原题add标签的小问以相反因式的偶次幂统一分母，结合简单同分母减法，映射分式符号变化。",
        "rubric": "说明相反因式平方相等得1分；完成原题化简结果得1分。",
        "prompt": "计算：\n(1)\\(\\frac { 3m-n } { (m-n) ^ { 2 }  }-\\frac { m+n } { (n-m) ^ { 2 }  }\\)；",
        "sourcePart": "仅第（1）问；沿用已核对题库答案与解析",
        "answer": "（1）2/(m-n)；",
        "explanation": "（1）(n-m)²=(m-n)²，分子3m-n-m-n=2(m-n)，结果2/(m-n)，m≠n。"
      },
      {
        "id": "jnh-168958-19",
        "sourceUnitId": "math-8b-10",
        "slot": 3,
        "hash": "980cfd4c",
        "reason": "原题add标签的小问需要相反因式变号、因式分解与通分，作为符号变化的提高应用。",
        "rubric": "正确处理相反因式的符号得1分；通分得1分；合并并约分得1分；结果及原式取值限制得1分。",
        "prompt": "计算：\n(1)\\(\\frac { 12 } { m ^ { 2 } -9 }+\\frac { 2 } { 3-m }\\)；",
        "sourcePart": "仅第（1）问；沿用已核对题库答案与解析",
        "answer": "（1）-2/(m+3)；",
        "explanation": "（1）通分分子12-2(m+3)=-2(m-3)，结果-2/(m+3)，原式m≠±3。"
      },
      {
        "id": "jnh-168971-10-occ2",
        "sourceUnitId": "math-8b-10",
        "slot": 3,
        "hash": "4a12ef0",
        "reason": "原题multiply标签的第二小问实际为相反分母的加减，需先变号再合并，映射符号变化提高题。",
        "rubric": "相反分母变号得1分；合并前两项得1分；求出最终结果得1分；保留原式取值限制得1分。",
        "prompt": "计算：\n(2)\\(\\frac { x-8 } { x-7 }-\\frac { 1 } { 7-x }-8\\)．",
        "sourcePart": "仅第（2）问；沿用已核对题库答案与解析",
        "answer": "（2）-7。",
        "explanation": "（2）前两项合为1，再减8为-7，x≠7。"
      }
    ]
  },
  {
    "unitId": "math-8b-10",
    "nodeId": "reduce",
    "title": "分式约分",
    "profiles": [
      {
        "id": "jnh-134931-3",
        "sourceUnitId": "math-8b-10",
        "slot": 0,
        "hash": "6bdb9e7c",
        "reason": "检查是否存在可约公因式，不将和式各项当作因式消去。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。"
      },
      {
        "id": "jnh-168957-5",
        "sourceUnitId": "math-8b-10",
        "slot": 0,
        "hash": "31da756d",
        "reason": "检查是否存在可约公因式，不将和式各项当作因式消去。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。"
      },
      {
        "id": "jnh-168957-12",
        "sourceUnitId": "math-8b-10",
        "slot": 1,
        "hash": "8be90656",
        "reason": "因式分解后约公因式，保留原定义域。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。"
      },
      {
        "id": "jnh-168971-4-occ5",
        "sourceUnitId": "math-8b-10",
        "slot": 1,
        "hash": "e4a77685",
        "reason": "因式分解后约公因式，保留原定义域。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。",
        "prompt": "化简：\\(\\frac { a ^ { 2 } -2a+1 } { 1-a }=\\) ___________．",
        "answer": "\\(1-a\\)",
        "explanation": "(a-1)²/(1-a)=1-a，a≠1。",
        "sourcePart": "全题（去原卷分数或来源前缀）"
      },
      {
        "id": "jnh-134931-19",
        "sourceUnitId": "math-8b-10",
        "slot": 2,
        "hash": "f1d6fc4d",
        "reason": "仅第一问，平方差约分后只剩整式减法。",
        "rubric": "x²-1=(x-1)(x+1)并约为x-1得1分；结果0得1分，原x≠-1。",
        "prompt": "计算\n（1）\\(\\frac { x ^ { 2 } -1 } { x+1 }-x+1\\)；",
        "sourcePart": "仅第（1）问",
        "answer": "0（x≠-1）",
        "explanation": "(x²-1)/(x+1)=x-1，所以x-1-x+1=0；原分母要求x≠-1。"
      },
      {
        "id": "jnh-168971-6-occ3",
        "sourceUnitId": "math-8b-10",
        "slot": 2,
        "hash": "87e2e117",
        "reason": "只取第二问，完全平方与平方差约分，步骤短。",
        "rubric": "因式分解及符号处理得1分；(1-a)/(1+a)得1分，a≠±1。",
        "prompt": "将下列分式化简\n(2)\\(\\frac { a ^ { 2 } -2a+1 } { 1-a ^ { 2 }  }\\)",
        "sourcePart": "仅第（2）问",
        "answer": "(1-a)/(1+a)，a≠±1",
        "explanation": "(a-1)²/[(1-a)(1+a)]=(1-a)/(1+a)，原分母排除±1。"
      },
      {
        "id": "jnh-160475-24",
        "sourceUnitId": "math-8b-10",
        "slot": 3,
        "hash": "4d5edc9",
        "reason": "仅第一问，通过分式等式反求x-1/x，再两次平方；用同除非零x与已学乘法公式。",
        "rubric": "由条件得x-1/x=2得1分；平方求x²+1/x²=6得1分；再次平方减2得1分；x⁴+1/x⁴=34得1分。",
        "prompt": "(1)已知\\(\\frac { x } { x ^ { 2 } -x-1 }=1\\)，求\\(x ^ { 2 } +\\frac { 1 } { x ^ { 2 }  }\\)及\\(x ^ { 4 } +\\frac { 1 } { x ^ { 4 }  }\\)的值；",
        "sourcePart": "仅第（1）问",
        "answer": "x²+1/x²=6，x⁴+1/x⁴=34",
        "explanation": "x/(x²-x-1)=1给x²-2x-1=0且x≠0，同除x得x-1/x=2。平方加2得6，再平方减2得34。"
      },
      {
        "id": "jnh-134931-24",
        "sourceUnitId": "math-8b-10",
        "slot": 3,
        "hash": "1f692e2",
        "reason": "跨property；比例参数代入后提取同一公因式并约分，提高题包含设参和完全平方。",
        "rubric": "设x=3t,y=-2t,z=4t且t≠0得1分；分子25t²得1分；分母36t²得1分；25/36得1分。",
        "prompt": "（2）【拓展应用】已知\\(\\frac { x } { 3 }=-\\frac { y } { 2 }=\\frac { z } { 4 }\\)，求分式\\(\\frac { x ^ { 2 } -2xy+y ^ { 2 }  } { y ^ { 2 } +4yz+4z ^ { 2 }  }\\)的值．",
        "sourcePart": "仅第（2）问",
        "answer": "25/36",
        "explanation": "令公共比为t，x=3t,y=-2t,z=4t。分子25t²、分母36t²；原式有意义要求t≠0，可约得25/36。"
      }
    ]
  },
  {
    "unitId": "math-8b-10",
    "nodeId": "common",
    "title": "通分与公分母",
    "profiles": [
      {
        "id": "jnh-168971-1-occ4",
        "sourceUnitId": "math-8b-10",
        "slot": 0,
        "hash": "67c0db0",
        "reason": "识别系数最小公倍数和因式最高次幂，或分母扩大时同步扩大分子。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。",
        "prompt": "分式\\(\\frac { 1 } { 6a ^ { 3 } b }\\)与\\(\\frac { 3 } { 4a }\\)的最简公分母是（）",
        "answer": 2,
        "explanation": "系数最小公倍数12，a最高三次、b一次，12a³b。",
        "sourcePart": "全题（去原卷分数或来源前缀）"
      },
      {
        "id": "jnh-168971-2-occ4",
        "sourceUnitId": "math-8b-10",
        "slot": 0,
        "hash": "91fa79ac",
        "reason": "识别系数最小公倍数和因式最高次幂，或分母扩大时同步扩大分子。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。",
        "prompt": "若将分式\\(\\frac { 3m } { m+n }\\)与\\(\\frac { 2n } { 2\\left ( { m-n } \\right ) }\\)通分，则分式\\(\\frac { 3m } { m+n }\\)的分子应变为（   ）",
        "answer": 0,
        "explanation": "取共同分母2(m+n)(m-n)，第一分子乘2(m-n)，变6m²-6mn。",
        "sourcePart": "全题（去原卷分数或来源前缀）"
      },
      {
        "id": "jnh-168971-3-occ4",
        "sourceUnitId": "math-8b-10",
        "slot": 1,
        "hash": "603ab56a",
        "reason": "同步变换分子/分母；最简公分母3(x+y)(x-y)。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。",
        "prompt": "填空：①\\(\\frac { 3a } { 5xy }=\\frac { (\\ \\ \\ \\ ) } { 10axy }(a≠0)\\)，②\\(\\frac { a+2 } { a ^ { 2 } -4 }=\\frac { 1 } { (\\ \\ \\ \\ ) }\\)，括号内依次填入_____，_____．",
        "answer": "6a²；a-2",
        "explanation": "①分母乘2a，分子也乘2a得6a²；②分解a²-4=(a+2)(a-2)，约后分母a-2，原a≠±2。",
        "sourcePart": "全题（去原卷分数或来源前缀）"
      },
      {
        "id": "jnh-168971-7-occ2",
        "sourceUnitId": "math-8b-10",
        "slot": 1,
        "hash": "7a9976cb",
        "reason": "同步变换分子/分母；最简公分母3(x+y)(x-y)。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。",
        "prompt": "分式\\(\\frac { 1 } { x+y }\\)，\\(\\frac { 1 } { 3(x-y) }\\)，\\(\\frac { 1 } { x ^ { 2 } -y ^ { 2 }  }\\)的最简公分母是____________．",
        "answer": "\\(3\\left ( { x+y } \\right )\\left ( { x-y } \\right )\\)",
        "explanation": "x²-y²=(x+y)(x-y)，取系数3与两因式，公分母3(x+y)(x-y)。",
        "sourcePart": "全题（去原卷分数或来源前缀）"
      },
      {
        "id": "jnh-168971-5-occ4",
        "sourceUnitId": "math-8b-10",
        "slot": 2,
        "hash": "6c4a797d",
        "reason": "仅第一问，单项式分母取最高次数，基础。",
        "rubric": "公分母a²b²得1分；分子b、-2a各0.5分。",
        "prompt": "通分：\n(1)\\(\\frac { 1 } { a ^ { 2 } b }\\)，\\(-\\frac { 2 } { ab ^ { 2 }  }\\)；",
        "sourcePart": "仅第（1）问",
        "answer": "b/(a²b²)，-2a/(a²b²)",
        "explanation": "a与b最高次数均为2；第一式同乘b，第二式同乘a，保留a、b非零。"
      },
      {
        "id": "jnh-168971-6-occ4",
        "sourceUnitId": "math-8b-10",
        "slot": 3,
        "hash": "77a50adf",
        "reason": "两问并存，第二问需要平方差和完全平方分解再取最高幂，综合提高。",
        "rubric": "(1)公分母ab与两个结果正确得1分；(2)分解两分母得1分，公分母(x-y)²(x+y)得1分，两个分子x-y、x+y各0.5分。",
        "prompt": "通分\n(1)\\(\\frac { 1 } { a },\\frac { 1 } { b }\\)\n(2)\\(\\frac { 1 } { x ^ { 2 } -y ^ { 2 }  },\\frac { 1 } { x ^ { 2 } -2xy+y ^ { 2 }  }\\)",
        "answer": "（1）b/(ab)，a/(ab)；（2）(x-y)/[(x-y)²(x+y)]，(x+y)/[(x-y)²(x+y)]。",
        "explanation": "（1）公分母ab，依次b/(ab)、a/(ab)。（2）公分母(x-y)²(x+y)，依次(x-y)/[(x-y)²(x+y)]、(x+y)/[(x-y)²(x+y)]；原各分母非零。",
        "sourcePart": "全题（去原卷分数或来源前缀）"
      },
      {
        "id": "jnh-168958-19",
        "sourceUnitId": "math-8b-10",
        "slot": 3,
        "hash": "980cfd4c",
        "reason": "原题add标签的第一小问以平方差分解、相反因式变号和通分为主要步骤，映射通分的提高应用。",
        "rubric": "分解分母得1分；正确变号并通分得1分；合并约分得1分；结果及原式取值限制得1分。",
        "prompt": "计算：\n(1)\\(\\frac { 12 } { m ^ { 2 } -9 }+\\frac { 2 } { 3-m }\\)；",
        "sourcePart": "仅第（1）问；沿用已核对题库答案与解析",
        "answer": "（1）-2/(m+3)；",
        "explanation": "（1）通分分子12-2(m+3)=-2(m-3)，结果-2/(m+3)，原式m≠±3。"
      }
    ]
  },
  {
    "unitId": "math-8b-10",
    "nodeId": "add",
    "title": "分式加减",
    "profiles": [
      {
        "id": "jnh-160475-2",
        "sourceUnitId": "math-8b-10",
        "slot": 0,
        "hash": "f91b7d48",
        "reason": "同分母或相反分母的直接加减，结果均为1但来源题干不同。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。"
      },
      {
        "id": "jnh-168957-7",
        "sourceUnitId": "math-8b-10",
        "slot": 0,
        "hash": "97c039a3",
        "reason": "同分母或相反分母的直接加减，结果均为1但来源题干不同。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。"
      },
      {
        "id": "jnh-168957-14",
        "sourceUnitId": "math-8b-10",
        "slot": 1,
        "hash": "4277816b",
        "reason": "同分母相减必须给分子括号，约分均为1。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。"
      },
      {
        "id": "jnh-168971-8-occ2",
        "sourceUnitId": "math-8b-10",
        "slot": 1,
        "hash": "b2fb9c93",
        "reason": "同分母相减必须给分子括号，约分均为1。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。",
        "prompt": "计算\\(\\frac { a } { a-b }-\\frac { b } { a-b }=\\)________．",
        "answer": "1",
        "explanation": "同分母相减，(a-b)/(a-b)=1，a≠b。",
        "sourcePart": "全题（去原卷分数或来源前缀）"
      },
      {
        "id": "jnh-168971-10-occ2",
        "sourceUnitId": "math-8b-10",
        "slot": 2,
        "hash": "4a12ef0",
        "reason": "只取第二问，原topic multiply但实质为相反分母加减和常数合并，核准为基础。",
        "rubric": "7-x=-(x-7)并合并前两项为1得1分；最终-7得1分，x≠7。",
        "prompt": "计算：\n(2)\\(\\frac { x-8 } { x-7 }-\\frac { 1 } { 7-x }-8\\)．",
        "sourcePart": "仅第（2）问",
        "answer": "-7（x≠7）",
        "explanation": "减去1/(7-x)等于加上1/(x-7)，前两项(x-7)/(x-7)=1，再减8得-7。"
      },
      {
        "id": "jnh-168958-19",
        "sourceUnitId": "math-8b-10",
        "slot": 2,
        "hash": "980cfd4c",
        "reason": "仅第二问，先将x/(x+1)-1写成-1/(x+1)，两短步骤。",
        "rubric": "正确合并为-1/(x+1)-1/(x-1)得1分；-2x/(x²-1)得1分，x≠±1。",
        "prompt": "计算：\n(2)\\(\\frac { x } { x+1 }-\\frac { 1 } { x-1 }-1\\)．",
        "sourcePart": "仅第（2）问",
        "answer": "-2x/(x²-1)，x≠±1",
        "explanation": "x/(x+1)-1=-1/(x+1)，再通分分子-(x-1)-(x+1)=-2x。"
      },
      {
        "id": "jnh-168971-4-occ7",
        "sourceUnitId": "math-8b-10",
        "slot": 3,
        "hash": "c956a717",
        "reason": "多项式分子合并、提因式、负指数求代入值三层综合。",
        "rubric": "合分子为(x-3)+(x-3)²得1分；因式分解并约得x-3且x≠2得1分；算x=4得1分；代入得1得1分。",
        "prompt": "先化简，再求值：\\(\\left ( { \\frac { x-1 } { x-2 }-\\frac { 2 } { x-2 } } \\right )+\\frac { x ^ { 2 } -6x+9 } { x-2 }\\)，其中\\(x=\\left ( { \\frac { 1 } { 2 } } \\right ) ^ { -2 }\\)．",
        "answer": "x-3，值为1。",
        "explanation": "共同分子(x-3)+(x-3)²=(x-3)(x-2)，约得x-3，x≠2；x=(1/2)^(-2)=4，值1。",
        "sourcePart": "全题（去原卷分数或来源前缀）"
      },
      {
        "id": "jnh-168957-19",
        "sourceUnitId": "math-8b-10",
        "slot": 3,
        "hash": "1d16b06b",
        "reason": "两问构成短综合：第一问统一相反平方分母，第二问三项通分、展开并用完全平方约分。",
        "rubric": "(1)统一分母合并分子并约为2/(m-n)得1分；(2)公分母m²-n²得1分，分子整理为(m+n)²得1分，结果(m+n)/(m-n)且保留m≠±n得1分。",
        "prompt": "计算：\n(1)\\(\\frac { 3m-n } { (m-n) ^ { 2 }  }-\\frac { m+n } { (n-m) ^ { 2 }  }\\)；　　　　　　　(2)\\(\\frac { m } { m-n }-\\frac { n } { m+n }+\\frac { 2mn } { m ^ { 2 } -n ^ { 2 }  }\\)．",
        "answer": "（1）2/(m-n)；（2）(m+n)/(m-n)",
        "explanation": "（1）(n-m)²=(m-n)²，分子3m-n-m-n=2(m-n)，结果2/(m-n)，m≠n。（2）通分分子m(m+n)-n(m-n)+2mn=(m+n)²，结果(m+n)/(m-n)，仍须m≠±n。",
        "sourcePart": "全题（去原卷分数或来源前缀）"
      }
    ]
  },
  {
    "unitId": "math-8b-10",
    "nodeId": "multiply",
    "title": "分式乘除",
    "profiles": [
      {
        "id": "jnh-168971-1-occ5",
        "sourceUnitId": "math-8b-10",
        "slot": 0,
        "hash": "c738d5a0",
        "reason": "直接分式相除或分式奇次乘方，不机械沿用原improved标签。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。",
        "prompt": "已知\\(\\frac { 1 } { a }\\square \\frac { 3 } { a }=\\frac { 1 } { 3 }\\)，能使等式恒成立的运算符号是（    ）",
        "answer": 3,
        "explanation": "(1/a)÷(3/a)=1/3，对所有a≠0成立。",
        "sourcePart": "全题（去原卷分数或来源前缀）"
      },
      {
        "id": "jnh-168971-2-occ5",
        "sourceUnitId": "math-8b-10",
        "slot": 0,
        "hash": "14137076",
        "reason": "直接分式相除或分式奇次乘方，不机械沿用原improved标签。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。",
        "prompt": "计算\\(\\left ( { -\\frac { a ^ { 2 } b } { a-b } } \\right ) ^ { 3 }\\)的结果是（    ）",
        "answer": 2,
        "explanation": "负数奇次幂仍负，分子a指数6、b指数3，分母整体三次，选C。",
        "sourcePart": "全题（去原卷分数或来源前缀）"
      },
      {
        "id": "jnh-168957-15",
        "sourceUnitId": "math-8b-10",
        "slot": 1,
        "hash": "d34eba06",
        "reason": "用倒数计算简单分式除法；检查除式非零。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。"
      },
      {
        "id": "jnh-168971-2-occ6",
        "sourceUnitId": "math-8b-10",
        "slot": 1,
        "hash": "3a44a8f4",
        "reason": "用倒数计算简单分式除法；检查除式非零。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。",
        "prompt": "计算：\\((a+b)\\div (\\frac { 2 } { a }+\\frac { 2 } { b })=\\)____．",
        "answer": "\\(\\frac { 1 } { 2 }ab\\)",
        "explanation": "除式=2(a+b)/(ab)，乘倒数得ab/2；a、b、a+b均非零。",
        "sourcePart": "全题（去原卷分数或来源前缀）"
      },
      {
        "id": "jnh-168971-3-occ6",
        "sourceUnitId": "math-8b-10",
        "slot": 2,
        "hash": "74b2ca37",
        "reason": "仅第一问，单项式分式相乘与约分。",
        "rubric": "乘法列式并约去ab²c得1分；2/(3ac)得1分，a、b、c非零。",
        "prompt": "计算：\n(1)\\(\\frac { ab ^ { 2 }  } { 6c ^ { 2 }  }\\cdot \\frac { 4c } { a ^ { 2 } b ^ { 2 }  }\\)；",
        "sourcePart": "仅第（1）问",
        "answer": "2/(3ac)，a、b、c非零",
        "explanation": "4ab²c/(6a²b²c²)=2/(3ac)，保留原分母限制。"
      },
      {
        "id": "jnh-168971-10-occ2",
        "sourceUnitId": "math-8b-10",
        "slot": 2,
        "hash": "4a12ef0",
        "reason": "仅第一问，两个多项式分式相乘，分解后直接约分。",
        "rubric": "分解x²-4x=x(x-4)、x²-4x+4=(x-2)²得1分；x/(x-2)得1分，x≠2、4。",
        "prompt": "计算：\n(1)\\(\\frac { x-2 } { x-4 }\\cdot \\frac { x ^ { 2 } -4x } { x ^ { 2 } -4x+4 }\\)；",
        "sourcePart": "仅第（1）问",
        "answer": "x/(x-2)，x≠2、4",
        "explanation": "(x-2)/(x-4)乘x(x-4)/(x-2)²，约去公共因式得x/(x-2)。"
      },
      {
        "id": "jnh-160475-20",
        "sourceUnitId": "math-8b-10",
        "slot": 3,
        "hash": "5717543f",
        "reason": "多项式分式相除后代有理数，需同时检查除式和原分母。",
        "rubric": "正确因式分解得1分；除法改乘倒数并约得x/2得1分；原x≠-1、0、1且-1/2合法得1分；值-1/4得1分。"
      },
      {
        "id": "jnh-168971-12-occ2",
        "sourceUnitId": "math-8b-10",
        "slot": 3,
        "hash": "31c0c56c",
        "reason": "先通分除式、因式分解再相除并求值，短综合。",
        "rubric": "括号化成(a²-4)/(a-1)得1分；约得1/(a+2)得1分；限制a≠1、±2及a=3合法得1分；1/5得1分。",
        "prompt": "先化简，再求值：\\(\\frac { a-2 } { a-1 }\\div \\left ( { a+1-\\frac { 3 } { a-1 } } \\right )\\)，其中\\(a=3\\)．",
        "answer": "1/(a+2)，值为1/5。",
        "explanation": "括号合为(a²-4)/(a-1)，乘倒数得1/(a+2)，原a≠1、±2；代3得1/5。",
        "sourcePart": "全题（去原卷分数或来源前缀）"
      }
    ]
  },
  {
    "unitId": "math-8b-10",
    "nodeId": "equation",
    "title": "分式方程",
    "profiles": [
      {
        "id": "jnh-134931-10",
        "sourceUnitId": "math-8b-10",
        "slot": 0,
        "hash": "7e260641",
        "reason": "从总价/数量或路程/速度列方程，条件单一；不需解高次方程。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。"
      },
      {
        "id": "jnh-160475-5",
        "sourceUnitId": "math-8b-10",
        "slot": 0,
        "hash": "cd355f20",
        "reason": "从总价/数量或路程/速度列方程，条件单一；不需解高次方程。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。"
      },
      {
        "id": "jnh-160475-11",
        "sourceUnitId": "math-8b-10",
        "slot": 1,
        "hash": "71a8a896",
        "reason": "去分母得到一次方程并检验，结果-3、1。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。"
      },
      {
        "id": "jnh-168957-16",
        "sourceUnitId": "math-8b-10",
        "slot": 1,
        "hash": "597dad0d",
        "reason": "去分母得到一次方程并检验，结果-3、1。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。"
      },
      {
        "id": "jnh-134931-22",
        "sourceUnitId": "math-8b-10",
        "slot": 2,
        "hash": "d4ca01d",
        "reason": "只第一问，去分母后一次方程，基础。",
        "rubric": "去分母3x-2(x-1)=0得1分；解x=-2得0.5分，分母非零检验得0.5分。",
        "prompt": "解方程：\n（1）\\(\\frac { 3 } { x-1 }-\\frac { 2 } { x }=0\\)；",
        "sourcePart": "仅第（1）问",
        "answer": "x=-2",
        "explanation": "x≠0、1，两边乘x(x-1)得x+2=0，x=-2合法。"
      },
      {
        "id": "jnh-168970-5",
        "sourceUnitId": "math-8b-10",
        "slot": 2,
        "hash": "8495af6f",
        "reason": "只第一问，直接交叉乘并检验。",
        "rubric": "4(x-1)=3x得1分；x=4得0.5分，检查x≠0、1得0.5分。",
        "prompt": "解方程：\n(1)\\(\\frac { 4 } { x }=\\frac { 3 } { x-1 }\\)；",
        "sourcePart": "仅第（1）问",
        "answer": "x=4",
        "explanation": "原分母排除0、1，去分母4x-4=3x得x=4，通过检验。"
      },
      {
        "id": "jnh-160475-21",
        "sourceUnitId": "math-8b-10",
        "slot": 3,
        "hash": "9c31c90e",
        "reason": "单价和及购买台数相等构成应用题，列分式方程再核实情境。",
        "rubric": "设甲x乙120-x且0<x<120得1分；350/x=490/(120-x)得1分；解x=50得1分；乙70并检验均7台得1分。"
      },
      {
        "id": "jnh-168971-11",
        "sourceUnitId": "math-8b-10",
        "slot": 3,
        "hash": "b3b206f7",
        "reason": "工作总量相同、效率增50%、提前6天，建模并检验。",
        "rubric": "设原效率v实际1.5v得1分；1080/v-1080/(1.5v)=6得1分；v=60得1分；正值与18天/12天检验及单位得1分。",
        "prompt": "用方程解决问题：为了提高工作效率，公司计划整理文件1080份．由于青年员工支援，实际每天整理的文件份数比原计划每天多\\(50\\%\\)，结果提前6天完成任务．原计划每天整理多少份文件？",
        "answer": "原计划每天整理60份文件",
        "explanation": "1080/v-1080/(1.5v)=6，即360/v=6，v=60份/天。",
        "sourcePart": "全题（去原卷分数或来源前缀）"
      }
    ]
  },
  {
    "unitId": "math-8b-10",
    "nodeId": "extraneous",
    "title": "增根与检验",
    "profiles": [
      {
        "id": "jnh-134931-8",
        "sourceUnitId": "math-8b-10",
        "slot": 0,
        "hash": "804a212f",
        "reason": "单一禁值代入去分母方程，直接求参数-2、4。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。"
      },
      {
        "id": "jnh-168970-4-occ2",
        "sourceUnitId": "math-8b-10",
        "slot": 0,
        "hash": "e01f4041",
        "reason": "单一禁值代入去分母方程，直接求参数-2、4。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。"
      },
      {
        "id": "jnh-160475-15",
        "sourceUnitId": "math-8b-10",
        "slot": 1,
        "hash": "c5f8da97",
        "reason": "去分母后的唯一候选落在禁值才无解，分别a=5、m=2。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。"
      },
      {
        "id": "jnh-168957-17",
        "sourceUnitId": "math-8b-10",
        "slot": 1,
        "hash": "8fe4c66",
        "reason": "去分母后的唯一候选落在禁值才无解，分别a=5、m=2。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。"
      },
      {
        "id": "jnh-168970-6",
        "sourceUnitId": "math-8b-10",
        "slot": 2,
        "hash": "879152c",
        "reason": "仅第二问，求出禁值再检验舍去。",
        "rubric": "去分母x-3+2(x+3)=12得1分；候选x=3得0.5分；分母为0故无解得0.5分。",
        "prompt": "解方程：\n(2)\\(\\frac { 1 } { x+3 }+\\frac { 2 } { x-3 }=\\frac { 12 } { x ^ { 2 } -9 }\\)．",
        "sourcePart": "仅第（2）问",
        "answer": "无解（候选x=3为增根）",
        "explanation": "x≠±3，去分母3x+3=12得x=3，原分母为零，舍去。"
      },
      {
        "id": "jnh-168958-21",
        "sourceUnitId": "math-8b-10",
        "slot": 2,
        "hash": "ead68541",
        "reason": "仅第二问，统一相反分母后一次方程，着重检验。",
        "rubric": "去分母3(x-2)+4(x+2)=16得1分；候选2得0.5分；排除增根并判无解得0.5分。",
        "prompt": "解分式方程：\n(2)\\(\\frac { 3 } { x+2 }-\\frac { 4 } { 2-x }=\\frac { 16 } { x ^ { 2 } -4 }\\)",
        "sourcePart": "仅第（2）问",
        "answer": "无解（候选x=2为增根）",
        "explanation": "原x≠±2，去分母得7x+2=16，候选x=2不合法。"
      },
      {
        "id": "jnh-168957-23",
        "sourceUnitId": "math-8b-10",
        "slot": 3,
        "hash": "bf0feb6c",
        "reason": "区分增根无解与一次项系数为零的无解，两个情形不能漏。",
        "rubric": "化成(m-2)x=-4得1分；(1)m=-2得1分；(2)m=2导致矛盾得1分，m=-2导致增根并总结两值得1分。",
        "prompt": "已知关于\\(x\\)的分式方程\\(\\frac { 2 } { 1-x }=\\frac { mx } { x-1 }-2\\)．\n(1)若方程的增根为\\(x=1\\)，求\\(m\\)的值．\n(2)若方程无解，求\\(m\\)的值．",
        "answer": "（1）m=-2；（2）m=-2或2",
        "explanation": "原式要求x≠1，去分母得-2=mx-2(x-1)，即(m-2)x=-4。（1）代增根x=1得m=-2。（2）m=2时整式方程0=-4无解；m≠2时唯一解x=-4/(m-2)，当m=-2时x=1无效。因此m=2或-2。",
        "sourcePart": "全题（去原卷分数或来源前缀）"
      },
      {
        "id": "jnh-168970-14",
        "sourceUnitId": "math-8b-10",
        "slot": 3,
        "hash": "ed1f173c",
        "reason": "给定参数解方程并检验，再反求两种增根参数，短综合。",
        "rubric": "去分母(m+1)x=4m+1得1分；(1)x=17/5且合法得1分；(2)x=3得m=2、x=-3得m=-4/7各1分。"
      }
    ]
  },
  {
    "unitId": "math-8b-11",
    "nodeId": "radical-domain",
    "title": "二次根式与有意义条件",
    "profiles": [
      {
        "id": "ms26-04-4-1",
        "sourceUnitId": "math-8b-11",
        "slot": 0,
        "hash": "da21b8cc",
        "reason": "根号内非负，分母中的根式严格正；x≤3与x>4，注意端点。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。"
      },
      {
        "id": "ms26-03-4-1",
        "sourceUnitId": "math-8b-11",
        "slot": 0,
        "hash": "afc12f7d",
        "reason": "根号内非负，分母中的根式严格正；x≤3与x>4，注意端点。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。"
      },
      {
        "id": "ms26-05-11-1",
        "sourceUnitId": "math-8b-11",
        "slot": 1,
        "hash": "25979f4f",
        "reason": "单根式及两个定义域条件交集，x≥3与2≤x<5。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。"
      },
      {
        "id": "ms26-08-25-1",
        "sourceUnitId": "math-8b-11",
        "slot": 1,
        "hash": "7088f085",
        "reason": "单根式及两个定义域条件交集，x≥3与2≤x<5。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。"
      },
      {
        "id": "ms26-03-22-1",
        "sourceUnitId": "math-8b-11",
        "slot": 2,
        "hash": "d89e6c2e",
        "reason": "跨radical-multiply，仅第一问反例检验，关键是负被开方数在实数范围无意义。",
        "rubric": "指出√(-4)、√(-9)无意义而拆分错误得1分；先算36再开方得6得1分。",
        "prompt": "各式是否正确，不正确的请予以改正：\n（1）\\(\\sqrt { (-4)×(-9) }=\\sqrt { -4 }×\\sqrt { -9 }\\)；",
        "sourcePart": "仅第（1）问",
        "answer": "错误；正确结果为6。",
        "explanation": "(-4)(-9)=36，√36=6。实数范围内√(-4)、√(-9)无意义，不能拆开。"
      },
      {
        "id": "jnh-168580-12",
        "sourceUnitId": "math-8a-02",
        "slot": 2,
        "hash": "7f6094d0",
        "reason": "跨先修实数单元，仅第三问；与前两问数轴无关，以根式及绝对值非负推出各为零。立方根已先修。",
        "rubric": "非负项互为相反数推出d=-9、c=3得1分；cd=-27且立方根-3得1分。",
        "prompt": "(3)若在数轴上有\\(C,D\\)两点分别表示实数\\(c,d\\)，且\\(\\left | { 3c+d } \\right  |\\)与\\(\\sqrt { d+9 }\\)互为相反数，求\\(cd\\)的立方根．",
        "sourcePart": "仅第（3）问",
        "answer": "-3",
        "explanation": "|3c+d|与√(d+9)均非负，互为相反数只能均为0。d=-9，3c+d=0给c=3，cd=-27的立方根为-3。"
      },
      {
        "id": "jnh-152594-20",
        "sourceUnitId": "math-8a-02",
        "slot": 3,
        "hash": "c20d9493",
        "reason": "跨先修实数单元，仅第二问；联立两个有意义条件锁定x，再求y及立方根，完全不依赖后续根式加减乘除。",
        "rubric": "条件写为x-3≥0、3-x≥0得1分；x=3得1分；y=8得1分；x+3y=27的立方根3得1分。",
        "prompt": "（2）若x，y都是实数，且\\(y=8+\\sqrt { x-3 }+\\sqrt { 3-x }\\)，求\\(x+3y\\)的立方根．",
        "sourcePart": "仅第（2）问",
        "answer": "3",
        "explanation": "同时要求x≥3、x≤3，故x=3，两根式为0，y=8。x+3y=27，立方根为3。"
      },
      {
        "id": "jnh-169824-19",
        "sourceUnitId": "math-8a-02",
        "slot": 3,
        "hash": "4c7a1190",
        "reason": "跨先修实数单元，仅第二问；非负项互为相反数、平方根整数部分、算术平方根三层综合。",
        "rubric": "非负项相反说明均为0得1分；求x=3、y=4得1分；3<√15<4故z=3得1分；√(x-y+z)=√2得1分。",
        "prompt": "（2）已知2(x-3)²与√(3y-12)互为相反数，z是√15的整数部分，求x-y+z的算术平方根。",
        "sourcePart": "仅第（2）问",
        "answer": "√2",
        "explanation": "2(x-3)²≥0、√(3y-12)≥0，和为0给x=3、y=4。√15整数部分z=3，x-y+z=2，其算术平方根√2。"
      }
    ]
  },
  {
    "unitId": "math-8b-11",
    "nodeId": "radical-simplify",
    "title": "二次根式的性质与化简",
    "profiles": [
      {
        "id": "ms26-01-10-1",
        "sourceUnitId": "math-8b-11",
        "slot": 0,
        "hash": "13267d9d",
        "reason": "平方根平方得到绝对值，根据已知范围确定符号；非负性的直接应用。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。"
      },
      {
        "id": "ms26-08-14-1",
        "sourceUnitId": "math-8b-11",
        "slot": 0,
        "hash": "f4cd821d",
        "reason": "平方根平方得到绝对值，根据已知范围确定符号；非负性的直接应用。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。"
      },
      {
        "id": "ms26-01-11-1",
        "sourceUnitId": "math-8b-11",
        "slot": 1,
        "hash": "714eb345",
        "reason": "直接运用√(a²)=|a|，任意a≤0及m=±3。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。"
      },
      {
        "id": "ms26-08-27-1",
        "sourceUnitId": "math-8b-11",
        "slot": 1,
        "hash": "bf214799",
        "reason": "直接运用√(a²)=|a|，任意a≤0及m=±3。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。"
      },
      {
        "id": "ms26-03-17-1",
        "sourceUnitId": "math-8b-11",
        "slot": 2,
        "hash": "c8fbdd05",
        "reason": "只选第四项，按最简二次根式条件解释。",
        "rubric": "判断√6是最简二次根式得1分；说明被开方数为整数且无大于1的平方因数得1分。",
        "prompt": "判断下列各式中哪些是最简二次根式，哪些不是？为什么？\n（4）\\(\\sqrt { 6 }\\)；",
        "sourcePart": "仅第（4）问",
        "answer": "√6是最简二次根式。",
        "explanation": "6=2×3，无大于1的平方因数，且被开方数不含分母。"
      },
      {
        "id": "ms26-05-19-1",
        "sourceUnitId": "math-8b-11",
        "slot": 2,
        "hash": "bb308c53",
        "reason": "跨radical-multiply：实质(√6)²=6性质，余下整数运算。",
        "rubric": "算出(√6)²=6及2×(-3)=-6得1分；结果0得1分。"
      },
      {
        "id": "ms26-11-20-1",
        "sourceUnitId": "math-8b-11",
        "slot": 3,
        "hash": "1a7327b4",
        "reason": "辨认漏绝对值的错误，用a=√2<2决定符号，再给正确过程。",
        "rubric": "指出错误来自漏绝对值得1分；写√((a-2)²)=|a-2|得1分；由a<2取2-a得1分；4√2-2得1分。"
      },
      {
        "id": "ms26-03-19-1",
        "sourceUnitId": "math-8b-11",
        "slot": 3,
        "hash": "5cc02a4d",
        "reason": "分母配方、符号判定、分母有理化，限于性质化简。",
        "rubric": "分母分解3(xy-3)²得1分；开方保留|xy-3|得1分；用xy>3去绝对值得1分；√3/[3(xy-3)]得1分。"
      }
    ]
  },
  {
    "unitId": "math-8b-11",
    "nodeId": "radical-multiply",
    "title": "二次根式的乘除",
    "profiles": [
      {
        "id": "ms26-01-13-1",
        "sourceUnitId": "math-8b-11",
        "slot": 0,
        "hash": "2db40cd4",
        "reason": "共轭相乘或根式连续乘除；直接运算法则，计算量适中。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。"
      },
      {
        "id": "ms26-08-15-1",
        "sourceUnitId": "math-8b-11",
        "slot": 0,
        "hash": "aa9e454d",
        "reason": "共轭相乘或根式连续乘除；直接运算法则，计算量适中。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。"
      },
      {
        "id": "ms26-08-39-1",
        "sourceUnitId": "math-8b-11",
        "slot": 1,
        "hash": "7dae9186",
        "reason": "根式合并为√49=7；平方差积为-1后平方得1。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。"
      },
      {
        "id": "ms26-08-40-1",
        "sourceUnitId": "math-8b-11",
        "slot": 1,
        "hash": "59c63fbc",
        "reason": "根式合并为√49=7；平方差积为-1后平方得1。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。"
      },
      {
        "id": "jnh-164862-q21",
        "sourceUnitId": "math-8b-11",
        "slot": 2,
        "hash": "f9c1a50a",
        "reason": "只第二问，直接将两个非负被开方数相除。",
        "rubric": "合为√[(2/9)/(1/18)]得1分；√4=2得1分。",
        "prompt": "计算：\n(2)\\(\\sqrt { \\frac { 2 } { 9 } }÷\\sqrt { \\frac { 1 } { 18 } }\\)；",
        "sourcePart": "仅第（2）问",
        "answer": "2",
        "explanation": "(2/9)/(1/18)=4，故商为√4=2。"
      },
      {
        "id": "ms26-10-20-1",
        "sourceUnitId": "math-8b-11",
        "slot": 2,
        "hash": "64d32000",
        "reason": "跨radical-add，只第二问；两共轭根式直接用平方差，当前真题入口可见。",
        "rubric": "用平方差得到(√5)²-(2√3)²得1分；5-12=-7得1分。",
        "prompt": "计算\n(2)\\(\\left ( { \\sqrt { 5 }+2\\sqrt { 3 } } \\right )\\left ( { \\sqrt { 5 }-2\\sqrt { 3 } } \\right )\\)．",
        "sourcePart": "仅第（2）问",
        "answer": "-7",
        "explanation": "两因式为A+B和A-B，乘积5-4×3=-7。"
      },
      {
        "id": "ms26-10-21-1",
        "sourceUnitId": "math-8b-11",
        "slot": 3,
        "hash": "68120622",
        "reason": "用a+b与ab整体计算，避免无目的展开，公式及乘法综合。",
        "rubric": "a+b=6得1分；ab=1得1分；原式=(a+b)²-5ab得1分；31得1分。"
      },
      {
        "id": "ms26-05-22-1",
        "sourceUnitId": "math-8b-11",
        "slot": 3,
        "hash": "82a9841e",
        "reason": "先整式展开消项，再用共轭相乘代值，含两层运算。",
        "rubric": "正确展开(x-2y)²得1分；合并全部项为xy得1分；代入(√5+1)(√5-1)/4得1分；结果1得1分。"
      }
    ]
  },
  {
    "unitId": "math-8b-11",
    "nodeId": "radical-add",
    "title": "二次根式的加减",
    "profiles": [
      {
        "id": "ms26-01-15-1",
        "sourceUnitId": "math-8b-11",
        "slot": 0,
        "hash": "d0c6392c",
        "reason": "识别同类二次根式或将√8=2√2后合并，基础。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。"
      },
      {
        "id": "ms26-08-18-1",
        "sourceUnitId": "math-8b-11",
        "slot": 0,
        "hash": "a8051f11",
        "reason": "识别同类二次根式或将√8=2√2后合并，基础。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。"
      },
      {
        "id": "ms26-08-42-1",
        "sourceUnitId": "math-8b-11",
        "slot": 1,
        "hash": "3e6b6ce7",
        "reason": "根式化简后合并系数，结果4√5/5、2√7。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。"
      },
      {
        "id": "ms26-06-12-1",
        "sourceUnitId": "math-8b-11",
        "slot": 1,
        "hash": "9ea281b1",
        "reason": "根式化简后合并系数，结果4√5/5、2√7。",
        "rubric": "答案完全正确得2分，否则0分；不要求推导步骤。"
      },
      {
        "id": "ms26-10-20-1",
        "sourceUnitId": "math-8b-11",
        "slot": 2,
        "hash": "64d32000",
        "reason": "只第一问，三项同类根式直接相加减。",
        "rubric": "化为3√3-5√3+2√3得1分；结果0得1分。",
        "prompt": "计算\n(1)\\(\\sqrt { 27 }-\\sqrt { 75 }+\\sqrt { 12 }\\)；",
        "sourcePart": "仅第（1）问",
        "answer": "0",
        "explanation": "√27=3√3，√75=5√3，√12=2√3，系数3-5+2=0。"
      },
      {
        "id": "ms26-09-21-1",
        "sourceUnitId": "math-8b-11",
        "slot": 2,
        "hash": "4ae4dcea",
        "reason": "只第一问，含分数被开方数的同类根式合并。",
        "rubric": "化成3√2+2√2-√2/2得1分；9√2/2得1分。",
        "prompt": "已知三个实数：\\(\\sqrt { 18 }\\)，\\(\\sqrt { 8 }\\)，\\(\\sqrt { \\frac { 1 } { 2 } }\\)．\n（1）计算：\\(\\sqrt { 18 }\\)+\\(\\sqrt { 8 }\\)－\\(\\sqrt { \\frac { 1 } { 2 } }\\)．",
        "sourcePart": "仅第（1）问",
        "answer": "9√2/2",
        "explanation": "三个根式依次为3√2、2√2、√2/2，系数3+2-1/2=9/2。"
      },
      {
        "id": "ms26-02-18-1",
        "sourceUnitId": "math-8b-11",
        "slot": 3,
        "hash": "4e1ca4ad",
        "reason": "只第二问，化简分式根式与平方根绝对值，再归并同类项。",
        "rubric": "√18-√(9/2)=3√2/2得1分；(√3+√6)/√3=1+√2得1分；√((1-√2)²)=√2-1得1分；3√2/2-2得1分。",
        "prompt": "计算：\n（2）\\(\\sqrt{18}-\\sqrt{\\frac{9}{2}}-\\frac{\\sqrt{3}+\\sqrt{6}}{\\sqrt{3}}+\\sqrt{{(1-\\sqrt{2})}^{2}}\\)．",
        "sourcePart": "仅第（2）问",
        "answer": "3√2/2-2",
        "explanation": "原式=3√2-3√2/2-(1+√2)+(√2-1)=3√2/2-2。"
      },
      {
        "id": "ms26-02-34-1",
        "sourceUnitId": "math-8b-11",
        "slot": 3,
        "hash": "4537eb33",
        "reason": "跨radical-multiply，仅第二问：绝对值判号与分配律后合并，适合4分短综合。",
        "rubric": "-1^2022=-1得1分；|√3-3|=3-√3得1分；-2(√3-2)=-2√3+4得1分；6-3√3得1分。",
        "prompt": "计算：\n（2）\\(-{1}^{2022}+|\\sqrt{3}-3|-2(\\sqrt{3}-2)\\)；",
        "sourcePart": "仅第（2）问",
        "answer": "6-3√3",
        "explanation": "由于√3<3，原式=-1+3-√3-2√3+4=6-3√3。"
      }
    ]
  }
];
