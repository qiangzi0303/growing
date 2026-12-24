export const chapterLessons = {
  pythagoras: {
    section:'3.1　勾股定理的探究',
    question:'四块三角形换个位置，为什么会得到一个平方和？',
    lead:'这一课学习勾股定理。先理解条件和方法，再用例子检查，最后暂停自测。',
    formula:'a² + b² = c²',
    models:['proof','area']
  },
  'pyth-converse': {
    section:'3.2　勾股定理的逆定理',
    question:'只有三条边的长度，怎样证明一个角是直角？',
    lead:'这一课学习勾股定理的逆定理。先理解条件和方法，再用例子检查，最后暂停自测。',
    formula:'a² + b² = c²  ⇒  ∠C = 90°',
    definition:'在三角形中，把最长边记作 c，它所对的角记作 ∠C。若另外两边的平方和恰好等于 c²，就能判定 ∠C 是直角。满足这个等式的三个正整数叫作勾股数。',
    models:['sss','fold']
  },
  'pyth-apply': {
    section:'3.3　勾股定理的简单应用',
    question:'梯脚向外移一段，梯顶会下降同样的距离吗？',
    lead:'这一课学习勾股定理的应用。先理解条件和方法，再用例子检查，最后暂停自测。',
    formula:'h² + x² = L²',
    definition:'先把实物换成线段。竖直的墙和水平地面相交成直角，靠墙高度 h 和梯脚离墙距离 x 是直角边，梯长 L 是斜边。梯子滑动时，变化的是两条直角边的长度。',
    models:['ladder','unroll','grid']
  }
};

export const proofFilms = {
  proof:'拼图证明', area:'等面积求高',
  sss:'构造全等', fold:'折叠找等长',
  ladder:'梯子滑动', unroll:'展开求最短', grid:'坐标距离'
};
