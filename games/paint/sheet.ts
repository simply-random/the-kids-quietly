export type Spot = readonly [x: number, y: number];

export interface Mark {
  color: string;
  /** Part of the paper's width, so a drawing keeps its looks when the screen turns. */
  width: number;
  points: Spot[];
}

/** Each wiping of the paper is a step too, so a picture cleared by accident can be brought back. */
export type Step = Mark | 'clear';

export const PAPER = '#ffffff';
export const COLORS = [
  { id: 'black', name: 'Black', value: '#2c2a29' },
  { id: 'red', name: 'Red', value: '#d64545' },
  { id: 'yellow', name: 'Yellow', value: '#eab308' },
  { id: 'green', name: 'Green', value: '#3d9970' },
  { id: 'blue', name: 'Blue', value: '#3f7be0' },
  { id: 'purple', name: 'Purple', value: '#8a5fc4' },
  { id: 'eraser', name: 'Eraser', value: PAPER },
] as const;

export const SIZES = [
  { id: 'thin', name: 'Thin line', width: 0.014 },
  { id: 'thick', name: 'Thick line', width: 0.04 },
] as const;

/** What is on the paper now: everything since it was last wiped. */
export const visible = (steps: readonly Step[]): readonly Mark[] =>
  steps.slice(steps.lastIndexOf('clear') + 1).filter((s): s is Mark => s !== 'clear');

/** Draws a mark from its point number `from` on. */
export function paint(ctx: CanvasRenderingContext2D, size: number, mark: Mark, from = 0): void {
  const points = mark.points.slice(Math.max(0, from - 1));
  if (points.length === 0) return;
  ctx.strokeStyle = mark.color;
  ctx.lineWidth = mark.width * size;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(points[0][0] * size, points[0][1] * size);
  // A tap is a dot: a line of no length shows nothing in some browsers.
  if (points.length === 1) ctx.lineTo(points[0][0] * size + 0.1, points[0][1] * size);
  for (const [x, y] of points.slice(1)) ctx.lineTo(x * size, y * size);
  ctx.stroke();
}
