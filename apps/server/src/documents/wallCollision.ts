import { DOOR_STATES, WALL_DOOR_TYPE_NONE, type PlainObject } from "@tabbletop/common";

const MOVE_NONE = 0;
const DEFAULT_GRID_SIZE = 100;
const EPSILON = 1e-6;

interface Point {
  x: number;
  y: number;
}

interface Segment {
  ax: number;
  ay: number;
  bx: number;
  by: number;
}

function orientation(ax: number, ay: number, bx: number, by: number, cx: number, cy: number): number {
  const value = (by - ay) * (cx - bx) - (bx - ax) * (cy - by);
  if (Math.abs(value) < 1e-9) return 0;
  return value > 0 ? 1 : 2;
}

function onSegment(ax: number, ay: number, bx: number, by: number, px: number, py: number): boolean {
  return (
    px >= Math.min(ax, bx) - EPSILON &&
    px <= Math.max(ax, bx) + EPSILON &&
    py >= Math.min(ay, by) - EPSILON &&
    py <= Math.max(ay, by) + EPSILON
  );
}

/** Closed-segment intersection: blocks crossing, corner/endpoint pass-through, and landing directly on a wall. */
export function segmentsIntersect(from: Point, to: Point, wall: Segment): boolean {
  const o1 = orientation(from.x, from.y, to.x, to.y, wall.ax, wall.ay);
  const o2 = orientation(from.x, from.y, to.x, to.y, wall.bx, wall.by);
  const o3 = orientation(wall.ax, wall.ay, wall.bx, wall.by, from.x, from.y);
  const o4 = orientation(wall.ax, wall.ay, wall.bx, wall.by, to.x, to.y);
  if (o1 !== o2 && o3 !== o4) return true;
  if (o1 === 0 && onSegment(from.x, from.y, to.x, to.y, wall.ax, wall.ay)) return true;
  if (o2 === 0 && onSegment(from.x, from.y, to.x, to.y, wall.bx, wall.by)) return true;
  if (o3 === 0 && onSegment(wall.ax, wall.ay, wall.bx, wall.by, from.x, from.y)) return true;
  if (o4 === 0 && onSegment(wall.ax, wall.ay, wall.bx, wall.by, to.x, to.y)) return true;
  return false;
}

function blocksMovement(wall: PlainObject): boolean {
  const isOpenDoor = Number(wall.door) > WALL_DOOR_TYPE_NONE && Number(wall.ds) === DOOR_STATES.OPEN;
  return !isOpenDoor && Number(wall.move ?? 20) !== MOVE_NONE;
}

function wallSegment(wall: PlainObject): Segment | null {
  const coords = Array.isArray(wall.c) ? wall.c.map(Number) : [];
  if (coords.length !== 4 || coords.some((value) => !Number.isFinite(value))) return null;
  const [ax, ay, bx, by] = coords as [number, number, number, number];
  return { ax, ay, bx, by };
}

function tokenCenter(token: PlainObject, gridSize: number): Point | null {
  const size = gridSize > 0 ? gridSize : DEFAULT_GRID_SIZE;
  const x = Number(token.x) + ((Number(token.width) || 1) * size) / 2;
  const y = Number(token.y) + ((Number(token.height) || 1) * size) / 2;
  return Number.isFinite(x) && Number.isFinite(y) ? { x, y } : null;
}

/** True when a token's straight-line movement crosses or touches any movement-blocking wall in the scene. */
export function isTokenMoveBlockedByWall(scene: PlainObject | null, before: PlainObject, after: PlainObject): boolean {
  if (!scene) return false;
  if (before.x === after.x && before.y === after.y) return false;
  const walls = Array.isArray(scene.walls) ? (scene.walls as PlainObject[]) : [];
  if (walls.length === 0) return false;
  const grid = scene.grid as PlainObject | undefined;
  const gridSize = Number(grid?.size) || DEFAULT_GRID_SIZE;
  const from = tokenCenter(before, gridSize);
  const to = tokenCenter(after, gridSize);
  if (!from || !to) return false;
  for (const wall of walls) {
    if (!blocksMovement(wall)) continue;
    const segment = wallSegment(wall);
    if (segment && segmentsIntersect(from, to, segment)) return true;
  }
  return false;
}
