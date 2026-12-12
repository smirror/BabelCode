---
published: false
category: programming
---
# 関数の引数はいつ評価されるのか ― 値呼び・名前呼び・マクロ

> シリーズ：『Go言語でつくるインタプリタ』のその先へ（意味論編）

元のMonkeyの関数では、引数を評価した値を仮引数に結び付ける。ifのように必要な処理だけを評価する関数を作りたいなら、関数を渡す方法もある。しかし毎回fn()で式を包む代わりに、引数の評価方式を言語仕様として選ぶこともできる。

## 名前呼びは一度だけ評価する遅延ではない

~~~text
let mut n = 0;
fn next() { n += 1; n }
fn twice(lazy x: i64) -> i64 { x + x }
twice(next()); // 3
n; // 2
~~~

通常引数ならnextを呼んで得た1を二度使う。名前呼びではxを読むたびに元の式が評価され、1と2を足す。未使用なら評価しない。Call-by-needのように最初の結果を保存する方式とは別である。

| 評価方式 | 使用しない場合 | 二度読む場合 |
| --- | --- | --- |
| Call-by-value | 呼出し時に評価 | 同じ値 |
| Call-by-name | 評価しない | 二度評価 |
| Call-by-need | 評価しない | 初回結果を再利用 |

Scalaのby-name parameterも使用のたびに式を評価する。この比較で重要なのは、遅延という言葉だけでは副作用の回数が決まらないことである。

## 式だけではなく字句環境を保持する

名前呼びを実装する際、ASTを保存するだけでは足りない。元の式にある名前を呼び出された関数の環境で解決すると、同名のローカル変数が誤って使われる。Monkeyでは引数位置で見えている呼び出し側の束縛を保持し、その式を必要時に評価する。捕捉された可変Cellの更新は共有される。lazy mutへの代入は呼び出し側の式を書き換える操作ではない。

## マクロとの違い

macroは実行前に構文テンプレートを展開する。lazyは関数の実行時に式を評価する。名前呼びの式には独立した制御境界があり、マクロ展開は新しい関数境界を作らない。同じ式を二度使う結果が似ていても、returnや束縛、型検査が異なる。

さらに第一級関数を実行時に選ぶ場合、引数を先に評価してから関数を調べると名前呼びを実現できない。関数の型や実行時の呼出し方式を先に解決する必要がある。未使用引数に診断を起こす式を与える場合、二度参照する場合、可変Cellを捕捉する場合、制御境界を確認する。

## 参照資料

- [Scala: By-name Parameters](https://docs.scala-lang.org/tour/by-name-parameters.html)
- [Monkeyの関数・マクロ仕様](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/docs/reference/language-spec.md)
- [引数の意味解析](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/src/semantic/calls.go)
- [適合テスト](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/src/conformance/cases.json)
- [Issue #362: メンバー呼び出しの評価モード](https://github.com/smirror/monkey-go/issues/362)

※ 現行仕様と実装を基にした下書き。比較資料は今回の調査に基づく。コードの実行確認と設計当時のPR/Issue履歴の確認は公開前に行う。
