// Classic-Doom-style input: turning is done with the keyboard (arrow keys),
// not the mouse. Movement stays on WASD, firing stays on mouse buttons --
// only "look" moves from cursor position to held keys. Useful as a quick,
// zero-dependency way to test the game on hardware with a flaky/no mouse.

import { InputSource, ButtonState, KEYBINDS } from './input.js';
import { CONFIG } from './config.js';

export class KeyboardTurn extends InputSource {
	constructor(turnRateDegPerSec = CONFIG.movement.turnRateDegPerSec, precisionMult = 0.35) {
		super();
		this.turnRate = turnRateDegPerSec;
		this.precisionMult = precisionMult;
	}

	attach(el) {
		super.attach(el);
		this.buttonState = new ButtonState(el);
		this.buttonState.attach();
	}

	detach() {
		this.buttonState.detach();
	}

	poll(dt) {
		const keys = this.buttonState.keys;
		const rate = this.turnRate * (keys.has(KEYBINDS.precision) ? this.precisionMult : 1) * dt;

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
