package dev.fluxdlc.client.render;

import com.mojang.blaze3d.pipeline.RenderPipeline;
import java.util.Arrays;
import net.minecraft.client.MinecraftClient;
import net.minecraft.client.gl.RenderPipelines;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.gui.ScreenRect;
import net.minecraft.client.texture.AbstractTexture;
import net.minecraft.client.texture.TextureSetup;
import net.minecraft.util.Identifier;
import org.joml.Matrix3x2f;
import org.joml.Vector2f;

/**
 * Collects triangles (optionally textured) and submits them as one GUI element.
 * One element keeps draw order simple and is cheap even with hundreds of snowflakes.
 */
public final class Mesh {
	private static final Mesh COLOR = new Mesh(false);
	private static final Mesh TEXTURED = new Mesh(true);

	private final boolean textured;
	private float[] xy = new float[1024];
	private float[] uv = new float[1024];
	private int[] colors = new int[512];
	private int count;
	private RenderPipeline pipeline = RenderPipelines.GUI;
	private TextureSetup textureSetup = TextureSetup.empty();

	private Mesh(boolean textured) {
		this.textured = textured;
	}

	/** Starts an untextured (position + colour) mesh. */
	public static Mesh color() {
		COLOR.count = 0;
		COLOR.pipeline = RenderPipelines.GUI;
		COLOR.textureSetup = TextureSetup.empty();
		return COLOR;
	}

	/** Starts a textured mesh drawn with normal alpha blending. */
	public static Mesh textured(Identifier texture) {
		return textured(texture, RenderPipelines.GUI_TEXTURED);
	}

	/** Starts a textured mesh drawn with additive blending (glows, light). */
	public static Mesh additive(Identifier texture) {
		return textured(texture, RenderPipelines.MOJANG_LOGO);
	}

	public static Mesh textured(Identifier texture, RenderPipeline pipeline) {
		AbstractTexture tex = MinecraftClient.getInstance().getTextureManager().getTexture(texture);
		TEXTURED.count = 0;
		TEXTURED.pipeline = pipeline;
		TEXTURED.textureSetup = TextureSetup.of(tex.getGlTextureView(), tex.getSampler());
		return TEXTURED;
	}

	private void ensure(int extra) {
		int need = this.count + extra;
		if (need > this.colors.length) {
			int size = Math.max(need, this.colors.length * 2);
			this.xy = Arrays.copyOf(this.xy, size * 2);
			this.uv = Arrays.copyOf(this.uv, size * 2);
			this.colors = Arrays.copyOf(this.colors, size);
		}
	}

	private void put(float x, float y, float u, float v, int color) {
		this.xy[this.count * 2] = x;
		this.xy[this.count * 2 + 1] = y;
		this.uv[this.count * 2] = u;
		this.uv[this.count * 2 + 1] = v;
		this.colors[this.count] = color;
		this.count++;
	}

	/**
	 * GUI pipelines cull back faces; vanilla emits quads top-left, bottom-left, bottom-right (negative cross product
	 * in screen space). Triangles are re-ordered to that winding so any shape can be passed in any order.
	 */
	private static boolean frontFacing(float x1, float y1, float x2, float y2, float x3, float y3) {
		return (x2 - x1) * (y3 - y1) - (y2 - y1) * (x3 - x1) <= 0;
	}

	public Mesh tri(float x1, float y1, int c1, float x2, float y2, int c2, float x3, float y3, int c3) {
		if (((c1 | c2 | c3) >>> 24) == 0) {
			return this;
		}
		ensure(3);
		put(x1, y1, 0, 0, c1);
		if (frontFacing(x1, y1, x2, y2, x3, y3)) {
			put(x2, y2, 0, 0, c2);
			put(x3, y3, 0, 0, c3);
		} else {
			put(x3, y3, 0, 0, c3);
			put(x2, y2, 0, 0, c2);
		}
		return this;
	}

	/** Quad given in order (clockwise or counter-clockwise). */
	public Mesh quad(float x1, float y1, int c1, float x2, float y2, int c2, float x3, float y3, int c3, float x4, float y4, int c4) {
		tri(x1, y1, c1, x2, y2, c2, x3, y3, c3);
		tri(x1, y1, c1, x3, y3, c3, x4, y4, c4);
		return this;
	}

	public Mesh texTri(float x1, float y1, float u1, float v1, int c1,
					   float x2, float y2, float u2, float v2, int c2,
					   float x3, float y3, float u3, float v3, int c3) {
		if (((c1 | c2 | c3) >>> 24) == 0) {
			return this;
		}
		ensure(3);
		put(x1, y1, u1, v1, c1);
		if (frontFacing(x1, y1, x2, y2, x3, y3)) {
			put(x2, y2, u2, v2, c2);
			put(x3, y3, u3, v3, c3);
		} else {
			put(x3, y3, u3, v3, c3);
			put(x2, y2, u2, v2, c2);
		}
		return this;
	}

	public Mesh texQuad(float x1, float y1, float u1, float v1, int c1,
						float x2, float y2, float u2, float v2, int c2,
						float x3, float y3, float u3, float v3, int c3,
						float x4, float y4, float u4, float v4, int c4) {
		texTri(x1, y1, u1, v1, c1, x2, y2, u2, v2, c2, x3, y3, u3, v3, c3);
		texTri(x1, y1, u1, v1, c1, x3, y3, u3, v3, c3, x4, y4, u4, v4, c4);
		return this;
	}

	/** Axis aligned textured rectangle using the whole texture. */
	public Mesh texRect(float x, float y, float w, float h, int color) {
		return texRect(x, y, w, h, 0, 0, 1, 1, color);
	}

	public Mesh texRect(float x, float y, float w, float h, float u0, float v0, float u1, float v1, int color) {
		return texQuad(x, y, u0, v0, color, x, y + h, u0, v1, color, x + w, y + h, u1, v1, color, x + w, y, u1, v0, color);
	}

	/** Textured rectangle centred at (cx, cy), rotated by {@code angle} radians. */
	public Mesh texRotated(float cx, float cy, float w, float h, float angle, int color) {
		float cos = (float) Math.cos(angle);
		float sin = (float) Math.sin(angle);
		float hw = w / 2;
		float hh = h / 2;
		float ax = -hw * cos + hh * sin, ay = -hw * sin - hh * cos; // top-left
		float bx = -hw * cos - hh * sin, by = -hw * sin + hh * cos; // bottom-left
		return texQuad(
			cx + ax, cy + ay, 0, 0, color,
			cx + bx, cy + by, 0, 1, color,
			cx - ax, cy - ay, 1, 1, color,
			cx - bx, cy - by, 1, 0, color
		);
	}

	public boolean isEmpty() {
		return this.count == 0;
	}

	/** Submits the collected geometry with the context's current transform and scissor. */
	public void submit(DrawContext context) {
		if (this.count == 0) {
			return;
		}
		Matrix3x2f pose = new Matrix3x2f(context.getMatrices());
		float minX = Float.MAX_VALUE, minY = Float.MAX_VALUE, maxX = -Float.MAX_VALUE, maxY = -Float.MAX_VALUE;
		Vector2f v = new Vector2f();
		for (int i = 0; i < this.count; i++) {
			pose.transformPosition(this.xy[i * 2], this.xy[i * 2 + 1], v);
			minX = Math.min(minX, v.x);
			minY = Math.min(minY, v.y);
			maxX = Math.max(maxX, v.x);
			maxY = Math.max(maxY, v.y);
		}
		int bx = (int) Math.floor(minX);
		int by = (int) Math.floor(minY);
		ScreenRect bounds = new ScreenRect(bx, by, Math.max(1, (int) Math.ceil(maxX) - bx), Math.max(1, (int) Math.ceil(maxY) - by));
		ScreenRect scissor = context.scissorStack.peekLast();
		if (scissor != null) {
			bounds = scissor.intersection(bounds);
			if (bounds == null) {
				this.count = 0;
				return;
			}
		}
		context.state.addSimpleElement(new MeshRenderState(
			this.pipeline,
			this.textureSetup,
			pose,
			Arrays.copyOf(this.xy, this.count * 2),
			this.textured ? Arrays.copyOf(this.uv, this.count * 2) : null,
			Arrays.copyOf(this.colors, this.count),
			this.count,
			scissor,
			bounds
		));
		this.count = 0;
	}
}
