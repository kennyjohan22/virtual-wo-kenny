export default function Input({ label, className = "field", ...props }) {
  if (!label) return <input {...props} />;

  return (
    <label className={className}>
      <span>{label}</span>
      <input {...props} />
    </label>
  );
}

