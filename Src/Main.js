
import * as THREE from 'three';
import './style.css';

// GAME SETUP
const game = document.getElementById('game');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb);
scene.fog = new THREE.Fog(0x87ceeb, 15, 45);

const camera = new THREE.PerspectiveCamera(
  70,
  window.innerWidth / window.innerHeight,
  0.1,
  100
);

const renderer = new THREE.WebGLRenderer({
  antialias: true
});

renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
game.appendChild(renderer.domElement);

// LIGHTING
const sunlight = new THREE.DirectionalLight(0xffffff, 2);
sunlight.position.set(8, 15, 10);
scene.add(sunlight);

scene.add(new THREE.AmbientLight(0xffffff, 1.2));

// ISLAND
const island = new THREE.Mesh(
  new THREE.CylinderGeometry(12, 14, 3, 8),
  new THREE.MeshStandardMaterial({ color: 0x9b713d })
);

island.position.y = -1.5;
scene.add(island);

const grass = new THREE.Mesh(
  new THREE.CircleGeometry(12, 8),
  new THREE.MeshStandardMaterial({ color: 0x58a64b })
);

grass.rotation.x = -Math.PI / 2;
grass.position.y = 0.02;
scene.add(grass);

// WATER
const water = new THREE.Mesh(
  new THREE.CircleGeometry(35, 32),
  new THREE.MeshStandardMaterial({
    color: 0x168bc4,
    roughness: 0.8
  })
);

water.rotation.x = -Math.PI / 2;
water.position.y = -3.1;
scene.add(water);

// PLAYER
const player = new THREE.Group();

const body = new THREE.Mesh(
  new THREE.BoxGeometry(0.8, 1.2, 0.6),
  new THREE.MeshStandardMaterial({ color: 0x2455c5 })
);

body.position.y = 0.8;
player.add(body);

const head = new THREE.Mesh(
  new THREE.BoxGeometry(0.65, 0.65, 0.65),
  new THREE.MeshStandardMaterial({ color: 0xffc58a })
);

head.position.y = 1.7;
player.add(head);

player.position.set(0, 0, 0);
scene.add(player);

// TREES
function makeTree(x, z) {
  const tree = new THREE.Group();

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.25, 1.5, 5),
    new THREE.MeshStandardMaterial({ color: 0x80502b })
  );

  trunk.position.y = 0.75;
  tree.add(trunk);

  const leaves = new THREE.Mesh(
    new THREE.ConeGeometry(1, 2, 5),
    new THREE.MeshStandardMaterial({ color: 0x168044 })
  );

  leaves.position.y = 2;
  tree.add(leaves);

  tree.position.set(x, 0, z);
  scene.add(tree);
}

[
  [-5, -4], [5, -5], [-7, 3],
  [7, 4], [3, 8], [-3, 8],
  [8, -1], [-8, -2]
].forEach(([x, z]) => makeTree(x, z));

// CRYSTALS
const crystals = [];
const crystalPositions = [
  [3, 2], [-4, 2], [5, -3],
  [-5, -5], [0, 7], [7, 6]
];

const crystalMaterial = new THREE.MeshStandardMaterial({
  color: 0x35f5ff,
  emissive: 0x087caa,
  metalness: 0.5,
  roughness: 0.2
});

crystalPositions.forEach(([x, z]) => {
  const crystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.55),
    crystalMaterial
  );

  crystal.position.set(x, 1, z);
  scene.add(crystal);
  crystals.push(crystal);
});

// PORTAL
const portal = new THREE.Mesh(
  new THREE.TorusGeometry(1.2, 0.18, 8, 16),
  new THREE.MeshStandardMaterial({
    color: 0xffd700,
    emissive: 0x995500
  })
);

portal.position.set(0, 1.3, -9);
scene.add(portal);

// GAME CONTROLS
const keys = {};
let verticalSpeed = 0;
let score = 0;
let jumping = false;

window.addEventListener('keydown', (event) => {
  keys[event.key] = true;
});

window.addEventListener('keyup', (event) => {
  keys[event.key] = false;
});

document.querySelectorAll('[data-key]').forEach((button) => {
  const key = button.dataset.key;

  button.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    keys[key] = true;
  });

  const release = () => {
    keys[key] = false;
  };

  button.addEventListener('pointerup', release);
  button.addEventListener('pointerleave', release);
  button.addEventListener('pointercancel', release);
});

document.getElementById('jump').addEventListener('pointerdown', () => {
  if (!jumping) {
    verticalSpeed = 0.18;
    jumping = true;
  }
});

// GAME LOOP
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);

  const delta = Math.min(clock.getDelta(), 0.05);
  const speed = 5 * delta;

  // PLAYER MOVEMENT
  if (keys.ArrowUp || keys.w) player.position.z -= speed;
  if (keys.ArrowDown || keys.s) player.position.z += speed;
  if (keys.ArrowLeft || keys.a) player.position.x -= speed;
  if (keys.ArrowRight || keys.d) player.position.x += speed;

  // Keep player on the island
  player.position.x = THREE.MathUtils.clamp(
    player.position.x, -10, 10
  );

  player.position.z = THREE.MathUtils.clamp(
    player.position.z, -10, 10
  );

  // JUMPING
  if (jumping) {
    player.position.y += verticalSpeed;
    verticalSpeed -= 0.012;

    if (player.position.y <= 0) {
      player.position.y = 0;
      verticalSpeed = 0;
      jumping = false;
    }
  }

  // ROTATE CRYSTALS
  crystals.forEach((crystal) => {
    crystal.rotation.y += delta * 2;
    crystal.position.y = 1 + Math.sin(
      clock.elapsedTime * 2 + crystal.position.x
    ) * 0.2;

    // COLLECT CRYSTALS
    if (
      crystal.visible &&
      player.position.distanceTo(
        new THREE.Vector3(
          crystal.position.x,
          0,
          crystal.position.z
        )
      ) < 1.2
    ) {
      crystal.visible = false;
      score++;

      document.getElementById('score').textContent =
        `💎 Crystals: ${score} / 6`;

      document.getElementById('message').textContent =
        score === 6
          ? 'All crystals collected! Find the golden portal!'
          : 'Crystal collected! Keep exploring!';
    }
  });

  // PORTAL ANIMATION
  portal.rotation.z += delta;

  if (
    score === 6 &&
    player.position.distanceTo(portal.position) < 2
  ) {
    document.getElementById('message').textContent =
      '🏆 YOU FOUND THE MYSTIC PORTAL! YOU WIN!';
  }

  // CAMERA FOLLOW
  camera.position.set(
    player.position.x,
    player.position.y + 6,
    player.position.z + 9
  );

  camera.lookAt(
    player.position.x,
    player.position.y + 0.5,
    player.position.z
  );

  renderer.render(scene, camera);
}

animate();

// RESIZE SCREEN
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();

  renderer.setSize(window.innerWidth, window.innerHeight);
});
