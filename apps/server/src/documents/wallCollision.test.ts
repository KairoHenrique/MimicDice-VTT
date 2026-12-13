import { describe, expect, it } from "vitest";
import { DOOR_STATES } from "@tabbletop/common";
import { isTokenMoveBlockedByWall } from "./wallCollision";

function sceneWithWalls(walls: Array<Record<string, unknown>>) {
  return { grid: { size: 100 }, walls };
}

describe("isTokenMoveBlockedByWall", () => {
  const solidWall = { c: [200, 100, 200, 300], move: 20, door: 0, ds: 0 };

  it("blocks moving across a solid wall or through its corner", () => {
    const scene = sceneWithWalls([solidWall]);
    // Direct cross: center (150, 200) -> (250, 200)
    expect(isTokenMoveBlockedByWall(scene, { x: 100, y: 150, width: 1, height: 1 }, { x: 200, y: 150, width: 1, height: 1 })).toBe(true);
    // Diagonal corner cross: center (150, 50) -> (250, 150) passes through (200, 100)
    expect(isTokenMoveBlockedByWall(scene, { x: 100, y: 0, width: 1, height: 1 }, { x: 200, y: 100, width: 1, height: 1 })).toBe(true);
    // Landing directly on the wall: center (150, 200) -> (200, 200)
    expect(isTokenMoveBlockedByWall(scene, { x: 100, y: 150, width: 1, height: 1 }, { x: 150, y: 150, width: 1, height: 1 })).toBe(true);
  });

  it("allows moving through an open door or a non-blocking wall", () => {
    const openDoor = { c: [200, 100, 200, 300], move: 20, door: 1, ds: DOOR_STATES.OPEN };
    const etherealWall = { c: [200, 100, 200, 300], move: 0, door: 0, ds: 0 };
    expect(isTokenMoveBlockedByWall(sceneWithWalls([openDoor]), { x: 100, y: 150, width: 1, height: 1 }, { x: 200, y: 150, width: 1, height: 1 })).toBe(false);
    expect(isTokenMoveBlockedByWall(sceneWithWalls([etherealWall]), { x: 100, y: 150, width: 1, height: 1 }, { x: 200, y: 150, width: 1, height: 1 })).toBe(false);
  });

  it("blocks moving through a closed or locked door", () => {
    const closedDoor = { c: [200, 100, 200, 300], move: 20, door: 1, ds: DOOR_STATES.CLOSED };
    const lockedDoor = { c: [200, 100, 200, 300], move: 20, door: 1, ds: DOOR_STATES.LOCKED };
    expect(isTokenMoveBlockedByWall(sceneWithWalls([closedDoor]), { x: 100, y: 150, width: 1, height: 1 }, { x: 200, y: 150, width: 1, height: 1 })).toBe(true);
    expect(isTokenMoveBlockedByWall(sceneWithWalls([lockedDoor]), { x: 100, y: 150, width: 1, height: 1 }, { x: 200, y: 150, width: 1, height: 1 })).toBe(true);
  });

  it("allows parallel movement and non-movement updates", () => {
    const scene = sceneWithWalls([solidWall]);
    expect(isTokenMoveBlockedByWall(scene, { x: 100, y: 100, width: 1, height: 1 }, { x: 100, y: 200, width: 1, height: 1 })).toBe(false);
    expect(isTokenMoveBlockedByWall(scene, { x: 100, y: 150, width: 1, height: 1 }, { x: 100, y: 150, width: 1, height: 1 })).toBe(false);
  });
});
