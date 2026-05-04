export function buildHeadcountDisplay(items: any[]) {
  const totalMale = items.reduce((sum, item) => sum + Number(item.paxM || item.male_count || 0), 0);
  const totalFemale = items.reduce((sum, item) => sum + Number(item.paxF || item.female_count || 0), 0);
  const totalGuests = totalMale + totalFemale;
  const expectedGuests = items.reduce(
    (sum, item) => sum + Number((item.isHeadcount || item.count_as_head || item.type === 'service') ? (item.qty || item.quantity || 0) : 0),
    0
  );
  const shortfall = Math.max(0, expectedGuests - totalGuests);
  const status = expectedGuests === totalGuests ? 'matched' : 'mismatch';
  const badgeText = status === 'matched'
    ? `男女人頭已匹配 ${totalGuests}/${expectedGuests}`
    : `男女人頭未完成，少 ${shortfall} 位`;

  return {
    totalMale,
    totalFemale,
    totalGuests,
    expectedGuests,
    shortfall,
    status,
    badgeText
  };
}
