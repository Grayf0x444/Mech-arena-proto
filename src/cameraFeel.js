// Speed feedback layered on top of the simulated camera pose: a subtle bob
// tied to ground speed, and an FOV kick on boost start/stop. Purely visual --
// driven by real (render) time, not the fixed sim tick, so it stays smooth
// at any display refresh rate instead of stepping once per physics tick.

import { CONFIG } from './config.js';

export class CameraFeel {
	constructor(cfg = CONFIG.camera) {
		this.cfg = cfg;
		this.bobPhase = 0;
		this.fovKick = 0; // 0..1 eased amount
	}

	update(frameDt, speed, isBoosting) {
		const c = this.cfg;
		if (speed > c.bobMinSpeed) this.bobPhase += frameDt * c.bobFrequencyHz * Math.PI * 2;
		else this.bobPhase = 0;

		const target = isBoosting ? 1 : 0;
		const time = isBoosting ? c.boostFovKickInTime : c.boostFovKickOutTime;
		const maxDelta = frameDt / Math.max(time, 0.001);
		this.fovKick = moveToward(this.fovKick, target, maxDelta);
	}

	bobOffsetY(speed) {
		const c = this.cfg;
		if (speed <= c.bobMinSpeed) return 0;
		const amp = c.bobAmplitude * Math.min(speed / CONFIG.movement.walkSpeed, 2);
		return Math.sin(this.bobPhase) * amp;
	}

	fovKickDeg() {
		return this.fovKick * this.cfg.boostFovKickDeg;
	}
}

function moveToward(current, target, maxDelta) {
	const diff = target - current;
	if (Math.abs(diff) <= maxDelta) return target;
	return current + Math.sign(diff) * maxDelta;
}
