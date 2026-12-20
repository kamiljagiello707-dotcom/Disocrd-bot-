package dev.fluxdlc.client.mixin;

import dev.fluxdlc.client.gui.scene.ChristmasScene;
import net.minecraft.client.MinecraftClient;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.gui.screen.Screen;
import net.minecraft.client.util.Window;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Shadow;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

/** Menus outside a world (options, world list, servers...) show the same snowy scene instead of the panorama. */
@Mixin(Screen.class)
public abstract class ScreenMixin {
	@Shadow
	public int width;
	@Shadow
	public int height;

	@Inject(method = "renderPanoramaBackground", at = @At("HEAD"), cancellable = true)
	private void fluxdlc$christmasBackground(DrawContext context, float deltaTicks, CallbackInfo ci) {
		MinecraftClient client = MinecraftClient.getInstance();
		Window window = client.getWindow();
		float mx = (float) client.mouse.getScaledX(window);
		float my = (float) client.mouse.getScaledY(window);
		ChristmasScene scene = ChristmasScene.INSTANCE;
		scene.renderBack(context, this.width, this.height, mx, my);
		scene.renderFront(context, this.width, this.height);
		scene.renderLights(context, this.width, this.height, 1);
		ci.cancel();
	}
}
