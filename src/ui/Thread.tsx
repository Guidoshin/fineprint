// The line across the seam, from the lit statement to the line of the record it comes from. It follows both panes as
// they scroll and stops at their edges. On a phone the sides take turns, so there is no line.

import { useEffect, useRef } from 'react';
import { useStage } from '../ai/stage.ts';

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

function draw(svg: SVGSVGElement, active: string | null): void {
  const desk = svg.parentElement;
  const path = svg.querySelector('path');
  const point = active ? desk?.querySelector(`[data-point="${active}"]`) : null;
  const mark = active ? desk?.querySelector(`[data-mark="${active}"]`) : null;
  const plain = desk?.querySelector('[data-pane="plain"]');
  const record = desk?.querySelector('[data-pane="record"]');
  const block = mark?.closest('[data-block]');
  if (!path || !desk || !point || !mark || !plain || !record || !block) {
    path?.setAttribute('d', '');
    return;
  }
  const frame = desk.getBoundingClientRect();
  const from = point.getBoundingClientRect();
  const line = mark.getClientRects()[0] ?? mark.getBoundingClientRect();
  const box = block.getBoundingClientRect();
  const sides = [plain.getBoundingClientRect(), record.getBoundingClientRect()] as const;
  // A statement scrolled out of view takes its line with it.
  const talk = point.closest('.talk')?.getBoundingClientRect() ?? sides[0];
  if (from.bottom < talk.top || from.top > talk.bottom) {
    path.setAttribute('d', '');
    return;
  }
  const leftToRight = sides[0].left < sides[1].left;
  const seam = (leftToRight ? sides[1].left : sides[0].left) - frame.left;
  const startY = clamp(from.top + Math.min(from.height / 2, 20), talk.top, talk.bottom) - frame.top;
  const endY = clamp(line.top + line.height / 2, sides[1].top, sides[1].bottom) - frame.top;
  const startX = (leftToRight ? from.right + 8 : from.left - 8) - frame.left;
  const endX = (leftToRight ? box.left - 6 : box.right + 6) - frame.left;
  path.setAttribute('d', `M${startX} ${startY}H${seam}V${endY}H${endX}`);
}

export function Thread() {
  const { active, stage } = useStage();
  const svg = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const element = svg.current;
    const desk = element?.parentElement;
    if (!element || !desk) {
      return undefined;
    }
    let frame = 0;
    const follow = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => draw(element, active));
    };
    follow();
    desk.addEventListener('scroll', follow, { capture: true, passive: true });
    window.addEventListener('resize', follow);
    // The panes grow as an answer arrives.
    const grown = new MutationObserver(follow);
    desk.querySelectorAll('[data-pane]').forEach((pane) => grown.observe(pane, { childList: true, subtree: true }));
    return () => {
      cancelAnimationFrame(frame);
      desk.removeEventListener('scroll', follow, { capture: true });
      window.removeEventListener('resize', follow);
      grown.disconnect();
    };
  }, [active, stage]);
  return <svg className="thread" ref={svg} aria-hidden="true"><path /></svg>;
}
