// Dev-only diagnostics + a keyboard-navigated tuning panel -- no mouse, no
// sliders. Deliberately separate from hud.js/hud.css: this is not the
// diegetic in-fiction HUD, it's a debug tool, toggled with backtick.
// Mutates CONFIG in place, so every other module picks up changes live.

import { CONFIG } from './config.js';

const TOGGLE_KEY = 'Backquote';
const PREV_KEY = 'BracketLeft';
const NEXT_KEY = 'BracketRight';
const DEC_KEY = 'Minus';
const INC_KEY = 'Equal';
const RESET_KEY = 'Digit0';
const DUMP_KEY = 'KeyP';
const TUNING_KEYS = new Set([TOGGLE_KEY, PREV_KEY, NEXT_KEY, DEC_KEY, INC_KEY, RESET_KEY, DUMP_KEY]);

const PARAMS = [
	{ label: 'MAX_SPEED', path: ['movement', 'walkSpeed'], step: 0.5, coarse: 5 },
	{ label: 'ACCEL', path: ['movement', 'accelMultiplier'], step: 0.5, coarse: 5 },
	{ label: 'FRICTION', path: ['movement', 'frictionRate'], step: 0.5, coarse: 5 },
	{ label: 'STOP_SPEED', path: ['movement', 'stopSpeed'], step: 0.1, coarse: 1 },
	{ label: 'BOOST_SPEED', path: ['boost', 'speed'], step: 0.5, coarse: 5 },
	{ label: 'BOOST_FRICTION', path: ['boost', 'frictionRate'], step: 0.5, coarse: 5 },
	{ label: 'TURN_RATE', path: ['movement', 'turnRateDegPerSec'], step: 5, coarse: 50 },
	{ label: 'TURN_RAMP', path: ['movement', 'turnRampTime'], step: 0.01, coarse: 0.1 },
];

const STYLE = `
#debugOverlay {
	position: fixed; left: 10px; top: 10px; z-index: 50;
	font-family: 'Courier New', Consolas, monospace; font-size: 12px; line-height: 1.5;
	color: #7dfcff; background: rgba(4, 10, 12, 0.82); border: 1px solid rgba(31,224,255,0.4);
	padding: 8px 10px; white-space: pre; pointer-events: none; max-width: 46vw;
}
#debugOverlay .sel { background: rgba(31,224,255,0.25); }
#debugOverlay .hdr { color: #ffb020; }
`;

export class DebugOverlay {
	constructor() {
		this.visible = false;
		this.selected = 0;
		this.params = PARAMS.map((p) => ({ ...p, default: this._get(p.path) }));
		this._buildDom();
		this._onKeyDown = (e) => this._handleKey(e);
		window.addEventListener('keydown', this._onKeyDown);
	}

	_buildDom() {
		const style = document.createElement('style');
		style.textContent = STYLE;
		document.head.appendChild(style);
		this.el = document.createElement('div');
		this.el.id = 'debugOverlay';
		this.el.style.display = 'none';
		document.body.appendChild(this.el);
	}

	_get(path) {
		let v = CONFIG;
		for (const k of path) v = v[k];
		return v;
	}

	_set(path, value) {
		let v = CONFIG;
		for (let i = 0; i < path.length - 1; i++) v = v[path[i]];
		v[path[path.length - 1]] = value;
	}

	_handleKey(e) {
		if (e.code === TOGGLE_KEY) {
			this.visible = !this.visible;
			this.el.style.display = this.visible ? 'block' : 'none';
			e.preventDefault();
			return;
		}
		if (!this.visible || !TUNING_KEYS.has(e.code)) return;
		e.preventDefault();

		const p = this.params[this.selected];
		if (e.code === PREV_KEY) this.selected = (this.selected - 1 + this.params.length) % this.params.length;
		else if (e.code === NEXT_KEY) this.selected = (this.selected + 1) % this.params.length;
		else if (e.code === RESET_KEY) this._set(p.path, p.default);
		else if (e.code === DEC_KEY) this._nudge(p, e.shiftKey ? -p.coarse : -p.step);
		else if (e.code === INC_KEY) this._nudge(p, e.shiftKey ? p.coarse : p.step);
		else if (e.code === DUMP_KEY) this._dump();
	}

	_nudge(p, delta) {
		const rounded = Math.round((this._get(p.path) + delta) * 1000) / 1000;
		this._set(p.path, Math.max(0, rounded));
	}

	_dump() {
		const byGroup = {};
		for (const p of this.params) {
			const [group, key] = p.path;
			(byGroup[group] ??= {})[key] = this._get(p.path);
		}
		let out = '// paste-ready config.js values\n';
		for (const [group, fields] of Object.entries(byGroup)) {
			out += `${group}: {\n`;
			for (const [k, v] of Object.entries(fields)) out += `\t${k}: ${v},\n`;
			out += '},\n';
		}
		console.log(out);
	}

	// stats: { speed, velocity:{x,z}, dtMs, fps, friction:{ran,mag}, accel:{ran,mag},
	//          collision:{x,z,mag}, heldKeys:Set }
	render(stats) {
		if (!this.visible) return;

		const lines = [];
		lines.push('MOVEMENT DEBUG  (` to close)');
		lines.push(`speed ${stats.speed.toFixed(2)} m/s   v=(${stats.velocity.x.toFixed(2)}, ${stats.velocity.z.toFixed(2)})`);
		lines.push(`dt ${stats.dtMs.toFixed(1)}ms   fps ${stats.fps.toFixed(0)}`);
		lines.push(`friction ${stats.friction.ran ? 'RAN' : '--'} ${stats.friction.mag.toFixed(3)}   accel ${stats.accel.ran ? 'RAN' : '--'} ${stats.accel.mag.toFixed(3)}`);
		lines.push(`collision correction (${stats.collision.x.toFixed(3)}, ${stats.collision.z.toFixed(3)}) mag=${stats.collision.mag.toFixed(3)}`);
		lines.push(`held keys: ${stats.heldKeys.size ? [...stats.heldKeys].join(' ') : '(none)'}`);
		lines.push('');
		lines.push('[ / ] select   - / = adjust (Shift=coarse)   0 reset   P dump');
		for (let i = 0; i < this.params.length; i++) {
			const p = this.params[i];
			const marker = i === this.selected ? '>' : ' ';
			lines.push(`${marker} ${p.label.padEnd(14)} ${this._get(p.path).toFixed(3)}`);
		}

		this.el.textContent = lines.join('\n');
	}
}
