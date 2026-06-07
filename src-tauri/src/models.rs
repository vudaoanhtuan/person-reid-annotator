use serde::Serialize;

/// A single image file inside an `images/<person_id>/` or `trash/<person_id>/`
/// directory.
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ImageEntry {
    /// File name including extension, e.g. `pid1_image_1.jpeg`.
    pub name: String,
    /// Absolute path on disk, used with `convertFileSrc` on the frontend.
    pub path: String,
    /// Last-modified time in epoch milliseconds (used to sort trash by deletion
    /// time).
    pub mtime_ms: i64,
}

/// Summary returned when a dataset is opened.
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DatasetInfo {
    pub root: String,
    pub images_dir: String,
    pub trash_dir: String,
    pub total_persons: usize,
}

/// Result of moving images to trash.
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MoveResult {
    /// Whether the source `images/<person_id>` directory became empty and was
    /// removed (so the frontend can drop the person from the sidebar).
    pub person_dir_removed: bool,
    /// Names of files that were successfully moved (post-collision-rename names
    /// in the destination are not echoed here — the originals left `images/`).
    pub moved: Vec<String>,
    /// (file_name, error message) pairs for files that failed to move.
    pub failed: Vec<(String, String)>,
}
