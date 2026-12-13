import { ActorDirectory } from "../actors/ActorDirectory";
import { SceneDirectory } from "../scenes/SceneDirectory";
import { ItemDirectory, JournalDirectory } from "./DocumentDirectory";

export const DIRECTORY_CLASSES = [SceneDirectory, ActorDirectory, ItemDirectory, JournalDirectory] as const;
