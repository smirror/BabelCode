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
