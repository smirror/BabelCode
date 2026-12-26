---
published: false
category: programming
---
# 配列を更新しても元の配列を壊さない ― 値セマンティクス

> シリーズ：『Go言語でつくるインタプリタ』のその先へ（意味論編）

元のMonkeyのpushは新しい配列を返す。代入構文を追加するにあたり、この非破壊的な扱いを捨てずに、自然な更新記法を導入したい。

~~~text
let a = [[1, 2]];
let mut b = a;
b[0, 0] = 99;
// a: [[1, 2]]
// b: [[99, 2]]
~~~

Pythonのリストは同じオブジェクトを参照する代入によって変更が共有される。一方Goの配列は値としてコピーされ、スライスは背後の配列を共有し得る。Swiftのコレクションは値セマンティクスを持つ。monkey-goは通常のコレクションに非破壊的な更新を選んだ。

## コピーと意味論を区別する

値セマンティクスは、更新によって他の値が変化しないという観測可能な性質であり、代入のたびに全要素を物理的に複製するという意味ではない。変更されない部分は共有できる。

ネストした更新ではルートのCellを確定し、各フィールドや添字をたどって更新経路を保存する。成功時に内側から経路を再構築してルートへ格納する。中間キーの欠損は失敗とし、HashMapの最後のキーへの単純代入だけは挿入を許す。

## 共有したいときは明示する

Ref[T]は通常の値更新と異なる共有可変Cellを表現する。Refを含む値のコピーはRefの同一性を維持するため、値セマンティクスが任意の参照先まで深く複製するとは言えない。この境界を仕様として示すことが重要だ。

配列、Struct、HashMap、Matrixを混在させた更新、変更前の別名、失敗時の更新確定、Refの共有を検証対象とする。

## 値の独立性は物理コピーの回数では測れない

配列全体を毎回複製する実装と、変更された経路だけを複製する実装は、観測可能な結果が等しければどちらも値セマンティクスを満たし得る。違いは割当、保持されるメモリ、アクセスコストである。

たとえば二次元のデータのうち一行だけを更新するなら、変更していない行を共有できる。外側の構造まで共有したまま上書きすると別の値にも更新が伝わるため、変更する経路のコピーが必要になる。可変の共有状態を扱うRefは例外を隠す仕組みではなく、共有を明示するための別の抽象化である。

ここでSwiftとの比較が役に立つ。Swiftの値型と参照型の区別は、独立した値を提供することと、内部実装でストレージを共有できることが別の問題であると示している。Monkeyの現在の実装がSwiftと同じ所有権管理やCopy-on-Writeを採用していると断定してはいけない。

性能評価では、少なくとも構築直後の割当量、更新時の割当量、更新前後を同時に保持した場合の使用メモリを分けるべきである。短いsliceを保持すると巨大な元配列が残り続ける実装もあり、処理時間だけでは設計の良否を決められない。割当回数の減少は、そのままピークRSSの減少を意味しない。

実装の格納方式を変更する候補は [Issue #272](https://github.com/smirror/monkey-go/issues/272) で、Array/Matrix/Tensorの内部基盤に関する課題は [#373](https://github.com/smirror/monkey-go/issues/373) で追跡する。本記事では未採用の最適化を実績として扱わず、同じプログラムを変更前後で実行して値と副作用が一致することを先に求める。

補足：[value-updates.md](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/docs/reference/value-updates.md)、[dense-tensor.md](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/docs/reference/dense-tensor.md)。

## 参照資料

- [Go言語でつくるインタプリタ](https://www.ohmsha.co.jp/book/9784873118222.html)（出発点）
- [Monkey公式サイト](https://monkeylang.org/)（元の言語の機能）
- [Go: Representation of values](https://go.dev/ref/spec#Representation_of_values)（他言語の仕様比較）
- [Swift: Structures and Classes](https://docs.swift.org/swift-book/documentation/the-swift-programming-language/classesandstructures/)（他言語の仕様比較）

### monkey-goの仕様・実装

- [docs/reference/value-updates.md](https://github.com/smirror/monkey-go/blob/c049b57599a6109fc65a25188ccf8124a37ee102/docs/reference/value-updates.md)
- [docs/reference/ref-types.md](https://github.com/smirror/monkey-go/blob/c049b57599a6109fc65a25188ccf8124a37ee102/docs/reference/ref-types.md)
- [src/evaluator/indexed_assignment.go](https://github.com/smirror/monkey-go/blob/c049b57599a6109fc65a25188ccf8124a37ee102/src/evaluator/indexed_assignment.go)
- [src/evaluator/update_slot.go](https://github.com/smirror/monkey-go/blob/c049b57599a6109fc65a25188ccf8124a37ee102/src/evaluator/update_slot.go)
- [src/evaluator/record_test.go](https://github.com/smirror/monkey-go/blob/c049b57599a6109fc65a25188ccf8124a37ee102/src/evaluator/record_test.go)
