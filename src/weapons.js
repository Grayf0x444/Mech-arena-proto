// M1 scope: Beam Gun only, per the milestone's explicit "no other weapons" cut.
// Cannon/Saber/Grenade land in M2 once there's something on the receiving end.

import * as THREE from 'three';
import { CONFIG } from './config.js';

const raycaster = new THREE.Raycaster();
const forward = new THREE.Vector3();

export class BeamGun {
	constructor(cfg = CONFIG.beamGun) {
		this.cfg = cfg;
		this.heat = 0;
		this.fireTimer = 0; // countdown until the next shot is allowed
		this.timeSinceLastShot = Infinity;
		this.overheatLockout = 0;
	}

	get spreadDeg() {
		const t = this.heat / this.cfg.heatCap;
		return this.cfg.spreadColdDeg + t * (this.cfg.spreadHotDeg - this.cfg.spreadColdDeg);
	}

	get isOverheated() {
		return this.overheatLockout > 0;
	}

	get heatFraction() {
		return this.heat / this.cfg.heatCap;
	}

	// Advances heat/cooldown/lockout by dt and fires at most one round if `held`
	// and the fire-rate timer allows it. Returns true the tick a round is fired.
	update(dt, held) {
		this.fireTimer = Math.max(0, this.fireTimer - dt);
		this.timeSinceLastShot += dt;

		if (this.overheatLockout > 0) {
			this.overheatLockout = Math.max(0, this.overheatLockout - dt);
		} else if (this.timeSinceLastShot >= this.cfg.cooldownDelay) {
			this.heat = Math.max(0, this.heat - this.cfg.cooldownRate * dt);
		}

		if (!held || this.isOverheated || this.fireTimer > 0) return false;

		this.heat = Math.min(this.cfg.heatCap, this.heat + this.cfg.heatPerShot);
		this.fireTimer = 1 / this.cfg.fireRate;
		this.timeSinceLastShot = 0;
		if (this.heat >= this.cfg.heatCap) this.overheatLockout = this.cfg.overheatLockout;
		return true;
	}

	damageAtRange(distance) {
		const { falloffStart, falloffEnd, falloffMinMult, damage } = this.cfg;
		if (distance <= falloffStart) return damage;
		if (distance >= falloffEnd) return damage * falloffMinMult;
		const t = (distance - falloffStart) / (falloffEnd - falloffStart);
		return damage * (1 - t * (1 - falloffMinMult));
	}

	// Raycast originates at the camera center, never the barrel -- barrel-origin
	// hitscan reads as broken. Caller supplies the eye-space origin/aim direction
	// (from the player's own yaw/pitch, not the render camera) so this stays in
	// lockstep with the fixed-timestep simulation rather than render frames.
	// Spread is applied as a random cone around the aim vector, widening with heat.
	fireRay(origin, aimDir, colliderMeshes) {
		const spreadRad = this.spreadDeg * (Math.PI / 180);
		forward.copy(aimDir);
		if (spreadRad > 0) {
			const yaw = (Math.random() - 0.5) * spreadRad;
			const pitch = (Math.random() - 0.5) * spreadRad;
			forward.applyEuler(new THREE.Euler(pitch, yaw, 0, 'YXZ'));
		}
		raycaster.set(origin, forward);
		raycaster.far = this.cfg.maxRange;

		const hits = colliderMeshes ? raycaster.intersectObjects(colliderMeshes, true) : [];
		if (hits.length > 0) {
			const hit = hits[0];
			return { point: hit.point, distance: hit.distance, damage: this.damageAtRange(hit.distance) };
		}
		const endPoint = raycaster.ray.origin.clone().addScaledVector(raycaster.ray.direction, this.cfg.maxRange);
		return { point: endPoint, distance: this.cfg.maxRange, damage: 0 };
	}
}
