# Web Study Notes AI 完全版

HTML / CSS / JavaScriptだけで動く、完全無料の学習メモ管理アプリです。

## できること

- 雑にコピペした学習メモを保存
- 大カテゴリー / 小カテゴリー自動分類
- Web制作 / GitHub / Webpack / エラー解析 / VSCode / 未分類
- ドラッグでカテゴリー移動
- 修正ボタンからタイトル・本文・カテゴリ・タグ編集
- 削除 / 複製 / お気に入り
- Command + Z / Ctrl + Z で巻き戻し
- Command + Shift + Z / Ctrl + Y でやり直し
- 検索・カテゴリ絞り込み
- コード・URL自動抽出
- JSONバックアップ / 復元
- OllamaローカルLLM連携

## 使い方

1. `index.html` をブラウザで開く
2. 入力欄に学習メモを貼る
3. 「自動整理して保存」を押す

## Ollama連携

Ollamaを使う場合のみAI整理が使えます。

### 例

```bash
ollama pull deepseek-coder:6.7b
ollama serve
```

アプリ側で URL を `http://localhost:11434` にして、接続確認を押してください。

## GitHub Pagesで使う場合

このフォルダの中身をリポジトリに入れて、GitHub Pagesを有効化してください。

注意：GitHub Pages上からローカルOllamaへ接続できない場合があります。その場合は `index.html` をローカルで開いて使ってください。
