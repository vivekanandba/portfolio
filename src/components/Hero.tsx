import Link from 'next/link';
import { asset } from '@/lib/asset';
import { caseStudies, patents, profile } from '@/content';
import { resolveReceipt, type Receipt } from '@/lib/receipts';
import { Icon } from './Icon';
import { OrgConstellation } from './OrgConstellation';
import { TourButtons } from './Tours';

// The five fields the work spans (rail folded into aerospace/defence so the
// entrepreneurship chapter earns its own slot). Enumerated in the panel so the
// "5 fields" count is self-evident.
const FIELDS = [
  'Aerospace, Defence & Rail',
  'Entrepreneurship',
  'Electronics',
  'Medical Robotics',
  'AI',
];
// One story-proof per era, each opening its receipt (SPEC-0006 R16): what it
// counts, where, and where to check it — resolved from records the site
// already holds, so the card cannot claim a source the record does not cite.
const PROOFS = profile.heroProofs.map((p) => ({
  ...p,
  receipt: resolveReceipt(p.receipt, { caseStudies, patents }),
}));

/** Above-the-fold identity: name + positioning claim on the left, a dense track-record panel on the right. */
export function Hero() {
  const years = new Date().getFullYear() - profile.careerStartYear;
  return (
    <section id="top" aria-labelledby="hero-heading" className="relative overflow-hidden">
      {/* Decorative backdrop: accent glow + fading hairline grid. */}
      <div aria-hidden="true" className="hero-atmosphere absolute inset-0" />
      <div aria-hidden="true" className="hero-grid absolute inset-0" />

      <div className="max-w-shell relative mx-auto grid w-full gap-x-12 gap-y-10 px-6 pt-20 pb-20 sm:pt-28 lg:grid-cols-[1.35fr_1fr] lg:items-center">
        {/* Left — identity + positioning */}
        <div>
          <p className="animate-fade-up border-hairline bg-card/60 text-muted mb-6 inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-medium">
            <span aria-hidden="true" className="bg-accent inline-flex h-2 w-2 rounded-full" />
            {/* Arrow glyphs are visual-only; screen readers get the comma-separated list. */}
            <span aria-hidden="true">{profile.heroDomains.join(' → ')}</span>
            <span className="sr-only">{profile.heroDomains.join(', ')}</span>
          </p>

          <p style={{ animationDelay: '80ms' }} className="animate-fade-up text-muted mb-5 text-sm">
            <span className="font-display text-ink mb-1 block text-2xl font-semibold tracking-tight sm:text-3xl">
              {profile.name}
            </span>
            {profile.currentRole.title} — {profile.currentRole.org}
          </p>

          <h1
            id="hero-heading"
            style={{ animationDelay: '140ms' }}
            className="animate-fade-up font-display text-display text-ink font-semibold"
          >
            Aerospace-grade precision, applied to production AI.
          </h1>

          <p
            style={{ animationDelay: '200ms' }}
            className="max-w-content animate-fade-up text-muted mt-6 text-lg leading-relaxed"
          >
            {profile.valueProp}
          </p>

          <div
            style={{ animationDelay: '280ms' }}
            className="animate-fade-up mt-8 flex flex-wrap items-center gap-4"
          >
            <a
              href="#work"
              className="bg-accent text-accent-contrast rounded-full px-6 py-3 text-sm font-medium no-underline transition-opacity hover:opacity-90"
            >
              View Work
            </a>
            <a
              href={asset(profile.resumeFile)}
              className="border-ink text-ink hover:bg-ink hover:text-paper rounded-full border px-6 py-3 text-sm font-medium no-underline transition-colors"
            >
              Download Resume
            </a>
            {profile.links.map((link) => (
              <a
                key={link.label}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className="text-muted hover:text-ink text-sm font-medium no-underline"
              >
                {link.label} ↗
              </a>
            ))}
          </div>

          <TourButtons />
        </div>

        {/* Right — track record. Gradient hairline ring makes the card pop
            without leaving the token system (p-px wrapper = 1px "border"). */}
        <div
          style={{ animationDelay: '360ms' }}
          className="animate-fade-up from-accent/50 via-hairline rounded-2xl bg-linear-to-br to-transparent p-px"
        >
          <div className="bg-card rounded-2xl p-6">
            <p className="text-muted text-xs font-semibold tracking-[0.16em] uppercase">
              Track record
            </p>

            {/* One story-proof per era, 2×2, each a native disclosure: the
                receipt opens without JavaScript (SPEC-0006 R16). */}
            <div className="mt-5 grid grid-cols-2 items-start gap-x-6 gap-y-5">
              {PROOFS.map((p) => (
                <ProofReceipt key={p.value} value={p.value} label={p.label} receipt={p.receipt} />
              ))}
            </div>

            {/* Computed breadth summary. */}
            <p className="tabular border-hairline text-ink mt-6 border-t pt-4 text-sm font-medium">
              {/* Each count links to what it counts (R16); the five fields are listed below. */}
              <a
                href="#journey"
                className="text-ink hover:text-accent decoration-hairline hover:decoration-accent underline underline-offset-2"
              >
                {years}+ yrs
              </a>{' '}
              <span className="text-muted/80">·</span> {FIELDS.length} fields{' '}
              <span className="text-muted/80">·</span>{' '}
              <Link
                href="/work/"
                className="text-ink hover:text-accent decoration-hairline hover:decoration-accent underline underline-offset-2"
              >
                {caseStudies.length} projects
              </Link>
            </p>

            {/* 5 fields — enumerated so the count is self-evident. */}
            <div className="border-hairline mt-4 border-t pt-4">
              <p className="text-muted text-sm leading-relaxed">{FIELDS.join(' · ')}</p>
            </div>
          </div>
        </div>

        {/* Full-width brand constellation under both columns. */}
        <div style={{ animationDelay: '440ms' }} className="animate-fade-up lg:col-span-2">
          <OrgConstellation />
        </div>
      </div>
    </section>
  );
}

function ProofReceipt({
  value,
  label,
  receipt,
}: {
  value: string;
  label: string;
  receipt: Receipt;
}) {
  return (
    <details className="receipt group">
      <summary className="group/summary focus-visible:ring-accent -m-1 cursor-pointer list-none rounded-md p-1 focus-visible:ring-2 focus-visible:outline-none [&::-webkit-details-marker]:hidden">
        <span className="font-display text-ink group-hover/summary:text-accent block text-xl leading-tight font-semibold sm:text-2xl sm:leading-8">
          {value}
        </span>
        <span className="text-muted text-sm">
          {label}
          <span className="receipt-cue text-muted/80 group-open:text-accent whitespace-nowrap">
            {' '}
            · <Icon name="receipt" size={12} className="align-[-1px]" /> receipt
          </span>
        </span>
      </summary>
      <dl className="receipt-body border-hairline mt-3 space-y-2 border-l-2 pl-3 text-xs leading-snug">
        <div>
          <dt className="text-muted text-[10px] font-semibold tracking-[0.14em] uppercase">
            Counts
          </dt>
          <dd className="text-ink">{receipt.counts}</dd>
        </div>
        <div>
          <dt className="text-muted text-[10px] font-semibold tracking-[0.14em] uppercase">
            Where
          </dt>
          <dd>
            {receipt.where.href.startsWith('/') ? (
              <Link
                href={receipt.where.href}
                className="text-ink hover:text-accent decoration-hairline hover:decoration-accent underline underline-offset-2"
              >
                {receipt.where.label}
              </Link>
            ) : (
              <a
                href={receipt.where.href}
                className="text-ink hover:text-accent decoration-hairline hover:decoration-accent underline underline-offset-2"
              >
                {receipt.where.label}
              </a>
            )}
          </dd>
        </div>
        <div>
          <dt className="text-muted text-[10px] font-semibold tracking-[0.14em] uppercase">
            Source
          </dt>
          <dd>
            {receipt.source ? (
              <a
                href={receipt.source.href}
                target="_blank"
                rel="noopener noreferrer"
                className="text-ink hover:text-accent decoration-hairline hover:decoration-accent underline underline-offset-2"
              >
                {receipt.source.label}
                <span aria-hidden="true"> ↗</span>
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            ) : (
              <span className="text-muted">No public record linked yet</span>
            )}
            {receipt.estimates.length > 0 && (
              <span className="text-muted mt-1 block">
                {`${receipt.estimates.join(', ')} is my own estimate, not a tally`}
              </span>
            )}
          </dd>
        </div>
      </dl>
    </details>
  );
}
