package dev.fluxdlc.client.gui.widget;

import dev.fluxdlc.client.render.FluxFont;
import dev.fluxdlc.client.render.Render2D;
import dev.fluxdlc.client.util.Colors;
import dev.fluxdlc.client.util.Easing;
import java.util.function.Consumer;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.gui.screen.narration.NarrationMessageBuilder;
import net.minecraft.client.gui.tooltip.Tooltip;
import net.minecraft.client.gui.widget.PressableWidget;
import net.minecraft.client.input.AbstractInput;
import net.minecraft.text.Text;

/** Small round icon button with a smooth hover fill and a tooltip. */
public class FluxIconButton extends PressableWidget {
	private final String icon;
	private final Consumer<FluxIconButton> action;
	private long lastNanos = -1;
	private float hover;
	private float spin;
	public float appear = 1;
	public float offsetX;

	public FluxIconButton(int x, int y, int size, Text label, String icon, Consumer<FluxIconButton> action) {
		super(x, y, size, size, label);
		this.icon = icon;
		this.action = action;
		this.setTooltip(Tooltip.of(label));
	}

	@Override
	public void onPress(AbstractInput input) {
		this.action.accept(this);
	}

	@Override
	protected void drawIcon(DrawContext ctx, int mouseX, int mouseY, float delta) {
		long now = System.nanoTime();
		float dt = this.lastNanos < 0 ? 0 : Math.min(0.1f, (now - this.lastNanos) / 1e9f);
		this.lastNanos = now;
		boolean hot = this.isHovered() || this.isFocused();
		this.hover = Easing.approach(this.hover, hot ? 1 : 0, 12, dt);
		this.spin = Easing.approach(this.spin, hot ? 1 : 0, 6, dt);
		float a = Easing.outCubic(this.appear) * this.alpha;
		if (a <= 0.003f) {
			return;
		}
		float s = this.getWidth();
		float cx = this.getX() + s / 2 + this.offsetX;
		float cy = this.getY() + s / 2 + (1 - Easing.outBack(this.appear)) * 14;
		float r = s / 2 * (1 + 0.06f * this.hover);
		Render2D.shadow(ctx, cx - r, cy - r + 1.5f, r * 2, r * 2, r, 8, Colors.black(0.4f * a), false);
		Render2D.circle(ctx, cx, cy, r, Colors.fade(Colors.lerp(Colors.white(0.07f), 0xFFF4F4F6, this.hover), a));
		Render2D.circleOutline(ctx, cx, cy, r, 0.9f, Colors.white(0.16f * (1 - this.hover) * a));
		int ink = Colors.lerp(0xFFFFFFFF, 0xFF0B0B0D, this.hover);
		FluxFont.ICONS.icon(ctx, this.icon, cx, cy, this.spin * (float) Math.PI * 0.5f, 1.05f, Colors.fade(ink, a));
	}

	@Override
	protected void appendClickableNarrations(NarrationMessageBuilder builder) {
		this.appendDefaultNarrations(builder);
	}
}
