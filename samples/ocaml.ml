(* Ordinary OCaml: these backquotes are polymorphic variants, not HOL terms. *)
type color = [ `Red | `Green | `Rgb of int * int * int ]

let name = function
  | `Red -> "red"
  | `Rgb (r, _, _) when r > 0 -> "reddish"
  | _ -> "other"

let default = `Green

(* Ambiguous, so still read as a term; the next top-level item recovers. *)
let ambiguous = `P "text"

let recovered = 1
