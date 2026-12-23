// The globe: land, and one circle for each country, its area the number of studies recruiting there. It draws no
// borders, only where the studies are. Everything on it is also in the list beside it, which is what a keyboard or a
// screen reader uses.

import { useEffect, useMemo, useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import { geoDistance, geoOrthographic, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import type { Topology } from 'topojson-specification';
import land from '../world/land.json';
import { pointOf } from '../world/places.ts';

const LAND = feature(land as unknown as Topology, 'land');
const LARGEST = 0.105;
const LABELS = 8;
const LARGEST_ZOOM = 5;
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

export interface Dot { x: number; y: number; r: number }

interface Shown extends Dot { country: string; studies: number }

interface Props {
  counts: [country: string, studies: number][];
  chosen: string | null;
  start: [longitude: number, latitude: number];
  label: (country: string, studies: number) => string;
  words: { title: string; zoomIn: string; zoomOut: string };
  onChoose: (country: string) => void;
  // Where the chosen country's circle is, in the window, or null while it is on the far side.
  onDot: (dot: Dot | null) => void;
}

// Larger circles take their names first, and a name that would cover another stays off until it is pointed at.
function placeLabels(dots: Shown[], first: (string | null)[], text: Props['label'], width: number, height: number, lineFromRight: string | null) {
  const room = width < 500 ? 5 : LABELS;
  const order = [...dots].sort((a, b) => (
    Number(first.includes(b.country)) - Number(first.includes(a.country)) || b.studies - a.studies));
  const taken: { left: number; right: number; top: number; bottom: number }[] = [];
  const crowd = dots.filter(({ r }) => r > 7);
  return order.flatMap((dot) => {
    const words = text(dot.country, dot.studies);
    const wide = words.length * 7.4 + 6;
    // The line to the chosen country arrives from the list's side, so its name goes on the other. A name that must
    // show, on a phone with no line, takes the side with fewer circles under it.
    const under = (side: number) => crowd.filter((other) => other.country !== dot.country
      && Math.abs(other.y - dot.y) < other.r + 9 && (other.x - dot.x) * side > 0 && Math.abs(other.x - dot.x) < dot.r + wide).length;
    const flip = dot.country === lineFromRight || dot.x + dot.r + wide > width - 4
      || (width < 500 && first.includes(dot.country) && under(-1) < under(1) && dot.x - dot.r - wide > 4);
    const left = flip ? dot.x - dot.r - wide : dot.x + dot.r + 2;
    const box = { left, right: left + wide, top: dot.y - 9, bottom: dot.y + 9 };
    const asked = first.includes(dot.country);
    const outside = dot.x < 0 || dot.x > width || box.left < 0 || box.right > width || box.top < 0 || box.bottom > height;
    const blocked = outside || taken.some((other) => (
      box.left < other.right && box.right > other.left && box.top < other.bottom && box.bottom > other.top))
      || crowd.some((other) => other.country !== dot.country
        && Math.hypot(clamp(other.x, box.left, box.right) - other.x, clamp(other.y, box.top, box.bottom) - other.y) < other.r);
    if (!asked && (blocked || taken.length >= room)) {
      return [];
    }
    taken.push(box);
    return [{ country: dot.country, words, x: flip ? dot.x - dot.r - 5 : dot.x + dot.r + 5, y: dot.y, flip }];
  });
}

export function Globe({ counts, chosen, start, label, words, onChoose, onDot }: Props) {
  const frame = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [view, setView] = useState({ longitude: start[0], latitude: start[1], zoom: 1 });
  const [near, setNear] = useState<string | null>(null);
  // Every finger or pointer that is down. One turns the globe, two also zoom it.
  const down = useRef(new Map<number, { x: number; y: number }>());
  const moved = useRef(false);
  const live = useRef(view);
  live.current = view;

  useEffect(() => {
    const watcher = new ResizeObserver(([entry]) => {
      const { width, height } = entry!.contentRect;
      setSize({ width, height });
    });
    watcher.observe(frame.current!);
    return () => watcher.disconnect();
  }, []);

  // Turns to the chosen country, by the shorter way round.
  useEffect(() => {
    const point = chosen ? pointOf(chosen) : null;
    if (!point) {
      return undefined;
    }
    const from = live.current;
    const turn = ((point[0] - from.longitude + 540) % 360) - 180;
    const to = { latitude: clamp(point[1], -70, 70), zoom: Math.max(from.zoom, 1.6) };
    const long = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 700;
    let request = 0;
    const begun = performance.now();
    const step = (now: number) => {
      const part = long === 0 ? 1 : clamp((now - begun) / long, 0, 1);
      const eased = 1 - (1 - part) ** 3;
      setView({
        longitude: from.longitude + turn * eased,
        latitude: from.latitude + (to.latitude - from.latitude) * eased,
        zoom: from.zoom + (to.zoom - from.zoom) * eased,
      });
      if (part < 1) {
        request = requestAnimationFrame(step);
      }
    };
    request = requestAnimationFrame(step);
    return () => cancelAnimationFrame(request);
  }, [chosen]);

  const { width, height } = size;
  const radius = Math.max(0, Math.min(width, height) / 2 - 14);
  const scale = radius * view.zoom;
  const projection = useMemo(() => geoOrthographic().translate([width / 2, height / 2]).scale(Math.max(scale, 1))
    .rotate([-view.longitude, -view.latitude]).clipAngle(90).precision(0.6), [width, height, scale, view.longitude, view.latitude]);
  const outline = useMemo(() => geoPath(projection)(LAND) ?? '', [projection]);

  const most = Math.max(1, ...counts.map(([, studies]) => studies));
  const dots = counts.flatMap(([country, studies]): Shown[] => {
    const point = pointOf(country);
    const at = point && geoDistance(point, [view.longitude, view.latitude]) < 1.5 ? projection(point) : null;
    return at ? [{
      country, studies, x: at[0], y: at[1],
      r: Math.max(2.5, Math.sqrt(studies / most) * radius * LARGEST * Math.sqrt(view.zoom)),
    }] : [];
  }).sort((a, b) => b.r - a.r);
  const labels = placeLabels(dots, [near, chosen], label, width, height, document.documentElement.dir === 'rtl' ? chosen : null);
  const lit = dots.find(({ country }) => country === chosen);

  useEffect(() => {
    const box = frame.current?.getBoundingClientRect();
    onDot(lit && box ? { x: box.left + lit.x, y: box.top + lit.y, r: lit.r } : null);
  });

  // The closest circle to the pointer, so a finger can choose a small country.
  const closest = (event: PointerEvent): string | null => {
    const box = frame.current!.getBoundingClientRect();
    const reach = event.pointerType === 'touch' ? 30 : 9;
    const [first] = dots.map((dot) => ({
      dot, gap: Math.max(0, Math.hypot(event.clientX - box.left - dot.x, event.clientY - box.top - dot.y) - dot.r),
    })).filter(({ gap }) => gap < reach).sort((a, b) => a.gap - b.gap || a.dot.r - b.dot.r);
    return first?.dot.country ?? null;
  };
  const onPointerDown = (event: PointerEvent) => {
    moved.current = down.current.size > 0;
    down.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    frame.current!.setPointerCapture(event.pointerId);
  };
  const onPointerMove = (event: PointerEvent) => {
    const from = down.current.get(event.pointerId);
    if (!from) {
      setNear(closest(event));
      return;
    }
    const to = { x: event.clientX, y: event.clientY };
    // A fingertip rolls a little during a tap.
    if (!moved.current && Math.hypot(to.x - from.x, to.y - from.y) < (event.pointerType === 'touch' ? 10 : 4)) {
      return;
    }
    moved.current = true;
    down.current.set(event.pointerId, to);
    const other = [...down.current].find(([id]) => id !== event.pointerId)?.[1];
    const spread = other ? Math.hypot(to.x - other.x, to.y - other.y) / Math.max(1, Math.hypot(from.x - other.x, from.y - other.y)) : 1;
    // With two fingers the globe follows the point between them.
    const share = other ? 0.5 : 1;
    setView((now) => {
      const next = clamp(now.zoom * spread, 1, LARGEST_ZOOM);
      const turn = (share * 180) / Math.PI / Math.max(radius * next, 1);
      return {
        zoom: next,
        longitude: ((now.longitude - (to.x - from.x) * turn + 540) % 360) - 180,
        latitude: clamp(now.latitude + (to.y - from.y) * turn, -80, 80),
      };
    });
  };
  const onPointerUp = (event: PointerEvent) => {
    const country = down.current.delete(event.pointerId) && !moved.current ? closest(event) : null;
    if (country) {
      onChoose(country);
    }
  };
  const zoom = (by: number) => setView((now) => ({ ...now, zoom: clamp(now.zoom * by, 1, LARGEST_ZOOM) }));

  return (
    <div className="globe">
      <div className={near ? 'globe-frame on-dot' : 'globe-frame'} ref={frame} onPointerDown={onPointerDown} onPointerMove={onPointerMove}
        onPointerUp={onPointerUp} onPointerLeave={() => setNear(null)}
        onPointerCancel={(event) => { down.current.delete(event.pointerId); }}>
        <svg width={width} height={height} role="img" aria-label={words.title} direction="ltr">
          <circle className="sea" cx={width / 2} cy={height / 2} r={scale} />
          <path className="land" d={outline} />
          {dots.map(({ country, x, y, r }) => (
            <circle key={country} cx={x} cy={y} r={r}
              className={country === chosen ? 'dot lit' : country === near ? 'dot near' : 'dot'} />
          ))}
          {labels.map(({ country, words: text, x, y, flip }) => (
            <text key={country} x={x} y={y} dy="0.34em" textAnchor={flip ? 'end' : 'start'}
              className={country === chosen ? 'lit' : undefined}>{text}</text>
          ))}
        </svg>
      </div>
      <div className="zoom">
        <button type="button" aria-label={words.zoomIn} disabled={view.zoom >= LARGEST_ZOOM} onClick={() => zoom(1.5)}>+</button>
        <button type="button" aria-label={words.zoomOut} disabled={view.zoom <= 1} onClick={() => zoom(1 / 1.5)}>−</button>
      </div>
    </div>
  );
}
