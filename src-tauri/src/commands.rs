use std::fs;
use std::path::PathBuf;

use serde::Serialize;
use tauri::State;

use crate::error::{AppError, CmdResult};
use crate::fs_util;
use crate::models::{DatasetInfo, ImageEntry, MoveResult};
use crate::state::{AppState, OpenDataset};

/// Paged person list response (frontend currently consumes the full list, but
/// paging is supported as a fallback for extreme dataset sizes).
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PersonPage {
    pub items: Vec<String>,
    pub total: usize,
}

/// Result of an undelete, signalling whether the person reappeared in `images/`.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct UndeleteResult {
    pub entry: ImageEntry,
    pub person_restored: bool,
}

/// Resolves the open dataset, erroring if none is open, and runs `f` against it.
fn with_dataset<T>(
    state: &State<AppState>,
    f: impl FnOnce(&mut OpenDataset) -> CmdResult<T>,
) -> CmdResult<T> {
    let mut guard = state.inner.lock().unwrap();
    let ds = guard.as_mut().ok_or(AppError::NoDataset)?;
    f(ds)
}

// ---------------------------------------------------------------------------
// Tauri command handlers (thin wrappers over the `op_*` logic below, which is
// unit-tested directly against a temp dataset).
// ---------------------------------------------------------------------------

/// Validates `root` and opens the dataset, caching the sorted person list.
#[tauri::command]
pub fn open_dataset(root: String, state: State<AppState>) -> CmdResult<DatasetInfo> {
    let root_path = PathBuf::from(&root);
    let images_dir = root_path.join("images");
    let trash_dir = root_path.join("trash");

    if !images_dir.is_dir() {
        return Err(AppError::InvalidDataset(format!(
            "missing images/ directory under {root}"
        )));
    }

    // Names only — no recursion, no per-image stat. Fast for 100k+ folders.
    let person_names = fs_util::list_subdir_names(&images_dir)?;
    let total_persons = person_names.len();

    let info = DatasetInfo {
        root: root_path.to_string_lossy().to_string(),
        images_dir: images_dir.to_string_lossy().to_string(),
        trash_dir: trash_dir.to_string_lossy().to_string(),
        total_persons,
    };

    *state.inner.lock().unwrap() = Some(OpenDataset {
        images_dir,
        trash_dir,
        person_names,
    });

    Ok(info)
}

/// Clears the open dataset from memory.
#[tauri::command]
pub fn close_dataset(state: State<AppState>) -> CmdResult<()> {
    *state.inner.lock().unwrap() = None;
    Ok(())
}

#[tauri::command]
pub fn list_persons(state: State<AppState>) -> CmdResult<PersonPage> {
    with_dataset(&state, |ds| {
        Ok(PersonPage {
            items: ds.person_names.clone(),
            total: ds.person_names.len(),
        })
    })
}

#[tauri::command]
pub fn list_images(person_id: String, state: State<AppState>) -> CmdResult<Vec<ImageEntry>> {
    with_dataset(&state, |ds| op_list_images(ds, &person_id))
}

#[tauri::command]
pub fn list_trash(person_id: String, state: State<AppState>) -> CmdResult<Vec<ImageEntry>> {
    with_dataset(&state, |ds| op_list_trash(ds, &person_id))
}

#[tauri::command]
pub fn move_to_trash(
    person_id: String,
    file_names: Vec<String>,
    state: State<AppState>,
) -> CmdResult<MoveResult> {
    with_dataset(&state, |ds| op_move_to_trash(ds, &person_id, &file_names))
}

#[tauri::command]
pub fn undelete(
    person_id: String,
    file_name: String,
    state: State<AppState>,
) -> CmdResult<UndeleteResult> {
    with_dataset(&state, |ds| op_undelete(ds, &person_id, &file_name))
}

#[tauri::command]
pub fn delete_person(person_id: String, state: State<AppState>) -> CmdResult<()> {
    with_dataset(&state, |ds| op_delete_person(ds, &person_id))
}

// ---------------------------------------------------------------------------
// Core logic (operates on a borrowed OpenDataset so it is directly testable).
// ---------------------------------------------------------------------------

/// Lists images for a single person, sorted alphabetically by file name.
fn op_list_images(ds: &OpenDataset, person_id: &str) -> CmdResult<Vec<ImageEntry>> {
    let dir = ds.images_dir.join(person_id);
    let mut entries = fs_util::list_image_entries(&dir)?;
    entries.sort_by(|a, b| a.name.cmp(&b.name));
    Ok(entries)
}

/// Lists trashed images for a person, most-recently trashed first.
fn op_list_trash(ds: &OpenDataset, person_id: &str) -> CmdResult<Vec<ImageEntry>> {
    let dir = ds.trash_dir.join(person_id);
    let mut entries = fs_util::list_image_entries(&dir)?;
    entries.sort_by(|a, b| b.mtime_ms.cmp(&a.mtime_ms));
    Ok(entries)
}

/// Moves named files to trash, removing the now-empty person dir if no images
/// remain (and dropping it from the cached person list).
fn op_move_to_trash(
    ds: &mut OpenDataset,
    person_id: &str,
    file_names: &[String],
) -> CmdResult<MoveResult> {
    let src_dir = ds.images_dir.join(person_id);
    let dst_dir = ds.trash_dir.join(person_id);
    fs::create_dir_all(&dst_dir)?;

    let mut moved = Vec::new();
    let mut failed = Vec::new();
    for name in file_names {
        let src = src_dir.join(name);
        let dst = fs_util::unique_dest(&dst_dir, name);
        match fs_util::move_file(&src, &dst) {
            Ok(()) => moved.push(name.clone()),
            Err(e) => failed.push((name.clone(), e.to_string())),
        }
    }

    let person_dir_removed = fs_util::remove_dir_if_no_images(&src_dir)?;
    if person_dir_removed {
        remove_person_from_cache(ds, person_id);
    }

    Ok(MoveResult {
        person_dir_removed,
        moved,
        failed,
    })
}

/// Restores a single image back to `images/<person_id>/`, recreating the person
/// directory (and re-inserting it into the cache) if it had been cleaned up.
fn op_undelete(
    ds: &mut OpenDataset,
    person_id: &str,
    file_name: &str,
) -> CmdResult<UndeleteResult> {
    let src = ds.trash_dir.join(person_id).join(file_name);
    if !src.exists() {
        return Err(AppError::NotFound(format!("trash file {file_name}")));
    }
    let dst_dir = ds.images_dir.join(person_id);
    let person_was_absent = !dst_dir.exists();
    fs::create_dir_all(&dst_dir)?;
    let dst = fs_util::unique_dest(&dst_dir, file_name);
    fs_util::move_file(&src, &dst)?;

    if person_was_absent {
        insert_person_into_cache(ds, person_id);
    }

    let restored = ImageEntry {
        name: dst
            .file_name()
            .and_then(|n| n.to_str())
            .unwrap_or(file_name)
            .to_string(),
        path: dst.to_string_lossy().to_string(),
        mtime_ms: 0,
    };

    Ok(UndeleteResult {
        entry: restored,
        person_restored: person_was_absent,
    })
}

/// "Delete Person": moves all of the person's images into trash (recoverable),
/// removes the source dir, and drops the person from the cache.
fn op_delete_person(ds: &mut OpenDataset, person_id: &str) -> CmdResult<()> {
    let src_dir = ds.images_dir.join(person_id);
    if !src_dir.exists() {
        remove_person_from_cache(ds, person_id);
        return Ok(());
    }
    let dst_dir = ds.trash_dir.join(person_id);
    fs::create_dir_all(&dst_dir)?;

    for entry in fs::read_dir(&src_dir)? {
        let entry = entry?;
        let path = entry.path();
        if !path.is_file() {
            continue;
        }
        let name = entry.file_name();
        let name_str = name.to_string_lossy();
        let dst = fs_util::unique_dest(&dst_dir, &name_str);
        fs_util::move_file(&path, &dst)?;
    }

    fs::remove_dir_all(&src_dir)?;
    remove_person_from_cache(ds, person_id);
    Ok(())
}

fn remove_person_from_cache(ds: &mut OpenDataset, person_id: &str) {
    if let Ok(idx) = ds.person_names.binary_search_by(|p| p.as_str().cmp(person_id)) {
        ds.person_names.remove(idx);
    }
}

fn insert_person_into_cache(ds: &mut OpenDataset, person_id: &str) {
    match ds.person_names.binary_search_by(|p| p.as_str().cmp(person_id)) {
        Ok(_) => {} // already present
        Err(idx) => ds.person_names.insert(idx, person_id.to_string()),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::env;

    /// Builds a fresh dataset on disk: images/<p>/ with `count` images each,
    /// returns an OpenDataset pointed at it.
    fn make_dataset(tag: &str, persons: &[(&str, usize)]) -> (PathBuf, OpenDataset) {
        let root = env::temp_dir().join(format!("reid_cmd_{tag}_{}", std::process::id()));
        let _ = fs::remove_dir_all(&root);
        let images_dir = root.join("images");
        let trash_dir = root.join("trash");
        for (pid, count) in persons {
            let pdir = images_dir.join(pid);
            fs::create_dir_all(&pdir).unwrap();
            for i in 1..=*count {
                fs::write(pdir.join(format!("{pid}_img_{i}.jpeg")), b"img").unwrap();
            }
        }
        let mut person_names: Vec<String> =
            persons.iter().map(|(p, _)| p.to_string()).collect();
        person_names.sort();
        let ds = OpenDataset {
            images_dir,
            trash_dir,
            person_names,
        };
        (root, ds)
    }

    #[test]
    fn list_images_is_alpha_sorted() {
        let (root, ds) = make_dataset("ls_img", &[("p1", 3)]);
        let imgs = op_list_images(&ds, "p1").unwrap();
        let names: Vec<_> = imgs.iter().map(|e| e.name.clone()).collect();
        let mut sorted = names.clone();
        sorted.sort();
        assert_eq!(names, sorted);
        assert_eq!(names.len(), 3);
        let _ = fs::remove_dir_all(&root);
    }

    #[test]
    fn move_to_trash_partial_keeps_person() {
        let (root, mut ds) = make_dataset("mv_partial", &[("p1", 3), ("p2", 2)]);
        let res =
            op_move_to_trash(&mut ds, "p1", &["p1_img_1.jpeg".to_string()]).unwrap();
        assert_eq!(res.moved, vec!["p1_img_1.jpeg".to_string()]);
        assert!(res.failed.is_empty());
        assert!(!res.person_dir_removed);
        // Still in cache; 2 images remain; 1 now in trash.
        assert!(ds.person_names.contains(&"p1".to_string()));
        assert_eq!(op_list_images(&ds, "p1").unwrap().len(), 2);
        assert_eq!(op_list_trash(&ds, "p1").unwrap().len(), 1);
        let _ = fs::remove_dir_all(&root);
    }

    #[test]
    fn move_to_trash_last_image_removes_person() {
        let (root, mut ds) = make_dataset("mv_last", &[("p1", 1), ("p2", 2)]);
        let res =
            op_move_to_trash(&mut ds, "p1", &["p1_img_1.jpeg".to_string()]).unwrap();
        assert!(res.person_dir_removed);
        assert!(!ds.person_names.contains(&"p1".to_string()));
        assert!(!ds.images_dir.join("p1").exists());
        let _ = fs::remove_dir_all(&root);
    }

    #[test]
    fn undelete_restores_and_reinserts_person() {
        let (root, mut ds) = make_dataset("undel", &[("p1", 1), ("p3", 1)]);
        // Delete the only image → person folder removed from images/ and cache.
        op_move_to_trash(&mut ds, "p1", &["p1_img_1.jpeg".to_string()]).unwrap();
        assert!(!ds.person_names.contains(&"p1".to_string()));

        // Undelete it → person reappears, sorted back in between (p1 < p3).
        let res = op_undelete(&mut ds, "p1", "p1_img_1.jpeg").unwrap();
        assert!(res.person_restored);
        assert_eq!(ds.person_names, vec!["p1".to_string(), "p3".to_string()]);
        assert_eq!(op_list_images(&ds, "p1").unwrap().len(), 1);
        assert_eq!(op_list_trash(&ds, "p1").unwrap().len(), 0);
        let _ = fs::remove_dir_all(&root);
    }

    #[test]
    fn delete_person_moves_all_to_trash() {
        let (root, mut ds) = make_dataset("del_person", &[("p1", 3), ("p2", 2)]);
        op_delete_person(&mut ds, "p1").unwrap();
        assert!(!ds.person_names.contains(&"p1".to_string()));
        assert!(!ds.images_dir.join("p1").exists());
        // All 3 images recoverable from trash.
        assert_eq!(op_list_trash(&ds, "p1").unwrap().len(), 3);
        let _ = fs::remove_dir_all(&root);
    }

    #[test]
    fn move_to_trash_collision_is_suffixed() {
        let (root, mut ds) = make_dataset("collision", &[("p1", 1)]);
        // Pre-seed trash with a same-named file.
        let tdir = ds.trash_dir.join("p1");
        fs::create_dir_all(&tdir).unwrap();
        fs::write(tdir.join("p1_img_1.jpeg"), b"old").unwrap();

        op_move_to_trash(&mut ds, "p1", &["p1_img_1.jpeg".to_string()]).unwrap();
        // Both the original and the suffixed copy now live in trash.
        let trash = op_list_trash(&ds, "p1").unwrap();
        assert_eq!(trash.len(), 2);
        assert!(trash.iter().any(|e| e.name == "p1_img_1 (1).jpeg"));
        let _ = fs::remove_dir_all(&root);
    }
}
