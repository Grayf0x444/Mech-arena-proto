// DOM/CSS HUD overlay binding. Reads live game state once per rendered frame
// and pushes it into the DOM; never owns simulation state itself. All updates
// touch only transform/opacity/class -- never width, height, or layout.

import { CONFIG } from './config.js';

export class HUD {
	constructor(root) {
		this.root = root;
		this.health = root.querySelector('#health');
		this.crosshair = root.querySelector('#crosshair');
		this.boostFill = root.querySelector('#boostFill');
		this.heatFill = root.querySelector('#heatFill');
		this.heatMeter = root.querySelector('#heatMeter');
	}

	update(state) {
		this._updateHealth(state.health);
		this._updateCrosshair(state.spreadDeg);
		this._updateBar(this.boostFill, state.boostFraction);
		this._updateBar(this.heatFill, state.heatFraction);
		this.heatMeter.classList.toggle('overheat', !!state.overheated);
	}

	_updateHealth(health) {
		const rounded = Math.round(health);
		this.health.textContent = String(rounded);
		this.health.classList.toggle('warn', health < 60 && health >= 30);
		this.health.classList.toggle('critical', health < 30);
	}

	_updateCrosshair(spreadDeg) {
		const { spreadColdDeg, spreadHotDeg } = CONFIG.beamGun;
		const t = (spreadDeg - spreadColdDeg) / (spreadHotDeg - spreadColdDeg || 1);
		const scale = 1 + Math.max(0, Math.min(1, t)) * 1.6;
		this.crosshair.style.transform = `scale(${scale})`;
	}

	_updateBar(el, fraction) {
		const clamped = Math.max(0, Math.min(1, fraction));
		el.style.transform = `scaleX(${clamped})`;
	}
}

export function hudMarkup() {
	return `
	<div id="hudLayer">
		<div class="scanlines"></div>
		<div class="vignette"></div>
		<div id="crosshair">
			<span class="ch-line ch-top"></span>
			<span class="ch-line ch-bottom"></span>
			<span class="ch-line ch-left"></span>
			<span class="ch-line ch-right"></span>
			<span class="ch-dot"></span>
		</div>
		<div id="subCrosshair">
			<div class="cannon-ring"></div>
			<span class="pip"></span>
			<span class="pip"></span>
		</div>
		<div id="health">100</div>
		<div class="meter boost">
			<span class="meter-label">BOOST</span>
			<div class="meter-track"><div id="boostFill" class="meter-fill"></div></div>
		</div>
		<div id="heatMeter" class="meter heat">
			<span class="meter-label">HEAT</span>
			<div class="meter-track"><div id="heatFill" class="meter-fill"></div></div>
		</div>
	</div>`;
}
