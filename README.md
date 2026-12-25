# Modern JAutodoc

Meaning-aware Javadoc generation for Eclipse Theia and VS Code, powered by the Eclipse JDT Language Server (jdt.ls).

Modern JAutodoc is a port of [JAutodoc](http://jautodoc.sourceforge.net/) — Martin Kesting's Eclipse plugin — to the jdt.ls ecosystem. It produces Javadoc that reads like it was written by a person: comments derived from element names and existing field documentation, completion of missing tags in existing comments, file headers, and tag ordering — beyond the template stubs that stock code generation offers.

**Status: early — walking skeleton (#2) in place.** See the architecture decision record and glossary in this repository.

## How it fits together

- The generation engine is a pure-Java library with no IDE dependencies: it derives comment text through an ordered chain of **comment content providers** (name-derived, field-derived, inherited, template — AI-derived later).
- The engine runs inside the JDT Language Server as an extension bundle, so any LSP client can use it.
- A thin VS Code extension distributes the bundle (`contributes.javaExtensions`) and adds commands, editor context menus, keybindings, and lightbulb code actions — working identically in VS Code and Eclipse Theia, which runs the same language server.

## Layout

```
server/
  engine/        pure-Java generation engine (no IDE dependencies) — placeholder until #3
  jdtls-plugin/  jdt.ls extension bundle (Tycho, MANIFEST-first per the
                 jdt.ls extension archetype), commands via delegateCommandHandler
client/          thin VS Code extension: javaExtensions + palette commands
docs/
  smoke-tests/   verification without an IDE + manual IDE smoke procedures
fixtures/        structural-parity fixtures (from #3 on)
```

## Pinned baselines (ADR-0001)

| What             | Version | Where recorded |
| ---------------- | ------- | -------------- |
| jdt.ls           | 1.64.x  | `server/jdtls-plugin/pom.xml` (p2 milestone repository) |
| vscode-java      | 1.59.x  | `client/package.json` (`extensionDependencies: redhat.java`) |
| Java bytecode    | 21      | `maven.compiler.release` + `Bundle-RequiredExecutionEnvironment: JavaSE-21` |

## Build and test

```bash
# Server (engine + jdt.ls bundle)
mvn -f server/pom.xml verify

# Client (TypeScript extension)
npm --prefix client install
npm --prefix client test
```

CI (`.github/workflows/ci.yml`) builds and tests both halves on every push.

## Walking skeleton round trip

`Modern JAutodoc: Ping` in the palette sends `jautodoc.ping` through
vscode-java's `java.execute.workspaceCommand` dispatcher; jdt.ls routes it to
the bundle's `PingCommandHandler`, which answers `pong`. The server half is
verified headlessly against jdt.ls 1.64.0 — see
[docs/smoke-tests/jdtls-headless.md](docs/smoke-tests/jdtls-headless.md); the
Theia/VS Code bundle-scanning procedure lives in
[docs/smoke-tests/ide-smoke-tests.md](docs/smoke-tests/ide-smoke-tests.md).

## License

[EPL-2.0](LICENSE). This is a derivative work of JAutodoc (EPL-1.0, © Martin Kesting) — see [NOTICE.md](NOTICE.md).
