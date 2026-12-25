import type { ReactNode } from 'react';
import { footprint } from '../model/geometry';
import type { Item, Shape, Size } from '../model/types';

const Box = ({ x, y, w, h, r = 3 }: { x: number; y: number; w: number; h: number; r?: number }) =>
  <rect x={x} y={y} width={Math.max(w, 0)} height={Math.max(h, 0)} rx={r} />;
const Oval = ({ x, y, a, b }: { x: number; y: number; a: number; b: number }) => <ellipse cx={x} cy={y} rx={a} ry={b} />;

// Nét vẽ nhìn từ trên xuống, giúp phân biệt đầu giường, lưng ghế...
const DETAILS: Record<Shape, (s: Size) => ReactNode> = {
  bed2: ({ w, h }) => <><Box x={w * .08} y={h * .05} w={w * .38} h={h * .16} r={6} /><Box x={w * .54} y={h * .05} w={w * .38} h={h * .16} r={6} /><path d={`M0 ${h * .3}H${w}`} /></>,
  bed1: ({ w, h }) => <><Box x={w * .15} y={h * .05} w={w * .7} h={h * .16} r={6} /><path d={`M0 ${h * .3}H${w}`} /></>,
  sofa: ({ w, h }) => <><Box x={0} y={0} w={w} h={h * .28} /><Box x={0} y={h * .28} w={w * .1} h={h * .72} /><Box x={w * .9} y={h * .28} w={w * .1} h={h * .72} /><path d={`M${w / 2} ${h * .28}V${h}`} /></>,
  cabinet: ({ w, h }) => <path d={`M${w / 2} 0V${h}M0 ${h * .85}H${w}`} />,
  inset: ({ w, h }) => { const p = Math.min(w, h) * .12; return <Box x={p} y={p} w={w - 2 * p} h={h - 2 * p} />; },
  stove: ({ w, h }) => <><Oval x={w * .15} y={h / 2} a={h * .17} b={h * .17} /><Oval x={w * .32} y={h / 2} a={h * .17} b={h * .17} /><Box x={w * .6} y={h * .2} w={w * .28} h={h * .6} /></>,
  chair: ({ w, h }) => <Box x={0} y={0} w={w} h={h * .2} />,
  toilet: ({ w, h }) => <><Box x={0} y={0} w={w} h={h * .28} /><Oval x={w / 2} y={h * .63} a={w * .4} b={h * .32} /></>,
  basin: ({ w, h }) => <Oval x={w / 2} y={h / 2} a={w * .36} b={h * .32} />,
  round: ({ w, h }) => <Oval x={w / 2} y={h / 2} a={w * .38} b={h * .38} />,
  box: () => null,
};

export function FurnitureShape({ shape, w, h, color = '#fff' }: Size & { shape: Shape; color?: string }) {
  return (
    <g fill={color} stroke="currentColor" strokeWidth={1.5}>
      <Box x={0} y={0} w={w} h={h} />
      <g fill="none">{DETAILS[shape]({ w, h })}</g>
    </g>
  );
}

export function PlacedFurniture({ item }: { item: Item }) {
  const f = footprint(item);
  return (
    <g transform={`translate(${f.x + f.w / 2} ${f.y + f.h / 2}) rotate(${item.rot}) translate(${-item.w / 2} ${-item.h / 2})`}>
      <FurnitureShape {...item} color={item.flat ? '#efe6da' : '#fff'} />
    </g>
  );
}
