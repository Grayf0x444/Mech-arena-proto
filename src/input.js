// InputSource interface + three swappable implementations.
// Game logic only ever reads poll() -> { lookDelta:{x,y} (deg), moveVector:{x,y}, buttons:{} }.
// It must never branch on which source is active.

// No mouse exists on the target device -- every action, fire included, is a
// physical key. KEYBINDS values are the full set of codes ButtonState will
// preventDefault() on, so a WebView never intercepts them to scroll/zoom.
export const KEYBINDS = {
	forward: 'KeyW',
	back: 'KeyS',
	left: 'KeyA',
	right: 'KeyD',
	boost: 'Space',
	fire: 'ControlLeft',
	fireAlt1: 'ControlRight',
	fireAlt2: 'KeyZ',
	saber: 'KeyF',
	grenade: 'KeyG',
	grenadeAlt: 'KeyQ',
	precision: 'ShiftLeft',
	pause: 'Escape',
	turnLeft: 'ArrowLeft',
	turnRight: 'ArrowRight',
	lookUp: 'ArrowUp',
	lookDown: 'ArrowDown',
};

const BOUND_CODES = new Set(Object.values(KEYBINDS));

export class ButtonState {
	constructor(el) {
		this.el = el;
		this.keys = new Set();
		this.mouse = new Set();
		this._onKeyDown = (e) => {
			if (BOUND_CODES.has(e.code)) e.preventDefault();
			this.keys.add(e.code);
		};
		this._onKeyUp = (e) => {
			if (BOUND_CODES.has(e.code)) e.preventDefault();
			this.keys.delete(e.code);
		};
		this._onMouseDown = (e) => this.mouse.add(e.button);
		this._onMouseUp = (e) => this.mouse.delete(e.button);
		this._onContextMenu = (e) => e.preventDefault();
		// Both blur (alt-tab / app switch) and visibilitychange (WebView tab
		// backgrounding, which doesn't always fire blur) must clear held keys,
		// or a key-up swallowed while unfocused leaves a phantom force applied.
		this._onClear = () => { this.keys.clear(); this.mouse.clear(); };
	}

	attach() {
		window.addEventListener('keydown', this._onKeyDown);
		window.addEventListener('keyup', this._onKeyUp);
		this.el.addEventListener('mousedown', this._onMouseDown);
		window.addEventListener('mouseup', this._onMouseUp);
		this.el.addEventListener('contextmenu', this._onContextMenu);
		window.addEventListener('blur', this._onClear);
		document.addEventListener('visibilitychange', this._onClear);
	}

	detach() {
		window.removeEventListener('keydown', this._onKeyDown);
		window.removeEventListener('keyup', this._onKeyUp);
		this.el.removeEventListener('mousedown', this._onMouseDown);
		window.removeEventListener('mouseup', this._onMouseUp);
		this.el.removeEventListener('contextmenu', this._onContextMenu);
		window.removeEventListener('blur', this._onClear);
		document.removeEventListener('visibilitychange', this._onClear);
	}

	moveVector() {
		const k = this.keys;
		let x = 0, y = 0;
		if (k.has(KEYBINDS.forward)) y += 1;
		if (k.has(KEYBINDS.back)) y -= 1;
		if (k.has(KEYBINDS.right)) x += 1;
		if (k.has(KEYBINDS.left)) x -= 1;
		const len = Math.hypot(x, y);
		return len > 0 ? { x: x / len, y: y / len } : { x: 0, y: 0 };
	}

	buttons() {
		return {
			beamGun: this.keys.has(KEYBINDS.fire) || this.keys.has(KEYBINDS.fireAlt1) || this.keys.has(KEYBINDS.fireAlt2),
			saber: this.keys.has(KEYBINDS.saber),
			grenade: this.keys.has(KEYBINDS.grenade) || this.keys.has(KEYBINDS.grenadeAlt),
			boost: this.keys.has(KEYBINDS.boost),
			precision: this.keys.has(KEYBINDS.precision),
			pause: this.keys.has(KEYBINDS.pause),
		};
	}
}

export class InputSource {
	attach(el) { this.el = el; }
	detach() {}
	poll(_dt) { return { lookDelta: { x: 0, y: 0 }, moveVector: { x: 0, y: 0 }, buttons: {} }; }
}

// Default. Works everywhere, including Android WebView with no Pointer Lock.
// Cursor follows the real pointer; past a center deadzone the camera yaws/pitches
// at a speed proportional to how far the cursor sits beyond the deadzone edge.
export class CursorEdgeAim extends InputSource {
	constructor(turnRateDegPerSec = 120, deadzoneFraction = 0.6) {
		super();
		this.turnRate = turnRateDegPerSec;
		this.deadzoneFraction = deadzoneFraction;
		this.cursor = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
		this._onMove = (e) => { this.cursor.x = e.clientX; this.cursor.y = e.clientY; };
	}

	attach(el) {
		super.attach(el);
		this.buttonState = new ButtonState(el);
		this.buttonState.attach();
		window.addEventListener('mousemove', this._onMove);
	}

	detach() {
		this.buttonState.detach();
		window.removeEventListener('mousemove', this._onMove);
	}

	poll(dt) {
		const w = window.innerWidth, h = window.innerHeight;
		const cx = w / 2, cy = h / 2;
		const halfDeadW = (w * this.deadzoneFraction) / 2;
		const halfDeadH = (h * this.deadzoneFraction) / 2;
		const dx = this.cursor.x - cx;
		const dy = this.cursor.y - cy;

		const pastX = Math.max(0, Math.abs(dx) - halfDeadW) * Math.sign(dx);
		const pastY = Math.max(0, Math.abs(dy) - halfDeadH) * Math.sign(dy);
		const maxPastX = cx - halfDeadW;
		const maxPastY = cy - halfDeadH;
		const normX = maxPastX > 0 ? pastX / maxPastX : 0;
		const normY = maxPastY > 0 ? pastY / maxPastY : 0;

		return {
			lookDelta: {
				x: normX * this.turnRate * dt,
				y: normY * this.turnRate * dt,
			},
			moveVector: this.buttonState.moveVector(),
			buttons: this.buttonState.buttons(),
			cursor: { ...this.cursor },
		};
	}
}

// Fallback / preference option. Hold any mouse button and drag; raw movementX/Y
// deltas drive the camera while held. Release to stop. Cursor stays visible.
export class DragLook extends InputSource {
	constructor(sensitivity = 0.15) {
		super();
		this.sensitivity = sensitivity;
		this.dragging = false;
		this.accum = { x: 0, y: 0 };
		this._onDown = () => { this.dragging = true; };
		this._onUp = () => { this.dragging = false; };
		this._onMove = (e) => {
			if (!this.dragging) return;
			this.accum.x += e.movementX || 0;
			this.accum.y += e.movementY || 0;
		};
	}

	attach(el) {
		super.attach(el);
		this.buttonState = new ButtonState(el);
		this.buttonState.attach();
		el.addEventListener('mousedown', this._onDown);
		window.addEventListener('mouseup', this._onUp);
		window.addEventListener('mousemove', this._onMove);
	}

	detach() {
		this.buttonState.detach();
		this.el.removeEventListener('mousedown', this._onDown);
		window.removeEventListener('mouseup', this._onUp);
		window.removeEventListener('mousemove', this._onMove);
	}

	poll(_dt) {
		const lookDelta = { x: this.accum.x * this.sensitivity, y: this.accum.y * this.sensitivity };
		this.accum.x = 0;
		this.accum.y = 0;
		return {
			lookDelta,
			moveVector: this.buttonState.moveVector(),
			buttons: this.buttonState.buttons(),
		};
	}
}

// Unavailable on Android Chrome/WebView (silent no-op), so it must only be
// selected after tryEnable() confirms document.pointerLockElement actually flips.
export class PointerLockSource extends InputSource {
	constructor(sensitivity = 0.15) {
		super();
		this.sensitivity = sensitivity;
		this.accum = { x: 0, y: 0 };
		this._onMove = (e) => {
			if (document.pointerLockElement !== this.el) return;
			this.accum.x += e.movementX || 0;
			this.accum.y += e.movementY || 0;
		};
	}

	attach(el) {
		super.attach(el);
		this.buttonState = new ButtonState(el);
		this.buttonState.attach();
		window.addEventListener('mousemove', this._onMove);
	}

	detach() {
		this.buttonState.detach();
		window.removeEventListener('mousemove', this._onMove);
		if (document.pointerLockElement === this.el) document.exitPointerLock();
	}

	poll(_dt) {
		const lookDelta = { x: this.accum.x * this.sensitivity, y: this.accum.y * this.sensitivity };
		this.accum.x = 0;
		this.accum.y = 0;
		return {
			lookDelta,
			moveVector: this.buttonState.moveVector(),
			buttons: this.buttonState.buttons(),
		};
	}

	// Actually calls requestPointerLock() and verifies it took effect.
	// The API is a silent no-op on Android rather than throwing, so a resolved
	// promise is not proof of success -- only document.pointerLockElement is.
	static tryEnable(el, timeoutMs = 300) {
		return new Promise((resolve) => {
			let settled = false;
			const check = () => {
				if (settled) return;
				if (document.pointerLockElement === el) {
					settled = true;
					document.removeEventListener('pointerlockchange', check);
					resolve(true);
				}
			};
			document.addEventListener('pointerlockchange', check);
			try { el.requestPointerLock(); } catch { /* ignore */ }
			setTimeout(() => {
				if (settled) return;
				settled = true;
				document.removeEventListener('pointerlockchange', check);
				resolve(document.pointerLockElement === el);
			}, timeoutMs);
		});
	}
}
