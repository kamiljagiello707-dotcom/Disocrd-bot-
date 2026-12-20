package dev.fluxdlc.client.mixin;

import com.mojang.blaze3d.systems.RenderSystem;
import com.mojang.blaze3d.textures.AddressMode;
import com.mojang.blaze3d.textures.FilterMode;
import dev.fluxdlc.client.FluxDlc;
import java.util.function.Supplier;
import net.minecraft.client.font.GlyphAtlasTexture;
import net.minecraft.client.font.TextRenderLayerSet;
import net.minecraft.client.texture.AbstractTexture;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

/**
 * Vanilla samples glyph atlases with nearest filtering, which turns oversampled TrueType glyphs jagged.
 * For FluxDlc's own fonts we switch to linear filtering: smooth, anti-aliased text at any size.
 */
@Mixin(GlyphAtlasTexture.class)
public abstract class GlyphAtlasTextureMixin extends AbstractTexture {
	@Inject(method = "<init>", at = @At("RETURN"))
	private void fluxdlc$smoothGlyphs(Supplier<String> nameSupplier, TextRenderLayerSet layers, boolean hasColor, CallbackInfo ci) {
		if (nameSupplier.get().startsWith(FluxDlc.MOD_ID + ":")) {
			this.sampler = RenderSystem.getSamplerCache().get(AddressMode.CLAMP_TO_EDGE, AddressMode.CLAMP_TO_EDGE, FilterMode.LINEAR, FilterMode.LINEAR, false);
		}
	}
}
