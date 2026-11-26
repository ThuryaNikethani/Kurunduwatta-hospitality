import { Fragment } from "react";

// Shows the words between *asterisks* in the given style, e.g. "Wake up in a *tea garden*".
export default function Emphasis({ text, className }: { text: string; className: string }) {
  return (
    <>
      {text.split("*").map((part, i) => (
        <Fragment key={i}>{i % 2 ? <span className={className}>{part}</span> : part}</Fragment>
      ))}
    </>
  );
}
