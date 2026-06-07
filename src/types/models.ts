// Mirrors the serde-serialized Rust structs (camelCase via serde rename).

export interface ImageEntry {
  /** File name including extension, e.g. `pid1_image_1.jpeg`. */
  name: string;
  /** Absolute path on disk, fed to `convertFileSrc`. */
  path: string;
  /** Last-modified time in epoch milliseconds. */
  mtimeMs: number;
}

export interface DatasetInfo {
  root: string;
  imagesDir: string;
  trashDir: string;
  totalPersons: number;
}

export interface PersonPage {
  items: string[];
  total: number;
}

export interface MoveResult {
  personDirRemoved: boolean;
  moved: string[];
  failed: [string, string][];
}

export interface UndeleteResult {
  entry: ImageEntry;
  personRestored: boolean;
}
