use crate::{preview, Root};
use std::path::Path;
use tauri::State;

#[derive(serde::Deserialize)]
#[serde(rename_all = "lowercase")]
pub(crate) enum Action {
    Open,
    Code,
    Reveal,
}

#[tauri::command]
pub(crate) async fn file_action(
    root: State<'_, Root>,
    path: String,
    action: Action,
) -> Result<(), String> {
    let dir = root
        .0
        .lock()
        .unwrap()
        .clone()
        .ok_or("Choose a folder first")?;
    tauri::async_runtime::spawn_blocking(move || {
        let full = preview::resolve(&dir, &path)?;
        let file = dunce::simplified(&full);
        match action {
            Action::Reveal => tauri_plugin_opener::reveal_item_in_dir(file)
                .or_else(|_| tauri_plugin_opener::open_path(file.parent().unwrap(), None::<&str>))
                .map_err(|_| "Could not show the containing folder".to_string()),
            Action::Code => code(file),
            Action::Open => {
                // Opening a launcher via its desktop association can execute it.
                let ext = file
                    .extension()
                    .unwrap_or_default()
                    .to_string_lossy()
                    .to_ascii_lowercase();
                if matches!(
                    ext.as_str(),
                    "exe"
                        | "msi"
                        | "com"
                        | "scr"
                        | "lnk"
                        | "url"
                        | "bat"
                        | "cmd"
                        | "ps1"
                        | "vbs"
                        | "wsf"
                        | "hta"
                        | "desktop"
                        | "appimage"
                        | "command"
                        | "sh"
                        | "jar"
                        | "js"
                        | "jse"
                ) {
                    return Err("Use VS Code or reveal this file to open it manually.".into());
                }
                #[cfg(unix)]
                {
                    use std::os::unix::fs::PermissionsExt;
                    if file
                        .metadata()
                        .map_err(|e| e.to_string())?
                        .permissions()
                        .mode()
                        & 0o111
                        != 0
                    {
                        return Err("Reveal executable files to open them manually.".into());
                    }
                }
                tauri_plugin_opener::open_path(file, None::<&str>)
                    .map_err(|_| "Could not open this file with the default application".into())
            }
        }
    })
    .await
    .map_err(|e| e.to_string())?
}

fn code(file: &Path) -> Result<(), String> {
    #[cfg(windows)]
    let mut command = {
        let exe = [
            ("LOCALAPPDATA", "Programs/Microsoft VS Code/Code.exe"),
            ("ProgramFiles", "Microsoft VS Code/Code.exe"),
            ("ProgramFiles(x86)", "Microsoft VS Code/Code.exe"),
        ]
        .into_iter()
        .filter_map(|(key, suffix)| std::env::var_os(key).map(|p| Path::new(&p).join(suffix)))
        .find(|path| path.is_file())
        .ok_or("VS Code was not found in its standard install locations.")?;
        std::process::Command::new(exe)
    };
    #[cfg(target_os = "macos")]
    let mut command = {
        let mut cmd = std::process::Command::new("/usr/bin/open");
        cmd.args(["-a", "Visual Studio Code"]);
        cmd
    };
    #[cfg(not(any(windows, target_os = "macos")))]
    let mut command = std::process::Command::new("code");
    // The Windows GUI process may live until the user quits the editor.
    #[cfg(windows)]
    {
        command
            .arg(file)
            .spawn()
            .map_err(|_| "Could not launch VS Code.")?;
        Ok(())
    }
    #[cfg(not(windows))]
    {
        let status = command
            .arg(file)
            .status()
            .map_err(|_| "Could not start VS Code. Check that it is installed.")?;
        if status.success() {
            Ok(())
        } else {
            Err("VS Code could not open this file.".into())
        }
    }
}
