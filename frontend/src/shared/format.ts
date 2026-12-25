import { areaM2 } from '../features/editor/model/geometry';
import type { Size } from '../features/editor/model/types';

const number = (v: number, digits: number) => v.toLocaleString('vi-VN', { maximumFractionDigits: digits });
export const metres = (cm: number) => number(cm / 100, 2);
export const squareMetres = (m2: number) => `${number(m2, 1)} m²`;
export const area = (r: Size) => squareMetres(areaM2(r));
export const money = (vnd: number) => `${number(vnd, 0)} ₫`;
