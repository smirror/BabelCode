---
published: false
category: programming
---
# letとlet mut ― 変数宣言と代入を分ける

> シリーズ：『Go言語でつくるインタプリタ』のその先へ（意味論編）

元のMonkeyのletは名前と値を環境に登録する。命令的なループを導入するには既存の変数を更新する操作も必要だが、すべての束縛を自由に変更できるようにする必要はない。

## デフォルトで不変にする

Rustではletとlet mutを分ける。JavaScriptではconstとletを分けるが、constは参照先のオブジェクトの変更を禁止しない。monkey-goはletを不変の束縛、let mutを可変の束縛とする。

~~~text
let x = 1;
let f = fn() { x };
let x = 2;
f(); // 1

let mut y = 1;
let g = fn() { y };
y = 2;
g(); // 2
~~~

再宣言は新しい束縛、代入は既存の束縛の更新である。この違いを明示すると、クロージャを使ったコードでも、何が変更されるかを局所的に考えやすい。

## 束縛の不変性と値の不変性

~~~text
let cell: Ref[i64] = ref(1);
cell.write(42);
cell.read(); // 42
~~~

不変な束縛でも、明示的な共有参照の内容は更新できる。束縛の可変性、参照先の可変性、コンパイル時定数はそれぞれ別の性質である。

## 処理系に必要な変更

Environmentの名前解決とCellの更新を区別する。宣言時は新しいCell、代入時は既存の可変Cellを解決する。右辺の評価前に代入対象を確定する。mutは文脈依存の修飾子なので、let mut = 1ではmutという名前を宣言できる。

型検査でも可変性は重要になる。可変Cellの型を代入のたびに一般化すると、別の利用箇所が前提としていた型が崩れ得る。monkey-goでは可変束縛を暗黙に一般化せず、直接の不変関数リテラルでは条件を満たす型変数を一般化できる。型推論の記事ではこの理由を掘り下げる。

## Environmentが保持するのは名前の最新版だけではない

原著のEnvironmentを単純に拡張して、変数宣言も代入も同じmapへの書き込みにすると、シャドーイングと代入を区別できない。必要なのは、名前解決で選んだ束縛と、その束縛に属する可変の値を分離することである。

~~~text
let mut x = 1;
let old = fn() { x };
x = if true { let x = 9; 2 } else { 0 };
old() * 10 + x; // 29
~~~

現行の回帰テストにもある例だ。代入先のCellを右辺より先に決めるため、右辺のlet x = 9は新しい束縛を作り、外側の代入先を置き換えない。旧クロージャは2を読み、現在の名前xは9を指す。束縛の探索を右辺評価後に行うと、この結果が変わってしまう。

また、letとconstは同じではない。letは実行時に計算した値を不変の名前に結び付けられる。constは検査時に許された純粋な定数式を評価しなければならない。Refの内容を変更できるかどうかは、さらに別の性質である。

型推論の観点からも、可変性を構文で表す意味がある。不変な関数リテラルの未解決な型変数は条件付きで一般化できるが、可変Cellの内容を任意の型で使えると仮定すると型安全性を損なう。このため、現在の一般化処理は外側から捕捉された型変数と可変束縛を除外する。OCamlのValue Restrictionと関連する問題だが、同じ判定規則を採用したという意味ではない。

補足実装：[binding_test.go](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/src/evaluator/binding_test.go)、[schemes.go](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/src/typecheck/schemes.go)、[定数の仕様](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/docs/reference/constants.md)。

## 参照資料

- [Go言語でつくるインタプリタ](https://www.ohmsha.co.jp/book/9784873118222.html)（出発点）
- [Monkey公式サイト](https://monkeylang.org/)（元の言語の機能）
- [Rust: Variables](https://doc.rust-lang.org/reference/variables.html)（他言語の仕様比較）

### monkey-goの仕様・実装

- [docs/reference/language-spec.md](https://github.com/smirror/monkey-go/blob/c049b57599a6109fc65a25188ccf8124a37ee102/docs/reference/language-spec.md)
- [docs/reference/type-checking.md](https://github.com/smirror/monkey-go/blob/c049b57599a6109fc65a25188ccf8124a37ee102/docs/reference/type-checking.md)
- [docs/reference/ref-types.md](https://github.com/smirror/monkey-go/blob/c049b57599a6109fc65a25188ccf8124a37ee102/docs/reference/ref-types.md)
- [src/evaluator/binding_test.go](https://github.com/smirror/monkey-go/blob/c049b57599a6109fc65a25188ccf8124a37ee102/src/evaluator/binding_test.go)
