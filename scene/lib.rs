// The scene runs locally in the webview. All coordinates use a 1200 x 800 stage.
use std::cell::RefCell;
#[derive(Default)]
struct Scene {
    x: f32,
    z: f32,
    y: f32,
    speed: f32,
    yaw: f32,
    turtle: f32,
    destination: f32,
    depth: f32,
    target_depth: f32,
    facing: f32,
    stride: f32,
    seed: u32,
}
impl Scene {
    fn random(&mut self) -> f32 {
        self.seed = self.seed.wrapping_mul(1664525).wrapping_add(1013904223);
        (self.seed >> 8) as f32 / 16777216.
    }
    fn turn(&mut self) {
        self.facing = if self.turtle > 0. { -1. } else { 1. };
        self.destination = self.facing * (260. + self.random() * 280.);
        self.target_depth = self.random() * 46.;
    }
    fn home(&mut self) {
        self.x = 0.;
        self.z = 0.;
        self.yaw = 0.;
        self.y = 0.;
        self.speed = 0.;
    }
    fn step(&mut self, dt: f32, right: f32, forward: f32, jump: bool) {
        self.x = (self.x + right * dt * 360.).clamp(-450., 450.);
        self.z = (self.z + forward * dt * 380.).clamp(-500., 460.);
        if jump && self.y == 0. {
            self.speed = 640.;
        }
        self.speed -= 1550. * dt;
        self.y = (self.y + self.speed * dt).max(0.);
        if self.y == 0. {
            self.speed = 0.;
        }

        let remaining = (self.destination - self.turtle).abs();
        if remaining < 1. {
            self.turn();
            return;
        }
        let distance = (dt * 85.).min(remaining);
        self.turtle += self.facing * distance;
        self.depth += (self.target_depth - self.depth) * distance / remaining;
        self.stride += distance * 0.095;
    }
}
// Camera, turtle transform, then x/y/z and rotation for each preview.
thread_local! {
    static WORLD:RefCell<Scene>=RefCell::new(Scene::default());
    static FRAME:RefCell<[f32;40]>=const {RefCell::new([0.;40])};
}
#[no_mangle]
pub extern "C" fn init(seed: u32) {
    WORLD.with_borrow_mut(|s| {
        s.seed = seed;
        s.turtle = -320.;
        s.turn()
    });
}
#[no_mangle]
pub extern "C" fn move_by(dx: f32, dz: f32, angle: f32) {
    WORLD.with_borrow_mut(|s| {
        s.x = (s.x + dx).clamp(-450., 450.);
        s.z = (s.z + dz).clamp(-500., 460.);
        s.yaw = (s.yaw + angle).clamp(-24., 24.);
    })
}
#[no_mangle]
pub extern "C" fn home() {
    WORLD.with_borrow_mut(Scene::home)
}
#[no_mangle]
pub extern "C" fn frame(
    dt: f32,
    right: f32,
    forward: f32,
    jump: u32,
    count: usize,
    cols: usize,
) -> *const f32 {
    WORLD.with_borrow_mut(|s| {
        FRAME.with_borrow_mut(|out| {
            s.step(dt.clamp(0., 0.05), right, forward, jump != 0);
            out[..8]
                .copy_from_slice(&[s.x, s.y, s.z, s.yaw, s.turtle, s.depth, s.facing, s.stride]);
            let n = count.min(8);
            let width = cols.clamp(1, 4);
            let rows = n.div_ceil(width);
            for i in 0..n {
                let row = i / width;
                let len = width.min(n - row * width);
                let col = (i % width) as f32 - (len - 1) as f32 * 0.5;
                let y = (row as f32 - (rows - 1) as f32 * 0.5) * 212.;
                let start = 8 + 4 * i;
                out[start..start + 4].copy_from_slice(&[
                    col * 250.,
                    y,
                    32. * col * col,
                    -col * 10.,
                ]);
            }
            out.as_ptr()
        })
    })
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn jump_lands() {
        let mut s = Scene::default();
        for i in 0..80 {
            s.step(0.016, 1., 1., i == 0);
            if i == 20 {
                assert!(s.y > 100.)
            }
        }
        assert_eq!((s.x, s.y, s.z), (450., 0., 460.));
    }
    #[test]
    fn turtle_turns() {
        let mut s = Scene::default();
        s.turn();
        for _ in 0..500 {
            s.step(0.016, 0., 0., false)
        }
        assert_eq!(s.facing, -1.);
        assert!(s.destination < 0.);
    }
    #[test]
    fn center_last_row() {
        frame(0., 0., 0., 0, 5, 4);
        FRAME.with_borrow(|a| assert_eq!(a[24], 0.));
    }
}
