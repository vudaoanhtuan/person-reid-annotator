use std::fs;
use std::path::{Path, PathBuf};
use std::time::UNIX_EPOCH;

use crate::error::AppError;
use crate::models::ImageEntry;

/// Case-insensitive allowlist of image extensions we display.
const IMAGE_EXTS: &[&str] = &["jpeg", "jpg", "png", "webp", "bmp", "gif"];

/// Returns true if the path's extension is a recognized image type.
pub fn is_image_file(path: &Path) -> bool {
    match path.extension().and_then(|e| e.to_str()) {
        Some(ext) => {
            let ext = ext.to_ascii_lowercase();
            IMAGE_EXTS.contains(&ext.as_str())
        }
        None => false,
    }
}

/// Lists the immediate subdirectory *names* of `dir`, sorted alphabetically.
/// This reads directory entries only — it never stats or recurses into the
/// children, which keeps it fast even for 100k+ person folders.
pub fn list_subdir_names(dir: &Path) -> Result<Vec<String>, AppError> {
    let mut names: Vec<String> = Vec::new();
    let read = match fs::read_dir(dir) {
        Ok(r) => r,
        // A missing directory is treated as empty (e.g. trash/ before any delete).
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => return Ok(names),
        Err(e) => return Err(e.into()),
    };
    for entry in read {
        let entry = entry?;
        // file_type() avoids a full metadata stat where the OS supports it.
        if entry.file_type().map(|t| t.is_dir()).unwrap_or(false) {
            if let Some(name) = entry.file_name().to_str() {
                if name.starts_with('.') {
                    continue;
                }
                names.push(name.to_string());
            }
        }
    }
    names.sort();
    Ok(names)
}

fn mtime_ms(path: &Path) -> i64 {
    fs::metadata(path)
        .and_then(|m| m.modified())
        .ok()
        .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
        .map(|d| d.as_millis() as i64)
        // Fall back to 0 if the timestamp is unavailable.
        .unwrap_or(0)
}

/// Lists image files inside `dir` as [`ImageEntry`] values (unsorted).
/// Returns an empty vec if the directory does not exist.
pub fn list_image_entries(dir: &Path) -> Result<Vec<ImageEntry>, AppError> {
    let mut entries: Vec<ImageEntry> = Vec::new();
    let read = match fs::read_dir(dir) {
        Ok(r) => r,
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => return Ok(entries),
        Err(e) => return Err(e.into()),
    };
    for entry in read {
        let entry = entry?;
        let path = entry.path();
        if !is_image_file(&path) {
            continue;
        }
        let name = match entry.file_name().to_str() {
            Some(n) => n.to_string(),
            None => continue,
        };
        entries.push(ImageEntry {
            name,
            path: path.to_string_lossy().to_string(),
            mtime_ms: mtime_ms(&path),
        });
    }
    Ok(entries)
}

/// Returns true if `dir` contains at least one image file.
pub fn has_image_files(dir: &Path) -> bool {
    let read = match fs::read_dir(dir) {
        Ok(r) => r,
        Err(_) => return false,
    };
    for entry in read.flatten() {
        if is_image_file(&entry.path()) {
            return true;
        }
    }
    false
}

/// Moves a file from `src` to `dst`, preferring an atomic rename and falling
/// back to copy+remove if the two paths live on different volumes (EXDEV).
pub fn move_file(src: &Path, dst: &Path) -> Result<(), AppError> {
    match fs::rename(src, dst) {
        Ok(()) => Ok(()),
        Err(_) => {
            // Cross-device move (or other rename failure): copy then remove.
            fs::copy(src, dst)?;
            fs::remove_file(src)?;
            Ok(())
        }
    }
}

/// Given a destination directory and a desired file name, returns a path that
/// does not collide with an existing file by appending " (n)" before the
/// extension as needed.
pub fn unique_dest(dir: &Path, file_name: &str) -> PathBuf {
    let candidate = dir.join(file_name);
    if !candidate.exists() {
        return candidate;
    }
    let path = Path::new(file_name);
    let stem = path
        .file_stem()
        .and_then(|s| s.to_str())
        .unwrap_or(file_name);
    let ext = path.extension().and_then(|e| e.to_str());
    let mut n = 1;
    loop {
        let name = match ext {
            Some(ext) => format!("{stem} ({n}).{ext}"),
            None => format!("{stem} ({n})"),
        };
        let candidate = dir.join(&name);
        if !candidate.exists() {
            return candidate;
        }
        n += 1;
    }
}

/// Removes `dir` if it exists and contains no image files. Returns whether it
/// was removed. Uses `remove_dir_all` to also clear stray non-image files
/// (e.g. `.DS_Store`) that would otherwise block `remove_dir`.
pub fn remove_dir_if_no_images(dir: &Path) -> Result<bool, AppError> {
    if !dir.exists() {
        return Ok(false);
    }
    if has_image_files(dir) {
        return Ok(false);
    }
    fs::remove_dir_all(dir)?;
    Ok(true)
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::env;

    fn temp_dir(tag: &str) -> PathBuf {
        let dir = env::temp_dir().join(format!("reid_test_{tag}_{}", std::process::id()));
        let _ = fs::remove_dir_all(&dir);
        fs::create_dir_all(&dir).unwrap();
        dir
    }

    fn touch(path: &Path) {
        if let Some(parent) = path.parent() {
            fs::create_dir_all(parent).unwrap();
        }
        fs::write(path, b"x").unwrap();
    }

    #[test]
    fn is_image_file_is_case_insensitive() {
        assert!(is_image_file(Path::new("a.JPEG")));
        assert!(is_image_file(Path::new("a.png")));
        assert!(!is_image_file(Path::new("a.txt")));
        assert!(!is_image_file(Path::new("noext")));
    }

    #[test]
    fn list_subdir_names_sorts_and_skips_hidden() {
        let root = temp_dir("subdirs");
        fs::create_dir_all(root.join("b")).unwrap();
        fs::create_dir_all(root.join("a")).unwrap();
        fs::create_dir_all(root.join(".hidden")).unwrap();
        touch(&root.join("file.txt"));
        let names = list_subdir_names(&root).unwrap();
        assert_eq!(names, vec!["a".to_string(), "b".to_string()]);
        let _ = fs::remove_dir_all(&root);
    }

    #[test]
    fn list_subdir_names_missing_dir_is_empty() {
        let names = list_subdir_names(Path::new("/nonexistent/xyz/123")).unwrap();
        assert!(names.is_empty());
    }

    #[test]
    fn unique_dest_appends_suffix_on_collision() {
        let root = temp_dir("unique");
        touch(&root.join("img.jpeg"));
        let dest = unique_dest(&root, "img.jpeg");
        assert_eq!(dest.file_name().unwrap().to_str().unwrap(), "img (1).jpeg");
        touch(&dest);
        let dest2 = unique_dest(&root, "img.jpeg");
        assert_eq!(dest2.file_name().unwrap().to_str().unwrap(), "img (2).jpeg");
        let _ = fs::remove_dir_all(&root);
    }

    #[test]
    fn move_file_relocates() {
        let root = temp_dir("move");
        let src = root.join("src/a.jpeg");
        touch(&src);
        let dst = root.join("dst/a.jpeg");
        fs::create_dir_all(dst.parent().unwrap()).unwrap();
        move_file(&src, &dst).unwrap();
        assert!(!src.exists());
        assert!(dst.exists());
        let _ = fs::remove_dir_all(&root);
    }

    #[test]
    fn remove_dir_if_no_images_respects_remaining_images() {
        let root = temp_dir("cleanup");
        let pdir = root.join("person");
        touch(&pdir.join("keep.jpeg"));
        assert!(!remove_dir_if_no_images(&pdir).unwrap());
        assert!(pdir.exists());

        fs::remove_file(pdir.join("keep.jpeg")).unwrap();
        // Leave a stray non-image file; cleanup should still remove the dir.
        touch(&pdir.join(".DS_Store"));
        assert!(remove_dir_if_no_images(&pdir).unwrap());
        assert!(!pdir.exists());
        let _ = fs::remove_dir_all(&root);
    }

    #[test]
    fn list_image_entries_filters_non_images() {
        let root = temp_dir("entries");
        touch(&root.join("a.jpeg"));
        touch(&root.join("b.png"));
        touch(&root.join("notes.txt"));
        let mut entries = list_image_entries(&root).unwrap();
        entries.sort_by(|a, b| a.name.cmp(&b.name));
        let names: Vec<_> = entries.iter().map(|e| e.name.clone()).collect();
        assert_eq!(names, vec!["a.jpeg".to_string(), "b.png".to_string()]);
        let _ = fs::remove_dir_all(&root);
    }
}
