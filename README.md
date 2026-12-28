# HOL Light Syntax for Orca

Highlights [HOL Light](https://github.com/jrh13/hol-light) proof files (`.ml`, `.hl`) in [Orca](https://github.com/stablyai/orca), including the terms inside backquotes. It is made for reading proofs: type annotations get a color of their own.

![A HOL Light proof with the types, connectives, numbers and tactics in different colors](images/cover.png)

An OCaml grammar reads a term as OCaml code. This one follows HOL Light's own lexer and type parser:

![The same proof colored by an OCaml grammar and by HOL Light Syntax](images/comparison.png)

The images are rendered from this grammar with Orca's color rules; they are not screenshots of the app.

## Install

Requires Orca 1.4.246 or newer.

```sh
orca plugin install CCcat8059/orca-plugin-hol-syntax
```

For ordinary OCaml, use [OCaml Syntax](https://github.com/stablyai/orca-plugins/tree/main/plugins/ocaml) instead. Both plugins claim `.ml` and Orca uses only one of them per file, so enable the one you need.

## What gets a color

The plugin picks token types; your Orca theme picks the colors.

| What | Token | Match Terminal + Nord | Built-in dark |
| --- | --- | --- | --- |
| Type annotations: `:int`, `:num->int` | type | yellow | teal |
| Binders and connectives: `!` `?` `\` `@` `/\` `==>` `~`; `if` in terms | keyword.flow | purple | pink |
| Tacticals: `THEN`, `REPEAT`, `SUBGOAL_THEN` | keyword.flow | purple | pink |
| Numbers: `&0`, `60`, `$1`; theorem names | number | cyan | light green |
| `--`, `==`, `mod`, `abs`, `pow`, `rem`; tactics, `_CONV`, `_RULE`, `prove` | function | blue | plain |
| Backquotes, strings | string | green | orange |
| Spliced OCaml values: `^tm` | tag | red | blue |
| `new_axiom`, `mk_thm`, `CHEAT_TAC` | invalid | bright red | bright red |
| Variables, `+ * <= =` | none | text color | text color |

Orca's built-in themes have no color for functions, so tactics are plain there:

![The sample file in the colors of Orca's built-in dark theme](images/orca-dark.png)

## Limits

- **Ordinary OCaml.** While the plugin is enabled, every `.ml` file is highlighted as HOL Light. In OCaml a backquote starts a polymorphic variant (`` `Red ``) instead of a term. The grammar recognizes the common forms, but some are ambiguous: `` `P "text" `` or `` `GET `` at the end of a line is read as the start of a term. The colors recover at the next `;;` or top-level `let`, `type`, `module`, `open`, `include`, `val`, `exception` or `end`.
- **What an annotation binds to.** It binds to the last atom only: `` `&2 pow n:int` `` makes `n` an int. Write `` `(&2 pow n):int` `` to annotate the whole expression. The grammar cannot point this out.

## Develop

```sh
orca plugin validate .
orca plugin dev load .
```

The test checks the tokens of the files in `samples/`, then breaks the grammar on purpose to show that the checks catch it. Run it from a folder that has `vscode-textmate` and `vscode-oniguruma` installed:

```sh
node <path to this repo>/test/check-grammar.mjs
```

## Credits

Parts of the grammar are adapted from [monadius/vscode-hol-light](https://github.com/monadius/vscode-hol-light) (MIT, see `syntaxes/vscode-hol-light-LICENSE.txt`).

## License

MIT, see `LICENSE`.
