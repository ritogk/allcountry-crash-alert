# オルカン暴落アラート

オルカン（eMAXIS Slim 全世界株式 / MSCI ACWI連動）の価格が直近45日間の最高値から **8%以上** 下落した際に、LINEへプッシュ通知するシステム。

## アーキテクチャ

```
EventBridge (平日 19:00 JST)
  → Lambda (Node.js 20, ARM64)
      ├─ Yahoo Finance API で ACWI 45日分の終値を取得
      ├─ 最高値からの下落率を計算
      └─ 8%以上なら LINE Messaging API でプッシュ通知
```

- **月額コスト: $0**（全サービスが無料枠内）
- DynamoDB等のデータストアなし。毎回Yahoo Financeから取得するシンプル設計

## セットアップ

### 前提条件

- Node.js 20+
- AWS CLI（設定済み）
- AWS CDK CLI (`npm install -g aws-cdk`)

### 1. LINE Messaging API の準備

1. [LINE Developers Console](https://developers.line.biz/console/) でプロバイダー作成
2. Messaging API チャンネルを作成
3. 「Messaging API設定」タブで長期チャンネルアクセストークンを発行
4. 「チャンネル基本設定」タブでユーザーID（`U` + 32文字）をコピー
5. QRコードをスマホのLINEでスキャンしてボットを友だち追加
6. [LINE Official Account Manager](https://manager.line.biz/) で応答メッセージ・あいさつメッセージをオフ

### 2. インストール

```bash
npm install
```

### 3. 環境変数の設定

```bash
cp .env.example .env
```

`.env` を編集して LINE の認証情報を記入:

```
LINE_CHANNEL_ACCESS_TOKEN=発行したトークン
LINE_USER_ID=Uから始まるユーザーID
```

### 4. ローカルテスト

```bash
# 価格取得のみ
npx tsx scripts/test-local.ts

# LINE通知テスト付き
npx tsx scripts/test-local.ts --send
```

### 5. デプロイ

```bash
# SSM にLINE認証情報を登録
./scripts/setup-ssm.sh

# CDK デプロイ（初回は bootstrap も実行）
cdk bootstrap
cdk deploy
```

### 6. 手動実行で動作確認

```bash
aws lambda invoke --function-name <FunctionName出力値> response.json
```

## プロジェクト構成

```
├── bin/app.ts                 # CDK エントリポイント
├── lib/crash-alert-stack.ts   # CDK スタック定義
├── lambda/
│   ├── check-price.ts         # Lambda ハンドラ
│   ├── price-fetcher.ts       # Yahoo Finance データ取得
│   └── line-client.ts         # LINE Messaging API 送信
├── scripts/
│   ├── test-local.ts          # ローカル動作確認
│   └── setup-ssm.sh           # SSM パラメータ登録
└── .env.example               # 環境変数テンプレート
```
