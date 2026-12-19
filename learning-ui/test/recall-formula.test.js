import test from 'node:test';
import assert from 'node:assert/strict';
import {recallHtml} from '../src/recall-formula.ts';
import {chatMarkdown} from '../src/unit-chat-markdown.ts';

test('spoken math keeps signs, order and symbols including an intentionally false equation',()=>{
  for (const [spoken,expected] of [
    ['我认为，a 的平方减 b 的平方等于 c 的平方。','a^2-b^2=c^2'],
    ['x 的平方加二 x 加一','x^2+2x+1'],
    ['根号下 x 平方加 y 平方','\\sqrt{x^2+y^2}'],
    ['三分之二','\\frac{2}{3}'],
    ['y 等于 k x 加 b','y=kx+b'],
    ['角 ABC 等于九十度','\\angle ABC=90^{\\circ}'],
    ['AB 垂直于 CD','AB\\perp CD'],
    ['三角形 ABC 全等于三角形 DEF','\\triangle ABC\\cong \\triangle DEF'],
    ['x 大于等于负三','x\\ge -3'],
    ['密度等于质量除以体积','\\rho =\\frac{m}{V}'],
    ['速度等于路程除以时间','v=\\frac{s}{t}'],
    ['重力等于质量乘以 g','G=m\\times g'],
    ['a²-b²=c²','a^2-b^2=c^2']
  ]){
    const html=recallHtml(spoken,true);
    assert.equal(html.match(/<annotation[^>]*>(.*?)<\/annotation>/)?.[1],expected,spoken);
    assert.equal(recallHtml(spoken,false),spoken);
  }
  for(const ambiguous of ['根号x加y','一加二分之三','x的平方加','今天说了三句话']) assert.equal(recallHtml(ambiguous,true),ambiguous);
});

test('inline and display TeX work in both directions without interpreting user HTML',()=>{
  for(const render of [recallHtml,chatMarkdown]){
    const html=render('说明 $x^2$ 和 \\(y^2\\)，另有 $$\\frac{1}{2}$$ 与 \\[a+b\\]。');
    assert.equal(html.match(/<annotation /g)?.length,4);
    assert.equal(html.match(/class="katex-display"/g)?.length,2);
    assert.doesNotMatch(render('<img src=x onerror=alert(1)> $\\href{javascript:alert(1)}{点我}$'),/<img|href="javascript:/);
  }
  assert.equal(recallHtml('$\\frac{$'),'$\\frac{$');
});
