# Headless jdt.ls round-trip smoke test

Verifies the server half of the walking skeleton without any IDE:
the Modern JAutodoc extension bundle is loaded into a **real jdt.ls** and
answers the `jautodoc.ping` command through the
`delegateCommandHandler` extension point.

`jdtls-roundtrip.mjs` starts jdt.ls, injects the bundle through
`initializationOptions.bundles` — the exact loading path vscode-java uses
for `contributes.javaExtensions` (the client-side scan of that contribution
point is what the Theia/VS Code smoke tests cover) — and asserts:

1. `workspace/executeCommand` with `jautodoc.ping` returns `pong`;
2. the workspace log references the `dev.jautodoc.jdtls` bundle.

## Run it

```bash
# 1. Build the bundle
mvn -f server/pom.xml verify

# 2. Get the pinned jdt.ls baseline
curl -LO https://download.eclipse.org/jdtls/milestones/1.64.0/jdt-language-server-1.64.0-202612071418.tar.gz
mkdir -p /tmp/jdtls && tar -xf jdt-language-server-1.64.0-202612071418.tar.gz -C /tmp/jdtls

# 3. Run the round trip (needs node >= 20.11)
JDTLS_HOME=/tmp/jdtls node docs/smoke-tests/jdtls-roundtrip.mjs
```

## Recorded results

| Date       | jdt.ls                     | Bundle              | JDK | Result |
| ---------- | -------------------------- | ------------------- | --- | ------ |
| 2026-12-25 | 1.64.0 (202612071418)      | dev.jautodoc.jdtls 0.1.0.qualifier | 25 | PASS — `jautodoc.ping` → `pong`, bundle logged as loaded |
