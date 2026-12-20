package dev.fluxdlc.client.render.player;

import com.mojang.blaze3d.systems.RenderSystem;
import dev.fluxdlc.client.FluxDlc;
import net.minecraft.client.MinecraftClient;
import net.minecraft.client.gui.render.SpecialGuiElementRenderer;
import net.minecraft.client.model.ModelData;
import net.minecraft.client.model.ModelPart;
import net.minecraft.client.model.ModelPartBuilder;
import net.minecraft.client.model.ModelPartData;
import net.minecraft.client.model.ModelTransform;
import net.minecraft.client.model.TexturedModelData;
import net.minecraft.client.render.DiffuseLighting;
import net.minecraft.client.render.LightmapTextureManager;
import net.minecraft.client.render.OverlayTexture;
import net.minecraft.client.render.RenderLayers;
import net.minecraft.client.render.VertexConsumerProvider;
import net.minecraft.client.util.math.MatrixStack;
import net.minecraft.util.Identifier;
import net.minecraft.util.math.RotationAxis;
import org.joml.Matrix4fStack;

/** Renders {@link FluxPlayerRenderState}: the vanilla player skin pose plus a 3D santa hat on the head. */
public class FluxPlayerGuiRenderer extends SpecialGuiElementRenderer<FluxPlayerRenderState> {
	public static final Identifier HAT_TEXTURE = FluxDlc.id("textures/gui/santa_hat.png");
	private static ModelPart hat;

	public FluxPlayerGuiRenderer(VertexConsumerProvider.Immediate immediate) {
		super(immediate);
	}

	@Override
	public Class<FluxPlayerRenderState> getElementClass() {
		return FluxPlayerRenderState.class;
	}

	@Override
	protected void render(FluxPlayerRenderState state, MatrixStack matrices) {
		MinecraftClient.getInstance().gameRenderer.getDiffuseLighting().setShaderLights(DiffuseLighting.Type.PLAYER_SKIN);
		int window = MinecraftClient.getInstance().getWindow().getScaleFactor();
		Matrix4fStack view = RenderSystem.getModelViewStack();
		view.pushMatrix();
		float f = state.scale() * window;
		view.rotateAround(RotationAxis.POSITIVE_X.rotationDegrees(state.xRotation()), 0.0F, f * -state.yPivot(), 0.0F);
		matrices.multiply(RotationAxis.POSITIVE_Y.rotationDegrees(-state.yRotation()));
		matrices.translate(0.0F, -1.6010001F, 0.0F);
		state.playerModel().render(matrices, this.vertexConsumers.getBuffer(state.playerModel().getLayer(state.texture())),
			LightmapTextureManager.MAX_LIGHT_COORDINATE, OverlayTexture.DEFAULT_UV);
		if (state.santaHat()) {
			matrices.push();
			state.playerModel().getRootPart().applyTransform(matrices);
			state.playerModel().head.applyTransform(matrices);
			hat().render(matrices, this.vertexConsumers.getBuffer(RenderLayers.entityCutoutNoCull(HAT_TEXTURE)),
				LightmapTextureManager.MAX_LIGHT_COORDINATE, OverlayTexture.DEFAULT_UV);
			matrices.pop();
		}
		this.vertexConsumers.draw();
		view.popMatrix();
	}

	/** A blocky santa hat in head space (the head spans x/z -4..4, y -8..0). */
	private static ModelPart hat() {
		if (hat == null) {
			ModelData data = new ModelData();
			ModelPartData root = data.getRoot();
			// white fur band around the top of the head
			root.addChild("band", ModelPartBuilder.create().uv(0, 0).cuboid(-4.75F, -9.0F, -4.75F, 9.5F, 2.4F, 9.5F), ModelTransform.NONE);
			// cone, built from shrinking segments that curl back and to the side
			ModelPartData seg1 = root.addChild("seg1", ModelPartBuilder.create().uv(0, 18).cuboid(-3.9F, -2.5F, -3.9F, 7.8F, 2.6F, 7.8F),
				ModelTransform.of(0.0F, -8.8F, 0.3F, -0.12F, 0.0F, 0.10F));
			ModelPartData seg2 = seg1.addChild("seg2", ModelPartBuilder.create().uv(0, 18).cuboid(-2.9F, -2.5F, -2.9F, 5.8F, 2.6F, 5.8F),
				ModelTransform.of(0.2F, -2.3F, 0.2F, -0.22F, 0.0F, 0.32F));
			ModelPartData seg3 = seg2.addChild("seg3", ModelPartBuilder.create().uv(0, 18).cuboid(-2.0F, -2.4F, -2.0F, 4.0F, 2.5F, 4.0F),
				ModelTransform.of(0.3F, -2.3F, 0.2F, -0.25F, 0.0F, 0.55F));
			ModelPartData seg4 = seg3.addChild("seg4", ModelPartBuilder.create().uv(0, 18).cuboid(-1.25F, -2.3F, -1.25F, 2.5F, 2.4F, 2.5F),
				ModelTransform.of(0.2F, -2.2F, 0.1F, -0.2F, 0.0F, 0.7F));
			seg4.addChild("pompom", ModelPartBuilder.create().uv(40, 0).cuboid(-1.7F, -3.9F, -1.7F, 3.4F, 3.4F, 3.4F), ModelTransform.NONE);
			hat = TexturedModelData.of(data, 64, 32).createModel();
		}
		return hat;
	}

	@Override
	protected String getName() {
		return "fluxdlc player";
	}
}
