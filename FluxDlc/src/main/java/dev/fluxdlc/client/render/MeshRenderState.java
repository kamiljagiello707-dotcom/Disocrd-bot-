package dev.fluxdlc.client.render;

import com.mojang.blaze3d.pipeline.RenderPipeline;
import net.minecraft.client.gui.ScreenRect;
import net.minecraft.client.gui.render.state.SimpleGuiElementRenderState;
import net.minecraft.client.render.VertexConsumer;
import net.minecraft.client.texture.TextureSetup;
import org.joml.Matrix3x2f;
import org.jspecify.annotations.Nullable;

/**
 * A batch of triangles for the GUI renderer. Each triangle is emitted as a quad with a repeated last vertex,
 * because GUI pipelines draw quads. Positions are in GUI units and may be fractional, which is what makes
 * sub-pixel animation and anti-aliased edges possible.
 */
public record MeshRenderState(
	RenderPipeline pipeline,
	TextureSetup textureSetup,
	Matrix3x2f pose,
	float[] xy,
	float @Nullable [] uv,
	int[] colors,
	int vertexCount,
	@Nullable ScreenRect scissorArea,
	@Nullable ScreenRect bounds
) implements SimpleGuiElementRenderState {

	@Override
	public void setupVertices(VertexConsumer vertices) {
		for (int i = 0; i + 2 < this.vertexCount; i += 3) {
			emit(vertices, i);
			emit(vertices, i + 1);
			emit(vertices, i + 2);
			emit(vertices, i + 2);
		}
	}

	private void emit(VertexConsumer vertices, int i) {
		VertexConsumer v = vertices.vertex(this.pose, this.xy[i * 2], this.xy[i * 2 + 1]);
		if (this.uv != null) {
			v = v.texture(this.uv[i * 2], this.uv[i * 2 + 1]);
		}
		v.color(this.colors[i]);
	}
}
