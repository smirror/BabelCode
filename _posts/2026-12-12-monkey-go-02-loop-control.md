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

## 制御の伝播を表として考える

評価器にbreakを追加する際、各構文が中断を受け取った場合の振る舞いを決める必要がある。

| 評価結果 | 本体のブロック | 対象のループ | 対象外のループ |
| --- | --- | --- | --- |
| 通常値 | 次の文へ進む | 次の反復へ | 通常処理 |
| break | 残りの文を評価しない | 終了する | 外へ伝播 |
| continue | 残りの文を評価しない | 次の反復へ | 外へ伝播 |
| return・診断 | 外へ伝播 | 外へ伝播 | 外へ伝播 |

例えば、次のcontinueは内側のループでは消費されない。

~~~text
let mut visits = 0;
outer: for i in range(3) {
    for j in range(5) {
        if j == 2 { continue outer; }
        visits += 1;
    }
}
visits; // 6
~~~

現行評価器のevalLoopBodyはloopControlが対象のラベルと一致するかを判定する。一致しないときは制御信号をそのまま返す。一致するときはbreakなら終了、continueなら反復を継続する。ラベルは字句的に解決された同一性で扱い、同名のマクロ導入ラベルが呼び出し側を誤って捕捉しないようにする。

Java Language Specificationの正常終了・非正常終了の区別も、この処理を説明する比較材料になる。ただしJavaの例外まで同じ契約を採用したという話ではない。バイトコードVMでは、この信号を逐一オブジェクトとして返す代わりに、解決済みループIDからジャンプ先と解放する状態を決められる。MonkeyのVMに全面対応済みという意味ではなく、[Issue #215](https://github.com/smirror/monkey-go/issues/215) の設計課題である。

比較資料：[JLS §15.6 Normal and Abrupt Completion](https://docs.oracle.com/javase/specs/jls/se21/html/jls-15.html#jls-15.6)。
補足実装：[loops.go](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/src/evaluator/loops.go)。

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
