import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  BRAND_LOGO_ASPECT_RATIO,
  BRAND_LOGO_SRC,
  HOVER_BRAND_LOGO_SRC,
  loadTransparentBrandLogoCanvas,
} from '../utils/brandLogoKeying';
import { BrandLogo24 } from './BrandLogo24';

const _vec3 = new THREE.Vector3();
const _drawSize = new THREE.Vector2();

export interface HeroScene3DInteraction {
  hovered: boolean;
  nx: number;
  ny: number;
  scrollProgress: number;
  portalNormX?: number;
  portalNormY?: number;
  portalRadiusPx?: number;
}

interface HeroScene3DProps {
  active?: boolean;
  interactionRef?: React.RefObject<HeroScene3DInteraction | null>;
}

export function HeroScene3D({ active = true, interactionRef }: HeroScene3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef(active);
  const externalInteractionRef = useRef(interactionRef);
  externalInteractionRef.current = interactionRef;
  const wakeUpRef = useRef<(() => void) | null>(null);
  const [webglReady, setWebglReady] = useState(true);

  useEffect(() => {
    activeRef.current = active;
    if (active && wakeUpRef.current) {
      wakeUpRef.current();
    }
  }, [active]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const isSoftwareGl = (() => {
      try {
        const probeCanvas = document.createElement('canvas');
        const gl = probeCanvas.getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglReady(false);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);

    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x061426, 0.045);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 100);
    camera.position.set(0, 0.2, 10.5);

    // Three-point + hemisphere studio lighting
    const hemiLight = new THREE.HemisphereLight(0xa5dfff, 0x061426, 0.75);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xf5faff, 2.2);
    keyLight.position.set(5, 6, 7);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x35b9ff, 2.6);
    rimLight.position.set(-6, -3, -4);
    scene.add(rimLight);

    const accentPoint = new THREE.PointLight(0x087bcb, 12, 22, 1.6);
    accentPoint.position.set(2.5, 1.5, 4);
    scene.add(accentPoint);

    // Composite Hero Sculpture: Chrome-Blue "24" + Framing Rings + Optical Spheres
    const heroGroup = new THREE.Group();
    heroGroup.position.set(2.55, -0.05, -0.35);
    scene.add(heroGroup);

    const chromeBlueMat = new THREE.MeshPhysicalMaterial({
      color: 0x087bcb,
      metalness: 0.92,
      roughness: 0.14,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      anisotropy: 0.75,
      emissive: 0x061426,
      emissiveIntensity: 0.35,
    });

    const neonTrimMat = new THREE.MeshStandardMaterial({
      color: 0x35b9ff,
      metalness: 0.4,
      roughness: 0.2,
      emissive: 0x35b9ff,
      emissiveIntensity: 0.65,
    });

    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xa5dfff,
      metalness: 0.05,
      roughness: 0.08,
      transmission: isSoftwareGl ? 0 : 0.9,
      transparent: true,
      opacity: isSoftwareGl ? 0.42 : 1,
      ior: 1.55,
      thickness: 1.2,
      clearcoat: 1.0,
    });

    // Multi-layered 3D sculptural display of the main Creative 24 logo asset
    const logoWidth = 4.05;
    const logoHeight = logoWidth / BRAND_LOGO_ASPECT_RATIO;
    const logoGeo = new THREE.PlaneGeometry(logoWidth, logoHeight);

    const logoFrontMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xffffff,
      emissiveIntensity: 0.28,
      roughness: 0.25,
      metalness: 0.15,
      transparent: true,
      alphaTest: 0.08,
      side: THREE.DoubleSide,
      visible: false,
    });

    const logoRimMat = new THREE.MeshBasicMaterial({
      color: 0x35b9ff,
      transparent: true,
      opacity: 0.68,
      alphaTest: 0.08,
      side: THREE.DoubleSide,
      visible: false,
    });

    const logoBackMat = new THREE.MeshBasicMaterial({
      color: 0x091c36,
      transparent: true,
      opacity: 0.92,
      alphaTest: 0.08,
      side: THREE.DoubleSide,
      visible: false,
    });

    const logoCluster = new THREE.Group();
    logoCluster.position.set(0.25, 0.15, 0.06);

    const logoFrontMesh = new THREE.Mesh(logoGeo, logoFrontMat);
    logoFrontMesh.position.set(0, 0, 0.14);
    logoCluster.add(logoFrontMesh);

    const logoRimMesh = new THREE.Mesh(logoGeo, logoRimMat);
    logoRimMesh.position.set(0, 0, 0.02);
    logoRimMesh.scale.setScalar(1.028);
    logoCluster.add(logoRimMesh);

    const logoBackMesh = new THREE.Mesh(logoGeo, logoBackMat);
    logoBackMesh.position.set(0, 0, -0.12);
    logoBackMesh.scale.setScalar(1.045);
    logoCluster.add(logoBackMesh);

    const logoHoverMat = new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: null },
        uPortalCenter: { value: new THREE.Vector2(0, 0) },
        uPortalRadius: { value: 0 },
        uOpacity: { value: 0 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D uMap;
        uniform vec2 uPortalCenter;
        uniform float uPortalRadius;
        uniform float uOpacity;
        varying vec2 vUv;
        void main() {
          if (uPortalRadius <= 1.0 || uOpacity <= 0.01) discard;
          float dist = distance(gl_FragCoord.xy, uPortalCenter);
          if (dist > uPortalRadius) discard;
          vec4 tex = texture2D(uMap, vUv);
          if (tex.a < 0.08) discard;
          float edgeFade = 1.0 - smoothstep(max(0.0, uPortalRadius - 2.0), uPortalRadius, dist);
          gl_FragColor = vec4(tex.rgb, tex.a * edgeFade * uOpacity);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      visible: false,
    });

    const logoHoverMesh = new THREE.Mesh(logoGeo, logoHoverMat);
    logoHoverMesh.position.set(0, 0, 0.155);
    logoCluster.add(logoHoverMesh);

    heroGroup.add(logoCluster);

    let logoTexture: THREE.CanvasTexture | null = null;
    let hoverLogoTexture: THREE.CanvasTexture | null = null;

    loadTransparentBrandLogoCanvas(BRAND_LOGO_SRC)
      .then((canvas) => {
        if (disposed) return;
        logoTexture = new THREE.CanvasTexture(canvas);
        logoTexture.colorSpace = THREE.SRGBColorSpace;
        logoTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();
        logoTexture.needsUpdate = true;

        logoFrontMat.map = logoTexture;
        logoFrontMat.emissiveMap = logoTexture;
        logoFrontMat.visible = true;
        logoFrontMat.needsUpdate = true;

        logoRimMat.map = logoTexture;
        logoRimMat.visible = true;
        logoRimMat.needsUpdate = true;

        logoBackMat.map = logoTexture;
        logoBackMat.visible = true;
        logoBackMat.needsUpdate = true;

        renderer.render(scene, camera);
      })
      .catch(() => {});

    loadTransparentBrandLogoCanvas(HOVER_BRAND_LOGO_SRC)
      .then((canvas) => {
        if (disposed) return;
        hoverLogoTexture = new THREE.CanvasTexture(canvas);
        hoverLogoTexture.colorSpace = THREE.SRGBColorSpace;
        hoverLogoTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();
        hoverLogoTexture.needsUpdate = true;

        logoHoverMat.uniforms.uMap.value = hoverLogoTexture;
        logoHoverMat.visible = true;
        logoHoverMat.needsUpdate = true;

        renderer.render(scene, camera);
      })
      .catch(() => {});


    // Outer cinema aperture torus rings
    const outerRingGeo = new THREE.TorusGeometry(2.85, 0.04, 16, 84);
    const outerRing = new THREE.Mesh(outerRingGeo, neonTrimMat);
    outerRing.position.set(0.25, 0.15, -0.3);
    outerRing.rotation.set(0.35, -0.25, 0);
    heroGroup.add(outerRing);

    const innerRingGeo = new THREE.TorusGeometry(2.35, 0.025, 16, 72);
    const innerRingMat = new THREE.MeshStandardMaterial({
      color: 0x103b70,
      metalness: 0.85,
      roughness: 0.25,
    });
    const innerRing = new THREE.Mesh(innerRingGeo, innerRingMat);
    innerRing.position.set(0.25, 0.15, 0.35);
    innerRing.rotation.set(-0.42, 0.32, 0.2);
    heroGroup.add(innerRing);

    // Orbiting glass spheres & geometric crystal sculptures
    const orbitGroup = new THREE.Group();
    heroGroup.add(orbitGroup);

    const sphereGeo = new THREE.SphereGeometry(0.34, 24, 24);
    const crystalGeo = new THREE.OctahedronGeometry(0.28, 0);
    const orbitNodes: Array<{ mesh: THREE.Mesh; radius: number; speed: number; phase: number; yAmp: number }> = [];

    const specs = [
      { geo: sphereGeo, mat: glassMat, radius: 3.1, speed: 0.35, phase: 0.4, yAmp: 0.45 },
      { geo: crystalGeo, mat: chromeBlueMat, radius: 2.6, speed: -0.45, phase: 2.2, yAmp: 0.55 },
      { geo: sphereGeo, mat: glassMat, radius: 3.55, speed: 0.28, phase: 4.1, yAmp: 0.35 },
      { geo: crystalGeo, mat: neonTrimMat, radius: 2.25, speed: -0.52, phase: 5.3, yAmp: 0.3 },
    ];

    for (const spec of specs) {
      const mesh = new THREE.Mesh(spec.geo, spec.mat);
      mesh.scale.setScalar(spec.geo === sphereGeo ? 0.9 : 1.0);
      orbitGroup.add(mesh);
      orbitNodes.push({
        mesh,
        radius: spec.radius,
        speed: spec.speed,
        phase: spec.phase,
        yAmp: spec.yAmp,
      });
    }

    // Glowing blue particle cosmos
    const particleCount = 260;
    const particlePositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      particlePositions[i * 3] = (Math.random() - 0.5) * 20;
      particlePositions[i * 3 + 1] = (Math.random() - 0.5) * 12;
      particlePositions[i * 3 + 2] = (Math.random() - 0.5) * 10 - 2;
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
    const particleMat = new THREE.PointsMaterial({
      color: 0xa5dfff,
      size: 0.055,
      transparent: true,
      opacity: 0.65,
      sizeAttenuation: true,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let targetMouseX = 0;
    let targetMouseY = 0;
    let currentMouseX = 0;
    let currentMouseY = 0;
    let scrollFactor = 0;

    const onPointerMove = (e: PointerEvent) => {
      targetMouseX = (e.clientX / window.innerWidth - 0.5) * 2;
      targetMouseY = (e.clientY / window.innerHeight - 0.5) * 2;
    };

    const onScroll = () => {
      scrollFactor = Math.min(window.scrollY / Math.max(window.innerHeight, 1), 1.5);
    };

    let baseGroupScale = 0.94;
    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      // Responsive positioning: tuck sculpture cleanly below copy & buttons on narrow viewports
      if (w < 900) {
        heroGroup.position.set(0.15, -2.55, -2.4);
        baseGroupScale = 0.50;
      } else {
        heroGroup.position.set(2.55, -0.05, -0.35);
        baseGroupScale = 0.94;
      }
      heroGroup.scale.setScalar(baseGroupScale);
      renderer.render(scene, camera);
    };

    onResize();
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglReady(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    let frameId = 0;
    let disposed = false;
    const startTime = performance.now();
    let lastTime = startTime;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    let hasWarmedUp = false;
    let hoverMix = 0;
    let ringPhase = 0;

    const tick = () => {
      if (disposed) return;
      if (!activeRef.current && hasWarmedUp) {
        frameId = 0;
        return;
      }
      hasWarmedUp = true;

      const now = performance.now();
      const delta = Math.min((now - lastTime) / 1000, 0.1);
      const elapsed = (now - startTime) / 1000;
      lastTime = now;

      const external = externalInteractionRef.current?.current;
      const isHovered = Boolean(external?.hovered);
      const extScroll = external?.scrollProgress ?? 0;

      if (external) {
        targetMouseX = (external.nx - 0.5) * 2;
        targetMouseY = (external.ny - 0.5) * 2;
      }

      currentMouseX = THREE.MathUtils.damp(currentMouseX, targetMouseX, 5.5, delta);
      currentMouseY = THREE.MathUtils.damp(currentMouseY, targetMouseY, 5.5, delta);
      hoverMix = THREE.MathUtils.damp(hoverMix, isHovered ? 1 : 0, 6.0, delta);

      const effectiveScroll = Math.max(scrollFactor, extScroll * 1.35);

      // Keep "24" always facing forward with heightened kinetic response on hover & scroll
      const swayY = reducedMotion ? 0 : Math.sin(elapsed * 0.55) * (0.24 + 0.1 * hoverMix);
      const scrollTwist = Math.sin(effectiveScroll * Math.PI * 1.5) * 0.34;
      heroGroup.rotation.y =
        swayY + currentMouseX * (0.22 + 0.28 * hoverMix) + scrollTwist;
      heroGroup.rotation.x =
        -currentMouseY * (0.14 + 0.2 * hoverMix) + Math.min(effectiveScroll * 0.14, 0.22);

      const targetScale = baseGroupScale * (1 + 0.08 * hoverMix + 0.04 * Math.sin(effectiveScroll * Math.PI));
      heroGroup.scale.setScalar(targetScale);

      ringPhase += delta * (0.18 + 0.38 * hoverMix + 0.25 * Math.min(effectiveScroll, 1));
      outerRing.rotation.z = ringPhase;
      innerRing.rotation.z = -ringPhase * 1.35;
      innerRing.position.z = 0.35 + 0.26 * hoverMix + 0.18 * Math.sin(effectiveScroll * Math.PI);

      neonTrimMat.emissiveIntensity = 0.65 + 0.72 * hoverMix + 0.25 * Math.sin(effectiveScroll * Math.PI);
      accentPoint.intensity = 12 + 12 * hoverMix;

      for (const node of orbitNodes) {
        const angle = elapsed * (node.speed * (1 + 0.65 * hoverMix)) + node.phase + effectiveScroll * 1.2;
        const radialBoost = 1 + 0.08 * hoverMix;
        _vec3.set(
          Math.cos(angle) * node.radius * radialBoost + 0.25,
          Math.sin(angle * 1.4) * node.yAmp * radialBoost,
          Math.sin(angle) * node.radius * 0.65,
        );
        node.mesh.position.copy(_vec3);
        node.mesh.rotation.y += delta * (0.6 + 0.8 * hoverMix);
        node.mesh.rotation.x += delta * (0.4 + 0.6 * hoverMix);
      }

      particles.rotation.y = elapsed * 0.025 + currentMouseX * 0.07 + effectiveScroll * 0.35;
      particles.rotation.x = currentMouseY * 0.04;

      renderer.getDrawingBufferSize(_drawSize);
      const cssWidth = Math.max(container.clientWidth || window.innerWidth, 1);
      const dprScale = _drawSize.x / cssWidth;
      const portalRadiusCss = external?.portalRadiusPx ?? 0;
      const portalRadiusDb = portalRadiusCss * dprScale;
      const portalCenterXDb = (external?.portalNormX ?? 0.72) * _drawSize.x;
      const portalCenterYDb = (1 - (external?.portalNormY ?? 0.5)) * _drawSize.y;

      logoHoverMat.uniforms.uPortalCenter.value.set(portalCenterXDb, portalCenterYDb);
      logoHoverMat.uniforms.uPortalRadius.value = portalRadiusDb;
      logoHoverMat.uniforms.uOpacity.value = portalRadiusDb > 2 ? 1.0 : 0.0;

      renderer.render(scene, camera);

      if (reducedMotion || !activeRef.current) {
        frameId = 0;
        return;
      }
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    wakeUpRef.current = () => {
      if (!disposed && frameId === 0) {
        lastTime = performance.now();
        tick();
      }
    };

    tick();

    return () => {
      disposed = true;
      wakeUpRef.current = null;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);

      logoGeo.dispose();
      outerRingGeo.dispose();
      innerRingGeo.dispose();
      sphereGeo.dispose();
      crystalGeo.dispose();
      particleGeo.dispose();
      logoTexture?.dispose();
      hoverLogoTexture?.dispose();
      logoFrontMat.dispose();
      logoRimMat.dispose();
      logoBackMat.dispose();
      logoHoverMat.dispose();
      chromeBlueMat.dispose();
      neonTrimMat.dispose();
      innerRingMat.dispose();
      glassMat.dispose();
      particleMat.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none" data-testid="hero-3d-canvas">
      <div ref={mountRef} className="h-full w-full" />
      {!webglReady && (
        <div className="absolute inset-0 flex items-center justify-end pr-16 opacity-80">
          <BrandLogo24 alt="24 Creative Space" className="h-44 w-auto" />
        </div>
      )}
    </div>
  );
}
