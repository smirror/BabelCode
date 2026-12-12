---
published: false
category: programming
---
# 整数リテラルの型はいつ決まるのか

> シリーズ：『Go言語でつくるインタプリタ』のその先へ（型システム編）

『Go言語でつくるインタプリタ』で実装するMonkeyには、Goの `int64` によって表現される整数型がある。整数を一種類しか持たない言語なら、ソースコードの `42` を読み取った時点でその値の型を決めても困らない。しかし、固定幅整数を増やすと同じ書き方に対する答えが変わる。

~~~monkey
let a: u8 = 42;
let b: i128 = 42;
let n = 42;
~~~

三つの `42` は同じ数学的な値を表しているが、実行時に持つ型はそれぞれ異なる。さらに、ユーザーが `type Count = u8` で新しい型を定義でき、`const` でコンパイル時に演算できるようにすると、型を決める時点と値を求める時点をどう分離するかが問題になる。

本稿では、単に整数型を増やすのではなく、リテラル・型の同一性・定数評価・範囲検査を一貫した仕組みとしてどう実装するかを考える。monkey-goの実装は2026年12月13日（日本時間）に確認した main の [`ba32d72bc7c6`](https://github.com/smirror/monkey-go/commit/ba32d72bc7c682f5d355b73547acae279cac489c) を基準にする。設計上の利点と欠点は現行の仕様からの考察であり、実装当時の意思決定の記録と同一視しない。

## 1. リテラルの適合は、値の暗黙変換とは違う

monkey-goでは整数リテラルの既定型を `i64`、小数リテラルの既定型を `f64` とする。一方、型注釈などから具体的な期待型（expected type）が得られれば、リテラルがその型で表現できるかを確認する。型注釈のたびにサフィックスを書く必要はない。

以下のコード片はそれぞれ独立した例として読む。

~~~monkey
let a: u8 = 255;        // 成功
let a: u8 = 256;        // 型検査で範囲外
let a: u8 = -1;         // 型検査で範囲外

let n = 42;             // i64
let a: u8 = n;          // 型エラー（この2行は一組）
~~~

最後の例では、`n` が実際には42であることと、`n` の型が `i64` であることを区別する。値が収まるからといって、すでに型の決まった変数を別の整数型に暗黙変換することはしない。幅を広げる場合も同様である。必要なら `u8(n)` と明示し、変換時に範囲を検査する。

期待型は変数の型注釈に限らない。関数の引数・返り値、配列や行列の要素、構造体のフィールド、列挙型のペイロードなどにも伝わる。既に幅が決まった数値との算術演算にもリテラルを適合させられる。

~~~monkey
let a: i32 = 1;
a + 2;                  // i32

let xs: Array[u8] = [1, 255];
~~~

ここで注意したいのは、期待型を任意の式に伝播させて演算結果の型を変える仕様ではないことである。次の例は既存の型検査テストに含まれる。

~~~monkey
let a: i32 = 1 + 2;      // i64 の式を i32 へ代入するため拒否
~~~

個々のリテラルの適合と、演算式全体の暗黙変換は別の規則である。この制限は記述の自由度を下げる代わりに、数値の幅がどこで変わったかをコード上で追いやすくする。

## 2. Go・Rust・Javaでは何が異なるのか

### Go：型なし定数から必要な型へ

Goでは数値の型なし定数と、型が確定した定数・変数を区別する。仕様上、数値定数は任意精度の正確な値を表す（実装には最低限必要な精度を定めた制限がある）。そのため、型なし定数だけからなる式を計算し、代入先で初めて型を与えることができる。

~~~go
const Big = 1 << 100
const Small uint8 = (Big - Big) + 42
~~~

一方、`var n = 42` の既定型は `int` であり、別の整数型への代入には変換が必要になる。Goの型なし定数は直接のリテラルより広い概念である。monkey-goにはこのような任意精度の型なし定数式の体系はない。ソースの整数の大きさは最大128bitであり、定数式の演算も確定した数値型の規則に従う。

### Rust：整数リテラルの型推論

Rustの整数リテラルは `42u8` のようにサフィックスで型を指定できる。サフィックスがなければ周囲の制約から整数型を推論し、一意に決められない場合は `i32` が既定型となる。次のコードは仕様に基づく比較例であり、今回は未実行である。

~~~rust
let a: u8 = 42;
let b = 42u8;
let c: u8 = 20 + 22;
~~~

最後の式でも型推論によって演算の型を決定できる点が、直接のリテラル適合を中心とするmonkey-goとの違いである。また、Rustの範囲外リテラルは通常 `overflowing_literals` lint により拒否される（既定で deny）。通常の整数演算のオーバーフロー検査はコンパイル設定にも依存する。

### Java：既に型を持つ定数式を縮小変換する

Javaでは通常の整数リテラルは `int`、`L`（または `l`）付きは `long` である。例えば `byte a = 42;` は、42そのものが `byte` 型として推論された結果ではない。代入文脈における特別な縮小変換である。

~~~java
byte a = 20 + 22;
final int n = 42;
byte b = n;
~~~

JLS §5.2では、`byte`、`short`、`char`、`int` 型の定数式について、値を表現できるなら `byte`、`short`、`char` への縮小変換を認める。これはメソッド呼び出しの引数変換にそのまま適用されるわけではない。通常の整数変数からの縮小にはキャストが必要になる。

Javaの `byte` は符号付き8bitなので、monkey-goの `u8` ではなく `i8` に対応することにも注意したい。

| 観点 | Go | Rust | Java | monkey-go |
|---|---|---|---|---|
| 文脈がない整数 | 型なし定数。型が必要なら通常 int | i32 にフォールバック | int（L付きは long） | i64 |
| 小さい整数型への適合 | 型なし定数の表現可能性 | 整数リテラルの型推論 | 代入文脈での定数式縮小 | リテラルの期待型 |
| `20 + 22` の適合 | 型なし定数式として可能 | 演算にも型制約を反映 | 定数式縮小で可能 | 一般の演算式の幅は変更しない |

Goの機構は型なし定数、Rustは型推論、Javaは変換という異なる方法で、同じように見える代入構文を成立させている。monkey-goはGoの構文の簡潔さに近いが、定数の意味論までGoと同じではない。

## 3. パーサーで値の型を決め切らない

符号付き整数には、負側に一つだけ余分な値がある。例えば i64 の範囲は -2^63 から 2^63-1 である。したがって、ソース上の `-9223372036854775808` を単項マイナスと正の整数リテラルに分けて解析すると、正の大きさだけでは i64 に収まらない。

通常の整数リテラルに加え、monkey-goでは [src/ast/fixed_literal.go](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/src/ast/fixed_literal.go) に `WideIntegerLiteral` を用意している。これは実行時の新しい数値型ではなく、まだ幅が確定していない大きな整数のソース構文を保持するASTノードである。

[src/parser/wide_integer.go](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/src/parser/wide_integer.go) の `parseWideInteger` は、`big.Int` によって正の大きさを読み、128bitを超える場合は受理しない。受理した値は十進文字列として `Magnitude` に保存する。

~~~go
value,ok:=new(big.Int).SetString(digits,base)
if !ok || value.IsInt64() || value.Sign()<0 || value.BitLen()>128 {
    return nil
}
return &ast.WideIntegerLiteral{Token:tok,Magnitude:value.String()}
~~~

Goの `big.Int` を利用しているのは構文解析と範囲検査のためで、monkey-goが任意精度整数を提供しているわけではない。

[src/literalfit/fixed.go](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/src/literalfit/fixed.go) の `literalSource` は単項マイナスを分離し、`IntegerValue` はリテラルから符号付きの整数値を作る。`MaterializeWide` はその結果を期待型で検査する。これにより正の部分を先に狭い型に押し込まず、負の最小値も扱える。

なお、パーサーには従来の先頭ゼロによる8進数解釈を維持する処理がある。`0x`・`0b` などの基数リテラルや桁区切り、ビット演算の拡充は第一稿で参照した [Issue #412](https://github.com/smirror/monkey-go/issues/412) の話題であり、本稿では実装済み機能として扱わない（今回、そのIssueの状態や全字句パターンは再検証していない）。

## 4. 型検査から実行可能なASTへ

期待型を受け取るのは [src/typecheck/numeric_literals.go](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/src/typecheck/numeric_literals.go) の `integerLiteral`、`wideLiteral`、`fixedLiteral` などである。`integerLiteral` は固定幅のリテラル適合を試し、該当しなければ i64 を既定とする（f64 の期待型では正確に表現できるかも検査する）。

実際の固定幅の適合判定は、型検査器だけに実装せず、`literalfit.Fixed` に切り出している。以下は整数幅を検査する部分の抜粋である。

~~~go
if !types.IntegerFitsBig(expected,integer) {
    return nil,fmt.Errorf("integer literal out of range for %s",expected)
}
out.Integer,_=fixedint.FromBig(integer) // checked width above
~~~

`fixedint.Value`（[src/fixedint/value.go](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/src/fixedint/value.go)）は二つの `uint64` と符号を使う値表現である。符号なし N bit なら非負かつ大きさが N bit 以下、符号付きなら通常は大きさが N bit 未満で、負の最小値だけ N bit の2のべき乗を許す。ソース解析時の大きさと実行時の数値表現を分けることが、境界値を正しく扱うために重要になる。

型検査後、[src/typecheck/lower.go](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/src/typecheck/lower.go) のインタプリタ向け lowering は `literalfit.Materialize` を用いて、確定した型と値を実行可能なASTへ反映する。非既定幅の数値リテラルには `ast.FixedLiteral` が用いられる。

~~~go
type FixedLiteral struct {
    SourceLocation
    Token token.Token
    Descriptor *types.Type
    Integer fixedint.Value
    Float float32
}
~~~

ここで型情報を値と一緒に保持するため、[src/evaluator/fixed_literal.go](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/src/evaluator/fixed_literal.go) の `FixedLiteralValue` は実行時にソースの数値文字列を再解析せず、検査済みの値から対応するオブジェクトを作れる。既定の i64/f64 では既存のリテラルノードを利用する経路もある。

型検査済みのASTを別に作るのは、元のソース構文と位置情報を残しながら実行向けの表現に落とすためでもある。`TestFixedLiteralLoweringPreservesSource` は元の単項マイナスのノードが残り、lowering 後には型と値、ソース位置が保存されていることを検査している。

浮動小数点にも同じ分離が効く。整数リテラルを f32/f64 に適合させるには正確な表現を要求する一方、十進小数を f32 に適合させるときはソースの文字列から直接 binary32 へ丸める。f64 を経由する二重丸めを避けるためである。明示変換は別の規則なので、`let a: f32 = 16777217` は拒否されるが、`f32(16777217)` は丸めを許容する。これらは既存テストにある境界である。

## 5. 独立型では、幅だけでなく型の同一性を保存する

数値型を増やした次に必要になるのは、同じ幅を持つが異なる意味を持つ値を区別することである。

~~~monkey
type UserId = i64;
type OrderId = i64;
alias Id = UserId;

let a: UserId = 1;
let b = Id(2);
a + b;                 // UserId(3)
~~~

`alias` は対象の型の同一性を保存する。一方、`type` は新しい独立型（nominal type）を作る。したがって UserId と OrderId は同じ i64 を基底としていても別の型である。

既存の `TestDefinedNumericExecution` では、`a + 1` は UserId(2) になるが、`a + i64(1)` や `a + OrderId(1)` は拒否される。前者の `1` は UserId という期待型に適合できるソース上のリテラルであり、後者はすでに型の決まった値だからである。比較でも異なる独立型を自動的に同一視しない。

[src/typecheck/defined_literals.go](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/src/typecheck/defined_literals.go) の `fitsDefinedLiteral` は、期待型が独立型であることと、そのスカラー基底に適合可能なリテラル構文であることを調べる。これは適合候補を見つける述語であり、それ自体が値の範囲を検査するわけではない。型検査器の `infer` は基底の期待型で推論・検査した後、独立型として扱う。

lowering を担当する [src/typecheck/lower_defined.go](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/src/typecheck/lower_defined.go) の `lowerDefinedLiteral` は、基底のリテラルを具体化したうえで、`ConversionTarget` に独立型の型記述子を持つ `CallExpression` を合成する。独立型が重なっていれば基底から外側に向かって各層を構築する。これはユーザー関数の呼び出しではなく、型検査済みの型名変換を表現する内部ASTである。

実行時の変換は [src/builtin/conversion.go](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/src/builtin/conversion.go) の `ConvertScalar` に集約される。独立型の構築には `convertDefined` と `object.NewDefinedValue` を利用し、取り出すときには直近の基底型と変換先の一致を確認する。異なる独立型への直接変換は許可しない。異なる幅や複数の独立型の層をまたぐには明示的な変換を重ねる。

Goにも独立した定義型があり、型なし定数を文脈で適合させられる。

~~~go
type Count uint8
type OrderId uint8
const A Count = 20
const B = Count(22)
const Total = A + B
const Raw = uint8(Total)
~~~

Goとmonkey-goではこの例の結果は似ている。しかし、Goでは同じ基底型を持つ別の定義型へ明示変換できる（例えば `OrderId(A)`）。monkey-goでは直近の基底を経由する。この違いは、独立型を単なる別名として扱わず、値がどの型の境界を越えるかを明示する設計として理解できる。

Rustでは `struct Count(u8);` のようなnewtypeによって型を分離できる。ただし、基底の算術演算が自動的に提供されるわけではなく、必要なら演算トレイト等を実装する。Javaでもクラスやrecordで値を包めるが、プリミティブ整数の演算やリテラルの代入規則がそのラッパーへ引き継がれるわけではない。

monkey-goは、独立型でも基底の算術を利用しつつ、その演算結果に独立型の同一性を残す。この利便性は、単位や識別子に型を与えやすくする反面、ID同士の加算のように意味上は不要な演算まで許すことがある。独立型だけで任意のドメイン制約を保証できるわけではない。

## 6. const を導入すると、定数評価も独立型を理解する必要がある

リテラルと定数式は同じものではない。コンパイル時に値を求められる式であっても、monkey-goでは型が決まった後に評価する。

~~~monkey
type Count = u8;
const A: Count = 20;
const B = Count(22);
const Total = A + B;
const Raw = u8(Total);
~~~

期待する型と値は、A が Count(20)、B が Count(22)、Total が Count(42)、Raw が u8 の42である。独立型の計算結果を単に整数42として定数表へ保存すると、その後の型検査や実行で Count と u8 を区別できなくなる。

当初は独立型を含む定数を拒否していた。[PR #407](https://github.com/smirror/monkey-go/pull/407)（マージコミット [331769e](https://github.com/smirror/monkey-go/commit/331769e06438cfcd0e5c39e78e71dc8840ea0663)）では、独立スカラー型をコンパイル時定数に対応させた。主な変更は、型検査前後の検証、定数評価時の型付きリテラルの具体化、独立型の構築・取り出しの許可、評価結果のASTへの固定化である。

### 6.1 評価してよい式かを確認する

[src/typecheck/constant.go](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/src/typecheck/constant.go) の `constantDeclaration` が定数宣言の入口となる。処理の順序は次のようになっている。

1. `ValidateConversions` で式の構造と参照先を事前検証する。
2. 型注釈を期待型として `c.expression` に渡し、通常の型検査を行う。
3. 解決した型が具体的な型であることを確かめる。
4. `FoldConversions` で型検査済みの式を再検証し、評価する。
5. 成功時のみ束縛を登録し、評価済みのASTを定数表に保存する。

定数表は識別子の文字列ではなく、名前解決によって得られた束縛のIDを利用する。そのため、シャドーイングがあっても既に確定した定数の参照先を保持できる。

`Count(22)` は構文だけを見ると通常の関数呼び出しにも見える。そこで `constantConversionCandidate` が型名呼び出しの候補を絞り、型検査後の `checkedConstantConversion` が解決済みの変換元または変換先に独立型が含まれるかを確認する。単に関数名が大文字だから許可するのではない。

[src/consteval/validate.go](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/src/consteval/validate.go) は実際に実行されない条件分岐も検査する。ユーザー関数、メソッド、出力等を行う関数をコンパイル時に一般実行する仕組みではない。例えば独立型のコンストラクタと同名の関数で隠蔽した呼び出しや、到達しない分岐の `print` も拒否する。一方、純粋な式として許可された分岐のうち評価するのは選択された分岐だけである。

### 6.2 評価器の演算を再利用する

`materializeConstant` は、通常のloweringと同様に、独立型なら `lowerDefinedLiteral`、それ以外の数値リテラルなら `literalfit.Materialize` を使う。

[src/consteval/fold.go](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/src/consteval/fold.go) の `folder.expression` は型付きの値を作り、`infix` は通常の評価器と同じ演算プリミティブに処理を委譲する。

~~~go
return checkedValue(n, evaluator.ApplyBinary(n.Operator, left, right, n.Span()))
~~~

`ApplyBinary`（[src/evaluator/runtime_operators.go](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/src/evaluator/runtime_operators.go)）はインタプリタの二項演算処理を呼び、位置情報付きの結果を返す。定数用に無制限精度の別の足し算を実装するのではない。例えば u8 の255に1を足せば、実行時にも定数評価時にもオーバーフローとなる。

独立型変換は `folder.scalarConversion` で、型検査済みの変換先と引数数、独立型の境界を確認したうえで、通常の変換と同じ `builtin.ConvertScalar` を利用する。評価器全体に任意の構文を実行させるわけではなく、許可した演算・変換だけを再利用する構成である。

プリミティブ型だけの明示変換、例えば `const a = i64(42)` は現時点でも拒否する。独立型の構築と基底への取り出しを許可したことは、一般の数値変換や任意の関数呼び出しを許可したことを意味しない。

### 6.3 定数を型付きのASTとして保存する

[src/consteval/freeze.go](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/src/consteval/freeze.go) の `freeze` は結果のランタイムオブジェクトを静的解析の永続状態へそのまま保持せず、独立したリテラルツリーに変換する。例えば固定幅の整数は型記述子を持つ `FixedLiteral` として保存し、独立型は `freezeDefined` で基底の値を再帰的に固定化する。

その戻り値は次のような形である（実装の抜粋）。

~~~go
return &ast.CallExpression{
    Token: tok,
    Function: name,
    ConversionTarget: typ,
    Arguments: []ast.Expression{freeze(v.BaseValue(), span)},
}
~~~

Count(42) の概念的な固定化結果は、ConversionTarget が Count で、引数が Descriptor = u8、値 = 42 の FixedLiteral となる。型名の文字列だけでなく解決済みの型記述子を保存することで、数値幅と名目的な型の同一性を同時に残す。

`ConstantInitializer` は保存済みASTをコピーして返し、インタプリタ向けloweringは `const` を評価済みの値を持つ `let` に置き換える。したがって通常の実行時に元の定数式をもう一度計算する必要はない。ただし、独立型や集約値の実行時オブジェクトを構築する処理まで不要になるという意味ではない。

### 6.4 定数評価の範囲は意図的に狭い

定数評価の対象はリテラル、先行する定数、許可された演算・条件式、Array・Tuple・Matrixなどの限られた構文である。現在の仕様は、定数式として許可されるペイロードを持つ集約型の独立ラッパーにも対応している。これは #407 の独立スカラー型への対応より後の拡張である。独立型のVM実行・SMT変換は現行の参照仕様では未対応であり、本稿の実行経路は型検査付きインタプリタを対象にする。

評価には初期化式ごとに4096ノード、深さ128、文字列一つあたり64KiB、評価される文字列の合計1MiBという制限がある。先行定数の展開もノード数に数え、独立String型の連結も文字列予算の対象とする。定数式に処理を移せば無制限に計算できるという設計ではない。

Goのconstは定数値を扱うが、一般の関数呼び出しや配列を定数にすることはできない。Rustのconst contextでは制約付きの `const fn` やループ、キャスト、集約値などを使える。Javaの定数式はプリミティブ型またはStringの値に限定され、一般のメソッド呼び出しやオブジェクト構築は対象外である。Javaの `final` は再代入を禁止しても、それだけでコンパイル時定数になるわけではない。

monkey-goの `const` はGoの型なし定数でもRustの汎用的なCTFEでもなく、型が確定した式を限定的に事前評価する機能である。

## 7. 範囲検査を一つの話にまとめない

以上の仕様から、少なくとも四つの検査の場所を区別する必要がある。

| 場面 | monkey-goの例（各行独立） | 判定 |
|---|---|---|
| リテラル適合 | `let a: u8 = 256` | 型検査で範囲外 |
| 明示変換 | `u8(256)` | 実行時の変換エラー |
| 通常演算 | `let a: u8 = 255; a + 1` | 実行時の整数オーバーフロー |
| 定数式の演算 | `const a: u8 = 255; const b = a + 1` | 型検査段階の定数評価で整数オーバーフロー |
| 独立型の定数式 | `type Id = u8; const a: Id = 255; const b = a + 1` | 独立型の基底幅を保ち、定数評価で整数オーバーフロー |

すべて値の表現可能性に関係するが、同じ診断のタイミングではない。`u8(256)` はリテラル適合ではなく変換操作であり、`const a = u8(256)` は現在の定数式の許容範囲から先に外れる。型検査で適合しない値、型は正しいが演算で表現範囲を超える値、評価対象としてそもそも許されない式を分けることが大切である。

他言語では通常演算と定数演算の関係が異なる。

| 観点 | Go | Rust | Java | monkey-go |
|---|---|---|---|---|
| 型付き定数の整数オーバーフロー | コンパイルエラー | const contextでコンパイルエラー | int/longの通常演算規則で桁あふれ | 型検査段階の診断 |
| 通常の整数加算の桁あふれ | 固定幅の結果（ラップする） | 検査有効ならpanic。明示的なchecked/wrapping演算も提供 | int/longで桁あふれ。byte等は通常intへ昇格 | 実行時診断 |
| 整数の縮小変換 | 非定数では切り詰め、定数では表現可能性検査 | 整数間の as は切り詰め等。TryFromで失敗を扱える | キャストによる切り詰め | 範囲検査付き変換。独立型は直近の基底を経由 |

Goでは上記のCountの例を `const A Count = 255; const Bad = A + 1` と変えるとコンパイルエラーになるが、実行時の `uint8` の255への加算や、整数変数256の `uint8` 変換は0になる。Javaではbyteの127に1を加える式の型はintであり結果は128になる。Javaのint最大値に1を加えると負の最小値となる。

monkey-goでは固定幅整数同士の算術が幅を保持し、整数演算のオーバーフロー・符号なしのアンダーフロー・ゼロ除算を診断する。定数評価もこれを共有する。なお、既存の i64/f64 混合算術規則は例外として残っており、すべての混合数値演算が禁止されるわけではない。プリミティブ数値の比較は幅をまたいでも表現済みの値を正確に比較するが、独立型の比較には名目的な型の制約がある。

## 8. テストで確かめるべき境界

記事で挙げた例の検証状態を区別する。monkey-goについては以下の現行テストコードの入力と期待結果を確認したが、今回テストスイートを実行して合格を再確認したわけではない。

| 対象 | テストコードで確認した内容 |
|---|---|
| 期待型と符号 | `TestFixedNumericInference` / `TestFixedNumericRejections`：u8の255/256/-1、i32最小値、変数や式の幅の暗黙変更拒否 |
| AST lowering | `TestFixedLiteralLoweringPreservesSource`：元の構文、値、型記述子、位置情報 |
| 実行時の範囲検査 | `TestFixedWidthRuntimeValues` / `TestFixedConversions`：加算、減算、最小値の符号反転、縮小変換 |
| 独立型 | `TestDefinedNumericExecution`：リテラル適合、独立型同士の演算、異なる型との演算の拒否 |
| 定数の型 | `TestDefinedConstantTypes` / `TestDefinedConstantRejections`：独立型の演算・取り出し、幅の保持、オーバーフロー、関数呼び出しの拒否 |
| 定数の保存 | `TestFrozenDefinedConstantTreeIsIndependent`：返されたASTを変更しても定数表に影響しない |
| REPL | `TestDefinedConstantsAcrossSubmissions`：Count(42)の保持、失敗した再宣言後の状態、配列の値セマンティクス |

他言語との比較では、今回ローカルにある Go 1.23.2 と Java 21.0.12.1 で次を確認した。

- Go：Big/Smallの例、Countの42とuint8への変換、別の定義型への変換、定数255+1のコンパイルエラー、実行時のuint8加算・縮小変換で0になること。
- Java：20+22のbyteへの代入、final intの縮小、byte127+1が128になること、(byte)256が0になること、int最大値+1が最小値になること、byteへの128・非final intの代入およびbyte引数へのintリテラルの拒否。

**未検証事項（公開前に確認する）**

- monkey-goの本文コード片すべての独立実行およびテストスイートの再実行。特に複数行の掲載用コード、i128/u128の最大・最小境界、型注釈のないリテラル、返り値の期待型、独立型の多段変換は掲載例としての実行を行っていない。
- Rustの掲載例、オーバーフロー検査設定ごとの動作、newtypeの演算例。公式Referenceとの仕様照合のみで、rustcによる検証は未実施。
- Go・Javaも上記の実行項目以外は仕様からの説明であり、表の全セルに対応する実行テストは行っていない。
- サイトのローカルビルド、記事中の全リンクの疎通確認、実装当初の設計議論の履歴調査は未実施。

## おわりに

整数型を増やすことは、実行時オブジェクトの種類を増やすだけでは終わらない。パーサーでは型決定前の大きさを保持し、型検査では期待型による適合を検査し、loweringで幅と独立型の同一性を実行可能な表現に変換する。さらに定数評価でも、その型を失わずに通常の演算と変換を使い、評価結果を型付きASTとして保存する必要がある。

monkey-goの設計は、Goの型なし定数式の柔軟さを全面的に取り込むものではない。むしろ、リテラルの記述を簡潔に保ちながら、型が確定した後には数値の幅と独立型の境界を曖昧にしないことを優先する。定数評価を導入してもその境界を維持することが、#407で追加された仕組みの意味である。

## 参照資料

### 出発点

- [Go言語でつくるインタプリタ](https://www.ohmsha.co.jp/book/9784873118222.html)
- [Monkey公式サイト](https://monkeylang.org/)

### 他言語の仕様比較（設計当時の参照を意味しない）

- [Go公式ブログ: Constants](https://go.dev/blog/constants)
- [Go Language Specification: Constants](https://go.dev/ref/spec#Constants)、[Representability](https://go.dev/ref/spec#Representability)、[Type definitions](https://go.dev/ref/spec#Type_definitions)、[Conversions](https://go.dev/ref/spec#Conversions)、[Integer overflow](https://go.dev/ref/spec#Integer_overflow)
- [The Rust Reference: Literal expressions](https://doc.rust-lang.org/reference/expressions/literal-expr.html)、[Operator expressions](https://doc.rust-lang.org/reference/expressions/operator-expr.html)、[Constant evaluation](https://doc.rust-lang.org/reference/const_eval.html)
- [The Rust Programming Language: Advanced Types](https://doc.rust-lang.org/book/ch20-03-advanced-types.html)
- Java Language Specification, Java SE 25: [§3.10.1 Integer Literals](https://docs.oracle.com/javase/specs/jls/se25/html/jls-3.html#jls-3.10.1)、[§5.2 Assignment Contexts](https://docs.oracle.com/javase/specs/jls/se25/html/jls-5.html#jls-5.2)、[§5.3 Invocation Contexts](https://docs.oracle.com/javase/specs/jls/se25/html/jls-5.html#jls-5.3)、[§5.6 Numeric Contexts](https://docs.oracle.com/javase/specs/jls/se25/html/jls-5.html#jls-5.6)、[§15.29 Constant Expressions](https://docs.oracle.com/javase/specs/jls/se25/html/jls-15.html#jls-15.29)

### monkey-goの仕様・実装・テスト

参照先はすべて本文冒頭のコミットに固定している。#407の変更点自体は同PRの差分を参照。

- [docs/reference/fixed-numeric.md](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/docs/reference/fixed-numeric.md)、[docs/reference/type-declarations.md](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/docs/reference/type-declarations.md)、[docs/reference/constants.md](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/docs/reference/constants.md)
- [src/typecheck/fixed_numeric_test.go](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/src/typecheck/fixed_numeric_test.go)、[src/engine/typed_fixed_numeric_test.go](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/src/engine/typed_fixed_numeric_test.go)
- [src/engine/defined_numeric_test.go](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/src/engine/defined_numeric_test.go)、[src/typecheck/defined_constant_test.go](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/src/typecheck/defined_constant_test.go)、[src/engine/defined_constant_test.go](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/src/engine/defined_constant_test.go)
