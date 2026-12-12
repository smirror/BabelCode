---
published: false
category: programming
---
# 多相関数を引数に渡す ― 高階多相型と量化の位置

> シリーズ：『Go言語でつくるインタプリタ』のその先へ（型システム編）

ジェネリクスの関数を呼べることと、ジェネリクスの関数そのものを値として渡せることは別の機能である。前者では呼び出しごとに型を決めればよいが、後者では関数を受け取る側が複数の型で呼び出すかもしれない。

## 関数の引数に任意の型を要求する

~~~text
fn identity[T](x: T) -> T { x }

fn use(f: fn[T](T) -> T) -> String {
    f(42);
    f("text")
}
use(identity); // text
~~~

fはi64を受け取る一つの関数ではない。任意のTについてTを受け取ってTを返せる必要がある。

説明用の型表記で比較すると、∀T. (T → T) → T と (∀T. T → T) → String では量化の位置が違う。前者は呼び出し側が一つのTを選ぶのに対して、後者は引数の関数を使う側が型を選ぶ。量化された型を内側に置けることが高階多相性につながる。

## 型変数の名前は型の同一性ではない

~~~text
fn make() -> fn[T](T) -> T {
    fn[U](x: U) -> U { x }
}
let f = make();
f[i64](42);
f("hello");
~~~

量化した型変数の名前TとUは違っても、型全体の関係は同じである。alpha-equivalenceでは束縛された変数名の変更を型の差として扱わない。一方、外側から捕捉した自由型変数を勝手に置き換えてはいけない。

実装ではInstantiateが外側の量化だけをfreshな変数に置き換え、内側の量化を保持する。Substituteは量化された変数への置換を制限し、捕捉が発生する場合には束縛変数を改名する。名前が等しいかではなく型変数のidentityが重要になる。

## 推論に任せる範囲

現行Monkeyは高階の量化境界に注釈を要求し、一般のhigher-rank subsumptionやimpredicative inferenceを実装していない。既知の単相関数を任意の型で使えるとは見なさない。量化された値を可変Cellへ代入する場合も、明示的な量化型の検査と暗黙の一般化は分けて考える。

OCamlのマニュアルは副作用、多相再帰、高階多相性をそれぞれ異なる推論上の問題として扱っており、この区別を理解するのに役立つ。Monkeyの仕様は同じものではないが、なぜ「どこでも型を推論する」を目標にしないかの比較材料になる。

## 参照資料

- [OCaml: Polymorphism and its limitations](https://ocaml.org/manual/5.3/polymorphism.html)
- [Monkeyの高階多相型](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/docs/reference/higher-rank-types.md)
- [ジェネリクス仕様](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/docs/reference/explicit-generics.md)
- [型置換の実装](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/src/types/substitute.go)
- [一般化の実装](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/src/typecheck/schemes.go)

※ 現行仕様と実装を基にした下書き。比較資料は今回の調査に基づく。コードの実行確認と設計当時のPR/Issue履歴の確認は公開前に行う。
