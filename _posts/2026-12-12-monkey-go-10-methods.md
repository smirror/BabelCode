---
published: false
category: programming
---
# 組み込み関数をメソッド形式に変える

> シリーズ：『Go言語でつくるインタプリタ』のその先へ（文法編）

元のMonkeyではlen(xs)、first(xs)、push(xs, value)のように組み込み関数を使う。処理を連結するコードでは、対象を何度も書いたり関数を外側に重ねたりする必要がある。

## 操作を読む順序

~~~text
let xs = [3, 1, 2];
let result = xs.map(fn(x) { x * 2 })
               .filter(fn(x) { x > 2 })
               .sort();
~~~

対象から操作を左から右へ読める記法を選んだ。RustやKotlinなどのコレクション操作に近い。一方、rangeやrefのような生成操作、printや入出力のような大域的操作は関数として残す。

## クラスを導入する必要はない

ドットを使うためにクラス階層を追加する必要はない。評価器ではレシーバーを一度評価し、組み込み操作の名前を解決して、レシーバーを引数列の先頭に置いて既存の実装を呼び出す。Recordの関数フィールドやユーザー定義メソッドとは別の解決規則を持つ。

自由関数とメソッドの両方を標準APIとして残すと、同じ操作に複数の書き方が生まれる。monkey-goでは旧来の自由関数名を組み込みとして残さず、データ操作の表記を一本化した。

## 書き心地と意味論

pushというメソッド名でも、配列そのものを破壊的に変更するわけではない。新しいArrayを返す。メソッドが束縛された第一級の関数値になるわけでもないため、コールバックにはfn(x) { x.len() }のような関数を渡す。

メソッド形式への変更は表記だけではない。レシーバーの評価順序、名前衝突、型検査、第一級関数との関係を決める必要がある。

## 参照資料

- [Go言語でつくるインタプリタ](https://www.ohmsha.co.jp/book/9784873118222.html)（出発点）
- [Monkey公式サイト](https://monkeylang.org/)（元の言語の機能）


### monkey-goの仕様・実装

- [docs/reference/intrinsic-methods.md](https://github.com/smirror/monkey-go/blob/c049b57599a6109fc65a25188ccf8124a37ee102/docs/reference/intrinsic-methods.md)
- [docs/reference/member-access.md](https://github.com/smirror/monkey-go/blob/c049b57599a6109fc65a25188ccf8124a37ee102/docs/reference/member-access.md)
- [src/evaluator/methods.go](https://github.com/smirror/monkey-go/blob/c049b57599a6109fc65a25188ccf8124a37ee102/src/evaluator/methods.go)
- [src/evaluator/collection_functions_test.go](https://github.com/smirror/monkey-go/blob/c049b57599a6109fc65a25188ccf8124a37ee102/src/evaluator/collection_functions_test.go)
