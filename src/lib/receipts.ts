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
  /** Counted values that are my own estimate: the source does not vouch for them. */
  estimates: readonly string[];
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
      estimates: [],
    };
  }
  const cs = lookup.caseStudies.find((c) => c.slug === ref.caseStudy);
  if (!cs) throw new Error(`Receipt names project ${ref.caseStudy}, which has no page.`);
  const where = { label: cs.title, href: `/work/${cs.slug}/` };
  const cited = (label: string) => {
    const doc = cs.docs?.find((d) => d.label === label);
    if (!doc) throw new Error(`Receipt names "${label}", which ${cs.slug} does not cite.`);
    if (!doc.href) {
      throw new Error(
        `Receipt names "${label}" in ${cs.slug}, a file on this site — not a public record somewhere else to check (SPEC-0006 R16).`,
      );
    }
    return sourceOf(doc.href);
  };
  if ('doc' in ref) return { counts: ref.doc, where, source: cited(ref.doc), estimates: [] };
  // Metrics before results: where a project states one value in both, under
  // two labels, the receipt always reads the metric's.
  const all = [...(cs.metrics ?? []), ...(cs.results ?? [])];
  const counts = ref.metrics.map((value) => {
    const m = all.find((x) => x.value === value);
    if (!m) throw new Error(`Receipt names metric ${value}, which ${cs.slug} does not state.`);
    return `${m.value} ${m.label}`;
  });
  const estimates = ref.estimates ?? [];
  for (const e of estimates) {
    if (!ref.metrics.includes(e))
      throw new Error(`Receipt calls ${e} an estimate without counting it.`);
  }
  return {
    counts: counts.join(' · '),
    where,
    source: ref.source ? cited(ref.source) : null,
    estimates,
  };
}
