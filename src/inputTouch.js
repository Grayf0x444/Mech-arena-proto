// Dual-stick touch stub. Out of scope for v0.1 -- not polished, not wired to a visible UI.
import { InputSource } from './input.js';

export class TouchDualStick extends InputSource {
	constructor() {
		super();
		this.moveTouchId = null;
		this.lookTouchId = null;
		this.moveStart = { x: 0, y: 0 };
		this.lookLast = { x: 0, y: 0 };
		this.move = { x: 0, y: 0 };
		this.lookAccum = { x: 0, y: 0 };
	}

	attach(el) {
		super.attach(el);
		this._onTouchStart = (e) => this._handleStart(e);
		this._onTouchMove = (e) => this._handleMove(e);
		this._onTouchEnd = (e) => this._handleEnd(e);
		el.addEventListener('touchstart', this._onTouchStart, { passive: true });
		el.addEventListener('touchmove', this._onTouchMove, { passive: true });
		el.addEventListener('touchend', this._onTouchEnd, { passive: true });
		el.addEventListener('touchcancel', this._onTouchEnd, { passive: true });
	}

	detach() {
		this.el.removeEventListener('touchstart', this._onTouchStart);
		this.el.removeEventListener('touchmove', this._onTouchMove);
		this.el.removeEventListener('touchend', this._onTouchEnd);
		this.el.removeEventListener('touchcancel', this._onTouchEnd);
	}

	_handleStart(e) {
		for (const t of e.changedTouches) {
			const isLeft = t.clientX < window.innerWidth / 2;
			if (isLeft && this.moveTouchId === null) {
				this.moveTouchId = t.identifier;
				this.moveStart = { x: t.clientX, y: t.clientY };
			} else if (!isLeft && this.lookTouchId === null) {
				this.lookTouchId = t.identifier;
				this.lookLast = { x: t.clientX, y: t.clientY };
			}
		}
	}

	_handleMove(e) {
		for (const t of e.changedTouches) {
			if (t.identifier === this.moveTouchId) {
				const dx = t.clientX - this.moveStart.x;
				const dy = t.clientY - this.moveStart.y;
				const len = Math.hypot(dx, dy) || 1;
				const clamped = Math.min(len, 60) / 60;
				this.move = { x: (dx / len) * clamped, y: (-dy / len) * clamped };
			} else if (t.identifier === this.lookTouchId) {
				this.lookAccum.x += t.clientX - this.lookLast.x;
				this.lookAccum.y += t.clientY - this.lookLast.y;
				this.lookLast = { x: t.clientX, y: t.clientY };
			}
		}
	}

	_handleEnd(e) {
		for (const t of e.changedTouches) {
			if (t.identifier === this.moveTouchId) { this.moveTouchId = null; this.move = { x: 0, y: 0 }; }
			if (t.identifier === this.lookTouchId) { this.lookTouchId = null; }
		}
	}

	poll(_dt) {
		const lookDelta = { x: this.lookAccum.x * 0.15, y: this.lookAccum.y * 0.15 };
		this.lookAccum = { x: 0, y: 0 };
		return { lookDelta, moveVector: { ...this.move }, buttons: {} };
	}
}
