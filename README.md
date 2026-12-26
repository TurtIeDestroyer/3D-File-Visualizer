# File Constellation

Browse a local folder as a 360° ring of file previews. Start with the demo or choose a folder. The app scans up to 4,000 visible files, skips hidden names and symlinks, and generates previews locally. Opening a file in another app hands that file to the selected application.

## Exploring a folder

- Read snippets and see image thumbnails directly on the cards. Select a file for a larger preview, then press Escape to close it.
- Click a folder or walk toward it to enter. In a single-row folder, click a faded parent card to preview a file or enter a sibling folder. Multi-row folders hide the parent ring. Lines connect each visible item to its folder. Click the back arrow or press Backspace to go up. Use ↑ or ↓ to move between rows in folders with more than 12 items. Click a faded file name to bring its row into focus. Page Down advances and Page Up returns.
- Walk with WASD. In single-row folders, ↑ and ↓ also move forward and back. Turn with Q/E, the left and right arrows or a drag. Click a colored dot on the map to face an item. Scroll to zoom, press Space to jump and R to reset.
- Press F11 to toggle fullscreen. The atmosphere menu includes Twilight, Aurora, Sunrise, Deep space, Naples Bay, Roman Moon, Crimson Fate and Dust Trail. Choose **Shuffle arenas** to switch between the four battle scenes each round. Your choice is saved on this device.
- Click **Search this folder** or press Ctrl+F, Cmd+F or / to browse all rows of the current folder. Type part of a name, use the arrows to highlight a result and press Enter to select it. Escape dismisses the search.
- In a local file preview, open the file in its default application or VS Code, or reveal it in Explorer, Finder or your file manager. If selection is unavailable, the containing folder opens. VS Code must be installed in a standard location on Windows or available as `code` on Linux. For executables and some scripts, use the file manager instead of the default-app button.
- Use the speaker button to mute soft taps and row sounds. The app remembers your preference locally.
- Toggle FX to switch off the background battle, drifting particles and shooting stars. The turtle carries a sleeping cat across the landscape.

Rust generates thumbnails for PNG, JPEG, GIF (first frame) and WebP files. Image reads stop at 10 MB and decoding has size limits. Text and source previews read up to 1 KiB on a card or 32 KiB in the detail view. Other file types show their extension and size.

## Background fights

Use the crossed swords menu to pick **Johnny vs Valentine**, **Giorno vs Diavolo**, **Alternate fights** or **No fight**. The app remembers your choice. Alternate fights switches after each round. No fight keeps the cat, turtle and sky effects. FX pauses both fights and atmospheric effects. On systems with reduced motion enabled, turn FX on to start.

### Johnny Joestar vs Funny Valentine

Try **Dust Trail** for a sunset over the mesas. Each round draws four different exchanges from eleven possibilities before the Love Train finale. Johnny can fire tracking nails, travel through a spinning hole and ride Slow Dancer. Valentine can switch dimensions under his flag, call in alternate selves and send D4C to intercept Tusk.

Four shuffled endings explore what happens if Valentine ambushes Johnny, D4C interrupts the gallop, Johnny completes the horseback Golden Spin or a kick from Slow Dancer transfers the rotation. These are fan-made variations with original dialogue.

### Giorno vs Diavolo

Giorno and Doppio face off behind the turtle. Each round draws three different exchanges. Watch for a tree escape, a stone that turns into a scorpion, a tracking snake, a frog that reflects attacks, healing, a life shot, an Epitaph dodge or a call to the Boss. Speech bubbles mix familiar battle cries with original banter.

In longer rounds Doppio transforms into Diavolo and fights two more exchanges. King Crimson lands a blow while time is erased. If Giorno wins, the strike unwinds through a trail of Diavolo echoes. The four endings play in shuffled order, each with a victory animation. The fight stays behind the file controls and starts disabled when the system requests reduced motion.

You can choose **Custom sprites…** from the atmosphere menu to substitute a compatible 1038 × 1232 green-screen sprite sheet on this device. Choose **Restore built-in sprites** to remove the override.

[Mattfv](https://www.deviantart.com/mattfv/art/Giorno-and-Diavolo-edits-836658837)

The fighter atlases in `src/fighters.png`, `src/johnny.png` and `src/valentine.png` contain third-party character sprites adapted from supplied sheets. The Mattfv credit above applies to the Giorno and Diavolo edits. The project's MIT license covers the code and does not grant rights to the characters or sprites.

## Download
Get the installer for your system from this repo's **Releases** page.
The builds are not signed by a paid certificate, so Windows and macOS will warn you on first launch.

## Publish a release

Push a new version tag such as `v0.1.8`. GitHub Actions creates a published release or uses the existing one, builds the tagged source with the version from the tag, and uploads Windows, macOS and Linux installers. To rebuild an existing release, select **Actions → Release → Run workflow** on main and enter its tag.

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
