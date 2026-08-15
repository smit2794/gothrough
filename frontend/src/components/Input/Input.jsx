import './Input.css';

export default function Input({
  label,
  id,
  type = 'text',
  value,
  onChange,
  placeholder,
  error,
  required = false,
  disabled = false,
  icon,
  ...props
}) {
  return (
    <div className={`gt-input-group ${error ? 'gt-input-group--error' : ''}`}>
      {label && (
        <label className="gt-input-label" htmlFor={id}>
          {label}
          {required && <span className="gt-input-required">*</span>}
        </label>
      )}
      <div className="gt-input-wrapper">
        {icon && <span className="gt-input-icon">{icon}</span>}
        <input
          id={id}
          type={type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          required={required}
          disabled={disabled}
          className={`gt-input ${icon ? 'gt-input--with-icon' : ''}`}
          autoComplete={type === 'password' ? 'current-password' : 'off'}
          {...props}
        />
      </div>
      {error && <p className="gt-input-error">{error}</p>}
    </div>
  );
}
