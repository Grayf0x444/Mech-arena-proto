// Every tuning value in the design doc lives here. Balance passes = edit this file only.
// Angles are stored in degrees and converted to radians at the point of use.

export const CONFIG = {

	world: {
		gravity: 30, // m/s^2, used only to keep the capsule glued to ground geometry
	},

	player: {
		radius: 1.2,
		height: 4.0,
		eyeHeight: 3.2,
		maxHealth: 100.0,
		respawnDelay: 3.0,
		spawnProtection: 2.0,
	},

	movement: {
		walkSpeed: 7.0,
		acceleration: 40,
		friction: 30,
		stepHeight: 0.4,
		maxSlopeDeg: 40,
		turnRateDegPerSec: 120,
	},

	boost: {
		speed: 18.0,
		capacity: 100,
		drainRate: 40, // units/s
		refillRate: 20, // units/s
		refillDelay: 1.0, // s after release before refill begins
		minToActivate: 20,
		lerpTime: 0.15, // s, instant-in
	},

	beamGun: {
		fireRate: 10, // rounds/s
		damage: 1.8, // percent per hit
		heatPerShot: 4,
		heatCap: 100,
		cooldownRate: 25, // units/s
		cooldownDelay: 0.6, // s after last shot before cooldown begins
		overheatLockout: 2.0,
		spreadColdDeg: 0.4,
		spreadHotDeg: 1.8,
		maxRange: 200,
		falloffStart: 60,
		falloffEnd: 120,
		falloffMinMult: 0.5,
	},

	cannon: {
		directDamage: 40,
		splashDamage: 20,
		splashRadius: 2.5,
		projectileSpeed: 120,
		windup: 0.5,
		windupSpeedMult: 0.3,
		cooldown: 6.0,
	},

	saber: {
		damage: 22,
		range: 4.5,
		arcDeg: 90,
		windup: 0.15,
		activeWindow: 0.20,
		recovery: 0.45,
		lungeDistance: 6.0,
		cooldown: 1.2,
	},

	grenade: {
		damage: 5,
		stunDuration: 1.2,
		blastRadius: 6.0,
		throwSpeed: 25,
		fuse: 1.2,
		charges: 2,
		rechargeTime: 12.0,
	},

	lockOn: {
		coneDeg: 5,
		maxRange: 150,
		timeToAcquire: 0.25,
		timeToDrop: 0.5,
	},

	ai: {
		reactionDelay: 0.25,
		aimErrorConeDeg: 2.5,
		aimResampleInterval: 0.4,
		leadPredictionErrorPct: 0.15,
		engageStandoffMin: 15,
		engageStandoffMax: 25,
		strafeFlipMin: 0.8,
		strafeFlipMax: 1.6,
		saberRange: 6,
		cannonRange: 25,
		grenadeHpThreshold: 40,
		retreatHpThreshold: 25,
	},

	match: {
		fragLimit: 15,
		timeLimitSeconds: 8 * 60,
		botCount: 6,
	},

	sim: {
		fixedTimestep: 1 / 60,
		maxDevicePixelRatio: 1.5,
	},

};
