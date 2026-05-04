export function filterOrderHistoryByRole(orderHistory: any[], currentUser: { id?: string; role?: string } | null | undefined) {
  if (!currentUser?.role) return orderHistory;
  if (currentUser.role !== 'Therapist') return orderHistory;

  return orderHistory.filter((order: any) =>
    (order.items || []).some((item: any) =>
      (item.assignedStaff || []).some((assigned: any) => assigned.staffId === currentUser.id)
    )
  );
}

export function filterCommissionStaffByRole(staff: any[], currentUser: { id?: string; role?: string } | null | undefined) {
  if (!currentUser?.role) return staff;
  if (currentUser.role !== 'Therapist') return staff;
  return staff.filter((member: any) => member.id === currentUser.id);
}

