---
published: false
category: programming
---
# forの変数はいつ作られるのか ― ループとクロージャ

> シリーズ：『Go言語でつくるインタプリタ』のその先へ（意味論編）

Monkeyは元からクロージャを持つ。ループを追加すると、ループ変数を一つだけ作るのか、反復ごとに作るのかという選択が避けられない。

## 同じコードでも変数の寿命が違う

JavaScriptのforでletを使う場合、反復ごとの束縛がクロージャに捕捉される。varを使うと同じ変数を共有する。Goも1.22の言語仕様で宣言型ループ変数を反復単位に変更した（既存変数への代入形式とは区別が必要）。

~~~javascript
const fs = [];
for (let i = 0; i < 3; i++) {
    fs.push(() => i);
}
fs.map(f => f()); // [0, 1, 2]
~~~

monkey-goでは、ループにクロージャを持ち込んでも、各反復の変数を独立させたい。

~~~text
let mut fs = [];
for i in range(3) {
    fs = fs.push(fn() { i });
}
fs.map(fn(f) { f() }); // [0, 1, 2]
~~~

## 名前ではなく束縛を捕捉する

変数名から現在値を引く環境を共有するだけでは、後から同じ名前を宣言した際に古いクロージャの参照先まで変わり得る。monkey-goでは宣言ごとに新しいCellを作り、関数は生成時の字句的な束縛を保持する。可変Cellに対する代入は共有されるが、後の同名宣言は別のCellである。

ループ本体は反復ごとに子環境を作る。外側の可変変数への代入は外側のCellに届く。一方、反復内のローカル変数は次の反復に引き継がれない。

## 設計の代償

反復ごとの束縛は素朴な評価器では環境の割当を増やし得る。捕捉されない変数の最適化は、観測できる同一性を壊さないことが条件となる。外側の共有変数を意図的に捕捉するケースと、反復ごとの値を捕捉するケースを分けて検証する。

## 捕捉される変数を三種類に分ける

反復の束縛を新しくするだけでは、すべての捕捉値が独立するわけではない。どの宣言を捕捉したかで振る舞いが変わる。

~~~text
let mut shared = 0;
let mut fs: Array[fn() -> i64] = [];
for i in range(3) {
    fs = fs.push(fn() { i + shared });
}
shared = 10;
fs.map(fn(f) { f() }); // [10, 11, 12]
~~~

iは反復ごとに異なる束縛だが、sharedは全関数が同じ外側の可変Cellを参照する。関数生成時にすべての値をコピーする実装では、sharedの更新が伝わらず、この振る舞いを実現できない。一方、名前だけで後から検索する実装では、同名の再宣言で捕捉先が変わり得る。

比較するべきなのは、(1) 反復ごとに束縛を生成するか、(2) 既存の束縛を共有するか、(3) クロージャを作る際に値を複製するか、という別々の選択である。Goの1.22への移行は(1)を変えた事例であり、すべての外側の可変変数をコピーする変更ではない。

Goの公式ブログは、旧仕様を静的解析だけで補おうとすると検出漏れや誤検知の問題があることを説明している。利用者に毎回注意を求める代わりに、一般的な意図に沿う束縛の意味論を選ぶという比較として読める。

現行のGoテストTestBindingAndCaptureSemanticsでは、forから作った三つの関数を個別に呼び出した結果123や、whileの反復ローカルを捕捉するケースを検査している。最適化で捕捉されない変数の環境割当を省く場合にも、この観測可能な結果は維持しなければならない。

補足実装：[binding_test.go](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/src/evaluator/binding_test.go)。上の型付き例は説明用の追加ケースであり、公開前に実行確認する。

## 参照資料

- [Go言語でつくるインタプリタ](https://www.ohmsha.co.jp/book/9784873118222.html)（出発点）
- [Monkey公式サイト](https://monkeylang.org/)（元の言語の機能）
- [Go公式ブログ: Fixing For Loops in Go 1.22](https://go.dev/blog/loopvar-preview)（他言語の仕様比較）
- [MDN: for](https://developer.mozilla.org/ja/docs/Web/JavaScript/Reference/Statements/for)（他言語の仕様比較）

### monkey-goの仕様・実装

- [docs/reference/language-spec.md](https://github.com/smirror/monkey-go/blob/c049b57599a6109fc65a25188ccf8124a37ee102/docs/reference/language-spec.md)
- [src/evaluator/loops.go](https://github.com/smirror/monkey-go/blob/c049b57599a6109fc65a25188ccf8124a37ee102/src/evaluator/loops.go)
- [src/evaluator/binding_test.go](https://github.com/smirror/monkey-go/blob/c049b57599a6109fc65a25188ccf8124a37ee102/src/evaluator/binding_test.go)
- [src/evaluator/loops_test.go](https://github.com/smirror/monkey-go/blob/c049b57599a6109fc65a25188ccf8124a37ee102/src/evaluator/loops_test.go)
