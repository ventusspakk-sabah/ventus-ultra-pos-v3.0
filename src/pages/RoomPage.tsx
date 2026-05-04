import { useEffect, useMemo, useState } from 'react';
import { usePos } from '../context/PosContext';
import { RoomGrid } from '../modules/Views';
import { getTherapistAssignedRoom, getTherapistServiceQueue } from '../lib/therapistWorkspace';
import { filterOrdersByStore } from '../lib/storeScope';
import { filterRowsByStore } from '../lib/storeFacilityScope';
import { createRoomForStore } from '../lib/roomConfig';
import { buildRoomMonitoringBoard } from '../lib/roomMonitoring';
import {
  createLayoutElement,
  ensureRoomLayoutDefaults,
  filterLayoutElementsByStore,
  LAYOUT_ELEMENT_TYPES,
  ROOM_CATEGORY_OPTIONS,
  ROOM_COLOR_OPTIONS,
  ROOM_SHAPE_OPTIONS
} from '../lib/roomLayout';
import { canAssignOrderToRoom, canDeleteRoom } from '../lib/roomLifecycle';
import { getEmptyStateCopy } from '../lib/uiCopy';
import KpiCard from '../components/v3/KpiCard';
import WorkspacePanel from '../components/v3/WorkspacePanel';
import { buildRoomWorkbench } from '../lib/v3/roomWorkbench';

const ROOM_COLOR_STYLES: Record<string, { block: string; badge: string; ring: string }> = {
  violet: {
    block: 'bg-violet-100 border-violet-300 text-violet-700',
    badge: 'bg-violet-50 text-violet-600',
    ring: 'border-violet-300 bg-violet-100 text-violet-700'
  },
  amber: {
    block: 'bg-amber-100 border-amber-300 text-amber-700',
    badge: 'bg-amber-50 text-amber-600',
    ring: 'border-amber-300 bg-amber-100 text-amber-700'
  },
  emerald: {
    block: 'bg-emerald-100 border-emerald-300 text-emerald-700',
    badge: 'bg-emerald-50 text-emerald-600',
    ring: 'border-emerald-300 bg-emerald-100 text-emerald-700'
  },
  sky: {
    block: 'bg-sky-100 border-sky-300 text-sky-700',
    badge: 'bg-sky-50 text-sky-600',
    ring: 'border-sky-300 bg-sky-100 text-sky-700'
  },
  rose: {
    block: 'bg-rose-100 border-rose-300 text-rose-700',
    badge: 'bg-rose-50 text-rose-600',
    ring: 'border-rose-300 bg-rose-100 text-rose-700'
  },
  slate: {
    block: 'bg-slate-200 border-slate-300 text-slate-700',
    badge: 'bg-slate-100 text-slate-600',
    ring: 'border-slate-300 bg-slate-100 text-slate-700'
  }
};

const ROOM_SHAPE_STYLES: Record<string, string> = {
  rounded: 'rounded-[1.75rem]',
  square: 'rounded-lg',
  pill: 'rounded-full'
};

const LAYOUT_ELEMENT_LABELS: Record<(typeof LAYOUT_ELEMENT_TYPES)[number], string> = {
  BED: '新增床',
  SOFA: '新增沙發',
  COUNTER: '新增柜台'
};

const clampPosition = (value: number) => Math.max(0, Math.min(560, Number(value || 0)));

export default function RoomPage() {
  const {
    rooms,
    setRooms,
    staff,
    layoutElements,
    setLayoutElements,
    orderHistory,
    currentUser,
    currentStore,
    setOverlay,
    setPayState,
    setPendingOrderForAssign,
    pendingOrderForAssign,
    updateOrderStatus
  } = usePos() as any;
  const [roomMode, setRoomMode] = useState<'MONITOR' | 'LAYOUT'>('MONITOR');
  const [selectedLayoutRoomId, setSelectedLayoutRoomId] = useState<string | null>(null);
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);

  const scopedOrderHistory = filterOrdersByStore(orderHistory, currentStore);
  const scopedRooms = filterRowsByStore(rooms, currentStore);
  const layoutRooms = scopedRooms.map((room: any) => ensureRoomLayoutDefaults(room));
  const scopedLayoutElements = filterLayoutElementsByStore(layoutElements, currentStore);
  const selectedLayoutRoom = layoutRooms.find((room: any) => room.id === selectedLayoutRoomId) || null;
  const selectedLayoutElement = scopedLayoutElements.find((element: any) => element.id === selectedElementId) || null;
  const therapistRoom = getTherapistAssignedRoom(scopedRooms, scopedOrderHistory, currentUser);
  const therapistQueue = getTherapistServiceQueue(scopedOrderHistory, currentUser);
  const canManageRooms = currentUser?.role === 'Owner' || currentUser?.role === 'Admin' || currentUser?.role === 'Manager';
  const roomBoard = buildRoomMonitoringBoard(scopedRooms, scopedOrderHistory, currentStore);
  const scopedStaff = filterRowsByStore(staff, currentStore);
  const roomWorkbench = useMemo(
    () => buildRoomWorkbench({ roomBoard, staff: scopedStaff }),
    [roomBoard, scopedStaff]
  );
  const sectionEmptyStateClass = 'rounded-[1.5rem] border border-dashed border-slate-200 bg-slate-50 p-5 text-xs text-slate-400';
  const compactEmptyStateClass = 'text-[10px] font-black text-slate-300 uppercase tracking-widest';
  const overviewCards = [
    { label: '可用房', value: roomBoard.overview.vacant, tone: 'text-emerald-600', surface: 'bg-emerald-50' },
    { label: '使用中', value: roomBoard.overview.occupied, tone: 'text-slate-900', surface: 'bg-slate-100' },
    { label: '清潔中', value: roomBoard.overview.cleaning, tone: 'text-amber-600', surface: 'bg-amber-50' },
    { label: '候位單', value: roomBoard.overview.pending, tone: 'text-violet-600', surface: 'bg-violet-50' }
  ];

  useEffect(() => {
    if (selectedLayoutRoomId && !layoutRooms.some((room: any) => room.id === selectedLayoutRoomId)) {
      setSelectedLayoutRoomId(null);
    }
    if (selectedElementId && !scopedLayoutElements.some((element: any) => element.id === selectedElementId)) {
      setSelectedElementId(null);
    }
  }, [layoutRooms, scopedLayoutElements, selectedLayoutRoomId, selectedElementId]);

  const addLayoutRoom = () => {
    if (!currentStore?.id || !canManageRooms) return;
    const index = layoutRooms.length;
    const newRoom = ensureRoomLayoutDefaults(createRoomForStore(currentStore.id, `Room ${String(index + 1).padStart(2, '0')}`));
    const placedRoom = {
      ...newRoom,
      layoutX: 40 + (index % 3) * 180,
      layoutY: 40 + Math.floor(index / 3) * 140
    };

    setRooms((prev: any[]) => [...prev, placedRoom]);
    setSelectedElementId(null);
    setSelectedLayoutRoomId(placedRoom.id);
  };

  const addFurnitureElement = (type: (typeof LAYOUT_ELEMENT_TYPES)[number]) => {
    if (!currentStore?.id || !canManageRooms) return;
    const index = scopedLayoutElements.length;
    const nextElement = {
      ...createLayoutElement(currentStore.id, type),
      x: 80 + (index % 4) * 120,
      y: 80 + Math.floor(index / 4) * 90
    };

    setLayoutElements((prev: any[]) => [...prev, nextElement]);
    setSelectedLayoutRoomId(null);
    setSelectedElementId(nextElement.id);
  };

  const updateSelectedRoom = (patch: Record<string, any>) => {
    if (!selectedLayoutRoomId || !canManageRooms) return;
    setRooms((prev: any[]) =>
      prev.map((room: any) =>
        room.id === selectedLayoutRoomId ? ensureRoomLayoutDefaults({ ...room, ...patch }) : room
      )
    );
  };

  const updateSelectedElement = (patch: Record<string, any>) => {
    if (!selectedElementId || !canManageRooms) return;
    setLayoutElements((prev: any[]) =>
      prev.map((element: any) => (element.id === selectedElementId ? { ...element, ...patch } : element))
    );
  };

  const moveSelection = (axis: 'x' | 'y', delta: number) => {
    if (selectedLayoutRoom && canManageRooms) {
      updateSelectedRoom({
        [axis === 'x' ? 'layoutX' : 'layoutY']: clampPosition(
          Number(selectedLayoutRoom[axis === 'x' ? 'layoutX' : 'layoutY']) + delta
        )
      });
      return;
    }

    if (selectedLayoutElement && canManageRooms) {
      updateSelectedElement({
        [axis]: clampPosition(Number(selectedLayoutElement[axis]) + delta)
      });
    }
  };

  const deleteSelectedRoom = () => {
    if (!selectedLayoutRoom || !canManageRooms) return;
    const deleteCheck = canDeleteRoom(selectedLayoutRoom);
    if (!deleteCheck.ok) {
      alert(deleteCheck.reason);
      return;
    }
    if (!confirm(`確定刪除房間 ${selectedLayoutRoom.name || selectedLayoutRoom.id}？`)) return;
    setRooms((prev: any[]) => prev.filter((room: any) => room.id !== selectedLayoutRoom.id));
    setSelectedLayoutRoomId(null);
  };

  const deleteSelectedElement = () => {
    if (!selectedLayoutElement || !canManageRooms) return;
    if (!confirm(`確定刪除元素 ${selectedLayoutElement.label || selectedLayoutElement.id}？`)) return;
    setLayoutElements((prev: any[]) => prev.filter((element: any) => element.id !== selectedLayoutElement.id));
    setSelectedElementId(null);
  };

  if (currentUser?.role === 'Therapist') {
    return (
      <div className="p-5 pb-32 bg-slate-50 min-h-full">
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="bg-violet-600 rounded-[2.5rem] p-8 text-white shadow-xl">
            <div className="text-[10px] font-black opacity-60 uppercase tracking-[0.25em] mb-2">My Room Workspace</div>
            <div className="text-3xl font-black tracking-tight">
              {therapistRoom ? therapistRoom.name : '尚未分配房間'}
            </div>
            <div className="text-[10px] font-bold uppercase tracking-widest mt-3 opacity-80">
              {therapistRoom ? `狀態 ${therapistRoom.status}` : '等待前台分配房間'}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-5">
            <div className="bg-white rounded-[2.5rem] p-6 border border-slate-100 shadow-sm">
              <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">我的房間</div>
              <div className="text-xl font-black text-slate-900">{therapistRoom?.name || '未分配'}</div>
              <div className="text-[10px] font-bold text-slate-400 mt-2 uppercase tracking-widest">
                {therapistRoom ? therapistRoom.status : 'WAITING ASSIGNMENT'}
              </div>
            </div>
            <div className="bg-white rounded-[2.5rem] p-6 border border-slate-100 shadow-sm">
              <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">我的服務隊列</div>
              <div className="text-xl font-black text-slate-900">{therapistQueue.length} 單</div>
              <div className="text-[10px] font-bold text-slate-400 mt-2 uppercase tracking-widest">PENDING / ASSIGNED / IN PROGRESS</div>
            </div>
          </div>

          <div className="bg-white rounded-[2.5rem] p-6 border border-slate-100 shadow-sm">
            <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-5">我的服務隊列</div>
            <div className="space-y-3">
              {therapistQueue.length === 0 ? (
                <div className="text-sm text-slate-400">目前沒有分派給你的服務。</div>
              ) : (
                therapistQueue.map((order: any) => (
                  <div key={order.id} className="p-4 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between">
                    <div>
                      <div className="text-sm font-black text-slate-800">{order.id}</div>
                      <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">
                        {(order.items || []).map((item: any) => item.name).join(' · ')}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-[10px] font-black text-violet-600 uppercase tracking-widest">{order.status}</div>
                      <div className="text-[10px] font-bold text-slate-400 mt-1">{new Date(order.timestamp).toLocaleTimeString()}</div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full bg-slate-50 flex flex-col">
      <div className="shrink-0 px-5 pt-5 pb-4 space-y-4">
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
          <div>
            <div className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">Room Monitoring Console</div>
            <div className="text-2xl font-black text-slate-900 mt-2">房態監控與可視化佈局</div>
            <div className="text-xs text-slate-400 mt-2">
              {roomMode === 'MONITOR'
                ? '即時查看本店空房、候位單與可快捷派房的房間。'
                : '按門店維護房間分類、容量、顏色、形狀與家具擺位。'}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 xl:self-start">
            <div className="inline-flex items-center gap-2 rounded-[1.5rem] border border-slate-200 bg-white p-2 shadow-sm">
              <button
                onClick={() => setRoomMode('MONITOR')}
                className={`px-4 py-2 rounded-xl font-black text-[10px] uppercase tracking-widest ${
                  roomMode === 'MONITOR' ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-500'
                }`}
              >
                監控模式
              </button>
              <button
                onClick={() => setRoomMode('LAYOUT')}
                className={`px-4 py-2 rounded-xl font-black text-[10px] uppercase tracking-widest ${
                  roomMode === 'LAYOUT' ? 'bg-violet-600 text-white shadow-sm' : 'text-slate-500'
                }`}
              >
                佈局模式
              </button>
            </div>

            {canManageRooms && roomMode === 'MONITOR' && (
              <button
                onClick={() => {
                  const name = prompt('輸入新房間名稱，例如 Room 05');
                  if (!name?.trim() || !currentStore?.id) return;
                  setRooms((prev: any[]) => [
                    ...prev,
                    ensureRoomLayoutDefaults(createRoomForStore(currentStore.id, name.trim()))
                  ]);
                }}
                className="px-4 py-3 bg-slate-900 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-xl"
              >
                新增房間
              </button>
            )}
          </div>
        </div>

        {roomMode === 'MONITOR' ? (
          <div className="space-y-5">
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
              <KpiCard label="可用房" value={String(roomWorkbench.overview.vacant)} hint="可立即承接下一單" tone="success" />
              <KpiCard label="使用中" value={String(roomWorkbench.overview.occupied)} hint="正在履約中的房間" tone="warning" />
              <KpiCard label="清潔中" value={String(roomWorkbench.overview.cleaning)} hint={`${roomWorkbench.cleaningRooms.length} 間待回復`} tone="accent" />
              <KpiCard label="候位單" value={String(roomWorkbench.waitingCount)} hint={`${roomWorkbench.dispatchableRooms.length} 間可派房`} tone="danger" />
            </div>

            <WorkspacePanel
              eyebrow="Dispatch Wall"
              title="房務調度牆"
              subtitle="把候位、房況、技師與清潔阻塞收攏到單一工作站視野。"
            >
              <div className="grid xl:grid-cols-[0.95fr_1.15fr_0.9fr] gap-4">
                <div className="space-y-4">
                  <div className="rounded-[1.6rem] border border-slate-200 bg-slate-50 p-4">
                    <div className="text-[10px] font-black uppercase tracking-[0.26em] text-slate-500">Waiting Queue</div>
                    <div className="text-xl font-black mt-3 text-slate-900">{roomWorkbench.waitingCount} 單待派房</div>
                  </div>
                  <div className="space-y-3 max-h-[34rem] overflow-y-auto pr-1 custom-scrollbar">
                    {roomWorkbench.pendingOrders.length === 0 ? (
                      <div className={sectionEmptyStateClass}>{getEmptyStateCopy('no_waiting_orders')}</div>
                    ) : (
                      roomWorkbench.pendingOrders.map((order: any) => (
                        <div key={order.id} className="rounded-[1.6rem] border border-slate-200 bg-slate-50 p-4 space-y-3">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <div className="text-base font-black text-slate-900">{order.customerName || order.id}</div>
                              <div className="text-[10px] font-black uppercase tracking-[0.22em] text-slate-500 mt-1">ORDER {String(order.id).slice(-6)}</div>
                            </div>
                            <div className="text-right">
                              <div className="text-[10px] font-black uppercase tracking-[0.22em] text-violet-600">{order.status}</div>
                              <div className="text-xs text-slate-400 mt-1">M:{order.pax?.m || 0} / F:{order.pax?.f || 0}</div>
                            </div>
                          </div>
                          <div className="text-sm text-slate-500">{(order.items || []).map((item: any) => item.name).join(' · ') || '待分配服務'}</div>
                          <div className="flex flex-wrap gap-2">
                            {roomWorkbench.dispatchableRooms.length === 0 ? (
                              <div className={compactEmptyStateClass}>{getEmptyStateCopy('no_available_rooms')}</div>
                            ) : (
                              roomWorkbench.dispatchableRooms.slice(0, 3).map((room: any) => (
                                <button
                                  key={`${order.id}-${room.id}`}
                                  onClick={() => {
                                    setPendingOrderForAssign(order);
                                    setOverlay('ROOM_ASSIGN');
                                  }}
                                  className="px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-100 text-[10px] font-black uppercase tracking-[0.18em] text-emerald-700"
                                >
                                  派到 {room.name}
                                </button>
                              ))
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="space-y-3 max-h-[40rem] overflow-y-auto pr-1 custom-scrollbar">
                  {roomBoard.roomRows.length === 0 ? (
                    <div className={sectionEmptyStateClass}>目前店鋪尚未配置房間。</div>
                  ) : (
                    roomBoard.roomRows.map((room: any) => {
                      const isDispatchable = room.canTakeNextOrder;
                      const statusTone =
                        room.status === 'VACANT'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-100'
                          : room.status === 'CLEANING'
                            ? 'bg-amber-50 text-amber-700 border-amber-100'
                            : 'bg-slate-100 text-slate-700 border-slate-200';
                      const roomColorStyle = ROOM_COLOR_STYLES[room.color] || ROOM_COLOR_STYLES.violet;

                      return (
                        <div key={room.id} className="rounded-[1.75rem] border border-slate-200 bg-white p-5 shadow-sm">
                          <div className="flex items-start justify-between gap-4">
                            <div>
                              <div className="text-lg font-black text-slate-900">{room.name || room.id}</div>
                              <div className="text-[10px] font-black uppercase tracking-[0.22em] text-slate-500 mt-1">ROOM {room.id}</div>
                            </div>
                            <div className={`px-3 py-1 rounded-full border text-[10px] font-black uppercase tracking-[0.22em] ${statusTone}`}>
                              {room.status}
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 mt-4">
                            <span className={`px-2.5 py-1 rounded-full text-[9px] font-black ${roomColorStyle.badge}`}>{room.category}</span>
                            <span className="px-2.5 py-1 rounded-full text-[9px] font-black bg-slate-100 text-slate-600">容納 {room.capacity} 人</span>
                            <span className="px-2.5 py-1 rounded-full text-[9px] font-black bg-slate-100 text-slate-500">{room.shape}</span>
                            <span className={`px-2.5 py-1 rounded-full text-[9px] font-black ${isDispatchable ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-400'}`}>
                              {isDispatchable ? '可接下一單' : '暫不可派'}
                            </span>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                <div className="space-y-4">
                  <div className="rounded-[1.6rem] border border-slate-200 bg-slate-50 p-4">
                    <div className="text-[10px] font-black uppercase tracking-[0.26em] text-slate-500">Therapist Status</div>
                    <div className="grid grid-cols-3 gap-3 mt-4">
                      <div>
                        <div className="text-xs text-slate-400">上班</div>
                        <div className="text-2xl font-black text-emerald-600">{roomWorkbench.staffSummary.onDuty}</div>
                      </div>
                      <div>
                        <div className="text-xs text-slate-400">休息</div>
                        <div className="text-2xl font-black text-amber-600">{roomWorkbench.staffSummary.break}</div>
                      </div>
                      <div>
                        <div className="text-xs text-slate-400">下班</div>
                        <div className="text-2xl font-black text-slate-700">{roomWorkbench.staffSummary.offDuty}</div>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-[1.6rem] border border-slate-200 bg-slate-50 p-4">
                    <div className="text-[10px] font-black uppercase tracking-[0.26em] text-slate-500">Cleaning Attention</div>
                    <div className="space-y-3 mt-4">
                      {roomWorkbench.cleaningRooms.length === 0 ? (
                        <div className="text-sm text-slate-400">目前沒有清潔阻塞。</div>
                      ) : (
                        roomWorkbench.cleaningRooms.map((room: any) => (
                          <div key={room.id} className="rounded-2xl bg-white border border-slate-200 p-3">
                            <div className="text-sm font-black text-slate-900">{room.name}</div>
                            <div className="text-[10px] font-black uppercase tracking-[0.22em] text-amber-600 mt-1">CLEANING</div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  <div className="rounded-[1.6rem] border border-slate-200 bg-slate-50 p-4">
                    <div className="text-[10px] font-black uppercase tracking-[0.26em] text-slate-500">Quick Actions</div>
                    <div className="space-y-2 mt-4">
                      <button onClick={() => setRoomMode('LAYOUT')} className="w-full rounded-2xl bg-slate-900 text-white px-4 py-3 text-[10px] font-black uppercase tracking-[0.22em]">
                        切換到佈局模式
                      </button>
                      {canManageRooms ? (
                        <button
                          onClick={() => {
                            const name = prompt('輸入新房間名稱，例如 Room 05');
                            if (!name?.trim() || !currentStore?.id) return;
                            setRooms((prev: any[]) => [...prev, ensureRoomLayoutDefaults(createRoomForStore(currentStore.id, name.trim()))]);
                          }}
                          className="w-full rounded-2xl bg-violet-50 text-violet-700 px-4 py-3 text-[10px] font-black uppercase tracking-[0.22em]"
                        >
                          新增房間
                        </button>
                      ) : null}
                    </div>
                  </div>
                </div>
              </div>
            </WorkspacePanel>
          </div>
        ) : (
          <div className="grid xl:grid-cols-[280px_minmax(0,1fr)_320px] gap-4">
            <section className="bg-white rounded-[2rem] border border-slate-100 shadow-sm p-5 space-y-4">
              <div>
                <div className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">Layout Tools</div>
                <div className="text-lg font-black text-slate-900 mt-2">門店佈局工具箱</div>
                <div className="text-xs text-slate-400 mt-2">
                  {currentStore?.name || '未選擇門店'} · 房間與家具資料均按門店獨立保存
                </div>
              </div>

              <div className="space-y-3">
                <button
                  onClick={addLayoutRoom}
                  disabled={!canManageRooms || !currentStore?.id}
                  className="w-full px-4 py-3 rounded-2xl bg-slate-900 text-white font-black text-[10px] uppercase tracking-widest disabled:opacity-40"
                >
                  新增房間
                </button>
                {LAYOUT_ELEMENT_TYPES.map((type) => (
                  <button
                    key={type}
                    onClick={() => addFurnitureElement(type)}
                    disabled={!canManageRooms || !currentStore?.id}
                    className="w-full px-4 py-3 rounded-2xl bg-violet-50 text-violet-700 font-black text-[10px] uppercase tracking-widest disabled:opacity-40"
                  >
                    {LAYOUT_ELEMENT_LABELS[type]}
                  </button>
                ))}
              </div>

              <div className="rounded-[1.5rem] border border-slate-100 bg-slate-50 p-4 space-y-3">
                <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest">佈局概覽</div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-white border border-slate-100 p-3">
                    <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest">房間</div>
                    <div className="text-2xl font-black text-slate-900 mt-2">{layoutRooms.length}</div>
                  </div>
                  <div className="rounded-2xl bg-white border border-slate-100 p-3">
                    <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest">家具</div>
                    <div className="text-2xl font-black text-slate-900 mt-2">{scopedLayoutElements.length}</div>
                  </div>
                </div>
                {!canManageRooms && (
                  <div className="text-xs text-amber-600">
                    目前角色可查看佈局，但只有 Owner / Admin / Manager 可修改配置。
                  </div>
                )}
              </div>
            </section>
            <section className="bg-white rounded-[2rem] border border-slate-100 shadow-sm p-5 min-h-[34rem]">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">Layout Canvas</div>
                  <div className="text-lg font-black text-slate-900 mt-2">門店平面佈局區</div>
                </div>
                <div className="px-3 py-1 rounded-full bg-slate-100 text-slate-500 text-[9px] font-black uppercase tracking-widest">
                  {currentStore?.id || 'NO STORE'}
                </div>
              </div>

              <div className="relative mt-5 min-h-[28rem] overflow-hidden rounded-[2rem] border border-dashed border-slate-200 bg-[radial-gradient(circle_at_top,_rgba(139,92,246,0.12),_transparent_35%),linear-gradient(180deg,#ffffff_0%,#f8fafc_100%)]">
                {layoutRooms.length === 0 && scopedLayoutElements.length === 0 && (
                  <div className="absolute inset-0 flex items-center justify-center text-sm font-bold text-slate-300">
                    先從左側新增房間或家具元素開始建立此門店佈局。
                  </div>
                )}

                {layoutRooms.map((room: any) => {
                  const roomColorStyle = ROOM_COLOR_STYLES[room.color] || ROOM_COLOR_STYLES.violet;
                  const isSelected = selectedLayoutRoomId === room.id;

                  return (
                    <button
                      key={room.id}
                      type="button"
                      onClick={() => {
                        setSelectedLayoutRoomId(room.id);
                        setSelectedElementId(null);
                      }}
                      className={`absolute flex w-40 h-24 flex-col items-start justify-between border-2 p-4 text-left shadow-sm transition ${
                        roomColorStyle.block
                      } ${ROOM_SHAPE_STYLES[room.shape] || ROOM_SHAPE_STYLES.rounded} ${
                        isSelected ? 'ring-4 ring-violet-200 z-20' : 'z-10'
                      }`}
                      style={{ left: room.layoutX, top: room.layoutY }}
                    >
                      <div className="w-full">
                        <div className="text-sm font-black truncate">{room.name || room.id}</div>
                        <div className="text-[10px] font-black uppercase tracking-widest opacity-70 mt-1">
                          {room.status}
                        </div>
                      </div>
                      <div className="flex w-full items-center justify-between text-[10px] font-black">
                        <span>{room.category}</span>
                        <span>{room.capacity} 人</span>
                      </div>
                    </button>
                  );
                })}

                {scopedLayoutElements.map((element: any) => {
                  const elementColorStyle = ROOM_COLOR_STYLES[element.color] || ROOM_COLOR_STYLES.slate;
                  const isSelected = selectedElementId === element.id;

                  return (
                    <button
                      key={element.id}
                      type="button"
                      onClick={() => {
                        setSelectedElementId(element.id);
                        setSelectedLayoutRoomId(null);
                      }}
                      className={`absolute flex h-14 w-28 items-center justify-center border-2 text-xs font-black shadow-sm transition rounded-2xl ${
                        elementColorStyle.block
                      } ${isSelected ? 'ring-4 ring-slate-200 z-20' : 'z-10'}`}
                      style={{ left: element.x, top: element.y }}
                    >
                      {element.label}
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="bg-white rounded-[2rem] border border-slate-100 shadow-sm p-5 space-y-4">
              <div>
                <div className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">Inspector</div>
                <div className="text-lg font-black text-slate-900 mt-2">配置面板</div>
                <div className="text-xs text-slate-400 mt-2">
                  {selectedLayoutRoom
                    ? '当前正在编辑房间属性与摆位。'
                    : selectedLayoutElement
                      ? '当前正在编辑家具元素。'
                      : '点选布局中的房间或家具后，可在此调整资料与位置。'}
                </div>
              </div>

              {selectedLayoutRoom ? (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">房間名稱</label>
                    <input
                      value={selectedLayoutRoom.name || ''}
                      disabled={!canManageRooms}
                      onChange={(event) => updateSelectedRoom({ name: event.target.value })}
                      className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-bold text-slate-700 outline-none"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">房間分類</label>
                    <select
                      value={selectedLayoutRoom.category}
                      disabled={!canManageRooms}
                      onChange={(event) => updateSelectedRoom({ category: event.target.value })}
                      className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-bold text-slate-700 outline-none"
                    >
                      {ROOM_CATEGORY_OPTIONS.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">容納人數</label>
                    <input
                      type="number"
                      min={1}
                      max={12}
                      value={selectedLayoutRoom.capacity}
                      disabled={!canManageRooms}
                      onChange={(event) =>
                        updateSelectedRoom({ capacity: Math.max(1, Number(event.target.value || 1)) })
                      }
                      className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-bold text-slate-700 outline-none"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">顏色</label>
                    <div className="grid grid-cols-3 gap-2">
                      {ROOM_COLOR_OPTIONS.map((color) => {
                        const colorStyle = ROOM_COLOR_STYLES[color] || ROOM_COLOR_STYLES.violet;
                        const active = selectedLayoutRoom.color === color;
                        return (
                          <button
                            key={color}
                            type="button"
                            disabled={!canManageRooms}
                            onClick={() => updateSelectedRoom({ color })}
                            className={`px-3 py-2 rounded-2xl border text-[10px] font-black uppercase tracking-widest ${
                              colorStyle.ring
                            } ${active ? 'ring-2 ring-offset-1 ring-slate-300' : ''}`}
                          >
                            {color}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">形狀</label>
                    <div className="grid grid-cols-3 gap-2">
                      {ROOM_SHAPE_OPTIONS.map((shape) => (
                        <button
                          key={shape}
                          type="button"
                          disabled={!canManageRooms}
                          onClick={() => updateSelectedRoom({ shape })}
                          className={`px-3 py-2 rounded-2xl border text-[10px] font-black uppercase tracking-widest ${
                            selectedLayoutRoom.shape === shape
                              ? 'border-violet-300 bg-violet-50 text-violet-700'
                              : 'border-slate-200 bg-slate-50 text-slate-500'
                          }`}
                        >
                          {shape}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">位置微調</label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={!canManageRooms}
                        onClick={() => moveSelection('x', -20)}
                        className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-[10px] font-black uppercase tracking-widest text-slate-600"
                      >
                        左
                      </button>
                      <button
                        type="button"
                        disabled={!canManageRooms}
                        onClick={() => moveSelection('x', 20)}
                        className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-[10px] font-black uppercase tracking-widest text-slate-600"
                      >
                        右
                      </button>
                      <button
                        type="button"
                        disabled={!canManageRooms}
                        onClick={() => moveSelection('y', -20)}
                        className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-[10px] font-black uppercase tracking-widest text-slate-600"
                      >
                        上
                      </button>
                      <button
                        type="button"
                        disabled={!canManageRooms}
                        onClick={() => moveSelection('y', 20)}
                        className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-[10px] font-black uppercase tracking-widest text-slate-600"
                      >
                        下
                      </button>
                    </div>
                    <div className="text-xs text-slate-400">
                      X: {selectedLayoutRoom.layoutX} / Y: {selectedLayoutRoom.layoutY}
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!canManageRooms}
                    onClick={deleteSelectedRoom}
                    className="w-full rounded-2xl bg-rose-50 px-4 py-3 text-[10px] font-black uppercase tracking-widest text-rose-600 disabled:opacity-40"
                  >
                    刪除房間
                  </button>
                </div>
              ) : selectedLayoutElement ? (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">元素類型</label>
                    <select
                      value={selectedLayoutElement.type}
                      disabled={!canManageRooms}
                      onChange={(event) => {
                        const nextType = event.target.value as (typeof LAYOUT_ELEMENT_TYPES)[number];
                        const nextLabel = LAYOUT_ELEMENT_LABELS[nextType]?.replace('新增', '') || nextType;
                        updateSelectedElement({ type: nextType, label: nextLabel });
                      }}
                      className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-bold text-slate-700 outline-none"
                    >
                      {LAYOUT_ELEMENT_TYPES.map((type) => (
                        <option key={type} value={type}>
                          {LAYOUT_ELEMENT_LABELS[type].replace('新增', '')}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">顏色</label>
                    <div className="grid grid-cols-3 gap-2">
                      {ROOM_COLOR_OPTIONS.map((color) => {
                        const colorStyle = ROOM_COLOR_STYLES[color] || ROOM_COLOR_STYLES.slate;
                        const active = selectedLayoutElement.color === color;
                        return (
                          <button
                            key={color}
                            type="button"
                            disabled={!canManageRooms}
                            onClick={() => updateSelectedElement({ color })}
                            className={`px-3 py-2 rounded-2xl border text-[10px] font-black uppercase tracking-widest ${
                              colorStyle.ring
                            } ${active ? 'ring-2 ring-offset-1 ring-slate-300' : ''}`}
                          >
                            {color}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">位置微調</label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={!canManageRooms}
                        onClick={() => moveSelection('x', -20)}
                        className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-[10px] font-black uppercase tracking-widest text-slate-600"
                      >
                        左
                      </button>
                      <button
                        type="button"
                        disabled={!canManageRooms}
                        onClick={() => moveSelection('x', 20)}
                        className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-[10px] font-black uppercase tracking-widest text-slate-600"
                      >
                        右
                      </button>
                      <button
                        type="button"
                        disabled={!canManageRooms}
                        onClick={() => moveSelection('y', -20)}
                        className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-[10px] font-black uppercase tracking-widest text-slate-600"
                      >
                        上
                      </button>
                      <button
                        type="button"
                        disabled={!canManageRooms}
                        onClick={() => moveSelection('y', 20)}
                        className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-[10px] font-black uppercase tracking-widest text-slate-600"
                      >
                        下
                      </button>
                    </div>
                    <div className="text-xs text-slate-400">
                      X: {selectedLayoutElement.x} / Y: {selectedLayoutElement.y}
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!canManageRooms}
                    onClick={deleteSelectedElement}
                    className="w-full rounded-2xl bg-rose-50 px-4 py-3 text-[10px] font-black uppercase tracking-widest text-rose-600 disabled:opacity-40"
                  >
                    刪除元素
                  </button>
                </div>
              ) : (
                <div className="rounded-[1.5rem] border border-dashed border-slate-200 bg-slate-50 p-5 text-sm text-slate-400">
                  尚未選中任何房間或家具。點選佈局區塊後，即可在此編輯房間分類、容量、顏色、形狀與位置。
                </div>
              )}
            </section>
          </div>
        )}
      </div>

      {roomMode === 'MONITOR' && (
        <div className="relative flex-1 min-h-0">
          <RoomGrid
            rooms={scopedRooms}
            orderHistory={scopedOrderHistory}
            onSelectOrder={(o: any) => {
              setPendingOrderForAssign(o);
              setOverlay('ROOM_ASSIGN');
            }}
            onSelectRoom={async (r: any) => {
              if (r.status === 'OCCUPIED' || r.status === 'CLEANING') {
                const order = scopedOrderHistory.find((o: any) => o.id === r.currentOrderId);
                if (order && r.status === 'OCCUPIED') {
                  if (confirm(`房間 ${r.name} 正在使用中。是否完成服務？`)) {
                    updateOrderStatus(order.id, 'completed', { roomId: r.id });
                    try {
                      await fetch(`/api/orders/${order.id}/complete`, { method: 'PUT' });
                    } catch {
                    }

                    if (confirm('已完成服務。是否現在結賬？')) {
                      setPayState({
                        total: order.grandTotal,
                        paid: 0,
                        balance: order.grandTotal,
                        lines: []
                      });
                      setPendingOrderForAssign(order);
                      setOverlay('PAYMENT');
                    }
                  }
                  return;
                }

                if (r.status === 'CLEANING') {
                  if (confirm('是否將房間設為可用？')) {
                    setRooms((prev: any) =>
                      prev.map((room: any) =>
                        room.id === r.id ? { ...room, status: 'VACANT', currentOrderId: null } : room
                      )
                    );
                  }
                }
                return;
              }

              if (!pendingOrderForAssign) {
                alert('請先在底部待處理盤選擇訂單，再分配房間與技師。');
                return;
              }

              const assignCheck = canAssignOrderToRoom(r, pendingOrderForAssign);
              if (!assignCheck.ok) {
                alert(assignCheck.reason);
                return;
              }

              setOverlay('ROOM_ASSIGN');
            }}
          />
        </div>
      )}
    </div>
  );
}
