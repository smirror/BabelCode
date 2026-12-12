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

## 参照資料

- [Go言語でつくるインタプリタ](https://www.ohmsha.co.jp/book/9784873118222.html)（出発点）
- [Monkey公式サイト](https://monkeylang.org/)（元の言語の機能）
- [Rust: Variables](https://doc.rust-lang.org/reference/variables.html)（他言語の仕様比較）

### monkey-goの仕様・実装

- [docs/reference/language-spec.md](https://github.com/smirror/monkey-go/blob/c049b57599a6109fc65a25188ccf8124a37ee102/docs/reference/language-spec.md)
- [docs/reference/type-checking.md](https://github.com/smirror/monkey-go/blob/c049b57599a6109fc65a25188ccf8124a37ee102/docs/reference/type-checking.md)
- [docs/reference/ref-types.md](https://github.com/smirror/monkey-go/blob/c049b57599a6109fc65a25188ccf8124a37ee102/docs/reference/ref-types.md)
- [src/evaluator/binding_test.go](https://github.com/smirror/monkey-go/blob/c049b57599a6109fc65a25188ccf8124a37ee102/src/evaluator/binding_test.go)
