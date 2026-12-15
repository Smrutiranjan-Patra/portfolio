import * as THREE from "three";

/**
 * The backdrop: a wireframe terrain that streams towards the camera, wireframe
 * polyhedra floating along the route, a particle field, and a horizon glow.
 *
 * Scroll flies the camera forward through it; the pointer adds parallax. All
 * geometry is generated here, so there are no model or texture downloads.
 *
 * The public surface is small on purpose: setProgress, setPointer, setAccent,
 * resize, dispose. React never touches three.js objects directly.
 */

const BG = 0x05070b;

const TILE_WIDTH = 100;
const TILE_LENGTH = 60;
const CAMERA_START_Z = 12;
const CAMERA_TRAVEL = 64; // how far the camera flies over the whole page

const smoothstep = (edge0, edge1, x) => {
  const t = Math.min(Math.max((x - edge0) / (edge1 - edge0), 0), 1);
  return t * t * (3 - 2 * t);
};

/**
 * Height of the terrain. Flat along the centre so the "road" stays clear,
 * rising into hills on both sides. Every z term has a whole number of periods
 * across TILE_LENGTH, so tiles join seamlessly end to end.
 */
const heightAt = (x, z) => {
  const valley = smoothstep(5, 30, Math.abs(x));
  const k = (Math.PI * 2) / TILE_LENGTH;
  const hills =
    Math.sin(z * k * 2 + x * 0.21) * 1.7 +
    Math.sin(z * k * 3 - x * 0.37) * 1.1 +
    Math.cos(z * k * 5 + x * 0.12) * 0.6 +
    2.4;
  return valley * hills * 1.9;
};

/** One tile of terrain: a line grid plus a dark occluder that hides lines behind hills. */
const buildTerrainTile = ({ cols, rows, lineMaterial, occluderMaterial }) => {
  const group = new THREE.Group();

  // Line grid: rows across x, columns along z.
  const positions = [];
  const point = (i, j) => {
    const x = (i / cols - 0.5) * TILE_WIDTH;
    const z = -(j / rows) * TILE_LENGTH;
    return [x, heightAt(x, z), z];
  };
  for (let j = 0; j <= rows; j += 1) {
    for (let i = 0; i < cols; i += 1) {
      positions.push(...point(i, j), ...point(i + 1, j));
    }
  }
  for (let i = 0; i <= cols; i += 1) {
    for (let j = 0; j < rows; j += 1) {
      positions.push(...point(i, j), ...point(i, j + 1));
    }
  }
  const lineGeometry = new THREE.BufferGeometry();
  lineGeometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  const lines = new THREE.LineSegments(lineGeometry, lineMaterial);
  lines.renderOrder = 1;

  // Occluder: the same surface as a solid, a hair lower, painted background colour.
  const occluderGeometry = new THREE.PlaneGeometry(TILE_WIDTH, TILE_LENGTH, cols, rows);
  occluderGeometry.rotateX(-Math.PI / 2);
  occluderGeometry.translate(0, 0, -TILE_LENGTH / 2);
  const attr = occluderGeometry.attributes.position;
  for (let v = 0; v < attr.count; v += 1) {
    attr.setY(v, heightAt(attr.getX(v), attr.getZ(v)) - 0.04);
  }
  occluderGeometry.computeVertexNormals();
  const occluder = new THREE.Mesh(occluderGeometry, occluderMaterial);

  group.add(occluder, lines);
  return group;
};

/** A soft radial glow, drawn into a canvas so no image needs downloading. */
const buildGlowTexture = () => {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, "rgba(255,255,255,1)");
  gradient.addColorStop(0.25, "rgba(255,255,255,0.45)");
  gradient.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
};

// Floating shapes: one passes the camera roughly per section.
const SHAPES = [
  { geometry: () => new THREE.IcosahedronGeometry(2.1, 1), position: [6.5, 4.6, 2], tone: "primary" },
  { geometry: () => new THREE.OctahedronGeometry(1.6, 0), position: [-7, 4.2, -12], tone: "secondary" },
  { geometry: () => new THREE.TorusKnotGeometry(1.1, 0.32, 90, 10), position: [7, 4.8, -26], tone: "primary" },
  { geometry: () => new THREE.DodecahedronGeometry(1.7, 0), position: [-6.5, 4.4, -40], tone: "secondary" },
  { geometry: () => new THREE.TorusGeometry(1.7, 0.45, 12, 36), position: [6, 4.2, -54], tone: "primary" },
];

export const createGridScene = (canvas, { accent, lowPower = false }) => {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: !lowPower,
    alpha: false,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lowPower ? 1.25 : 1.75));
  renderer.setClearColor(BG, 1);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(BG, 16, 78);

  const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 200);
  camera.position.set(0, 2.6, CAMERA_START_Z);

  const disposables = [];
  const track = (thing) => {
    disposables.push(thing);
    return thing;
  };

  // --- materials (colours are filled in by setAccent) ---------------------
  const lineMaterial = track(
    new THREE.LineBasicMaterial({ transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  const occluderMaterial = track(
    new THREE.MeshBasicMaterial({ color: BG, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 })
  );
  const edgeMaterials = {
    primary: track(new THREE.LineBasicMaterial({ transparent: true, opacity: 0.95 })),
    secondary: track(new THREE.LineBasicMaterial({ transparent: true, opacity: 0.95 })),
  };
  const fillMaterials = {
    primary: track(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.06, depthWrite: false })),
    secondary: track(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.06, depthWrite: false })),
  };
  const pointsMaterial = track(
    new THREE.PointsMaterial({ size: 0.09, sizeAttenuation: true, transparent: true, opacity: 0.85, depthWrite: false })
  );
  const glowTexture = track(buildGlowTexture());
  const glowMaterial = track(
    new THREE.SpriteMaterial({
      map: glowTexture,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    })
  );

  // --- terrain ------------------------------------------------------------
  const cols = lowPower ? 46 : 70;
  const rows = lowPower ? 26 : 40;
  const tiles = [0, 1].map((index) => {
    const tile = buildTerrainTile({ cols, rows, lineMaterial, occluderMaterial });
    tile.position.z = CAMERA_START_Z + 6 - index * TILE_LENGTH;
    tile.children.forEach((child) => track(child.geometry));
    scene.add(tile);
    return tile;
  });

  // --- floating shapes ------------------------------------------------------
  const shapes = SHAPES.map((spec, index) => {
    const base = track(spec.geometry());
    const edges = track(new THREE.EdgesGeometry(base, 1));
    const group = new THREE.Group();
    group.add(new THREE.Mesh(base, fillMaterials[spec.tone]));
    group.add(new THREE.LineSegments(edges, edgeMaterials[spec.tone]));
    group.position.set(...spec.position);
    group.userData = { baseY: spec.position[1], phase: index * 1.7, spin: 0.12 + index * 0.025 };
    scene.add(group);
    return group;
  });

  // --- particles ------------------------------------------------------------
  const count = lowPower ? 450 : 1100;
  const particlePositions = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    particlePositions[i * 3] = (Math.random() - 0.5) * 80;
    particlePositions[i * 3 + 1] = Math.random() * 22 + 0.5;
    particlePositions[i * 3 + 2] = CAMERA_START_Z + 10 - Math.random() * (CAMERA_TRAVEL + 70);
  }
  const particleGeometry = track(new THREE.BufferGeometry());
  particleGeometry.setAttribute("position", new THREE.BufferAttribute(particlePositions, 3));
  const particles = new THREE.Points(particleGeometry, pointsMaterial);
  scene.add(particles);

  // --- horizon glow ---------------------------------------------------------
  const glow = new THREE.Sprite(glowMaterial);
  glow.scale.set(90, 46, 1);
  scene.add(glow);

  // --- state ----------------------------------------------------------------
  let progress = 0;
  let cameraZ = CAMERA_START_Z;
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  const timer = new THREE.Timer();
  // Pauses the clock while the tab is hidden, so there is no jump on return.
  timer.connect(document);
  let frame = 0;
  let disposed = false;

  const setAccent = ({ primary, secondary }) => {
    const a = new THREE.Color(primary);
    const b = new THREE.Color(secondary);
    lineMaterial.color.copy(a);
    edgeMaterials.primary.color.copy(a);
    edgeMaterials.secondary.color.copy(b);
    fillMaterials.primary.color.copy(a);
    fillMaterials.secondary.color.copy(b);
    pointsMaterial.color.copy(b);
    glowMaterial.color.copy(a);
  };

  const resize = () => {
    const width = window.innerWidth;
    const height = window.innerHeight;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    // Narrow screens: pull back a little so the scene keeps its sense of space.
    camera.fov = width < 720 ? 70 : 58;
    camera.updateProjectionMatrix();
  };

  /** Keep the two terrain tiles leapfrogging so the ground never runs out. */
  const recycleTiles = () => {
    tiles.forEach((tile) => {
      while (tile.position.z - TILE_LENGTH > cameraZ + 8) {
        tile.position.z -= TILE_LENGTH * 2;
      }
      while (tile.position.z < cameraZ - TILE_LENGTH * 2 + 8) {
        tile.position.z += TILE_LENGTH * 2;
      }
    });
  };

  const render = (timestamp) => {
    frame = requestAnimationFrame(render);
    timer.update(timestamp);
    const dt = Math.min(timer.getDelta(), 0.05);
    const time = timer.getElapsed();

    // Ease the camera towards where scroll says it should be.
    const targetZ = CAMERA_START_Z - progress * CAMERA_TRAVEL;
    cameraZ += (targetZ - cameraZ) * Math.min(dt * 3.2, 1);
    pointer.x += (pointer.tx - pointer.x) * Math.min(dt * 2.5, 1);
    pointer.y += (pointer.ty - pointer.y) * Math.min(dt * 2.5, 1);

    camera.position.set(pointer.x * 1.4, 2.6 + pointer.y * 0.7 + Math.sin(time * 0.4) * 0.08, cameraZ);
    camera.lookAt(pointer.x * 0.5, 2 + pointer.y * 0.3, cameraZ - 20);

    // The ground streams towards you even when you are not scrolling.
    tiles.forEach((tile) => {
      tile.position.z += dt * (lowPower ? 2.2 : 3.2);
    });
    recycleTiles();

    shapes.forEach((shape) => {
      const { baseY, phase, spin } = shape.userData;
      shape.rotation.x += dt * spin;
      shape.rotation.y += dt * spin * 1.3;
      shape.position.y = baseY + Math.sin(time * 0.8 + phase) * 0.35;
    });

    particles.rotation.y = Math.sin(time * 0.05) * 0.05;
    glow.position.set(0, 9, cameraZ - 72);

    renderer.render(scene, camera);
  };

  setAccent(accent);
  resize();
  recycleTiles();
  render();

  return {
    /** 0 at the top of the page, 1 at the bottom. */
    setProgress(value) {
      progress = Math.min(Math.max(value, 0), 1);
    },
    /** Pointer position in -1..1 on both axes. */
    setPointer(x, y) {
      pointer.tx = x;
      pointer.ty = y;
    },
    setAccent,
    resize,
    dispose() {
      if (disposed) {
        return;
      }
      disposed = true;
      cancelAnimationFrame(frame);
      timer.dispose();
      disposables.forEach((thing) => thing.dispose());
      renderer.dispose();
    },
  };
};
