import { describe, expect, it } from "vitest";
import { movementBlockedByWall, pointToSegmentDistance, segmentsIntersect } from "./geometry";

describe("wall movement geometry", () => {
  const verticalWall = { ax: 200, ay: 100, bx: 200, by: 300 };

  it("blocks crossing directly through a wall", () => {
    expect(segmentsIntersect({ x: 150, y: 200 }, { x: 250, y: 200 }, verticalWall)).toBe(true);
  });

  it("blocks diagonal movement passing through a wall corner/endpoint", () => {
    expect(segmentsIntersect({ x: 150, y: 50 }, { x: 250, y: 150 }, verticalWall)).toBe(true);
    expect(segmentsIntersect({ x: 150, y: 250 }, { x: 250, y: 350 }, verticalWall)).toBe(true);
  });

  it("blocks landing directly on a wall or stepping off from on top of it", () => {
    expect(segmentsIntersect({ x: 150, y: 200 }, { x: 200, y: 200 }, verticalWall)).toBe(true);
    expect(segmentsIntersect({ x: 200, y: 200 }, { x: 250, y: 200 }, verticalWall)).toBe(true);
  });

  it("allows movement parallel to or away from a wall", () => {
    expect(segmentsIntersect({ x: 150, y: 150 }, { x: 150, y: 250 }, verticalWall)).toBe(false);
    expect(movementBlockedByWall({ x: 150, y: 150 }, { x: 150, y: 250 }, verticalWall, 2)).toBe(false);
  });

  it("blocks approaching closer than clearancePx to prevent tunneling, but allows backing away", () => {
    expect(pointToSegmentDistance({ x: 199, y: 200 }, verticalWall)).toBeCloseTo(1);
    expect(movementBlockedByWall({ x: 195, y: 200 }, { x: 199, y: 200 }, verticalWall, 2)).toBe(true);
    expect(movementBlockedByWall({ x: 199, y: 200 }, { x: 195, y: 200 }, verticalWall, 2)).toBe(false);
  });
});
