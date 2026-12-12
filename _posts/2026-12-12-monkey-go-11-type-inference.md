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

## 参照資料

- [Go言語でつくるインタプリタ](https://www.ohmsha.co.jp/book/9784873118222.html)（出発点）
- [Monkey公式サイト](https://monkeylang.org/)（元の言語の機能）


### monkey-goの仕様・実装

- [docs/reference/type-checking.md](https://github.com/smirror/monkey-go/blob/c049b57599a6109fc65a25188ccf8124a37ee102/docs/reference/type-checking.md)
- [docs/reference/typed-execution.md](https://github.com/smirror/monkey-go/blob/c049b57599a6109fc65a25188ccf8124a37ee102/docs/reference/typed-execution.md)
- [docs/reference/higher-rank-types.md](https://github.com/smirror/monkey-go/blob/c049b57599a6109fc65a25188ccf8124a37ee102/docs/reference/higher-rank-types.md)
