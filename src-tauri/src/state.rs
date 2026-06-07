use std::path::PathBuf;
use std::sync::Mutex;

/// In-memory state for the currently open dataset. The sorted person-name list
/// is cached here so the sidebar never re-scans `images/` on paging or after a
/// mutation; commands keep it coherent.
#[derive(Default)]
pub struct AppState {
    pub inner: Mutex<Option<OpenDataset>>,
}

pub struct OpenDataset {
    pub images_dir: PathBuf,
    pub trash_dir: PathBuf,
    /// Sorted person ids (folder names under `images/`).
    pub person_names: Vec<String>,
}
