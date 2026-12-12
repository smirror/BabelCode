---
published: false
category: programming
---
# breakとcontinueを追加すると評価器はどう変わるのか

> シリーズ：『Go言語でつくるインタプリタ』のその先へ（文法編）

元のMonkeyはreturnを持つ。ループを導入すると、関数全体を終了せず反復だけを中断する仕組みが必要になる。

## 多重ループをどう抜けるか

フラグを使って外側のループに終了条件を伝えると、処理本体とは別の状態が増える。monkey-goではGoやJavaのようにラベルで対象を示す。

~~~text
let mut visits = 0;
outer: for i in range(3) {
    for j in range(5) {
        if j == 2 { break outer; }
        visits += 1;
    }
}
visits; // 2
~~~

Pythonのbreakは最内側のループを対象とし、Goはラベルを指定できる。Rustではloop式から値を返すbreakもある。monkey-goではbreakに値を持たせず、ループの正常終了はUnitに統一する。繰り返しと結果の構築を別に表現する設計だ。

## 評価結果と制御フロー

ツリーウォーク評価器では、内側のifを評価した関数から外側のループへ中断を伝える必要がある。実装ではloopControlがキーワード、位置、ラベルを持つ。対象と一致するループだけがそれを消費し、対象外のループは伝播させる。returnや診断も通常値と区別する。

continueはforなら次の要素、whileなら条件の再評価へ進む。関数や遅延引数の境界をまたいだbreakは許可しない。ラベルは値の名前空間と分離し、同時に有効なラベルの重複を拒否する。

## 検証すること

入れ子のbreak・continue、外側へのラベル指定、存在しないラベル、関数境界、不正なマクロ展開をテストする。単純なループ脱出だけでなく、処理の中断がどこまで伝わるかを仕様化することが重要になる。

## 参照資料

- [Go言語でつくるインタプリタ](https://www.ohmsha.co.jp/book/9784873118222.html)（出発点）
- [Monkey公式サイト](https://monkeylang.org/)（元の言語の機能）
- [Go: Break statements](https://go.dev/ref/spec#Break_statements)（他言語の仕様比較）
- [Rust: Loop expressions](https://doc.rust-lang.org/reference/expressions/loop-expr.html)（他言語の仕様比較）

### monkey-goの仕様・実装

- [docs/reference/language-spec.md](https://github.com/smirror/monkey-go/blob/c049b57599a6109fc65a25188ccf8124a37ee102/docs/reference/language-spec.md)
- [src/evaluator/loops.go](https://github.com/smirror/monkey-go/blob/c049b57599a6109fc65a25188ccf8124a37ee102/src/evaluator/loops.go)
- [src/evaluator/labels_test.go](https://github.com/smirror/monkey-go/blob/c049b57599a6109fc65a25188ccf8124a37ee102/src/evaluator/labels_test.go)
- [src/evaluator/loop_control_test.go](https://github.com/smirror/monkey-go/blob/c049b57599a6109fc65a25188ccf8124a37ee102/src/evaluator/loop_control_test.go)
