package dev.fluxdlc.client.util;

/** ARGB helpers. */
public final class Colors {
	private Colors() {
	}

	public static int argb(int a, int r, int g, int b) {
		return (clamp(a) << 24) | (clamp(r) << 16) | (clamp(g) << 8) | clamp(b);
	}

	public static int gray(int v, float alpha) {
		return argb(Math.round(alpha * 255), v, v, v);
	}

	public static int white(float alpha) {
		return gray(255, alpha);
	}

	public static int black(float alpha) {
		return gray(0, alpha);
	}

	public static int alpha(int color) {
		return color >>> 24;
	}

	/** Multiplies the alpha channel of {@code color} by {@code factor}. */
	public static int fade(int color, float factor) {
		int a = Math.round(alpha(color) * Math.max(0, Math.min(1, factor)));
		return (a << 24) | (color & 0xFFFFFF);
	}

	public static int withAlpha(int color, float alpha) {
		return (clamp(Math.round(alpha * 255)) << 24) | (color & 0xFFFFFF);
	}

	public static int lerp(int c1, int c2, float t) {
		t = Math.max(0, Math.min(1, t));
		int a = Math.round(((c1 >>> 24) & 255) + (((c2 >>> 24) & 255) - ((c1 >>> 24) & 255)) * t);
		int r = Math.round(((c1 >> 16) & 255) + (((c2 >> 16) & 255) - ((c1 >> 16) & 255)) * t);
		int g = Math.round(((c1 >> 8) & 255) + (((c2 >> 8) & 255) - ((c1 >> 8) & 255)) * t);
		int b = Math.round((c1 & 255) + ((c2 & 255) - (c1 & 255)) * t);
		return argb(a, r, g, b);
	}

	private static int clamp(int v) {
		return v < 0 ? 0 : (v > 255 ? 255 : v);
	}
}
