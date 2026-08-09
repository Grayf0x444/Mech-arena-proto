// Classic-Doom-style input: turning is done with the keyboard (arrow keys),
// not the mouse. Movement stays on WASD, firing stays on Ctrl/Z -- there is
// no mouse on the target device at all.

import { InputSource, ButtonState, KEYBINDS } from './input.js';
import { CONFIG } from './config.js';

export class KeyboardTurn extends InputSource {
	constructor(cfg = CONFIG.movement) {
		super();
		this.turnRate = cfg.turnRateDegPerSec;
		this.rampTime = cfg.turnRampTime;
		this.rampStartMult = cfg.turnRampStartMult;
		this.boostMult = cfg.turnBoostMultiplier;
		this.precisionMult = cfg.turnPrecisionMultiplier;
		this.turnHeldTime = 0;
	}

	attach(el) {
		super.attach(el);
		this.buttonState = new ButtonState(el);
		this.buttonState.attach();
	}

	detach() {
		this.buttonState.detach();
	}

	// Doom ramps the first tic of a turn to half rate before jumping to full
	// rate -- that ramp-in is what keeps keyboard turning from feeling twitchy.
	// It also doubles turn rate while running; we scale it up while boosting
	// for the same reason: without it, boosting keyboard-only feels unsteerable.
	_turnMultiplier(dt, keys) {
		const turningNow = keys.has(KEYBINDS.turnLeft) || keys.has(KEYBINDS.turnRight)
			|| keys.has(KEYBINDS.lookUp) || keys.has(KEYBINDS.lookDown);

		this.turnHeldTime = turningNow ? this.turnHeldTime + dt : 0;
		const rampT = this.rampTime > 0 ? Math.min(this.turnHeldTime / this.rampTime, 1) : 1;
		let mult = this.rampStartMult + (1 - this.rampStartMult) * rampT;

		if (keys.has(KEYBINDS.precision)) mult *= this.precisionMult;
		if (keys.has(KEYBINDS.boost)) mult *= this.boostMult;
		return mult;
	}

	poll(dt) {
		const keys = this.buttonState.keys;
		const rate = this.turnRate * this._turnMultiplier(dt, keys) * dt;

		let yaw = 0, pitch = 0;
		if (keys.has(KEYBINDS.turnRight)) yaw += rate;
		if (keys.has(KEYBINDS.turnLeft)) yaw -= rate;
		if (keys.has(KEYBINDS.lookDown)) pitch += rate;
		if (keys.has(KEYBINDS.lookUp)) pitch -= rate;

		return {
			lookDelta: { x: yaw, y: pitch },
			moveVector: this.buttonState.moveVector(),
			buttons: this.buttonState.buttons(),
		};
	}
}
