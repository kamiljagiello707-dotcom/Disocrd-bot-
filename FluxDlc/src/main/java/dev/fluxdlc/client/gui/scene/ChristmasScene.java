package dev.fluxdlc.client.gui.scene;

import dev.fluxdlc.client.render.FluxTextures;
import dev.fluxdlc.client.render.Mesh;
import dev.fluxdlc.client.render.Render2D;
import dev.fluxdlc.client.util.Colors;
import dev.fluxdlc.client.util.Easing;
import java.util.ArrayList;
import java.util.List;
import java.util.Random;
import net.minecraft.client.MinecraftClient;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.util.Identifier;

/**
 * The animated black &amp; white winter night shared by the loading screen, the main menu and every other menu
 * outside a world. It is a single instance, so the snow keeps falling seamlessly from screen to screen.
 */
public final class ChristmasScene {
	public static final ChristmasScene INSTANCE = new ChristmasScene();

	private final Random random = new Random(1225);
	private final List<Flake> flakes = new ArrayList<>();
	private final float[] starX = new float[220];
	private final float[] starY = new float[220];
	private final float[] starSize = new float[220];
	private final float[] starPhase = new float[220];
	private final float[] curve = new float[2 * 600];

	private long lastNanos = -1;
	private long frameNanos = -1;
	private float time;
	private float dt;
	private float mouseX;
	private float mouseY;
	private float parallaxX;
	private float parallaxY;
	private int width = -1;
	private int height = -1;

	private ChristmasScene() {
		Random r = new Random(42);
		for (int i = 0; i < this.starX.length; i++) {
			this.starX[i] = r.nextFloat();
			this.starY[i] = (float) Math.pow(r.nextFloat(), 1.4) * 0.72f;
			this.starSize[i] = r.nextFloat() < 0.08f ? 2.6f + r.nextFloat() * 1.4f : 0.9f + r.nextFloat() * 1.2f;
			this.starPhase[i] = r.nextFloat() * 6.283f;
		}
	}

	public float time() {
		return this.time;
	}

	// ------------------------------------------------------------------ simulation

	/** Advances the animation; safe to call several times per frame. */
	public void update(int w, int h, float mx, float my) {
		long now = System.nanoTime();
		if (now == this.frameNanos) {
			return;
		}
		this.frameNanos = now;
		this.dt = this.lastNanos < 0 ? 0 : Math.min(0.1f, (now - this.lastNanos) / 1e9f);
		this.lastNanos = now;
		this.time += this.dt;
		if (w != this.width || h != this.height) {
			this.resize(w, h);
		}
		this.mouseX = mx;
		this.mouseY = my;
		float tx = (mx / Math.max(1, w) - 0.5f) * 2;
		float ty = (my / Math.max(1, h) - 0.5f) * 2;
		this.parallaxX = Easing.approach(this.parallaxX, tx, 2.5f, this.dt);
		this.parallaxY = Easing.approach(this.parallaxY, ty, 2.5f, this.dt);
		for (Flake f : this.flakes) {
			f.update(this, w, h);
		}
	}

	private void resize(int w, int h) {
		boolean first = this.width < 0;
		this.width = w;
		this.height = h;
		int area = w * h;
		int far = area / 1700;
		int mid = area / 5200;
		int near = area / 15000;
		this.flakes.clear();
		for (int i = 0; i < far; i++) {
			this.flakes.add(new Flake(0, this.random, w, h));
		}
		for (int i = 0; i < mid; i++) {
			this.flakes.add(new Flake(1, this.random, w, h));
		}
		for (int i = 0; i < near; i++) {
			this.flakes.add(new Flake(2, this.random, w, h));
		}
		if (first) {
			this.time = 0;
		}
	}

	// ------------------------------------------------------------------ drawing

	/** Sky, moon, stars, distant hills and trees, far snow. */
	public void renderBack(DrawContext ctx, int w, int h, float mx, float my) {
		this.update(w, h, mx, my);
		Render2D.gradientV(ctx, 0, 0, w, h, 0xFF030304, 0xFF0D0D10);

		float t = this.time;
		// soft drifting light in the sky (monochrome "aurora")
		Mesh glow = Mesh.additive(FluxTextures.GLOW);
		for (int i = 0; i < 3; i++) {
			float gx = w * (0.25f + 0.25f * i) + (float) Math.sin(t * 0.07f + i * 2.1f) * w * 0.12f - this.parallaxX * 8;
			float gy = h * (0.22f + 0.05f * i) + (float) Math.cos(t * 0.05f + i * 1.3f) * h * 0.06f;
			float gs = h * (0.9f + 0.2f * i);
			glow.texRect(gx - gs, gy - gs * 0.45f, gs * 2, gs * 0.9f, Colors.white(0.045f));
		}
		glow.submit(ctx);

		this.renderStars(ctx, w, h);
		this.renderMoon(ctx, w, h);

		// distant snow
		this.renderFlakes(ctx, 0, w, h);

		// far hills + trees
		float farShift = -this.parallaxX * 6;
		int n = this.hill(w, h, 0.705f, 0.045f, 0.7f, farShift);
		this.renderTrees(ctx, w, h, 0, farShift, 0.70f, 0.045f, 0.7f);
		Render2D.fillBelow(ctx, this.curve, n, h, 0xFF17171A, 0xFF0B0B0D, Colors.white(0.10f), 1.2f);

		// mid hills + trees
		float midShift = -this.parallaxX * 13;
		this.renderTrees(ctx, w, h, 1, midShift, 0.785f, 0.035f, 1.9f);
		n = this.hill(w, h, 0.785f, 0.035f, 1.9f, midShift);
		Render2D.fillBelow(ctx, this.curve, n, h, 0xFF202024, 0xFF0F0F12, Colors.white(0.16f), 1.5f);

		this.renderFlakes(ctx, 1, w, h);
	}

	/** Front snow bank, near snow and the vignette. */
	public void renderFront(DrawContext ctx, int w, int h) {
		float shift = -this.parallaxX * 22;
		int n = this.hill(w, h, frontLine(), 0.022f, 3.3f, shift);
		Render2D.fillBelow(ctx, this.curve, n, h, 0xFFEDEDF0, 0xFFA2A2A9, Colors.white(0.9f), 2.5f);
		// sparkles in the snow bank
		Mesh sparkle = Mesh.additive(FluxTextures.GLOW);
		Random r = new Random(7);
		for (int i = 0; i < 26; i++) {
			float x = r.nextFloat() * w;
			float base = this.hillY(x - shift, w, h, frontLine(), 0.022f, 3.3f);
			float y = base + 3 + r.nextFloat() * (h - base - 6);
			float a = (float) Math.pow(Math.max(0, Math.sin(this.time * (0.9f + r.nextFloat()) + i * 1.7f)), 12);
			float s = 5 + r.nextFloat() * 4;
			sparkle.texRect(x + shift * 0.2f - s / 2, y - s / 2, s, s, Colors.white(a * 0.9f));
		}
		sparkle.submit(ctx);

		this.renderFlakes(ctx, 2, w, h);

		// vignette
		Render2D.gradientV(ctx, 0, 0, w, h * 0.22f, Colors.black(0.55f), 0);
		Render2D.gradientV(ctx, 0, h * 0.8f, w, h * 0.2f, 0, Colors.black(0.12f));
		Render2D.gradientH(ctx, 0, 0, w * 0.2f, h, Colors.black(0.45f), 0);
		Render2D.gradientH(ctx, w * 0.8f, 0, w * 0.2f, h, 0, Colors.black(0.45f));
	}

	/** Y (as a fraction of the height) of the front snow bank. */
	public static float frontLine() {
		return 0.885f;
	}

	/** Y of the front snow bank's surface at screen x. */
	public float frontY(float x, int w, int h) {
		float shift = -this.parallaxX * 22;
		return this.hillY(x - shift, w, h, frontLine(), 0.022f, 3.3f);
	}

	/**
	 * A garland of Christmas lights hanging across the top of the screen.
	 *
	 * @param lit 0..1, how far the bulbs have switched on from left to right
	 */
	public void renderLights(DrawContext ctx, int w, int h, float lit) {
		int spans = Math.max(2, Math.round(w / 330f));
		float sag = Math.max(16, Math.min(32, h * 0.055f));
		float spacing = 21;
		float t = this.time;
		float sway = (float) Math.sin(t * 0.8f) * 0.04f;
		int total = 0;
		List<float[]> bulbs = new ArrayList<>();
		for (int s = 0; s < spans; s++) {
			float xa = (float) s / spans * w;
			float xb = (float) (s + 1) / spans * w;
			int pts = 48;
			float[] wire = new float[(pts + 1) * 2];
			for (int i = 0; i <= pts; i++) {
				float u = (float) i / pts;
				wire[i * 2] = xa + (xb - xa) * u;
				wire[i * 2 + 1] = -2 + sag * (float) Math.sin(Math.PI * u) * (1 + sway * (float) Math.sin(Math.PI * u * 2));
			}
			Render2D.polyline(ctx, wire, pts + 1, 1.1f, 0xFF3A3A3F);
			int count = Math.max(3, Math.round((xb - xa) / spacing));
			for (int i = 1; i < count; i++) {
				float u = (float) i / count;
				float x = xa + (xb - xa) * u;
				float y = -2 + sag * (float) Math.sin(Math.PI * u) * (1 + sway * (float) Math.sin(Math.PI * u * 2));
				float slope = (float) Math.cos(Math.PI * u) * sag * (float) Math.PI / (xb - xa);
				bulbs.add(new float[]{x, y, (float) Math.atan(slope) * 0.6f, total++});
			}
		}

		Mesh glow = Mesh.additive(FluxTextures.GLOW);
		float[] bright = new float[bulbs.size()];
		for (int i = 0; i < bulbs.size(); i++) {
			float on = Easing.clamp01(lit * (total + 6) - i);
			float wave = 0.5f + 0.5f * (float) Math.sin(t * 2.3f - i * 0.62f);
			float twinkle = 0.3f + 0.7f * wave * wave * wave;
			float flicker = 0.92f + 0.08f * (float) Math.sin(t * 17 + i * 3.7f);
			bright[i] = on * twinkle * flicker;
			float[] b = bulbs.get(i);
			float gx = b[0] - (float) Math.sin(b[2]) * 6;
			float gy = b[1] + (float) Math.cos(b[2]) * 6;
			float gs = 30 + 8 * bright[i];
			glow.texRect(gx - gs / 2, gy - gs / 2, gs, gs, Colors.white(0.55f * bright[i]));
		}
		glow.submit(ctx);

		for (int i = 0; i < bulbs.size(); i++) {
			float[] b = bulbs.get(i);
			ctx.getMatrices().pushMatrix();
			ctx.getMatrices().translate(b[0], b[1]);
			ctx.getMatrices().rotate(b[2]);
			Render2D.roundRect(ctx, -1.7f, 0, 3.4f, 3.0f, 0.8f, 0xFF4A4A50, 0xFF2A2A2E);
			int top = Colors.lerp(0xFF505055, 0xFFFFFFFF, bright[i]);
			int bottom = Colors.lerp(0xFF2E2E33, 0xFFE6E6EA, bright[i]);
			Render2D.roundRect(ctx, -2.3f, 2.6f, 4.6f, 7.2f, 2.3f, top, bottom);
			Render2D.roundRect(ctx, -1.1f, 3.6f, 1.2f, 2.6f, 0.6f, Colors.white(0.25f + 0.55f * bright[i]));
			ctx.getMatrices().popMatrix();
		}
	}

	private void renderMoon(DrawContext ctx, int w, int h) {
		float r = Math.max(9, h * 0.034f);
		float cx = w * 0.585f - this.parallaxX * 4;
		float cy = h * 0.17f - this.parallaxY * 3;
		Mesh glow = Mesh.additive(FluxTextures.GLOW);
		float g = r * 9;
		glow.texRect(cx - g / 2, cy - g / 2, g, g, Colors.white(0.10f + 0.02f * (float) Math.sin(this.time * 0.6f)));
		float g2 = r * 3.4f;
		glow.texRect(cx - g2 / 2, cy - g2 / 2, g2, g2, Colors.white(0.22f));
		glow.submit(ctx);
		Render2D.circle(ctx, cx, cy, r, 0xFFF2F2F4);
		Render2D.circle(ctx, cx - r * 0.32f, cy - r * 0.18f, r * 0.24f, 0x33000000);
		Render2D.circle(ctx, cx + r * 0.30f, cy + r * 0.28f, r * 0.17f, 0x2A000000);
		Render2D.circle(ctx, cx + r * 0.18f, cy - r * 0.42f, r * 0.10f, 0x26000000);
		Render2D.circle(ctx, cx - r * 0.12f, cy + r * 0.45f, r * 0.12f, 0x20000000);
		// subtle terminator shading
		Render2D.circle(ctx, cx + r * 0.38f, cy - r * 0.05f, r * 0.92f, 0x14000000);
	}

	private void renderStars(DrawContext ctx, int w, int h) {
		Mesh m = Mesh.additive(FluxTextures.DOT);
		Mesh big = Mesh.additive(FluxTextures.GLOW);
		for (int i = 0; i < this.starX.length; i++) {
			float x = this.starX[i] * w - this.parallaxX * 3;
			float y = this.starY[i] * h - this.parallaxY * 2;
			float tw = 0.55f + 0.45f * (float) Math.sin(this.time * (0.8f + (i % 7) * 0.23f) + this.starPhase[i]);
			float s = this.starSize[i];
			float a = (s > 2.5f ? 0.95f : 0.65f) * tw;
			m.texRect(x - s / 2, y - s / 2, s, s, Colors.white(a));
			if (s > 2.5f) {
				float gs = s * 4.5f;
				big.texRect(x - gs / 2, y - gs / 2, gs, gs, Colors.white(0.20f * tw));
			}
		}
		m.submit(ctx);
		big.submit(ctx);
		// a few four-point sparkle stars
		for (int i = 0; i < this.starX.length; i += 37) {
			float x = this.starX[i] * w - this.parallaxX * 3;
			float y = this.starY[i] * h - this.parallaxY * 2;
			float tw = (float) Math.pow(0.5f + 0.5f * Math.sin(this.time * 1.3f + this.starPhase[i]), 3);
			float len = 4 + 4 * tw;
			Render2D.line(ctx, x - len, y, x + len, y, 0.6f, Colors.white(0.6f * tw));
			Render2D.line(ctx, x, y - len, x, y + len, 0.6f, Colors.white(0.6f * tw));
		}
	}

	private void renderFlakes(DrawContext ctx, int layer, int w, int h) {
		MinecraftClient mc = MinecraftClient.getInstance();
		int scale = mc.getWindow().getScaleFactor();
		if (layer == 0) {
			Mesh m = Mesh.additive(FluxTextures.DOT);
			for (Flake f : this.flakes) {
				if (f.layer == 0) {
					float x = f.x * w - this.parallaxX * 4;
					m.texRect(x - f.size / 2, f.y - f.size / 2, f.size, f.size, Colors.white(f.alpha));
				}
			}
			m.submit(ctx);
			return;
		}
		for (int kind = 0; kind < 3; kind++) {
			float typical = layer == 1 ? 6 : 12;
			Identifier tex = FluxTextures.pick("flake" + kind, FluxTextures.FLAKE, typical * scale);
			Mesh m = Mesh.textured(tex);
			float shift = layer == 1 ? -this.parallaxX * 10 : -this.parallaxX * 26;
			for (Flake f : this.flakes) {
				if (f.layer == layer && f.kind == kind) {
					m.texRotated(f.x * w + shift, f.y, f.size, f.size, f.rotation, Colors.white(f.alpha));
				}
			}
			m.submit(ctx);
		}
	}

	private void renderTrees(DrawContext ctx, int w, int h, int layer, float shift, float base, float amp, float seed) {
		int scale = MinecraftClient.getInstance().getWindow().getScaleFactor();
		Random r = new Random(layer == 0 ? 11 : 23);
		int count = layer == 0 ? 16 : 9;
		float th = h * (layer == 0 ? 0.10f : 0.17f);
		int tint = layer == 0 ? 0xFF8A8A90 : 0xFFE0E0E4;
		for (int kind = 0; kind < 2; kind++) {
			Identifier tex = FluxTextures.pick("tree" + kind, FluxTextures.TREE, th * 0.64f * 1.3f * scale);
			Mesh m = Mesh.textured(tex);
			Random rr = new Random(r.nextLong());
			for (int i = 0; i < count; i++) {
				float u = (i + 0.2f + rr.nextFloat() * 0.6f) / count;
				int k = rr.nextInt(2);
				float sz = th * (0.7f + rr.nextFloat() * 0.6f);
				if (k != kind) {
					continue;
				}
				if (layer == 1 && u > 0.08f && u < 0.42f) {
					continue; // keep the menu column readable
				}
				float x = u * (w + 60) - 30 + shift;
				float y = this.hillY(x - shift, w, h, base, amp, seed) + sz * 0.06f;
				float tw = sz * 0.64f;
				m.texRect(x - tw / 2, y - sz, tw, sz, tint);
			}
			m.submit(ctx);
		}
	}

	private int hill(int w, int h, float base, float amp, float seed, float shift) {
		int n = 0;
		float step = Math.max(4, w / 160f);
		for (float x = -step; x <= w + step && n < 599; x += step) {
			this.curve[n * 2] = x;
			this.curve[n * 2 + 1] = this.hillY(x - shift, w, h, base, amp, seed);
			n++;
		}
		return n;
	}

	private float hillY(float x, int w, int h, float base, float amp, float seed) {
		float u = x / Math.max(1, w);
		double y = Math.sin(u * 5.1 + seed) * 0.55 + Math.sin(u * 11.7 + seed * 2.3) * 0.28 + Math.sin(u * 23.3 + seed * 4.1) * 0.12;
		return h * (base + amp * (float) y);
	}

	// ------------------------------------------------------------------ flakes

	private static final class Flake {
		final int layer;
		final int kind;
		float x;
		float y;
		float vx;
		final float size;
		final float speed;
		final float swayAmp;
		final float swayFreq;
		final float phase;
		float rotation;
		final float spin;
		final float alpha;

		Flake(int layer, Random r, int w, int h) {
			this.layer = layer;
			this.kind = r.nextInt(3);
			this.x = r.nextFloat();
			this.y = r.nextFloat() * h;
			this.phase = r.nextFloat() * 6.283f;
			this.rotation = r.nextFloat() * 6.283f;
			switch (layer) {
				case 0 -> {
					this.size = 1.0f + r.nextFloat() * 1.4f;
					this.speed = 9 + r.nextFloat() * 10;
					this.swayAmp = 4 + r.nextFloat() * 6;
					this.swayFreq = 0.4f + r.nextFloat() * 0.5f;
					this.spin = 0;
					this.alpha = 0.25f + r.nextFloat() * 0.35f;
				}
				case 1 -> {
					this.size = 3.5f + r.nextFloat() * 3.5f;
					this.speed = 16 + r.nextFloat() * 14;
					this.swayAmp = 6 + r.nextFloat() * 10;
					this.swayFreq = 0.3f + r.nextFloat() * 0.5f;
					this.spin = (r.nextFloat() - 0.5f) * 1.2f;
					this.alpha = 0.55f + r.nextFloat() * 0.3f;
				}
				default -> {
					this.size = 8 + r.nextFloat() * 8;
					this.speed = 30 + r.nextFloat() * 22;
					this.swayAmp = 10 + r.nextFloat() * 16;
					this.swayFreq = 0.25f + r.nextFloat() * 0.4f;
					this.spin = (r.nextFloat() - 0.5f) * 1.6f;
					this.alpha = 0.75f + r.nextFloat() * 0.25f;
				}
			}
		}

		void update(ChristmasScene scene, int w, int h) {
			float dt = scene.dt;
			this.y += this.speed * dt;
			float sway = (float) Math.cos(scene.time * this.swayFreq + this.phase) * this.swayAmp * this.swayFreq * dt;
			// the cursor gently pushes nearby flakes away
			if (this.layer > 0) {
				float px = this.x * w;
				float dx = px - scene.mouseX;
				float dy = this.y - scene.mouseY;
				float d2 = dx * dx + dy * dy;
				float radius = this.layer == 2 ? 60 : 40;
				if (d2 < radius * radius && d2 > 0.01f) {
					float d = (float) Math.sqrt(d2);
					float force = (1 - d / radius) * 260 * dt;
					this.vx += dx / d * force;
					this.y += dy / d * force * 0.25f;
				}
			}
			this.vx *= (float) Math.exp(-2.2f * dt);
			this.x += (sway + this.vx * dt) / Math.max(1, w);
			this.rotation += this.spin * dt;
			if (this.y > h + 12) {
				this.y = -12;
				this.x = (float) Math.random();
				this.vx = 0;
			}
			if (this.x < -0.05f) {
				this.x += 1.1f;
			} else if (this.x > 1.05f) {
				this.x -= 1.1f;
			}
		}
	}
}
