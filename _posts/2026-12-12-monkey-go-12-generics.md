---
published: false
category: programming
---
# ジェネリクスの角括弧と添字の曖昧性をどう扱うか

> シリーズ：『Go言語でつくるインタプリタ』のその先へ（型システム編）

型を追加すると、同じ関数を異なる型で使いたい。monkey-goではArray[T]のように角括弧で型を表し、明示的な型引数にも同じ記号を採用した。

~~~text
fn identity[T](x: T) -> T { x }
identity[i64](42);
identity("text");
~~~

## 文法上の選択

Rustは式のパスで型引数を指定する際に::<T>という記法を使う。Goは角括弧を採用する。monkey-goでもf[T](x)とf[i](x)の外形は同じになり得る。後者は配列から関数を取り出して呼び出す式かもしれない。

この衝突を理由に配列添字を失う必要はない。現在のmonkey-goでは型だけとして解釈できる括弧と、型・値の両方の候補を持つ括弧を区別し、既知のジェネリック関数の束縛を用いて解決する。呼び出し可能な値の形が不明な場合、型注釈が必要なことがある。

## 型引数の意味

明示された型変数は定義内でrigidであり、呼び出しごとに具体化する。同じ型引数での再帰は対応するが、多相再帰を自動的に推論するわけではない。高階の量化された関数型についても境界に明示的な注釈を要求する。

型構文の読みやすさと解析の容易さは別の性質である。角括弧の選択によって型と値の名前解決が必要になるため、曖昧な呼び出し、モジュール修飾、関数を格納した配列を別々にテストする。

## 参照資料

- [Go言語でつくるインタプリタ](https://www.ohmsha.co.jp/book/9784873118222.html)（出発点）
- [Monkey公式サイト](https://monkeylang.org/)（元の言語の機能）
- [Rust: Paths](https://doc.rust-lang.org/reference/paths.html)（他言語の仕様比較）
- [Go: Instantiations](https://go.dev/ref/spec#Instantiations)（他言語の仕様比較）

### monkey-goの仕様・実装

- [docs/reference/explicit-generics.md](https://github.com/smirror/monkey-go/blob/c049b57599a6109fc65a25188ccf8124a37ee102/docs/reference/explicit-generics.md)
- [docs/reference/higher-rank-types.md](https://github.com/smirror/monkey-go/blob/c049b57599a6109fc65a25188ccf8124a37ee102/docs/reference/higher-rank-types.md)
- [src/evaluator/type_argument_calls_test.go](https://github.com/smirror/monkey-go/blob/c049b57599a6109fc65a25188ccf8124a37ee102/src/evaluator/type_argument_calls_test.go)
