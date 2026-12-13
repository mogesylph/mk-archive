# mk-archive

柚羽まくらさんの歌枠配信を記録する非公式ファンサイトです。ホームでは最新4配信と全期間の集計を表示します。「さらに表示」で8配信ずつ追加できます。

## 曲と配信を探す

- [曲を探す](http://localhost:8080/#search) では、曲名・アーティスト名・配信タイトルの一部を入力し、アーティストと配信年を組み合わせて検索できます。1歌唱を1件として50件ずつ表示します。配信日の新しい順・古い順、曲名順、アーティスト順を選べます。
- [歌枠一覧](http://localhost:8080/#streams) では、配信年を選び、日付の新しい順に24配信ずつ表示できます。同日の配信は入力順です。
- ホームや一覧のカード、検索結果の配信タイトルから[セットリストの例](http://localhost:8080/#setlist/BfftC3jWX5w)のような配信詳細を開けます。時刻ボタンは曲の開始位置、配信全体のリンクは動画の先頭をYouTubeの新しいタブで開きます。
- セットリストのURLは共有できます。ブラウザの「戻る」で検索条件やページを維持したまま元の一覧に戻れます。検索条件は再読み込みでリセットされます。

## ランキングと統計

[集計データ](http://localhost:8080/#numbers) で配信年を選択すると、サマリー、曲・アーティストのランキング、歌唱回数の推移がまとめて切り替わります。[2026年の例](http://localhost:8080/#numbers/2026) のように対象年を含むURLを共有できます。全期間では年別、年指定では1月〜12月の月別で表示します。

- 1歌唱を1回と数えます。曲の識別には曲名とアーティスト名の両方を使います。同数は同順位で、次の順位は同数の件数分進みます。
- 上位10件の下の「さらに表示」で20件ずつ追加できます。曲またはアーティストを選ぶと、対象期間の歌唱履歴からセットリストやYouTubeの該当時刻を開けます。
- 集計はブラウザ内の `docs/js/ranking.js`、表示は `docs/js/statistics-view.js` とCSSが担当します。`npm test` で `test/ranking.test.js` も実行します。

## セットアップと表示

Node.js 20.0以降（動作確認は22.14）、npm、ローカル表示用のPython 3.8以降を用意し、リポジトリ直下で実行します。

```sh
npm ci
npm run build:data
npm test
npm start
```

[ローカルのトップページ](http://127.0.0.1:8080/) を開きます。終了は Ctrl+C です。ES Modules と JSON の読み込みには HTTP が必要です。サムネイル取得にはインターネット接続を使い、取得できない場合は車窓の画像を表示します。

## データ更新

1. スプレッドシートから UTF-8（BOM可）で書き出し、標準入力ファイル `source/songs.tsv` を更新します。
2. `npm run build:data` で `docs/data/songs.json` を再生成します。別ファイルの場合は `npm run build:data -- source/songs.csv` のように指定します。出力先は共通です。
3. エラーがあれば表示された入力行を確認します。変換失敗時は既存のJSONを保持します。生成物は手で編集せず、元データの修正後に再変換してください。
4. `npm test` とローカル表示で日付・曲数・リンクを確認します。サーバー起動中は再変換後にブラウザを再読み込みします。

`npm run build:data` は `docs/data/songs.json` をUTF-8のミニファイ済みJSON配列として出力します。インデント・区切り用の空白・末尾の改行は付けません。日本語や曲名に含まれる空白、セル内の改行など、文字列の値は保持します。

拡張子が `.tsv` ならタブ、`.csv` ならカンマで区切ります。区切り文字や改行を含むセルはダブルクォートで囲み、セル内のダブルクォートは2個重ねます。空行は無視します。

ヘッダーなしの場合は次の順で8列が必要です。ヘッダーを付ける場合は各項目を1回ずつ指定し、列を並べ替えられます。列名の前後空白と英字の大小は区別しません。

| 順 | 列名 | 別名 |
|---|---|---|
| 1 | 配信日 | 日付、date |
| 2 | 配信タイトル | タイトル、streamTitle |
| 3 | YouTube URL | YouTubeURL、動画URL、url |
| 4 | 曲順 | trackNo |
| 5 | 開始時刻 | 開始時間、start |
| 6 | 終了時刻 | 終了時間、end |
| 7 | 曲名 | song |
| 8 | アーティスト名 | アーティスト、artist |

日付は `2026/08/24` または `2026-08-24`、時刻は `H:MM:SS` または `MM:SS` で記入します。開始時刻の空欄は整数の `0`、終了時刻の空欄は `null` として保存します。開始時刻が0秒の曲は、明示的に0秒を入力した場合も含め、再生リンクの位置に `----` と表示します。曲は検索やランキングの対象に含めます。曲順は動画内で重複しない正の整数です。YouTubeの watch、youtu.be、live、embed、shorts 形式に対応します。詳細は [機能仕様書](specification/SPEC.md) を参照してください。

## データ最終更新日の表示

`npm run build:data` が公開用の `docs/data/songs.json` を生成した日時を、同じディレクトリの `metadata.json` に `generatedAt` として記録します。値はUTCのISO 8601形式（例 `2026-12-13T06:45:00.994Z`）です。元のCSV・TSVが同じでも、再生成すると更新されます。入力の検証に失敗した場合は両ファイルとも更新されません。

全画面共通のフッターでは、この日時を日本時間（`Asia/Tokyo`）に変換し、「データ最終更新：2026.12.13」の形式で表示します。日時が取得できない場合や不正な場合は表示を省略します。公開時は `songs.json` と `metadata.json` を一緒に更新してください。

## ファイル構成と公開

- `scripts/convert-csv.js` が変換を担当します。開発依存の csv-parse は変換とテストでのみ使用します。
- `test/convert.test.js` で入力検証、出力保護、配信集計をテストします。`test/search.test.js` で検索、ページ分割、セットリスト、再生URLを検証します。
- `docs/index.html`、`docs/css/style.css`、`docs/js/` が画面を構成します。背景は `docs/images/train.jpg` の差し替えで変更できます。
- 公開時は生成済みJSONを含む `docs/` を用意し、公開の承認後に GitHub Pages の Settings → Pages で「Deploy from a branch」、`main`、`/docs` を指定します。公開先ではビルドやバックエンドは不要です。

## 検索エンジンと共有カード

正規URLは [https://mogesylph.github.io/mk-archive/](https://mogesylph.github.io/mk-archive/) です。画面切り替えに使う `#search` や `#setlist/…` は同じHTML内の表示状態なので、`docs/sitemap.xml` にはトップページだけを登録しています。曲や配信を追加するたびにサイトマップを更新する必要はありません。

OGPとXの共有カードには `docs/images/train.jpg` を使います。画像を差し替えたら、`docs/index.html` の画像URL・種類・寸法・代替テキストも確認してください。公開先を移す場合はcanonical、OGP、X、JSON-LD、サイトマップの絶対URLをまとめて更新します。

Googleが参照する [robots.txtの配置場所](https://developers.google.com/crawling/docs/robots-txt/robots-txt-spec?hl=ja) はホスト直下の `https://mogesylph.github.io/robots.txt` です。このプロジェクトの `docs/` は `/mk-archive/` に公開されるため、ここには配置しません。

### Google Search Consoleへの登録

1. 公開後、トップページと [sitemap.xml](https://mogesylph.github.io/mk-archive/sitemap.xml) がログインなしで開けることを確認します。
2. [Google Search Console](https://search.google.com/search-console/) で「プロパティを追加」を開き、「URL プレフィックス」に `https://mogesylph.github.io/mk-archive/` を入力します。
3. [所有権の確認](https://support.google.com/webmasters/answer/9008080?hl=ja) で「HTML タグ」を選び、発行された確認用metaタグを `docs/index.html` の `<head>` 内に貼り付けます。GitHub Pagesに反映されたら「確認」を押し、確認後もタグを残します。すでに確認済みなら省略できます。
4. 「サイトマップ」でプロパティURLに続く欄に `sitemap.xml` を入力し、送信先が上記の公開URLと一致することを確認して送信します。[サイトマップ レポート](https://support.google.com/webmasters/answer/7451001?hl=ja) で読み込み結果を確認します。
5. 「URL 検査」で正規URLを検査し、必要に応じて「公開 URL をテスト」「インデックス登録をリクエスト」を使います。送信してもインデックス登録や検索順位は保証されません。
