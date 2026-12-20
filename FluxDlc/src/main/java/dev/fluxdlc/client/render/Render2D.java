package dev.fluxdlc.client.render;

import dev.fluxdlc.client.util.Colors;
import net.minecraft.client.MinecraftClient;
import net.minecraft.client.gui.DrawContext;
import org.joml.Matrix3x2fc;

/**
 * Anti-aliased vector shapes for the GUI. Every edge gets a feather exactly one physical pixel wide,
 * so shapes look smooth at any GUI scale and while moving by fractions of a pixel.
 */
public final class Render2D {
	private static final int MAX_SEGMENTS = 64;
	private static final float[] OX = new float[MAX_SEGMENTS * 4 + 8];
	private static final float[] OY = new float[MAX_SEGMENTS * 4 + 8];
	private static final float[] NX = new float[MAX_SEGMENTS * 4 + 8];
	private static final float[] NY = new float[MAX_SEGMENTS * 4 + 8];

	private Render2D() {
	}

	/** Size of one physical pixel in the current GUI coordinate space. */
	public static float px(DrawContext context) {
		Matrix3x2fc m = context.getMatrices();
		float scale = (float) Math.sqrt(m.m00() * m.m00() + m.m01() * m.m01());
		int window = MinecraftClient.getInstance().getWindow().getScaleFactor();
		return 1.0f / Math.max(0.0001f, scale * window);
	}

	// ------------------------------------------------------------------ rectangles

	public static void rect(DrawContext ctx, float x, float y, float w, float h, int color) {
		Mesh.color().quad(x, y, color, x, y + h, color, x + w, y + h, color, x + w, y, color).submit(ctx);
	}

	public static void gradientV(DrawContext ctx, float x, float y, float w, float h, int top, int bottom) {
		Mesh.color().quad(x, y, top, x, y + h, bottom, x + w, y + h, bottom, x + w, y, top).submit(ctx);
	}

	public static void gradientH(DrawContext ctx, float x, float y, float w, float h, int left, int right) {
		Mesh.color().quad(x, y, left, x, y + h, left, x + w, y + h, right, x + w, y, right).submit(ctx);
	}

	// ------------------------------------------------------------------ rounded rectangles

	/** Builds the outline of a rounded rectangle (clockwise) with outward normals. Returns point count. */
	private static int outline(DrawContext ctx, float x, float y, float w, float h, float r) {
		r = Math.max(0, Math.min(r, Math.min(w, h) / 2));
		float px = px(ctx);
		int seg = Math.max(2, Math.min(MAX_SEGMENTS, (int) Math.ceil(r / px * 0.5f)));
		int n = 0;
		float[][] corners = {
			{x + r, y + r, (float) Math.PI},
			{x + w - r, y + r, (float) (Math.PI * 1.5)},
			{x + w - r, y + h - r, 0},
			{x + r, y + h - r, (float) (Math.PI * 0.5)}
		};
		for (float[] c : corners) {
			for (int i = 0; i <= seg; i++) {
				float a = c[2] + (float) (Math.PI / 2) * i / seg;
				float cos = (float) Math.cos(a);
				float sin = (float) Math.sin(a);
				OX[n] = c[0] + cos * r;
				OY[n] = c[1] + sin * r;
				NX[n] = cos;
				NY[n] = sin;
				n++;
			}
		}
		return n;
	}

	public static void roundRect(DrawContext ctx, float x, float y, float w, float h, float r, int color) {
		roundRect(ctx, x, y, w, h, r, color, color);
	}

	/** Filled rounded rectangle with a vertical gradient. */
	public static void roundRect(DrawContext ctx, float x, float y, float w, float h, float r, int top, int bottom) {
		if (w <= 0 || h <= 0) {
			return;
		}
		int n = outline(ctx, x, y, w, h, r);
		float f = px(ctx) * 0.5f;
		float cx = x + w / 2, cy = y + h / 2;
		int cc = Colors.lerp(top, bottom, 0.5f);
		Mesh m = Mesh.color();
		for (int i = 0; i < n; i++) {
			int j = (i + 1) % n;
			float ix1 = OX[i] - NX[i] * f, iy1 = OY[i] - NY[i] * f;
			float ix2 = OX[j] - NX[j] * f, iy2 = OY[j] - NY[j] * f;
			float ox1 = OX[i] + NX[i] * f, oy1 = OY[i] + NY[i] * f;
			float ox2 = OX[j] + NX[j] * f, oy2 = OY[j] + NY[j] * f;
			int c1 = Colors.lerp(top, bottom, (iy1 - y) / h);
			int c2 = Colors.lerp(top, bottom, (iy2 - y) / h);
			m.tri(cx, cy, cc, ix1, iy1, c1, ix2, iy2, c2);
			m.quad(ix1, iy1, c1, ox1, oy1, Colors.fade(c1, 0), ox2, oy2, Colors.fade(c2, 0), ix2, iy2, c2);
		}
		m.submit(ctx);
	}

	/** Rounded rectangle outline drawn inside the bounds. */
	public static void roundRectOutline(DrawContext ctx, float x, float y, float w, float h, float r, float thickness, int color) {
		if (w <= 0 || h <= 0) {
			return;
		}
		float half = thickness / 2;
		int n = outline(ctx, x + half, y + half, w - thickness, h - thickness, Math.max(0, r - half));
		float f = px(ctx) * 0.5f;
		float core = Math.max(0, half - f);
		int c = thickness < px(ctx) ? Colors.fade(color, thickness / px(ctx)) : color;
		int z = Colors.fade(color, 0);
		float edge = Math.max(half + f, f * 2);
		Mesh m = Mesh.color();
		for (int i = 0; i < n; i++) {
			int j = (i + 1) % n;
			// outer feather, core, inner feather
			ring(m, i, j, core, edge, c, z);
			ring(m, i, j, -core, core, c, c);
			ring(m, i, j, -edge, -core, z, c);
		}
		m.submit(ctx);
	}

	private static void ring(Mesh m, int i, int j, float from, float to, int cFrom, int cTo) {
		m.quad(
			OX[i] + NX[i] * from, OY[i] + NY[i] * from, cFrom,
			OX[i] + NX[i] * to, OY[i] + NY[i] * to, cTo,
			OX[j] + NX[j] * to, OY[j] + NY[j] * to, cTo,
			OX[j] + NX[j] * from, OY[j] + NY[j] * from, cFrom
		);
	}

	/** Soft shadow / glow around a rounded rectangle. {@code fill} also fills the inside. */
	public static void shadow(DrawContext ctx, float x, float y, float w, float h, float r, float spread, int color, boolean fill) {
		int n = outline(ctx, x, y, w, h, r);
		Mesh m = Mesh.color();
		if (fill) {
			float cx = x + w / 2, cy = y + h / 2;
			for (int i = 0; i < n; i++) {
				int j = (i + 1) % n;
				m.tri(cx, cy, color, OX[i], OY[i], color, OX[j], OY[j], color);
			}
		}
		int steps = 6;
		for (int s = 0; s < steps; s++) {
			float t0 = (float) s / steps, t1 = (float) (s + 1) / steps;
			int c0 = Colors.fade(color, gauss(t0));
			int c1 = Colors.fade(color, gauss(t1));
			for (int i = 0; i < n; i++) {
				int j = (i + 1) % n;
				ring(m, i, j, spread * t0, spread * t1, c0, c1);
			}
		}
		m.submit(ctx);
	}

	private static float gauss(float t) {
		return (float) Math.exp(-t * t * 4.5f) * (1 - t);
	}

	// ------------------------------------------------------------------ circles

	public static void circle(DrawContext ctx, float cx, float cy, float radius, int color) {
		roundRect(ctx, cx - radius, cy - radius, radius * 2, radius * 2, radius, color, color);
	}

	public static void circleOutline(DrawContext ctx, float cx, float cy, float radius, float thickness, int color) {
		roundRectOutline(ctx, cx - radius, cy - radius, radius * 2, radius * 2, radius, thickness, color);
	}

	/** Anti-aliased arc stroke. Angles in radians, 0 = right, clockwise on screen. */
	public static void arc(DrawContext ctx, float cx, float cy, float radius, float thickness, float start, float sweep, int color) {
		float px = px(ctx);
		int seg = Math.max(6, Math.min(256, (int) Math.ceil(Math.abs(sweep) * radius / px * 0.35f)));
		float f = px * 0.5f;
		float half = thickness / 2;
		float core = Math.max(0, half - f);
		float edge = half + f;
		int z = Colors.fade(color, 0);
		Mesh m = Mesh.color();
		for (int i = 0; i < seg; i++) {
			float a0 = start + sweep * i / seg;
			float a1 = start + sweep * (i + 1) / seg;
			float c0 = (float) Math.cos(a0), s0 = (float) Math.sin(a0);
			float c1 = (float) Math.cos(a1), s1 = (float) Math.sin(a1);
			arcBand(m, cx, cy, radius, c0, s0, c1, s1, core, edge, color, z);
			arcBand(m, cx, cy, radius, c0, s0, c1, s1, -core, core, color, color);
			arcBand(m, cx, cy, radius, c0, s0, c1, s1, -edge, -core, z, color);
		}
		m.submit(ctx);
	}

	private static void arcBand(Mesh m, float cx, float cy, float r, float c0, float s0, float c1, float s1, float from, float to, int cf, int ct) {
		m.quad(
			cx + c0 * (r + from), cy + s0 * (r + from), cf,
			cx + c0 * (r + to), cy + s0 * (r + to), ct,
			cx + c1 * (r + to), cy + s1 * (r + to), ct,
			cx + c1 * (r + from), cy + s1 * (r + from), cf
		);
	}

	// ------------------------------------------------------------------ lines and curves

	/** Anti-aliased polyline through {@code pts} (x0, y0, x1, y1, ...). */
	public static void polyline(DrawContext ctx, float[] pts, int count, float thickness, int color) {
		if (count < 2) {
			return;
		}
		float px = px(ctx);
		float f = px * 0.5f;
		float half = Math.max(thickness, px) / 2;
		int c = thickness < px ? Colors.fade(color, thickness / px) : color;
		float core = Math.max(0, half - f);
		float edge = half + f;
		int z = Colors.fade(color, 0);
		Mesh m = Mesh.color();
		float pnx = 0, pny = 0;
		for (int i = 0; i < count; i++) {
			float nx, ny;
			float dx, dy;
			if (i == 0) {
				dx = pts[2] - pts[0];
				dy = pts[3] - pts[1];
			} else if (i == count - 1) {
				dx = pts[i * 2] - pts[i * 2 - 2];
				dy = pts[i * 2 + 1] - pts[i * 2 - 1];
			} else {
				dx = pts[i * 2 + 2] - pts[i * 2 - 2];
				dy = pts[i * 2 + 3] - pts[i * 2 - 1];
			}
			float len = (float) Math.sqrt(dx * dx + dy * dy);
			if (len < 1e-6f) {
				nx = pnx;
				ny = pny;
			} else {
				nx = -dy / len;
				ny = dx / len;
			}
			if (i > 0) {
				float x0 = pts[i * 2 - 2], y0 = pts[i * 2 - 1];
				float x1 = pts[i * 2], y1 = pts[i * 2 + 1];
				band(m, x0, y0, pnx, pny, x1, y1, nx, ny, core, edge, c, z);
				band(m, x0, y0, pnx, pny, x1, y1, nx, ny, -core, core, c, c);
				band(m, x0, y0, pnx, pny, x1, y1, nx, ny, -edge, -core, z, c);
			}
			pnx = nx;
			pny = ny;
		}
		m.submit(ctx);
	}

	private static void band(Mesh m, float x0, float y0, float n0x, float n0y, float x1, float y1, float n1x, float n1y,
							 float from, float to, int cf, int ct) {
		m.quad(
			x0 + n0x * from, y0 + n0y * from, cf,
			x0 + n0x * to, y0 + n0y * to, ct,
			x1 + n1x * to, y1 + n1y * to, ct,
			x1 + n1x * from, y1 + n1y * from, cf
		);
	}

	public static void line(DrawContext ctx, float x1, float y1, float x2, float y2, float thickness, int color) {
		polyline(ctx, new float[]{x1, y1, x2, y2}, 2, thickness, color);
	}

	/**
	 * Fills the area between a curve (sorted by x) and {@code bottom}. The colour fades from {@code top}
	 * at the curve to {@code bottomColor} at the bottom, the curve edge is anti-aliased and gets an optional rim light.
	 */
	public static void fillBelow(DrawContext ctx, float[] pts, int count, float bottom, int top, int bottomColor, int rim, float rimWidth) {
		float f = px(ctx);
		Mesh m = Mesh.color();
		int zTop = Colors.fade(top, 0);
		for (int i = 0; i + 1 < count; i++) {
			float x0 = pts[i * 2], y0 = pts[i * 2 + 1];
			float x1 = pts[i * 2 + 2], y1 = pts[i * 2 + 3];
			m.quad(x0, y0, top, x0, bottom, bottomColor, x1, bottom, bottomColor, x1, y1, top);
			m.quad(x0, y0 - f, zTop, x0, y0, top, x1, y1, top, x1, y1 - f, zTop);
		}
		m.submit(ctx);
		if (rimWidth > 0 && Colors.alpha(rim) > 0) {
			Mesh r = Mesh.color();
			int zr = Colors.fade(rim, 0);
			for (int i = 0; i + 1 < count; i++) {
				float x0 = pts[i * 2], y0 = pts[i * 2 + 1];
				float x1 = pts[i * 2 + 2], y1 = pts[i * 2 + 3];
				r.quad(x0, y0, rim, x0, y0 + rimWidth, zr, x1, y1 + rimWidth, zr, x1, y1, rim);
				r.quad(x0, y0 - f, zr, x0, y0, rim, x1, y1, rim, x1, y1 - f, zr);
			}
			r.submit(ctx);
		}
	}
}
