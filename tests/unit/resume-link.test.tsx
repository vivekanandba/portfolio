import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ResumeLink } from '@/components/ResumeLink';

/** The one place a resume is offered from (SPEC-0010 R14). */
describe('ResumeLink', () => {
  it('links the named file under the base path', () => {
    render(
      <ResumeLink file="Some-Resume.pdf" className="x">
        Resume
      </ResumeLink>,
    );
    expect(screen.getByRole('link', { name: 'Resume' })).toHaveAttribute(
      'href',
      expect.stringMatching(/\/Some-Resume\.pdf$/),
    );
  });

  it('renders nothing where no file is named', () => {
    const { container } = render(
      <ResumeLink file={null} className="x">
        Resume
      </ResumeLink>,
    );
    expect(container).toBeEmptyDOMElement();
  });
});
