import type { ReactNode } from 'react';
import type { Domain } from '@/content/schema';
import { domainColor } from '@/lib/domain';

/**
 * The site's own line marks (SPEC-0006 R17): one 1.6px line on a 20-unit grid,
 * the weight of the bar's theme and search icons. Always beside a written name
 * and hidden from assistive tech, because the name already says it.
 */
type MarkName = Domain | 'receipt' | 'photograph';

const MARKS: Record<MarkName, ReactNode> = {
  // A launch-vehicle nose cone with fins.
  aerospace: (
    <>
      <path d="M10 2.2c2.1 1.9 3 4.5 3 7.3V14H7V9.5c0-2.8.9-5.4 3-7.3z" />
      <path d="M7 11.2 4.6 14v2L7 15M13 11.2l2.4 2.8v2L13 15" />
      <path d="M8.6 16.8h2.8" />
    </>
  ),
  // A locomotive front on its track.
  rail: (
    <>
      <rect x="5" y="3" width="10" height="11.5" rx="2.2" />
      <path d="M7.2 6h5.6v3.2H7.2z" />
      <circle cx="7.6" cy="16.6" r="1.1" />
      <circle cx="12.4" cy="16.6" r="1.1" />
      <path d="M3 18.6h14" />
    </>
  ),
  // A chip with its pins: chip-level repair at the bench.
  entrepreneurial: (
    <>
      <rect x="5.5" y="5.5" width="9" height="9" rx="1.5" />
      <path d="M8 5.5V3M12 5.5V3M8 17v-2.5M12 17v-2.5M5.5 8H3M5.5 12H3M17 8h-2.5M17 12h-2.5" />
      <path d="M8.5 8.5h3v3h-3z" />
    </>
  ),
  // A Doppler waveform: blood-flow velocity.
  'healthcare-robotics': <path d="M2 11h3l1.8-4.5L9.6 16l2.4-8 1.6 3H18" />,
  // A node with four connections: agents directed from one point.
  'ai-native': (
    <>
      <circle cx="10" cy="10" r="2.4" />
      <circle cx="4" cy="4.5" r="1.4" />
      <circle cx="16" cy="4.5" r="1.4" />
      <circle cx="4" cy="15.5" r="1.4" />
      <circle cx="16" cy="15.5" r="1.4" />
      <path d="M5.1 5.5 8.2 8.4M14.9 5.5l-3.1 2.9M5.1 14.5l3.1-2.9M14.9 14.5l-3.1-2.9" />
    </>
  ),
  // Two people side by side.
  community: (
    <>
      <circle cx="7" cy="7" r="2.4" />
      <circle cx="13.5" cy="7.8" r="2" />
      <path d="M2.8 16.5c.5-2.9 2.2-4.5 4.2-4.5s3.7 1.6 4.2 4.5M11.4 12.4c.6-.3 1.3-.5 2.1-.5 1.8 0 3.2 1.4 3.6 4.6" />
    </>
  ),
  // A torn slip with lines.
  receipt: (
    <>
      <path d="M5 2.8h10v14.4l-1.7-1.2-1.6 1.2-1.7-1.2-1.7 1.2-1.6-1.2L5 17.2z" />
      <path d="M7.6 6.5h4.8M7.6 9.3h4.8M7.6 12.1h2.8" />
    </>
  ),
  // A frame with a ridge and the sun.
  photograph: (
    <>
      <rect x="2.8" y="4.2" width="14.4" height="11.6" rx="1.8" />
      <path d="M3.4 14.2 8 9.6l3.2 3.2 2-2 3.4 3.4" />
      <circle cx="13.3" cy="7.7" r="1.2" />
    </>
  ),
};

export function Icon({
  name,
  size,
  className = '',
}: {
  name: MarkName;
  size: number;
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`inline-block shrink-0 ${className}`}
    >
      {MARKS[name]}
    </svg>
  );
}

/** An industry's mark in its discipline's text colour (R14). */
export function DomainIcon({
  domain = 'community',
  size,
  className = '',
}: {
  domain?: Domain;
  size: number;
  className?: string;
}) {
  return <Icon name={domain} size={size} className={`${domainColor(domain).text} ${className}`} />;
}
