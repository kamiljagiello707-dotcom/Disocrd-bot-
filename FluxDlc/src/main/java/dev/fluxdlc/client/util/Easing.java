package dev.fluxdlc.client.util;

/** Easing curves; every function maps 0..1 to 0..1 (some overshoot). */
public final class Easing {
	private Easing() {
	}

	public static float clamp01(float t) {
		return t < 0 ? 0 : (t > 1 ? 1 : t);
	}

	/** 0..1 progress of {@code time} through the window [start, start + duration]. */
	public static float progress(float time, float start, float duration) {
		return clamp01((time - start) / duration);
	}

	public static float outCubic(float t) {
		t = clamp01(t);
		float f = 1 - t;
		return 1 - f * f * f;
	}

	public static float outQuart(float t) {
		t = clamp01(t);
		float f = 1 - t;
		return 1 - f * f * f * f;
	}

	public static float outExpo(float t) {
		t = clamp01(t);
		return t >= 1 ? 1 : 1 - (float) Math.pow(2, -10 * t);
	}

	public static float inOutCubic(float t) {
		t = clamp01(t);
		return t < 0.5f ? 4 * t * t * t : 1 - (float) Math.pow(-2 * t + 2, 3) / 2;
	}

	public static float inOutSine(float t) {
		t = clamp01(t);
		return (float) (-(Math.cos(Math.PI * t) - 1) / 2);
	}

	public static float outBack(float t) {
		t = clamp01(t);
		float c1 = 1.70158f;
		float c3 = c1 + 1;
		float f = t - 1;
		return 1 + c3 * f * f * f + c1 * f * f;
	}

	public static float lerp(float a, float b, float t) {
		return a + (b - a) * t;
	}

	/** Frame-rate independent exponential approach of {@code current} towards {@code target}. */
	public static float approach(float current, float target, float speed, float dt) {
		return current + (target - current) * (1 - (float) Math.exp(-speed * dt));
	}
}
