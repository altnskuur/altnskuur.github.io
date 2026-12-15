// /stl/core/k/<slug>.html → a knowledge page (+ the pages under it) as an HTML fragment for the project pop-up
import { loadCore, coreKnowledge, knowledgeFragment, htmlResponse } from '../../../../lib/core';

export function getStaticPaths() {
  const data = loadCore();
  if (!data) return [];
  return coreKnowledge(data).slugs.map((slug) => ({ params: { slug } }));
}

export function GET({ params }: { params: { slug: string } }) {
  const data = loadCore()!;
  return htmlResponse(knowledgeFragment(coreKnowledge(data).kn, params.slug));
}
