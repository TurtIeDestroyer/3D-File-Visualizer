# File Constellation

Browse a local folder as a 360° ring of file previews. Start with the demo or choose a folder. The app scans up to 4,000 visible files, skips hidden names and symlinks, and generates previews locally. Opening a file in another app hands that file to the selected application.

## Exploring a folder

- Read snippets and see image thumbnails directly on the cards. Select a file for a larger preview, then press Escape to close it.
- Click a folder or walk toward it to enter. The previous ring fades behind the new one. Lines connect each visible item to its folder. Click the back arrow or press Backspace to go up. Use ↑ or ↓ to move between rows in folders with more than 12 items. Click a faded file name to bring its row into focus. Page Down advances and Page Up returns.
- Walk with WASD. In single-row folders, ↑ and ↓ also move forward and back. Turn with Q/E, the left and right arrows or a drag. Click a colored dot on the map to face an item. Scroll to zoom, press Space to jump and R to reset.
- Press F11 to toggle fullscreen. Choose Twilight, Aurora, Sunrise or Deep space in the atmosphere menu. Your choice is saved on this device.
- Click **Search this folder** or press Ctrl+F, Cmd+F or / to browse all rows of the current folder. Type part of a name, use the arrows to highlight a result and press Enter to select it. Escape dismisses the search.
- In a local file preview, open the file in its default application or VS Code, or reveal it in Explorer, Finder or your file manager. If selection is unavailable, the containing folder opens. VS Code must be installed in a standard location on Windows or available as `code` on Linux. For executables and some scripts, use the file manager instead of the default-app button.
- Use the speaker button to mute soft taps and row sounds. The app remembers your preference locally.
- Toggle FX to switch off drifting particles and shooting stars. The turtle carries a sleeping cat across the landscape.

Rust generates thumbnails for PNG, JPEG, GIF (first frame) and WebP files. Image reads stop at 10 MB and decoding has size limits. Text and source previews read up to 1 KiB on a card or 32 KiB in the detail view. Other file types show their extension and size.

## Download
Get the installer for your system from this repo's **Releases** page.
The builds are not signed by a paid certificate, so Windows and macOS will warn you on first launch.

## Publish a release

Push a new version tag such as `v0.1.3`. GitHub Actions creates a published release or uses the existing one, builds the tagged source with the version from the tag, and uploads Windows, macOS and Linux installers. To rebuild an existing release, select **Actions → Release → Run workflow** on main and enter its tag.

## Run from source
Install current stable Rust with rustup, Node.js and the [Tauri prerequisites](https://tauri.app/start/prerequisites/), then:

    npm install
    npm run tauri dev

The dev and build hooks run `npm run scene`, which installs the Rust WebAssembly target if needed and compiles `scene/lib.rs`. This module handles camera movement, jumps, card placement and the turtle path. The Tauri backend handles local file access and image processing. The webview draws the scene with CSS 3D and Canvas.

## Tests

From the repository root, run these commands to check the scene and native previews. On Windows run the generated .exe in place of ./scene-tests.

    rustc --edition 2021 --test scene/lib.rs -o scene-tests
    ./scene-tests
    npm run scene
    cargo test --manifest-path src-tauri/Cargo.toml
