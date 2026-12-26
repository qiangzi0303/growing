// This handler also runs inside sandboxed lessons, so keep it self-contained.
export function lessonSpace(event) {
  if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (event.code !== 'Space' && event.key !== ' ') return;
  const button = event.target;
  const doc = button.ownerDocument;
  if (!button.matches?.('#lesson-controls .full, #lesson-controls .zoom, #fullscreen, #exit-fullscreen, #zoom')) return;
  if (doc.querySelector('#stage.assessing')) return;
  const play = doc.getElementById('play');
  if (!play) return;
  // Cancel the focused size button's click on keyup, including during key repeat.
  event.preventDefault();
  event.stopPropagation();
  if (!event.repeat) play.click();
}

export function withLessonKeys(html) {
  return html.replace('</head>', () =>
    `<script>document.addEventListener('keydown', ${lessonSpace}, true);</script></head>`);
}
