package dev.fluxdlc.client.mixin;

import com.mojang.blaze3d.systems.RenderSystem;
import dev.fluxdlc.client.gui.FluxLoadingScreen;
import dev.fluxdlc.client.gui.FluxSplashState;
import dev.fluxdlc.client.render.FluxTextures;
import dev.fluxdlc.client.util.Easing;
import net.minecraft.client.MinecraftClient;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.gui.screen.SplashOverlay;
import net.minecraft.client.texture.TextureManager;
import net.minecraft.resource.ResourceReload;
import net.minecraft.util.Util;
import org.spongepowered.asm.mixin.Final;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Shadow;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

/** Replaces the Mojang Studios loading screen with the FluxDlc one (same timing logic as vanilla). */
@Mixin(SplashOverlay.class)
public abstract class SplashOverlayMixin {
	private static final long HOLD_MS = 350;
	private static final long FADE_MS = 750;

	@Shadow
	@Final
	private MinecraftClient client;
	@Shadow
	@Final
	private ResourceReload reload;
	@Shadow
	@Final
	private boolean reloading;
	@Shadow
	private float progress;
	@Shadow
	private long reloadCompleteTime;
	@Shadow
	private long reloadStartTime;

	@Inject(method = "init", at = @At("TAIL"))
	private static void fluxdlc$registerTextures(TextureManager textureManager, CallbackInfo ci) {
		FluxTextures.registerEarly(textureManager);
	}

	@Inject(method = "render", at = @At("HEAD"), cancellable = true)
	private void fluxdlc$render(DrawContext context, int mouseX, int mouseY, float deltaTicks, CallbackInfo ci) {
		ci.cancel();
		int w = context.getScaledWindowWidth();
		int h = context.getScaledWindowHeight();
		long now = Util.getMeasuringTimeMs();
		if (this.reloading && this.reloadStartTime == -1L) {
			this.reloadStartTime = now;
		}
		long sinceComplete = this.reloadCompleteTime > -1L ? now - this.reloadCompleteTime : -1;
		float fadeIn = this.reloadStartTime > -1L ? (now - this.reloadStartTime) / 500.0F : -1.0F;

		float alpha;
		boolean drawScene;
		if (sinceComplete >= HOLD_MS) {
			// reveal whatever is underneath (the main menu shares the same scene, so only the overlay UI fades)
			if (this.client.currentScreen != null) {
				this.client.currentScreen.renderWithTooltip(context, 0, 0, deltaTicks);
			} else {
				this.client.inGameHud.renderDeferredSubtitles();
			}
			if (!this.reloading && FluxSplashState.revealNanos < 0) {
				FluxSplashState.revealNanos = System.nanoTime() - (sinceComplete - HOLD_MS) * 1_000_000L;
			}
			FluxSplashState.loading = false;
			context.createNewRootLayer();
			alpha = 1 - Easing.inOutCubic((sinceComplete - HOLD_MS) / (float) FADE_MS);
			drawScene = false;
		} else if (this.reloading) {
			if (this.client.currentScreen != null && fadeIn < 1.0F) {
				this.client.currentScreen.renderWithTooltip(context, mouseX, mouseY, deltaTicks);
			} else {
				this.client.inGameHud.renderDeferredSubtitles();
			}
			context.createNewRootLayer();
			alpha = Math.max(0.15f, Math.min(1, fadeIn));
			drawScene = false;
		} else {
			RenderSystem.getDevice().createCommandEncoder().clearColorTexture(this.client.getFramebuffer().getColorAttachment(), 0xFF000000);
			FluxSplashState.loading = true;
			alpha = 1;
			drawScene = true;
		}

		float target = this.reload.getProgress();
		this.progress = Math.max(0, Math.min(1, this.progress * 0.95F + target * 0.050000012F));
		float barAlpha = sinceComplete < 0 ? 1 : 1 - Easing.clamp01(sinceComplete / (float) HOLD_MS);
		FluxLoadingScreen.render(context, w, h, this.progress, alpha, barAlpha, drawScene, this.reloading);

		if (sinceComplete >= HOLD_MS + FADE_MS) {
			this.client.setOverlay(null);
		}
	}
}
