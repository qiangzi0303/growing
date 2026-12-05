import {sha256} from './question-media.mjs';
const stable=value=>Array.isArray(value)?value.map(stable):value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().map(k=>[k,stable(value[k])])):typeof value==='string'?value.replace(/\r\n?/g,'\n'):value;
// Deliberately independent of the existing mathematics fingerprint and rules.
export function physicsContent(question){
 const q=question.mediaQuestion||question;
 return stable({schema:'physics-media-v1',prompt:q.prompt||'',type:q.type||'choice',options:q.options||[],answer:q.answer??null,answers:q.answers??null,fillRule:q.fillRule??null,explanation:q.explanation||'',diagram:q.diagram||'',explanationDiagram:q.explanationDiagram||'',figure:q.figure??null,figures:q.figures??[],drawing:q.drawing??null,mediaRevision:q.mediaRevision??null,mediaFigureHashes:q.mediaFigureHashes??null});
}
export const physicsHash=q=>sha256(JSON.stringify(physicsContent(q)));
export function normalizePhysicsAnswer(value){return String(value??'').normalize('NFKC').trim().replace(/[\s,，;；]+/g,';').replace(/^;|;$/g,'');}
