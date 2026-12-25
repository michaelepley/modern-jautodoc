package dev.jautodoc.engine;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

class EngineTest {

    @Test
    void identityDescribesThePlaceholder() {
        assertEquals("modern-jautodoc engine (placeholder)", Engine.IDENTITY);
    }

    @Test
    void identityNamesTheProject() {
        assertTrue(Engine.IDENTITY.startsWith("modern-jautodoc"));
    }
}
