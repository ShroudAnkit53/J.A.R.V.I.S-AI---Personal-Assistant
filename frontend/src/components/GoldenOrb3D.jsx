import { useEffect, useRef } from 'react'
import * as THREE from 'three'

/**
 * Creates an ultra-smooth high-dynamic-range glow texture for the core singularity
 */
function createCoreGlowTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext('2d')
  ctx.clearRect(0, 0, 256, 256)

  const cx = 128
  const cy = 128
  const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, 128)
  grad.addColorStop(0, '#ffffff')
  grad.addColorStop(0.12, 'rgba(255, 240, 180, 0.95)')
  grad.addColorStop(0.28, 'rgba(255, 180, 30, 0.75)')
  grad.addColorStop(0.55, 'rgba(255, 120, 0, 0.28)')
  grad.addColorStop(0.85, 'rgba(200, 70, 0, 0.08)')
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)')

  ctx.fillStyle = grad
  ctx.beginPath()
  ctx.arc(cx, cy, 128, 0, Math.PI * 2)
  ctx.fill()

  const texture = new THREE.CanvasTexture(canvas)
  return texture
}

/**
 * Creates a soft ember glow texture for quantum sparks
 */
function createSparkTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 64
  canvas.height = 64
  const ctx = canvas.getContext('2d')
  const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
  grad.addColorStop(0, '#ffffff')
  grad.addColorStop(0.25, '#ffe066')
  grad.addColorStop(0.6, 'rgba(255, 150, 0, 0.4)')
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 64, 64)
  return new THREE.CanvasTexture(canvas)
}

/**
 * Creates crisp, high-resolution holographic telemetry HUD rings
 */
function createHoloTelemetryTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 1024
  const ctx = canvas.getContext('2d')
  ctx.clearRect(0, 0, 1024, 1024)

  const cx = 512
  const cy = 512

  ctx.strokeStyle = '#ffc837'
  ctx.fillStyle = '#ffc837'
  ctx.lineWidth = 2
  ctx.font = '9px "JetBrains Mono", Consolas, monospace'

  // Outer fine calibration ticks (every 2 degrees)
  for (let i = 0; i < 360; i += 2) {
    const rad = (i * Math.PI) / 180
    const isMajor = i % 30 === 0
    const isMed = i % 10 === 0
    const rOuter = 485
    const rInner = isMajor ? 452 : isMed ? 466 : 476

    ctx.beginPath()
    ctx.lineWidth = isMajor ? 2.5 : isMed ? 1.5 : 1
    ctx.strokeStyle = isMajor ? '#ffe680' : isMed ? '#ffb700' : 'rgba(255, 170, 0, 0.45)'
    ctx.moveTo(cx + Math.cos(rad) * rOuter, cy + Math.sin(rad) * rOuter)
    ctx.lineTo(cx + Math.cos(rad) * rInner, cy + Math.sin(rad) * rInner)
    ctx.stroke()

    // Degree labels on major indices
    if (isMajor) {
      const tx = cx + Math.cos(rad) * 436
      const ty = cy + Math.sin(rad) * 436
      ctx.fillStyle = '#ffe680'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(`${i}°`, tx, ty)
    }
  }

  // Segmented primary tactical arcs
  ctx.lineWidth = 3
  ctx.strokeStyle = 'rgba(255, 200, 60, 0.85)'
  const arcs = [
    [0.15, 1.4],
    [1.7, 2.95],
    [3.3, 4.55],
    [4.85, 6.1],
  ]
  arcs.forEach(([start, end]) => {
    ctx.beginPath()
    ctx.arc(cx, cy, 405, start, end)
    ctx.stroke()
  })

  // Dashed vernier sub-ring
  ctx.setLineDash([6, 10])
  ctx.lineWidth = 1.5
  ctx.strokeStyle = 'rgba(255, 170, 0, 0.55)'
  ctx.beginPath()
  ctx.arc(cx, cy, 370, 0, Math.PI * 2)
  ctx.stroke()
  ctx.setLineDash([])

  // Fine inner telemetry ring with corner brackets
  ctx.lineWidth = 1
  ctx.strokeStyle = 'rgba(255, 220, 100, 0.35)'
  ctx.beginPath()
  ctx.arc(cx, cy, 335, 0, Math.PI * 2)
  ctx.stroke()

  const texture = new THREE.CanvasTexture(canvas)
  texture.generateMipmaps = true
  texture.minFilter = THREE.LinearMipmapLinearFilter
  return texture
}

export default function GoldenOrb3D({
  interactive = true,
  gestureDelta = null, // { dx, dy, zoomDelta }
  className = '',
  style = {},
}) {
  const mountRef = useRef(null)
  const sceneRef = useRef(null)
  const orbGroupRef = useRef(null)
  const cameraRef = useRef(null)
  const rendererRef = useRef(null)
  const isDraggingRef = useRef(false)
  const prevMouseRef = useRef({ x: 0, y: 0 })
  const velocityRef = useRef({ x: 0.0015, y: 0.0025 })
  // Compact camera distance for refined, smaller jewel-like presentation
  const targetZoomRef = useRef(5.4)
  const currentZoomRef = useRef(5.4)

  // Apply external gesture delta when received
  useEffect(() => {
    if (!gestureDelta) return
    if (gestureDelta.dx != null && gestureDelta.dy != null) {
      velocityRef.current.x += gestureDelta.dx * 0.035
      velocityRef.current.y += gestureDelta.dy * 0.035
    }
    if (gestureDelta.zoomDelta != null) {
      targetZoomRef.current = Math.max(3.8, Math.min(8.0, targetZoomRef.current + gestureDelta.zoomDelta))
    }
  }, [gestureDelta])

  useEffect(() => {
    const container = mountRef.current
    if (!container) return

    const width = container.clientWidth || window.innerWidth
    const height = container.clientHeight || window.innerHeight

    // 1. Scene & Camera Setup
    const scene = new THREE.Scene()
    sceneRef.current = scene

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 1000)
    camera.position.z = currentZoomRef.current
    cameraRef.current = camera

    // 2. High-Fidelity WebGL Renderer with Tone Mapping & Antialiasing
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    })
    renderer.setSize(width, height)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.35
    container.appendChild(renderer.domElement)
    rendererRef.current = renderer

    // Master Orb Group
    const orbGroup = new THREE.Group()
    scene.add(orbGroup)
    orbGroupRef.current = orbGroup

    // 3. Dynamic Multi-Point Physical Lighting System
    // A. Core Point Light (Simulates radiation from the fusion singularity)
    const coreLight = new THREE.PointLight(0xffaa22, 5.0, 8.0, 1.8)
    coreLight.position.set(0, 0, 0)
    orbGroup.add(coreLight)

    const coreLightWhite = new THREE.PointLight(0xfffae6, 3.2, 4.5, 2.0)
    coreLightWhite.position.set(0, 0, 0)
    orbGroup.add(coreLightWhite)

    // B. Key Directional Light (Warm gold specular definition)
    const keyLight = new THREE.DirectionalLight(0xfff5d6, 1.8)
    keyLight.position.set(4, 5, 5)
    scene.add(keyLight)

    // C. Secondary Rim Directional Light (Deep amber-orange rim contrast)
    const rimLight = new THREE.DirectionalLight(0xff8c00, 1.4)
    rimLight.position.set(-4, -3, -4)
    scene.add(rimLight)

    // D. Soft Dark Ambient Fill
    const ambientLight = new THREE.AmbientLight(0x221708, 0.7)
    scene.add(ambientLight)

    // Textures
    const glowTex = createCoreGlowTexture()
    const sparkTex = createSparkTexture()
    const holoTex = createHoloTelemetryTexture()

    // 4. Physical Quantum Core Architecture
    // A. Superheated Singularity Plasma Nucleus
    const nucleusGeo = new THREE.SphereGeometry(0.24, 32, 32)
    const nucleusMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xffe680,
      emissiveIntensity: 2.8,
      roughness: 0.1,
      metalness: 0.2,
    })
    const nucleusMesh = new THREE.Mesh(nucleusGeo, nucleusMat)
    orbGroup.add(nucleusMesh)

    // B. Corona Flare Sprites (Layered depth glow)
    const innerSpriteMat = new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xfff0b3,
      transparent: true,
      blending: THREE.AdditiveBlending,
      opacity: 0.95,
      depthWrite: false,
    })
    const innerCoronaSprite = new THREE.Sprite(innerSpriteMat)
    innerCoronaSprite.scale.set(1.4, 1.4, 1)
    orbGroup.add(innerCoronaSprite)

    const outerSpriteMat = new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xff9900,
      transparent: true,
      blending: THREE.AdditiveBlending,
      opacity: 0.65,
      depthWrite: false,
    })
    const outerCoronaSprite = new THREE.Sprite(outerSpriteMat)
    outerCoronaSprite.scale.set(2.4, 2.4, 1)
    orbGroup.add(outerCoronaSprite)

    // C. Internal Electromagnetic Plasma Pinching Coils
    const pinchGroup = new THREE.Group()
    orbGroup.add(pinchGroup)
    const pinchCoilMat = new THREE.MeshStandardMaterial({
      color: 0xd49b28,
      metalness: 0.9,
      roughness: 0.2,
      emissive: 0xff9900,
      emissiveIntensity: 0.35,
    })
    for (let c = 0; c < 3; c++) {
      const coilGeo = new THREE.TorusGeometry(0.36 + c * 0.05, 0.012, 16, 64)
      const coilMesh = new THREE.Mesh(coilGeo, pinchCoilMat)
      coilMesh.rotation.x = (c * Math.PI) / 3
      coilMesh.rotation.y = (c * Math.PI) / 4
      pinchGroup.add(coilMesh)
    }

    // D. Refractive Quantum Crystal Glass Shell
    const glassGeo = new THREE.SphereGeometry(0.56, 48, 48)
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transmission: 0.7,
      opacity: 0.88,
      transparent: true,
      roughness: 0.06,
      ior: 1.48,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      metalness: 0.08,
      depthWrite: false,
    })
    const glassShell = new THREE.Mesh(glassGeo, glassMat)
    orbGroup.add(glassShell)


    // 6. Machined Metallic Aerospace Gimbal Rings (PBR Shaded)
    const gyroGroup = new THREE.Group()
    orbGroup.add(gyroGroup)

    const ringSpecs = [
      { radius: 0.78, tube: 0.022, color: 0xffdf7a, metal: 0.9, rough: 0.18, speedX: 0.003, speedY: -0.004, speedZ: 0.002 },
      { radius: 1.02, tube: 0.026, color: 0xffc837, metal: 0.88, rough: 0.24, speedX: -0.0025, speedY: 0.0035, speedZ: -0.0015 },
      { radius: 1.26, tube: 0.030, color: 0xe09e1e, metal: 0.85, rough: 0.28, speedX: 0.002, speedY: -0.002, speedZ: 0.0025 },
      { radius: 1.48, tube: 0.024, color: 0xffb700, metal: 0.92, rough: 0.20, speedX: -0.0015, speedY: 0.0025, speedZ: -0.002 },
    ]

    const gyroRings = []
    ringSpecs.forEach((spec, idx) => {
      const ringGeo = new THREE.TorusGeometry(spec.radius, spec.tube, 24, 96)
      const ringMat = new THREE.MeshStandardMaterial({
        color: spec.color,
        metalness: spec.metal,
        roughness: spec.rough,
        emissive: 0xff8c00,
        emissiveIntensity: 0.18,
      })
      const ringMesh = new THREE.Mesh(ringGeo, ringMat)
      ringMesh.rotation.x = (idx * Math.PI) / 3.2
      ringMesh.rotation.y = (idx * Math.PI) / 3.8
      ringMesh.rotation.z = idx * 0.5
      gyroGroup.add(ringMesh)

      // Micro laser-glowing bevel trim for each ring
      const trimGeo = new THREE.TorusGeometry(spec.radius, spec.tube * 0.35, 12, 80)
      const trimMat = new THREE.MeshBasicMaterial({
        color: 0xffea80,
        transparent: true,
        opacity: 0.75,
        blending: THREE.AdditiveBlending,
      })
      const trimMesh = new THREE.Mesh(trimGeo, trimMat)
      ringMesh.add(trimMesh)

      gyroRings.push({
        mesh: ringMesh,
        speedX: spec.speedX,
        speedY: spec.speedY,
        speedZ: spec.speedZ,
      })
    })

    // 7. Primary Equatorial Gold Halo Ring with Luminous Energy Track
    const mainRingGeo = new THREE.TorusGeometry(1.36, 0.035, 28, 120)
    const mainRingMat = new THREE.MeshStandardMaterial({
      color: 0xffd147,
      metalness: 0.94,
      roughness: 0.15,
      emissive: 0xffaa00,
      emissiveIntensity: 0.3,
    })
    const mainRing = new THREE.Mesh(mainRingGeo, mainRingMat)
    mainRing.rotation.x = Math.PI / 2.25
    orbGroup.add(mainRing)

    // Soft energy halo surrounding the main ring
    const haloEnergyGeo = new THREE.TorusGeometry(1.36, 0.07, 16, 90)
    const haloEnergyMat = new THREE.MeshBasicMaterial({
      color: 0xff9900,
      transparent: true,
      opacity: 0.35,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
    const haloEnergyMesh = new THREE.Mesh(haloEnergyGeo, haloEnergyMat)
    mainRing.add(haloEnergyMesh)

    // 8. Delicate Inner Latitude Lattice (Holographic Containment Grid)
    const innerLatticeGeo = new THREE.SphereGeometry(0.88, 20, 14)
    const innerLatticeMat = new THREE.MeshBasicMaterial({
      color: 0xffaa00,
      wireframe: true,
      transparent: true,
      opacity: 0.18,
      blending: THREE.AdditiveBlending,
    })
    const innerLattice = new THREE.Mesh(innerLatticeGeo, innerLatticeMat)
    orbGroup.add(innerLattice)

    // 9. Compact Holographic Telemetry Disc
    const holoPlaneGeo = new THREE.PlaneGeometry(2.9, 2.9)
    const holoPlaneMat = new THREE.MeshBasicMaterial({
      map: holoTex,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
    const holoPlane = new THREE.Mesh(holoPlaneGeo, holoPlaneMat)
    holoPlane.rotation.x = Math.PI / 2.25
    orbGroup.add(holoPlane)

    // 10. Keplerian Quantum Ember Particles (Swirling Micro-Sparks)
    const particleCount = 420
    const particleGeo = new THREE.BufferGeometry()
    const positions = new Float32Array(particleCount * 3)
    const angles = new Float32Array(particleCount)
    const radii = new Float32Array(particleCount)
    const yOffsets = new Float32Array(particleCount)
    const angularSpeeds = new Float32Array(particleCount)
    const phaseOffsets = new Float32Array(particleCount)

    for (let i = 0; i < particleCount; i++) {
      // Stratified radial distribution
      const r = 0.45 + Math.pow(Math.random(), 1.6) * 1.35
      const th = Math.random() * Math.PI * 2
      const y = (Math.random() - 0.5) * (1.8 - r * 0.4)

      positions[i * 3] = Math.cos(th) * r
      positions[i * 3 + 1] = y
      positions[i * 3 + 2] = Math.sin(th) * r

      angles[i] = th
      radii[i] = r
      yOffsets[i] = y
      // Realistic gravitational orbital velocity: closer embers orbit faster
      const baseSpeed = 0.006 / Math.sqrt(r)
      angularSpeeds[i] = baseSpeed * (Math.random() > 0.4 ? 1 : -0.7)
      phaseOffsets[i] = Math.random() * Math.PI * 2
    }

    particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3))

    const particleMat = new THREE.PointsMaterial({
      size: 0.045,
      map: sparkTex,
      color: 0xffd966,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })

    const particles = new THREE.Points(particleGeo, particleMat)
    orbGroup.add(particles)

    // 11. Mouse & Touch Gestures Handlers
    const handleMouseDown = (e) => {
      if (!interactive) return
      isDraggingRef.current = true
      prevMouseRef.current = { x: e.clientX, y: e.clientY }
    }

    const handleMouseMove = (e) => {
      if (!interactive || !isDraggingRef.current) return
      const dx = e.clientX - prevMouseRef.current.x
      const dy = e.clientY - prevMouseRef.current.y

      velocityRef.current.x = dy * 0.004
      velocityRef.current.y = dx * 0.004

      prevMouseRef.current = { x: e.clientX, y: e.clientY }
    }

    const handleMouseUp = () => {
      isDraggingRef.current = false
    }

    const handleWheel = (e) => {
      if (!interactive) return
      e.preventDefault()
      const delta = e.deltaY * 0.0025
      targetZoomRef.current = Math.max(3.8, Math.min(8.0, targetZoomRef.current + delta))
    }

    // Touch support for mobile & trackpads
    let initialTouchDistance = null
    const handleTouchStart = (e) => {
      if (!interactive) return
      if (e.touches.length === 1) {
        isDraggingRef.current = true
        prevMouseRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }
      } else if (e.touches.length === 2) {
        const dx = e.touches[0].clientX - e.touches[1].clientX
        const dy = e.touches[0].clientY - e.touches[1].clientY
        initialTouchDistance = Math.sqrt(dx * dx + dy * dy)
      }
    }

    const handleTouchMove = (e) => {
      if (!interactive) return
      if (e.touches.length === 1 && isDraggingRef.current) {
        const dx = e.touches[0].clientX - prevMouseRef.current.x
        const dy = e.touches[0].clientY - prevMouseRef.current.y
        velocityRef.current.x = dy * 0.005
        velocityRef.current.y = dx * 0.005
        prevMouseRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }
      } else if (e.touches.length === 2 && initialTouchDistance) {
        const dx = e.touches[0].clientX - e.touches[1].clientX
        const dy = e.touches[0].clientY - e.touches[1].clientY
        const dist = Math.sqrt(dx * dx + dy * dy)
        const pinchDelta = (initialTouchDistance - dist) * 0.008
        targetZoomRef.current = Math.max(3.8, Math.min(8.0, targetZoomRef.current + pinchDelta))
        initialTouchDistance = dist
      }
    }

    const handleTouchEnd = () => {
      isDraggingRef.current = false
      initialTouchDistance = null
    }

    container.addEventListener('mousedown', handleMouseDown)
    window.addEventListener('mousemove', handleMouseMove)
    window.addEventListener('mouseup', handleMouseUp)
    container.addEventListener('wheel', handleWheel, { passive: false })
    container.addEventListener('touchstart', handleTouchStart, { passive: true })
    window.addEventListener('touchmove', handleTouchMove, { passive: true })
    window.addEventListener('touchend', handleTouchEnd)

    // Resize Handler
    const handleResize = () => {
      if (!container || !renderer || !camera) return
      const w = container.clientWidth || window.innerWidth
      const h = container.clientHeight || window.innerHeight
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h)
    }
    window.addEventListener('resize', handleResize)

    // 12. Animation Loop
    const clock = new THREE.Clock()
    let animationId = null

    const animate = () => {
      animationId = requestAnimationFrame(animate)

      const elapsedTime = clock.getElapsedTime()

      // Smooth zoom dampening
      currentZoomRef.current += (targetZoomRef.current - currentZoomRef.current) * 0.08
      camera.position.z = currentZoomRef.current

      // Master orb rotation
      orbGroup.rotation.x += velocityRef.current.x
      orbGroup.rotation.y += velocityRef.current.y

      // Ambient idle drift
      if (!isDraggingRef.current) {
        velocityRef.current.x = velocityRef.current.x * 0.95 + 0.0002
        velocityRef.current.y = velocityRef.current.y * 0.95 + 0.0016
      } else {
        velocityRef.current.x *= 0.92
        velocityRef.current.y *= 0.92
      }

      // Independent differential rotation of gimbal rings
      gyroRings.forEach((ring) => {
        ring.mesh.rotation.x += ring.speedX
        ring.mesh.rotation.y += ring.speedY
        ring.mesh.rotation.z += ring.speedZ
      })

      // Pinching coils rotation
      pinchGroup.rotation.y -= 0.008
      pinchGroup.rotation.z += 0.004

      // Subtle counter-rotation of lattice and HUD
      innerLattice.rotation.y += 0.004
      innerLattice.rotation.x -= 0.002
      holoPlane.rotation.z = elapsedTime * 0.12

      // High-precision core breathing pulsation
      const corePulse = 1 + Math.sin(elapsedTime * 4.0) * 0.05
      nucleusMesh.scale.set(corePulse, corePulse, corePulse)
      innerCoronaSprite.scale.set(1.4 * corePulse, 1.4 * corePulse, 1)
      outerCoronaSprite.scale.set(2.4 * corePulse, 2.4 * corePulse, 1)
      coreLight.intensity = 4.8 + Math.sin(elapsedTime * 4.0) * 0.8

      // Keplerian particle motion
      const posAttr = particleGeo.attributes.position
      const pArr = posAttr.array
      for (let i = 0; i < particleCount; i++) {
        angles[i] += angularSpeeds[i]
        pArr[i * 3] = Math.cos(angles[i]) * radii[i]
        pArr[i * 3 + 2] = Math.sin(angles[i]) * radii[i]
        pArr[i * 3 + 1] = yOffsets[i] + Math.sin(elapsedTime * 1.8 + phaseOffsets[i]) * 0.06
      }
      posAttr.needsUpdate = true

      renderer.render(scene, camera)
    }

    animate()

    // Cleanup
    return () => {
      if (animationId) cancelAnimationFrame(animationId)
      window.removeEventListener('resize', handleResize)
      container.removeEventListener('mousedown', handleMouseDown)
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('mouseup', handleMouseUp)
      container.removeEventListener('wheel', handleWheel)
      container.removeEventListener('touchstart', handleTouchStart)
      window.removeEventListener('touchmove', handleTouchMove)
      window.removeEventListener('touchend', handleTouchEnd)

      if (renderer.domElement && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement)
      }
      renderer.dispose()
      scene.clear()
    }
  }, [interactive])

  return (
    <div
      ref={mountRef}
      className={`golden-orb-container ${className}`}
      style={{
        width: '100%',
        height: '100%',
        position: 'relative',
        cursor: interactive ? 'grab' : 'default',
        overflow: 'hidden',
        ...style,
      }}
    />
  )
}
