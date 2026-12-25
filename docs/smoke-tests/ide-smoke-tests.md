# IDE smoke tests: bundle scanning and the ping round trip

The walking skeleton (#2) must prove the riskiest ADR-0001 assumption: that
**Theia's vscode-java picks up the contributed extension bundle** via
`contributes.javaExtensions`, loads it into jdt.ls, and answers a
`workspace/executeCommand` round trip — identically in VS Code.

The server half of that round trip is verified headlessly by
[jdtls-roundtrip.mjs](jdtls-roundtrip.mjs) (see [jdtls-headless.md](jdtls-headless.md)).
What only a real IDE can verify is the **client-side scan** of
`contributes.javaExtensions` and the palette command UI. That is what this
document records.

## What to verify

For each IDE, one row in the results table:

1. The bundle jar is picked up (the Java language server logs it as a loaded
   extension bundle).
2. `Modern JAutodoc: Ping` appears in the command palette.
3. Running it shows `Modern JAutodoc: pong` (an information message).
4. Running it with no Java project / without vscode-java active shows the
   failure message instead of silently doing nothing.

## Procedure — Eclipse Theia

1. Build both halves and stage the bundle into the extension:
   ```bash
   mvn -f server/pom.xml verify
   npm --prefix client install && npm --prefix client run copy:bundle
   ```
2. Get a Theia instance with the `@theia/java` (vscode-java) extension and a
   packaged or locally-installed copy of `client/` (e.g. via the Theia
   example browser app: `npx @theia/cli generator theia-example-app`, adding
   `client/` as a workspace extension).
3. Open a Java workspace, wait for the Java language server to start.
4. Run the four checks above.
5. Record: Theia version, vscode-java version, date, result.

## Procedure — VS Code

1. Same build/staging as above.
2. `code --extensionDevelopmentPath=client` (or install a packed VSIX).
3. Open a Java workspace and run the four checks.
4. Record: VS Code version, vscode-java version, date, result.

## Results

| IDE   | Version | vscode-java | Date | Checks 1–4 | Notes |
| ----- | ------- | ----------- | ---- | ---------- | ----- |
| Theia | —       | —           | —    | PENDING    | manual — needs a GUI session |
| VS Code | —     | —           | —    | PENDING    | manual — needs a GUI session |
