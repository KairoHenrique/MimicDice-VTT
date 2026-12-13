import type { SceneTag } from "@tabbletop/protocol";

export const SCENE_FILTER_ALL = "all";

export interface FilterableScene {
  id: string;
  name: string;
}

function normalized(text: string): string {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR");
}

/** Applies the selected tag chip ("all" or a tag id) and searches by scene name or any of its tags. */
export function filterScenes<T extends FilterableScene>(scenes: readonly T[], filterId: string, tags: readonly SceneTag[], query: string): T[] {
  const rawNeedle = normalized(query.trim());
  const tagNeedle = rawNeedle.startsWith("#") ? rawNeedle.slice(1).trim() : rawNeedle;
  const members = filterId !== SCENE_FILTER_ALL ? new Set(tags.find((tag) => tag.id === filterId)?.sceneIds ?? []) : null;

  const sceneTagNames = new Map<string, string[]>();
  if (tagNeedle !== "") {
    for (const tag of tags) {
      const normalizedTag = normalized(tag.name);
      for (const sceneId of tag.sceneIds) {
        const list = sceneTagNames.get(sceneId);
        if (list) list.push(normalizedTag);
        else sceneTagNames.set(sceneId, [normalizedTag]);
      }
    }
  }

  return scenes.filter((scene) => {
    if (members && !members.has(scene.id)) return false;
    if (rawNeedle === "") return true;
    if (!rawNeedle.startsWith("#") && normalized(scene.name).includes(rawNeedle)) return true;
    if (tagNeedle === "") return true;
    const names = sceneTagNames.get(scene.id);
    return names !== undefined && names.some((tagName) => tagName.includes(tagNeedle));
  });
}

/** Tag membership counts, ignoring ids of scenes that no longer exist. */
export function countSceneTagMembers(tags: readonly SceneTag[], existingSceneIds: ReadonlySet<string>): Map<string, number> {
  return new Map(tags.map((tag) => [tag.id, tag.sceneIds.filter((sceneId) => existingSceneIds.has(sceneId)).length]));
}
