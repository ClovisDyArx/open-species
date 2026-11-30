import type { Position } from '@/types/observation';

let pending: Position | null = null;

export function setPickedPosition(position: Position): void {
  pending = position;
}

export function takePickedPosition(): Position | null {
  const position = pending;
  pending = null;
  return position;
}
