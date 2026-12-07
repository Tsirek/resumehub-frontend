import Markdown from "react-markdown";
import { cn } from "../../lib/utils";

export function ReportMarkdown({ text, className }: { text: string; className?: string }) {
  return (
    <div
      className={cn(
        "space-y-3 break-words leading-relaxed [&_p]:whitespace-pre-line",
        "[&_h1]:mt-6 [&_h1]:text-2xl [&_h1]:font-semibold",
        "[&_h2]:mt-5 [&_h2]:text-xl [&_h2]:font-semibold",
        "[&_h3]:mt-4 [&_h3]:text-lg [&_h3]:font-semibold",
        "[&_:is(h4,h5,h6)]:font-semibold [&_strong]:font-semibold",
        "[&_ul]:list-disc [&_ol]:list-decimal [&_:is(ul,ol)]:space-y-2 [&_:is(ul,ol)]:pl-5",
        "[&_blockquote]:border-l-2 [&_blockquote]:border-line [&_blockquote]:pl-3 [&_blockquote]:text-muted",
        "[&_a]:text-primary [&_a]:underline [&_pre]:overflow-x-auto",
        className,
      )}
    >
      <Markdown skipHtml disallowedElements={["img"]}>{text}</Markdown>
    </div>
  );
}
