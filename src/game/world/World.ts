import {
  AmbientLight,
  Box3,
  BoxGeometry,
  Color,
  DirectionalLight,
  Fog,
  Group,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  Scene,
  SphereGeometry,
  Vector3,
} from 'three'
import { WORLD } from '../config'

export interface Orb {
  mesh: Mesh
  baseY: number
  phase: number
  active: boolean
}

export interface World {
  scene: Scene
  colliders: Box3[]
  orbs: Orb[]
  spawn: Vector3
  update: (elapsed: number) => void
  dispose: () => void
}

function makeBox(
  w: number,
  h: number,
  d: number,
  color: number,
  x: number,
  y: number,
  z: number,
): { mesh: Mesh; box: Box3 } {
  const geo = new BoxGeometry(w, h, d)
  const mat = new MeshStandardMaterial({ color, roughness: 0.85, metalness: 0.05 })
  const mesh = new Mesh(geo, mat)
  mesh.position.set(x, y, z)
  mesh.castShadow = true
  mesh.receiveShadow = true
  mesh.updateMatrixWorld(true)
  const box = new Box3().setFromObject(mesh)
  return { mesh, box }
}

export function createWorld(): World {
  const scene = new Scene()
  scene.background = new Color(0x9cc7e8)
  scene.fog = new Fog(0x9cc7e8, 30, 140)

  const ambient = new AmbientLight(0xffffff, 0.7)
  scene.add(ambient)

  const sun = new DirectionalLight(0xfff2d6, 1.4)
  sun.position.set(25, 40, 20)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.camera.near = 0.5
  sun.shadow.camera.far = 160
  const s = 55
  sun.shadow.camera.left = -s
  sun.shadow.camera.right = s
  sun.shadow.camera.top = s
  sun.shadow.camera.bottom = -s
  scene.add(sun)
  scene.add(sun.target)

  const groundGeo = new PlaneGeometry(WORLD.size, WORLD.size)
  const groundMat = new MeshStandardMaterial({ color: 0x5f8a4c, roughness: 1 })
  const ground = new Mesh(groundGeo, groundMat)
  ground.rotation.x = -Math.PI / 2
  ground.receiveShadow = true
  scene.add(ground)

  const gridGeo = new PlaneGeometry(WORLD.size, WORLD.size)
  const gridMat = new MeshStandardMaterial({ color: 0x6f9a5a, roughness: 1, transparent: true, opacity: 0.35 })
  const grid = new Mesh(gridGeo, gridMat)
  grid.rotation.x = -Math.PI / 2
  grid.position.y = 0.01
  grid.receiveShadow = true
  scene.add(grid)

  const colliders: Box3[] = []
  const disposables: Array<{ dispose: () => void }> = [groundGeo, groundMat, gridGeo, gridMat]

  const obstacles: Array<[number, number, number, number, number, number, number]> = [
    [6, 2, 6, 0x8a7a6a, -10, 1, -8],
    [4, 3, 4, 0x7f8a8f, 12, 1.5, -12],
    [8, 1.2, 4, 0x8a7a6a, 0, 0.6, -18],
    [3, 4, 3, 0x9a8a7a, -18, 2, 10],
    [10, 1.5, 3, 0x6f7f72, 18, 0.75, 8],
    [5, 2.5, 5, 0x7a8a7a, 8, 1.25, 18],
    [2, 1, 8, 0x8c7f6d, -6, 0.5, 16],
    [4, 1.5, 10, 0x7d8d7a, 22, 0.75, -2],
    [12, 0.8, 2, 0x968a76, -20, 0.4, -18],
  ]

  for (const [w, h, d, color, x, y, z] of obstacles) {
    const { mesh, box } = makeBox(w, h, d, color, x, y, z)
    scene.add(mesh)
    colliders.push(box)
    disposables.push(mesh.geometry, mesh.material as MeshStandardMaterial)
  }

  const wallMat = new MeshStandardMaterial({ color: 0x7f8f72, roughness: 1 })
  const wallThickness = 1
  const wallHeight = 2.5
  const wallY = wallHeight / 2
  const limit = WORLD.half
  const walls: Array<[number, number, number, number, number, number]> = [
    [WORLD.size + wallThickness * 2, wallHeight, wallThickness, 0, wallY, -limit - wallThickness / 2],
    [WORLD.size + wallThickness * 2, wallHeight, wallThickness, 0, wallY, limit + wallThickness / 2],
    [wallThickness, wallHeight, WORLD.size + wallThickness * 2, -limit - wallThickness / 2, wallY, 0],
    [wallThickness, wallHeight, WORLD.size + wallThickness * 2, limit + wallThickness / 2, wallY, 0],
  ]
  for (const [w, h, d, x, y, z] of walls) {
    const geo = new BoxGeometry(w, h, d)
    const mesh = new Mesh(geo, wallMat)
    mesh.position.set(x, y, z)
    mesh.receiveShadow = true
    mesh.castShadow = true
    mesh.visible = false
    scene.add(mesh)
    mesh.updateMatrixWorld(true)
    colliders.push(new Box3().setFromObject(mesh))
    disposables.push(geo)
  }
  disposables.push(wallMat)

  const orbGroup = new Group()
  scene.add(orbGroup)
  const orbs: Orb[] = []
  const orbGeo = new SphereGeometry(0.45, 20, 20)
  disposables.push(orbGeo)

  const orbPositions: Array<[number, number]> = [
    [-10, -8],
    [12, -12],
    [0, -18],
    [-18, 10],
    [18, 8],
    [8, 18],
    [-6, 16],
    [22, -2],
    [-22, -18],
    [0, 0],
  ]

  for (let i = 0; i < WORLD.orbCount; i += 1) {
    const mat = new MeshStandardMaterial({
      color: 0xffd45a,
      emissive: 0xffa820,
      emissiveIntensity: 1.2,
      roughness: 0.25,
      metalness: 0.2,
    })
    const mesh = new Mesh(orbGeo, mat)
    const [x, z] = orbPositions[i % orbPositions.length]
    const baseY = 1.1
    mesh.position.set(x, baseY, z)
    mesh.castShadow = true
    orbGroup.add(mesh)
    orbs.push({ mesh, baseY, phase: i * 0.7, active: true })
    disposables.push(mat)
  }

  const spawn = new Vector3(0, 0, 28)

  const update = (elapsed: number): void => {
    for (const orb of orbs) {
      if (!orb.active) continue
      orb.mesh.position.y = orb.baseY + Math.sin(elapsed * 2.2 + orb.phase) * 0.18
      orb.mesh.rotation.y += 0.02
    }
  }

  const dispose = (): void => {
    for (const d of disposables) d.dispose()
  }

  return { scene, colliders, orbs, spawn, update, dispose }
}
