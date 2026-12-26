---
published: false
category: programming
---
# Iteratorは消費型であるべきか ― 遅延評価と再走査

> シリーズ：『Go言語でつくるインタプリタ』のその先へ（意味論編）

元のMonkeyでは配列を値として扱う。mapやfilterを追加すると、操作のたびに新しい配列を作る実装は自然だが、必要なのが結果の先頭数件だけなら残りの要素を処理する必要はない。ここで遅延評価を導入する際に、もう一つ決めるべきことがある。Iteratorは現在位置を持つ値なのか、それとも反復処理の記述なのか。

## 遅延評価と再走査は異なる

~~~text
let mut calls = 0;
let it = [1, 2, 3].iter().map(fn(x) {
    calls += 1;
    x * 2
});
calls; // 0
let first = it.collect();
(first, calls); // ([2, 4, 6], 3)
let second = it.collect();
(first == second, calls); // (true, 6)
~~~

配列のmapは即時評価のままにする。iter()は処理を遅延させ、collectやfor-inを実行したときだけコールバックを呼ぶ。二度collectすれば二度処理する。結果のキャッシュとは異なる。

RustのIteratorはnextによって現在位置を進める抽象化である。C#のLINQには必要になるまで列挙を遅延する操作がある。どちらも遅延処理と関連するが、消費状態を保持する対象と反復開始時に作られる状態を分けて考える必要がある。

## 不変な計画と可変なカーソル

MonkeyのIteratorPlanはsourceとstageを保持する。map/filter/takeは別のplanを返し、元のplanを変更しない。Iterator()を呼ぶと段階の鎖をたどり、元のsourceから新しいcursorを作った上で各段階を接続する。

~~~text
range(1000000).iter().filter(fn(x) { x > 10 }).take(3).collect()
// [11, 12, 13]
~~~

takeのcursorは残り件数を持つため、必要な値を受け取った時点で上流からの取得を止められる。ただしplan構築時にコールバックの捕捉Cellまで複製するわけではない。再走査は同じ結果を保証するのではなく、新しい走査状態で処理を実行することを保証する。

## 外部入力まで同じモデルにしてよいか

配列やRangeを走査し直すことと、ネットワークやファイルの入力を読み直すことは違う。後者にはEOF、外部エラー、close、同時走査の問題がある。そのため一回消費型のStreamは別の設計課題として残す。

評価では全件走査と先頭だけを取得する場合を分け、出力と副作用の一致を確認してから割当や時間を比較する。遅延評価だから必ず速いとは言えない。

## 参照資料

- [Rust: Iterator](https://doc.rust-lang.org/std/iter/trait.Iterator.html)
- [.NET: Deferred execution and lazy evaluation](https://learn.microsoft.com/en-us/dotnet/standard/linq/deferred-execution-lazy-evaluation)
- [MonkeyのIterator仕様](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/docs/reference/iterator.md)
- [IteratorPlanの実装](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/src/object/iterator_plan.go)
- [評価器のIterator実装](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/src/evaluator/iterator.go)
- [Issue #372: IteratorとStream](https://github.com/smirror/monkey-go/issues/372)

※ 現行仕様と実装を基にした下書き。比較資料は今回の調査に基づく。コードの実行確認と設計当時のPR/Issue履歴の確認は公開前に行う。
