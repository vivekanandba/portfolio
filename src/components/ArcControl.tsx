'use client';

import { useEffect } from 'react';

// Left and right only (R15): up, down, Home and End go on scrolling the page.
const KEYS = ['ArrowRight', 'ArrowLeft'];

/**
 * One panel at a time from the arc (SPEC-0006 R15). The panels and their
 * buttons are the server's markup, and with no JavaScript the stylesheet
 * withholds the buttons and shows every panel; this adds what a static page
 * cannot do: open one and close the rest, open the panel a link names, and move
 * between eras with the arrow keys in time order — the order the panels are in,
 * not the lanes the eras are drawn on. Renders nothing.
 */
export function ArcControl({ within }: { within: string }) {
  useEffect(() => {
    const root = document.getElementById(within);
    if (!root) return;
    const panels = () => Array.from(root.querySelectorAll<HTMLElement>('[data-arc-panel]'));
    // In time order: sorted by where each button's panel sits.
    const buttons = () => {
      const order = panels().map((p) => p.id);
      return Array.from(root.querySelectorAll<HTMLButtonElement>('[data-arc-open]')).sort(
        (a, b) => order.indexOf(a.dataset.arcOpen ?? '') - order.indexOf(b.dataset.arcOpen ?? ''),
      );
    };
    const open = (id: string) => {
      if (!panels().some((p) => p.id === id)) return false;
      for (const p of panels()) p.toggleAttribute('data-open', p.id === id);
      for (const b of buttons()) b.setAttribute('aria-expanded', String(b.dataset.arcOpen === id));
      return true;
    };

    const onClick = (e: MouseEvent) => {
      const b = (e.target as Element).closest<HTMLButtonElement>('[data-arc-open]');
      if (b && root.contains(b)) open(b.dataset.arcOpen ?? '');
    };
    const onKey = (e: KeyboardEvent) => {
      const b = (e.target as Element).closest<HTMLButtonElement>('[data-arc-open]');
      if (!b || !KEYS.includes(e.key)) return;
      const all = buttons();
      const i = all.indexOf(b);
      const next = e.key === 'ArrowRight' ? Math.min(i + 1, all.length - 1) : Math.max(i - 1, 0);
      e.preventDefault();
      all[next].focus();
    };
    // A hidden panel cannot be scrolled to, so the browser did not; once it is
    // open, bring it into view.
    // The target may be a panel or something inside one: open the panel that holds it.
    const openTarget = () => {
      const id = window.location.hash.slice(1);
      const target = id ? document.getElementById(id) : null;
      const panel = target?.closest<HTMLElement>('[data-arc-panel]');
      if (panel && root.contains(panel) && open(panel.id))
        target!.scrollIntoView?.({ block: 'start' });
    };

    root.addEventListener('click', onClick);
    root.addEventListener('keydown', onKey);
    window.addEventListener('hashchange', openTarget);
    openTarget();
    return () => {
      root.removeEventListener('click', onClick);
      root.removeEventListener('keydown', onKey);
      window.removeEventListener('hashchange', openTarget);
    };
  }, [within]);
  return null;
}
