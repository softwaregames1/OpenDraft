import type { Transaction } from '@tiptap/pm/state';

/**
 * Whether `tr` is the writer working at the caret: it moved the caret, asked
 * for it to be scrolled to, or changed the element it is in.
 *
 * An edit can also be made from anywhere on screen while the caret is pages
 * away — the arrows that switch versions of a line, for one. The view follows
 * the caret only for the first kind; following it for the second takes the
 * writer away from what they just clicked.
 */
export function editsAtCaret(tr: Transaction): boolean {
  if (tr.selectionSet || tr.scrolledIntoView) return true;
  const { $head } = tr.selection;
  if ($head.depth === 0) return tr.docChanged;
  const start = $head.before();
  const end = $head.after();
  let touched = false;
  tr.mapping.maps.forEach((map, i) => {
    const rest = tr.mapping.slice(i + 1);
    map.forEach((_oldFrom, _oldTo, from, to) => {
      if (rest.map(from, -1) < end && rest.map(to, 1) > start) touched = true;
    });
  });
  return touched;
}
