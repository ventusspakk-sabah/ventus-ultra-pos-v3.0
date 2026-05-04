export function isOverdraw(balance: number, amount: number): boolean {
  const b = Number(balance) || 0;
  const a = Number(amount) || 0;
  return a > b;
}

