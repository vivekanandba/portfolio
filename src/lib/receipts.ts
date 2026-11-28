import type { ReceiptRef } from '@/content/schema';

/**
 * Resolve a hero number's receipt (SPEC-0006 R16) against the records it
 * names. Pure: what it counts, where, and the source all come from those
 * records, and a reference that points at nothing fails the build rather than
 * showing an empty receipt.
 */
type Metric = { value: string; label: string };
type Lookup = {
  caseStudies: readonly {
    slug: string;
    title: string;
    metrics?: readonly Metric[];
    results?: readonly Metric[];
    docs?: readonly { label: string; href?: string; file?: string }[];
  }[];
  patents: readonly { title: string; reference?: string; href?: string }[];
};

export type Receipt = {
  counts: string;
  where: { label: string; href: string };
  /** Somewhere else to check it, or null where no public record is held. */
  source: { label: string; href: string } | null;
};

const sourceOf = (href: string) => ({ label: new URL(href).host, href });

export function resolveReceipt(ref: ReceiptRef, lookup: Lookup): Receipt {
  if ('patent' in ref) {
    // By its whole identifier, the reference's first field: a prefix names another patent.
    const patent = lookup.patents.find((p) => p.reference?.split(' · ')[0] === ref.patent);
    if (!patent?.reference)
      throw new Error(`Receipt names patent ${ref.patent}, which no credential holds.`);
    return {
      counts: patent.reference,
      where: { label: 'Patents, certifications & education', href: '#credentials' },
      source: patent.href ? sourceOf(patent.href) : null,
    };
  }
  const cs = lookup.caseStudies.find((c) => c.slug === ref.caseStudy);
  if (!cs) throw new Error(`Receipt names project ${ref.caseStudy}, which has no page.`);
  const where = { label: cs.title, href: `/work/${cs.slug}/` };
  if ('doc' in ref) {
    const doc = cs.docs?.find((d) => d.label === ref.doc);
    if (!doc) throw new Error(`Receipt names "${ref.doc}", which ${cs.slug} does not cite.`);
    if (!doc.href) {
      throw new Error(
        `Receipt names "${ref.doc}" in ${cs.slug}, a file on this site — not a public record somewhere else to check (SPEC-0006 R16).`,
      );
    }
    return { counts: doc.label, where, source: sourceOf(doc.href) };
  }
  // Metrics before results: where a project states one value in both, under
  // two labels, the receipt always reads the metric's.
  const all = [...(cs.metrics ?? []), ...(cs.results ?? [])];
  const counts = ref.metrics.map((value) => {
    const m = all.find((x) => x.value === value);
    if (!m) throw new Error(`Receipt names metric ${value}, which ${cs.slug} does not state.`);
    return `${m.value} ${m.label}`;
  });
  return { counts: counts.join(' · '), where, source: null };
}
