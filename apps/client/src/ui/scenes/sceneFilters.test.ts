import { describe, expect, it } from "vitest";
import { countSceneTagMembers, filterScenes, SCENE_FILTER_ALL } from "./sceneFilters";

const scenes = [
  { id: "a".repeat(16), name: "Taverna do Dragão" },
  { id: "b".repeat(16), name: "Floresta Sombria" },
  { id: "c".repeat(16), name: "Cripta Antiga" },
];

const tags = [
  { id: "cidade", name: "Cidade", color: "#2f80d1", sceneIds: ["a".repeat(16), "z".repeat(16)] },
  { id: "masmorra", name: "Masmorra", color: "#8e44ad", sceneIds: ["c".repeat(16)] },
  { id: "combate", name: "Combate", color: "#c0392b", sceneIds: ["b".repeat(16), "c".repeat(16)] },
];

describe("filterScenes", () => {
  it("keeps all scenes for 'all' and filters by selected tag chip", () => {
    expect(filterScenes(scenes, SCENE_FILTER_ALL, tags, "")).toHaveLength(3);
    expect(filterScenes(scenes, "masmorra", tags, "").map((scene) => scene.name)).toEqual(["Cripta Antiga"]);
    expect(filterScenes(scenes, "combate", tags, "").map((scene) => scene.name)).toEqual(["Floresta Sombria", "Cripta Antiga"]);
    expect(filterScenes(scenes, "missing", tags, "")).toEqual([]);
  });

  it("searches by scene name or tag name (accent- and case-insensitive)", () => {
    expect(filterScenes(scenes, SCENE_FILTER_ALL, tags, "dragao").map((scene) => scene.name)).toEqual(["Taverna do Dragão"]);
    expect(filterScenes(scenes, SCENE_FILTER_ALL, tags, "MASMORRA").map((scene) => scene.name)).toEqual(["Cripta Antiga"]);
    expect(filterScenes(scenes, SCENE_FILTER_ALL, tags, "combate").map((scene) => scene.name)).toEqual(["Floresta Sombria", "Cripta Antiga"]);
    expect(filterScenes(scenes, SCENE_FILTER_ALL, tags, "#cidade").map((scene) => scene.name)).toEqual(["Taverna do Dragão"]);
  });

  it("combines the active tag chip with the search query", () => {
    expect(filterScenes(scenes, "combate", tags, "floresta").map((scene) => scene.name)).toEqual(["Floresta Sombria"]);
    expect(filterScenes(scenes, "combate", tags, "masmorra").map((scene) => scene.name)).toEqual(["Cripta Antiga"]);
    expect(filterScenes(scenes, "cidade", tags, "floresta")).toEqual([]);
  });
});

describe("countSceneTagMembers", () => {
  it("ignores scenes that no longer exist", () => {
    const counts = countSceneTagMembers(tags, new Set(scenes.map((scene) => scene.id)));
    expect(counts.get("cidade")).toBe(1);
    expect(counts.get("combate")).toBe(2);
  });
});
