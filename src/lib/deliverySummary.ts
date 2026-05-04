export function getDeliveryReadinessLabel(state: 'ready' | 'polish') {
  return state === 'ready' ? '可交付' : '收尾中';
}

export function getDeliveryMaturityLabel(progress: number) {
  return progress >= 99 ? '接近正式交付' : '持續完善中';
}
