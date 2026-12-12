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

## 一つのドット、複数の意味

現在のmonkey-goではドットが、値のメソッド、Structのフィールド、型に属する操作、モジュールで公開された値や型の参照に使われる。例えば、配列のlenと型のparseとモジュールの公開関数は外見が似ていても、名前解決の対象が異なる。

単純にobj.f(x)をf(obj, x)へ書き換える方式には問題がある。自由関数fのシャドーイングがメソッド解決に影響し、Structの関数フィールドを呼ぶ場合には本来存在しないreceiver引数が渡されてしまう。さらに、関数フィールドがlazy引数を受け取る場合、先にすべての引数を評価するだけでも結果が変わる。

現行のevalMemberCallでは、型メンバーの特殊な呼出しを扱った後、receiverを評価し、解決済みユーザーメソッドや制約付きメソッド、Recordの関数フィールド、組み込みメソッドを区別する。組み込みメソッドに対してのみ、内部operationへ対応させたうえでreceiverを先頭引数にする。これは構文レベルで機械的に自由関数へ変換する方式とは異なる。

Goのmethod setとRustのmethod callを比較する際も、「クラスが必要か」という問いだけでなく、メソッドの所属先、receiverの型、名前が衝突した場合の扱いを分けるとよい。Monkeyは継承を前提にしていない。

ユーザー定義の関連関数・定数は [#375](https://github.com/smirror/monkey-go/issues/375)、メソッド値を第一級関数として扱う案は [#422](https://github.com/smirror/monkey-go/issues/422) で検討中である。どちらも既に一般的に利用できる機能であるとは説明しない。

補足：[methods.go](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/src/evaluator/methods.go)、[メンバーアクセス](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/docs/reference/member-access.md)。

## 参照資料

- [Go言語でつくるインタプリタ](https://www.ohmsha.co.jp/book/9784873118222.html)（出発点）
- [Monkey公式サイト](https://monkeylang.org/)（元の言語の機能）


### monkey-goの仕様・実装

- [docs/reference/intrinsic-methods.md](https://github.com/smirror/monkey-go/blob/c049b57599a6109fc65a25188ccf8124a37ee102/docs/reference/intrinsic-methods.md)
- [docs/reference/member-access.md](https://github.com/smirror/monkey-go/blob/c049b57599a6109fc65a25188ccf8124a37ee102/docs/reference/member-access.md)
- [src/evaluator/methods.go](https://github.com/smirror/monkey-go/blob/c049b57599a6109fc65a25188ccf8124a37ee102/src/evaluator/methods.go)
- [src/evaluator/collection_functions_test.go](https://github.com/smirror/monkey-go/blob/c049b57599a6109fc65a25188ccf8124a37ee102/src/evaluator/collection_functions_test.go)
