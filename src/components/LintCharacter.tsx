import React, { Component, Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { LintMode, LintTheme, Vector2 } from '../types/lint';

const MODEL_URL = '/models/cute-robot-character.glb';

// Module-level reusable math helpers (zero per-frame GC allocations)
const _targetTint = new THREE.Color();
const _targetRim = new THREE.Color();
const _black = new THREE.Color(0x000000);

// Probe software WebGL (SwiftShader / llvmpipe / WARP) once from renderer string
const isSoftwareGl: boolean = (() => {
  if (typeof document === 'undefined') return false;
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const rendererString = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererString);
  } catch {
    return false;
  }
})();

interface ModelErrorBoundaryState {
  hasError: boolean;
}

class ModelErrorBoundary extends Component<
  { children: React.ReactNode },
  ModelErrorBoundaryState
> {
  state: ModelErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ModelErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: unknown) {
    console.error('Failed to render 3D Lint model:', error);
  }

  render() {
    if (this.state.hasError) {
      return null;
    }
    return this.props.children;
  }
}

/**
 * Generates a lightweight procedural studio environment map via RoomEnvironment
 * so metallic/glossy surfaces on the GLB reflect cleanly with zero external HDR fetches.
 */
const StudioEnvironment: React.FC = () => {
  const { gl, scene } = useThree();

  useEffect(() => {
    const pmremGenerator = new THREE.PMREMGenerator(gl);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    const previousEnv = scene.environment;
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    return () => {
      if (scene.environment === envTarget.texture) {
        scene.environment = previousEnv;
      }
      envTarget.dispose();
    };
  }, [gl, scene]);

  return null;
};

interface RobotSceneProps {
  modeRef: React.MutableRefObject<LintMode>;
  lookRef: React.MutableRefObject<Vector2>;
  tiltRef: React.MutableRefObject<number>;
  hoveredRef: React.MutableRefObject<boolean>;
  thinkingRef: React.MutableRefObject<boolean>;
  tintHexRef: React.MutableRefObject<string>;
  rimHexRef: React.MutableRefObject<string>;
  clickTimeRef: React.MutableRefObject<number>;
  welcomeTimeRef: React.MutableRefObject<number>;
}

const RobotModel: React.FC<RobotSceneProps> = ({
  modeRef,
  lookRef,
  tiltRef,
  hoveredRef,
  thinkingRef,
  tintHexRef,
  rimHexRef,
  clickTimeRef,
  welcomeTimeRef,
}) => {
  const gltf = useGLTF(MODEL_URL);
  const rootRef = useRef<THREE.Group>(null);
  const rimLightRef = useRef<THREE.DirectionalLight>(null);
  const reducedMotionRef = useRef(
    typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  );

  // Clone the GLB scene and its PBR materials once so textures, normals, and roughness remain intact
  const { clonedScene, tintMaterials } = useMemo(() => {
    const clone = gltf.scene.clone(true);
    const materials: THREE.MeshStandardMaterial[] = [];

    // Compute bounding box to center and normalize the model height cleanly
    const box = new THREE.Box3().setFromObject(clone);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z) || 1;
    const normalizedScale = 1.92 / maxDim;

    clone.scale.setScalar(normalizedScale);
    clone.position.set(
      -center.x * normalizedScale,
      -center.y * normalizedScale,
      -center.z * normalizedScale
    );

    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = false;
        mesh.receiveShadow = false;
        mesh.frustumCulled = false;

        if (Array.isArray(mesh.material)) {
          mesh.material = mesh.material.map((mat) => {
            const clonedMat = mat.clone();
            if ((clonedMat as THREE.MeshStandardMaterial).isMeshStandardMaterial) {
              const std = clonedMat as THREE.MeshStandardMaterial;
              if (std.map) {
                std.map.colorSpace = THREE.SRGBColorSpace;
              }
              std.envMapIntensity = 0.85;
              materials.push(std);
            }
            return clonedMat;
          });
        } else if (mesh.material) {
          const clonedMat = mesh.material.clone();
          if ((clonedMat as THREE.MeshStandardMaterial).isMeshStandardMaterial) {
            const std = clonedMat as THREE.MeshStandardMaterial;
            if (std.map) {
              std.map.colorSpace = THREE.SRGBColorSpace;
            }
            std.envMapIntensity = 0.85;
            materials.push(std);
          }
          mesh.material = clonedMat;
        }
      }
    });

    return { clonedScene: clone, tintMaterials: materials };
  }, [gltf.scene]);

  // Apply initial theme color immediately on mount to avoid flash
  useEffect(() => {
    _targetTint.set(tintHexRef.current);
    for (const mat of tintMaterials) {
      mat.color.copy(_targetTint);
    }
    return () => {
      for (const mat of tintMaterials) {
        mat.dispose();
      }
    };
  }, [tintMaterials, tintHexRef]);

  useFrame((state, rawDelta) => {
    const group = rootRef.current;
    if (!group) return;

    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const mode = modeRef.current;
    const isSleeping = mode === 'sleep';
    const isHovered = hoveredRef.current;
    const isThinking = thinkingRef.current;
    const reduced = reducedMotionRef.current;

    // 1. Click pop reaction (squash & stretch + tiny hop)
    const nowMs = performance.now();
    const clickAge = (nowMs - clickTimeRef.current) / 1000;
    let clickHop = 0;
    let clickScaleX = 1;
    let clickScaleY = 1;
    let clickTwist = 0;
    if (clickTimeRef.current > 0 && clickAge >= 0 && clickAge < 0.42) {
      const p = clickAge / 0.42;
      const bounce = Math.sin(p * Math.PI) * Math.exp(-p * 3.2);
      clickHop = bounce * 0.22;
      clickScaleY = 1 + bounce * 0.12 - Math.sin(p * Math.PI * 2) * 0.04 * (1 - p);
      clickScaleX = 1 - bounce * 0.07 + Math.sin(p * Math.PI * 2) * 0.03 * (1 - p);
      clickTwist = Math.sin(p * Math.PI * 2) * 0.18 * (1 - p);
    }

    // 2. Welcome entrance animation (scale-in + joyful hop + greeting yaw wiggle)
    const welcomeAge = (nowMs - welcomeTimeRef.current) / 1000;
    let welcomeScale = 1;
    let welcomeHop = 0;
    let welcomeYaw = 0;
    if (welcomeTimeRef.current > 0 && welcomeAge >= 0 && welcomeAge < 1.35 && !reduced) {
      const wp = welcomeAge / 1.35;
      if (wp < 0.42) {
        const pop = wp / 0.42;
        const overshoot = 1 - Math.pow(1 - pop, 3);
        welcomeScale = 0.58 + overshoot * 0.49;
        welcomeHop = Math.sin(pop * Math.PI) * 0.26;
      } else {
        const settle = (wp - 0.42) / 0.58;
        welcomeScale = 1.07 - 0.07 * (1 - Math.pow(1 - settle, 2));
        welcomeHop = Math.sin(settle * Math.PI * 2) * 0.05 * (1 - settle);
      }
      welcomeYaw = Math.sin(wp * Math.PI * 4) * 0.34 * (1 - wp * 0.8);
    }

    // 3. Idle float, sleep sigh, and procedural orientation targets
    const bobSpeed = isSleeping ? 1.15 : isThinking ? 3.2 : 2.1;
    const bobAmp = reduced ? 0 : isSleeping ? 0.032 : 0.085;
    const idleBob = Math.sin(t * bobSpeed) * bobAmp;
    const breathe = reduced ? 1 : 1 + Math.sin(t * bobSpeed) * (isSleeping ? 0.022 : 0.014);

    const lookX = lookRef.current.x; // normalized -1..1
    const lookY = lookRef.current.y; // normalized -1..1
    const glideTiltRad = THREE.MathUtils.degToRad(tiltRef.current);

    const targetY = (isSleeping ? -0.13 : 0) + idleBob + clickHop + welcomeHop;

    const targetRotY = isSleeping
      ? -0.22 + (reduced ? 0 : Math.sin(t * 0.55) * 0.05)
      : lookX * 0.44 + (reduced ? 0 : Math.sin(t * 0.9) * 0.06) + welcomeYaw + clickTwist;

    const targetRotX = isSleeping
      ? 0.28 + (reduced ? 0 : Math.sin(t * 1.15) * 0.035)
      : lookY * 0.19 + (isThinking && !reduced ? Math.sin(t * 4.5) * 0.045 : 0);

    const targetRotZ = isSleeping
      ? -0.14
      : -glideTiltRad * 0.72 + (isHovered && !reduced ? Math.sin(t * 3.8) * 0.035 : 0);

    const hoverScale = isHovered && !isSleeping ? 1.06 : 1;
    const targetScaleX = breathe * hoverScale * welcomeScale * clickScaleX;
    const targetScaleY =
      (isSleeping ? breathe * 0.96 : breathe) * hoverScale * welcomeScale * clickScaleY;
    const targetScaleZ = breathe * hoverScale * welcomeScale * clickScaleX;

    // Frame-rate independent exponential damping for silky motion
    group.position.y = THREE.MathUtils.damp(group.position.y, targetY, 8.5, delta);
    group.rotation.y = THREE.MathUtils.damp(group.rotation.y, targetRotY, 7.5, delta);
    group.rotation.x = THREE.MathUtils.damp(group.rotation.x, targetRotX, 7.5, delta);
    group.rotation.z = THREE.MathUtils.damp(group.rotation.z, targetRotZ, 8.0, delta);

    group.scale.x = THREE.MathUtils.damp(group.scale.x, targetScaleX, 11, delta);
    group.scale.y = THREE.MathUtils.damp(group.scale.y, targetScaleY, 11, delta);
    group.scale.z = THREE.MathUtils.damp(group.scale.z, targetScaleZ, 11, delta);

    // 4. Smoothly transition material tint for Change Color menu (preserving all PBR textures)
    _targetTint.set(tintHexRef.current);
    const lerpAlpha = 1 - Math.exp(-7.5 * delta);
    const isDefaultTint = tintHexRef.current.toLowerCase() === '#ffffff';
    _targetRim.set(rimHexRef.current);
    for (const mat of tintMaterials) {
      mat.color.lerp(_targetTint, lerpAlpha);
      if (isDefaultTint) {
        mat.emissive.lerp(_black, lerpAlpha);
        mat.emissiveIntensity = THREE.MathUtils.damp(mat.emissiveIntensity, 0, 7, delta);
      } else {
        mat.emissive.lerp(_targetTint, lerpAlpha);
        mat.emissiveIntensity = THREE.MathUtils.damp(
          mat.emissiveIntensity,
          isSleeping ? 0.04 : 0.14,
          7,
          delta
        );
      }
    }

    // 5. Gently update themed rim light intensity and tint
    if (rimLightRef.current) {
      rimLightRef.current.color.lerp(_targetRim, lerpAlpha);
      const targetIntensity = isSleeping ? 0.22 : isThinking ? 1.65 : isHovered ? 1.45 : 1.15;
      rimLightRef.current.intensity = THREE.MathUtils.damp(
        rimLightRef.current.intensity,
        targetIntensity,
        6,
        delta
      );
    }
  });

  return (
    <>
      <StudioEnvironment />
      <hemisphereLight args={['#eef5ff', '#b8bec9', 0.82]} />
      <directionalLight position={[3.2, 4.4, 4.2]} color="#fff7ec" intensity={1.85} />
      <directionalLight position={[-3.8, 1.4, 2.2]} color="#dbeafe" intensity={0.78} />
      <directionalLight
        ref={rimLightRef}
        position={[0.4, 2.2, -3.5]}
        color={rimHexRef.current}
        intensity={1.15}
      />
      <group ref={rootRef} dispose={null}>
        <primitive object={clonedScene} />
      </group>
    </>
  );
};

export interface LintCharacterProps {
  theme: LintTheme;
  mode: LintMode;
  isThinking: boolean;
  isHovered: boolean;
  menuOpen: boolean;
  chatOpen: boolean;
  lookRef: React.MutableRefObject<Vector2>;
  tiltRef: React.MutableRefObject<number>;
  clickTimeRef: React.MutableRefObject<number>;
  welcomeTimeRef: React.MutableRefObject<number>;
  onClick: () => void;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
}

export const LintCharacter: React.FC<LintCharacterProps> = ({
  theme,
  mode,
  isThinking,
  isHovered,
  menuOpen,
  chatOpen,
  lookRef,
  tiltRef,
  clickTimeRef,
  welcomeTimeRef,
  onClick,
  onMouseEnter,
  onMouseLeave,
}) => {
  const isSleeping = mode === 'sleep';

  // Mirror React props into refs so useFrame reads latest state with zero re-render churn
  const modeRef = useRef<LintMode>(mode);
  const hoveredRef = useRef<boolean>(isHovered);
  const thinkingRef = useRef<boolean>(isThinking);
  const tintHexRef = useRef<string>(theme.modelTint);
  const rimHexRef = useRef<string>(theme.eyeGlow);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    hoveredRef.current = isHovered;
  }, [isHovered]);

  useEffect(() => {
    thinkingRef.current = isThinking;
  }, [isThinking]);

  useEffect(() => {
    tintHexRef.current = theme.modelTint;
    rimHexRef.current = theme.eyeGlow;
  }, [theme.modelTint, theme.eyeGlow]);

  const statusLabel = isSleeping
    ? 'sleeping'
    : mode === 'pinned'
      ? 'pinned at top'
      : 'following cursor';

  return (
    <button
      type="button"
      onClick={onClick}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      aria-label={`Lint companion robot, ${statusLabel}. Click to open commands menu`}
      aria-expanded={menuOpen || chatOpen}
      data-testid="lint-character"
      data-mode={mode}
      data-color={theme.id}
      className="group relative flex h-[118px] w-[118px] cursor-pointer select-none items-center justify-center rounded-full border-0 bg-transparent p-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 max-sm:h-[100px] max-sm:w-[100px]"
      style={{
        ['--tw-ring-color' as string]: theme.accent,
      }}
    >
      {/* Soft floating contact shadow underneath the 3D robot */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute bottom-[6px] left-1/2 h-[10px] w-[54px] -translate-x-1/2 rounded-full transition-all duration-300 ${
          isSleeping ? 'scale-x-110 opacity-20' : 'opacity-15 group-hover:opacity-25'
        }`}
        style={{
          background: 'radial-gradient(ellipse at center, rgba(15,23,42,0.55) 0%, transparent 72%)',
        }}
      />

      {/* Subtle hover aura matching the active theme */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-4 rounded-full opacity-0 transition-opacity duration-200 group-hover:opacity-45"
        style={{
          background: `radial-gradient(circle, ${theme.eyeGlow}55 0%, transparent 70%)`,
        }}
      />

      {/* Floating sleep Zzz glyphs */}
      {isSleeping && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-2 top-2 font-display text-xs font-semibold"
          style={{ color: theme.accentText }}
        >
          <span className="animate-lint-zzz-1 absolute right-3 top-3 text-[11px]">z</span>
          <span className="animate-lint-zzz-2 absolute right-1 top-1 text-[13px]">z</span>
          <span className="animate-lint-zzz-3 absolute right-4 -top-1 text-[10px]">Z</span>
        </div>
      )}

      {/* Transparent React Three Fiber viewport rendering the GLB model */}
      <div
        data-testid="lint-3d-viewport"
        className="pointer-events-none h-full w-full"
      >
        <ModelErrorBoundary>
          <Canvas
            gl={{
              alpha: true,
              antialias: !isSoftwareGl,
              powerPreference: 'high-performance',
              preserveDrawingBuffer: false,
            }}
            dpr={isSoftwareGl ? 1 : [1, 2]}
            camera={{ position: [0, 0.02, 3.42], fov: 36, near: 0.1, far: 30 }}
            style={{
              background: 'transparent',
              width: '100%',
              height: '100%',
              pointerEvents: 'none',
            }}
            onCreated={({ gl }) => {
              gl.outputColorSpace = THREE.SRGBColorSpace;
              gl.toneMapping = THREE.ACESFilmicToneMapping;
              gl.toneMappingExposure = 1.08;
              gl.setClearColor(0x000000, 0);
            }}
          >
            <Suspense fallback={null}>
              <RobotModel
                modeRef={modeRef}
                lookRef={lookRef}
                tiltRef={tiltRef}
                hoveredRef={hoveredRef}
                thinkingRef={thinkingRef}
                tintHexRef={tintHexRef}
                rimHexRef={rimHexRef}
                clickTimeRef={clickTimeRef}
                welcomeTimeRef={welcomeTimeRef}
              />
            </Suspense>
          </Canvas>
        </ModelErrorBoundary>
      </div>
    </button>
  );
};

useGLTF.preload(MODEL_URL);
