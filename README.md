# File Constellation

Browse a local folder as a curved wall of file previews. Start with the demo or choose a folder. The app scans up to 4,000 visible files, skips hidden names and symlinks, and keeps file contents on your computer.

## Exploring a folder

- Read snippets and see image thumbnails directly on the cards. Select a file for a larger preview, then press Escape to close it.
- Select a folder to enter it. Click the back arrow or press Backspace to go up. Page Up and Page Down switch pages.
- Move with WASD or the arrow keys. Drag left or right to turn, scroll to zoom, press Space to jump and R to reset.
- Toggle FX to switch off drifting particles and shooting stars. The turtle walks independently across the landscape.

Rust generates thumbnails for PNG, JPEG, GIF (first frame) and WebP files. Image reads stop at 10 MB and decoding has size limits. Text and source previews read up to 1 KiB on a card or 32 KiB in the detail view. Other file types show their extension and size.

## Download
Get the installer for your system from this repo's **Releases** page.
The builds are not signed by a paid certificate, so Windows and macOS will warn you on first launch.

## Publish a release

Push a new version tag such as `v0.1.2`. GitHub Actions creates a published release or uses the existing one, builds the tagged source with the version from the tag, and uploads Windows, macOS and Linux installers. To rebuild an existing release, select **Actions → Release → Run workflow** on main and enter its tag.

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
