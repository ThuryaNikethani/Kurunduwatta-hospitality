import { notFound } from "next/navigation";

// Any other address shows the website's "Page not found" page, in the visitor's language
export default function Missing() {
  notFound();
}
