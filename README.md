# File Constellation

A desktop app (Rust + Tauri) that shows a folder or note vault as a glowing 3D graph.
Files are read locally and sent nowhere.

## Download
Get the installer for your system from this repo's **Releases** page.
The builds are not signed by a paid certificate, so Windows and macOS will warn you on first launch.

## Publish a release
    git tag v0.1.0
    git push origin v0.1.0
GitHub Actions builds Windows, macOS and Linux installers into a draft release. Review it and publish.

## Run from source
Install Rust, Node.js and the [Tauri prerequisites](https://tauri.app/start/prerequisites/), then:

    npm install
    npm run tauri dev
