// One fingerprint contract for the authoring tool and the student reader.
const stable = value => {
  if (typeof value === 'string') return value.replace(/\r\n?/g, '\n');
  if (Array.isArray(value)) return value.map(stable);
  if (value && typeof value === 'object') return Object.fromEntries(Object.keys(value).sort().filter(key => value[key] !== undefined).map(key => [key, stable(value[key])]));
  return value;
};
const nullableRevision = value => Number.isSafeInteger(value) && value >= 0 ? value : null;

export function mediaContent(question) {
  const original = question.mediaQuestion || question;
  const q = original.sourcePhoto || question.sourcePhoto || original;
  const photo = !!(original.sourcePhoto || question.sourcePhoto);
  return stable({
    schema: 'question-media-v1', subject: 'math',
    prompt: photo ? q.text : q.prompt ?? q.text ?? '',
    type: q.questionType ?? q.type ?? '', options: q.options ?? [],
    answer: q.answer ?? null, answers: q.answers ?? null,
    explanation: q.explanation ?? q.explain ?? '',
    diagram: q.diagram ?? '', drawing: q.drawing ?? q.figureDrawing ?? null,
    figures: q.figures ?? [], figureVersion: photo ? nullableRevision(q.figureVersion) : null,
    knowledgePoints: q.knowledgePoints ?? [], topic: q.topic ?? q.practice?.nodeId ?? '',
    // For image bytes replaced at the same URL, authors must change mediaRevision
    // or the source's figureVersion. Metadata lookup never downloads question images.
    mediaRevision: q.mediaRevision ?? null, mediaFigureHashes: q.mediaFigureHashes ?? null,
    revision: photo ? nullableRevision(q.revision) : null
  });
}

export async function sha256(bytes) {
  const data = typeof bytes === 'string' ? new TextEncoder().encode(bytes) : bytes;
  const digest = await globalThis.crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(digest)].map(value => value.toString(16).padStart(2, '0')).join('');
}

export async function mediaIdentity(question, {unitId, studentId = null, bankRevision} = {}) {
  const original = question.mediaQuestion || question;
  const photo = original.sourcePhoto || question.sourcePhoto;
  const q = photo || original;
  const id = photo ? photo.id : original.id || original.qid;
  const unit = unitId || q.unitId || original.unitId || question.unitId;
  if (typeof id !== 'string' || !id || typeof unit !== 'string' || !/^math-8[ab]-\d{2}$/.test(unit)) throw Error('题目媒体缺少有效题目与单元标识。');
  if (photo && !studentId) throw Error('私人题目需要学生账号。');
  return {
    questionId: id, unitId: unit, studentId: photo ? studentId : null,
    contentHash: await sha256(JSON.stringify(mediaContent(question))),
    revision: photo ? nullableRevision(photo.revision) : null,
    figureVersion: photo ? nullableRevision(photo.figureVersion) : null,
    topic: original.topic || q.practice?.nodeId || question.topic || '',
    bankRevision: bankRevision || original.bankRevision || question.bankRevision || '',
    sourceKey: photo ? `${photo.id}:${photo.revision}:${photo.figureVersion}` : '',
    slotId: original.id || question.id || id
  };
}
