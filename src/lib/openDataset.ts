import { open } from "@tauri-apps/plugin-dialog";
import { useDatasetStore } from "../store/useDatasetStore";

/** Opens the native folder picker and loads the chosen dataset. */
export async function pickAndOpenDataset(): Promise<void> {
  const selected = await open({
    directory: true,
    multiple: false,
    title: "Open ReID Dataset",
  });
  if (typeof selected === "string") {
    await useDatasetStore.getState().openDataset(selected);
  }
}
