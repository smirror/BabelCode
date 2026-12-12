---
published: false
category: programming
---
# ジェネリック関数をどう実行するか ― Interpreterの型特殊化

> シリーズ：『Go言語でつくるインタプリタ』のその先へ（処理系編）

ジェネリック関数を型検査できるようになっても、それをどう実行するかは決まっていない。型を消去して共通の本体を動かす、制約を満たす操作を辞書として渡す、型ごとに本体を特殊化するなど、実行表現には選択肢がある。

~~~text
struct Box[T] { value: T }
fn wrap[T](x: T) -> Box[T] { new Box[T] { value: x } }
wrap(42).value; // 42
wrap("text").value; // text
~~~

型引数Tは呼び出しの型検査で確定する。特に空配列やpayloadを持たないEnum variantでは、実行時の値を調べるだけでは型を推論できない場合がある。そのため実行器へ具体化に必要な型情報を渡す。

## 型検査済みのシグネチャから本体を具体化する

現行Interpreterはチェックされたcallable signatureとテンプレートの型変数から対応する具体型を求め、ASTを具体化する。元のクロージャを作り直すのではなく、元の捕捉Cellを共有する実行本体としてキャッシュする。型置換後のシグネチャが検査済みシグネチャと一致することを確認する必要もある。

| 実行方式の候補 | 主な性質 |
| --- | --- |
| 型消去 | 本体を共有しやすい。必要なruntime型情報を別途考える |
| 辞書渡し | 制約に対応する操作を値として渡す |
| 特殊化 | 具体型を利用しやすい。生成と保持のコストが生じる |

これは選択肢の比較であり、型消去なら常に遅い、単相化なら常に速いという意味ではない。現行のMonkeyはboxed ASTの特殊化であり、ネイティブコード生成や全値のアンボックス化まで実装済みではない。

## キャッシュと再帰

同じクロージャと同じ具体シグネチャなら本体を再利用できる。別のクロージャでは捕捉環境が異なり得るため、型だけでキャッシュを共有する設計には注意が必要になる。現行のキャッシュはsession内でclosureごとに保持され、特殊化数に上限がある。同じ型での再帰は再利用できるが、再帰呼び出しで型引数を変化させる多相再帰はサポートしない。

検証では明示/推論された型引数、module、higher-rank、同一特殊化の再帰、異なる捕捉値を持つ関数を比較する。性能評価では初回具体化、キャッシュヒット、異なる特殊化を多数作る場合を分ける。VMでの特殊化とSMT対応は後続課題である。

## 参照資料

- [MonkeyのChecked specialization](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/docs/reference/explicit-generics.md#checked-specialization)
- [評価器の特殊化](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/src/evaluator/specialization.go)
- [型の特殊化](https://github.com/smirror/monkey-go/blob/ba32d72bc7c682f5d355b73547acae279cac489c/src/types/specialization.go)
- [Issue #367](https://github.com/smirror/monkey-go/issues/367)

※ 現行仕様と実装を基にした下書き。比較資料は今回の調査に基づく。コードの実行確認と設計当時のPR/Issue履歴の確認は公開前に行う。
