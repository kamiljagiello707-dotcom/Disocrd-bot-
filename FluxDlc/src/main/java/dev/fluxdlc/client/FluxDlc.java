package dev.fluxdlc.client;

import dev.fluxdlc.client.render.player.FluxPlayerGuiRenderer;
import net.fabricmc.api.ClientModInitializer;
import net.fabricmc.fabric.api.client.rendering.v1.SpecialGuiElementRegistry;
import net.fabricmc.loader.api.FabricLoader;
import net.minecraft.util.Identifier;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public final class FluxDlc implements ClientModInitializer {
	public static final String MOD_ID = "fluxdlc";
	public static final String NAME = "FluxDlc";
	public static final Logger LOGGER = LoggerFactory.getLogger(NAME);
	private static String version = "1.0.0";

	public static Identifier id(String path) {
		return Identifier.of(MOD_ID, path);
	}

	public static String version() {
		return version;
	}

	@Override
	public void onInitializeClient() {
		version = FabricLoader.getInstance()
			.getModContainer(MOD_ID)
			.map(c -> c.getMetadata().getVersion().getFriendlyString())
			.orElse(version);
		SpecialGuiElementRegistry.register(ctx -> new FluxPlayerGuiRenderer(ctx.vertexConsumers()));
		LOGGER.info("{} {} loaded - Christmas Edition", NAME, version);
	}
}
