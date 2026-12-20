package dev.fluxdlc.client.gui.widget;

import dev.fluxdlc.client.render.FluxFont;
import dev.fluxdlc.client.render.Render2D;
import dev.fluxdlc.client.util.Colors;
import dev.fluxdlc.client.util.Easing;
import java.util.ArrayList;
import java.util.List;
import java.util.function.Consumer;
import net.minecraft.client.gui.Click;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.gui.screen.narration.NarrationMessageBuilder;
import net.minecraft.client.gui.widget.PressableWidget;
import net.minecraft.client.input.AbstractInput;
import net.minecraft.text.Text;

/**
 * Wide menu button: dark glass at rest, turns into a solid white pill (inverted colours) on hover,
 * with a sliding chevron, an animated icon and a ripple on click.
 */
public class FluxButton extends PressableWidget {
	public enum IconMotion { NONE, SPIN, BOUNCE, SWING, PULSE }

	private final String icon;
	private final IconMotion motion;
	private final Consumer<FluxButton> action;
	private final List<float[]> ripples = new ArrayList<>();
	private long lastNanos = -1;
	private float hover;
	private float press;
	private float iconAngle;
	private float clock;
	/** Entrance progress 0..1 (set by the screen every frame). */
	public float appear = 1;
	/** Extra horizontal offset used by the screen's transitions. */
	public float offsetX;

	public FluxButton(int x, int y, int w, int h, Text label, String icon, IconMotion motion, Consumer<FluxButton> action) {
		super(x, y, w, h, label);
		this.icon = icon;
		this.motion = motion;
		this.action = action;
	}

	@Override
	public void onPress(AbstractInput input) {
		this.press = 1;
		this.ripples.add(new float[]{this.getWidth() * 0.5f, this.getHeight() * 0.5f, 0});
		this.action.accept(this);
	}

	@Override
	public void onClick(Click click, boolean doubled) {
		this.press = 1;
		this.ripples.add(new float[]{(float) click.x() - this.getX(), (float) click.y() - this.getY(), 0});
		this.action.accept(this);
	}

	@Override
	protected void drawIcon(DrawContext ctx, int mouseX, int mouseY, float delta) {
		long now = System.nanoTime();
		float dt = this.lastNanos < 0 ? 0 : Math.min(0.1f, (now - this.lastNanos) / 1e9f);
		this.lastNanos = now;
		this.clock += dt;
		boolean hot = this.active && (this.isHovered() || this.isFocused());
		this.hover = Easing.approach(this.hover, hot ? 1 : 0, 12, dt);
		this.press = Easing.approach(this.press, 0, 7, dt);

		float a = Easing.outCubic(this.appear) * this.alpha;
		if (a <= 0.003f) {
			return;
		}
		float h = this.hover;
		float x = this.getX() + this.offsetX - (1 - Easing.outCubic(this.appear)) * 36;
		float y = this.getY();
		float w = this.getWidth();
		float hh = this.getHeight();
		float r = hh / 2;
		float lift = -1.2f * h + 0.8f * this.press;

		ctx.getMatrices().pushMatrix();
		ctx.getMatrices().translate(x, y + lift);

		// glow & shadow
		Render2D.shadow(ctx, 0, 2, w, hh, r, 10 + 6 * h, Colors.black(0.45f * a), false);
		if (h > 0.01f) {
			Render2D.shadow(ctx, 0, 0, w, hh, r, 14, Colors.white(0.10f * h * a), false);
		}
		// body: dark glass -> solid white
		int top = Colors.lerp(Colors.white(0.085f), 0xFFFFFFFF, h);
		int bottom = Colors.lerp(Colors.white(0.035f), 0xFFDCDCE0, h);
		Render2D.roundRect(ctx, 0, 0, w, hh, r, Colors.fade(top, a), Colors.fade(bottom, a));
		Render2D.roundRectOutline(ctx, 0, 0, w, hh, r, 0.9f, Colors.fade(Colors.white(0.16f * (1 - h) + 0.0f), a));
		// top highlight line
		Render2D.roundRectOutline(ctx, 0.6f, 0.6f, w - 1.2f, hh * 0.7f, r - 0.6f, 0.5f, Colors.white(0.07f * a * (1 - h)));

		// ripples
		ctx.enableScissor(0, 0, Math.round(w), Math.round(hh));
		for (int i = this.ripples.size() - 1; i >= 0; i--) {
			float[] rp = this.ripples.get(i);
			rp[2] += dt * 1.6f;
			if (rp[2] >= 1) {
				this.ripples.remove(i);
				continue;
			}
			float e = Easing.outCubic(rp[2]);
			int col = h > 0.5f ? Colors.black(0.16f * (1 - rp[2]) * a) : Colors.white(0.22f * (1 - rp[2]) * a);
			Render2D.circle(ctx, rp[0], rp[1], 6 + e * w * 0.9f, col);
		}
		ctx.disableScissor();

		// icon bubble
		float ir = hh * 0.36f;
		float icx = r + 1.5f + 2 * h;
		float icy = hh / 2;
		Render2D.circle(ctx, icx, icy, ir, Colors.lerp(Colors.white(0.11f * a), Colors.black(0.10f * a), h));
		int ink = Colors.lerp(0xFFFFFFFF, 0xFF0B0B0D, h);
		if (!this.active) {
			ink = Colors.white(0.4f);
		}
		float rot = 0;
		float sc = 1;
		float dy = 0;
		switch (this.motion) {
			case SPIN -> {
				this.iconAngle += dt * (0.4f + 4.0f * h);
				rot = this.iconAngle;
			}
			case BOUNCE -> dy = -Math.abs((float) Math.sin(this.clock * 7)) * 1.6f * h;
			case SWING -> rot = (float) Math.sin(this.clock * 6) * 0.25f * h;
			case PULSE -> sc = 1 + 0.12f * h * (0.5f + 0.5f * (float) Math.sin(this.clock * 8));
			default -> {
			}
		}
		FluxFont.ICONS.icon(ctx, this.icon, icx, icy + dy, rot, sc * 1.12f, Colors.fade(ink, a));

		// label
		Text label = FluxFont.UI.styled(this.getMessage());
		float tx = icx + ir + 8 + 3 * h;
		float ty = (hh - 8.5f) / 2;
		FluxFont.UI.draw(ctx, label, tx, ty, Colors.fade(ink, a));

		// chevron slides in from the label
		float cx = w - r - 2 + (1 - h) * -8;
		FluxFont.ICONS_SMALL.icon(ctx, "\ue06f", cx, hh / 2, 0, 1.25f, Colors.fade(0xFF0B0B0D, a * h));
		ctx.getMatrices().popMatrix();
	}

	@Override
	protected void appendClickableNarrations(NarrationMessageBuilder builder) {
		this.appendDefaultNarrations(builder);
	}
}
