export default function Badge({ children, className = "status-pill", ...props }) {
  return (
    <span className={className} {...props}>
      {children}
    </span>
  );
}

