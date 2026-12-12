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
