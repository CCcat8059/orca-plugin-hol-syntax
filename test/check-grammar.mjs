// Tokenizes the files in samples/ and checks the scope of each kind of token, then breaks the grammar
// on purpose and checks that the same assertions fail.
//
// vscode-textmate and vscode-oniguruma are resolved from the current directory:
//   cd <folder that has them installed> && node <this repo>/test/check-grammar.mjs
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const require = createRequire(join(process.cwd(), 'index.js'))
const tm = require('vscode-textmate')
const onig = require('vscode-oniguruma')
const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = (path) => readFileSync(join(root, path), 'utf8')

const manifest = JSON.parse(read('orca-plugin.json')).contributes.syntaxes[0]
const grammarText = read(manifest.path)
await onig.loadWASM(readFileSync(require.resolve('vscode-oniguruma/release/onig.wasm')))

async function tokenize(raw, text) {
  const registry = new tm.Registry({
    onigLib: Promise.resolve({
      createOnigScanner: (sources) => new onig.OnigScanner(sources),
      createOnigString: (value) => new onig.OnigString(value)
    }),
    loadGrammar: async (scope) => (scope === raw.scopeName ? raw : null)
  })
  const grammar = await registry.loadGrammar(raw.scopeName)
  let state = tm.INITIAL
  const lines = text.split('\n').map((line) => {
    const result = grammar.tokenizeLine(line, state)
    state = result.ruleStack
    return { line, tokens: result.tokens }
  })
  return { lines, depth: state.depth }
}

const TYPE = 'entity.name.type'
const LOGIC = 'keyword.control'
const NUMBER = 'constant.numeric'
const FUNCTION = 'support.function'
const THEOREM = 'constant.numeric.theorem'
const VARIANT = 'constant.language.variant'
const PLAIN = null

// [a line containing this, the text to check, expected scope prefix, which occurrence]
const EXPECTED = [
  ['Comments nest', 'opens nothing', 'comment'],
  ['needs "Lib', 'needs', LOGIC],
  ['needs "Lib', 'Library/integer.ml', 'string.quoted.double'],
  ['needs "Lib', ';;', 'punctuation'],
  ['let SUM', 'let', 'keyword.other'],
  ['let SUM', 'SUM_OF_NUMBERS', THEOREM],
  ['let SUM', 'prove', FUNCTION],
  ['(`!n:num.', '`', 'string.quoted.other'],
  ['(`!n:num.', '`', 'string.quoted.other', 1],
  ['(`!n:num.', '!', LOGIC],
  ['(`!n:num.', ':num', TYPE],
  ['(`!n:num.', '. ', PLAIN],
  ['(`!n:num.', 'nsum', FUNCTION],
  ['(`!n:num.', '..', PLAIN],
  ['(`!n:num.', '\\', LOGIC],
  ['(`!n:num.', 'DIV', FUNCTION],
  ['INDUCT_TAC', 'INDUCT_TAC', FUNCTION],
  ['INDUCT_TAC', 'THEN', LOGIC],
  ['INDUCT_TAC', 'NSUM_CLAUSES_NUMSEG', THEOREM],
  ['(`!x y:int.', ':int', TYPE],
  ['(`!x y:int.', 'rem', FUNCTION],
  ['(`!x y:int.', '&2', NUMBER],
  ['(`!x y:int.', '==>', LOGIC],
  ['REPEAT GEN', 'REPEAT', LOGIC],
  ["(`!x x':int.", "x'", PLAIN],
  ["(`!x x':int.", ':int', TYPE],
  ['&0 <= x /', '/\\', LOGIC],
  ['&0 <= x /', '<=', PLAIN],
  ['==> x pow', 'pow', FUNCTION],
  ['==> x pow', '2', NUMBER],
  ['==> x pow', "x' ", PLAIN],
  ['==> x pow', 'abs', FUNCTION],
  ['DISCH_THEN', 'DISCH_THEN', LOGIC],
  ['SUBGOAL_THEN', 'SUBGOAL_THEN', LOGIC],
  ['SUBGOAL_THEN', ':int', TYPE],
  ['SUBGOAL_THEN', 'THENL', LOGIC],
  ['[ASM_INT_ARITH_TAC', 'ASM_INT_ARITH_TAC', FUNCTION],
  ['let congruence', '==', FUNCTION],
  ['let congruence', 'mod', FUNCTION],
  ['let congruence', '<=>', LOGIC],
  ['let congruence', ' - ', PLAIN],
  ['let matrix', ':real^2^2', TYPE],
  ['let matrix', '$1', NUMBER],
  ['let lambda', '\\', LOGIC],
  ['let lambda', 'if', LOGIC],
  ['let lambda', '~', LOGIC],
  ['let lambda', '--', FUNCTION],
  ['let lambda', '\\/', LOGIC],
  ['let lambda', 'F', 'constant.language'],
  ['let lambda', '@', LOGIC],
  ['let binders', '?!', LOGIC],
  ['let binders', ':num->int', TYPE],
  ['let binders', '(f k,z)', PLAIN],
  ['let types', ':num#bool->(num)list->bool', TYPE],
  ['let types', ':real^(N,M)finite_sum', TYPE],
  ['let types', ':N word', TYPE],
  ['let broken', ':num->', TYPE],
  ['int. f 0', 'int', TYPE],
  ['int. f 0', '. f ', PLAIN],
  ['int. f 0', '// a comment inside a term', 'comment'],
  ['/\\ T`', '/\\', LOGIC],
  ['let splice', '^tm', 'entity.name.tag'],
  ['let splice', "'`'", 'string.quoted.single'],
  ['let splice', `'"'`, 'string.quoted.single'],
  ['let splice', "x'", PLAIN],
  ['let ARITH', 'ARITH_RULE', FUNCTION],
  ['let ARITH', '29', NUMBER],
  ['let reduce', 'BETA_CONV', FUNCTION],
  ['let BAD', 'new_axiom', 'invalid'],
  ['let WORSE', 'CHEAT_TAC', 'invalid'],
  ['let WORSE', 'mk_thm', 'invalid'],
  // samples/ocaml.ml
  ['type color', '`Red', VARIANT],
  ['type color', '`Green', VARIANT],
  ['type color', '`Rgb', VARIANT],
  ['type color', 'of', 'keyword.other'],
  ['| `Red ->', '`Red', VARIANT],
  ['| `Red ->', '"red"', 'string.quoted.double'],
  ['`Rgb (r', '`Rgb', VARIANT],
  ['`Rgb (r', 'when', 'keyword.other'],
  ['let default', '`Green', VARIANT],
  ['let recovered', 'let', 'keyword.other']
]

// The scopes Orca gives a color. Anything else is painted as plain text.
const COLORED = /^(?:comment|string|constant|keyword|entity|support|invalid|storage|variable|punctuation)\b/

async function failures(raw) {
  const lines = []
  const failed = []
  for (const sample of ['samples/demo.ml', 'samples/ocaml.ml']) {
    const result = await tokenize(raw, read(sample))
    lines.push(...result.lines)
    if (result.depth !== 1) failed.push(`${sample}: a region is still open at the end`)
  }
  for (const [marker, text, expected, occurrence = 0] of EXPECTED) {
    const entry = lines.find(({ line }) => line.includes(marker))
    if (!entry) throw new Error(`no sample line contains ${marker}`)
    let at = -1
    for (let n = 0; n <= occurrence; n += 1) at = entry.line.indexOf(text, at + 1)
    if (at < 0) throw new Error(`${text} is not on the line with ${marker}`)
    const covering = entry.tokens.filter((t) => t.endIndex > at && t.startIndex < at + text.length)
    const ok = covering.every(({ scopes }) => {
      const color = scopes.findLast((scope) => COLORED.test(scope))
      return expected === null
        ? color === undefined
        : color === expected || color?.startsWith(`${expected}.`)
    })
    if (!ok) {
      const got = covering.map((t) => t.scopes.slice(1).join(' ') || 'plain').join(' | ')
      failed.push(`${marker}: "${text}" should be ${expected ?? 'plain'}, got ${got}`)
    }
  }
  return failed
}

const MUTANTS = {
  'term quotations removed': (g) => {
    g.patterns = g.patterns.filter((p) => p.include !== '#term-quotation')
  },
  'type annotations removed': (g) => {
    g.repository.term.patterns = g.repository.term.patterns.filter(
      (p) => !p.include?.startsWith('#type-annotation')
    )
  },
  'variants removed': (g) => {
    g.patterns = g.patterns.filter((p) => p.include !== '#variant')
  },
  'recovery at top-level keywords removed': (g) => {
    g.repository['term-quotation'].end = '`'
  },
  'nested comments removed': (g) => {
    g.repository.comment.patterns = []
  }
}

let bad = false
if (JSON.parse(grammarText).scopeName !== manifest.scopeName) {
  bad = true
  console.error('FAIL scopeName differs between the manifest and the grammar')
}
const real = await failures(JSON.parse(grammarText))
if (real.length) bad = true
console.log(`${real.length ? 'FAIL' : 'ok  '} grammar: ${EXPECTED.length} checks, ${real.length} failed`)
for (const failure of real) console.log(`     ${failure}`)
for (const [name, mutate] of Object.entries(MUTANTS)) {
  const mutant = JSON.parse(grammarText)
  mutate(mutant)
  const caught = await failures(mutant)
  if (!caught.length) bad = true
  console.log(`${caught.length ? 'ok  ' : 'FAIL'} mutant "${name}": ${caught.length} checks fail`)
}
process.exitCode = bad ? 1 : 0
