# Payment Security Overlay Modal Polish Design

## 1. 背景

目前系统已有多种高风险弹层与覆盖层：

- Payment
- PIN 授权
- Shift 开关班
- Saved Orders
- Room Assignment
- Staff Selection

这些流程已可用，但还存在：

- 文案风格不统一
- 风险动作提示不一致
- 空状态和错误状态不一致
- 手机端操作语义不够统一

## 2. 目标

- 统一支付、PIN、挂单、分房、班次弹层的操作语言
- 强化高风险提示
- 统一空状态
- 让成功 / 失败 / 待处理反馈更清楚

## 3. 非目标

- 不重写支付逻辑
- 不改班次计算规则
- 不改房间分配算法

## 4. 范围

1. `PaymentModal`
2. `SecurityPinModal`
3. `Overlays.tsx` 中主要 overlay

## 5. 方向

- 支付页：更清楚的支付金额、支付记录、客数异常提示
- PIN 页：更清楚的授权原因与错误反馈
- 挂单 / 分房 / 结班：更清楚的空状态、差异、完成条件
- 全部关键按钮用更直接中文操作文案

## 6. 验证

- `npm run lint`
- `npm run build`

## 7. 完成定义

- 高风险弹层文案更统一
- 空状态更清楚
- 支付 / PIN / Shift / Saved / Room Assignment 更像同一套系统
