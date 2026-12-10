// Sphere3D.jsx
import React, { useRef, useEffect } from 'react'

/**
 * Generates N points distributed uniformly on a unit sphere using the Fibonacci sphere algorithm.
 */
function createFibonacciSphere(numPoints = 120) {
  const points = []
  const phi = Math.PI * (3 - Math.sqrt(5)) // Golden angle ~2.39996 rad

  for (let i = 0; i < numPoints; i++) {
    const y = 1 - (i / (numPoints - 1)) * 2 // y goes from 1 to -1
    const radiusAtY = Math.sqrt(Math.max(0, 1 - y * y)) // Radius at y
    const theta = phi * i

    const x = Math.cos(theta) * radiusAtY
    const z = Math.sin(theta) * radiusAtY

    points.push({ x, y, z, baseDist: 1, id: i })
  }
  return points
}

/**
 * Creates latitude wireframe rings at specified latitudes.
 */
function createLatitudeRings(latitudes = [-0.75, -0.45, -0.15, 0.15, 0.45, 0.75], segments = 40) {
  return latitudes.map((y) => {
    const radiusAtY = Math.sqrt(Math.max(0, 1 - y * y))
    const points = []
    for (let i = 0; i <= segments; i++) {
      const theta = (i / segments) * Math.PI * 2
      points.push({
        x: Math.cos(theta) * radiusAtY,
        y: y,
        z: Math.sin(theta) * radiusAtY,
      })
    }
    return points
  })
}

/**
 * Creates meridian/longitude wireframe rings.
 */
function createLongitudeRings(numMeridians = 4, segments = 40) {
  const rings = []
  for (let m = 0; m < numMeridians; m++) {
    const meridianAngle = (m / numMeridians) * Math.PI
    const points = []
    for (let i = 0; i <= segments; i++) {
      const phi = (i / segments) * Math.PI * 2
      // Circle in Y-Z plane rotated around Y axis by meridianAngle
      const y = Math.cos(phi)
      const rawZ = Math.sin(phi)
      const x = rawZ * Math.sin(meridianAngle)
      const z = rawZ * Math.cos(meridianAngle)
      points.push({ x, y, z })
    }
    rings.push(points)
  }
  return rings
}

export default function Sphere3D({ state = 'idle', color = '#00ffb2', size = 380 }) {
  const canvasRef = useRef(null)
  const mouseOffset = useRef({ x: 0, y: 0, targetX: 0, targetY: 0 })
  const animFrameId = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    // Base geometry
    const basePoints = createFibonacciSphere(110)
    const latitudeRings = createLatitudeRings([-0.8, -0.5, -0.2, 0, 0.2, 0.5, 0.8], 36)
    const longitudeRings = createLongitudeRings(3, 36)

    // Pre-calculate nearest neighbor connections for surface triangulation/mesh
    const connections = []
    const maxDist = 0.38 // Distance threshold on unit sphere
    for (let i = 0; i < basePoints.length; i++) {
      for (let j = i + 1; j < basePoints.length; j++) {
        const p1 = basePoints[i]
        const p2 = basePoints[j]
        const dx = p1.x - p2.x
        const dy = p1.y - p2.y
        const dz = p1.z - p2.z
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz)
        if (dist < maxDist) {
          connections.push([i, j])
        }
      }
    }

    // 3D Rotation angles
    let rotX = 0.25
    let rotY = 0
    let rotZ = 0.1
    let time = 0

    // Mouse tracking on container
    const handleMouseMove = (e) => {
      const rect = canvas.getBoundingClientRect()
      const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2
      const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2
      mouseOffset.current.targetX = nx * 0.6
      mouseOffset.current.targetY = ny * 0.6
    }

    const handleMouseLeave = () => {
      mouseOffset.current.targetX = 0
      mouseOffset.current.targetY = 0
    }

    const parent = canvas.parentElement
    if (parent) {
      parent.addEventListener('mousemove', handleMouseMove)
      parent.addEventListener('mouseleave', handleMouseLeave)
    }

    // Animation Loop
    const render = () => {
      time += 0.016

      // Smooth mouse interpolation
      mouseOffset.current.x += (mouseOffset.current.targetX - mouseOffset.current.x) * 0.06
      mouseOffset.current.y += (mouseOffset.current.targetY - mouseOffset.current.y) * 0.06

      // State-specific speed & radius pulse
      let speedMult = 1
      let pulseAmp = 0.04
      let pulseFreq = 2
      let rippleAmp = 0
      let sparkChance = 0

      if (state === 'listening') {
        speedMult = 1.8
        pulseAmp = 0.08
        pulseFreq = 3.5
        rippleAmp = 0.07
      } else if (state === 'thinking') {
        speedMult = 2.8
        pulseAmp = 0.11
        pulseFreq = 5
        sparkChance = 0.35
      } else if (state === 'speaking') {
        speedMult = 1.4
        pulseAmp = 0.14
        pulseFreq = 4.2
        rippleAmp = 0.05
      }

      // Rotate sphere
      rotY += 0.009 * speedMult
      rotX += 0.003 * speedMult
      rotZ = Math.sin(time * 0.5) * 0.15

      // Final angles including mouse parallax
      const curRotX = rotX + mouseOffset.current.y
      const curRotY = rotY + mouseOffset.current.x
      const curRotZ = rotZ

      // Precompute trigonometry
      const cosX = Math.cos(curRotX), sinX = Math.sin(curRotX)
      const cosY = Math.cos(curRotY), sinY = Math.sin(curRotY)
      const cosZ = Math.cos(curRotZ), sinZ = Math.sin(curRotZ)

      // Transform 3D point (X, Y, Z rotation)
      const transform3D = (p, radiusOffset = 0) => {
        let x = p.x * (1 + radiusOffset)
        let y = p.y * (1 + radiusOffset)
        let z = p.z * (1 + radiusOffset)

        // Rotation around Y
        let x1 = x * cosY + z * sinY
        let y1 = y
        let z1 = -x * sinY + z * cosY

        // Rotation around X
        let x2 = x1
        let y2 = y1 * cosX - z1 * sinX
        let z2 = y1 * sinX + z1 * cosX

        // Rotation around Z
        let x3 = x2 * cosZ - y2 * sinZ
        let y3 = x2 * sinZ + y2 * cosZ
        let z3 = z2

        return { x: x3, y: y3, z: z3 }
      }

      // Center and dimensions
      const dpr = window.devicePixelRatio || 1
      const w = size
      const h = size
      if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
        canvas.width = w * dpr
        canvas.height = h * dpr
      }

      ctx.save()
      ctx.scale(dpr, dpr)
      ctx.clearRect(0, 0, w, h)

      const cx = w / 2
      const cy = h / 2

      // Base radius of the 3D sphere
      const baseRadius = 56 * (1 + Math.sin(time * pulseFreq) * pulseAmp)
      const fov = 280 // Perspective distance

      // Project 3D point to 2D screen
      const project = (p3d) => {
        const scale = fov / (fov + p3d.z * baseRadius)
        return {
          sx: cx + p3d.x * baseRadius * scale,
          sy: cy + p3d.y * baseRadius * scale,
          scale,
          z: p3d.z, // Normalized depth [-1 to 1]
        }
      }

      // ----------------------------------------------------
      // 1. Central Holographic Core Glow (Atmosphere)
      // ----------------------------------------------------
      const coreGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, baseRadius * 1.1)
      coreGrad.addColorStop(0, `${color}40`)
      coreGrad.addColorStop(0.35, `${color}18`)
      coreGrad.addColorStop(0.7, `${color}06`)
      coreGrad.addColorStop(1, 'transparent')

      ctx.fillStyle = coreGrad
      ctx.beginPath()
      ctx.arc(cx, cy, baseRadius * 1.1, 0, Math.PI * 2)
      ctx.fill()

      // Inner pulsating reactor orb inside the sphere
      const innerCoreR = Math.max(4, 14 + Math.sin(time * (pulseFreq * 1.5)) * 4)
      const innerGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, innerCoreR)
      innerGrad.addColorStop(0, '#ffffff')
      innerGrad.addColorStop(0.4, color)
      innerGrad.addColorStop(0.9, `${color}66`)
      innerGrad.addColorStop(1, 'transparent')

      ctx.fillStyle = innerGrad
      ctx.beginPath()
      ctx.arc(cx, cy, innerCoreR, 0, Math.PI * 2)
      ctx.fill()

      // ----------------------------------------------------
      // 2. Latitude & Longitude Wireframe Rings
      // ----------------------------------------------------
      ctx.lineWidth = 0.8

      // Draw latitude rings
      latitudeRings.forEach((ring) => {
        ctx.beginPath()
        let first = true
        let avgZ = 0
        ring.forEach((p) => {
          const p3d = transform3D(p)
          avgZ += p3d.z
          const pr = project(p3d)
          if (first) {
            ctx.moveTo(pr.sx, pr.sy)
            first = false
          } else {
            ctx.lineTo(pr.sx, pr.sy)
          }
        })
        avgZ /= ring.length
        // Dynamic ring opacity based on Z depth
        const ringAlpha = Math.max(0.08, 0.22 + avgZ * 0.18)
        ctx.strokeStyle = `${color}${Math.round(ringAlpha * 255).toString(16).padStart(2, '0')}`
        ctx.stroke()
      })

      // Draw longitude rings
      longitudeRings.forEach((ring) => {
        ctx.beginPath()
        let first = true
        let avgZ = 0
        ring.forEach((p) => {
          const p3d = transform3D(p)
          avgZ += p3d.z
          const pr = project(p3d)
          if (first) {
            ctx.moveTo(pr.sx, pr.sy)
            first = false
          } else {
            ctx.lineTo(pr.sx, pr.sy)
          }
        })
        avgZ /= ring.length
        const ringAlpha = Math.max(0.06, 0.18 + avgZ * 0.15)
        ctx.strokeStyle = `${color}${Math.round(ringAlpha * 255).toString(16).padStart(2, '0')}`
        ctx.stroke()
      })

      // ----------------------------------------------------
      // 3. Transform & Project Surface Nodes (Fibonacci Lattice)
      // ----------------------------------------------------
      const projectedNodes = basePoints.map((pt) => {
        // Dynamic ripple wave across the sphere surface
        let offset = 0
        if (rippleAmp > 0) {
          offset = Math.sin(pt.y * 6 + time * 8) * rippleAmp
        }
        const p3d = transform3D(pt, offset)
        const pr = project(p3d)
        return {
          ...pt,
          p3d,
          ...pr,
        }
      })

      // ----------------------------------------------------
      // 4. Draw Geodesic Connective Lines Between Nodes
      // ----------------------------------------------------
      connections.forEach(([i, j]) => {
        const n1 = projectedNodes[i]
        const n2 = projectedNodes[j]

        // Depth of connection
        const avgZ = (n1.z + n2.z) / 2
        // Only show lines mostly on the front / visible hemisphere with smooth falloff
        const lineAlpha = (avgZ + 0.9) / 1.9 * 0.35

        if (lineAlpha > 0.04) {
          ctx.beginPath()
          ctx.moveTo(n1.sx, n1.sy)
          ctx.lineTo(n2.sx, n2.sy)
          const hexAlpha = Math.min(255, Math.max(0, Math.round(lineAlpha * 255)))
            .toString(16)
            .padStart(2, '0')
          ctx.strokeStyle = `${color}${hexAlpha}`
          ctx.lineWidth = avgZ > 0 ? 0.75 : 0.45
          ctx.stroke()
        }
      })

      // ----------------------------------------------------
      // 5. Draw Random Thinking Sparks / Lightning Arcs
      // ----------------------------------------------------
      if (sparkChance > 0 && Math.random() < sparkChance) {
        const i1 = Math.floor(Math.random() * projectedNodes.length)
        const i2 = Math.floor(Math.random() * projectedNodes.length)
        const n1 = projectedNodes[i1]
        const n2 = projectedNodes[i2]
        if (n1.z > -0.2 && n2.z > -0.2) {
          ctx.beginPath()
          ctx.moveTo(n1.sx, n1.sy)
          // Jagged mid point
          const midX = (n1.sx + n2.sx) / 2 + (Math.random() - 0.5) * 12
          const midY = (n1.sy + n2.sy) / 2 + (Math.random() - 0.5) * 12
          ctx.lineTo(midX, midY)
          ctx.lineTo(n2.sx, n2.sy)
          ctx.strokeStyle = '#ffffff'
          ctx.lineWidth = 1.4
          ctx.stroke()
        }
      }

      // ----------------------------------------------------
      // 6. Draw 3D Surface Nodes (Depth Sorted)
      // ----------------------------------------------------
      // Sort back-to-front
      const sortedNodes = [...projectedNodes].sort((a, b) => a.z - b.z)

      sortedNodes.forEach((node) => {
        // Node size based on perspective scale and depth
        const isFront = node.z > 0
        const nodeRadius = isFront
          ? Math.max(1.2, 2.2 * node.scale)
          : Math.max(0.6, 1.2 * node.scale)

        const alpha = Math.max(0.12, (node.z + 1) / 2)

        ctx.beginPath()
        ctx.arc(node.sx, node.sy, nodeRadius, 0, Math.PI * 2)

        if (isFront) {
          // Front nodes get a crisp neon glow
          ctx.fillStyle = node.z > 0.6 ? '#ffffff' : color
          ctx.shadowBlur = 6 * node.scale
          ctx.shadowColor = color
        } else {
          ctx.fillStyle = `${color}${Math.round(alpha * 180).toString(16).padStart(2, '0')}`
          ctx.shadowBlur = 0
        }

        ctx.fill()
        ctx.shadowBlur = 0 // Reset shadow blur
      })

      // ----------------------------------------------------
      // 7. Outer 3D Orbiting Satellite Particles
      // ----------------------------------------------------
      const numSatellites = 3
      for (let s = 0; s < numSatellites; s++) {
        const satAngle = time * (1.2 + s * 0.4) + s * ((Math.PI * 2) / numSatellites)
        const satTilt = 0.5 + s * 0.7
        const satR = 1.28 + s * 0.1

        const sp = {
          x: Math.cos(satAngle) * satR,
          y: Math.sin(satAngle) * Math.sin(satTilt) * satR,
          z: Math.sin(satAngle) * Math.cos(satTilt) * satR,
        }

        const sp3d = transform3D(sp)
        const spr = project(sp3d)

        const satAlpha = (sp3d.z + 1) / 2
        ctx.beginPath()
        ctx.arc(spr.sx, spr.sy, Math.max(1.2, 2.5 * spr.scale), 0, Math.PI * 2)
        ctx.fillStyle = sp3d.z > 0 ? '#ffffff' : color
        ctx.shadowBlur = 8
        ctx.shadowColor = color
        ctx.fill()
        ctx.shadowBlur = 0
      }

      ctx.restore()

      animFrameId.current = requestAnimationFrame(render)
    }

    render()

    return () => {
      if (animFrameId.current) {
        cancelAnimationFrame(animFrameId.current)
      }
      if (parent) {
        parent.removeEventListener('mousemove', handleMouseMove)
        parent.removeEventListener('mouseleave', handleMouseLeave)
      }
    }
  }, [state, color, size])

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: size,
        height: size,
        pointerEvents: 'none',
        zIndex: 2,
      }}
    />
  )
}
