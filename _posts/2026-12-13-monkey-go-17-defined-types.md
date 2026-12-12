---
published: false
category: programming
---
# 型の別名と新しい型を区別する ― aliasとtype

> シリーズ：『Go言語でつくるインタプリタ』のその先へ（型システム編）

整数でUserIdとOrderIdを表現する場合、どちらも同じi64であるため、誤って違うIDを渡しても型では検出できない。ここで名前を付ける操作には、長い型に別名を付けることと、新しい型の同一性を作ることの二種類がある。

~~~text
alias Integer = i64;
type UserId = i64;
type OrderId = i64;
let a: UserId = 1;
let b = UserId(2);
a + b; // UserId(3)
i64(a); // 1
~~~

aliasは透過的であり、元の型と同一である。typeは独立したnominal identityを作る。UserIdとOrderIdの混合演算やi64への暗黙代入は拒否される。リテラルが文脈に適合する場合と、既に型を持つ値の変換は区別する。

## 同一性の範囲を決める

新しい型の名前だけを型検査に保持すると、HashMapのキーや実行時の比較で同じ整数に戻ってしまうかもしれない。Monkeyは整数などのhashableな独立型について、元の値とnominal identityの両方を区別する。型の名前が同じかどうかではなく、どの宣言がその型を作ったかが重要になる。

また、元の型が持つ演算のうちどれを引き継ぐかを決める必要がある。現行仕様では同一の独立数値型同士の基本演算がその型を返す一方、元の型のユーザー定義メソッドを暗黙に継承しない。複合型や関数型を基底にした場合も透明なサブタイプにはならず、必要なときに明示的に元へ戻す。

## 型エイリアスはなぜ別に必要か

Goの型エイリアスはリファクタリング時に型同一性を維持できる仕組みであり、定義型とは違う。Monkeyでもライブラリ間で長い型を再利用することと、誤った値の混在を防ぐことを同一視しない。以前のtypeによる別名宣言をaliasへ移す互換性上の判断も、この区別によって必要になる。

ジェネリックaliasは未対応のため [#414](https://github.com/smirror/monkey-go/issues/414) で扱う。独立型のVM/SMTへの対応は [#365](https://github.com/smirror/monkey-go/issues/365) の残課題である。独立型の存在だけでメモリ表現がアンボックス化されたという意味にはならない。

## 参照資料

- [Go: What's in an (Alias) Name?](https://go.dev/blog/alias-names)
- [Monkeyの型宣言仕様](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/docs/reference/type-declarations.md)
- [固定幅数値型](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/docs/reference/fixed-numeric.md)
- [Issue #365](https://github.com/smirror/monkey-go/issues/365)

※ 現行仕様と実装を基にした下書き。比較資料は今回の調査に基づく。コードの実行確認と設計当時のPR/Issue履歴の確認は公開前に行う。
