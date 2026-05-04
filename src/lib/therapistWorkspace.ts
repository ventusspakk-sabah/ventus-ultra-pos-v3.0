function orderBelongsToTherapist(order: any, therapistId?: string) {
  if (!therapistId) return false;
  return (order.items || []).some((item: any) =>
    (item.assignedStaff || []).some((assigned: any) => assigned.staffId === therapistId)
  );
}

export function getTherapistAssignedRoom(rooms: any[], orderHistory: any[], currentUser: { id?: string } | null | undefined) {
  if (!currentUser?.id) return null;
  return (
    rooms.find((room: any) => {
      if (!room.currentOrderId) return false;
      const order = orderHistory.find((o: any) => o.id === room.currentOrderId);
      return orderBelongsToTherapist(order, currentUser.id);
    }) || null
  );
}

export function getTherapistServiceQueue(orderHistory: any[], currentUser: { id?: string } | null | undefined) {
  if (!currentUser?.id) return [];
  const priority: Record<string, number> = {
    pending_room: 0,
    assigned: 1,
    in_progress: 2,
    completed: 3,
    paid: 4,
    voided: 5
  };

  return orderHistory
    .filter((order: any) => orderBelongsToTherapist(order, currentUser.id))
    .filter((order: any) => ['pending_room', 'assigned', 'in_progress'].includes(order.status))
    .sort((a: any, b: any) => {
      const pa = priority[a.status] ?? 99;
      const pb = priority[b.status] ?? 99;
      if (pa !== pb) return pa - pb;
      return new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime();
    });
}

