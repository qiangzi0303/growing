// Layout-only normalization of source table cells. Values and question wording
// stay unchanged; the source fingerprint is checked before this presentation step.
const tableRows=[
 [
  ['借书次数/次','0','1','2','3','4及4以上'],
  ['学生人数/人','45','33','15','5','2']
 ],
 [
  ['组别','\\(A\\)','\\(B\\)','\\(C\\)','\\(D\\)','\\(E\\)'],
  ['视力','\\(4.0-4.3\\)','\\(4.3-4.6\\)','\\(4.6-4.9\\)','\\(4.9-5.2\\)','\\(5.2-5.5\\)'],
  ['人数（频数）','20','\\(a\\)','\\(b\\)','70','10']
 ]
];
export function dailySourcePrompt(prompt){
 let text=prompt.replace(/^[（(](?:本题)?\s*\d+(?:\.\d+)?\s*分[）)]\s*/,'');
 for(const rows of tableRows)text=text.replace(rows.flat().join('\n'),rows.map(row=>row.join(' ｜ ')).join('\n'));
 return text.replace(/\n[ \t]*\n+/g,'\n').trim();
}
export const dailyWideFigure=(id,diagram)=>/<table\b/i.test(diagram)||(diagram.match(/<img\b/gi)||[]).length>1||['jnh-160690-23','jnh-132501-20'].includes(id);
