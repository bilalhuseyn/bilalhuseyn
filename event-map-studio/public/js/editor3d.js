// 3D event map editor (Three.js).
// Shapes: box / cylinder / cone / plane. Comments: clickable spheres in world.

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';

const container = document.getElementById('stage-3d');
let scene, camera, renderer, controls, transform;
let ground, raycaster, pointer;
let currentTool = null;
let selectedMesh = null;
let animating = false;

const objectMap = new Map();  // id -> mesh
const commentMap = new Map(); // id -> group

function waitForAppState() {
  if (typeof window.AppState === 'undefined') {
    setTimeout(waitForAppState, 20);
    return;
  }
  window.AppState.listen('ready', init);
}
waitForAppState();

function init() {
  const w = container.clientWidth || 800;
  const h = container.clientHeight || 600;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b1220);
  scene.fog = new THREE.Fog(0x0b1220, 120, 320);

  camera = new THREE.PerspectiveCamera(55, w / Math.max(h, 1), 0.1, 2000);
  camera.position.set(60, 70, 80);

  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(w, Math.max(h, 1));
  renderer.setPixelRatio(window.devicePixelRatio);
  container.appendChild(renderer.domElement);

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.target.set(0, 0, 0);

  // Lights
  scene.add(new THREE.AmbientLight(0xffffff, 0.5));
  const dir = new THREE.DirectionalLight(0xffffff, 0.9);
  dir.position.set(60, 100, 40);
  scene.add(dir);
  const dir2 = new THREE.DirectionalLight(0x93c5fd, 0.25);
  dir2.position.set(-50, 30, -40);
  scene.add(dir2);

  // Ground
  const settings = AppState.state.settings || {};
  const gw = settings.groundWidth || 80;
  const gd = settings.groundDepth || 60;
  const groundGeo = new THREE.PlaneGeometry(gw, gd);
  const groundColor = new THREE.Color(settings.groundColor || '#1f2937');
  const groundMat = new THREE.MeshStandardMaterial({
    color: groundColor,
    roughness: 0.95,
    metalness: 0
  });
  ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.userData.isGround = true;
  scene.add(ground);

  const gridSize = Math.max(gw, gd);
  const grid = new THREE.GridHelper(gridSize, gridSize / 4, 0x475569, 0x1f2937);
  grid.position.y = 0.01;
  scene.add(grid);

  // Raycaster
  raycaster = new THREE.Raycaster();
  pointer = new THREE.Vector2();

  // Transform controls
  transform = new TransformControls(camera, renderer.domElement);
  transform.addEventListener('dragging-changed', (e) => {
    controls.enabled = !e.value;
  });
  transform.addEventListener('objectChange', () => {
    if (!selectedMesh) return;
    const o = selectedMesh.userData.obj;
    o.x = selectedMesh.position.x;
    o.y = selectedMesh.position.y;
    o.z = selectedMesh.position.z;
    o.rotation = selectedMesh.rotation.y;
  });
  transform.addEventListener('mouseUp', () => {
    if (!selectedMesh) return;
    const o = selectedMesh.userData.obj;
    AppState.socket.emit('object:update', { view: '3d', object: o });
  });
  scene.add(transform);

  // Initial state
  AppState.state.objects3d.forEach(addObject);
  AppState.state.comments
    .filter((c) => c.view === '3d')
    .forEach(addCommentPin);

  // Tool buttons
  document.querySelectorAll('#toolbar-3d button[data-tool3d]').forEach((b) => {
    b.addEventListener('click', () => {
      // Picking a primitive tool always cancels any armed asset.
      if (window.AssetsUI) window.AssetsUI.disarm();
      currentTool = b.getAttribute('data-tool3d');
      document
        .querySelectorAll('#toolbar-3d button[data-tool3d]')
        .forEach((x) => x.classList.remove('active'));
      b.classList.add('active');
    });
  });

  document.getElementById('delete-3d').addEventListener('click', () => {
    if (!selectedMesh) return;
    const id = selectedMesh.userData.obj.id;
    AppState.socket.emit('object:delete', { view: '3d', id });
  });

  renderer.domElement.addEventListener('pointerdown', onPointerDown);

  // Live sync
  AppState.listen('object:add', ({ view, object }) => {
    if (view !== '3d') return;
    if (objectMap.has(object.id)) return;
    addObject(object);
    if (!AppState.state.objects3d.some((o) => o.id === object.id)) {
      AppState.state.objects3d.push(object);
    }
  });
  AppState.listen('object:update', ({ view, object }) => {
    if (view !== '3d') return;
    updateObject(object);
    const local = AppState.state.objects3d.find((o) => o.id === object.id);
    if (local) Object.assign(local, object);
  });
  AppState.listen('object:delete', ({ view, id }) => {
    if (view !== '3d') return;
    deleteObject(id);
    AppState.state.objects3d = AppState.state.objects3d.filter(
      (o) => o.id !== id
    );
  });
  AppState.listen('comment:add', (c) => {
    if (c.view !== '3d') return;
    if (!commentMap.has(c.id)) addCommentPin(c);
  });
  AppState.listen('comment:delete', ({ commentId }) => {
    const g = commentMap.get(commentId);
    if (g) {
      scene.remove(g);
      commentMap.delete(commentId);
    }
  });
  AppState.listen('comment:update', (c) => {
    if (!c || c.view !== '3d') return;
    const g = commentMap.get(c.id);
    if (!g) return;
    const mesh = g.children[0];
    if (mesh && mesh.material) {
      mesh.material.color.set(c.resolved ? '#4ade80' : c.color || '#f59e0b');
    }
  });

  new ResizeObserver(onResize).observe(container);
  window.addEventListener('resize', onResize);

  animating = true;
  animate();
}

function onResize() {
  if (!renderer || !camera) return;
  const w = container.clientWidth;
  const h = container.clientHeight;
  if (w <= 0 || h <= 0) return;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
}

function setPointerFromEvent(e) {
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
}

function onPointerDown(e) {
  if (e.button !== 0) return;
  if (transform.dragging) return;

  setPointerFromEvent(e);
  raycaster.setFromCamera(pointer, camera);

  // Armed asset takes precedence over the primitive tool palette.
  if (AppState.armedAsset) {
    const hits = raycaster.intersectObject(ground);
    if (!hits.length) return;
    placeArmedAsset(AppState.armedAsset, hits[0].point);
    return;
  }

  if (currentTool) {
    const hits = raycaster.intersectObject(ground);
    if (!hits.length) return;
    const p = hits[0].point;

    if (currentTool === 'comment') {
      const text = prompt('Yorumunuz:');
      if (text) {
        AppState.socket.emit('comment:add', {
          comment: { view: '3d', x: p.x, y: p.y + 2.5, z: p.z, text }
        });
      }
    } else {
      const color =
        document.getElementById('color-3d').value || '#f59e0b';
      const label = document.getElementById('label-3d').value || '';
      let obj = null;
      if (currentTool === 'box') {
        obj = {
          type: 'box',
          x: p.x,
          y: 2,
          z: p.z,
          w: 6,
          h: 4,
          d: 6,
          color,
          label,
          rotation: 0
        };
      } else if (currentTool === 'cylinder') {
        obj = {
          type: 'cylinder',
          x: p.x,
          y: 1.5,
          z: p.z,
          r: 2.5,
          h: 3,
          color,
          label,
          rotation: 0
        };
      } else if (currentTool === 'cone') {
        obj = {
          type: 'cone',
          x: p.x,
          y: 3,
          z: p.z,
          r: 3,
          h: 6,
          color,
          label,
          rotation: 0
        };
      } else if (currentTool === 'plane') {
        obj = {
          type: 'plane',
          x: p.x,
          y: 0.1,
          z: p.z,
          w: 10,
          d: 10,
          color,
          label,
          rotation: 0
        };
      }
      if (obj) {
        AppState.socket.emit('object:add', { view: '3d', object: obj });
      }
    }

    currentTool = null;
    document
      .querySelectorAll('#toolbar-3d button[data-tool3d]')
      .forEach((x) => x.classList.remove('active'));
    return;
  }

  // Selection
  const objMeshes = [...objectMap.values()];
  const hits = raycaster.intersectObjects(objMeshes, true);
  if (hits.length) {
    let mesh = hits[0].object;
    while (mesh.parent && !mesh.userData.obj) mesh = mesh.parent;
    if (mesh.userData.obj) {
      selectedMesh = mesh;
      transform.attach(mesh);
      return;
    }
  }

  const cmtGroups = [...commentMap.values()];
  const cmtHits = raycaster.intersectObjects(cmtGroups, true);
  if (cmtHits.length) {
    let g = cmtHits[0].object;
    while (g.parent && !g.userData.cmtId) g = g.parent;
    if (g.userData.cmtId && window.CommentsUI) {
      window.CommentsUI.openComment(g.userData.cmtId);
      return;
    }
  }

  selectedMesh = null;
  transform.detach();
}

function placeArmedAsset(asset, p) {
  const d3 = asset.d3 || {};
  const obj = {
    color: asset.color || '#f59e0b',
    label: asset.name || '',
    rotation: 0,
    ...d3,
    x: p.x,
    z: p.z
  };
  if (obj.y === undefined) obj.y = 0;
  AppState.socket.emit('object:add', { view: '3d', object: obj });
}

function addObject(o) {
  let geo = null;
  let heightForLabel = 1;

  if (o.type === 'box') {
    geo = new THREE.BoxGeometry(o.w, o.h, o.d);
    heightForLabel = o.h;
  } else if (o.type === 'cylinder') {
    geo = new THREE.CylinderGeometry(o.r, o.r, o.h, 32);
    heightForLabel = o.h;
  } else if (o.type === 'cone') {
    geo = new THREE.ConeGeometry(o.r, o.h, 32);
    heightForLabel = o.h;
  } else if (o.type === 'plane') {
    geo = new THREE.BoxGeometry(o.w, 0.15, o.d);
    heightForLabel = 0.2;
  } else {
    return;
  }

  const mat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(o.color || '#f59e0b'),
    roughness: 0.7,
    metalness: 0.05
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(o.x, o.y, o.z);
  mesh.rotation.y = o.rotation || 0;
  mesh.userData.obj = o;

  // Wireframe edge for visibility
  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(geo),
    new THREE.LineBasicMaterial({ color: 0xf8fafc, opacity: 0.25, transparent: true })
  );
  mesh.add(edges);

  if (o.label) {
    const sprite = makeLabelSprite(o.label);
    sprite.position.set(0, heightForLabel / 2 + 1.8, 0);
    mesh.add(sprite);
  }

  scene.add(mesh);
  objectMap.set(o.id, mesh);
}

function updateObject(o) {
  const mesh = objectMap.get(o.id);
  if (!mesh) return;
  mesh.position.set(o.x, o.y, o.z);
  if (o.rotation !== undefined) mesh.rotation.y = o.rotation;
  if (o.color && mesh.material) {
    mesh.material.color.set(o.color);
  }
  Object.assign(mesh.userData.obj, o);
}

function deleteObject(id) {
  const mesh = objectMap.get(id);
  if (!mesh) return;
  if (selectedMesh === mesh) {
    transform.detach();
    selectedMesh = null;
  }
  scene.remove(mesh);
  mesh.traverse((n) => {
    if (n.geometry) n.geometry.dispose();
    if (n.material) {
      if (Array.isArray(n.material)) n.material.forEach((m) => m.dispose());
      else n.material.dispose();
    }
  });
  objectMap.delete(id);
}

function addCommentPin(c) {
  const group = new THREE.Group();
  const sphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.85, 20, 20),
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(c.resolved ? '#4ade80' : c.color || '#f59e0b'),
      emissive: new THREE.Color(0x111111),
      roughness: 0.4
    })
  );
  group.add(sphere);
  // Pin stem
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, 2.5, 8),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc })
  );
  stem.position.y = -1.3;
  group.add(stem);

  group.position.set(c.x, c.y, c.z);
  group.userData.cmtId = c.id;
  scene.add(group);
  commentMap.set(c.id, group);
}

function makeLabelSprite(text) {
  const canvas = document.createElement('canvas');
  const size = 512;
  canvas.width = size;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = 'rgba(15,23,42,0.88)';
  ctx.fillRect(0, 0, size, 128);
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, size - 4, 124);
  ctx.font = 'bold 56px sans-serif';
  ctx.fillStyle = '#f8fafc';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(text).slice(0, 24), size / 2, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(10, 2.5, 1);
  return sprite;
}

function animate() {
  if (!animating) return;
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
}

window.Editor3D = { onResize };
