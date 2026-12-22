import type { CaseStudy } from '../schema';

export const gadjoy: CaseStudy = {
  slug: 'gadjoy',
  projectId: 'gadjoy',
  eyebrow: 'Project · Gadjoy Repair Services',
  title: 'Gadjoy — a chip-level repair business, built and still running',
  intro:
    'Founded a device-repair business specialising in chip-level and board-level work — phones, laptops, tablets, desktops — and built the software that ran it. Nine years on it still operates under family (my mother, now my wife), at 4.7★ across 549 Google reviews and 15,000+ repairs — around 150 a month over nine years.',
  metrics: [
    { value: '15,000+', label: 'repairs completed' },
    { value: '~150/mo', label: 'over nine years' },
    { value: '4.7★', label: '549 Google reviews' },
    { value: '~24h', label: 'typical turnaround' },
  ],
  problem: [
    'Independent device repair is a trust-and-turnaround business: customers hand over an expensive, personal device and want it fixed fast, done right, and priced honestly. Winning that trust at volume — with a team of under five — is the whole challenge.',
    'And there was no off-the-shelf system to run it: intake, diagnosis, parts, repair status, warranty, and the ledger all had to be tracked without dropping a device or a promise.',
  ],
  constraints: [
    'A small team — under five people — running the whole operation, from intake to warranty.',
    'Quality at the hardest end — chip-level and board-level micro-soldering, with a 90-day warranty on the line.',
    'Fast turnaround (most devices back within 24 hours) without cutting corners.',
    'Trust built on transparency: free diagnosis, genuine-grade parts, no surprise bills.',
  ],
  decisions: [
    {
      decision:
        'Specialise at the chip / board level (micro-soldering, genuine-grade parts, 90-day warranty) rather than competing on swap-and-replace.',
      tradeoff:
        'Harder work that needs real hardware skill — it is also the moat: the repairs most shops turn away became the reputation.',
    },
    {
      decision:
        'Build custom ops software — a ledger, per-device checklists, and device tracking (Excel used as a functional database) — to run intake through return.',
      tradeoff:
        'Time spent building tools instead of turning wrenches — it lifted operational efficiency by 80% and kept a tiny team from dropping devices.',
    },
    {
      decision:
        'Compete on transparency: free diagnosis, honest pricing, and a warranty, backed by same-/next-day turnaround.',
      tradeoff:
        'Free diagnosis and warranties cost margin up front — they are what produced a 4.7★ reputation across 549 reviews and repeat custom.',
    },
    {
      decision:
        'Design the operation to run without me — documented process and tooling — then hand day-to-day operations to family.',
      tradeoff:
        'Building for handoff is more work than running it yourself — it is why the business still operates years after I moved into software.',
    },
  ],
  results: [
    { value: '4.7★', label: 'across 549 Google reviews' },
    { value: '15,000+', label: 'devices repaired' },
    { value: '80%', label: 'operational-efficiency lift from software' },
    { value: 'Still running', label: 'under family, years on' },
  ],
  resultsNote:
    'The entrepreneurship-and-hands-on-hardware chapter of the arc — proof that the systems instinct showed up long before the software, and that things built well outlast the builder’s attention.',
  diagramId: 'gadjoy',
  // The listing gadjoy.in links its reviews to. Rating and count read on 2026-12-22.
  docs: [
    {
      label: 'Gadjoy Repair Services on Google Maps',
      href: 'https://maps.google.com/?cid=17988823238113087345',
    },
  ],
  // Real intake photos from gadjoy.in. Every image was audited for customer PII
  // before publishing — the shop's own before/after cards that photograph device
  // "About" screens (customer name, serial, IMEI) are deliberately excluded.
  gallery: [
    {
      file: 'media/gadjoy-iphone12-back-glass.jpg',
      alt: 'An iPhone 12 received with its rear glass completely shattered, ready for back-glass replacement',
    },
    {
      file: 'media/gadjoy-shattered-display.jpg',
      alt: 'A phone received with a heavily spider-cracked display awaiting a screen replacement',
    },
    {
      file: 'media/gadjoy-cracked-display.jpg',
      alt: 'A phone with impact damage to the top of its display, taken in for repair',
    },
    {
      file: 'media/gadjoy-scratched-display.jpg',
      alt: 'A phone with a deeply scratched and cracked screen at intake',
    },
    {
      file: 'media/gadjoy-dead-display.jpg',
      alt: 'A phone received dead with a blank display, awaiting board-level diagnosis',
    },
    {
      file: 'media/gadjoy-workshop.jpg',
      alt: 'The Gadjoy service bench — laptops mid-repair, diagnostic tools, and parts shelving',
    },
    {
      file: 'media/gadjoy-tablet-before-after.jpg',
      alt: 'Before and after: a tablet received dead, then working again after a charging-connector replacement',
      wide: true,
    },
  ],
  seoDescription:
    'Project: founding and scaling Gadjoy Repair Services — a chip-level device-repair business (4.7★, 549 Google reviews, 15,000+ repairs, 24-hour turnaround) and the self-built ops software that ran it, still operating under family.',
};
