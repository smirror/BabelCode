---
published: false
category: programming
---
# matchの網羅性と到達不能分岐をどう検査するか

> シリーズ：『Go言語でつくるインタプリタ』のその先へ（型システム編）

OptionやResultを追加すると、タグを判定して中身を取り出す処理が必要になる。matchの価値は構文が簡潔になるだけではなく、分岐をすべて書いたことを実行前に検査できる点にある。

## 組合せを検査する

~~~text
fn classify(v: Tuple[Bool, Option[i64]]) -> i64 {
    match v {
        (true, Option.Some(n)) => n,
        (true, Option.None) => 0,
        (false, _) => -1,
    }
}
~~~

Boolの二つの値とOptionの二つのタグを単に数えるだけでは、ネストしたパターンを扱えない。各パターンが取り得る値の集合を表し、以前のarmで既に覆われていない領域があるかを見る。

| 領域 | 1番目のarm | 2番目 | 3番目 |
| --- | --- | --- | --- |
| true, Some | 対応 | — | — |
| true, None | — | 対応 | — |
| false, Some/None | — | — | 対応 |

第2armがなければ(true, None)が残る。第3armの後に(false, None)を書いても新しい入力を扱えない。Rust Compiler Development Guideではこの二つをusefulnessの問題として説明している。Monkeyの実装がRustと同一のアルゴリズムであるとは主張せず、比較のための概念として使う。

## ガードと無限の値域

~~~text
let v: Option[i64] = some(42);
match v {
    Option.Some(n) if n > 0 => n,
    Option.Some(_) => 0,
    Option.None => -1,
}
~~~

ガードは任意のBool式なので、構文から常に真になるとは仮定できない。現行Monkeyではガード付きarmを一般に網羅性の根拠としない。実行時にはパターンの成功後にガードを評価し、falseなら次のarmを試す。既に発生した副作用は戻さない。

整数や文字列のような開いた値域では、有限個のリテラルだけで一般に全域を覆えない。再帰Enumでは終端のない型展開を避け、有限のパターンが検査する範囲まで展開する。Neverを含む構築不能な分岐は到達性の検査にも関係する。

## 実装と検証

現在の型検査はタグ・Union・Tuple等の組合せを再帰的に検査し、型不一致、欠損、到達不能を診断する。Structの名前付きパターンやirrefutable letでは、nominal identityとフィールドの存在も検査する。

公開前には現行のcoverage実装を追って、再帰・開いた値域・ガードの具体的なデータ構造と探索を説明する。特定の論文のアルゴリズムを採用したという歴史的な主張は、実装履歴と原文を確認してから行う。

## 参照資料

- [Rust Compiler Development Guide: Pattern and exhaustiveness checking](https://rustc-dev-guide.rust-lang.org/pat-exhaustive-checking.html)
- [Monkeyのパターン仕様](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/docs/reference/pattern-matching.md)
- [Structパターン](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/docs/reference/struct-patterns.md)
- [リテラルパターンの検査テスト](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/src/typecheck/literal_match_test.go)
- [Issue #369](https://github.com/smirror/monkey-go/issues/369)、[Issue #423](https://github.com/smirror/monkey-go/issues/423)

※ 現行仕様と実装を基にした下書き。比較資料は今回の調査に基づく。コードの実行確認と設計当時のPR/Issue履歴の確認は公開前に行う。
