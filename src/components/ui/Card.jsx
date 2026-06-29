export default function Card({ as: Component = "section", className = "panel", children, ...props }) {
  return (
    <Component className={className} {...props}>
      {children}
    </Component>
  );
}

