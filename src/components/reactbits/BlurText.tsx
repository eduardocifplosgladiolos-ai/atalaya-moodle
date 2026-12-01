import { useEffect, useState } from 'react';

interface BlurTextProps {
  text: string;
  className?: string;
  delayMs?: number;
}

export function BlurText({ text, className = '', delayMs = 45 }: BlurTextProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const id = requestAnimationFrame(() => setVisible(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const words = text.split(' ');

  return (
    <span className={className}>
      {words.map((word, idx) => (
        <span
          key={idx}
          className="inline-block transition-all duration-500 ease-out"
          style={{
            transitionDelay: `${idx * delayMs}ms`,
            opacity: visible ? 1 : 0,
            filter: visible ? 'blur(0px)' : 'blur(8px)',
            transform: visible ? 'translateY(0)' : 'translateY(8px)',
          }}
        >
          {word}
          {idx < words.length - 1 ? '\u00A0' : ''}
        </span>
      ))}
    </span>
  );
}
