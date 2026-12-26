#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod desktop;
mod preview;
use serde::Serialize;
use std::{path::PathBuf, sync::Mutex};
use tauri::{ipc::Response, AppHandle, State};
use tauri_plugin_dialog::DialogExt;
use walkdir::{DirEntry, WalkDir};

const MAX_FILES: usize = 4000;

#[derive(Default)]
struct Root(Mutex<Option<PathBuf>>);

#[derive(Serialize)]
struct Item {
    rel: String,
    size: u64,
}

#[derive(Serialize)]
struct Scan {
    name: String,
    files: Vec<Item>,
    truncated: bool,
}

fn visible(e: &DirEntry) -> bool {
    e.depth() == 0 || !e.file_name().to_string_lossy().starts_with('.')
}

#[tauri::command]
async fn pick_folder(app: AppHandle, root: State<'_, Root>) -> Result<Option<Scan>, String> {
    let Some(picked) = app.dialog().file().blocking_pick_folder() else {
        return Ok(None);
    };
    let dir = picked
        .into_path()
        .map_err(|e| e.to_string())?
        .canonicalize()
        .map_err(|e| e.to_string())?;

    let mut files = Vec::new();
    let mut truncated = false;
    let walker = WalkDir::new(&dir).into_iter().filter_entry(visible);
    for entry in walker
        .filter_map(Result::ok)
        .filter(|e| e.file_type().is_file())
    {
        if files.len() == MAX_FILES {
            truncated = true;
            break;
        }
        let Ok(rel) = entry.path().strip_prefix(&dir) else {
            continue;
        };
        files.push(Item {
            rel: rel.to_string_lossy().replace('\\', "/"),
            size: entry.metadata().map(|m| m.len()).unwrap_or(0),
        });
    }

    let name = dir
        .file_name()
        .map(|n| n.to_string_lossy().into_owned())
        .unwrap_or_else(|| "Folder".into());
    *root.0.lock().unwrap() = Some(dir);
    Ok(Some(Scan {
        name,
        files,
        truncated,
    }))
}

#[tauri::command]
async fn read_preview(
    path: String,
    image: bool,
    detail: bool,
    root: State<'_, Root>,
) -> Result<Response, String> {
    let dir = root
        .0
        .lock()
        .unwrap()
        .clone()
        .ok_or("Choose a folder first")?;
    tauri::async_runtime::spawn_blocking(move || {
        preview::read(&dir, &path, image, detail).map(Response::new)
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
fn fullscreen(window: tauri::WebviewWindow, enabled: bool) -> Result<(), String> {
    window.set_fullscreen(enabled).map_err(|e| e.to_string())
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .manage(Root::default())
        .invoke_handler(tauri::generate_handler![
            pick_folder,
            read_preview,
            desktop::file_action,
            fullscreen
        ])
        .run(tauri::generate_context!())
        .expect("failed to start File Constellation");
}
