
import { useEffect, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import {
  Float,
  MeshDistortMaterial,
  Environment,
} from '@react-three/drei'

function MainObject() {
  const meshRef = useRef()
  const { size } = useThree()

  const objectScale = size.width < 600 ? 1.05 : 1.65

  useFrame((state, delta) => {
    if (!meshRef.current) return

    const time = state.clock.elapsedTime

    const targetY = time * 0.08 + state.pointer.x * 0.16
    const targetX =
      Math.sin(time * 0.25) * 0.08 -
      state.pointer.y * 0.08

    meshRef.current.rotation.y +=
      (targetY - meshRef.current.rotation.y) * delta * 1.5

    meshRef.current.rotation.x +=
      (targetX - meshRef.current.rotation.x) * delta * 1.5
  })

  return (
    <Float
      speed={0.7}
      rotationIntensity={0.08}
      floatIntensity={0.25}
    >
      <mesh ref={meshRef} scale={objectScale}>
        <torusKnotGeometry args={[0.8, 0.23, 180, 32, 2, 3]} />

        <MeshDistortMaterial
          color="#c99b4a"
          metalness={0.85}
          roughness={0.2}
          distort={0.12}
          speed={0.6}
        />
      </mesh>
    </Float>
  )
}

function Scene3D() {
  const containerRef = useRef(null)
  const [isVisible, setIsVisible] = useState(true)

  useEffect(() => {
    const element = containerRef.current

    if (!element) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsVisible(entry.isIntersecting)
      },
      {
        threshold: 0.01,
        rootMargin: '100px',
      }
    )

    observer.observe(element)

    return () => {
      observer.disconnect()
    }
  }, [])

  return (
    <div ref={containerRef} className="scene-3d">
      <Canvas
        camera={{ position: [0, 0, 5], fov: 45 }}
        frameloop={isVisible ? 'always' : 'never'}
      >
        <ambientLight intensity={0.7} />

        <directionalLight
          position={[4, 5, 3]}
          intensity={2.5}
          color="#fff0cf"
        />

        <pointLight
          position={[-4, -2, 2]}
          intensity={18}
          color="#a66b24"
        />

        <MainObject />

        <Environment preset="studio" />
      </Canvas>
    </div>
  )
}

export default Scene3D
