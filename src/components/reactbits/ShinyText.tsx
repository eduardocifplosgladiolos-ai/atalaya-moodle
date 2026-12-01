interface ShinyTextProps {
  text: string;
  className?: string;
}

export function ShinyText({ text, className = '' }: ShinyTextProps) {
  return (
    <span className={`shiny-text inline-block ${className}`}>
      {text}
    </span>
  );
}
