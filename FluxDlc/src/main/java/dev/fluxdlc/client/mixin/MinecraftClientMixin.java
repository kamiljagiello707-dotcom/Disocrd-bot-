package dev.fluxdlc.client.mixin;

import dev.fluxdlc.client.gui.FluxMainMenu;
import net.minecraft.client.MinecraftClient;
import net.minecraft.client.gui.screen.Screen;
import net.minecraft.client.gui.screen.TitleScreen;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.ModifyVariable;

/** Every time the game would open the vanilla title screen, FluxDlc's menu is opened instead. */
@Mixin(MinecraftClient.class)
public abstract class MinecraftClientMixin {
	@ModifyVariable(method = "setScreen", at = @At("HEAD"), argsOnly = true)
	private Screen fluxdlc$replaceTitleScreen(Screen screen) {
		return screen instanceof TitleScreen ? new FluxMainMenu() : screen;
	}
}
