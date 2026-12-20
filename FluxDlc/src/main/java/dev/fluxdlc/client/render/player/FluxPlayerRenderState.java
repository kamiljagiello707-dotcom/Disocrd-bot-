package dev.fluxdlc.client.render.player;

import net.minecraft.client.gui.ScreenRect;
import net.minecraft.client.gui.render.state.special.SpecialGuiElementRenderState;
import net.minecraft.client.render.entity.model.PlayerEntityModel;
import net.minecraft.util.Identifier;
import org.jspecify.annotations.Nullable;

/** Player model (with a santa hat) rendered into the GUI at full window resolution. */
public record FluxPlayerRenderState(
	PlayerEntityModel playerModel,
	Identifier texture,
	boolean santaHat,
	float xRotation,
	float yRotation,
	float yPivot,
	int x1,
	int y1,
	int x2,
	int y2,
	float scale,
	@Nullable ScreenRect scissorArea,
	@Nullable ScreenRect bounds
) implements SpecialGuiElementRenderState {
	public FluxPlayerRenderState(PlayerEntityModel model, Identifier texture, boolean santaHat, float xRotation, float yRotation, float yPivot,
								 int x1, int y1, int x2, int y2, float scale, @Nullable ScreenRect scissorArea) {
		this(model, texture, santaHat, xRotation, yRotation, yPivot, x1, y1, x2, y2, scale, scissorArea,
			SpecialGuiElementRenderState.createBounds(x1, y1, x2, y2, scissorArea));
	}
}
