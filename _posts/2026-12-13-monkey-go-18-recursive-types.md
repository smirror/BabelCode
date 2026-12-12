---
published: false
category: programming
---
# 再帰型をどこまで許すか ― 有限値の構築可能性と型引数の増殖

> シリーズ：『Go言語でつくるインタプリタ』のその先へ（型システム編）

構造体とEnumを追加すると、リストや木を型として表現したくなる。型の定義の中でその型自身を参照できるようにするだけでは、型検査器の停止性や実際に値が作れるかという問題を解決できない。

~~~text
enum List { Nil, Cons(i64, List) }
fn sum(xs: List) -> i64 {
    match xs {
        List.Nil => 0,
        List.Cons(x, tail) => x + sum(tail),
    }
}
sum(List.Cons(20, List.Cons(22, List.Nil))); // 42
~~~

List.Nilがあれば有限のListを作れる。一方、struct Bad { next: Bad }では、nextに既存のBadが必要になり、有限の値を構築するための終端がない。

## 型の名前を解決することと値を作れること

現行Monkeyは連続するStruct/Enum宣言のidentityを先に予約し、後でフィールドやvariantの型を解決する。これにより相互再帰や宣言グループ内の前方参照を可能にする。

構築可能性は別の解析で決まる。構築できることが分かっている型から始め、すべてのフィールドが構築可能ならStructを、少なくとも一つのvariantが構築可能ならEnumを加える。これを変化がなくなるまで繰り返す最小不動点の考え方である。Noneや空配列は終端になり得るが、Refを作るためには最初の内容が必要なのでRefがあるだけでは終端にならない。

## ジェネリック型の再帰

型の同一性はnominal familyと型引数で表現できるが、具体的なレイアウトを展開する場合には別の問題がある。

~~~text
// 終端variantを持っていても、型引数が増え続ける候補（拒否）
enum Growing[T] { End, More(Growing[Array[T]]) }
~~~

TからArray[T]、Array[Array[T]]へと型引数が増殖すれば、レイアウトの具体化が停止しない可能性がある。現行仕様ではパラメータ間の依存と増殖を解析し、増殖する循環を事前に拒否する。引数の順序交換や固定型への置換まで一律に禁止する必要はないため、循環と依存を区別する。

これは有限値の構築可能性とは独立した検査である。終端variantを持つことは型引数の展開が有限になることを保証しない。また保守的な検査は実際には有限になる一部の宣言も拒否し得る。

## 表現と保証の境界

Goのオブジェクト表現を使うため、Monkeyの値として暗黙の共有参照を導入する必要はない。共有状態はRefで明示する。再帰レイアウトは現時点でVM/SMTに未対応のため、型付きInterpreterの保証と検証器の範囲を区別する。

## 参照資料

- [Monkeyの再帰型仕様](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/docs/reference/type-declarations.md)
- [有限構築可能性検査](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/src/types/recursive.go)
- [パラメータ依存の検査](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/src/types/recursive_parameter_flow.go)
- [レイアウトグラフ](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/src/types/recursive_layout_graph.go)
- [Issue #366](https://github.com/smirror/monkey-go/issues/366)、[PR #410](https://github.com/smirror/monkey-go/pull/410)

※ 現行仕様と実装を基にした下書き。比較資料は今回の調査に基づく。コードの実行確認と設計当時のPR/Issue履歴の確認は公開前に行う。
