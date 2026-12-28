(* HOL Light sample. (* Comments nest. *) A backquote ` in here opens nothing. *)
needs "Library/integer.ml";;

let SUM_OF_NUMBERS = prove
 (`!n:num. nsum(1..n) (\i. i) = (n * (n + 1)) DIV 2`,
  INDUCT_TAC THEN ASM_REWRITE_TAC[NSUM_CLAUSES_NUMSEG] THEN ARITH_TAC);;

let INT_EVEN_MUL = prove
 (`!x y:int. x rem &2 = &0 ==> (x * y) rem &2 = &0`,
  REPEAT GEN_TAC THEN REWRITE_TAC[INT_REM_EQ_0] THEN INTEGER_TAC);;

let INT_SQUARE_MONO = prove
 (`!x x':int.
        &0 <= x /\ x <= x'
        ==> x pow 2 <= x' pow 2 /\ abs x <= abs x'`,
  REPEAT GEN_TAC THEN DISCH_THEN STRIP_ASSUME_TAC THEN
  SUBGOAL_THEN `&0 <= (x':int)` ASSUME_TAC THENL
   [ASM_INT_ARITH_TAC; ALL_TAC] THEN
  CONJ_TAC THENL [MATCH_MP_TAC INT_POW_LE2; ALL_TAC] THEN
  ASM_INT_ARITH_TAC);;

let congruence = `(a == b) (mod m) <=> ?q:int. a - b = q * m`;;
let matrix = `(A:real^2^2)$1$1 * v$1`;;
let lambda = `\x:int. if ~(x = -- &1) \/ F then x div &7 else @y. y > x`;;
let binders = `!(f:num->int) (k:num). ?!z. swap (f k,z) = (z,f k)`;;
let types = `f:num#bool->(num)list->bool`, `:real^(N,M)finite_sum`, `x:N word`;;
let broken = `!f:num->
                 int. f 0 = &0  // a comment inside a term
              /\ T`;;
let splice tm = mk_eq(tm,`^tm + 1`), '`', '"', x';;
let ARITH = ARITH_RULE `12 * 12 + 1 <= 5 * 29`;;
let reduce = CONV_TAC(ONCE_DEPTH_CONV BETA_CONV);;

(* These make a proof untrustworthy, so they are painted as errors. *)
let BAD = new_axiom `!x:num. x = x + 1`;;
let WORSE = prove(`F`,CHEAT_TAC), mk_thm([],`F`);;
