use std::f32::consts::{PI, TAU};
const RADIUS: f32 = 540.;
const CAPACITY: usize = 12;
fn wrap(angle: f32) -> f32 {
    (angle + PI).rem_euclid(TAU) - PI
}
fn position(i: usize, n: usize) -> (f32, f32) {
    let a = TAU * i as f32 / n as f32;
    (RADIUS * a.sin(), RADIUS * a.cos())
}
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
        let (sin, cos) = self.yaw.sin_cos();
        let stride = dt * 300. / right.hypot(forward).max(1.);
        self.x += (forward * sin + right * cos) * stride;
        self.z += (forward * cos - right * sin) * stride;
        let scale = (self.x.hypot(self.z) / (RADIUS - 60.)).max(1.);
        self.x /= scale;
        self.z /= scale;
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
// Camera, turtle transform, then bearing, distance and world position per item.
thread_local! {
    static WORLD:RefCell<Scene>=RefCell::new(Scene::default());
    static FRAME:RefCell<[f32;8+4*CAPACITY]>=const {RefCell::new([0.;8+4*CAPACITY])};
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
pub extern "C" fn look(angle: f32) {
    WORLD.with_borrow_mut(|s| s.yaw = wrap(s.yaw + angle))
}
#[no_mangle]
pub extern "C" fn focus(index: usize, count: usize) {
    if index < count && count <= CAPACITY {
        let (x, z) = position(index, count);
        WORLD.with_borrow_mut(|s| s.yaw = (x - s.x).atan2(z - s.z))
    }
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
    turn: f32,
) -> *const f32 {
    WORLD.with_borrow_mut(|s| {
        FRAME.with_borrow_mut(|out| {
            let dt = dt.clamp(0., 0.05);
            s.yaw = wrap(s.yaw + turn * dt * 1.9);
            s.step(dt, right, forward, jump != 0);
            out[..8]
                .copy_from_slice(&[s.x, s.y, s.z, s.yaw, s.turtle, s.depth, s.facing, s.stride]);
            let n = count.min(CAPACITY);
            for i in 0..n {
                let (x, z) = position(i, n);
                let (dx, dz) = (x - s.x, z - s.z);
                let start = 8 + 4 * i;
                out[start..start + 4].copy_from_slice(&[
                    wrap(dx.atan2(dz) - s.yaw),
                    dx.hypot(dz),
                    x,
                    z,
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
        assert_eq!(s.y, 0.);
        assert!((s.x - s.z).abs() < 0.01);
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
    fn walk_to_every_card() {
        for i in 0..CAPACITY {
            home();
            focus(i, CAPACITY);
            for _ in 0..40 {
                frame(0.05, 0., 1., 0, CAPACITY, 0.);
            }
            FRAME.with_borrow(|a| {
                assert!((a[9 + i * 4] - 60.).abs() < 0.1);
                assert!(a[8 + i * 4].abs() < 0.001);
            })
        }
    }
    #[test]
    fn can_turn_full_circle() {
        home();
        look(2. * TAU + PI / 2.);
        frame(0., 0., 0., 0, 4, 0.);
        FRAME.with_borrow(|a| assert!(a[12].abs() < 0.001))
    }
}
