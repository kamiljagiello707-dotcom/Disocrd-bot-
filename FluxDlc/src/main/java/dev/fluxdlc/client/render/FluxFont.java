package dev.fluxdlc.client.render;

import dev.fluxdlc.client.FluxDlc;
import net.minecraft.client.MinecraftClient;
import net.minecraft.client.font.TextRenderer;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.text.MutableText;
import net.minecraft.text.Style;
import net.minecraft.text.StyleSpriteSource;
import net.minecraft.text.Text;
import net.minecraft.util.Identifier;

/**
 * Smooth TrueType fonts (Poppins + Lucide icons). Glyphs are rasterised by FreeType with oversampling and sampled
 * with linear filtering (see GlyphAtlasTextureMixin), so text stays crisp at every GUI scale.
 */
public enum FluxFont {
	UI("ui", 8.5f),
	UI_BOLD("ui_bold", 8.5f),
	SMALL("small", 6.5f),
	SMALL_BOLD("small_bold", 6.5f),
	BIG("big", 13f),
	ICONS("icons", 10f),
	ICONS_SMALL("icons_small", 7f);

	public final Identifier id;
	public final float size;
	private final Style style;

	FluxFont(String name, float size) {
		this.id = FluxDlc.id(name);
		this.size = size;
		this.style = Style.EMPTY.withFont(new StyleSpriteSource.Font(this.id));
	}

	public MutableText text(String s) {
		return Text.literal(s).setStyle(this.style);
	}

	/** Re-styles any text (translatable included) with this font. */
	public MutableText styled(Text text) {
		return text.copy().setStyle(this.style);
	}

	private static TextRenderer renderer() {
		return MinecraftClient.getInstance().textRenderer;
	}

	public float width(Text text) {
		return renderer().getTextHandler().getWidth(text);
	}

	public float width(String s) {
		return width(text(s));
	}

	/** Draws text with its top-left corner at a fractional position. */
	public void draw(DrawContext ctx, Text text, float x, float y, int color) {
		if ((color >>> 24) < 4) {
			return;
		}
		ctx.getMatrices().pushMatrix();
		ctx.getMatrices().translate(x, y);
		ctx.drawText(renderer(), text, 0, 0, color, false);
		ctx.getMatrices().popMatrix();
	}

	public void draw(DrawContext ctx, String s, float x, float y, int color) {
		draw(ctx, text(s), x, y, color);
	}

	public void drawCentered(DrawContext ctx, Text text, float cx, float y, int color) {
		draw(ctx, text, cx - width(text) / 2, y, color);
	}

	/** Draws text scaled around its top-left corner. */
	public void drawScaled(DrawContext ctx, Text text, float x, float y, float scale, int color) {
		if ((color >>> 24) < 4) {
			return;
		}
		ctx.getMatrices().pushMatrix();
		ctx.getMatrices().translate(x, y);
		ctx.getMatrices().scale(scale, scale);
		ctx.drawText(renderer(), text, 0, 0, color, false);
		ctx.getMatrices().popMatrix();
	}

	/** Draws a single icon glyph centred on (cx, cy), optionally rotated (radians) and scaled. */
	public void icon(DrawContext ctx, String glyph, float cx, float cy, float rotation, float scale, int color) {
		if ((color >>> 24) < 4) {
			return;
		}
		Text t = text(glyph);
		float w = width(t);
		ctx.getMatrices().pushMatrix();
		ctx.getMatrices().translate(cx, cy);
		if (rotation != 0) {
			ctx.getMatrices().rotate(rotation);
		}
		if (scale != 1) {
			ctx.getMatrices().scale(scale, scale);
		}
		ctx.getMatrices().translate(-w / 2, -this.size / 2);
		ctx.drawText(renderer(), t, 0, 0, color, false);
		ctx.getMatrices().popMatrix();
	}

	/** Text with extra spacing between letters (for small caps labels). */
	public float drawSpaced(DrawContext ctx, String s, float x, float y, float spacing, int color) {
		float cx = x;
		for (int i = 0; i < s.length(); ) {
			int cp = s.codePointAt(i);
			String ch = new String(Character.toChars(cp));
			draw(ctx, ch, cx, y, color);
			cx += width(ch) + spacing;
			i += Character.charCount(cp);
		}
		return cx - x - spacing;
	}

	public float spacedWidth(String s, float spacing) {
		float w = 0;
		int n = 0;
		for (int i = 0; i < s.length(); ) {
			int cp = s.codePointAt(i);
			w += width(new String(Character.toChars(cp)));
			n++;
			i += Character.charCount(cp);
		}
		return w + Math.max(0, n - 1) * spacing;
	}
}
