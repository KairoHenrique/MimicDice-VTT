import { DialogV2, type ApplicationConfiguration } from "@tabbletop/api";
import { MAX_SCENE_TAGS, type SceneTag } from "@tabbletop/protocol";
import { h } from "../../views/dom";
import { DomApplication } from "../DomApplication";
import { createSceneTag, deleteSceneTag, readSceneTags, SCENE_TAG_COLORS, setSceneMembership, updateSceneTag } from "./sceneTagStore";

function reportFailure(error: unknown): void {
  ui.notifications.warn(error instanceof Error ? error.message : "Não foi possível salvar.");
}

/** GM-only window to create, color, rename and remove scene tags ("Cidade", "Masmorra", "Combate"...). */
export class SceneTagManager extends DomApplication {
  static override DEFAULT_OPTIONS: Partial<ApplicationConfiguration> = {
    id: "scene-tag-manager",
    classes: ["md-category-manager"],
    tag: "section",
    window: { title: "Tags de cenas", frame: true, positioned: true, icon: "fa-solid fa-tags", controls: [], minimizable: false, resizable: true, contentTag: "section", contentClasses: [] },
    position: { width: 440 },
  };

  buildContent(): Node[] {
    const tags = readSceneTags();
    const list = h("ul", { class: "md-category-list" }, ...tags.map((tag) => this.#row(tag)));
    if (tags.length === 0) list.append(h("li", { class: "hint" }, "Nenhuma tag. Crie uma abaixo, por exemplo \"Cidade\", \"Masmorra\" ou \"Combate\"."));
    return [
      h("p", { class: "hint" }, "Use tags para organizar e buscar cenas rapidamente pelo nome ou pela tag."),
      list,
      tags.length < MAX_SCENE_TAGS ? this.#creationRow(tags.length) : h("p", { class: "hint" }, `Limite de ${MAX_SCENE_TAGS} tags.`),
    ];
  }

  #row(tag: SceneTag): HTMLElement {
    const color = h("input", { type: "color", value: tag.color, "aria-label": `Cor de ${tag.name}` });
    color.addEventListener("change", () => void updateSceneTag(tag.id, { color: color.value }).catch(reportFailure));
    const name = h("input", { type: "text", value: tag.name, maxlength: 40, "aria-label": "Nome da tag" });
    name.addEventListener("change", () => {
      const value = name.value.trim();
      if (value) void updateSceneTag(tag.id, { name: value }).catch(reportFailure);
    });
    const remove = h("button", { type: "button", class: "icon md-icon-button danger", title: "Apagar tag", "aria-label": "Apagar tag" }, h("i", { class: "fa-solid fa-trash" }));
    remove.addEventListener("click", async () => {
      const confirmed = await DialogV2.confirm({ window: { title: "Apagar tag" }, content: h("p", {}, `Apagar a tag "${tag.name}"? As cenas continuam existindo.`), yes: { label: "Apagar" }, no: { label: "Cancelar" } });
      if (confirmed === true) await deleteSceneTag(tag.id).then(() => this.render()).catch(reportFailure);
    });
    return h("li", { class: "md-category-row" }, color, name, h("span", { class: "md-chip-count" }, String(tag.sceneIds.length)), remove);
  }

  #creationRow(existingCount: number): HTMLElement {
    const color = h("input", { type: "color", value: SCENE_TAG_COLORS[existingCount % SCENE_TAG_COLORS.length], "aria-label": "Cor" });
    const name = h("input", { type: "text", maxlength: 40, placeholder: "Nova tag (ex.: Masmorra)", "aria-label": "Nome da nova tag" });
    const add = h("button", { type: "button", class: "default" }, h("i", { class: "fa-solid fa-plus" }), " Criar");
    const create = () => {
      const value = name.value.trim();
      if (!value) return;
      void createSceneTag(value, color.value).then(() => this.render()).catch(reportFailure);
    };
    add.addEventListener("click", create);
    name.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        create();
      }
    });
    return h("div", { class: "md-category-row md-category-new" }, color, name, add);
  }
}

/** Checkbox dialog for one scene's tags. */
export async function editSceneTagsDialog(scene: any): Promise<void> {
  const tags = readSceneTags();
  if (tags.length === 0) {
    void new SceneTagManager().render({ force: true });
    return;
  }
  const list = h("div", { class: "md-chip-checks" });
  for (const tag of tags) {
    const checked = tag.sceneIds.includes(scene.id);
    list.append(h("label", { class: "md-chip-check", style: `--chip-color:${tag.color}` }, h("input", { type: "checkbox", value: tag.id, checked }), h("span", {}, tag.name)));
  }
  const confirmed = await DialogV2.prompt({ window: { title: `Tags: ${scene.name}` }, content: list, ok: { label: "Salvar", icon: "fa-solid fa-check", callback: () => true } });
  if (confirmed !== true) return;
  const selected = new Set(Array.from(list.querySelectorAll<HTMLInputElement>("input:checked"), (input) => input.value));
  await setSceneMembership([scene.id], selected).catch(reportFailure);
}
