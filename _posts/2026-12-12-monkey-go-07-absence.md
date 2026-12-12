---
published: false
category: programming
---
# nullの役割をUnit・None・Option・Resultに分ける

> シリーズ：『Go言語でつくるインタプリタ』のその先へ（意味論編）

元のMonkeyでは値がない状況をnullで表す。関数に意味のある返り値がない場合、存在しない要素を読む場合、処理に失敗した場合は、それぞれ異なる状況である。実用的なコードではこの違いを型で伝えたい。

## 不在と失敗は同じではない

~~~text
let xs = [1, 2];
xs.get(0); // Some(1)
xs.get(8); // None
~~~

monkey-goではgetがOptionを返す。直接添字アクセスはT | Noneという値または不在の形であり、getと同一ではない。Unitは通常の結果を持たない処理、Resultは回復可能な失敗を表現する。実行時診断はResult.Errとは区別する。

~~~text
match xs.get(0) {
    Option.Some(x) => x,
    Option.None => 0,
}
~~~

RustのOption/ResultやKotlinのnullable型と比較すると、タグ付きの値と合併型を区別する意味が見えてくる。Some(None)と不在を区別する必要もある。

## 型と評価器への影響

単にnullを別名に変えても、演算や制御フローの契約は変わらない。組み込み関数の戻り値、値の等価性、matchのタグ判定、型検査を揃える。静的検査では条件式にBoolを要求するが、動的モードには互換用のtruthinessが残る。Noneが偽と仮定してはいけない。

失敗伝播の?は関数の既知のOption/Result戻り型を必要とし、診断を捕捉しない。すべての異常を値に変えるのではなく、回復可能な失敗と処理系が検出する誤りを分ける設計である。

## 不在、回復可能な失敗、処理系の診断

nullを廃止したという説明だけでは、この設計の目的は伝わらない。何が起きたときに、呼び出し側がどのような処理を選べるのかを分類すると理解しやすい。

| 状況 | 表現 | 呼び出し側の扱い |
| --- | --- | --- |
| 値を返す必要のない正常終了 | Unit | 結果を利用しない |
| 対象が存在しない | Option / None | 存在する場合としない場合を分岐 |
| 入力を解釈できない | Result.Err | 再入力、代替処理、失敗伝播 |
| 誤った型、算術overflow等 | 診断 | 誤りとして報告 |
| return等で式の位置から正常に値が返らない | Never | 型検査における到達性の表現 |

NeverはUnitの別名ではない。Unitを返す式は正常終了して値を一つ返すが、Neverは正常な結果が存在しないことを型で表す。

例えば数値入力では、型を誤って利用したケースと外部から渡された文字列を解析できなかったケースを分離する必要がある。前者をすべてResultへ変換するとプログラムの誤りが通常の分岐に紛れ、後者をすべて診断にすると回復処理が書けない。

Joe Duffyの[The Error Model](https://joeduffyblog.com/2016/02/07/the-error-model/)はMidoriでバグと回復可能な失敗を分けた設計を説明する。Monkeyと同じエラー機構を採用した言語ではないが、何を回復可能とするかという比較には有用である。RustのOption/Resultに似たデータ型を採用した理由を説明する際も、名前や構文よりこの境界を中心にしたい。

さらに、失敗伝播は実行済みの副作用を取り消さない。ここでいうResultはトランザクションではない。関数の境界、早期return、未処理の診断の伝播をそれぞれ検証する必要がある。

補足：[言語仕様](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/docs/reference/language-spec.md)、[型検査](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/docs/reference/type-checking.md)。

## 参照資料

- [Go言語でつくるインタプリタ](https://www.ohmsha.co.jp/book/9784873118222.html)（出発点）
- [Monkey公式サイト](https://monkeylang.org/)（元の言語の機能）
- [Rust: Option](https://doc.rust-lang.org/std/option/)（他言語の仕様比較）
- [Rust: Result](https://doc.rust-lang.org/std/result/)（他言語の仕様比較）

### monkey-goの仕様・実装

- [docs/reference/language-spec.md](https://github.com/smirror/monkey-go/blob/c049b57599a6109fc65a25188ccf8124a37ee102/docs/reference/language-spec.md)
- [docs/reference/type-checking.md](https://github.com/smirror/monkey-go/blob/c049b57599a6109fc65a25188ccf8124a37ee102/docs/reference/type-checking.md)
- [docs/reference/failure-propagation.md](https://github.com/smirror/monkey-go/blob/c049b57599a6109fc65a25188ccf8124a37ee102/docs/reference/failure-propagation.md)
- [src/evaluator/option_test.go](https://github.com/smirror/monkey-go/blob/c049b57599a6109fc65a25188ccf8124a37ee102/src/evaluator/option_test.go)
- [src/evaluator/result_test.go](https://github.com/smirror/monkey-go/blob/c049b57599a6109fc65a25188ccf8124a37ee102/src/evaluator/result_test.go)
