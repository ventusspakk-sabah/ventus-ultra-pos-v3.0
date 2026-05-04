
import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Service, CartItem } from '../types';
import SidebarMenu from './SidebarMenu';
import ServiceGrid from './ServiceGrid';
import Cart from './Cart';
import OrderHistory from './OrderHistory';
import RoomAllocation from './RoomAllocation';
import CommissionManagement from './CommissionManagement';
import FinancialAudit from './FinancialAudit';
import SystemSettings from './SystemSettings';
import ServiceManagement from './ServiceManagement';
import CustomerManagement from './CustomerManagement';
import Dashboard from './Dashboard';
import Reports from './Reports';
import { Menu, Bell, Wifi, WifiOff, Clock } from 'lucide-react';
import { cn } from '../lib/utils';
import GenderModal from './modals/GenderModal';
import PaymentModal from './modals/PaymentModal';
import ModifierModal from './modals/ModifierModal';

export default function PosUI() {
  const { state, dispatch } = useApp();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [activePath, setActivePath] = useState('/pos');
  
  // Modals state
  const [genderModal, setGenderModal] = useState<{ open: boolean; service: Service | null }>({ open: false, service: null });
  const [modifierModal, setModifierModal] = useState<{ open: boolean; service: Service | null; headcount: { female: number; male: number } | null }>({ open: false, service: null, headcount: null });
  const [paymentModal, setPaymentModal] = useState(false);

  const handleSelectService = (service: Service) => {
    if (service.required_gender === 'both') {
      setGenderModal({ open: true, service });
    } else {
      const hc = service.required_gender === 'female' ? { female: 1, male: 0 } : { female: 0, male: 1 };
      checkModifiers(service, hc);
    }
  };

  const checkModifiers = (service: Service, headcount: { female: number; male: number }) => {
    if (service.modifiers && service.modifiers.length > 0) {
      setModifierModal({ open: true, service, headcount });
    } else {
      addToCart(service, headcount, []);
    }
  };

  const addToCart = (service: Service, headcount: { female: number; male: number }, selectedModifiers: any[] = []) => {
    const totalPriceAdjustment = selectedModifiers.reduce((acc, m) => acc + m.price_adjustment, 0);
    const newItem: CartItem = {
      id: Math.random().toString(36).substr(2, 9),
      service_id: service.id,
      service_name: service.name,
      price: service.price + totalPriceAdjustment,
      quantity: 1,
      female_count: headcount.female,
      male_count: headcount.male,
      count_as_head: service.count_as_head || false,
      subtotal: service.price + totalPriceAdjustment,
      selected_modifiers: selectedModifiers
    };
    setCartItems(prev => [...prev, newItem]);
  };

  const renderContent = () => {
    switch (activePath) {
      case '/pos':
        return (
          <main className="flex-1 flex overflow-hidden">
            <div className="flex-1 p-8 overflow-y-auto no-scrollbar">
              <ServiceGrid onSelect={handleSelectService} />
            </div>
            <div className="w-[400px] shrink-0">
              <Cart 
                items={cartItems} 
                setItems={setCartItems} 
                onCheckout={() => setPaymentModal(true)} 
              />
            </div>
          </main>
        );
      case '/orders':
        return <OrderHistory />;
      case '/status':
        return <RoomAllocation />;
      case '/customers':
        return <CustomerManagement />;
      case '/commission':
        return <CommissionManagement />;
      case '/audit':
        return <FinancialAudit />;
      case '/reports':
        return <Reports />;
      case '/dashboard':
        return <Dashboard />;
      case '/services':
        return <ServiceManagement />;
      case '/settings':
        return <SystemSettings />;
      default:
        return (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <h2 className="text-2xl font-black text-slate-300">MODULE UNDER DEVELOPMENT</h2>
              <p className="text-slate-400 font-bold uppercase tracking-widest mt-2">{activePath}</p>
            </div>
          </div>
        );
    }
  };

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50">
      <SidebarMenu 
        isOpen={sidebarOpen} 
        onClose={() => setSidebarOpen(false)} 
        activePath={activePath}
        onNavigate={setActivePath}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-20 shrink-0 bg-white border-b border-slate-100 flex items-center justify-between px-8">
          <div className="flex items-center gap-6">
            <button 
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 hover:bg-slate-100 rounded-xl"
            >
              <Menu size={24} />
            </button>
            <div>
              <h1 className="text-xl font-black tracking-tight text-slate-800">
                {state.menuItems.find(m => m.path === activePath)?.label || 'VENTUS POS'}
              </h1>
              <div className="flex items-center gap-2 mt-0.5">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Active Session: {state.shift?.cashier_name}</p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-6">
            <div className="hidden sm:flex items-center gap-3 bg-slate-100 px-4 py-2 rounded-2xl">
              <Clock size={16} className="text-slate-500" />
              <span className="text-sm font-black text-slate-700">{new Date().toLocaleTimeString('en-MY', { hour: '2-digit', minute: '2-digit' })}</span>
            </div>
            
            <div className="flex items-center gap-4 border-l border-slate-100 pl-6">
              <button className="relative p-2 text-slate-400 hover:text-indigo-600 transition-all">
                <Bell size={22} />
                <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-red-500 border-2 border-white rounded-full" />
              </button>
              <div className={cn(
                "flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-black uppercase transition-all",
                state.online ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-600"
              )}>
                {state.online ? <Wifi size={14} /> : <WifiOff size={14} />}
                {state.online ? 'Online' : 'Offline'}
              </div>
            </div>
          </div>
        </header>

        {renderContent()}
      </div>

      <GenderModal 
        isOpen={genderModal.open}
        serviceName={genderModal.service?.name || ''}
        onClose={() => setGenderModal({ open: false, service: null })}
        onConfirm={(headcount) => {
          if (genderModal.service) {
            checkModifiers(genderModal.service, headcount);
          }
          setGenderModal({ open: false, service: null });
        }}
      />

      <ModifierModal 
        isOpen={modifierModal.open}
        service={modifierModal.service!}
        onClose={() => setModifierModal({ open: false, service: null, headcount: null })}
        onConfirm={(selected) => {
          if (modifierModal.service && modifierModal.headcount) {
            addToCart(modifierModal.service, modifierModal.headcount, selected);
          }
          setModifierModal({ open: false, service: null, headcount: null });
        }}
      />

      {paymentModal && (
        <PaymentModal 
          items={cartItems}
          onClose={() => setPaymentModal(false)}
          onSuccess={() => {
            setCartItems([]);
            setPaymentModal(false);
          }}
        />
      )}
    </div>
  );
}
