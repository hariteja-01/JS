const canvas = document.getElementById('webgl-canvas');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let THREE;

try {
  THREE = await import('three');
} catch (error) {
  document.documentElement.classList.add('webgl-unavailable');
}

if (THREE && canvas) {
  try {
    initScene(THREE);
  } catch (error) {
    document.documentElement.classList.add('webgl-unavailable');
  }
}

function initScene(THREE) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: false,
    powerPreference: 'low-power'
  });
  renderer.setClearColor(0x060811, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(52, 1, 0.1, 80);
  const clock = new THREE.Clock();
  const mouse = new THREE.Vector2();
  const cameraCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 8.4),
    new THREE.Vector3(1.4, 0.7, 7.6),
    new THREE.Vector3(-1.2, 1.1, 7.1),
    new THREE.Vector3(0.8, -0.5, 7.8),
    new THREE.Vector3(-0.7, 0.4, 6.9),
    new THREE.Vector3(1.1, 0.9, 7.4),
    new THREE.Vector3(0, 0, 8.1)
  ]);
  const lookCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.2, 0.1, 0),
    new THREE.Vector3(-0.2, 0.2, 0),
    new THREE.Vector3(0.1, -0.1, 0),
    new THREE.Vector3(0, 0.1, 0),
    new THREE.Vector3(0.2, 0, 0),
    new THREE.Vector3(0, 0, 0)
  ]);

  const backdropUniforms = {
    uTime: { value: 0 },
    uProgress: { value: 0 },
    uChapter: { value: 0 },
    uHeart: { value: 0 },
    uMouse: { value: mouse }
  };

  const backdrop = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      uniforms: backdropUniforms,
      depthTest: false,
      depthWrite: false,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position.xy, 0.9999, 1.0);
        }
      `,
      fragmentShader: `
        precision highp float;
        varying vec2 vUv;
        uniform float uTime;
        uniform float uProgress;
        uniform float uChapter;
        uniform float uHeart;
        uniform vec2 uMouse;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }
        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
                     mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
        }
        float fbm(vec2 p) {
          float value = 0.0;
          float amplitude = 0.5;
          for (int i = 0; i < 5; i++) {
            value += amplitude * noise(p);
            p = p * 2.03 + vec2(13.1, 7.7);
            amplitude *= 0.5;
          }
          return value;
        }
        void main() {
          vec2 uv = vUv;
          vec2 p = uv - 0.5;
          p.x *= 1.35;
          float drift = uTime * 0.012;
          float cloud = fbm(uv * 3.2 + vec2(drift, -drift * 0.6));
          float veil = fbm(uv * 5.0 + vec2(-drift * 0.7, drift) + cloud);
          vec3 midnight = vec3(0.0235, 0.0314, 0.0667);
          vec3 blue = vec3(0.0549, 0.0824, 0.1569);
          vec3 color = mix(midnight, blue, smoothstep(0.0, 1.0, uv.y));
          color += vec3(0.10, 0.065, 0.022) * cloud * 0.42;
          color += vec3(0.055, 0.025, 0.052) * veil * 0.35;
          float aurora = exp(-pow((uv.y - 0.56 - sin(uv.x * 4.0 + uTime * 0.05) * 0.08) * 3.4, 2.0));
          color += vec3(0.055, 0.095, 0.085) * aurora * (0.35 + cloud * 0.65);
          float goldHaze = exp(-length((uv - vec2(0.5 + uMouse.x * 0.03, 0.42 + uMouse.y * 0.02)) * vec2(1.1, 1.8)) * 3.2);
          color += vec3(0.12, 0.075, 0.025) * goldHaze * (0.45 + uHeart * 0.35);
          float vignette = smoothstep(0.95, 0.22, length(p));
          color *= 0.58 + vignette * 0.42;
          gl_FragColor = vec4(color, 1.0);
        }
      `
    })
  );
  backdrop.frustumCulled = false;
  backdrop.renderOrder = -100;
  scene.add(backdrop);

  const isMobile = window.innerWidth < 650;
  const particleCount = isMobile ? 460 : 920;
  const positions = new Float32Array(particleCount * 3);
  const heartPositions = new Float32Array(particleCount * 3);
  const seeds = new Float32Array(particleCount);
  const sizes = new Float32Array(particleCount);

  for (let i = 0; i < particleCount; i++) {
    const radius = 2.4 + Math.random() * 5.8;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = radius * Math.cos(phi) * 0.62;
    positions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta) * 0.55 - 1.5;

    const t = (i / particleCount) * Math.PI * 2;
    const hx = 16 * Math.pow(Math.sin(t), 3);
    const hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    const shell = 0.82 + Math.random() * 0.28;
    heartPositions[i * 3] = hx * 0.19 * shell;
    heartPositions[i * 3 + 1] = hy * 0.19 * shell;
    heartPositions[i * 3 + 2] = (Math.random() - 0.5) * 1.3;

    seeds[i] = Math.random();
    sizes[i] = 1.3 + Math.random() * 3.1;
  }

  const particleGeometry = new THREE.BufferGeometry();
  particleGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  particleGeometry.setAttribute('aHeart', new THREE.BufferAttribute(heartPositions, 3));
  particleGeometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
  particleGeometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

  const particleUniforms = {
    uTime: { value: 0 },
    uProgress: { value: 0 },
    uChapter: { value: 0 },
    uHeart: { value: 0 },
    uMouse: { value: mouse },
    uPixelRatio: { value: 1 },
    uMotion: { value: reducedMotion.matches ? 0 : 1 }
  };

  const particles = new THREE.Points(
    particleGeometry,
    new THREE.ShaderMaterial({
      uniforms: particleUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        precision highp float;
        attribute vec3 aHeart;
        attribute float aSeed;
        attribute float aSize;
        uniform float uTime;
        uniform float uProgress;
        uniform float uChapter;
        uniform float uHeart;
        uniform vec2 uMouse;
        uniform float uPixelRatio;
        uniform float uMotion;
        varying float vSeed;
        varying float vAlpha;
        varying float vHeart;
        void main() {
          vec3 p = position;
          float t = uTime * (0.11 + aSeed * 0.08);
          p.y += sin(t + aSeed * 24.0) * 0.34 * uMotion;
          p.x += cos(t * 0.73 + aSeed * 17.0) * 0.20 * uMotion;
          p.z += sin(t * 0.47 + aSeed * 11.0) * 0.16 * uMotion;

          if (uChapter < 2.0) {
            p.y += sin(uTime * 0.22 + aSeed * 6.283) * 0.28 * uMotion;
          } else if (uChapter > 2.5 && uChapter < 4.5) {
            p.x += sin(aSeed * 30.0 + uTime * 0.035) * 0.12 * uMotion;
          } else if (uChapter > 5.5 && uChapter < 7.5) {
            p.x += sin(p.y * 0.8 + uTime * 0.16) * 0.24 * uMotion;
          }

          float beat = 1.0 + sin(uTime * 2.45) * 0.038 * uHeart * uMotion;
          vec3 heart = aHeart * beat;
          p = mix(p, heart, uHeart);
          p.xy += uMouse * 0.22;
          p.x += sin(uTime * 0.08) * uProgress * 0.18 * uMotion;

          vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = aSize * uPixelRatio * (46.0 / max(1.0, -mvPosition.z));
          gl_Position = projectionMatrix * mvPosition;
          vSeed = aSeed;
          vHeart = uHeart;
          vAlpha = 0.42 + aSeed * 0.58;
        }
      `,
      fragmentShader: `
        precision highp float;
        uniform float uChapter;
        uniform float uHeart;
        varying float vSeed;
        varying float vAlpha;
        varying float vHeart;
        void main() {
          float d = length(gl_PointCoord - vec2(0.5));
          if (d > 0.5) discard;
          float core = smoothstep(0.5, 0.02, d);
          float halo = exp(-d * 9.0);
          vec3 amber = vec3(1.0, 0.67, 0.25);
          vec3 champagne = vec3(1.0, 0.88, 0.58);
          vec3 rose = vec3(1.0, 0.56, 0.62);
          vec3 celestial = vec3(0.62, 0.76, 1.0);
          vec3 color = mix(amber, champagne, vSeed);
          if (uChapter > 1.5 && uChapter < 4.5) color = mix(color, celestial, 0.28 + vSeed * 0.22);
          if (uChapter > 4.5 && uChapter < 7.5) color = mix(color, rose, 0.18 + vSeed * 0.24);
          color = mix(color, mix(champagne, rose, vSeed * 0.72), uHeart * 0.86);
          float alpha = (core * 0.82 + halo * 0.22) * vAlpha;
          gl_FragColor = vec4(color, alpha);
        }
      `
    })
  );
  particles.renderOrder = 2;
  scene.add(particles);

  const ringGroup = new THREE.Group();
  const ringMaterials = [];
  [
    [3.15, 0.10, 0.55, -0.20],
    [3.65, 0.075, -0.48, 0.36],
    [4.15, 0.055, 0.72, -0.12]
  ].forEach(([radius, opacity, rx, ry], index) => {
    const material = new THREE.MeshBasicMaterial({
      color: index === 1 ? 0xe8a0ae : 0xe8c675,
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.006, 5, 190), material);
    ring.rotation.set(rx, ry, index * 0.7);
    ring.userData.baseOpacity = opacity;
    ringMaterials.push(material);
    ringGroup.add(ring);
  });
  ringGroup.position.z = -0.8;
  scene.add(ringGroup);

  const constellationPositions = [];
  const constellationPoints = [];
  for (let i = 0; i < 54; i++) {
    constellationPoints.push(new THREE.Vector3(
      (Math.random() - 0.5) * 13,
      (Math.random() - 0.5) * 7,
      -2 - Math.random() * 5
    ));
  }
  for (let i = 0; i < constellationPoints.length; i++) {
    for (let j = i + 1; j < constellationPoints.length; j++) {
      if (constellationPoints[i].distanceTo(constellationPoints[j]) < 2.25) {
        constellationPositions.push(...constellationPoints[i].toArray(), ...constellationPoints[j].toArray());
      }
    }
  }
  const constellationGeometry = new THREE.BufferGeometry();
  constellationGeometry.setAttribute('position', new THREE.Float32BufferAttribute(constellationPositions, 3));
  const constellationMaterial = new THREE.LineBasicMaterial({
    color: 0xe8c675,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const constellation = new THREE.LineSegments(constellationGeometry, constellationMaterial);
  scene.add(constellation);

  const ribbonGroup = new THREE.Group();
  const ribbonMaterials = [];
  for (let i = 0; i < 3; i++) {
    const points = Array.from({ length: 7 }, (_, index) => new THREE.Vector3(
      -5 + index * 1.65,
      Math.sin(index * 0.9 + i * 1.8) * (0.8 + i * 0.18),
      -1.4 - i * 0.35
    ));
    const curve = new THREE.CatmullRomCurve3(points);
    const material = new THREE.MeshBasicMaterial({
      color: i === 1 ? 0xe8a0ae : 0xe8c675,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const ribbon = new THREE.Mesh(new THREE.TubeGeometry(curve, 90, 0.012, 4, false), material);
    ribbonGroup.add(ribbon);
    ribbonMaterials.push(material);
  }
  scene.add(ribbonGroup);

  let smoothProgress = 0;
  let smoothChapter = 0;
  let smoothHeart = 0;
  let elapsed = 0;

  function resize() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    camera.aspect = width / Math.max(1, height);
    camera.updateProjectionMatrix();
    particleUniforms.uPixelRatio.value = renderer.getPixelRatio();
    render();
  }

  function render() {
    if (document.hidden) return;
    const state = window.Playhead?.state;
    const progress = state ? state.progress : Math.min(1, window.scrollY / Math.max(1, document.documentElement.scrollHeight - window.innerHeight));
    const chapter = state ? state.activeSection : 0;
    const targetMouseX = state ? state.mouseX : 0;
    const targetMouseY = state ? state.mouseY : 0;
    const targetHeart = chapter >= 7 ? 1 : 0;

    const sceneEase = reducedMotion.matches ? 1 : 0.06;
    smoothProgress += (progress - smoothProgress) * sceneEase;
    smoothChapter += (chapter - smoothChapter) * sceneEase;
    smoothHeart += (targetHeart - smoothHeart) * sceneEase;
    mouse.x += (targetMouseX - mouse.x) * sceneEase;
    mouse.y += (targetMouseY - mouse.y) * sceneEase;
    if (!reducedMotion.matches) elapsed = clock.getElapsedTime();

    const cameraPoint = cameraCurve.getPointAt(Math.max(0, Math.min(1, smoothProgress)));
    camera.position.copy(cameraPoint);
    camera.position.x += mouse.x * 0.32;
    camera.position.y += mouse.y * 0.22;
    camera.lookAt(lookCurve.getPointAt(Math.max(0, Math.min(1, smoothProgress))));

    backdropUniforms.uTime.value = elapsed;
    backdropUniforms.uProgress.value = smoothProgress;
    backdropUniforms.uChapter.value = smoothChapter;
    backdropUniforms.uHeart.value = smoothHeart;
    particleUniforms.uTime.value = elapsed;
    particleUniforms.uProgress.value = smoothProgress;
    particleUniforms.uChapter.value = smoothChapter;
    particleUniforms.uHeart.value = smoothHeart;

    const constellationTarget = chapter >= 3 && chapter <= 4 ? 0.24 : 0;
    constellationMaterial.opacity += (constellationTarget - constellationMaterial.opacity) * 0.05;
    const ribbonTarget = chapter >= 5 && chapter <= 6 ? 0.20 : 0;
    ribbonMaterials.forEach((material, index) => {
      material.opacity += (ribbonTarget * (1 - index * 0.18) - material.opacity) * 0.05;
    });
    ringMaterials.forEach((material, index) => {
      const target = 0.055 + smoothHeart * (0.16 - index * 0.025) + smoothProgress * 0.025;
      material.opacity += (target - material.opacity) * 0.04;
    });
    ringGroup.rotation.z = elapsed * 0.018;
    ringGroup.rotation.y = Math.sin(elapsed * 0.07) * 0.08;
    ribbonGroup.position.y = Math.sin(elapsed * 0.12) * 0.12;

    renderer.render(scene, camera);
  }

  window.addEventListener('playhead:update', render, { passive: true });
  window.addEventListener('resize', resize, { passive: true });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) render(); });
  reducedMotion.addEventListener('change', () => {
    particleUniforms.uMotion.value = reducedMotion.matches ? 0 : 1;
    render();
  });

  window.Scene3D = {
    renderer,
    scene,
    camera,
    render,
    destroy() {
      window.removeEventListener('playhead:update', render);
      window.removeEventListener('resize', resize);
      scene.traverse(object => {
        object.geometry?.dispose?.();
        if (Array.isArray(object.material)) object.material.forEach(material => material.dispose());
        else object.material?.dispose?.();
      });
      renderer.dispose();
    }
  };

  resize();
  window.addEventListener('pagehide', () => window.Scene3D.destroy(), { once: true });
}
