#!/bin/bash
set -euo pipefail

echo "=== オルカン暴落アラート - SSM パラメータ設定 ==="
echo ""

read -rp "LINE Channel Access Token: " TOKEN
read -rp "LINE User ID (Uから始まる33文字): " USER_ID

aws ssm put-parameter \
  --name "/crash-alert/line-channel-access-token" \
  --type SecureString \
  --value "$TOKEN" \
  --overwrite

aws ssm put-parameter \
  --name "/crash-alert/line-user-id" \
  --type SecureString \
  --value "$USER_ID" \
  --overwrite

echo ""
echo "SSM parameters stored successfully."
