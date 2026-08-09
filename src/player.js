// Movement, boost, and health for a single mech. No jump, no airborne state --
// vertical position always follows the arena's ground height field directly;
// verticality comes only from ramps, gated by arena.js's wall colliders.

import { CONFIG } from './config.js';
import { getGroundHeight, resolveCollision } from './arena.js';

const DEG2RAD = Math.PI / 180;
const MAX_PITCH_DEG = 89;

export class Player {
	constructor(spawnPoint) {
		this.radius = CONFIG.player.radius;
		this.height = CONFIG.player.height;
		this.eyeHeight = CONFIG.player.eyeHeight;
		this.maxHealth = CONFIG.player.maxHealth;

		this.position = { x: 0, y: 0, z: 0 };
		this.velocity = { x: 0, z: 0 };
		this.yawDeg = 0;
		this.pitchDeg = 0;
		this.health = this.maxHealth;
		this.alive = true;

		this.boostMeter = CONFIG.boost.capacity;
		this.isBoosting = false;
		this.timeSinceBoostReleased = CONFIG.boost.refillDelay;

		this.spawnProtection = 0;

		// Live diagnostics for the debug overlay -- not simulation state.
		this.debug = {
			frictionRan: false, frictionMag: 0,
			accelRan: false, accelMag: 0,
			collisionCorrection: { x: 0, z: 0, mag: 0 },
		};

		if (spawnPoint) this.respawnAt(spawnPoint);
	}

	respawnAt(spawnPoint) {
		this.position.x = spawnPoint.x;
		this.position.y = spawnPoint.y;
		this.position.z = spawnPoint.z;
		this.velocity.x = 0;
		this.velocity.z = 0;
		this.health = this.maxHealth;
		this.alive = true;
		this.spawnProtection = CONFIG.player.spawnProtection;
	}

	takeDamage(amount) {
		if (!this.alive || this.spawnProtection > 0) return;
		this.health = Math.max(0, this.health - amount);
		if (this.health <= 0) this.alive = false;
	}

	get eyePosition() {
		return { x: this.position.x, y: this.position.y + this.eyeHeight, z: this.position.z };
	}

	_updateLook(input) {
		// lookDelta is already expressed as "degrees to rotate this frame" by the
		// active InputSource (CursorEdgeAim bakes in turnRateDegPerSec itself).
		this.yawDeg -= input.lookDelta.x;
		this.pitchDeg -= input.lookDelta.y;
		this.pitchDeg = clamp(this.pitchDeg, -MAX_PITCH_DEG, MAX_PITCH_DEG);
	}

	_updateBoost(dt, input) {
		const b = CONFIG.boost;
		const wantsBoost = !!input.buttons.boost;
		const canStart = this.isBoosting || this.boostMeter >= b.minToActivate;

		if (wantsBoost && canStart && this.boostMeter > 0) {
			this.isBoosting = true;
			this.boostMeter = Math.max(0, this.boostMeter - b.drainRate * dt);
			this.timeSinceBoostReleased = 0;
		} else {
			this.isBoosting = false;
			this.timeSinceBoostReleased += dt;
			if (this.timeSinceBoostReleased >= b.refillDelay) {
				this.boostMeter = Math.min(b.capacity, this.boostMeter + b.refillRate * dt);
			}
		}
	}

	// Quake ground-move: friction runs first and scales with current speed
	// (so it's near-zero from a standstill, never a flat brake fighting the
	// first press), then acceleration fills only the remaining deficit toward
	// maxSpeed (so it tapers near top speed instead of fighting a clamp).
	// Momentum stays in world space -- turning doesn't rotate existing velocity.
	_updateVelocity(dt, input) {
		const m = CONFIG.movement, b = CONFIG.boost;
		const yawRad = this.yawDeg * DEG2RAD;
		const forward = { x: Math.sin(yawRad), z: -Math.cos(yawRad) };
		const right = { x: Math.cos(yawRad), z: Math.sin(yawRad) };

		const mv = input.moveVector;
		let wishX = forward.x * mv.y + right.x * mv.x;
		let wishZ = forward.z * mv.y + right.z * mv.x;
		const wishLen = Math.hypot(wishX, wishZ);
		if (wishLen > 0) { wishX /= wishLen; wishZ /= wishLen; }

		const maxSpeed = this.isBoosting ? b.speed : m.walkSpeed;
		const frictionRate = this.isBoosting ? b.frictionRate : m.frictionRate;

		const speed = Math.hypot(this.velocity.x, this.velocity.z);
		let frictionMag = 0;
		if (speed > 0) {
			const control = Math.max(speed, m.stopSpeed);
			const drop = control * frictionRate * dt;
			const newSpeed = Math.max(speed - drop, 0);
			frictionMag = speed - newSpeed;
			const scale = newSpeed / speed;
			this.velocity.x *= scale;
			this.velocity.z *= scale;
		}

		let accelMag = 0;
		if (wishLen > 0) {
			const currentSpeed = this.velocity.x * wishX + this.velocity.z * wishZ;
			const addSpeed = maxSpeed - currentSpeed;
			if (addSpeed > 0) {
				accelMag = Math.min(m.accelMultiplier * maxSpeed * dt, addSpeed);
				this.velocity.x += wishX * accelMag;
				this.velocity.z += wishZ * accelMag;
			}
		}

		this.debug.frictionRan = frictionMag > 0;
		this.debug.frictionMag = frictionMag;
		this.debug.accelRan = accelMag > 0;
		this.debug.accelMag = accelMag;
	}

	update(dt, input, arena) {
		if (!this.alive) return;
		if (this.spawnProtection > 0) this.spawnProtection = Math.max(0, this.spawnProtection - dt);

		this._updateLook(input);
		this._updateBoost(dt, input);
		this._updateVelocity(dt, input);

		const nextX = this.position.x + this.velocity.x * dt;
		const nextZ = this.position.z + this.velocity.z * dt;
		const resolved = resolveCollision(nextX, nextZ, this.radius, arena.colliders);

		// Clip velocity against whatever the resolver pushed us out of, so a
		// wall only cancels the into-wall component (a slide) instead of
		// silently fighting the same overlap again next tick.
		const correctionX = resolved.x - nextX;
		const correctionZ = resolved.z - nextZ;
		const correctionMag = Math.hypot(correctionX, correctionZ);
		this.debug.collisionCorrection.x = correctionX;
		this.debug.collisionCorrection.z = correctionZ;
		this.debug.collisionCorrection.mag = correctionMag;
		if (correctionMag > 1e-6) {
			const nx = correctionX / correctionMag, nz = correctionZ / correctionMag;
			const into = this.velocity.x * nx + this.velocity.z * nz;
			if (into < 0) {
				this.velocity.x -= into * nx;
				this.velocity.z -= into * nz;
			}
		}

		this.position.x = resolved.x;
		this.position.z = resolved.z;
		this.position.y = getGroundHeight(this.position.x, this.position.z, arena.groundRegions);
	}
}

function clamp(v, min, max) {
	return Math.max(min, Math.min(max, v));
}
