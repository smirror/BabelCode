---
published: false
category: programming
---
# a[i] += xはなぜ単純な構文糖ではないのか

> シリーズ：『Go言語でつくるインタプリタ』のその先へ（意味論編）

ループで値を更新するなら、total = total + xよりtotal += xと書きたい。単純な変数なら同じように見えるが、添字アクセスや副作用を含めると仕様を決める必要がある。

## 左辺を二度評価してはいけない

~~~text
a[f()] += g();
~~~

これをa[f()] = a[f()] + g()へ機械的に展開すると、fが二度呼ばれる。Pythonの複合代入も対象を一度だけ評価する。Rustでは複合代入のオペランドの型に応じて評価順序が異なるため、すべての言語が同じ規則を持つわけではない。

## 右辺が代入先を変更したらどうするか

~~~text
let mut a = [10, 20];
fn g() {
    a = [100, 200];
    5
}
a[0] += g();
a; // [15, 20]
~~~

monkey-goでは元の束縛と値を保存し、添字を一度だけ評価して旧値を取得する。右辺を評価してから演算し、元のスナップショットに基づいて更新を確定する。この例では右辺の再代入を含む副作用は発生するが、最後に元の配列を基にした更新が同じCellへ書き込まれる。

## 実装

compound_assignment.goは対象のBindingを右辺より先に解決し、旧値を取得して演算後にSetする。indexed_assignment.goはpathTargetにBinding、更新経路のslots、旧値を保持する。右辺が失敗した場合、経路の再構築を確定しない。ただし、先に発生した出力や別の書き込みは取り消さない。

この設計はトランザクションによる副作用全体のロールバックではない。添字の評価回数、範囲外や不変束縛の診断、右辺の再代入、右辺の失敗を個別にテストすることで、便利な記法の意味を固定する。

## 「更新先を求める」と「値を読む」を分ける

左辺の添字を一度だけ評価することは必要条件だが、それだけでは十分ではない。旧値の読み出しを右辺の前に行うか、右辺が失敗した場合に何を残すかまで決める必要がある。

| 段階 | 保持するもの | この段階で失敗した場合 |
| --- | --- | --- |
| ルート解決 | mutable Cellと元の値 | RHSを実行しない |
| 添字評価・経路探索 | 各添字、更新対象の経路 | 既に生じた効果は残る |
| 旧値取得 | 複合演算の左オペランド | RHSを実行しない |
| RHSと演算 | 新しい葉の値 | 更新経路は確定しない |
| 経路再構築 | 元のsnapshotを基にした値 | 成功時のみCellに格納 |

JavaのJLS §15.26.2は、複合代入の左辺を一度評価することと左辺の値を保存することを規定する。Monkeyではこれを値セマンティクスと組み合わせるため、元の値から更新経路を再構成する段階が加わる。Javaの参照型配列の更新をそのまま再現しているわけではない。

単純代入と複合代入の違いも重要になる。HashMapの最終キーが存在しなければ単純代入で追加できる。一方、複合代入には旧値が必要なので欠損キーはRHSの前に診断される。値がNoneとして格納されている場合はキーの不在とは区別される。

値を返す式としての代入も、更新済みのコレクション全体を返す必要はない。現在の仕様では新しい葉の値を返す。代入を構文糖としてLoweringできるかどうかは、この評価順序と診断・副作用の契約を保てるかで判断するべきである。

比較資料：[JLS §15.26.2 Compound Assignment Operators](https://docs.oracle.com/javase/specs/jls/se21/html/jls-15.html#jls-15.26.2)。
補足：[value-updates.md](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/docs/reference/value-updates.md)、[indexed_assignment_test.go](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/src/evaluator/indexed_assignment_test.go)。

## 参照資料

- [Go言語でつくるインタプリタ](https://www.ohmsha.co.jp/book/9784873118222.html)（出発点）
- [Monkey公式サイト](https://monkeylang.org/)（元の言語の機能）
- [Python: Augmented assignment](https://docs.python.org/3/reference/simple_stmts.html#augmented-assignment-statements)（他言語の仕様比較）
- [Rust: Compound assignment expressions](https://doc.rust-lang.org/reference/expressions/operator-expr.html#compound-assignment-expressions)（他言語の仕様比較）

### monkey-goの仕様・実装

- [docs/reference/value-updates.md](https://github.com/smirror/monkey-go/blob/c049b57599a6109fc65a25188ccf8124a37ee102/docs/reference/value-updates.md)
- [src/evaluator/compound_assignment.go](https://github.com/smirror/monkey-go/blob/c049b57599a6109fc65a25188ccf8124a37ee102/src/evaluator/compound_assignment.go)
- [src/evaluator/indexed_assignment.go](https://github.com/smirror/monkey-go/blob/c049b57599a6109fc65a25188ccf8124a37ee102/src/evaluator/indexed_assignment.go)
- [src/evaluator/indexed_assignment_test.go](https://github.com/smirror/monkey-go/blob/c049b57599a6109fc65a25188ccf8124a37ee102/src/evaluator/indexed_assignment_test.go)
