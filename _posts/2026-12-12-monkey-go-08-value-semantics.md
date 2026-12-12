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
