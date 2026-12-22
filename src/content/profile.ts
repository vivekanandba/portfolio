import type { Profile } from './schema';

export const profile: Profile = {
  name: 'Vivekanand Balakrishnan',
  shortName: 'Vivekanand B',
  tagline: 'Engineer · Intrapreneur · AI-Native Architect',
  closingLine:
    'Everything on this site is checkable — the numbers link to their sources and the code is public. If I have got something wrong, tell me.',
  valueProp:
    'Applying the precision of aerospace design to build scalable, privacy-first, enterprise-grade AI products — from concept to GA.',
  email: 'vivekanandb@hotmail.com',
  phone: '+91-97381-26623',
  location: 'Bangalore, India',
  // No resumeFile: v15 was withdrawn on 2026-12-22 because it states three figures
  // the site has retired. source/resume/README.md says how to put one back.
  links: [
    {
      label: 'LinkedIn',
      href: 'https://www.linkedin.com/in/vivekanand-balakrishnan-68448777',
    },
    { label: 'GitHub', href: 'https://github.com/vivekanandba' },
  ],
  careerStartYear: 2011,
  heroDomains: ['Aerospace', 'Healthcare Robotics', 'AI-Native'],
  currentRole: { title: 'Staff Engineer · Internal Technical Co-founder', org: 'Sanas.ai' },
  // One story-proof per era (resume-verbatim claims). Each receipt points at a
  // record the site already holds (SPEC-0006 R16).
  heroProofs: [
    {
      value: 'Shipped app',
      label: 'on the App Store, built with AI agents',
      receipt: { caseStudy: 'sanas-consumer-app', doc: 'Sanas Translate on the App Store' },
    },
    {
      value: 'FDA-cleared',
      label: 'robotic platform, cloud stack',
      receipt: { caseStudy: 'gcp-telemetry', doc: 'FDA 510(k) clearance K213279 — NovaGuide 2' },
    },
    {
      value: 'US patent',
      label: 'vascular-flow imaging',
      receipt: { patent: 'US12343195B2' },
    },
    {
      value: '15,000+ repairs',
      label: '4.7★ · my own business',
      receipt: {
        caseStudy: 'gadjoy',
        metrics: ['15,000+', '4.7★'],
        source: 'Gadjoy Repair Services on Google Maps',
        estimates: ['15,000+'],
      },
    },
  ],
  arc: [
    {
      phase: 'Aerospace · Defence · Rail',
      title: 'Mechanical Engineering',
      body: 'Designed and fabricated jigs, fixtures, and tooling for aerospace (ISRO, Safran, Pratt & Whitney), defence and nuclear programs (BEL’s FICV, IGCAR), and rolling stock (Tech Mahindra) — where precision, lifecycle ownership, and analytical rigor were non-negotiable. At Legend Technologies that meant owning products bid to handover, as designer and design-team lead at once.',
      domain: 'aerospace',
    },
    {
      phase: 'Entrepreneurship',
      title: 'Gadjoy Repair Services',
      body: 'Founded a gadget-repair business that still runs today under family (my mother, now my wife) — 15,000+ devices repaired, around 150 a month over nine years, at a 4.7★ rating — plus the shared Excel sheet I built to run it, with a forecast and the cost of every device.',
      domain: 'entrepreneurial',
    },
    {
      phase: 'Electronics',
      title: 'Hands-on Hardware',
      body: 'Chip-level board repair and Apple-product fixes across thousands of devices — the physical-systems intuition, grounded in real hardware, that later shaped how the software systems were architected.',
      domain: 'entrepreneurial',
    },
    {
      phase: 'Medical Robotics',
      title: 'Healthcare Robotics',
      body: 'The transition into software: HIPAA/HL7/DICOM-compliant cloud microservices and serverless GCP telemetry for NovaGuide — an FDA-cleared robotic stroke-assessment platform — turning manual diagnostics into real-time fleet monitoring and predictive maintenance.',
      domain: 'healthcare-robotics',
    },
    {
      phase: 'AI-Native',
      title: 'Zero-to-One Software',
      body: 'Now a Staff Engineer operating as an internal technical co-founder — shipping consumer apps, real-time AI copilots, and high-throughput audio pipelines, and orchestrating multi-agent workflows that cut delivery timelines 40%+.',
      domain: 'ai-native',
    },
  ],
};
