// "Testbed 01" -- box/cylinder primitives only. Builds render meshes plus the
// data player.js needs to move around: a ground height field and a flat list
// of XZ colliders that always block horizontal movement (walls are full-height
// cliff faces; the only way up a platform is its ramp gap).

import * as THREE from 'three';

const ACCENT = 0x1fe0ff;
const STRUCT_COLOR = 0x2a2e33;
const FLOOR_COLOR = 0x1c1f22;
const HALF = 60; // 120m x 120m footprint
const PLATFORM_H = 4;
const PLATFORM_HALF = 8;
const RAMP_LEN = 6;

const PLATFORMS = [
	{ cx: 35, cz: 35 }, { cx: -35, cz: 35 },
	{ cx: 35, cz: -35 }, { cx: -35, cz: -35 },
];

// Mid-section clutter (dense, <20m from center, keeps the two lane axes clear)
// and scattered outer cover so Retreat has something to break LOS behind.
const COVER = [
	{ type: 'box', x: 10, z: 12, w: 4, d: 4, h: 3 },
	{ type: 'box', x: -12, z: 9, w: 3, d: 5, h: 4 },
	{ type: 'cyl', x: 8, z: -10, r: 2, h: 3.5 },
	{ type: 'cyl', x: -9, z: -13, r: 2.5, h: 3 },
	{ type: 'box', x: 15, z: -6, w: 3, d: 3, h: 2.5 },
	{ type: 'box', x: -16, z: 5, w: 3, d: 3, h: 2.5 },
	{ type: 'cyl', x: 5, z: 17, r: 2, h: 4 },
	{ type: 'cyl', x: -6, z: -17, r: 2, h: 4 },
	{ type: 'box', x: 45, z: 0, w: 5, d: 3, h: 3 },
	{ type: 'box', x: -45, z: 0, w: 5, d: 3, h: 3 },
	{ type: 'box', x: 0, z: 45, w: 3, d: 5, h: 3 },
	{ type: 'box', x: 0, z: -45, w: 3, d: 5, h: 3 },
	{ type: 'cyl', x: 22, z: -30, r: 3, h: 4.5 },
	{ type: 'cyl', x: -22, z: 30, r: 3, h: 4.5 },
];

function addEmissiveTrim(group, x, z, w, d, y) {
	const trim = new THREE.Mesh(
		new THREE.BoxGeometry(w, 0.1, d),
		new THREE.MeshStandardMaterial({ color: ACCENT, emissive: ACCENT, emissiveIntensity: 1.5 }),
	);
	trim.position.set(x, y, z);
	group.add(trim);
}

function buildPerimeter(group, colliders) {
	const wallH = 10, wallT = 2;
	const mat = new THREE.MeshStandardMaterial({ color: STRUCT_COLOR, roughness: 0.8 });
	const specs = [
		{ x: 0, z: -HALF, w: HALF * 2 + wallT, d: wallT },
		{ x: 0, z: HALF, w: HALF * 2 + wallT, d: wallT },
		{ x: -HALF, z: 0, w: wallT, d: HALF * 2 + wallT },
		{ x: HALF, z: 0, w: wallT, d: HALF * 2 + wallT },
	];
	for (const s of specs) {
		const mesh = new THREE.Mesh(new THREE.BoxGeometry(s.w, wallH, s.d), mat);
		mesh.position.set(s.x, wallH / 2, s.z);
		group.add(mesh);
		addEmissiveTrim(group, s.x, s.z, s.w, s.d, wallH + 0.05);
		colliders.push({ type: 'box', minX: s.x - s.w / 2, maxX: s.x + s.w / 2, minZ: s.z - s.d / 2, maxZ: s.z + s.d / 2 });
	}
}

function buildPlatform(group, colliders, groundRegions, cx, cz) {
	const mat = new THREE.MeshStandardMaterial({ color: STRUCT_COLOR, roughness: 0.7 });
	const top = new THREE.Mesh(new THREE.BoxGeometry(PLATFORM_HALF * 2, PLATFORM_H, PLATFORM_HALF * 2), mat);
	top.position.set(cx, PLATFORM_H / 2, cz);
	group.add(top);
	addEmissiveTrim(group, cx, cz, PLATFORM_HALF * 2, PLATFORM_HALF * 2, PLATFORM_H + 0.05);

	const dir = Math.sign(cx) || 1; // ramp faces toward the map center along X
	const innerX = cx - dir * PLATFORM_HALF;
	const outerX = innerX - dir * RAMP_LEN;
	const zMin = cz - PLATFORM_HALF, zMax = cz + PLATFORM_HALF;

	const rampMat = new THREE.MeshStandardMaterial({ color: STRUCT_COLOR, roughness: 0.9 });
	const ramp = new THREE.Mesh(new THREE.BoxGeometry(RAMP_LEN, 0.4, PLATFORM_HALF * 2), rampMat);
	ramp.position.set((innerX + outerX) / 2, PLATFORM_H / 2, cz);
	ramp.rotation.z = dir * -Math.atan(PLATFORM_H / RAMP_LEN);
	group.add(ramp);

	groundRegions.push({
		minX: Math.min(innerX, outerX), maxX: Math.max(innerX, outerX), minZ: zMin, maxZ: zMax,
		heightAt: (x) => {
			const t = THREE.MathUtils.clamp((x - outerX) / (innerX - outerX), 0, 1);
			return t * PLATFORM_H;
		},
	});
	groundRegions.push({
		minX: cx - PLATFORM_HALF, maxX: cx + PLATFORM_HALF, minZ: zMin, maxZ: zMax,
		heightAt: () => PLATFORM_H,
	});

	// Solid walls on the three non-ramp edges; guard rails on the ramp's long sides.
	const farX = cx + dir * PLATFORM_HALF;
	colliders.push({ type: 'box', minX: Math.min(farX, farX - dir * 0.5), maxX: Math.max(farX, farX - dir * 0.5), minZ: zMin, maxZ: zMax });
	colliders.push({ type: 'box', minX: Math.min(cx - PLATFORM_HALF, cx + PLATFORM_HALF), maxX: Math.max(cx - PLATFORM_HALF, cx + PLATFORM_HALF), minZ: zMin - 0.5, maxZ: zMin + 0.5 });
	colliders.push({ type: 'box', minX: Math.min(cx - PLATFORM_HALF, cx + PLATFORM_HALF), maxX: Math.max(cx - PLATFORM_HALF, cx + PLATFORM_HALF), minZ: zMax - 0.5, maxZ: zMax + 0.5 });
	colliders.push({ type: 'box', minX: Math.min(outerX, innerX) - 0.5, maxX: Math.max(outerX, innerX) + 0.5, minZ: zMin - 0.5, maxZ: zMin + 0.5 });
	colliders.push({ type: 'box', minX: Math.min(outerX, innerX) - 0.5, maxX: Math.max(outerX, innerX) + 0.5, minZ: zMax - 0.5, maxZ: zMax + 0.5 });
}

function buildCover(group, colliders) {
	const mat = new THREE.MeshStandardMaterial({ color: STRUCT_COLOR, roughness: 0.8 });
	for (const c of COVER) {
		if (c.type === 'box') {
			const mesh = new THREE.Mesh(new THREE.BoxGeometry(c.w, c.h, c.d), mat);
			mesh.position.set(c.x, c.h / 2, c.z);
			group.add(mesh);
			colliders.push({ type: 'box', minX: c.x - c.w / 2, maxX: c.x + c.w / 2, minZ: c.z - c.d / 2, maxZ: c.z + c.d / 2 });
		} else {
			const mesh = new THREE.Mesh(new THREE.CylinderGeometry(c.r, c.r, c.h, 12), mat);
			mesh.position.set(c.x, c.h / 2, c.z);
			group.add(mesh);
			colliders.push({ type: 'cyl', cx: c.x, cz: c.z, radius: c.r });
		}
	}
}

function buildSpawnPoints(groundRegions) {
	const points = [];
	const radius = 48;
	for (let i = 0; i < 8; i++) {
		const angle = (i / 8) * Math.PI * 2;
		const x = Math.cos(angle) * radius;
		const z = Math.sin(angle) * radius;
		points.push({ x, y: getGroundHeight(x, z, groundRegions), z });
	}
	return points;
}

export function getGroundHeight(x, z, groundRegions) {
	let h = 0;
	for (const r of groundRegions) {
		if (x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) {
			h = Math.max(h, r.heightAt(x, z));
		}
	}
	return h;
}

// Pushes (x,z) out of any collider it overlaps. Two passes for stability
// when a corner sits inside more than one collider at once.
export function resolveCollision(x, z, radius, colliders) {
	for (let pass = 0; pass < 2; pass++) {
		for (const c of colliders) {
			if (c.type === 'box') {
				const nx = THREE.MathUtils.clamp(x, c.minX, c.maxX);
				const nz = THREE.MathUtils.clamp(z, c.minZ, c.maxZ);
				const dx = x - nx, dz = z - nz;
				const distSq = dx * dx + dz * dz;
				if (distSq < radius * radius) {
					const dist = Math.sqrt(distSq) || 0.0001;
					const push = radius - dist;
					x += (dx / dist) * push;
					z += (dz / dist) * push;
				}
			} else {
				const dx = x - c.cx, dz = z - c.cz;
				const dist = Math.hypot(dx, dz) || 0.0001;
				const minDist = radius + c.radius;
				if (dist < minDist) {
					const push = minDist - dist;
					x += (dx / dist) * push;
					z += (dz / dist) * push;
				}
			}
		}
	}
	return { x, z };
}

export function buildArena(scene) {
	const group = new THREE.Group();
	const colliders = [];
	const groundRegions = [];

	const floor = new THREE.Mesh(
		new THREE.BoxGeometry(HALF * 2, 1, HALF * 2),
		new THREE.MeshStandardMaterial({ color: FLOOR_COLOR, roughness: 0.95 }),
	);
	floor.position.set(0, -0.5, 0);
	group.add(floor);

	buildPerimeter(group, colliders);
	for (const p of PLATFORMS) buildPlatform(group, colliders, groundRegions, p.cx, p.cz);
	buildCover(group, colliders);

	scene.add(group);

	scene.fog = new THREE.Fog(0x05080a, 40, 170);
	scene.background = new THREE.Color(0x05080a);

	const key = new THREE.DirectionalLight(0xfff2e0, 2.2);
	key.position.set(60, 90, 40);
	scene.add(key);
	scene.add(new THREE.AmbientLight(0x223038, 0.6));
	const rim = new THREE.DirectionalLight(ACCENT, 0.8);
	rim.position.set(-60, 30, -80);
	scene.add(rim);

	return { colliders, groundRegions, spawnPoints: buildSpawnPoints(groundRegions), group };
}
