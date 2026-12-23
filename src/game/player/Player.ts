import { Box3, BoxGeometry, CapsuleGeometry, Group, Mesh, MeshStandardMaterial, PerspectiveCamera, Raycaster, Vector3 } from 'three'
import { CAMERA, PLAYER } from '../config'
import type { Input } from '../core/Input'
import type { World } from '../world/World'

export interface Player {
  camera: PerspectiveCamera
  update: (delta: number) => void
  resize: (width: number, height: number) => void
  position: Vector3
  score: number
  won: boolean
  dispose: () => void
}

function clampToWorld(v: Vector3, half: number): void {
  v.x = Math.max(-half + 1, Math.min(half - 1, v.x))
  v.z = Math.max(-half + 1, Math.min(half - 1, v.z))
}

function collides(position: Vector3, colliders: Box3[]): boolean {
  const box = new Box3(
    new Vector3(position.x - PLAYER.radius, position.y, position.z - PLAYER.radius),
    new Vector3(position.x + PLAYER.radius, position.y + PLAYER.height, position.z + PLAYER.radius),
  )
  for (const c of colliders) {
    if (box.intersectsBox(c)) return true
  }
  return false
}

export function createPlayer(input: Input, world: World): Player {
  const camera = new PerspectiveCamera(CAMERA.fov, window.innerWidth / window.innerHeight, CAMERA.near, CAMERA.far)

  const group = new Group()
  group.position.copy(world.spawn)
  world.scene.add(group)

  const bodyGeo = new CapsuleGeometry(0.45, 0.8, 6, 12)
  const bodyMat = new MeshStandardMaterial({ color: 0x3f7ad9, roughness: 0.45, metalness: 0.1 })
  const body = new Mesh(bodyGeo, bodyMat)
  body.position.y = 0.85
  body.castShadow = true
  body.receiveShadow = true
  group.add(body)

  const noseGeo = new BoxGeometry(0.18, 0.18, 0.5)
  const noseMat = new MeshStandardMaterial({ color: 0xf2f2f2, roughness: 0.6 })
  const nose = new Mesh(noseGeo, noseMat)
  nose.position.set(0, 1.0, -0.45)
  nose.castShadow = true
  group.add(nose)

  // simple ground marker shadow fake not needed; real shadows on.
  const worldUp = new Vector3(0, 1, 0)
  const forward = new Vector3()
  const right = new Vector3()
  const move = new Vector3()
  const desiredCam = new Vector3()
  const lookTarget = new Vector3()
  const raycaster = new Raycaster()
  const camDir = new Vector3()

  let yaw = Math.PI
  let pitch = 0.28
  let velocityY = 0
  let grounded = true
  let score = 0
  let won = false
  let prevJump = false

  const totalOrbs = world.orbs.length

  // place camera initially
  const syncCamera = (dt: number, snap: boolean): void => {
    const look = input.consumeLook(0.0022, -0.2, 1.0)
    yaw = look.yaw
    pitch = look.pitch

    lookTarget.set(group.position.x, group.position.y + CAMERA.lookHeight, group.position.z)
    const horizontal = Math.cos(pitch) * CAMERA.distance
    const vertical = Math.sin(pitch) * CAMERA.distance
    desiredCam.set(
      lookTarget.x + Math.sin(yaw) * horizontal,
      lookTarget.y + vertical + (CAMERA.height - CAMERA.lookHeight),
      lookTarget.z + Math.cos(yaw) * horizontal,
    )

    camDir.subVectors(desiredCam, lookTarget)
    const dist = camDir.length()
    if (dist > 0.001) {
      camDir.multiplyScalar(1 / dist)
      raycaster.set(lookTarget, camDir)
      raycaster.far = dist
      const hits = raycaster.intersectObjects(world.scene.children, true)
      let limit = dist
      for (const hit of hits) {
        if (hit.object === body || hit.object === nose) continue
        const obj = hit.object as { isMesh?: boolean }
        if (!obj.isMesh) continue
        limit = Math.max(0.8, hit.distance - CAMERA.collisionPadding)
        break
      }
      if (limit < dist) desiredCam.copy(lookTarget).addScaledVector(camDir, limit)
    }

    if (snap) {
      camera.position.copy(desiredCam)
    } else {
      const t = 1 - Math.exp(-CAMERA.smooth * dt)
      camera.position.lerp(desiredCam, t)
    }
    camera.lookAt(lookTarget)
  }

  // initialize camera placement
  input.consumeLook(0, -1, 1) // no-op prime
  lookTarget.set(group.position.x, group.position.y + CAMERA.lookHeight, group.position.z)
  const horizontal = Math.cos(pitch) * CAMERA.distance
  const vertical = Math.sin(pitch) * CAMERA.distance
  camera.position.set(
    lookTarget.x + Math.sin(yaw) * horizontal,
    lookTarget.y + vertical + (CAMERA.height - CAMERA.lookHeight),
    lookTarget.z + Math.cos(yaw) * horizontal,
  )
  camera.lookAt(lookTarget)

  const update = (delta: number): void => {
    // read look first to keep yaw current
    syncCamera(delta, false)

    const moveX = (input.isDown('KeyD') || input.isDown('ArrowRight') ? 1 : 0) - (input.isDown('KeyA') || input.isDown('ArrowLeft') ? 1 : 0)
    const moveZ = (input.isDown('KeyW') || input.isDown('ArrowUp') ? 1 : 0) - (input.isDown('KeyS') || input.isDown('ArrowDown') ? 1 : 0)
    const moving = moveX !== 0 || moveZ !== 0

    if (moving) {
      forward.set(-Math.sin(yaw), 0, -Math.cos(yaw))
      right.crossVectors(forward, worldUp).normalize()
      move.set(0, 0, 0)
      move.addScaledVector(forward, moveZ)
      move.addScaledVector(right, moveX)
      if (move.lengthSq() > 0) {
        move.normalize().multiplyScalar(PLAYER.speed * delta)
        const next = group.position.clone()
        next.x += move.x
        if (!collides(next, world.colliders)) group.position.x = next.x
        next.copy(group.position)
        next.z += move.z
        if (!collides(next, world.colliders)) group.position.z = next.z
        clampToWorld(group.position, 40)

        const targetRot = Math.atan2(move.x, move.z)
        let diff = targetRot - group.rotation.y
        while (diff > Math.PI) diff -= Math.PI * 2
        while (diff < -Math.PI) diff += Math.PI * 2
        group.rotation.y += diff * Math.min(1, PLAYER.turnSpeed * delta)
      }
    }

    const jump = input.isDown('Space')
    if (jump && !prevJump && grounded) {
      velocityY = PLAYER.jumpSpeed
      grounded = false
    }
    prevJump = jump

    velocityY -= PLAYER.gravity * delta
    group.position.y += velocityY * delta
    if (group.position.y <= 0) {
      group.position.y = 0
      velocityY = 0
      grounded = true
    }

    // collect orbs
    const playerPos = group.position
    for (const orb of world.orbs) {
      if (!orb.active) continue
      const dx = orb.mesh.position.x - playerPos.x
      const dz = orb.mesh.position.z - playerPos.z
      const dy = orb.mesh.position.y - (playerPos.y + 1)
      const distSq = dx * dx + dy * dy + dz * dz
      if (distSq < 1.4 * 1.4) {
        orb.active = false
        orb.mesh.visible = false
        score += 1
        if (score >= totalOrbs) won = true
      }
    }
  }

  const resize = (width: number, height: number): void => {
    camera.aspect = width / height
    camera.updateProjectionMatrix()
  }

  const dispose = (): void => {
    world.scene.remove(group)
    bodyGeo.dispose()
    bodyMat.dispose()
    noseGeo.dispose()
    noseMat.dispose()
  }

  return {
    camera,
    update,
    resize,
    get position() {
      return group.position
    },
    get score() {
      return score
    },
    get won() {
      return won
    },
    dispose,
  }
}
