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

	// Quake-style ground move: friction runs first and scales with current
	// speed (never a flat brake), then acceleration only fills the remaining
	// deficit toward maxSpeed. See player.js. accelMultiplier/frictionRate
	// are rates, not m/s^2 -- do not treat them as the old linear model's
	// constants, the units changed on purpose.
	movement: {
		walkSpeed: 7.0, // = MAX_SPEED
		accelMultiplier: 10.0, // ACCEL: dimensionless, scales maxSpeed per second
		frictionRate: 6.0, // FRICTION: 1/s, proportional braking
		stopSpeed: 1.5, // STOP_SPEED: floor so friction can't asymptote forever
		stepHeight: 0.4,
		maxSlopeDeg: 40,
		turnRateDegPerSec: 120, // TURN_RATE
		turnRampTime: 0.12, // TURN_RAMP: ramp-in from turnRampStartMult to full rate
		turnRampStartMult: 0.5, // Doom's first-tic-of-a-turn is half rate
		turnBoostMultiplier: 1.6, // turn faster while boosting, like Doom's run-turn
		turnPrecisionMultiplier: 1 / 3, // Shift-held fine aim
	},

	boost: {
		speed: 18.0, // = BOOST_SPEED
		frictionRate: 4.0, // BOOST_FRICTION: lower than ground friction = more glide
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
		dtMax: 0.05, // DT_MAX: clamp on accumulated frame time, not the fixed tick itself
	},

	camera: {
		aspect: 16 / 9, // canvas is letterboxed to this regardless of device orientation
		targetHFovDeg: 95, // vertical FOV is derived from this so peripheral flow stays readable in portrait
		bobFrequencyHz: 1.8,
		bobAmplitude: 0.035, // m, at walk speed; scales with current speed
		bobMinSpeed: 1.0, // m/s, below this bob is fully off
		boostFovKickDeg: 8,
		boostFovKickInTime: 0.15, // s
		boostFovKickOutTime: 0.25, // s
	},

};
