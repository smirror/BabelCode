---
published: false
category: programming
---
# a[i][j]ではなくa[i, j]を選ぶ ― 多次元添字

> シリーズ：『Go言語でつくるインタプリタ』のその先へ（文法編）

元のMonkeyは配列とHashMapの添字アクセスを持つ。複数次元のデータを扱う場合、その延長でa[i][j]と書くか、座標を一つの括弧にまとめるかを決める必要がある。

## 配列と行列は何が違うのか

~~~text
let a = [[1, 2], [3]];
a[0, 1]; // 2

let m = [1, 2; 3, 4];
m[0, 1]; // 2
~~~

ネストしたArrayは行ごとに長さが違ってもよい。Matrixは矩形のrank 2の値であり、Tensorは実行時にrankとshapeを持つ。Pythonのネストしたリストは通常a[i][j]と書き、NumPyではa[i, j]と座標をまとめられる。

monkey-goではコンマ区切りの添字を選び、連続する括弧は拒否する。矩形データへのアクセスと入れ子の値へのアクセスを似た書き心地で表現しながら、内部表現は区別する。

## 添字の意味を固定する

添字は左から評価し、入れ子のArrayやHashMapをたどる。Matrixは残り二つの座標を消費する。範囲外の読み込みはNone、書き込みは診断となる。負の添字、座標の数、途中の欠損も仕様に含める。

Matrix/Tensorはshape、stride、offsetを用いて論理座標から背後のバッファを参照する。転置ではストレージを共有できる。非連続なビューのreshapeでは実体化が必要な場合がある。記法を揃えることと、内部表現まで統一することは別の判断である。

## 参照資料

- [Go言語でつくるインタプリタ](https://www.ohmsha.co.jp/book/9784873118222.html)（出発点）
- [Monkey公式サイト](https://monkeylang.org/)（元の言語の機能）
- [NumPy: Indexing on ndarrays](https://numpy.org/doc/stable/user/basics.indexing.html)（他言語の仕様比較）

### monkey-goの仕様・実装

- [docs/reference/value-updates.md](https://github.com/smirror/monkey-go/blob/c049b57599a6109fc65a25188ccf8124a37ee102/docs/reference/value-updates.md)
- [docs/reference/matrix-types.md](https://github.com/smirror/monkey-go/blob/c049b57599a6109fc65a25188ccf8124a37ee102/docs/reference/matrix-types.md)
- [docs/reference/dense-tensor.md](https://github.com/smirror/monkey-go/blob/c049b57599a6109fc65a25188ccf8124a37ee102/docs/reference/dense-tensor.md)
- [src/evaluator/matrix_test.go](https://github.com/smirror/monkey-go/blob/c049b57599a6109fc65a25188ccf8124a37ee102/src/evaluator/matrix_test.go)
