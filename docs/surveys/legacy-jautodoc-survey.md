# Legacy JAutodoc Survey

Source: `jautodoc/` clone (v1.17.1, EPL-1.0, author Martin Kesting). Purpose: ground the `jautodoc-theia` port requirements in what JAutodoc actually does today. Surveyed 2026-12-24.

## 0. Bundle layout

| Bundle | Contents |
|---|---|
| `net.sf.jautodoc.plugin` | All logic (172 Java files): actions, cleanup, preferences, preview, search, source engine, templates, utils, ant task. Deps: `org.eclipse.ui`, `core.runtime`, `core.resources`, `jdt.core`, `jdt.ui`, `jdt.core.manipulation`, `jface.text`, `ui.workbench.texteditor`, `ui.ide`, `ui.editors`, `ltk.core/ui.refactoring`, `ant.core`, `search`, `apache.ant`, `help`, `net.sf.jautodoc.velocity`. Bundled jars: `xmlwriter`, `jaxb-api/impl 2.1`, `activation` (config import/export). |
| `net.sf.jautodoc.velocity` | **Not** a template engine implementation — repackages `velocity-dep-1.5.jar` (2007-era, EOL) and exports `org.apache.velocity.*`, plus one class (`VelocityLogChuteProxy`) routing Velocity logging into the plugin log. All real Velocity glue lives in the main plugin under `net.sf.jautodoc.templates.velocity`. |

Also present: `features/net.sf.jautodoc.feature`, `releng/` (update site + p2 config), `toc.xml` + `doc/*.html` (Eclipse help), `lib/jautodoc-ant.jar`.

## 1. Feature inventory

### 1.1 Popup menus (`org.eclipse.ui.popupMenus`)
- **AddJavadocOAD** — "Add Javadoc" on selection of `IJavaProject` / `IPackageFragment` / `ICompilationUnit` / `IMember`. Batch-runs generation over all selected CUs with a `ProgressMonitorDialog`. From a JAutodoc search-result view selection it filters to the matched elements only (`AbstractOAD.filterBySearchResult`).
- **AddHeaderOAD** — "Add Header" for project/package/CU: adds the configured file-header comment to every selected compilation unit.
- **AddPackageJavadocOAD** — "Add Package Javadoc" on `IPackageFragment` (hidden for jar packages): creates/updates `package-info.java` or `package.html` (per `use_pkg_info` pref) from the package-javadoc template, then opens the file in an editor.
- **Editor context menu** (`viewerContribution` on `#CompilationUnitEditorContext`): AddJavadoc/AddHeader (+ "…with Dialog" variants) — generate for the **member at cursor** or, if no member selected, the whole CU; Dialog variants open `preferences.OptionsDialog` first; a Preview button routes through the LTK refactoring wizard.

### 1.2 Commands & key bindings

| Command | Handler | Key |
|---|---|---|
| `AddJavadoc` | `actions.AddJavadocECH` | **Ctrl+Alt+J** |
| `AddJavadocDlg` | `actions.AddJavadocDlgECH` | **Ctrl+Alt+I** |
| `AddHeader` | `actions.AddHeaderECH` | **Ctrl+Alt+K** |
| `AddHeaderDlg` | `actions.AddHeaderDlgECH` | **Ctrl+Alt+O** |

`AbstractECH` handlers are 4-line adapters over the editor actions (`AbstractEAD`).

### 1.3 Dialogs & wizards
- **`preferences.OptionsDialog`** — per-run override of every main option (mode, visibility, filters, TODO, dummy-comment, single-line, formatter, getter/setter-from-field, header add/replace), plus Preview; caches the resulting `Configuration` for the CU.
- **Preview wizard** (`preview` package): LTK `Refactoring` wrapping a `MultiTextEdit`, wizard, change classes + adapter factory — gives diff-preview/undo via `ltk.ui.refactoring`.
- **Preference-page dialogs**: OptionsDialog, TagOrderDialog, ImportExportDialog (XML settings), template editor dialogs (Velocity editor w/ preview + match highlighting), EditHeaderDialog, EditPackageJavadocDialog, EditPropertiesDialog, ReplacementDialog, GetSetFromFieldReplacementsDialog.

### 1.4 Preference & property pages
- **MainPreferencePage** — registered both as preference page (Java → JAutodoc) and project property page; "Enable project specific settings", Import/Export All (XML via JAXB).
- **TemplatePreferencePage** — Velocity template editor: tree of Types/Fields/Methods/Parameters/Exceptions, nested templates, per-template name/regex/example/signature-match/text, syntax highlighting, content assist, hover, live preview, import/export.
- **Clean Up / Save Action UI** — contributes "JAutodoc" to JDT's Clean Up and Save Actions dialogs.

### 1.5 JDT Clean Up participant (`org.eclipse.jdt.ui.cleanUps`)
- `JAutodocCleanUp` (ICleanUp): options `jautodoc.cleanup.javadoc`, `.add_header`, `.replace_header` (all default FALSE). Runs generation in preview mode as an `ICleanUpFix` → can run automatically on save.

### 1.6 Search page (`org.eclipse.search.*`)
- "JAutodoc Search" findings taxonomy: missing Javadoc, missing/invalid `@param`/`@return`/`@throws`, missing period, **generated-Javadoc matches** (comment identical to what JAutodoc would generate), TODO-for-generated, missing file header, **outdated header** (differs from template evaluation), missing/empty arbitrary tags (`@author,deprecated+` syntax).
- `TaskSearchEngine` extends the same `AbstractSourceProcessor` as generation; **findings are computed by running the generator in-memory and comparing**.
- Result page with grouping/sorting/filters/detail viewer/hover (includes forked JDT-internal info-control classes).
- **Search→action coupling**: "Add Javadoc" invoked while a search result is active scopes generation to the filtered results.

### 1.7 Ant task (`org.eclipse.ant.core.antTasks`)
- `ant.JAutodocTask` (`lib/jautodoc-ant.jar`, headless-capable): attributes `srcdir/includes/excludes` + `<fileset>`, mode, visibility, member kinds, getsetOnly, todo, comment, single, format, getsetFromField, header options, verbose. Defaults from workspace/project settings; uses JDT working copies, commits or syncs to the SWT display thread. Contains a hard-coded `DummyProject` with a Windows path (debug leftover).

### 1.8 Help
- `toc.xml` → `doc/help_main.html`, `doc/help_templates.html`, `doc/help_ant.html`.

### 1.9 Utility features not obvious from menus
- **Dummy comments from element name** with a configurable **Replacements** table (shortcut→text, scope, prefix/all): get→"Gets the", set→"Sets the", is→"Checks if is", …; plus automatic field-prefix derivation from JDT code-assist settings.
- **Getter/setter comments from field comments** (first-sentence option, replacement prefixes like `the new`, constructor-parameter lookup from field, Lombok-aware skipping).
- **`{@inheritDoc}`**: methods with no doc inherit Javadoc from overridden methods (`SuperTypeHierarchyCache` + `MethodOverrideTester` + `CodeGeneration`).
- **Markdown javadoc (`///`, Java 23+)**: `USE_MARKDOWN`/`SWITCH_DOC_STYLE` prefs, gated by compiler compliance.
- **Records**: record components documented as `@param`.
- **Lombok/annotation-only source skipping**: source matching `^@\S*$` treated as generated.

## 2. Generation engine (end to end)

**Entry points** → `actions` package → `SourceManipulator`; cleanup → `JAutodocCleanUpFix` → `SourceManipulator`; Ant → `SourceManipulator`.

**Core pipeline** — `source.AbstractSourceProcessor.doProcessing` (shared by `SourceManipulator` and `TaskSearchEngine`):
1. `compUnit.reconcile(NO_AST, …)` — **no JDT AST is used**; structure comes from the JDT Java Model (`IType/IField/IMethod`), comment location from a lexical scanner (`ToolFactory.createScanner`).
2. Document via `ITextFileBufferManager`.
3. Computes `markdownEnabled` = compliance ≥ 23.
4. Hooks: `startProcessing` → `processFileHeader` → `processTodoForAutodoc` → `processMembers` (offset order) → `stopProcessing`.

**`SourceManipulator`** produces a `MultiTextEdit` + per-edit descriptions:
- **`addFileHeader`**: locates package/import reference, finds first comment before it; if none and `addHeader`, or existing ≠ header and `replaceHeader`: evaluates the header Velocity template, converts line delimiters, inserts/replaces.
- **`addTodoForAutoDoc`**: `// TODO: Auto-generated Javadoc` once per file before the first type.
- **`addJavadoc(member)`** per member:
  1. Find existing javadoc range (scanner; skips `/* */` non-Javadoc per config; `(non-Javadoc)` markers handled).
  2. Parse into `source.JavadocInfo` (pure-Java parser: lines, `@param`/`@return`/`@throws`/other tags; Markdown `///`; `{@inheritDoc}`; `merge()`; tag comparison).
  3. **Mode**: `keep` → skip if non-empty; `replace` → ignore existing; `complete` → keep existing text, fill missing tags.
  4. Style switch re-parses/re-renders block ↔ markdown.
  5. Per member type: types ("The Class X.", type-parameter `@param`s, record components); fields ("The Constant X." for `static final`, camel-case split otherwise, single-line mode); methods (inherited-javadoc lookup first → getter/setter-from-field derivation → template + comment from method name, `@param`s, `@return` (boolean → "true, if …"; void skipped), `@throws` (runtime excluded)).
  6. `CommentManager` does name→sentence: constant split on `_`, camel-case split (`CamelCaseSplitter`), replacement-manager pass, "the/The" prefix.
  7. Optional `JavadocFormatter` wrapping JDT's internal `DefaultCodeFormatter` with `K_JAVA_DOC`.
  8. Edits are `InsertEdit`/`ReplaceEdit` into the MultiTextEdit; cursor-offset tracking; buffer commit + reconcile.

Templates are applied first and merged: `jdi.isEmpty() ? templateJdi : jdi.merge(templateJdi)` — templates fill in missing parts when completing.

## 3. Template system

- **Abstraction**: `IApplicationContext` (custom, name-collides conceptually with OSGi's) exposes `getTemplateManager()` + SWT editor-UI factories; `VelocityApplicationContext` is the single implementation; `NullTemplateManager` is the fail-safe.
- **Manager**: templates stored at `<workspace>/.metadata/.plugins/net.sf.jautodoc/user_templates.xml` (JAXB `TemplateSerializer`), falling back to bundled `default_templates.xml`. Velocity 1.5 initialized with a context-ClassLoader workaround (m2e clash) and an escaped-`\$` bug workaround. Validation via `RuntimeSingleton.parse`.
- **Matching**: `TemplateEntry` (kind 1=Type…5=Exception; name; regex; example; text; `useSignature`; nested `TemplateSet`s; parent link). Members are wrapped (`IMemberWrapper` → Type/Field/Method/Parameter/Exception/Annotation wrappers); name or signature matched against regexes, **parent templates first** (a method template under `Type.Factory` only applies if the declaring type matched).
- **Template context (VTL)**: `${e}` = matching element: `${e.g(n)}` regex group, `${e.p()}` parent match, case ops (`fl/fu/u/l`), `s` split camel case, `r*` replacement functions, `charAt`, `length`, `getType`, `isStatic/isFinal/isConstructor/isMainMethod`, `hasAnnotation/getAnnotation`; `${project_name}`, `${package_name}`, `${file_name}`, `${type_name}`; `${user}`, `${date}`, `${time}`, `${year}`; `${p}` / user Properties table entries; `${p.get('<key>')}` reads system properties.
- **Used for**: Javadoc skeletons, file headers (free-text template per CU), package javadoc (`package-info`/`package.html`).
- **Defaults**: `Type.Factory` (+nested `create`), `Type.Observer`, `Type.Listener`, `Type.Default`, `Field.*` (incl. `#if(${e.isStatic()} && ${e.isFinal()})` → "The Constant"), `Method.getInstance/Getter/Setter/boolean Getter/Main-Method/Constructor/Returns void|boolean|other/Default`, `Parameter.*`, `Exception.*`.

## 4. Preferences model

Storage: `ScopedPreferenceStore` (workspace) + `ProjectScope` with `PROJECT_SPECIFIC` gate; `ConfigurationManager` caches effective `Configuration` per project. `Configuration` is both a live preference mirror (listener) and the JAXB export model.

| Group | Keys | Defaults |
|---|---|---|
| Mode | `mode` = complete \| keep \| replace | complete |
| Markdown | `use_markdown`, `switch_doc_style` | false, false |
| Visibility | `visibility_public/protected/package/private` | all true |
| Filter | `filter_types/fields/methods`, `filter_getset`, `filter_exclgetset`, `filter_excloverriding` | types/fields/methods true; getset false; exclgetset true (in practice); excloverriding false |
| Options | `add_todo`, `create_dummy_doc`, `single_line_comment`, `use_internal_formatter`, `get_set_from_field`, `get_set_from_field_first`, `get_set_from_field_replace`, `get_set_from_field_replacements`, `include_subpackages` | todo true, dummy true, single true, formatter false, gsf false, first true, replace false, subpkgs false |
| Replacements | `replacements` (XML-serialized; legacy key-list format still readable) | get/set/add/edit/remove/init/parse/create/build/is/print/has defaults + field prefixes |
| File header | `add_header` (false), `replace_header` (false), `multi_header` (false), `header_text` (`/*\n * \n */`) | |
| Package javadoc | `use_pkg_info` (false → package.html), `package_doc_text`, `package_info_text` | |
| Misc | `tag_order` (`@author,@version,@param,@return,@throws,@see,@since,…`), `properties`, `project_specific_settings` | |
| Cleanup | `jautodoc.cleanup.javadoc`, `.add_header`, `.replace_header` | all false |

## 5. Coupling map (173 Java files)

**Pure or nearly-pure (drop-in reusable):** `JavadocInfo`, `JavadocTag`, `CommentManager`, `Replacement`/`ReplacementManager`, `StringUtils`/`CamelCaseSplitter`/`JAXBSerializer`, `TemplateEntry`/`TemplateSet`/`TemplateSerializer`, `StringWrapper`/`DateWrapper`/`PropertyWrapper`/`CharacterWrapper`, template XML schema + `default_templates.xml`, `GetSetFromFieldReplacement`, `PreferenceMessages`/`defaults.properties`. Plus semi-pure algorithmic files needing only their JDT types swapped: `JavadocCreator`, `SourceManipulator`, `SourceUtils`, `VelocityTemplateManager`.

**Deeply Eclipse-coupled (must be rebuilt):** all of `actions` (13), `search` (22, incl. forked JDT internals), `preview` (6), `cleanup` (4), `preferences*` UI, `templates.{rules,contentassist,viewer,velocity.{rules,contentassist}}` (template-editor UI), `ResourceManager`, `JAutodocPlugin`, `utils.{UIHelper,Utils,NewFileOperation}`.

| Package (files) | Eclipse-coupled? |
|---|---|
| root (3) | Yes (plugin class, ResourceManager→`jdt.internal.ui` colors, IApplicationContext) |
| actions (13) | All |
| cleanup (4) | All |
| preview (6) | All |
| search (22) | All |
| preferences (20) | 12 (UI); 8 pure (Constants, GetSetFromFieldReplacement, IMemberFilter, ITableEntry, OverallConfiguration, PreferenceMessages, PreferenceSerializer, PreferenceType) |
| preferences.replacements (5) | 2 (UI); 3 pure |
| preferences.templates (9) | All |
| source (8) | 5 (SourceManipulator, JavadocCreator, JavadocFormatter, SourceUtils, AbstractSourceProcessor); 3 pure (CommentManager, JavadocInfo, JavadocTag) |
| utils (11) | 8; 3 pure |
| templates (13) | 5; 8 pure |
| templates.rules / contentassist / viewer / velocity.rules / velocity.contentassist (35) | All (template-editor UI) |
| templates.replacements (3) | Pure |
| templates.velocity (4) | 3; 1 pure (registry) |
| templates.wrapper (14) | 10 (JDT element wrappers); 4 pure |
| ant (1) | Yes |

## 6. Oddities

1. `net.sf.jautodoc.velocity` bundle is a jar-wrap of Velocity 1.5 (EOL); a port should swap in a modern engine.
2. `IApplicationContext` is a strategy seam for the template engine; its editor-UI-factory half is SWT-only dead weight for a server-side port.
3. Forked/copied JDT-internal classes in `search` (`HoverInformationControlManager`, `MyInformationControlReplacer`) and `preview.CompilationUnitChange` ("Adaptation of…"); `JavadocFormatter` uses `org.eclipse.jdt.internal.*` — `@SuppressWarnings("restriction")` clusters that break across JDT versions.
4. Debug leftover: `JAutodocTask.DummyProject` hard-codes a Windows path.
5. **No tests at all.**
6. Search findings "Generated Javadoc" / "Outdated header" are computed by running the generator in-memory and comparing — any port must keep generation deterministic/cheap.
7. `Configuration` is both a live preference mirror and a JAXB export model; `PreferenceStore` carries a legacy pre-XML replacements reader.
8. Templates persist in workspace-state `user_templates.xml`, not the preference store.
9. Markdown support gated by string-matching against `JavaCore.getAllVersions()` — fragile.
10. `ClassFileWorkingCopy` (JDT internal) exclusions and `package-info.java` special-casing scattered through actions.

## 7. Port-relevant summary (Theia + jdt.ls)

**Concept-reusable (port the ideas; several files are drop-in):**
- Generation algorithm semantics: modes (complete/keep/replace), visibility+member filtering, TODO-once-per-file, single-line field comments, tag ordering, getter/setter-from-field (incl. prefix tables, first-sentence), replacement shortcuts, comment-from-element-name (camel/constant splitting).
- `JavadocInfo`/`JavadocTag` parse/merge/compare model — the heart of skip/complete/replace and search checks.
- Template concepts & data: `TemplateEntry` schema, `default_templates.xml`, variable model (`${e.g(n)}` + StringWrapper ops), header/package-doc evaluation. `VelocityTemplateManager` needs only an `IJavaElement`-free façade (name/package/file/type strings) to become engine-portable. Consider replacing Velocity 1.5 wholesale.
- Preference option set, keys and defaults → the product's semantics; preserve as the settings schema (JSON settings in Theia).
- Search finding taxonomy → reimplementable as jdt.ls diagnostics/code actions.

**Must be reimplemented for Theia:**
- All UI shells: actions/handlers/keybindings, preference pages + dialogs, LTK preview wizard, search UI, clean-up/save-action integration, help TOC.
- Document access: file-buffer + scanner approach → jdt.ls `WorkspaceEdit`/`TextEdit`s; member tree from jdt.ls; comment location can reuse `IScanner` (jdt.core is inside jdt.ls) or the AST.
- Formatting: JDT internal formatter → jdt.ls formatting service.
- Inherited-javadoc: `org.eclipse.jdt.ui` hierarchy utilities → jdt.ls navigation/hierarchy APIs.
- Ant task → headless CLI (core reusable if document access is abstracted) or drop.
- `ResourceManager`/color tokens → Theia theming / LSP semantic tokens.

**Suggested seam to extract first:** `AbstractSourceProcessor` already isolates document access + scanning + member iteration. Extract interfaces for (a) document text, (b) member tree with name ranges, (c) javadoc range lookup, (d) edit sink. Then `SourceManipulator`, `JavadocCreator`, `CommentManager`, `JavadocInfo`, the replacement manager, and the Velocity template stack become a **headless generation library** usable from a jdt.ls extension, a Theia backend, or a CLI — only the ~60 UI classes get rewritten.
