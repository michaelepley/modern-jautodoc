# Modern JAutodoc

A port of the JAutodoc Eclipse plugin to the JDT Language Server, bringing meaning-aware Javadoc generation to Eclipse Theia and VS Code.

## Language

**Generation mode**:
One of three stances toward existing Javadoc: complete (fill in missing parts), keep (skip if present), replace (overwrite).
_Avoid_: update mode, merge mode

**Comment content provider**:
A source of candidate comment text for a member, consulted in a fixed order — name-derived, field-derived, inherited, template, and later AI-derived.
_Avoid_: generator, doc source

**Name-derived comment**:
Comment text derived by splitting a member's name into natural words and phrasing them as a sentence.
_Avoid_: dummy comment (legacy term)

**Replacement**:
A user-defined shortcut that expands to a phrase when deriving text from a name (e.g. `get` → "Gets the").
_Avoid_: prefix table

**File header**:
The comment block at the top of a source file, managed separately from member Javadoc.
_Avoid_: banner

**Structural parity**:
The test guarantee that pins which members receive comments, mode semantics, and edit placement — never exact wording.
_Avoid_: output parity

**Template hook**:
The engine's per-member extension point where a templating engine (deferred past v1) contributes comment text.
_Avoid_: Velocity integration
