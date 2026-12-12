---
published: false
category: programming
---
# 整数リテラルの型はいつ決まるのか

> シリーズ：『Go言語でつくるインタプリタ』のその先へ（型システム編）

元のMonkeyでは整数はGoのint64で表現される。固定幅の数値型を追加する場合、単に型を増やすだけでは、整数を自然に記述できない。

## 型を明示する場所

Javaは通常の整数リテラルとlongのサフィックスを区別する。Rustはサフィックスと周囲からの型推論を持つ。Goは型なし定数を文脈に応じて型付けする。monkey-goではサフィックスを設けず、期待型があればリテラルをその型に適合させる。

~~~text
let a: u8 = 42;
let b: i128 = 42;
let n = 42; // i64
let c: u8 = n; // 型エラー
~~~

定数値が収まることを確認できるリテラルと、既に型を持つ値を区別する。明示的なu8(n)は範囲検査を伴う変換である。Goの型なし定数式全体を採用したわけではない。monkey-goは直接のリテラルへの文脈適合を中心にしている。

## 最小の負整数

-9223372036854775808はi64に収まるが、単項マイナスを適用する前の正の大きさはi64に収まらない。字句解析で即座にint64へ変換してしまうと、有効な値を拒否してしまう。

ソース上の整数の大きさを最大128bitまで保持し、期待型と単項マイナスを含むリテラルの範囲を検査する。型検査済みのFixedLiteralは実行時に再解析せず値に変換する。

## 何を保証するか

同じ幅の演算はその幅の結果を返す。整数のオーバーフローは診断とする。暗黙の変換は一般化せず、必要な箇所で明示する。既存のi64/f64混合演算規則は例外として残るため、すべての数値間変換が禁止されると説明してはいけない。

境界値、符号、リテラルと変数の違い、引数・返り値・配列要素での期待型を確認する。

## 参照資料

- [Go言語でつくるインタプリタ](https://www.ohmsha.co.jp/book/9784873118222.html)（出発点）
- [Monkey公式サイト](https://monkeylang.org/)（元の言語の機能）
- [Go公式ブログ: Constants](https://go.dev/blog/constants)（他言語の仕様比較）
- [Rust: Literal expressions](https://doc.rust-lang.org/reference/expressions/literal-expr.html)（他言語の仕様比較）

### monkey-goの仕様・実装

- [docs/reference/fixed-numeric.md](https://github.com/smirror/monkey-go/blob/c049b57599a6109fc65a25188ccf8124a37ee102/docs/reference/fixed-numeric.md)
- [docs/reference/type-checking.md](https://github.com/smirror/monkey-go/blob/c049b57599a6109fc65a25188ccf8124a37ee102/docs/reference/type-checking.md)
- [src/ast/fixed_literal.go](https://github.com/smirror/monkey-go/blob/c049b57599a6109fc65a25188ccf8124a37ee102/src/ast/fixed_literal.go)
- [src/evaluator/fixed_literal.go](https://github.com/smirror/monkey-go/blob/c049b57599a6109fc65a25188ccf8124a37ee102/src/evaluator/fixed_literal.go)
- [src/evaluator/conversion_test.go](https://github.com/smirror/monkey-go/blob/c049b57599a6109fc65a25188ccf8124a37ee102/src/evaluator/conversion_test.go)
