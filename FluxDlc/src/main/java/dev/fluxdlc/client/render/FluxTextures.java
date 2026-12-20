package dev.fluxdlc.client.render;

import dev.fluxdlc.client.FluxDlc;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.stream.Stream;
import net.fabricmc.loader.api.FabricLoader;
import net.fabricmc.loader.api.ModContainer;
import net.minecraft.client.MinecraftClient;
import net.minecraft.client.texture.AbstractTexture;
import net.minecraft.client.texture.MipmapStrategy;
import net.minecraft.client.texture.NativeImage;
import net.minecraft.client.texture.ReloadableTexture;
import net.minecraft.client.texture.TextureContents;
import net.minecraft.client.texture.TextureManager;
import net.minecraft.client.resource.metadata.TextureResourceMetadata;
import net.minecraft.resource.ResourceManager;
import net.minecraft.util.Identifier;

/**
 * GUI textures. Most of them exist in several resolutions; {@link #pick} returns the one closest to the size it
 * will cover on screen, so a downscaled texture never shimmers and an upscaled one never turns blocky.
 * They are loaded straight from the mod jar, which makes them usable on the loading screen before resources load.
 */
public final class FluxTextures {
	public static final String DIR = "textures/gui/";
	public static final int[] LOGO = {384, 576, 768, 1152, 1536};
	public static final int[] MARK = {96, 192, 384, 768};
	public static final int[] FLAKE = {32, 64, 128, 256};
	public static final int[] TREE = {96, 192, 384};
	public static final Identifier GLOW = FluxDlc.id(DIR + "glow.png");
	public static final Identifier DOT = FluxDlc.id(DIR + "dot.png");
	public static final Identifier LOGO_GLOW = FluxDlc.id(DIR + "logo_glow.png");
	public static final Identifier MARK_GLOW = FluxDlc.id(DIR + "mark_glow.png");

	private FluxTextures() {
	}

	/** Identifier of {@code base_<size>.png} where size is the smallest variant covering {@code physicalWidth}. */
	public static Identifier pick(String base, int[] sizes, float physicalWidth) {
		int chosen = sizes[sizes.length - 1];
		for (int s : sizes) {
			if (s >= physicalWidth * 0.95f) {
				chosen = s;
				break;
			}
		}
		return FluxDlc.id(DIR + base + "_" + chosen + ".png");
	}

	/** Width / height of a loaded texture. */
	public static float aspect(Identifier id) {
		AbstractTexture tex = MinecraftClient.getInstance().getTextureManager().getTexture(id);
		try {
			return (float) tex.getGlTexture().getWidth(0) / tex.getGlTexture().getHeight(0);
		} catch (IllegalStateException e) {
			return 1;
		}
	}

	/** Registers every PNG from the jar's GUI texture folder, so they work during the first resource load. */
	public static void registerEarly(TextureManager manager) {
		Optional<ModContainer> mod = FabricLoader.getInstance().getModContainer(FluxDlc.MOD_ID);
		if (mod.isEmpty()) {
			return;
		}
		List<String> names = new ArrayList<>();
		for (Path root : mod.get().getRootPaths()) {
			Path dir = root.resolve("assets/" + FluxDlc.MOD_ID + "/" + DIR);
			if (!Files.isDirectory(dir)) {
				continue;
			}
			try (Stream<Path> files = Files.list(dir)) {
				files.map(p -> p.getFileName().toString()).filter(n -> n.endsWith(".png")).forEach(names::add);
			} catch (IOException e) {
				FluxDlc.LOGGER.warn("Could not list GUI textures", e);
			}
		}
		for (String name : names) {
			Identifier id = FluxDlc.id(DIR + name);
			manager.registerTexture(id, new JarTexture(id));
		}
		FluxDlc.LOGGER.info("Registered {} GUI textures", names.size());
	}

	/** Texture read from the mod jar with linear filtering and edge clamping. */
	static final class JarTexture extends ReloadableTexture {
		JarTexture(Identifier id) {
			super(id);
		}

		@Override
		public TextureContents loadContents(ResourceManager resourceManager) throws IOException {
			Identifier id = this.getId();
			Path path = FabricLoader.getInstance()
				.getModContainer(FluxDlc.MOD_ID)
				.flatMap(c -> c.findPath("assets/" + id.getNamespace() + "/" + id.getPath()))
				.orElseThrow(() -> new IOException("Missing texture " + id));
			try (InputStream in = Files.newInputStream(path)) {
				return new TextureContents(NativeImage.read(in), new TextureResourceMetadata(true, true, MipmapStrategy.AUTO, 0.0f));
			}
		}
	}
}
