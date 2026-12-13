import { MAX_SCENE_TAGS, sceneTagsSchema, type SceneTag } from "@tabbletop/protocol";
import { newLocalId } from "../sheets/layout/sheetLayoutRules";
import { MIMICDICE_SETTINGS_NAMESPACE } from "../sheets/layout/sheetTemplateStore";

/** Stored per user: only the GM manages scenes, so scene tags stay scoped to the GM. */
export const SCENE_TAGS_SETTING = "sceneTags";

export const SCENE_TAG_COLORS = ["#d97a2b", "#2f80d1", "#27ae60", "#8e44ad", "#c0392b", "#16a085", "#e0b84c", "#7f8c8d"] as const;

export function readSceneTags(): SceneTag[] {
  const parsed = sceneTagsSchema.safeParse(game.settings.get(MIMICDICE_SETTINGS_NAMESPACE, SCENE_TAGS_SETTING));
  return parsed.success ? parsed.data.tags : [];
}

async function writeSceneTags(tags: SceneTag[]): Promise<void> {
  await game.settings.set(MIMICDICE_SETTINGS_NAMESPACE, SCENE_TAGS_SETTING, sceneTagsSchema.parse({ tags }));
}

export async function createSceneTag(name: string, color: string): Promise<SceneTag> {
  const tags = readSceneTags();
  if (tags.length >= MAX_SCENE_TAGS) throw new Error(`Limite de ${MAX_SCENE_TAGS} tags.`);
  const tag: SceneTag = { id: newLocalId(), name: name.trim(), color, sceneIds: [] };
  await writeSceneTags([...tags, tag]);
  return tag;
}

export async function updateSceneTag(tagId: string, changes: Partial<Pick<SceneTag, "name" | "color">>): Promise<void> {
  await writeSceneTags(readSceneTags().map((tag) => (tag.id === tagId ? { ...tag, ...changes } : tag)));
}

export async function deleteSceneTag(tagId: string): Promise<void> {
  await writeSceneTags(readSceneTags().filter((tag) => tag.id !== tagId));
}

/** Sets which tags a scene belongs to and drops ids of scenes that were deleted meanwhile. */
export async function setSceneMembership(sceneIds: readonly string[], memberOf: ReadonlySet<string>): Promise<void> {
  const existing = new Set<string>(game.scenes.contents.map((scene: any) => scene.id));
  const tags = readSceneTags().map((tag) => {
    const members = new Set(tag.sceneIds.filter((sceneId) => existing.has(sceneId)));
    for (const sceneId of sceneIds) {
      if (memberOf.has(tag.id)) members.add(sceneId);
      else members.delete(sceneId);
    }
    return { ...tag, sceneIds: Array.from(members) };
  });
  await writeSceneTags(tags);
}

export async function addScenesToTag(tagId: string, sceneIds: readonly string[]): Promise<void> {
  await writeSceneTags(
    readSceneTags().map((tag) => (tag.id === tagId ? { ...tag, sceneIds: Array.from(new Set([...tag.sceneIds, ...sceneIds])) } : tag)),
  );
}

export function tagsOfScene(sceneId: string): SceneTag[] {
  return readSceneTags().filter((tag) => tag.sceneIds.includes(sceneId));
}
