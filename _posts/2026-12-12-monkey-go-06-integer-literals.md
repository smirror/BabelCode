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

## リテラルの適合は変数の暗黙変換ではない

~~~text
let small: u8 = 255;
let tooLarge: u8 = 256; // 拒否
~~~

上の二つは独立した例として実行する。255はu8に収まるが256は収まらない。さらに、既にi64型になった変数をu8に代入する場合は値がたまたま収まっていても明示的な変換が必要である。

Goの公式記事Constantsでは、型なし定数を高精度の値として扱い、必要な場面で型を決定する仕組みを説明している。Monkeyは直接の数値リテラルを文脈に適合させるが、Goと同じ任意精度の定数式モデルではない。字句上の大きさは128bitまで、型なしの既定はi64/f64であり、計算済みの値の幅は原則変えない。

整数を浮動小数点型へ適合させる場合には、範囲だけでなく正確に表現できることも必要になる。一方、10進小数をf32の文脈で読む場合はbinary32への直接の丸めを行う。いったんf64へ丸めてからf32へ変換すると、二重丸めが問題になる場合がある。

また、checked arithmeticとリテラル適合は分離する。u8の255は有効なリテラルだが、同じ型の値へ1を足した結果は表現範囲を超えるため診断になる。単項マイナスを含む最小符号付き整数、u128最大値、整数・浮動小数の正確な比較は、それぞれ別の境界条件である。

現在は0x・0bなどの基数リテラル、桁区切り、ビット演算を提供していない。固定幅整数を拡充したからこそ必要になった追加設計として [Issue #412](https://github.com/smirror/monkey-go/issues/412) で管理している。

補足：[fixed-numeric.md](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/docs/reference/fixed-numeric.md)。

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
