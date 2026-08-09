// Letterboxes the render surface to a fixed aspect ratio regardless of the
// device/window's own aspect (a tall portrait phone would otherwise collapse
// horizontal FOV to nothing), and derives vertical FOV from a target
// horizontal FOV so peripheral optical flow stays readable.

import { CONFIG } from './config.js';

export function computeLetterboxRect() {
	const targetAspect = CONFIG.camera.aspect;
	const w = window.innerWidth, h = window.innerHeight;
	let cw, ch;
	if (w / h > targetAspect) { ch = h; cw = h * targetAspect; }
	else { cw = w; ch = w / targetAspect; }
	return { width: cw, height: ch, left: (w - cw) / 2, top: (h - ch) / 2 };
}

export function verticalFovDeg(hFovDeg, aspect) {
	const hFovRad = hFovDeg * (Math.PI / 180);
	const vFovRad = 2 * Math.atan(Math.tan(hFovRad / 2) / aspect);
	return vFovRad * (180 / Math.PI);
}

// Applies the letterbox rect to the canvas + HUD layer and updates the
// camera/renderer to match. Called once at init and on every resize.
export function applyLetterbox(canvas, hudEl, camera, renderer) {
	const rect = computeLetterboxRect();
	for (const el of [canvas, hudEl]) {
		el.style.left = `${rect.left}px`;
		el.style.top = `${rect.top}px`;
		el.style.width = `${rect.width}px`;
		el.style.height = `${rect.height}px`;
	}
	camera.aspect = CONFIG.camera.aspect;
	camera.fov = verticalFovDeg(CONFIG.camera.targetHFovDeg, CONFIG.camera.aspect);
	camera.updateProjectionMatrix();
	renderer.setSize(rect.width, rect.height, false);
	return rect;
}
