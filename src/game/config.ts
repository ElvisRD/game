export const PLAYER = {
  radius: 0.45,
  height: 1.6,
  speed: 7,
  turnSpeed: 10,
  gravity: 24,
  jumpSpeed: 8.5,
} as const

export const CAMERA = {
  fov: 60,
  near: 0.1,
  far: 300,
  distance: 8,
  height: 3.2,
  lookHeight: 1.2,
  smooth: 10,
  collisionPadding: 0.3,
} as const

export const WORLD = {
  size: 80,
  half: 40,
  orbCount: 10,
} as const
