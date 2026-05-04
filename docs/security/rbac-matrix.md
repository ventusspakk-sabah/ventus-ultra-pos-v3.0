# RBAC 權限矩陣

## 權限點
- `sales.checkout`
- `sales.refund`
- `sales.discount`
- `shift.open`
- `shift.close`
- `inventory.adjust`
- `inventory.purchase`
- `inventory.count`
- `commission.batch_pay`
- `withdrawal.overdraw`
- `withdrawal.process`
- `payments.manage`
- `hardware.print`
- `audit.view`

## 角色
- Owner：全部
- Admin：全部
- Manager：全部
- Cashier：`sales.checkout`、`shift.open`、`hardware.print`
- Therapist：無敏感權限

