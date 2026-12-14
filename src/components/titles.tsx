import type { CSSProperties, ElementType } from "react";

/** Renders a title word by word so each word can rise in with a CSS stagger. */
export function AnimatedTitle({
  text,
  as: Tag = "h1",
  className,
}: {
  text: string;
  as?: ElementType;
  className?: string;
}) {
  const words = text.split(" ").filter(Boolean);
  return (
    <Tag className={className} aria-label={text}>
      {words.map((word, index) => (
        <span key={`${word}-${index}`} aria-hidden="true">
          <span className="at-word" style={{ "--i": index } as CSSProperties}>
            {word}
          </span>
          {index < words.length - 1 && <span className="at-space" />}
        </span>
      ))}
    </Tag>
  );
}
