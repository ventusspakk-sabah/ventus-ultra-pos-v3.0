export function buildShiftConsole(snapshot: any) {
  const currentShift = snapshot.currentShift || null;
  const orderHistory = snapshot.orderHistory || [];
  const expectedCash = Number(currentShift?.initialCash || 0) + Number(currentShift?.cashSales || 0);
  const actualCash = Number(currentShift?.actualCash || 0);
  const cashDiff = actualCash - expectedCash;
  const blockers = orderHistory.filter((order: any) =>
    ['pending_room', 'in_progress', 'completed'].includes(order.status)
  );

  return {
    expectedCash,
    actualCash,
    cashDiff,
    currentShift,
    blockers,
    blockerCount: blockers.length
  };
}
