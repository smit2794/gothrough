import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, AlertCircle, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import API from '../api/axios';
import AuthLayout from '../components/AuthLayout/AuthLayout';

export default function Login() {
  const navigate = useNavigate();
  const { login, getDashboardPath } = useAuth();

  const [formData, setFormData] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { id, value } = e.target;
    setFormData((prev) => ({ ...prev, [id]: value }));
    if (errors[id]) setErrors((prev) => ({ ...prev, [id]: '' }));
    if (serverError) setServerError('');
  };

  const validate = () => {
    const errs = {};
    if (!formData.email.trim()) {
      errs.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      errs.email = 'Enter a valid email address';
    }
    if (!formData.password) {
      errs.password = 'Password is required';
    }
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    setLoading(true);
    setServerError('');

    try {
      const res = await API.post('/auth/login', {
        email: formData.email.trim(),
        password: formData.password,
      });

      const { token, role, name, userId } = res.data;
      login({ token, role, name, userId });
      navigate(getDashboardPath(role), { replace: true });
    } catch (err) {
      const msg =
        err.response?.data?.message || 'Something went wrong. Please try again.';
      setServerError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Welcome Back"
      subtitle="Sign in to your GoThrough account to manage parcel bookings & dispatches."
    >
      {/* Mode Switcher Tabs */}
      <div className="flex bg-[#f4eee3] p-1 rounded-xl mb-6 border border-[#ebdccb]">
        <button
          type="button"
          className="flex-1 py-2 text-xs font-bold uppercase tracking-wider rounded-lg bg-white text-[#231f20] shadow-2xs cursor-default"
        >
          Sign In
        </button>
        <button
          type="button"
          onClick={() => navigate('/register')}
          className="flex-1 py-2 text-xs font-semibold uppercase tracking-wider rounded-lg text-[#71655a] hover:text-[#231f20] transition-all cursor-pointer"
        >
          Register
        </button>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {serverError && (
          <div className="bg-[#fef2f2] border border-[#fca5a5] rounded-xl p-3.5 flex items-center gap-3 text-xs text-[#991b1b]">
            <AlertCircle className="w-4 h-4 flex-shrink-0 text-[#dc2626]" />
            <span>{serverError}</span>
          </div>
        )}

        {/* Email Field */}
        <div>
          <label 
            htmlFor="email"
            className="block text-[11px] font-bold uppercase tracking-wider text-[#8b8075] mb-1"
          >
            Email Address
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 text-[#a89c8f] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="email"
              type="email"
              placeholder="you@example.com"
              value={formData.email}
              onChange={handleChange}
              className={`w-full pl-10 pr-3.5 py-3 bg-white border ${
                errors.email ? 'border-[#dc2626]' : 'border-[#e2d6c6]'
              } rounded-xl text-xs text-[#231f20] focus:outline-none focus:ring-2 focus:ring-[#b85d19]/30 focus:border-[#b85d19] transition-all`}
            />
          </div>
          {errors.email && (
            <p className="mt-1 text-[11px] text-[#dc2626]">{errors.email}</p>
          )}
        </div>

        {/* Password Field */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <label 
              htmlFor="password"
              className="block text-[11px] font-bold uppercase tracking-wider text-[#8b8075]"
            >
              Password
            </label>
            <Link 
              to="/forgot-password" 
              className="text-[11px] font-semibold text-[#b85d19] hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Lock className="w-4 h-4 text-[#a89c8f] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="password"
              type="password"
              placeholder="Enter your password"
              value={formData.password}
              onChange={handleChange}
              className={`w-full pl-10 pr-3.5 py-3 bg-white border ${
                errors.password ? 'border-[#dc2626]' : 'border-[#e2d6c6]'
              } rounded-xl text-xs text-[#231f20] focus:outline-none focus:ring-2 focus:ring-[#b85d19]/30 focus:border-[#b85d19] transition-all`}
            />
          </div>
          {errors.password && (
            <p className="mt-1 text-[11px] text-[#dc2626]">{errors.password}</p>
          )}
        </div>

        {/* Submit Button */}
        <button
          id="login-submit"
          type="submit"
          disabled={loading}
          className="w-full mt-2 bg-[#b85d19] hover:bg-[#9e4a0e] text-white text-xs font-bold uppercase tracking-wider py-3.5 rounded-xl shadow-sm hover:shadow transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60"
        >
          {loading ? (
            <span>Signing In…</span>
          ) : (
            <>
              <span>Log In</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>

        {/* Switch Link */}
        <p className="text-center text-xs text-[#71655a] pt-3">
          Don't have an account?{' '}
          <Link to="/register" className="font-bold text-[#b85d19] hover:underline">
            Create one — it's free
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
