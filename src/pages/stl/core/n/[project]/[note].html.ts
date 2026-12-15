// /stl/core/n/<project>/<note>.html → one task note as an HTML fragment (the project pop-up fetches it)
import { loadCore, notesOf, noteParts, noteHtml, htmlResponse } from '../../../../../lib/core';

export function getStaticPaths() {
  const data = loadCore();
  if (!data) return [];
  return data.projects.flatMap((p) => notesOf(p).map((u) => {
    const parts = noteParts(u.note!);
    return parts ? { params: parts, props: { note: u.note } } : null;
  }).filter(Boolean)) as { params: { project: string; note: string }; props: { note: string } }[];
}

export function GET({ props }: { props: { note: string } }) {
  return htmlResponse(noteHtml(props.note));
}
