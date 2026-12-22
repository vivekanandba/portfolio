import type { ReactNode } from 'react';
import { asset } from '@/lib/asset';
import { profile } from '@/content';

/**
 * The one way a page offers the resume. With no file named in `profile`, it
 * renders nothing, so withdrawing the resume or putting it back is one line of
 * content rather than five components (SPEC-0010 R14).
 */
export function ResumeLink({
  file = profile.resumeFile ?? null,
  className,
  children,
}: {
  file?: string | null;
  className: string;
  children: ReactNode;
}) {
  if (!file) return null;
  return (
    <a href={asset(file)} className={className}>
      {children}
    </a>
  );
}
