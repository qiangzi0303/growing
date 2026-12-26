export const linearFilms = {
  water:'量筒里的函数', origin:'过原点的条件', points:'两点作图', shift:'直线平移',
  sign:'增减看谁', solve:'两点求式', fees:'骑行计费', scale:'杆秤的刻度',
  meet:'交点与解', parallel:'公共解有几组'
};

// Opening diagrams use data coordinates. The frame clips the lines at its edges.
function lesson(code,title,question,formula,models,graph){
  return {section:code+'　'+title,question,formula,models,graph,
    lead:'这一课学习'+title+'。先理解条件和方法，再用例子检查，最后暂停自测。'};
}
export const linearLessons = {
  'function-variable':lesson('5.1','变量、常量与函数','投进同样多的玻璃球，水面高度能有两个值吗？','y = 10 + 0.2x',['water'],
    {points:[[0,10],[5,11],[10,12],[15,13],[20,14]],bounds:[-4,24,9,15]}),
  'linear-function':lesson('5.2','一次函数与正比例函数','把直线向下移多少，它就会经过原点？','y = 2x + 2',['origin'],
    {lines:[[2,2],[2,0]],points:[[0,2],[0,0]]}),
  'line-graph':lesson('5.3','一次函数的图象','怎样用两个点画出整条直线？','y = 2x + 1',['points','shift'],
    {lines:[[2,1]],points:[[0,1],[1,3]]}),
  'line-monotone':lesson('5.3','一次函数的增减性','为什么两条直线在纵轴上交于同一点，变化方向却相反？','y = x + 1　与　y = −x + 1',['sign'],
    {lines:[[1,1],[-1,1]],points:[[0,1]]}),
  'line-coefficients':lesson('5.3','待定系数求解析式','怎样从两个点算出 k 和 b？','A(−1, −1)　B(2, 5)',['solve'],
    {lines:[[2,1]],points:[[-1,-1],[2,5]]}),
  'line-model':lesson('5.4','一次函数解决实际问题','骑多久，两种方案的费用相同？','y = 6x　与　y = 3x + 6',['fees','scale'],
    {lines:[[6,0,0,4],[3,6,0,4]],points:[[2,12]],bounds:[-0.6,4.6,-3,27]}),
  'line-system':lesson('5.5','一次函数与二元一次方程','为什么交点的坐标能同时满足两个方程？','y = x + 1　与　y = −x + 5',['meet','parallel'],
    {lines:[[1,1],[-1,5]],points:[[2,3]],bounds:[-2,6,-1,6]})
};
