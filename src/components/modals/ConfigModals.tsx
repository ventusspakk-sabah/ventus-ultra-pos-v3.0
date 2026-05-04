import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Plus, Trash2, Edit3 } from 'lucide-react';
import { cn } from '../../lib/utils';
import { getIconComponent, availableIcons } from '../../lib/dynamicIcons';
import TouchInput from '../TouchInput';
import FlagshipModalFrame from '../v3/FlagshipModalFrame';

// ========== POS 布局配置模态框 ==========
export function PosLayoutConfigModal({ layout, onSave, onClose }: any) {
  const [config, setConfig] = useState(layout);
  const [newAmount, setNewAmount] = useState('');

  const addQuickAmount = () => {
    const amount = parseInt(newAmount);
    if (!isNaN(amount) && amount > 0) {
      setConfig({ ...config, quickAmounts: [...config.quickAmounts, amount].sort((a,b) => a-b) });
      setNewAmount('');
    }
  };

  const removeQuickAmount = (idx: number) => {
    setConfig({ ...config, quickAmounts: config.quickAmounts.filter((_: any, i: number) => i !== idx) });
  };

  return (
    <Modal title="收银台布局设置" onClose={onClose}>
      <div className="space-y-6">
        <ToggleRow label="显示折扣功能" value={config.showDiscount} onChange={(v) => setConfig({...config, showDiscount: v})} />
        <ToggleRow label="显示人数输入" value={config.showPaxInput} onChange={(v) => setConfig({...config, showPaxInput: v})} />
        <ToggleRow label="显示技师分配" value={config.showStaffAssign} onChange={(v) => setConfig({...config, showStaffAssign: v})} />
        <ToggleRow label="显示房间选择" value={config.showRoomSelect} onChange={(v) => setConfig({...config, showRoomSelect: v})} />
        <ToggleRow label="显示订单备注" value={config.showOrderNotes} onChange={(v) => setConfig({...config, showOrderNotes: v})} />
        
        <div>
          <label className="text-[10px] font-black text-slate-400 uppercase block mb-2">购物车位置</label>
          <div className="flex gap-2">
            <button onClick={() => setConfig({...config, cartPosition: 'left'})} className={cn("flex-1 py-3 rounded-xl font-black", config.cartPosition === 'left' ? "bg-blue-600 text-white" : "bg-slate-100")}>左侧</button>
            <button onClick={() => setConfig({...config, cartPosition: 'right'})} className={cn("flex-1 py-3 rounded-xl font-black", config.cartPosition === 'right' ? "bg-blue-600 text-white" : "bg-slate-100")}>右侧</button>
          </div>
        </div>

        <div>
          <label className="text-[10px] font-black text-slate-400 uppercase block mb-2">快捷金额按钮</label>
          <div className="flex flex-wrap gap-2 mb-3">
            {config.quickAmounts.map((amt: number, idx: number) => (
              <div key={idx} className="flex items-center gap-1 bg-slate-100 rounded-xl px-3 py-2">
                <span className="font-black">RM {amt}</span>
                <button onClick={() => removeQuickAmount(idx)} className="text-rose-500"><X size={14} /></button>
              </div>
            ))}
          </div>
          <div className="flex flex-col gap-4">
            <TouchInput 
              label="添加快捷金额" 
              value={newAmount} 
              onChange={val => setNewAmount(val.toString())} 
              type="price"
            />
            <button onClick={addQuickAmount} className="w-full py-4 bg-slate-100 rounded-xl text-xs font-black uppercase tracking-widest border border-slate-200 hover:bg-slate-200 transition-all">添加金额到列表</button>
          </div>
        </div>

        <button onClick={() => onSave(config)} className="w-full py-4 bg-blue-600 text-white rounded-xl font-black">保存布局设置</button>
      </div>
    </Modal>
  );
}

// ========== 自定义字段管理模态框 ==========
export function CustomFieldsModal({ fields, onSave, onClose }: any) {
  const [items, setItems] = useState(fields);
  const [editing, setEditing] = useState<any>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [form, setForm] = useState({ label: '', type: 'text', required: false, show: true, order: 0 });

  const handleSaveField = () => {
    if (!form.label) return;
    if (isAdding) {
      setItems([...items, { ...form, id: `cf-${Date.now()}` }]);
    } else if (editing) {
      setItems(items.map((f: any) => f.id === editing.id ? { ...f, ...form } : f));
    }
    setEditing(null);
    setIsAdding(false);
    setForm({ label: '', type: 'text', required: false, show: true, order: 0 });
  };

  const handleDelete = (id: string) => {
    if (confirm('删除字段后数据将丢失，确定？')) {
      setItems(items.filter((f: any) => f.id !== id));
    }
  };

  const toggleShow = (id: string) => {
    setItems(items.map((f: any) => f.id === id ? { ...f, show: !f.show } : f));
  };

  return (
    <Modal title="客户自定义字段" onClose={onClose}>
      <div className="space-y-4">
        <button onClick={() => { setIsAdding(true); setForm({ label: '', type: 'text', required: false, show: true, order: items.length }); }} className="w-full py-3 bg-blue-600 text-white rounded-xl font-black text-sm flex items-center justify-center gap-2">
          <Plus size={16} /> 添加字段
        </button>
        
        <div className="space-y-2 max-h-96 overflow-y-auto">
          {items.map((field: any) => (
            <div key={field.id} className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl">
              <div className="flex-1">
                <div className="font-black">{field.label}</div>
                <div className="text-[10px] text-slate-400">{field.type} {field.required && '· 必填'}</div>
              </div>
              <button onClick={() => toggleShow(field.id)} className={cn("px-2 py-1 rounded-lg text-[10px] font-black", field.show ? "bg-emerald-100 text-emerald-600" : "bg-slate-200 text-slate-400")}>
                {field.show ? '显示' : '隐藏'}
              </button>
              <button onClick={() => { setEditing(field); setForm({ label: field.label, type: field.type, required: field.required, show: field.show, order: field.order }); setIsAdding(false); }} className="p-2 rounded-lg hover:bg-white"><Edit3 size={14} /></button>
              <button onClick={() => handleDelete(field.id)} className="p-2 rounded-lg hover:bg-white"><Trash2 size={14} className="text-rose-500" /></button>
            </div>
          ))}
        </div>

        {(isAdding || editing) && (
          <div className="border-t pt-4 mt-4">
            <h4 className="font-black mb-3">{isAdding ? '新增字段' : '编辑字段'}</h4>
            <div className="space-y-3">
              <input type="text" value={form.label} onChange={e => setForm({...form, label: e.target.value})} placeholder="字段名称" className="w-full border rounded-xl p-3" />
              <select value={form.type} onChange={e => setForm({...form, type: e.target.value as any})} className="w-full border rounded-xl p-3">
                <option value="text">文本</option><option value="number" text-sm>数字</option><option value="date">日期</option><option value="select">下拉选择</option><option value="textarea">多行文本</option>
              </select>
              <label className="flex items-center gap-2 font-bold"><input type="checkbox" checked={form.required} onChange={e => setForm({...form, required: e.target.checked})} /> 必填</label>
              <div className="flex gap-2"><button onClick={() => { setEditing(null); setIsAdding(false); }} className="flex-1 py-2 border rounded-xl font-bold">取消</button><button onClick={handleSaveField} className="flex-1 py-2 bg-blue-600 text-white rounded-xl font-bold">保存</button></div>
            </div>
          </div>
        )}

        <button onClick={() => onSave(items)} className="w-full py-4 bg-blue-600 text-white rounded-xl font-black mt-4">保存所有字段</button>
      </div>
    </Modal>
  );
}

// ========== 分类管理模态框 ==========
export function CategoriesModal({ categories, onSave, onClose }: any) {
  const [items, setItems] = useState(categories);
  const [editing, setEditing] = useState<any>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [form, setForm] = useState({ name: '', icon: 'Package', color: '#4F46E5', order: 0 });

  const handleSaveCategory = () => {
    if (!form.name) return;
    if (isAdding) {
      setItems([...items, { ...form, id: `cat-${Date.now()}` }]);
    } else if (editing) {
      setItems(items.map((c: any) => c.id === editing.id ? { ...c, ...form } : c));
    }
    setEditing(null);
    setIsAdding(false);
    setForm({ name: '', icon: 'Package', color: '#4F46E5', order: 0 });
  };

  const handleDelete = (id: string) => {
    if (confirm('删除分类后商品将移至"其他"，确定？')) {
      setItems(items.filter((c: any) => c.id !== id));
    }
  };

  return (
    <Modal title="商品分类管理" onClose={onClose}>
      <div className="space-y-4">
        <button onClick={() => { setIsAdding(true); setForm({ name: '', icon: 'Package', color: '#4F46E5', order: items.length }); }} className="w-full py-3 bg-blue-600 text-white rounded-xl font-black text-sm flex items-center justify-center gap-2">
          <Plus size={16} /> 添加分类
        </button>
        
        <div className="space-y-2 max-h-96 overflow-y-auto">
          {items.map((cat: any) => {
            const Icon = getIconComponent(cat.icon);
            return (
              <div key={cat.id} className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white" style={{ backgroundColor: cat.color }}>
                  {Icon ? <Icon size={16} /> : <span className="text-xs">{cat.icon}</span>}
                </div>
                <div className="flex-1 font-black">{cat.name}</div>
                <button onClick={() => { setEditing(cat); setForm({ name: cat.name, icon: cat.icon, color: cat.color, order: cat.order }); setIsAdding(false); }} className="p-2 rounded-lg hover:bg-white"><Edit3 size={14} /></button>
                <button onClick={() => handleDelete(cat.id)} className="p-2 rounded-lg hover:bg-white"><Trash2 size={14} className="text-rose-500" /></button>
              </div>
            );
          })}
        </div>

        {(isAdding || editing) && (
          <div className="border-t pt-4 mt-4">
            <h4 className="font-black mb-3">{isAdding ? '新增分类' : '编辑分类'}</h4>
            <div className="space-y-3">
              <input type="text" value={form.name} onChange={e => setForm({...form, name: e.target.value})} placeholder="分类名称" className="w-full border rounded-xl p-3" />
              <select value={form.icon} onChange={e => setForm({...form, icon: e.target.value})} className="w-full border rounded-xl p-3">
                {availableIcons.map(icon => <option key={icon}>{icon}</option>)}
              </select>
              <input type="color" value={form.color} onChange={e => setForm({...form, color: e.target.value})} className="w-full h-12 rounded-xl border" />
              <div className="flex gap-2"><button onClick={() => { setEditing(null); setIsAdding(false); }} className="flex-1 py-2 border rounded-xl font-bold">取消</button><button onClick={handleSaveCategory} className="flex-1 py-2 bg-blue-600 text-white rounded-xl font-bold">保存</button></div>
            </div>
          </div>
        )}

        <button onClick={() => onSave(items)} className="w-full py-4 bg-blue-600 text-white rounded-xl font-black mt-4">保存所有分类</button>
      </div>
    </Modal>
  );
}

// ========== 房间管理模态框 ==========
export function RoomsManagerModal({ rooms, onSave, onClose }: any) {
  const [items, setItems] = useState(rooms);
  const [editing, setEditing] = useState<any>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [form, setForm] = useState({ name: '', type: 'Normal', status: 'available' as const });

  const handleSaveRoom = () => {
    if (!form.name) return;
    if (isAdding) {
      setItems([...items, { ...form, id: `RM-${Date.now()}` }]);
    } else if (editing) {
      setItems(items.map((r: any) => r.id === editing.id ? { ...r, ...form } : r));
    }
    setEditing(null);
    setIsAdding(false);
    setForm({ name: '', type: 'Normal', status: 'available' });
  };

  const handleDelete = (id: string) => {
    if (confirm('删除房间后无法恢复，确定？')) {
      setItems(items.filter((r: any) => r.id !== id));
    }
  };

  return (
    <Modal title="房间管理" onClose={onClose}>
      <div className="space-y-4">
        <button onClick={() => { setIsAdding(true); setForm({ name: '', type: 'Normal', status: 'available' }); }} className="w-full py-3 bg-blue-600 text-white rounded-xl font-black text-sm flex items-center justify-center gap-2">
          <Plus size={16} /> 添加房间
        </button>
        
        <div className="space-y-2 max-h-96 overflow-y-auto">
          {items.map((room: any) => (
            <div key={room.id} className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl">
              <div className="w-10 h-10 rounded-xl bg-slate-200 flex items-center justify-center font-black">{room.name}</div>
              <div className="flex-1">
                <div className="font-black">{room.name}</div>
                <div className="text-[10px] text-slate-400">{room.type} · {room.status}</div>
              </div>
              <button onClick={() => { setEditing(room); setForm({ name: room.name, type: room.type, status: room.status }); setIsAdding(false); }} className="p-2 rounded-lg hover:bg-white"><Edit3 size={14} /></button>
              <button onClick={() => handleDelete(room.id)} className="p-2 rounded-lg hover:bg-white"><Trash2 size={14} className="text-rose-500" /></button>
            </div>
          ))}
        </div>

        {(isAdding || editing) && (
          <div className="border-t pt-4 mt-4">
            <h4 className="font-black mb-3">{isAdding ? '新增房间' : '编辑房间'}</h4>
            <div className="space-y-3">
              <input type="text" value={form.name} onChange={e => setForm({...form, name: e.target.value})} placeholder="房间名称 (如 V01)" className="w-full border rounded-xl p-3" />
              <select value={form.type} onChange={e => setForm({...form, type: e.target.value})} className="w-full border rounded-xl p-3 text-sm font-bold">
                <option value="VIP">VIP</option><option value="Normal">普通</option><option value="Suite">套房</option>
              </select>
              <select value={form.status} onChange={e => setForm({...form, status: e.target.value as any})} className="w-full border rounded-xl p-3 text-sm font-bold">
                <option value="available">可用</option><option value="busy">使用中</option><option value="cleaning">清洁中</option>
              </select>
              <div className="flex gap-2"><button onClick={() => { setEditing(null); setIsAdding(false); }} className="flex-1 py-2 border rounded-xl font-bold">取消</button><button onClick={handleSaveRoom} className="flex-1 py-2 bg-blue-600 text-white rounded-xl font-bold">保存</button></div>
            </div>
          </div>
        )}

        <button onClick={() => onSave(items)} className="w-full py-4 bg-blue-600 text-white rounded-xl font-black mt-4">保存所有房间</button>
      </div>
    </Modal>
  );
}

// ========== 通用模态框组件 ==========
function Modal({ title, children, onClose }: any) {
  return (
    <FlagshipModalFrame onClose={onClose} title={title} subtitle="設定類視窗已統一到 v3 企業旗艦款 modal 樣式。">
      {children}
    </FlagshipModalFrame>
  );
}

function ToggleRow({ label, value, onChange }: any) {
  return (
    <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
      <span className="font-black text-slate-800">{label}</span>
      <button onClick={() => onChange(!value)} className={cn("w-12 h-6 rounded-full transition-colors relative", value ? "bg-emerald-500" : "bg-slate-300")}>
        <div className={cn("w-5 h-5 bg-white rounded-full absolute top-0.5 transition-all shadow-sm", value ? "left-[26px]" : "left-0.5")} />
      </button>
    </div>
  );
}
