import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
import { initScene, scene, camera, renderer } from "./scene.js";
import { GameState } from "./gamestate.js";

/* ================== CONSTANTS ================== */
const lanes = [-3, 0, 3];
const laneSpeed = 0.2;

const obstacleSpeed = 0.3;
const coinSpeed = 0.3;

const obstacleSpawnInterval = 1200;
const coinSpawnInterval = 800;

const SWIPE_THRESHOLD = 40;

/* ================== GAME STATE ================== */
let player;
let currentLane = 1;

let obstacles = [];
let coins = [];

let lastObstacleTime = 0;
let lastCoinTime = 0;

let isRunning = false;

/* ================== UI ================== */
const startScreen = document.getElementById("startScreen");
const gameOverScreen = document.getElementById("gameOverScreen");
const hud = document.getElementById("hud");

document.getElementById("startBtn").onclick = startGame;
document.getElementById("restartBtn").onclick = () => window.location.reload();

/* ================== INPUT (KEYBOARD) ================== */
window.addEventListener("keydown", (e) => {
  if (!isRunning) return;

  if (e.key === "ArrowLeft" || e.key === "a") {
    moveLeft();
  }

  if (e.key === "ArrowRight" || e.key === "d") {
    moveRight();
  }
});

/* ================== INPUT (TOUCH) ================== */
let touchStartX = 0;
let touchEndX = 0;

window.addEventListener("touchstart", (e) => {
  touchStartX = e.changedTouches[0].screenX;
});

window.addEventListener("touchend", (e) => {
  if (!isRunning) return;

  touchEndX = e.changedTouches[0].screenX;
  handleSwipe();
});

function handleSwipe() {
  const deltaX = touchEndX - touchStartX;

  if (Math.abs(deltaX) < SWIPE_THRESHOLD) return;

  if (deltaX > 0) {
    moveRight();
  } else {
    moveLeft();
  }
}

/* ================== MOVE HELPERS ================== */
function moveLeft() {
  currentLane = Math.max(0, currentLane - 1);
}

function moveRight() {
  currentLane = Math.min(lanes.length - 1, currentLane + 1);
}

/* ================== INIT PLAYER ================== */
function initPlayer() {
  const geometry = new THREE.BoxGeometry(1, 2, 1);
  const material = new THREE.MeshStandardMaterial({ color: 0xf1c40f });

  player = new THREE.Mesh(geometry, material);
  player.position.set(lanes[currentLane], 1, 0);
  scene.add(player);
}

/* ================== OBSTACLES ================== */
function spawnObstacle() {
  const geometry = new THREE.BoxGeometry(1.5, 1.5, 1.5);
  const material = new THREE.MeshStandardMaterial({ color: 0xe74c3c });
  const obstacle = new THREE.Mesh(geometry, material);

  obstacle.position.set(
    lanes[Math.floor(Math.random() * lanes.length)],
    1,
    -40
  );

  scene.add(obstacle);
  obstacles.push(obstacle);
}

/* ================== COINS ================== */
function spawnCoin() {
  const geometry = new THREE.CylinderGeometry(0.5, 0.5, 0.2, 16);
  const material = new THREE.MeshStandardMaterial({ color: 0xf39c12 });
  const coin = new THREE.Mesh(geometry, material);

  coin.rotation.x = Math.PI / 2;
  coin.position.set(
    lanes[Math.floor(Math.random() * lanes.length)],
    1.5,
    -40
  );

  scene.add(coin);
  coins.push(coin);
}

/* ================== COLLISION ================== */
function collide(a, b, d = 1.4) {
  return a.position.distanceTo(b.position) < d;
}

/* ================== GAME FLOW ================== */
function startGame() {
  startScreen.classList.add("hidden");
  hud.classList.remove("hidden");

  GameState.score = 0;
  GameState.coins = 0;

  isRunning = true;
}

function endGame() {
  isRunning = false;

  hud.classList.add("hidden");
  gameOverScreen.classList.remove("hidden");

  document.getElementById("finalScore").textContent =
    Math.floor(GameState.score);
  document.getElementById("finalCoins").textContent =
    GameState.coins;
}

/* ================== GAME LOOP ================== */
function gameLoop(time) {
  requestAnimationFrame(gameLoop);

  if (!isRunning) {
    renderer.render(scene, camera);
    return;
  }

  // Player movement
  const targetX = lanes[currentLane];
  player.position.x += (targetX - player.position.x) * laneSpeed;

  // Spawning
  if (time - lastObstacleTime > obstacleSpawnInterval) {
    spawnObstacle();
    lastObstacleTime = time;
  }

  if (time - lastCoinTime > coinSpawnInterval) {
    spawnCoin();
    lastCoinTime = time;
  }

  // Obstacles
  obstacles.forEach((o, i) => {
    o.position.z += obstacleSpeed;

    if (collide(player, o)) {
      endGame();
    }

    if (o.position.z > camera.position.z + 5) {
      scene.remove(o);
      obstacles.splice(i, 1);
    }
  });

  // Coins
  coins.forEach((c, i) => {
    c.rotation.z += 0.1;
    c.position.z += coinSpeed;

    if (collide(player, c, 1.2)) {
      GameState.coins++;
      scene.remove(c);
      coins.splice(i, 1);
    }

    if (c.position.z > camera.position.z + 5) {
      scene.remove(c);
      coins.splice(i, 1);
    }
  });

  // HUD
  GameState.score += 0.05;
  document.getElementById("score").textContent =
    Math.floor(GameState.score);
  document.getElementById("coins").textContent =
    GameState.coins;

  renderer.render(scene, camera);
}

/* ================== START ================== */
initScene();
initPlayer();
gameLoop();
