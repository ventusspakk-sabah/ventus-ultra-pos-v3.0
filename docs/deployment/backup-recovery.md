# 備份與恢復

## SQLite
- 定期備份 `pos.db`
- 建議保留 WAL 模式
- 備份前確保服務停止或使用一致性快照

## 恢復
1. 停止服務
2. 替換 `pos.db`
3. 啟動服務
4. 驗證 receipts / refunds / shifts / inventory 數據

## 升級
- 升級前先備份
- migration 完成後跑 smoke test：
  - receipts list
  - refund
  - inventory movements
  - sales summary

