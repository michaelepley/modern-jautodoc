package dev.jautodoc.engine;

/**
 * Placeholder for the Modern JAutodoc generation engine.
 *
 * <p>The real engine — Javadoc generation over jdt.core with an ordered
 * chain of comment content providers (see ADR-0001) — lands in later
 * tickets. This type only proves that the engine module builds and tests
 * as a plain Java library with no IDE dependencies.</p>
 */
public final class Engine {

    /** Identity string reported by the walking-skeleton round trip. */
    public static final String IDENTITY = "modern-jautodoc engine (placeholder)";

    private Engine() {
        // static library, no instances
    }
}
