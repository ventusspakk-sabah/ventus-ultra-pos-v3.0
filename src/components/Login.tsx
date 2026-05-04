
import React, { useState } from 'react';
import { Lock, LogIn, Loader, Smartphone, User as UserIcon } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { cn } from '../lib/utils';
import { motion } from 'motion/react';

export default function Login() {
  const { dispatch } = useApp();
  const [mode, setMode] = useState<'pin' | 'password'>('pin');
  const [phone, setPhone] = useState('');
  const [pin, setPin] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handlePinInput = (digit: string) => {
    if (pin.length < 4) setPin(pin + digit);
  };

  const handlePinDelete = () => {
    setPin(pin.slice(0, -1));
  };

  const handleLogin = async () => {
    setError('');
    setLoading(true);

    try {
      // Mock login for demo
      setTimeout(() => {
        const mockUser = {
          id: '1',
          name: 'Super Admin',
          phone: phone || '0123456789',
          role: 'super_admin' as const,
          store_id: 'S01'
        };
        dispatch({ type: 'SET_USER', payload: mockUser });
        localStorage.setItem('ventus_user', JSON.stringify(mockUser));
        setLoading(false);
      }, 800);
    } catch (err: any) {
      setError('Login failed. Please check your credentials.');
      setLoading(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="min-h-screen bg-slate-900 flex items-center justify-center p-4"
    >
      <div className="bg-white rounded-3xl shadow-2xl p-8 w-full max-w-md overflow-hidden relative">
        {/* Decorative elements */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-50 rounded-full -mr-16 -mt-16 transition-all group-hover:bg-indigo-100" />
        
        <div className="relative z-10">
          <div className="text-center mb-10">
            <h1 className="text-4xl font-black text-indigo-600 tracking-tighter mb-2">VENTUS</h1>
            <p className="text-slate-500 font-medium">Ultra POS Terminal</p>
          </div>

          {error && (
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="bg-red-50 border border-red-100 rounded-2xl p-4 mb-6 text-red-600 text-sm font-medium flex items-center gap-3"
            >
              <div className="w-2 h-2 bg-red-600 rounded-full animate-pulse" />
              {error}
            </motion.div>
          )}

          <div className="space-y-6">
            <div className="flex bg-slate-100 p-1 rounded-2xl mb-4">
              <button
                onClick={() => setMode('pin')}
                className={cn(
                  "flex-1 py-2 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2",
                  mode === 'pin' ? "bg-white text-indigo-600 shadow-sm" : "text-slate-500 hover:text-slate-700"
                )}
              >
                <Lock size={16} /> PIN
              </button>
              <button
                onClick={() => setMode('password')}
                className={cn(
                  "flex-1 py-2 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2",
                  mode === 'password' ? "bg-white text-indigo-600 shadow-sm" : "text-slate-500 hover:text-slate-700"
                )}
              >
                <UserIcon size={16} /> Password
              </button>
            </div>

            {mode === 'pin' ? (
              <div className="space-y-6">
                <div className="relative">
                  < Smartphone className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                  <input
                    type="tel"
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    placeholder="Mobile Number"
                    className="w-full bg-slate-50 border-slate-200 border rounded-2xl pl-12 pr-4 py-4 focus:ring-4 focus:ring-indigo-100 outline-none transition-all font-semibold"
                  />
                </div>

                <div className="flex justify-center gap-3">
                  {[0, 1, 2, 3].map(i => (
                    <div
                      key={i}
                      className={cn(
                        "w-14 h-14 rounded-2xl flex items-center justify-center text-3xl font-bold transition-all border-2",
                        pin[i] ? "border-indigo-600 bg-indigo-50 text-indigo-600" : "border-slate-200 bg-slate-50"
                      )}
                    >
                      {pin[i] ? '•' : ''}
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-3 gap-3">
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(digit => (
                    <button
                      key={digit}
                      onClick={() => handlePinInput(digit.toString())}
                      className="keypad-button"
                    >
                      {digit}
                    </button>
                  ))}
                  <div />
                  <button onClick={() => handlePinInput('0')} className="keypad-button">0</button>
                  <button onClick={handlePinDelete} className="keypad-button text-red-500">⌫</button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <input
                  type="text"
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  placeholder="Username / Phone"
                  className="w-full bg-slate-50 border-slate-200 border rounded-2xl px-4 py-4 outline-none font-semibold"
                />
                <input
                  type="password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="Password"
                  className="w-full bg-slate-50 border-slate-200 border rounded-2xl px-4 py-4 outline-none font-semibold"
                />
              </div>
            )}

            <button
              onClick={handleLogin}
              disabled={loading || (mode === 'pin' && pin.length < 4)}
              className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white py-5 rounded-2xl font-bold shadow-xl shadow-indigo-200 transition-all active:scale-[0.98] flex items-center justify-center gap-2 text-lg mt-4"
            >
              {loading ? <Loader className="animate-spin" size={24} /> : <LogIn size={24} />}
              Authorize Terminal
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
