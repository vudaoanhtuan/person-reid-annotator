mod commands;
mod error;
mod fs_util;
mod models;
mod state;

use tauri::menu::{MenuBuilder, MenuItemBuilder, SubmenuBuilder};
use tauri::{Emitter, Manager};

use state::AppState;

/// Builds the native menu bar with a File submenu (Open / Close Dataset) and
/// wires clicks to events the frontend listens for.
fn build_and_set_menu(app: &tauri::App) -> tauri::Result<()> {
    let handle = app.handle();

    let open_item = MenuItemBuilder::new("Open Dataset…")
        .id("open_dataset")
        .accelerator("CmdOrCtrl+O")
        .build(handle)?;
    let close_item = MenuItemBuilder::new("Close Dataset")
        .id("close_dataset")
        .build(handle)?;

    let file_menu = SubmenuBuilder::new(handle, "File")
        .item(&open_item)
        .separator()
        .item(&close_item)
        .build()?;

    // Include the standard application + edit menus so default shortcuts
    // (copy/paste, quit) keep working alongside our File menu. set_menu fully
    // replaces the default macOS menu, so these must be built explicitly.
    let app_menu = SubmenuBuilder::new(handle, "Person ReID Annotator")
        .about(None)
        .separator()
        .hide()
        .hide_others()
        .show_all()
        .separator()
        .quit()
        .build()?;

    let edit_menu = SubmenuBuilder::new(handle, "Edit")
        .undo()
        .redo()
        .separator()
        .cut()
        .copy()
        .paste()
        .select_all()
        .build()?;

    // View menu mirrors the Cmd+B / Cmd+Alt+B sidebar toggle shortcuts.
    let toggle_left_item = MenuItemBuilder::new("Show/Hide Persons Sidebar")
        .id("toggle_left_sidebar")
        .accelerator("CmdOrCtrl+B")
        .build(handle)?;
    let toggle_right_item = MenuItemBuilder::new("Show/Hide Trash Sidebar")
        .id("toggle_right_sidebar")
        .accelerator("CmdOrCtrl+Alt+B")
        .build(handle)?;

    // Image-cell zoom (per-session): grow/shrink the workspace grid cells.
    let increase_cell_item = MenuItemBuilder::new("Increase Image Size")
        .id("increase_cell_size")
        .accelerator("CmdOrCtrl+Equal")
        .build(handle)?;
    let decrease_cell_item = MenuItemBuilder::new("Decrease Image Size")
        .id("decrease_cell_size")
        .accelerator("CmdOrCtrl+Minus")
        .build(handle)?;
    let reset_cell_item = MenuItemBuilder::new("Reset Image Size")
        .id("reset_cell_size")
        .accelerator("CmdOrCtrl+0")
        .build(handle)?;

    let view_menu = SubmenuBuilder::new(handle, "View")
        .item(&toggle_left_item)
        .item(&toggle_right_item)
        .separator()
        .item(&increase_cell_item)
        .item(&decrease_cell_item)
        .item(&reset_cell_item)
        .build()?;

    let menu = MenuBuilder::new(handle)
        .item(&app_menu)
        .item(&file_menu)
        .item(&edit_menu)
        .item(&view_menu)
        .build()?;
    app.set_menu(menu)?;

    app.on_menu_event(move |app, event| match event.id().as_ref() {
        "open_dataset" => {
            let _ = app.emit("menu://open-dataset", ());
        }
        "close_dataset" => {
            let _ = app.emit("menu://close-dataset", ());
        }
        "toggle_left_sidebar" => {
            let _ = app.emit("menu://toggle-left", ());
        }
        "toggle_right_sidebar" => {
            let _ = app.emit("menu://toggle-right", ());
        }
        "increase_cell_size" => {
            let _ = app.emit("menu://increase-cell", ());
        }
        "decrease_cell_size" => {
            let _ = app.emit("menu://decrease-cell", ());
        }
        "reset_cell_size" => {
            let _ = app.emit("menu://reset-cell", ());
        }
        _ => {}
    });

    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .manage(AppState::default())
        .setup(|app| {
            build_and_set_menu(app)?;

            // Open the window filling the current screen's usable work area
            // (respecting the macOS menu bar / dock), regardless of the
            // configured default size.
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.maximize();
            }

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::open_dataset,
            commands::close_dataset,
            commands::list_persons,
            commands::list_images,
            commands::list_trash,
            commands::move_to_trash,
            commands::undelete,
            commands::delete_person,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
