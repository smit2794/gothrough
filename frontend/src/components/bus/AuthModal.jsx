import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, Bus, Mail, Lock, User, CheckCircle2 } from 'lucide-react';

export function AuthModal({
  isOpen,
  onClose,
  initialMode = 'login',
}) {
  const navigate = useNavigate();
  const [mode, setMode] = useState(initialMode);
  const [email, setEmail] = useState('user@gothrough.com');
  const [password, setPassword] = useState('••••••••••••');
  const [name, setName] = useState('Rahul Mehta');

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onClose();
    if (mode === 'login') {
      navigate('/login');
    } else {
      navigate('/register');
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#231f20]/60 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200">
      <div className="bg-[#faf7f2] rounded-3xl border border-[#ebdccb] shadow-2xl max-w-md w-full overflow-hidden text-[#231f20]">
        
        {/* Header */}
        <div className="bg-white px-6 py-5 border-b border-[#ebdccb] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#b85d19] flex items-center justify-center text-white">
              <Bus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-serif-editorial text-xl font-medium text-[#231f20]">
                {mode === 'login' ? 'Welcome Back' : 'Create an Account'}
              </h3>
              <p className="text-xs text-[#71655a]">
                {mode === 'login' ? 'Access your parcel bookings & live tracking' : 'Ship 60% cheaper across intercity bus routes'}
              </p>
            </div>
          </div>

          <button
            id="close-auth-modal-btn"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#f4eee3] hover:bg-[#ebdccb] text-[#554c43] flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 sm:p-8">
          {/* Mode Switcher Tabs */}
          <div className="flex bg-[#f4eee3] p-1 rounded-xl mb-6 border border-[#ebdccb]">
            <button
              type="button"
              onClick={() => setMode('login')}
              className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                mode === 'login'
                  ? 'bg-white text-[#231f20] shadow-2xs'
                  : 'text-[#71655a] hover:text-[#231f20]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setMode('signup')}
              className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                mode === 'signup'
                  ? 'bg-white text-[#231f20] shadow-2xs'
                  : 'text-[#71655a] hover:text-[#231f20]'
              }`}
            >
              Register
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <div>
                <label 
                  htmlFor="auth-full-name-input"
                  className="block text-[11px] font-bold uppercase tracking-wider text-[#8b8075] mb-1"
                >
                  Full Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#a89c8f] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="auth-full-name-input"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 bg-white border border-[#e2d6c6] rounded-xl text-xs text-[#231f20] focus:outline-none focus:ring-1 focus:ring-[#b85d19]"
                  />
                </div>
              </div>
            )}

            <div>
              <label 
                htmlFor="auth-email-input"
                className="block text-[11px] font-bold uppercase tracking-wider text-[#8b8075] mb-1"
              >
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#a89c8f] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="auth-email-input"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 bg-white border border-[#e2d6c6] rounded-xl text-xs text-[#231f20] focus:outline-none focus:ring-1 focus:ring-[#b85d19]"
                />
              </div>
            </div>

            <div>
              <label 
                htmlFor="auth-password-input"
                className="block text-[11px] font-bold uppercase tracking-wider text-[#8b8075] mb-1"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#a89c8f] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="auth-password-input"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 bg-white border border-[#e2d6c6] rounded-xl text-xs text-[#231f20] focus:outline-none focus:ring-1 focus:ring-[#b85d19]"
                />
              </div>
            </div>

            <button
              id="auth-submit-btn"
              type="submit"
              className="w-full mt-2 bg-[#b85d19] hover:bg-[#9e4a0e] text-white text-xs font-bold uppercase tracking-wider py-3.5 rounded-xl shadow-sm transition-all cursor-pointer"
            >
              {mode === 'login' ? 'Go to Login Portal' : 'Go to Registration Portal'}
            </button>
          </form>
        </div>

      </div>
    </div>
  );
}
