export default function Button({ children, className = "secondary-btn", type = "button", ...props }) {
  return (
    <button className={className} type={type} {...props}>
      {children}
    </button>
  );
}

