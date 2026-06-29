export default function Modal({ children, className = "modal", ...props }) {
  return (
    <div className={className} {...props}>
      {children}
    </div>
  );
}

