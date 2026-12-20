package dev.fluxdlc.client.gui;

import dev.fluxdlc.client.FluxDlc;
import dev.fluxdlc.client.gui.scene.ChristmasScene;
import dev.fluxdlc.client.gui.widget.FluxButton;
import dev.fluxdlc.client.gui.widget.FluxIconButton;
import dev.fluxdlc.client.render.FluxFont;
import dev.fluxdlc.client.render.FluxTextures;
import dev.fluxdlc.client.render.Mesh;
import dev.fluxdlc.client.render.Render2D;
import dev.fluxdlc.client.render.player.FluxPlayerRenderState;
import dev.fluxdlc.client.util.Colors;
import dev.fluxdlc.client.util.Easing;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.function.Supplier;
import net.minecraft.SharedConstants;
import net.minecraft.client.gui.Click;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.gui.screen.Screen;
import net.minecraft.client.gui.screen.multiplayer.MultiplayerScreen;
import net.minecraft.client.gui.screen.multiplayer.MultiplayerWarningScreen;
import net.minecraft.client.gui.screen.option.AccessibilityOptionsScreen;
import net.minecraft.client.gui.screen.option.CreditsAndAttributionScreen;
import net.minecraft.client.gui.screen.option.LanguageOptionsScreen;
import net.minecraft.client.gui.screen.option.OptionsScreen;
import net.minecraft.client.gui.screen.world.SelectWorldScreen;
import net.minecraft.client.gui.tooltip.Tooltip;
import net.minecraft.client.model.ModelPart;
import net.minecraft.client.realms.gui.screen.RealmsMainScreen;
import net.minecraft.client.render.entity.model.EntityModelLayer;
import net.minecraft.client.render.entity.model.EntityModelLayers;
import net.minecraft.client.render.entity.model.PlayerEntityModel;
import net.minecraft.entity.player.PlayerSkinType;
import net.minecraft.entity.player.SkinTextures;
import net.minecraft.text.Text;
import net.minecraft.util.Identifier;

/** The FluxDlc main menu: black &amp; white, animated, Christmas themed. Replaces the vanilla title screen. */
public class FluxMainMenu extends Screen {
	// Yarn maps two fields to EntityModelLayers.PLAYER_SLIM, so the slim layer is built by hand.
	private static final EntityModelLayer PLAYER_SLIM_LAYER = new EntityModelLayer(Identifier.ofVanilla("player_slim"), "main");
	private static boolean firstOpen = true;

	private final boolean fullIntro;
	private final List<FluxButton> buttons = new ArrayList<>();
	private final List<FluxIconButton> iconButtons = new ArrayList<>();
	private long introNanos = -1;
	private long leaveNanos = -1;
	private Runnable leaveAction;
	private boolean leaveDone;

	private PlayerEntityModel wideModel;
	private PlayerEntityModel slimModel;
	private Supplier<SkinTextures> skin;
	private float headYaw;
	private float headPitch;

	// layout
	private float colX;
	private float colW;
	private float logoX;
	private float logoY;
	private float logoW;
	private float logoH;
	private float taglineY;
	private float playerCX;
	private float playerH;
	private int copyrightX;
	private int copyrightW;

	public FluxMainMenu() {
		super(Text.translatable("narrator.screen.title"));
		this.fullIntro = firstOpen;
		firstOpen = false;
	}

	@Override
	protected void init() {
		this.buttons.clear();
		this.iconButtons.clear();
		int w = this.width;
		int h = this.height;

		this.colX = Math.round(Math.max(22, w * 0.07f));
		this.colW = Math.round(Math.max(168, Math.min(236, w * 0.27f)));
		this.logoW = this.colW + 8;
		Identifier logo = FluxTextures.pick("logo", FluxTextures.LOGO, 768);
		this.logoH = this.logoW / Math.max(1, FluxTextures.aspect(logo));
		int btnH = Math.round(Math.max(20, Math.min(26, h * 0.05f)));
		int gap = Math.round(btnH * 0.3f);
		float block = this.logoH + 8 + 10 + 14 + 4 * btnH + 3 * gap + 12 + btnH;
		float top = Math.max(40, 40 + (h * ChristmasScene.frontLine() - 40 - block) / 2);
		this.logoX = this.colX - 4;
		this.logoY = top;
		this.taglineY = this.logoY + this.logoH + 8;
		int y = Math.round(this.taglineY + 10 + 14);
		int x = Math.round(this.colX);
		int bw = Math.round(this.colW);

		this.addButton(new FluxButton(x, y, bw, btnH, Text.translatable("fluxdlc.menu.singleplayer"), "\ue19f",
			FluxButton.IconMotion.BOUNCE, b -> this.leaveTo(() -> this.client.setScreen(new SelectWorldScreen(this)))));
		y += btnH + gap;
		FluxButton multi = this.addButton(new FluxButton(x, y, bw, btnH, Text.translatable("fluxdlc.menu.multiplayer"), "\ue1a4",
			FluxButton.IconMotion.SWING, b -> this.leaveTo(() -> this.client.setScreen(
				this.client.options.skipMultiplayerWarning ? new MultiplayerScreen(this) : new MultiplayerWarningScreen(this)))));
		Text disabled = this.multiplayerDisabledText();
		if (disabled != null) {
			multi.active = false;
			multi.setTooltip(Tooltip.of(disabled));
		}
		y += btnH + gap;
		this.addButton(new FluxButton(x, y, bw, btnH, Text.translatable("fluxdlc.menu.options"), "\ue154",
			FluxButton.IconMotion.SPIN, b -> this.leaveTo(() -> this.client.setScreen(new OptionsScreen(this, this.client.options)))));
		y += btnH + gap;
		this.addButton(new FluxButton(x, y, bw, btnH, Text.translatable("fluxdlc.menu.quit"), "\ue140",
			FluxButton.IconMotion.PULSE, b -> this.leaveTo(() -> this.client.scheduleStop())));
		y += btnH + 12;

		int s = btnH;
		int ix = x;
		FluxIconButton realms = this.addIcon(new FluxIconButton(ix, y, s, Text.translatable("fluxdlc.menu.realms"), "\ue0e8",
			b -> this.leaveTo(() -> this.client.setScreen(new RealmsMainScreen(this)))));
		realms.active = disabled == null;
		ix += s + 7;
		this.addIcon(new FluxIconButton(ix, y, s, Text.translatable("fluxdlc.menu.language"), "\ue0fe",
			b -> this.leaveTo(() -> this.client.setScreen(new LanguageOptionsScreen(this, this.client.options, this.client.getLanguageManager())))));
		ix += s + 7;
		this.addIcon(new FluxIconButton(ix, y, s, Text.translatable("fluxdlc.menu.accessibility"), "\ue297",
			b -> this.leaveTo(() -> this.client.setScreen(new AccessibilityOptionsScreen(this, this.client.options)))));

		// player
		this.playerH = Math.max(110, Math.min(290, h * 0.5f));
		float minCX = this.colX + this.colW + this.playerH * 0.55f;
		this.playerCX = Math.max(minCX, w * 0.735f);

		if (this.wideModel == null) {
			this.wideModel = new PlayerEntityModel(this.client.getLoadedEntityModels().getModelPart(EntityModelLayers.PLAYER), false);
			this.slimModel = new PlayerEntityModel(this.client.getLoadedEntityModels().getModelPart(PLAYER_SLIM_LAYER), true);
			this.skin = this.client.getSkinProvider().supplySkinTextures(this.client.getGameProfile(), false);
		}
	}

	private FluxButton addButton(FluxButton b) {
		this.buttons.add(b);
		return this.addDrawableChild(b);
	}

	private FluxIconButton addIcon(FluxIconButton b) {
		this.iconButtons.add(b);
		return this.addDrawableChild(b);
	}

	private Text multiplayerDisabledText() {
		if (this.client.isMultiplayerEnabled()) {
			return null;
		}
		return this.client.isUsernameBanned()
			? Text.translatable("title.multiplayer.disabled.banned.name")
			: Text.translatable("title.multiplayer.disabled");
	}

	/** Plays a short exit animation, then runs {@code action}. */
	private void leaveTo(Runnable action) {
		if (this.leaveNanos >= 0) {
			return;
		}
		this.leaveNanos = System.nanoTime();
		this.leaveAction = action;
		this.leaveDone = false;
	}

	@Override
	public boolean shouldCloseOnEsc() {
		return false;
	}

	@Override
	public void onDisplayed() {
		this.leaveNanos = -1;
		this.leaveDone = false;
	}

	// ------------------------------------------------------------------ timing

	/** Seconds since the intro started; 0 while the loading screen still covers the menu. */
	private float introTime() {
		long now = System.nanoTime();
		if (this.introNanos < 0) {
			if (FluxSplashState.loading) {
				return 0;
			}
			long reveal = FluxSplashState.revealNanos;
			this.introNanos = this.fullIntro && reveal > 0 && now - reveal < 3_000_000_000L ? reveal : now;
		}
		float t = (now - this.introNanos) / 1e9f;
		return this.fullIntro ? t : t * 2.2f + 0.35f;
	}

	private float leaveProgress() {
		if (this.leaveNanos < 0) {
			return 0;
		}
		return Easing.clamp01((System.nanoTime() - this.leaveNanos) / 1e9f / 0.2f);
	}

	// ------------------------------------------------------------------ rendering

	@Override
	public void renderBackground(DrawContext ctx, int mouseX, int mouseY, float delta) {
		ChristmasScene scene = ChristmasScene.INSTANCE;
		float t = this.introTime();
		float leave = Easing.inOutCubic(this.leaveProgress());

		scene.renderBack(ctx, this.width, this.height, mouseX, mouseY);
		this.renderPlayer(ctx, mouseX, mouseY, t);
		scene.renderFront(ctx, this.width, this.height);
		boolean lightsAlreadyOn = !this.fullIntro || FluxSplashState.revealNanos > 0;
		scene.renderLights(ctx, this.width, this.height, lightsAlreadyOn ? 1 : Easing.progress(t, 0.6f, 1.6f));
		this.renderLogo(ctx, t, leave);
	}

	@Override
	public void render(DrawContext ctx, int mouseX, int mouseY, float delta) {
		float t = this.introTime();
		float leave = Easing.inOutCubic(this.leaveProgress());
		for (int i = 0; i < this.buttons.size(); i++) {
			FluxButton b = this.buttons.get(i);
			b.appear = Easing.progress(t, 0.55f + i * 0.08f, 0.7f) * (1 - leave);
			b.offsetX = -leave * 18;
		}
		for (int i = 0; i < this.iconButtons.size(); i++) {
			FluxIconButton b = this.iconButtons.get(i);
			b.appear = Easing.progress(t, 0.95f + i * 0.07f, 0.6f) * (1 - leave);
			b.offsetX = -leave * 18;
		}
		super.render(ctx, mouseX, mouseY, delta);

		this.renderNameplate(ctx, t);
		this.renderCountdown(ctx, t, leave);
		this.renderFooter(ctx, mouseX, mouseY, t);

		if (this.fullIntro && FluxSplashState.revealNanos < 0) {
			// no loading screen was shown (e.g. it was disabled): fade in from black ourselves
			float a = 1 - Easing.progress(t, 0, 0.8f);
			if (a > 0) {
				ctx.createNewRootLayer();
				Render2D.rect(ctx, 0, 0, this.width, this.height, Colors.black(a));
			}
		}

		if (this.leaveNanos >= 0 && !this.leaveDone && this.leaveProgress() >= 1) {
			this.leaveDone = true;
			Runnable action = this.leaveAction;
			this.leaveNanos = -1;
			action.run();
		}
	}

	private void renderLogo(DrawContext ctx, float t, float leave) {
		float appear = Easing.outCubic(Easing.progress(t, 0.1f, 0.9f)) * (1 - leave);
		if (appear <= 0.003f) {
			return;
		}
		float pop = Easing.outBack(Easing.progress(t, 0.1f, 0.9f));
		float scale = 0.88f + 0.12f * pop;
		float float1 = (float) Math.sin(ChristmasScene.INSTANCE.time() * 1.2f) * 1.2f;
		float cx = this.logoX + this.logoW / 2;
		float cy = this.logoY + this.logoH / 2 + float1 - leave * 6;
		int gui = this.client.getWindow().getScaleFactor();

		ctx.getMatrices().pushMatrix();
		ctx.getMatrices().translate(cx, cy);
		ctx.getMatrices().scale(scale, scale);
		ctx.getMatrices().translate(-this.logoW / 2, -this.logoH / 2);

		// glow
		float pad = this.logoH * 0.35f;
		float pulse = 0.28f + 0.08f * (float) Math.sin(ChristmasScene.INSTANCE.time() * 1.6f);
		float flash = this.fullIntro ? (1 - Easing.progress(t, 0.35f, 1.2f)) * Easing.progress(t, 0.1f, 0.35f) : 0;
		Mesh.additive(FluxTextures.LOGO_GLOW)
			.texRect(-pad, -pad, this.logoW + pad * 2, this.logoH + pad * 2, Colors.white((pulse + flash * 0.6f) * appear))
			.submit(ctx);

		Identifier logo = FluxTextures.pick("logo", FluxTextures.LOGO, this.logoW * scale * gui);
		Mesh.textured(logo).texRect(0, 0, this.logoW, this.logoH, Colors.white(appear)).submit(ctx);

		// light sweep across the letters every few seconds
		float cycle = 5.5f;
		float st = ((t + 4.2f) % cycle) / 1.3f;
		if (st < 1 && appear > 0.9f) {
			float u = -0.25f + 1.5f * Easing.inOutSine(st);
			float half = 0.09f;
			float slant = 0.07f;
			Mesh m = Mesh.additive(logo);
			float[] us = {u - half, u, u + half};
			int[] as = {0, 1, 0};
			for (int i = 0; i < 2; i++) {
				float u0 = us[i], u1 = us[i + 1];
				int c0 = Colors.white(0.85f * as[i]), c1 = Colors.white(0.85f * as[i + 1]);
				m.texQuad(
					(u0 + slant) * this.logoW, 0, u0 + slant, 0, c0,
					u0 * this.logoW, this.logoH, u0, 1, c0,
					u1 * this.logoW, this.logoH, u1, 1, c1,
					(u1 + slant) * this.logoW, 0, u1 + slant, 0, c1
				);
			}
			m.submit(ctx);
		}
		ctx.getMatrices().popMatrix();

		// tagline
		float ta = Easing.outCubic(Easing.progress(t, 0.45f, 0.7f)) * (1 - leave);
		if (ta > 0.003f) {
			float tx = this.colX + (1 - ta) * -10;
			float ty = this.taglineY;
			FluxFont.ICONS_SMALL.icon(ctx, "\ue165", tx + 3.5f, ty + 3.6f,
				ChristmasScene.INSTANCE.time() * 0.6f, 1, Colors.white(0.85f * ta));
			String edition = Text.translatable("fluxdlc.menu.edition").getString();
			float tw = FluxFont.SMALL_BOLD.drawSpaced(ctx, edition, tx + 11, ty, 1.4f, Colors.gray(170, ta));
			float lineStart = tx + 11 + tw + 7;
			float lineEnd = this.colX + this.colW;
			float len = (lineEnd - lineStart) * Easing.outCubic(Easing.progress(t, 0.7f, 0.8f));
			if (len > 1) {
				Render2D.gradientH(ctx, lineStart, ty + 3.4f, len, 0.6f, Colors.white(0.35f * ta), Colors.white(0));
			}
		}
	}

	private void renderPlayer(DrawContext ctx, int mouseX, int mouseY, float t) {
		if (this.skin == null) {
			return;
		}
		SkinTextures textures = this.skin.get();
		PlayerEntityModel model = textures.model() == PlayerSkinType.SLIM ? this.slimModel : this.wideModel;
		ChristmasScene scene = ChristmasScene.INSTANCE;
		float time = scene.time();
		float h = this.playerH;
		float ground = scene.frontY(this.playerCX, this.width, this.height);
		int y2 = Math.round(ground + h * 0.075f);
		// the model is anchored to the bottom of this box; extra room on top keeps the santa hat inside it
		int y1 = Math.round(y2 - h * 1.3f);
		int x1 = Math.round(this.playerCX - h * 0.5f);
		int x2 = Math.round(this.playerCX + h * 0.5f);
		float top = y2 - h;

		// moonlit halo behind the player
		float haloA = Easing.outCubic(Easing.progress(t, 0.3f, 1.2f));
		float hy = top + h * 0.42f;
		Mesh.additive(FluxTextures.GLOW).texRect(this.playerCX - h * 0.75f, hy - h * 0.75f, h * 1.5f, h * 1.5f, Colors.white(0.10f * haloA)).submit(ctx);
		Render2D.arc(ctx, this.playerCX, hy, h * 0.43f, 0.8f, time * 0.25f, (float) Math.PI * 1.25f, Colors.white(0.10f * haloA));
		Render2D.arc(ctx, this.playerCX, hy, h * 0.47f, 0.6f, -time * 0.18f + 2, (float) Math.PI * 0.8f, Colors.white(0.07f * haloA));

		// pose
		model.resetTransforms();
		float rise = this.fullIntro ? (1 - Easing.outCubic(Easing.progress(t, 0.3f, 1.2f))) * 36 : 0;
		for (ModelPart part : new ModelPart[]{model.head, model.body, model.rightArm, model.leftArm, model.rightLeg, model.leftLeg}) {
			part.originY += rise;
		}
		float headX = this.playerCX;
		float headY = top + h * 0.18f;
		float dx = (mouseX - headX) / Math.max(1, this.width);
		float dy = (mouseY - headY) / Math.max(1, this.height);
		float targetYaw = Math.max(-0.9f, Math.min(0.9f, dx * 2.4f));
		float targetPitch = Math.max(-0.5f, Math.min(0.6f, dy * 1.6f));
		float dt = 1 / 60f;
		this.headYaw = Easing.approach(this.headYaw, targetYaw, 8, dt);
		this.headPitch = Easing.approach(this.headPitch, targetPitch, 8, dt);
		model.head.yaw = this.headYaw;
		model.head.pitch = this.headPitch;

		float breath = (float) Math.sin(time * 1.5f);
		model.rightArm.roll = 0.06f + breath * 0.035f;
		model.leftArm.roll = -0.06f - breath * 0.035f;
		model.rightArm.pitch = (float) Math.sin(time * 0.9f) * 0.05f;
		model.leftArm.pitch = -(float) Math.sin(time * 0.9f) * 0.05f;
		model.body.yaw = 0;

		// wave hello after appearing
		if (this.fullIntro) {
			float env = Easing.progress(t, 1.25f, 0.35f) * (1 - Easing.progress(t, 3.0f, 0.45f));
			float e = Easing.inOutCubic(env);
			if (e > 0) {
				model.rightArm.roll = Easing.lerp(model.rightArm.roll, 2.7f, e) + (float) Math.sin(time * 11) * 0.3f * e;
				model.rightArm.pitch = Easing.lerp(model.rightArm.pitch, -0.15f, e);
			}
		}

		float bodyYaw = 24 + dx * 22 + (float) Math.sin(time * 0.45f) * 3;
		float bodyPitch = -4 - dy * 6;
		float scale = 0.97f * h / 2.125f;
		ctx.state.addSpecialElement(new FluxPlayerRenderState(model, textures.body().texturePath(), true, bodyPitch, bodyYaw, -1.0625f,
			x1, y1, x2, y2, scale, ctx.scissorStack.peekLast()));

		// soft contact shadow on the snow
		float sa = haloA * 0.35f;
		Mesh.textured(FluxTextures.GLOW).texRect(this.playerCX - h * 0.26f, ground - h * 0.03f, h * 0.52f, h * 0.08f, Colors.black(sa)).submit(ctx);
	}

	/** Speech bubble next to the player's head: "Welcome back, <name>". */
	private void renderNameplate(DrawContext ctx, float t) {
		float start = this.fullIntro ? 3.2f : 1.2f; // after the wave
		float a = Easing.outCubic(Easing.progress(t, start, 0.6f)) * (1 - Easing.inOutCubic(this.leaveProgress()));
		if (a <= 0.003f) {
			return;
		}
		ChristmasScene scene = ChristmasScene.INSTANCE;
		float ground = scene.frontY(this.playerCX, this.width, this.height);
		float headY = ground + this.playerH * 0.075f - this.playerH * 0.86f;
		Text name = FluxFont.UI_BOLD.text(this.client.getSession().getUsername());
		Text hello = FluxFont.SMALL.styled(Text.translatable("fluxdlc.menu.welcome"));
		float nw = FluxFont.UI_BOLD.width(name);
		float hw = FluxFont.SMALL.width(hello);
		float pw = Math.max(nw, hw) + 34;
		float ph = 26;
		float bob = (float) Math.sin(scene.time() * 1.8f) * 1.5f;
		float px = this.playerCX - this.playerH * 0.24f - pw - (1 - a) * 10;
		float py = headY - ph / 2 + bob;
		ctx.getMatrices().pushMatrix();
		float pop = 0.9f + 0.1f * Easing.outBack(Easing.progress(t, start, 0.6f));
		ctx.getMatrices().translate(px + pw, py + ph / 2);
		ctx.getMatrices().scale(pop, pop);
		ctx.getMatrices().translate(-pw, -ph / 2);
		Render2D.shadow(ctx, 0, 2, pw, ph, 9, 10, Colors.black(0.5f * a), false);
		// pointer towards the head
		int tail = Colors.white(0.09f * a);
		Mesh.color().tri(pw - 1, ph / 2 - 5, tail, pw - 1, ph / 2 + 5, tail, pw + 6, ph / 2, Colors.white(0.06f * a)).submit(ctx);
		Render2D.roundRect(ctx, 0, 0, pw, ph, 9, Colors.white(0.12f * a), Colors.white(0.06f * a));
		Render2D.roundRectOutline(ctx, 0, 0, pw, ph, 9, 0.9f, Colors.white(0.2f * a));
		FluxFont.ICONS_SMALL.icon(ctx, "\ue165", 13, ph / 2, scene.time() * 0.8f, 1.15f, Colors.white(0.9f * a));
		FluxFont.SMALL.draw(ctx, hello, 23, 4.5f, Colors.gray(160, a));
		FluxFont.UI_BOLD.draw(ctx, name, 23, 12.5f, Colors.white(a));
		ctx.getMatrices().popMatrix();
	}

	private void renderCountdown(DrawContext ctx, float t, float leave) {
		float a = Easing.outCubic(Easing.progress(t, 1.2f, 0.6f)) * (1 - leave);
		if (a <= 0.003f) {
			return;
		}
		LocalDateTime now = LocalDateTime.now();
		LocalDate today = now.toLocalDate();
		boolean christmas = today.getMonthValue() == 12 && today.getDayOfMonth() >= 24 && today.getDayOfMonth() <= 26;
		Text label;
		Text value;
		String icon;
		if (christmas) {
			label = FluxFont.SMALL.styled(Text.literal("FluxDlc"));
			value = FluxFont.UI_BOLD.styled(Text.translatable("fluxdlc.menu.merry"));
			icon = "\ue0e1";
		} else {
			int year = today.getMonthValue() == 12 && today.getDayOfMonth() > 26 ? today.getYear() + 1 : today.getYear();
			Duration left = Duration.between(now, LocalDateTime.of(year, 12, 24, 0, 0));
			long s = Math.max(0, left.getSeconds());
			label = FluxFont.SMALL.styled(Text.translatable("fluxdlc.menu.countdown"));
			value = FluxFont.UI_BOLD.text(String.format("%dd %02d:%02d:%02d", s / 86400, (s / 3600) % 24, (s / 60) % 60, s % 60));
			icon = "\ue0e1";
		}
		float lw = FluxFont.SMALL.width(label);
		float vw = FluxFont.UI_BOLD.width(value);
		float pw = Math.max(lw, vw) + 36;
		float ph = 27;
		float px = this.width - pw - Math.max(16, this.width * 0.035f) + (1 - a) * 14;
		float py = Math.max(44, this.height * 0.085f);
		Render2D.shadow(ctx, px, py + 2, pw, ph, 9, 12, Colors.black(0.5f * a), false);
		Render2D.roundRect(ctx, px, py, pw, ph, 9, Colors.white(0.10f * a), Colors.white(0.04f * a));
		Render2D.roundRectOutline(ctx, px, py, pw, ph, 9, 0.9f, Colors.white(0.18f * a));
		float sw = (float) Math.sin(ChristmasScene.INSTANCE.time() * 2.2f) * 0.12f;
		Render2D.circle(ctx, px + 14, py + ph / 2, 8.5f, Colors.white(0.08f * a));
		FluxFont.ICONS.icon(ctx, icon, px + 14, py + ph / 2, sw, 0.95f, Colors.white(a));
		FluxFont.SMALL.draw(ctx, label, px + 27, py + 4.5f, Colors.gray(160, a));
		FluxFont.UI_BOLD.draw(ctx, value, px + 27, py + 12.5f, Colors.white(a));
	}

	private void renderFooter(DrawContext ctx, int mouseX, int mouseY, float t) {
		float a = Easing.outCubic(Easing.progress(t, 1.4f, 0.6f));
		if (a <= 0.003f) {
			return;
		}
		float y = this.height - 12;
		Text version = FluxFont.SMALL.styled(Text.translatable("fluxdlc.menu.version", FluxDlc.version(), SharedConstants.getGameVersion().name()));
		FluxFont.SMALL.draw(ctx, version, Math.max(10, this.width * 0.02f), y, Colors.gray(58, 0.95f * a));
		Text copy = FluxFont.SMALL.styled(Text.translatable("fluxdlc.menu.copyright"));
		float cw = FluxFont.SMALL.width(copy);
		this.copyrightW = Math.round(cw);
		this.copyrightX = Math.round(this.width - cw - Math.max(10, this.width * 0.02f));
		boolean hot = mouseX >= this.copyrightX && mouseX <= this.copyrightX + cw && mouseY >= y - 2 && mouseY <= y + 9;
		FluxFont.SMALL.draw(ctx, copy, this.copyrightX, y, Colors.gray(hot ? 10 : 58, 0.95f * a));
		if (hot) {
			Render2D.rect(ctx, this.copyrightX, y + 8, cw, 0.6f, Colors.gray(0, 0.8f * a));
		}
	}

	@Override
	public boolean mouseClicked(Click click, boolean doubled) {
		float y = this.height - 12;
		if (click.x() >= this.copyrightX && click.x() <= this.copyrightX + this.copyrightW && click.y() >= y - 2 && click.y() <= y + 9) {
			this.client.setScreen(new CreditsAndAttributionScreen(this));
			return true;
		}
		return super.mouseClicked(click, doubled);
	}
}
