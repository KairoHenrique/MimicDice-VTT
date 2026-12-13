import type { SceneTag } from "@tabbletop/protocol";
import { h } from "../../views/dom";
import { createSampleScenes } from "../canvas/sampleScenes";
import { DocumentDirectory } from "../sidebar/DocumentDirectory";
import { countSceneTagMembers, filterScenes, SCENE_FILTER_ALL } from "./sceneFilters";
import { editSceneTagsDialog, SceneTagManager } from "./SceneTagManager";
import { addScenesToTag, readSceneTags } from "./sceneTagStore";

const SEARCH_DEBOUNCE_MS = 120;

function draggedSceneId(event: DragEvent): string | null {
  try {
    const data = JSON.parse(event.dataTransfer?.getData("text/plain") ?? "{}");
    const uuid = typeof data.uuid === "string" ? data.uuid : "";
    const [documentName, sceneId] = uuid.split(".");
    return documentName === "Scene" && /^[A-Za-z0-9]{16}$/.test(sceneId ?? "") ? sceneId : null;
  } catch {
    return null;
  }
}

/** Scenes tab: GM can search by scene name or tag, filter by tag chips, and drag scenes onto tags. */
export class SceneDirectory extends DocumentDirectory {
  static override documentName = "Scene";
  static override tabName = "scenes";
  static override tabLabel = "Cenas";
  static override tabIcon = "fa-solid fa-map";

  #filterId = SCENE_FILTER_ALL;
  #query = "";
  #searchTimer: ReturnType<typeof setTimeout> | undefined;

  /** Players are moved between scenes by the GM, so the list would only offer actions they cannot take. */
  static override isAvailableToUser(): boolean {
    return game.user.isGM;
  }

  protected override get emptyMessage(): string {
    if (this.#filterId !== SCENE_FILTER_ALL || this.#query.trim() !== "") return "Nenhuma cena neste filtro.";
    return "Nenhuma cena ainda.";
  }

  protected override filterDocuments(documents: any[]): any[] {
    if (!game.user.isGM) return documents;
    const tags = readSceneTags();
    if (this.#filterId !== SCENE_FILTER_ALL && !tags.some((tag) => tag.id === this.#filterId)) this.#filterId = SCENE_FILTER_ALL;
    const filterable = documents.map((scene) => ({ id: scene.id, name: String(scene.name ?? ""), scene }));
    return filterScenes(filterable, this.#filterId, tags, this.#query).map((entry) => entry.scene);
  }

  protected override onEntryClick(entry: any): void {
    void entry.view();
  }

  protected override entryThumbnail(entry: any): HTMLElement {
    const thumbnail = entry.thumbnail;
    return thumbnail ? h("img", { class: "thumbnail", src: thumbnail, alt: "", loading: "lazy" }) : h("i", { class: `thumbnail fa-solid ${entry.active ? "fa-bullseye" : "fa-map"}` });
  }

  protected override entryBadges(entry: any): Node[] {
    if (!game.user.isGM) return [];
    const tags = readSceneTags().filter((tag) => tag.sceneIds.includes(entry.id));
    if (tags.length === 0) return [];
    return [h("span", { class: "md-entry-dots" }, ...tags.map((tag) => h("span", { class: "md-dot", style: `background:${tag.color}`, title: tag.name })))];
  }

  protected override buildToolbar(): Node[] {
    if (!game.user.isGM) return [];
    const sampleButton = h("button", { type: "button", class: "sample-scenes", title: "Cria uma taverna, uma floresta e uma masmorra prontas para testar" }, h("i", { class: "fa-solid fa-wand-magic-sparkles" }), " Cenas de exemplo");
    sampleButton.addEventListener("click", async () => {
      sampleButton.disabled = true;
      try {
        const created = await createSampleScenes();
        ui.notifications.info(created > 0 ? `${created} cena(s) de exemplo criada(s).` : "As cenas de exemplo já existem.");
      } catch {
        ui.notifications.error("Não foi possível criar as cenas de exemplo.");
      } finally {
        sampleButton.disabled = false;
      }
    });
    return [h("div", { class: "md-directory-tools" }, this.#searchInput(), this.#chipBar(), sampleButton)];
  }

  protected override buildExtraControls(entry: any): HTMLElement[] {
    if (!game.user.isGM) return [];
    const controls = [
      this.control("fa-solid fa-tags", "Tags", () => editSceneTagsDialog(entry)),
      this.control("fa-solid fa-gear", "Configurar cena", () => entry.sheet?.render(true)),
    ];
    if (!entry.active) controls.unshift(this.control("fa-solid fa-play", "Ativar para todos", () => entry.activate()));
    return controls;
  }

  #searchInput(): HTMLElement {
    const input = h("input", { type: "search", class: "md-search", placeholder: "Buscar por nome ou tag...", value: this.#query, "aria-label": "Buscar cenas por nome ou tag" });
    input.addEventListener("input", () => {
      clearTimeout(this.#searchTimer);
      this.#searchTimer = setTimeout(() => {
        this.#query = input.value;
        void this.render().then(() => this.#refocusSearch());
      }, SEARCH_DEBOUNCE_MS);
    });
    return h("div", { class: "md-search-wrap" }, h("i", { class: "fa-solid fa-magnifying-glass" }), input);
  }

  #refocusSearch(): void {
    const input = this.element?.querySelector<HTMLInputElement>(".md-search");
    if (!input) return;
    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);
  }

  #chipBar(): HTMLElement {
    const tags = readSceneTags();
    const sceneIds = new Set<string>(this.collection.contents.map((scene: any) => scene.id));
    const counts = countSceneTagMembers(tags, sceneIds);
    const bar = h(
      "div",
      { class: "md-chips", role: "toolbar", "aria-label": "Tags de cenas" },
      this.#chip(SCENE_FILTER_ALL, "Todas", this.collection.size, null, "fa-solid fa-layer-group"),
      ...tags.map((tag) => this.#chip(tag.id, tag.name, counts.get(tag.id) ?? 0, tag)),
    );
    const manage = h("button", { type: "button", class: "md-chip md-chip-add", title: "Criar e organizar tags de cenas" }, h("i", { class: "fa-solid fa-plus" }), " Tag");
    manage.addEventListener("click", () => void new SceneTagManager().render({ force: true }));
    bar.append(manage);
    return bar;
  }

  #chip(filterId: string, label: string, count: number, tag: SceneTag | null, icon?: string): HTMLElement {
    const active = this.#filterId === filterId;
    const chip = h(
      "button",
      { type: "button", class: `md-chip${active ? " active" : ""}`, "aria-pressed": String(active), style: tag ? `--chip-color:${tag.color}` : "", title: tag ? "Arraste cenas até aqui para adicionar esta tag" : label },
      icon ? h("i", { class: icon }) : h("span", { class: "md-dot" }),
      ` ${label}`,
      h("span", { class: "md-chip-count" }, String(count)),
    );
    chip.addEventListener("click", () => {
      this.#filterId = filterId;
      void this.render();
    });
    if (tag) this.#acceptSceneDrops(chip, tag);
    return chip;
  }

  #acceptSceneDrops(chip: HTMLElement, tag: SceneTag): void {
    chip.addEventListener("dragover", (event) => {
      event.preventDefault();
      chip.classList.add("drop-target");
    });
    chip.addEventListener("dragleave", () => chip.classList.remove("drop-target"));
    chip.addEventListener("drop", (event) => {
      event.preventDefault();
      chip.classList.remove("drop-target");
      const sceneId = draggedSceneId(event);
      if (sceneId) void addScenesToTag(tag.id, [sceneId]).then(() => ui.notifications.info(`Tag "${tag.name}" adicionada.`));
    });
  }
}
