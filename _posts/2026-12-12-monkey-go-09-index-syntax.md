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

## 座標と格納位置の区別

矩形の2行3列を一次元バッファで保持する場合、行優先の格納順では座標(i, j)のoffsetは i * 3 + j になる。転置後に同じバッファを使いたいなら、shapeとstrideを変更すればよい。

| ビュー | shape | stride |
| --- | --- | --- |
| 元の行列 | [2, 3] | [3, 1] |
| 転置 | [3, 2] | [1, 3] |

一般には開始offsetに各座標とstrideの積を加える。shapeは論理上の各次元の長さ、strideは座標を一つ進めた際の格納位置の差である。ネストした可変長Arrayには行ごとに長さが異なるため、この単一の矩形計算をそのまま適用できない。

さらにbroadcastでは、同じ格納位置を複数の論理座標が指し得る。strideを0にする表現は効率的だが、片方の座標の更新がもう片方へ伝わっては値セマンティクスを壊す。Monkeyでは変更される論理値の独立性を保つため、必要に応じて実体化する。

~~~text
let m = [1,2,3;4,5,6];
let t: Tensor[i64] = m.transpose().toTensor();
t.shape(); // [3, 2]
~~~

添字の記法を統一する価値は、値の格納表現を一種類にすることとは異なる。配列の連続添字を禁止する決定、値読み取りのNone、書き込みの診断、複数座標の評価順をそれぞれ検証する。複数軸のbracket sliceやstep指定は現時点の確定仕様ではない。

補足：[dense-tensor.md](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/docs/reference/dense-tensor.md)、[value-updates.md](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/docs/reference/value-updates.md)。

## 参照資料

- [Go言語でつくるインタプリタ](https://www.ohmsha.co.jp/book/9784873118222.html)（出発点）
- [Monkey公式サイト](https://monkeylang.org/)（元の言語の機能）
- [NumPy: Indexing on ndarrays](https://numpy.org/doc/stable/user/basics.indexing.html)（他言語の仕様比較）

### monkey-goの仕様・実装

- [docs/reference/value-updates.md](https://github.com/smirror/monkey-go/blob/c049b57599a6109fc65a25188ccf8124a37ee102/docs/reference/value-updates.md)
- [docs/reference/matrix-types.md](https://github.com/smirror/monkey-go/blob/c049b57599a6109fc65a25188ccf8124a37ee102/docs/reference/matrix-types.md)
- [docs/reference/dense-tensor.md](https://github.com/smirror/monkey-go/blob/c049b57599a6109fc65a25188ccf8124a37ee102/docs/reference/dense-tensor.md)
- [src/evaluator/matrix_test.go](https://github.com/smirror/monkey-go/blob/c049b57599a6109fc65a25188ccf8124a37ee102/src/evaluator/matrix_test.go)
