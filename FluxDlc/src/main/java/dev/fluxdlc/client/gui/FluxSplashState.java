package dev.fluxdlc.client.gui;

/** Shared timing between the loading screen and the main menu, so the menu intro starts as the loader fades. */
public final class FluxSplashState {
	/** {@link System#nanoTime()} at which the first loading screen started fading out, or -1. */
	public static volatile long revealNanos = -1;
	/** True while the startup loading screen is on screen. */
	public static volatile boolean loading;

	private FluxSplashState() {
	}
}
