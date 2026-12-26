use image::{ImageFormat, ImageReader, Limits};
use std::{
    fs::File,
    io::{Cursor, Read},
    path::Path,
};

pub fn resolve(dir: &Path, path: &str) -> Result<std::path::PathBuf, String> {
    if !Path::new(path)
        .components()
        .all(|c| matches!(c, std::path::Component::Normal(_)))
    {
        return Err("Invalid relative file name".into());
    }
    let full = dir
        .join(path)
        .canonicalize()
        .map_err(|_| "File moved or unavailable")?;
    if !full.starts_with(dir) || !full.is_file() {
        return Err("File unavailable in this folder".into());
    }
    Ok(full)
}

pub fn read(dir: &Path, path: &str, image: bool, detail: bool) -> Result<Vec<u8>, String> {
    let full = resolve(dir, path)?;
    let file = File::open(full).map_err(|e| e.to_string())?;
    let limit = if image {
        10_000_000
    } else if detail {
        32_768
    } else {
        1024
    };
    let mut bytes = Vec::new();
    file.take(limit)
        .read_to_end(&mut bytes)
        .map_err(|e| e.to_string())?;
    if !image {
        return Ok(bytes);
    }
    let mut reader = ImageReader::new(Cursor::new(bytes))
        .with_guessed_format()
        .map_err(|e| e.to_string())?;
    let mut limits = Limits::default();
    limits.max_image_width = Some(10000);
    limits.max_image_height = Some(10000);
    limits.max_alloc = Some(128 * 1024 * 1024);
    reader.limits(limits);
    let source = reader
        .decode()
        .map_err(|_| "Image too large or unreadable")?;
    let (w, h) = if detail { (1600, 1200) } else { (480, 280) };
    let mut out = Cursor::new(Vec::new());
    source
        .thumbnail(w.min(source.width()), h.min(source.height()))
        .write_to(&mut out, ImageFormat::Png)
        .map_err(|e| e.to_string())?;
    Ok(out.into_inner())
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn only_relative_files() {
        let root = std::env::current_dir().unwrap().canonicalize().unwrap();
        assert!(resolve(&root, "src/preview.rs").is_ok());
        assert!(resolve(&root, "src").is_err());
        assert!(resolve(&root, "src/../Cargo.toml").is_err());
        assert!(resolve(&root, root.join("Cargo.toml").to_str().unwrap()).is_err());
    }
    #[test]
    fn bounded_local_reads() {
        let root = std::env::current_dir().unwrap().canonicalize().unwrap();
        assert_eq!(
            read(&root, "src/preview.rs", false, false).unwrap().len(),
            1024
        );
        assert!(read(&root, "..", false, false).is_err());
        assert!(read(&root, "src/preview.rs", true, false).is_err());
    }
    #[test]
    fn scaled_image() {
        let root = std::env::temp_dir().canonicalize().unwrap();
        let name = format!("constellation-test-{}.png", std::process::id());
        image::RgbImage::new(960, 480)
            .save(root.join(&name))
            .unwrap();
        let data = read(&root, &name, true, false).unwrap();
        std::fs::remove_file(root.join(name)).unwrap();
        let img = image::load_from_memory(&data).unwrap();
        assert_eq!((img.width(), img.height()), (480, 240));
    }
}
