---
published: false
category: programming
---
# 再帰しかなかったMonkeyにforとwhileを追加する

> シリーズ：『Go言語でつくるインタプリタ』のその先へ（文法編）

『Go言語でつくるインタプリタ』を出発点にMonkeyを実装した。関数、再帰、クロージャまで動く小さな言語だが、繰り返しを記述するための専用構文はない。ここから日常的にコードを書くための言語へ発展させるには、何を追加するべきだろうか。

## 再帰で書けることと、再帰で書きたいこと

元のMonkeyなら総和を再帰で表現できる。

~~~text
let sum = fn(n, acc) {
    if (n == 0) { acc } else { sum(n - 1, acc + n) }
};
sum(10, 0);
~~~

木の探索など、問題そのものが再帰的なら自然な記法だ。しかし、順番に要素を処理する場合は状態を引数として渡し続けるより、ループで反復対象と処理を示す方が読みやすいことがある。末尾呼び出し最適化を保証しない処理系では、再帰のスタック消費も考慮が必要になる。

## どの文法を選ぶか

C形式のforは初期化・条件・更新を一箇所に書ける。Goは条件だけのforやrangeを持ち、Pythonはfor-inとwhileを区別する。monkey-goでは反復対象を明示するPython型のfor-inと、条件によるwhileを選んだ。

~~~text
let mut total = 0;
for i in range(1, 11) { total += i; }
total; // 55
~~~

配列にも同じ構文を使える。インデックスを自分で進める必要がない。条件に依存する処理にはwhileを用いる。rangeの終端は含まず、stepは正負を許すがゼロは許さない。

## 実装への落とし込み

評価器はforの反復対象を外側の環境で一度評価し、Iterableからカーソルを得る。Nextで要素を取り出し、反復ごとに新しい子環境を作って本体を評価する。whileは外側の環境で条件を毎回評価する。正常終了の結果はUnitとする。

範囲を先に配列へ展開する必要はない。遅延的に要素を生成すれば、大きな範囲から一部だけを使用できる。

## 確認する境界条件

空の範囲、負のstep、ゼロstep、対象式の一回評価、条件式の再評価を確認する。反復ごとの束縛と途中終了は別の記事で扱う。

## 反復対象とカーソルを分ける

forの設計には、C形式かPython形式かという文法の問題に加えて、「何を一度評価し、何を繰り返すか」という問題がある。例えば、配列を返す関数をforの右側に書いた場合、その関数を反復ごとに呼ぶ必要はない。

~~~text
let mut calls = 0;
fn source() { calls += 1; [10, 20, 30] }
let mut total = 0;
for x in source() { total += x; }
(total, calls); // (60, 1)
~~~

評価器では対象式を評価し、得られたIterableからカーソルを生成する。その後はNextの結果とループ本体だけを繰り返す。次は処理を説明するための擬似コードである。

~~~go
source := evaluate(iterableExpression, outer)
cursor := source.Iterator()
for {
    item, more := cursor.Next()
    if !more { return Unit }
    // 新しい子環境にitemを束縛し、本体を評価する
}
~~~

Rangeは現在値・終端・stepを保持するだけであり、全要素の配列を事前に作らない。したがってRange自体の補助記憶は反復回数に比例しない。ただし、評価器による子環境や整数オブジェクトの生成が不要になるという意味ではない。再帰より速いという主張には別途計測が必要である。

正のstepで終端より大きな開始値を与えると空になり、負のstepでは比較方向が逆になる。固定幅整数の最大・最小値付近では次の値を加算する前にoverflowを防ぎ、値がwrapして反復が永続することを避ける。

現時点で型付きfor-inが受け付けるのはArray・Range・Iteratorである。Go内部のIterable interfaceがあるからといって、Monkey側の任意のStructを反復できるわけではない。ユーザー定義の反復契約は [Issue #415](https://github.com/smirror/monkey-go/issues/415) の検討対象である。

補足実装：[loops.go](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/src/evaluator/loops.go)、[iterator.go](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/src/object/iterator.go)、[型検査のforLoop](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/src/typecheck/statements.go)。

## 参照資料

- [Go言語でつくるインタプリタ](https://www.ohmsha.co.jp/book/9784873118222.html)（出発点）
- [Monkey公式サイト](https://monkeylang.org/)（元の言語の機能）
- [Python: for statement](https://docs.python.org/3/reference/compound_stmts.html#the-for-statement)（他言語の仕様比較）
- [Go: For statements](https://go.dev/ref/spec#For_statements)（他言語の仕様比較）

### monkey-goの仕様・実装

- [docs/reference/language-spec.md](https://github.com/smirror/monkey-go/blob/c049b57599a6109fc65a25188ccf8124a37ee102/docs/reference/language-spec.md)
- [src/evaluator/loops.go](https://github.com/smirror/monkey-go/blob/c049b57599a6109fc65a25188ccf8124a37ee102/src/evaluator/loops.go)
- [src/evaluator/loops_test.go](https://github.com/smirror/monkey-go/blob/c049b57599a6109fc65a25188ccf8124a37ee102/src/evaluator/loops_test.go)
