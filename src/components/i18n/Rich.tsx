import { Fragment } from "react";

// A translated sentence with links or bold words in it: the dictionary keeps {name} spots and
// the elements are put in their place, wherever the language puts them in the sentence.
// <Rich text={t("Thank you, {name}!")} values={{ name: <strong>{guest}</strong> }} />
export default function Rich({ text, values }: { text: string; values: Record<string, React.ReactNode> }) {
  return (
    <>
      {text.split(/(\{\w+\})/).map((part, i) => {
        const key = part.match(/^\{(\w+)\}$/)?.[1];
        return <Fragment key={i}>{key && key in values ? values[key] : part}</Fragment>;
      })}
    </>
  );
}
