import { OrbitControls } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useCallback, useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { CAMERA_CONFIG } from '../config/campusConfig'
import { local, metresPerUnit, world } from '../config/planScale'
import { marketGroundBounds, marketUpperBounds } from '../config/marketPlan'
import { belowDeck, deckBounds, indoorBounds } from '../config/residenceGrade'
import { useSceneContext } from '../context/SceneContext'
import type { CameraMode } from '../domain/camera'
import { walkMoveWithFoot } from '../service/walkCollision'
import { collisionService } from '../service/collisionService'
import { terrainService } from '../service/terrainService'
import { useCampusEditorStore } from '../store/campusEditorStore'
import { setTelemetry } from '../store/telemetryStore'
import { useUiStore } from '../store/uiStore'
import { arrivalPitch, getAvenueViewParam, resolveInitialCameraView } from './camera/cameraViews'
import { useCameraControls } from './camera/useCameraControls'

const walkHeight = terrainService.getWalkHeight.bind(terrainService)

export function CameraRig() {
  const { mode, selectedItem, teleportTarget, setPointerLocked } = useSceneContext()
  const { camera, gl } = useThree()
  const orbitRef = useRef<OrbitControlsImpl | null>(null)

  const colliders = useMemo(() => collisionService.getAllColliders(), [])
  const shopColliders = useMemo(() => colliders.concat(indoorBounds), [colliders])
  const upperColliders = useMemo(() => {
    const groundShops = new Set(marketGroundBounds)
    return colliders.filter(box => !groundShops.has(box)).concat(deckBounds, marketUpperBounds)
  }, [colliders])

  const euler = useRef(new THREE.Euler(0, 0, 0, 'YXZ'))
  const velocityY = useRef(0)
  const isGrounded = useRef(true)
  const bobPhase = useRef(0)
  const lastFlight = useRef(0)
  const prevMode = useRef<CameraMode>(mode)
  const telemetryClock = useRef(0)

  const transition = useRef({
    active: false,
    progress: 0,
    duration: 0.9,
    startPos: new THREE.Vector3(),
    endPos: new THREE.Vector3(),
    startLook: new THREE.Vector3(),
    endLook: new THREE.Vector3(),
  })

  const isTransitionActive = useCallback(() => transition.current.active, [])
  const syncOrbitAhead = useCallback(() => {
    if (!orbitRef.current || mode !== 'god') return
    const dir = new THREE.Vector3()
    camera.getWorldDirection(dir)
    const dist = Math.max(25, Math.min(180, orbitRef.current.target.distanceTo(camera.position)))
    orbitRef.current.target.copy(camera.position).add(dir.multiplyScalar(dist))
    orbitRef.current.update()
  }, [camera, mode])

  const { keys, freeLookRef } = useCameraControls({
    gl,
    camera,
    mode,
    euler,
    velocityY,
    isGrounded,
    isTransitionActive,
    setPointerLocked,
    onPointerUnlock: syncOrbitAhead,
  })

  useEffect(() => {
    const view = getAvenueViewParam()
    if (camera instanceof THREE.PerspectiveCamera && (view === 'court' || view === 'dining')) {
      camera.fov = mode === 'god' ? (view === 'court' ? 14.6 : 79) : 50
      camera.updateProjectionMatrix()
    }
  }, [mode, camera])

  useEffect(() => {
    const [eye, target] = resolveInitialCameraView()
    camera.position.set(...world([eye[0], eye[1], eye[2]]))
    if (orbitRef.current) {
      orbitRef.current.target.set(...world([target[0], target[1], target[2]]))
      orbitRef.current.update()
    }
  }, [camera])

  useEffect(() => {
    if (prevMode.current === mode) return
    prevMode.current = mode

    const currentDir = new THREE.Vector3()
    camera.getWorldDirection(currentDir)
    const currentLook = camera.position.clone().add(currentDir.multiplyScalar(30))

    if (mode === 'first-person') {
      const anchor = selectedItem
        ? new THREE.Vector3(...selectedItem.viewPoint)
        : orbitRef.current
          ? orbitRef.current.target.clone().divideScalar(metresPerUnit)
          : new THREE.Vector3(0, 0, 0)

      const [safeX, safeZ] = collisionService.resolvePosition(anchor.x, anchor.z, colliders)
      const groundY = terrainService.getWalkHeight(safeX, safeZ)
      const endPos = new THREE.Vector3(...world([safeX, groundY + CAMERA_CONFIG.eyeHeight, safeZ]))

      const flatDir = selectedItem
        ? new THREE.Vector3(...world(selectedItem.position)).sub(endPos).setY(0)
        : new THREE.Vector3(currentDir.x, 0, currentDir.z)
      if (
        !selectedItem &&
        Math.hypot(
          anchor.x - CAMERA_CONFIG.initialGodTarget[0],
          anchor.z - CAMERA_CONFIG.initialGodTarget[2],
        ) < 1
      ) {
        endPos.set(...world([72, terrainService.getWalkHeight(72, 0) + CAMERA_CONFIG.eyeHeight, 0]))
        flatDir.set(1, 0, 0)
      }
      if (flatDir.lengthSq() < 0.001) flatDir.set(0, 0, -1)
      flatDir.normalize()
      const endLook = endPos.clone().add(flatDir.multiplyScalar(20))

      const targetYaw = Math.atan2(-flatDir.x, -flatDir.z)
      euler.current.set(selectedItem ? arrivalPitch(selectedItem.position) : 0, targetYaw, 0, 'YXZ')
      freeLookRef.current?.syncFromEuler(euler.current)
      velocityY.current = 0
      isGrounded.current = true

      transition.current = {
        active: true,
        progress: 0,
        duration: 0.95,
        startPos: camera.position.clone(),
        endPos,
        startLook: currentLook,
        endLook,
      }
    } else {
      const playerGround = new THREE.Vector3(
        camera.position.x,
        terrainService.getWalkHeight(local(camera.position.x), local(camera.position.z), camera.position.y),
        camera.position.z,
      )
      const backDir = new THREE.Vector3(-currentDir.x, 0, -currentDir.z)
      if (backDir.lengthSq() < 0.001) backDir.set(-1, 0, 1)
      backDir.normalize()

      const endPos = playerGround
        .clone()
        .add(backDir.multiplyScalar(115))
        .add(new THREE.Vector3(0, 110, 0))

      transition.current = {
        active: true,
        progress: 0,
        duration: 0.95,
        startPos: camera.position.clone(),
        endPos,
        startLook: currentLook,
        endLook: playerGround,
      }
    }
  }, [mode, camera, gl, colliders, selectedItem])

  useEffect(() => {
    if (!teleportTarget || lastFlight.current === teleportTarget.seq) return
    lastFlight.current = teleportTarget.seq

    const currentDir = new THREE.Vector3()
    camera.getWorldDirection(currentDir)
    const currentLook = camera.position.clone().add(currentDir.multiplyScalar(30))
    const lookAtVec = new THREE.Vector3(
      ...world(teleportTarget.overview ? CAMERA_CONFIG.initialGodTarget : teleportTarget.lookAt),
    )

    if (mode === 'first-person') {
      const [sx, sz] = collisionService.resolvePosition(
        teleportTarget.position[0],
        teleportTarget.position[2],
        colliders,
      )
      const endPos = new THREE.Vector3(
        ...world([sx, terrainService.getWalkHeight(sx, sz) + CAMERA_CONFIG.eyeHeight, sz]),
      )
      const dir = lookAtVec.clone().sub(endPos)
      const flatYaw = Math.atan2(-dir.x, -dir.z)
      euler.current.set(arrivalPitch(teleportTarget.lookAt), flatYaw, 0, 'YXZ')
      freeLookRef.current?.syncFromEuler(euler.current)
      velocityY.current = 0
      isGrounded.current = true

      transition.current = {
        active: true,
        progress: 0,
        duration: 1.0,
        startPos: camera.position.clone(),
        endPos,
        startLook: currentLook,
        endLook: lookAtVec,
      }
    } else {
      const offset = new THREE.Vector3(...world(teleportTarget.position)).sub(lookAtVec).setY(0)
      offset.normalize().multiplyScalar(109).applyAxisAngle(THREE.Object3D.DEFAULT_UP, -0.38)
      const endPos = teleportTarget.overview
        ? new THREE.Vector3(...world(CAMERA_CONFIG.initialGodPos))
        : lookAtVec
            .clone()
            .add(
              teleportTarget.aerialOffset
                ? new THREE.Vector3(...world(teleportTarget.aerialOffset))
                : offset.setY(96),
            )
      transition.current = {
        active: true,
        progress: 0,
        duration: 1.0,
        startPos: camera.position.clone(),
        endPos,
        startLook: orbitRef.current ? orbitRef.current.target.clone() : currentLook,
        endLook: lookAtVec,
      }
    }
  }, [teleportTarget, mode, camera, colliders])

  const forwardVec = useMemo(() => new THREE.Vector3(), [])
  const rightVec = useMemo(() => new THREE.Vector3(), [])
  const moveVec = useMemo(() => new THREE.Vector3(), [])
  const interpLook = useMemo(() => new THREE.Vector3(), [])
  const yawEuler = useMemo(() => new THREE.Euler(0, 0, 0, 'YXZ'), [])

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05)

    if (orbitRef.current) {
      const ui = useUiStore.getState()
      orbitRef.current.enabled =
        mode === 'god' &&
        !freeLookRef.current?.isLocked() &&
        !transition.current.active &&
        !useCampusEditorStore.getState().dragging &&
        !ui.menuOpen &&
        !ui.spotlightOpen
    }

    if (transition.current.active) {
      const tr = transition.current
      tr.progress += delta / tr.duration
      const t = Math.min(1, tr.progress)
      const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2

      camera.position.lerpVectors(tr.startPos, tr.endPos, ease)
      interpLook.lerpVectors(tr.startLook, tr.endLook, ease)
      camera.lookAt(interpLook)

      if (orbitRef.current && mode === 'god') {
        orbitRef.current.target.copy(interpLook)
      }

      if (t >= 1) {
        tr.active = false
        if (mode === 'god' && orbitRef.current) {
          orbitRef.current.target.copy(tr.endLook)
          orbitRef.current.update()
          freeLookRef.current?.syncFromCamera(camera)
        } else if (mode === 'first-person') {
          camera.quaternion.setFromEuler(euler.current)
          freeLookRef.current?.syncFromEuler(euler.current)
        }
      }
    } else if (mode === 'first-person') {
      freeLookRef.current?.applyToEuler(euler.current, delta)
      camera.quaternion.setFromEuler(euler.current)
      yawEuler.set(0, euler.current.y, 0)
      forwardVec.set(0, 0, -1).applyEuler(yawEuler)
      rightVec.set(1, 0, 0).applyEuler(yawEuler)
      moveVec.set(0, 0, 0)

      if (keys.current['KeyW'] || keys.current['ArrowUp']) moveVec.add(forwardVec)
      if (keys.current['KeyS'] || keys.current['ArrowDown']) moveVec.sub(forwardVec)
      if (keys.current['KeyD'] || keys.current['ArrowRight']) moveVec.add(rightVec)
      if (keys.current['KeyA'] || keys.current['ArrowLeft']) moveVec.sub(rightVec)

      const isMoving = moveVec.lengthSq() > 0.001
      const isSprinting = keys.current['ShiftLeft'] || keys.current['ShiftRight']
      const speed = isSprinting ? CAMERA_CONFIG.sprintSpeed : CAMERA_CONFIG.walkSpeed

      let walkedGround: number | undefined
      if (isMoving) {
        moveVec.normalize().multiplyScalar(speed * delta)
        const [rx, rz, foot] = walkMoveWithFoot(
          local(camera.position.x), local(camera.position.z),
          local(moveVec.x), local(moveVec.z), camera.position.y,
          (eye)=>belowDeck(eye)?shopColliders:upperColliders,
          walkHeight,
        )
        camera.position.x = rx * metresPerUnit
        camera.position.z = rz * metresPerUnit
        walkedGround=foot
        bobPhase.current += delta * (isSprinting ? 13 : 9)
      }

      velocityY.current -= CAMERA_CONFIG.gravity * delta
      camera.position.y += velocityY.current * delta
      const groundY = walkedGround ?? terrainService.getWalkHeight(
        local(camera.position.x),
        local(camera.position.z),
        camera.position.y,
      )
      const headBob = isMoving && isGrounded.current ? Math.sin(bobPhase.current) * 0.06 : 0
      const minEyeY = groundY + CAMERA_CONFIG.eyeHeight + headBob

      if (isGrounded.current || camera.position.y <= minEyeY) {
        camera.position.y = minEyeY
        velocityY.current = 0
        isGrounded.current = true
      }
    } else if (mode === 'god' && orbitRef.current) {
      const isFreeFly = freeLookRef.current?.isLocked() ?? false
      if (isFreeFly) {
        freeLookRef.current!.applyToCamera(camera, delta)
        camera.getWorldDirection(forwardVec)
        rightVec.crossVectors(forwardVec, THREE.Object3D.DEFAULT_UP).normalize()
        moveVec.set(0, 0, 0)

        if (keys.current['KeyW'] || keys.current['ArrowUp']) moveVec.add(forwardVec)
        if (keys.current['KeyS'] || keys.current['ArrowDown']) moveVec.sub(forwardVec)
        if (keys.current['KeyD'] || keys.current['ArrowRight']) moveVec.add(rightVec)
        if (keys.current['KeyA'] || keys.current['ArrowLeft']) moveVec.sub(rightVec)
        if (keys.current['KeyE'] || keys.current['Space']) moveVec.y += 1
        if (keys.current['KeyQ'] || keys.current['KeyC']) moveVec.y -= 1

        if (moveVec.lengthSq() > 0.001) {
          const isSprinting = keys.current['ShiftLeft'] || keys.current['ShiftRight']
          const flySpeed = (isSprinting ? CAMERA_CONFIG.godPanSpeed * 1.6 : CAMERA_CONFIG.godPanSpeed * 0.72) * delta
          moveVec.normalize().multiplyScalar(flySpeed)
          camera.position.add(moveVec)
          camera.position.x = THREE.MathUtils.clamp(
            camera.position.x,
            CAMERA_CONFIG.minX * metresPerUnit,
            CAMERA_CONFIG.maxX * metresPerUnit,
          )
          camera.position.z = THREE.MathUtils.clamp(
            camera.position.z,
            CAMERA_CONFIG.minZ * metresPerUnit,
            CAMERA_CONFIG.maxZ * metresPerUnit,
          )
          const minY =
            terrainService.getWalkHeight(local(camera.position.x), local(camera.position.z), camera.position.y) + 1.5
          if (camera.position.y < minY) camera.position.y = minY
        }
        orbitRef.current.target.copy(camera.position).add(forwardVec.clone().multiplyScalar(60))
      } else {
        camera.getWorldDirection(forwardVec)
        forwardVec.y = 0
        if (forwardVec.lengthSq() > 0.001) forwardVec.normalize()
        rightVec.crossVectors(forwardVec, THREE.Object3D.DEFAULT_UP).normalize()
        moveVec.set(0, 0, 0)

        if (keys.current['KeyW'] || keys.current['ArrowUp']) moveVec.add(forwardVec)
        if (keys.current['KeyS'] || keys.current['ArrowDown']) moveVec.sub(forwardVec)
        if (keys.current['KeyD'] || keys.current['ArrowRight']) moveVec.add(rightVec)
        if (keys.current['KeyA'] || keys.current['ArrowLeft']) moveVec.sub(rightVec)

        if (moveVec.lengthSq() > 0.001) {
          const isSprinting = keys.current['ShiftLeft'] || keys.current['ShiftRight']
          const panSpeed = (isSprinting ? CAMERA_CONFIG.godPanSpeed * 1.8 : CAMERA_CONFIG.godPanSpeed) * delta
          moveVec.normalize().multiplyScalar(panSpeed)
          camera.position.add(moveVec)
          orbitRef.current.target.add(moveVec)
          orbitRef.current.target.x = THREE.MathUtils.clamp(
            orbitRef.current.target.x,
            CAMERA_CONFIG.minX * metresPerUnit,
            CAMERA_CONFIG.maxX * metresPerUnit,
          )
          orbitRef.current.target.z = THREE.MathUtils.clamp(
            orbitRef.current.target.z,
            CAMERA_CONFIG.minZ * metresPerUnit,
            CAMERA_CONFIG.maxZ * metresPerUnit,
          )
        }
        orbitRef.current.update()
      }
    }

    telemetryClock.current += delta
    if (telemetryClock.current >= 0.065) {
      telemetryClock.current = 0
      camera.getWorldDirection(forwardVec)
      const yaw = Math.atan2(forwardVec.x, -forwardVec.z)
      const refPos = mode === 'god' && orbitRef.current ? orbitRef.current.target : camera.position
      setTelemetry({
        x: refPos.x,
        y: camera.position.y,
        z: refPos.z,
        yaw,
      })
    }
  })

  return (
    <OrbitControls
      ref={orbitRef}
      makeDefault
      enabled={mode === 'god'}
      enableDamping
      dampingFactor={0.07}
      maxPolarAngle={
        (teleportTarget?.aerialOffset?.[1] ?? 100) < 4 ||
        ['dining', 'grove', 'amber'].includes(getAvenueViewParam() ?? '')
          ? 1.8
          : Math.PI / 2 - 0.05
      }
      minDistance={20}
      maxDistance={1150}
      panSpeed={1.2}
      rotateSpeed={0.7}
      zoomSpeed={1.1}
    />
  )
}
