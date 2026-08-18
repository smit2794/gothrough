import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, Mail, Phone, Lock, AlertCircle, CheckCircle2, Package, Compass, Bus, ArrowRight } from 'lucide-react';
import API from '../api/axios';
import AuthLayout from '../components/AuthLayout/AuthLayout';

const ROLES = [
  {
    value: 'customer',
    label: 'Customer',
    desc: 'Send & receive parcels',
    icon: Package,
  },
  {
    value: 'driver',
    label: 'Driver',
    desc: 'Deliver parcels on routes',
    icon: Compass,
  },
  {
    value: 'operator',
    label: 'Bus Operator',
    desc: 'Manage buses & cargo',
    icon: Bus,
  },
];

export default function Register() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    mobile: '',
    password: '',
    role: '',
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [serverSuccess, setServerSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { id, value } = e.target;
    let finalVal = value;
    if (id === 'mobile') {
      finalVal = value.replace(/\D/g, '').slice(0, 10);
    }
    setFormData((prev) => ({ ...prev, [id]: finalVal }));
    if (errors[id]) setErrors((prev) => ({ ...prev, [id]: '' }));
    if (serverError) setServerError('');
  };

  const selectRole = (role) => {
    setFormData((prev) => ({ ...prev, role }));
    if (errors.role) setErrors((prev) => ({ ...prev, role: '' }));
  };

  const validate = () => {
    const errs = {};
    if (!formData.name.trim()) errs.name = 'Full name is required';
    if (!formData.email.trim()) {
      errs.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      errs.email = 'Enter a valid email address';
    }
    if (!formData.mobile.trim()) {
      errs.mobile = 'Mobile number is required';
    } else if (!/^[0-9]{10}$/.test(formData.mobile.trim())) {
      errs.mobile = 'Enter a valid 10-digit mobile number';
    }
    if (!formData.password) {
      errs.password = 'Password is required';
    } else if (formData.password.length < 6) {
      errs.password = 'Password must be at least 6 characters';
    }
    if (!formData.role) errs.role = 'Please select a role';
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
    setServerSuccess('');

    try {
      await API.post('/auth/register', {
        name: formData.name.trim(),
        email: formData.email.trim(),
        mobile: formData.mobile.trim(),
        password: formData.password,
        role: formData.role,
      });

      setServerSuccess('Account created successfully! Redirecting to login…');
      setTimeout(() => navigate('/login'), 1500);
    } catch (err) {
      const msg =
        err.response?.data?.message || 'Registration failed. Please try again.';
      setServerError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Create Account"
      subtitle="Join GoThrough and start shipping parcels across intercity bus routes."
    >
      {/* Mode Switcher Tabs */}
      <div className="flex bg-[#f4eee3] p-1 rounded-xl mb-6 border border-[#ebdccb]">
        <button
          type="button"
          onClick={() => navigate('/login')}
          className="flex-1 py-2 text-xs font-semibold uppercase tracking-wider rounded-lg text-[#71655a] hover:text-[#231f20] transition-all cursor-pointer"
        >
          Sign In
        </button>
        <button
          type="button"
          className="flex-1 py-2 text-xs font-bold uppercase tracking-wider rounded-lg bg-white text-[#231f20] shadow-2xs cursor-default"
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

        {serverSuccess && (
          <div className="bg-[#f0fdf4] border border-[#86efac] rounded-xl p-3.5 flex items-center gap-3 text-xs text-[#166534]">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-[#16a34a]" />
            <span>{serverSuccess}</span>
          </div>
        )}

        {/* Role Selector Grid */}
        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-[#8b8075] mb-2">
            SELECT YOUR ROLE <span className="text-[#dc2626]">*</span>
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {ROLES.map((r) => {
              const IconComp = r.icon;
              const isSelected = formData.role === r.value;
              return (
                <button
                  key={r.value}
                  type="button"
                  id={`role-${r.value}`}
                  onClick={() => selectRole(r.value)}
                  className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                    isSelected
                      ? 'bg-[#faebd7] border-[#b85d19] shadow-2xs ring-1 ring-[#b85d19]'
                      : 'bg-white border-[#ebdccb] hover:border-[#cfa784]'
                  }`}
                >
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center mb-2 ${
                    isSelected ? 'bg-[#b85d19] text-white' : 'bg-[#f4eee3] text-[#b85d19]'
                  }`}>
                    <IconComp className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="block text-xs font-bold text-[#231f20]">{r.label}</span>
                    <span className="block text-[10px] text-[#71655a] leading-tight mt-0.5">{r.desc}</span>
                  </div>
                </button>
              );
            })}
          </div>
          {errors.role && (
            <p className="mt-1 text-[11px] text-[#dc2626]">{errors.role}</p>
          )}
        </div>

        {/* Full Name */}
        <div>
          <label 
            htmlFor="name"
            className="block text-[11px] font-bold uppercase tracking-wider text-[#8b8075] mb-1"
          >
            Full Name
          </label>
          <div className="relative">
            <User className="w-4 h-4 text-[#a89c8f] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="name"
              type="text"
              placeholder="e.g. Rahul Mehta"
              value={formData.name}
              onChange={handleChange}
              className={`w-full pl-10 pr-3.5 py-2.5 bg-white border ${
                errors.name ? 'border-[#dc2626]' : 'border-[#e2d6c6]'
              } rounded-xl text-xs text-[#231f20] focus:outline-none focus:ring-2 focus:ring-[#b85d19]/30 focus:border-[#b85d19] transition-all`}
            />
          </div>
          {errors.name && (
            <p className="mt-1 text-[11px] text-[#dc2626]">{errors.name}</p>
          )}
        </div>

        {/* Email Address */}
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
              className={`w-full pl-10 pr-3.5 py-2.5 bg-white border ${
                errors.email ? 'border-[#dc2626]' : 'border-[#e2d6c6]'
              } rounded-xl text-xs text-[#231f20] focus:outline-none focus:ring-2 focus:ring-[#b85d19]/30 focus:border-[#b85d19] transition-all`}
            />
          </div>
          {errors.email && (
            <p className="mt-1 text-[11px] text-[#dc2626]">{errors.email}</p>
          )}
        </div>

        {/* Mobile Number */}
        <div>
          <label 
            htmlFor="mobile"
            className="block text-[11px] font-bold uppercase tracking-wider text-[#8b8075] mb-1"
          >
            Mobile Number
          </label>
          <div className="relative">
            <Phone className="w-4 h-4 text-[#a89c8f] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="mobile"
              type="tel"
              placeholder="10-digit mobile number"
              value={formData.mobile}
              onChange={handleChange}
              className={`w-full pl-10 pr-3.5 py-2.5 bg-white border ${
                errors.mobile ? 'border-[#dc2626]' : 'border-[#e2d6c6]'
              } rounded-xl text-xs text-[#231f20] focus:outline-none focus:ring-2 focus:ring-[#b85d19]/30 focus:border-[#b85d19] transition-all`}
            />
          </div>
          {errors.mobile && (
            <p className="mt-1 text-[11px] text-[#dc2626]">{errors.mobile}</p>
          )}
        </div>

        {/* Password */}
        <div>
          <label 
            htmlFor="password"
            className="block text-[11px] font-bold uppercase tracking-wider text-[#8b8075] mb-1"
          >
            Password
          </label>
          <div className="relative">
            <Lock className="w-4 h-4 text-[#a89c8f] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="password"
              type="password"
              placeholder="At least 6 characters"
              value={formData.password}
              onChange={handleChange}
              className={`w-full pl-10 pr-3.5 py-2.5 bg-white border ${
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
          id="register-submit"
          type="submit"
          disabled={loading}
          className="w-full mt-2 bg-[#b85d19] hover:bg-[#9e4a0e] text-white text-xs font-bold uppercase tracking-wider py-3.5 rounded-xl shadow-sm hover:shadow transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60"
        >
          {loading ? (
            <span>Creating Account…</span>
          ) : (
            <>
              <span>Create Account</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>

        {/* Switch Link */}
        <p className="text-center text-xs text-[#71655a] pt-3">
          Already have an account?{' '}
          <Link to="/login" className="font-bold text-[#b85d19] hover:underline">
            Log in instead
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
