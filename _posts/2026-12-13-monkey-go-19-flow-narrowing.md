---
published: false
category: programming
---
# 条件式は変数の型を変えるのか ― 制御フローと型の絞り込み

> シリーズ：『Go言語でつくるインタプリタ』のその先へ（型システム編）

直接添字アクセスが値またはNoneを返す言語では、存在することを確認した後まで毎回matchを書かせる必要があるだろうか。型を変数の宣言だけで決める方法から、制御フローに応じて読み取り可能な型を絞り込む方法へ拡張できる。

~~~text
fn lookup(xs: Array[i64], i: i64) -> i64 {
    let x = xs[i];
    if x != Option.None { x + 1 } else { 0 }
}
~~~

この例でxの宣言型はi64 | Noneだが、条件が真である経路ではi64として読み取れる。Optionそのもののタグを判定した場合は暗黙にpayloadを取り出すわけではない。Unionとタグ付き型の意味を分ける必要がある。

## 宣言型と読み取り型

代入可能な型を変更してしまうと、変数の後の更新まで不必要に禁止したり、反対に無効な前提を残したりする。Monkeyでは宣言型を保存し、ある制御フロー上で成立する読み取り型の事実を別に保持する。

ifの合流では、正常に到達できる全経路で成立する事実だけを残す。早期returnで経路が消える場合は残る経路だけを考慮できる。一方、ループの次反復では以前の可変変数についての事実をそのまま使えない。

## 副作用が前提を壊す

可変変数を絞り込んだ直後に代入した場合、絞り込み前の型で代入を検査して事実を無効化する。呼出し先のクロージャや遅延引数が同じCellを変更できる場合は、単純なローカルの代入追跡だけでは安全ではない。このため現行仕様では捕捉された可変束縛、グローバル可変束縛、by-name引数等を保守的に対象から外す。

また、条件の中でxs[i]を確認したからといって、再びxs[i]を評価した結果が必ず同じとは仮定しない。添字式の副作用や再代入があり得るからである。安定した束縛に一度保存する意味がここにある。

## 検証

真偽の各分岐、否定、短絡、早期return、合流、代入、外側から捕捉されたCellを個別に確認する。型検査器の単一化は型の等式制約を扱い、フロー事実の管理は別の層である。この分離は静的型検査を導入する記事の続編として掘り下げたい。

## 参照資料

- [MonkeyのFlow-sensitive narrowing仕様](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/docs/reference/type-checking.md#flow-sensitive-narrowing)
- [型の単一化と責務の分離](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/src/types/unify.go)
- [型検査済み実行](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/docs/reference/typed-execution.md)
- [Issue #376](https://github.com/smirror/monkey-go/issues/376)

※ 現行仕様と実装を基にした下書き。比較資料は今回の調査に基づく。コードの実行確認と設計当時のPR/Issue履歴の確認は公開前に行う。
