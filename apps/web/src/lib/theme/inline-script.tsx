/**
 * A script that runs while the HTML is parsed (before paint). On the client it renders as
 * `text/plain`, so React does not warn about rendering <script> and nothing re-executes.
 */
export function InlineScript({ html }: { html: string }) {
  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
