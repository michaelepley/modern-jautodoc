# Modern JAutodoc

Meaning-aware Javadoc generation for Eclipse Theia and VS Code, powered by the Eclipse JDT Language Server (jdt.ls).

Modern JAutodoc is a port of [JAutodoc](http://jautodoc.sourceforge.net/) — Martin Kesting's Eclipse plugin — to the jdt.ls ecosystem. It produces Javadoc that reads like it was written by a person: comments derived from element names and existing field documentation, completion of missing tags in existing comments, file headers, and tag ordering — beyond the template stubs that stock code generation offers.

**Status: early — architecture decided, implementation starting.** See the architecture decision record and glossary in this repository.

## How it fits together

- The generation engine is a pure-Java library with no IDE dependencies: it derives comment text through an ordered chain of **comment content providers** (name-derived, field-derived, inherited, template — AI-derived later).
- The engine runs inside the JDT Language Server as an extension bundle, so any LSP client can use it.
- A thin VS Code extension distributes the bundle (`contributes.javaExtensions`) and adds commands, editor context menus, keybindings, and lightbulb code actions — working identically in VS Code and Eclipse Theia, which runs the same language server.

## License

[EPL-2.0](LICENSE). This is a derivative work of JAutodoc (EPL-1.0, © Martin Kesting) — see [NOTICE.md](NOTICE.md).
