package dev.fluxdlc.client.gui;

import dev.fluxdlc.client.gui.scene.ChristmasScene;
import dev.fluxdlc.client.render.FluxTextures;
import dev.fluxdlc.client.render.Mesh;
import dev.fluxdlc.client.render.Render2D;
import dev.fluxdlc.client.util.Colors;
import dev.fluxdlc.client.util.Easing;
import net.minecraft.client.MinecraftClient;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.util.Window;
import net.minecraft.util.Identifier;

/**
 * The FluxDlc loading screen: the snowy night scene, the logo with a breathing glow and a smooth progress bar.
 * Uses no fonts, because fonts are not loaded yet while the game starts.
 */
public final class FluxLoadingScreen {
	private static long startNanos = -1;
	private static float shownProgress;

	private FluxLoadingScreen() {
	}

	public static void render(DrawContext ctx, int w, int h, float progress, float alpha, float barAlpha, boolean drawScene, boolean reloading) {
		long now = System.nanoTime();
		if (startNanos < 0) {
			startNanos = now;
		}
		float t = (now - startNanos) / 1e9f;
		MinecraftClient mc = MinecraftClient.getInstance();
		Window window = mc.getWindow();
		ChristmasScene scene = ChristmasScene.INSTANCE;
		float mx = (float) mc.mouse.getScaledX(window);
		float my = (float) mc.mouse.getScaledY(window);

		if (drawScene) {
			scene.renderBack(ctx, w, h, mx, my);
			scene.renderFront(ctx, w, h);
			scene.renderLights(ctx, w, h, Math.min(1, progress * 1.15f));
		} else if (reloading) {
			Render2D.rect(ctx, 0, 0, w, h, Colors.gray(4, 0.92f * alpha));
		}
		if (alpha <= 0.003f) {
			return;
		}
		// darken the middle a little so the logo pops
		Mesh.textured(FluxTextures.GLOW)
			.texRect(w / 2f - w * 0.45f, h * 0.45f - h * 0.38f, w * 0.9f, h * 0.76f, Colors.black(0.55f * alpha))
			.submit(ctx);

		int gui = window.getScaleFactor();
		float appear = Easing.outCubic(Easing.progress(t, 0.05f, 0.9f));
		float logoW = Math.min(w * 0.44f, 300);
		Identifier logo = FluxTextures.pick("logo", FluxTextures.LOGO, logoW * gui);
		float logoH = logoW / Math.max(1, FluxTextures.aspect(logo));
		float scale = 0.92f + 0.08f * Easing.outBack(Easing.progress(t, 0.05f, 0.9f));
		float cx = w / 2f;
		float cy = h * 0.43f + (1 - appear) * 6;
		float a = alpha * appear;

		ctx.getMatrices().pushMatrix();
		ctx.getMatrices().translate(cx, cy);
		ctx.getMatrices().scale(scale, scale);
		float pad = logoH * 0.35f;
		float pulse = 0.30f + 0.12f * (float) Math.sin(t * 2.0f);
		Mesh.additive(FluxTextures.LOGO_GLOW)
			.texRect(-logoW / 2 - pad, -logoH / 2 - pad, logoW + pad * 2, logoH + pad * 2, Colors.white(pulse * a))
			.submit(ctx);
		Mesh.textured(logo).texRect(-logoW / 2, -logoH / 2, logoW, logoH, Colors.white(a)).submit(ctx);
		ctx.getMatrices().popMatrix();

		// progress bar
		shownProgress = Easing.approach(shownProgress, progress, 6, 1 / 60f);
		float ba = a * barAlpha;
		if (ba > 0.003f) {
			float bw = logoW * 0.78f;
			float bh = 3.2f;
			float bx = cx - bw / 2;
			float by = cy + logoH / 2 + 18;
			Render2D.roundRect(ctx, bx, by, bw, bh, bh / 2, Colors.white(0.12f * ba));
			float fw = Math.max(bh, bw * shownProgress);
			Render2D.roundRect(ctx, bx, by, fw, bh, bh / 2, Colors.white(0.75f * ba), Colors.white(0.95f * ba));
			// moving shimmer on the filled part
			float s = (t * 0.7f) % 1.4f - 0.2f;
			float sx = bx + fw * s;
			if (s > 0 && s < 1) {
				Mesh.additive(FluxTextures.GLOW).texRect(sx - 10, by - 4, 20, bh + 8, Colors.white(0.5f * ba)).submit(ctx);
			}
			// glowing head with a spinning snowflake
			float hx = bx + fw;
			float hy = by + bh / 2;
			Mesh.additive(FluxTextures.GLOW).texRect(hx - 14, hy - 14, 28, 28, Colors.white(0.55f * ba)).submit(ctx);
			Identifier flake = FluxTextures.pick("flake0", FluxTextures.FLAKE, 11 * gui);
			Mesh.textured(flake).texRotated(hx, hy, 11, 11, t * 1.6f, Colors.white(ba)).submit(ctx);
			// three dots "breathing" under the bar
			for (int i = 0; i < 3; i++) {
				float d = 0.5f + 0.5f * (float) Math.sin(t * 4 - i * 0.7f);
				Render2D.circle(ctx, cx - 8 + i * 8, by + 14, 1.4f + 0.5f * d, Colors.white((0.25f + 0.55f * d) * ba));
			}
		}
	}
}
