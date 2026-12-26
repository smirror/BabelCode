---
published: false
category: programming
---
# 動的型付きMonkeyに静的型検査と型推論を追加する

> シリーズ：『Go言語でつくるインタプリタ』のその先へ（型システム編）

元のMonkeyは値の型を評価時に判定する。既存の書きやすさを維持したまま、実行前に誤りを検出するには、型注釈をすべての変数に強制する方法とは異なる設計が必要になる。

## 何を推論し、何を明示するか

~~~text
let xs: Array[i64] = [];
let f = fn(x: i64) -> i64 { x + 1 };
let ys = [1, 2].map(fn(x) { x + 1 });
~~~

monkey-goは--typesによって静的検査を有効にする。既定の動的実行は残すが、静的検査が失敗したら動的実行に戻さない。空配列の要素型は期待型などの制約がなければ確定しない。コールバックではレシーバーの要素型が引数型を与える。

## 型変数と可変性

型が未知の箇所に型変数を置き、利用箇所で制約を集める。直接の不変な関数リテラルでは外側から捕捉していない未解決の型変数を一般化し、利用時に新しい型変数へ具体化できる。可変Cellでは暗黙の一般化をしない。

これはあらゆる式に対する完全なHindley–Milner推論という主張ではない。演算子のオーバーロードが解けない場合には型注釈を要求する。再帰には暫定シグネチャが必要で、結果型を明示しなければならない場合もある。

## 実行意味論との接続

ifの両分岐の型を結合し、returnやbreakはその位置で正常な結果を返さないNeverとして扱う。Noneの有無などの条件は安定した束縛の読み取り型を絞り込めるが、代入や捕捉された共有状態はその前提を壊し得る。

型検査が実行時の全エラーを排除するわけではない。診断と型の保証範囲、既定の動的モードとの違いを明示する。次段階では実際の推論器の制約生成、一般化、具体化のコードを追い、成功例と拒否例を並べて説明する。

## 型を求める処理と、期待型で検査する処理

型注釈を持たない式から型を求める方向と、期待される型を式に与えて検査する方向を区別すると、リテラルや関数の型推論が整理しやすい。

~~~text
let n = 42;            // i64を推論
let byte: u8 = 42;     // u8の期待型でリテラルを検査
let xs: Array[i64] = []; // 空配列の要素型を与える
~~~

Jake Donhamの[Reconstructing TypeScript: bidirectional type checking](https://jaked.org/blog/2021-09-15-Reconstructing-TypeScript-part-1)は、型の合成と検査を区別しながら処理系を段階的に構築する比較資料として読める。Monkeyの全処理が同じ形式体系で記述されているという主張ではない。

## 未知の型と任意の型を区別する

~~~text
let identity = fn(x) { x };
identity(42);
identity("hello");
~~~

説明用に引数型をαと書くと、関数本体から結果型もαであることが分かる。ここで未解決の一つのαをすべての呼出しで共有すれば、最初の呼出しがi64に制約した後、Stringを受け取れなくなる。一般化を行えば、型スキーム∀α. α → αから各呼出し時に新しい型変数を生成できる。

実装のsrc/typecheck/schemes.goでは、解決済みの型から一般化可能な変数を選び、外側から捕捉した変数を除外する。src/types/substitute.goのInstantiateは外側の量化を新しい推論変数に置き換え、内側の量化は保持する。この二つを区別することが高階の多相関数を扱う際にも必要になる。

可変束縛に任意の多相性を付与することは別問題である。読み書きする場所が単一のCellを共有しているなら、利用ごとに独立した型であると仮定できない。現行の制約は型安全性に加え、推論をどこまで自動化するかという判断でもある。

[Damas-Hindley-Milner inference two ways](https://bernsteinbear.com/blog/type-inference/)は、単一化、一般化、インスタンス化を実際の型推論器で説明している。比較のために新たに調べた資料として参照する。Monkeyが完全なHMやAlgorithm W/Jをそのまま実装しているとは言わない。一般化、多相性、フローによる型の絞り込みはそれぞれ独立した記事にする価値がある。

補足：[schemes.go](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/src/typecheck/schemes.go)、[substitute.go](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/src/types/substitute.go)、[type-checking.md](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/docs/reference/type-checking.md)。

## 参照資料

- [Go言語でつくるインタプリタ](https://www.ohmsha.co.jp/book/9784873118222.html)（出発点）
- [Monkey公式サイト](https://monkeylang.org/)（元の言語の機能）


### monkey-goの仕様・実装

- [docs/reference/type-checking.md](https://github.com/smirror/monkey-go/blob/c049b57599a6109fc65a25188ccf8124a37ee102/docs/reference/type-checking.md)
- [docs/reference/typed-execution.md](https://github.com/smirror/monkey-go/blob/c049b57599a6109fc65a25188ccf8124a37ee102/docs/reference/typed-execution.md)
- [docs/reference/higher-rank-types.md](https://github.com/smirror/monkey-go/blob/c049b57599a6109fc65a25188ccf8124a37ee102/docs/reference/higher-rank-types.md)
