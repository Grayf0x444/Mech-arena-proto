// Loop, fixed timestep, orchestration. M1 scope: arena + movement + boost +
// beam gun + HUD. No bots, no other weapons -- see the design doc's milestones.

import * as THREE from 'three';
import { CONFIG } from './config.js';
import { CursorEdgeAim, PointerLockSource } from './input.js';
import { buildArena } from './arena.js';
import { Player } from './player.js';
import { BeamGun } from './weapons.js';
import { HUD, hudMarkup } from './hud.js';

const DEG2RAD = Math.PI / 180;
const FIXED_DT = CONFIG.sim.fixedTimestep;

const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, CONFIG.sim.maxDevicePixelRatio));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 260);

const arena = buildArena(scene);
const player = new Player(arena.spawnPoints[0]);
const beamGun = new BeamGun();

const hudRoot = document.getElementById('hud');
hudRoot.innerHTML = hudMarkup();
const hud = new HUD(hudRoot);

// Cockpit-mounted barrel, purely a visual beam origin -- the raycast itself
// always starts at the eye, never here.
const barrel = new THREE.Mesh(
	new THREE.BoxGeometry(0.03, 0.03, 0.14),
	new THREE.MeshStandardMaterial({ color: 0x1fe0ff, emissive: 0x1fe0ff, emissiveIntensity: 1 }),
);
barrel.position.set(0.22, -0.18, -0.45);
camera.add(barrel);
scene.add(camera);

const tracerGeometry = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
const tracerMaterial = new THREE.LineBasicMaterial({ color: 0x1fe0ff, transparent: true, opacity: 0 });
const tracer = new THREE.Line(tracerGeometry, tracerMaterial);
tracer.frustumCulled = false;
scene.add(tracer);
let tracerEndPoint = null;
let tracerTtl = 0;
const TRACER_LIFETIME = 0.06;

let activeInput = new CursorEdgeAim(CONFIG.movement.turnRateDegPerSec, 0.6);
activeInput.attach(renderer.domElement);

const startScreen = document.getElementById('startScreen');
const startButton = document.getElementById('startButton');
let started = false;

startButton.addEventListener('click', async () => {
	started = true;
	startScreen.classList.add('hidden');
	const gotLock = await PointerLockSource.tryEnable(renderer.domElement);
	if (gotLock) {
		activeInput.detach();
		activeInput = new PointerLockSource();
		activeInput.attach(renderer.domElement);
	}
});

window.addEventListener('resize', () => {
	camera.aspect = window.innerWidth / window.innerHeight;
	camera.updateProjectionMatrix();
	renderer.setSize(window.innerWidth, window.innerHeight);
});

function aimDirection(yawDeg, pitchDeg) {
	const euler = new THREE.Euler(pitchDeg * DEG2RAD, yawDeg * DEG2RAD, 0, 'YXZ');
	return new THREE.Vector3(0, 0, -1).applyEuler(euler);
}

function fixedUpdate(dt) {
	const input = activeInput.poll(dt);
	player.update(dt, input, arena);

	const fired = beamGun.update(dt, !!input.buttons.beamGun);
	if (fired) {
		const eye = player.eyePosition;
		const origin = new THREE.Vector3(eye.x, eye.y, eye.z);
		const dir = aimDirection(player.yawDeg, player.pitchDeg);
		const result = beamGun.fireRay(origin, dir, [arena.group]);
		tracerEndPoint = result.point;
		tracerTtl = TRACER_LIFETIME;
	}
}

function updateTracer(frameDt) {
	if (tracerTtl > 0 && tracerEndPoint) {
		const barrelWorld = new THREE.Vector3();
		barrel.getWorldPosition(barrelWorld);
		tracer.geometry.setFromPoints([barrelWorld, tracerEndPoint]);
		tracerMaterial.opacity = Math.min(1, tracerTtl / TRACER_LIFETIME);
		tracerTtl -= frameDt;
	} else {
		tracerMaterial.opacity = 0;
	}
}

let prevState = snapshot(player);
let curState = snapshot(player);

function snapshot(p) {
	return { x: p.position.x, y: p.position.y, z: p.position.z, yaw: p.yawDeg, pitch: p.pitchDeg };
}

function render(alpha, frameDt) {
	const x = THREE.MathUtils.lerp(prevState.x, curState.x, alpha);
	const y = THREE.MathUtils.lerp(prevState.y, curState.y, alpha);
	const z = THREE.MathUtils.lerp(prevState.z, curState.z, alpha);
	const yaw = THREE.MathUtils.lerp(prevState.yaw, curState.yaw, alpha);
	const pitch = THREE.MathUtils.lerp(prevState.pitch, curState.pitch, alpha);

	camera.position.set(x, y + player.eyeHeight, z);
	camera.rotation.order = 'YXZ';
	camera.rotation.y = yaw * DEG2RAD;
	camera.rotation.x = pitch * DEG2RAD;

	hud.update({
		health: player.health,
		spreadDeg: beamGun.spreadDeg,
		boostFraction: player.boostMeter / CONFIG.boost.capacity,
		heatFraction: beamGun.heatFraction,
		overheated: beamGun.isOverheated,
	});

	updateTracer(frameDt);
	renderer.render(scene, camera);
}

let lastTime = performance.now();
let accumulator = 0;

function frame(now) {
	const frameDt = Math.min((now - lastTime) / 1000, 0.25);
	lastTime = now;

	if (started) {
		accumulator += frameDt;
		while (accumulator >= FIXED_DT) {
			prevState = curState;
			fixedUpdate(FIXED_DT);
			curState = snapshot(player);
			accumulator -= FIXED_DT;
		}
	} else {
		accumulator = 0;
		prevState = curState = snapshot(player);
	}

	render(started ? accumulator / FIXED_DT : 1, frameDt);
	requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
