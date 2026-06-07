import { invoke } from "@tauri-apps/api/core";
import type {
  DatasetInfo,
  ImageEntry,
  MoveResult,
  PersonPage,
  UndeleteResult,
} from "../types/models";

/** Typed wrappers over the Rust `#[tauri::command]` handlers. */

export const openDataset = (root: string): Promise<DatasetInfo> =>
  invoke("open_dataset", { root });

export const closeDataset = (): Promise<void> => invoke("close_dataset");

export const listPersons = (): Promise<PersonPage> => invoke("list_persons");

export const listImages = (personId: string): Promise<ImageEntry[]> =>
  invoke("list_images", { personId });

export const listTrash = (personId: string): Promise<ImageEntry[]> =>
  invoke("list_trash", { personId });

export const moveToTrash = (
  personId: string,
  fileNames: string[]
): Promise<MoveResult> => invoke("move_to_trash", { personId, fileNames });

export const undelete = (
  personId: string,
  fileName: string
): Promise<UndeleteResult> => invoke("undelete", { personId, fileName });

export const deletePerson = (personId: string): Promise<void> =>
  invoke("delete_person", { personId });
