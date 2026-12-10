import React from "react";

interface MessageContentProps {
  text: string;
}

function renderInlineFormatting(line: string): React.ReactNode[] {
  const tokens = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return tokens.map((token, idx) => {
    if (token.startsWith("**") && token.endsWith("**") && token.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-slate-900">
          {token.slice(2, -2)}
        </strong>
      );
    }
    if (token.startsWith("`") && token.endsWith("`") && token.length > 2) {
      return (
        <code
          key={idx}
          className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[13px] text-teal-800"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{token}</React.Fragment>;
  });
}

export function MessageContent({ text }: MessageContentProps) {
  const blocks = text.split(/(```[\s\S]*?```)/g);

  return (
    <div className="space-y-3 text-[15px] leading-[1.7] text-slate-800">
      {blocks.map((block, blockIdx) => {
        if (block.startsWith("```") && block.endsWith("```")) {
          const inner = block.slice(3, -3).replace(/^[a-zA-Z0-9_-]+\n/, "");
          return (
            <pre
              key={blockIdx}
              className="overflow-x-auto rounded-lg border border-slate-200 bg-slate-900 p-4 font-mono text-[13px] leading-relaxed text-slate-100"
            >
              <code>{inner}</code>
            </pre>
          );
        }

        const lines = block.split("\n");
        const elements: React.ReactNode[] = [];
        let listItems: string[] = [];

        const flushList = (keyPrefix: number) => {
          if (listItems.length === 0) return;
          elements.push(
            <ul key={`list-${blockIdx}-${keyPrefix}`} className="list-disc space-y-1.5 pl-5">
              {listItems.map((item, i) => (
                <li key={i}>{renderInlineFormatting(item)}</li>
              ))}
            </ul>
          );
          listItems = [];
        };

        lines.forEach((rawLine, lineIdx) => {
          const line = rawLine.trim();
          if (!line) {
            flushList(lineIdx);
            return;
          }

          if (line.startsWith("- ") || line.startsWith("* ")) {
            listItems.push(line.slice(2));
            return;
          }

          flushList(lineIdx);

          if (line.startsWith("### ")) {
            elements.push(
              <h4 key={`h4-${lineIdx}`} className="pt-1 text-base font-semibold text-slate-900">
                {renderInlineFormatting(line.slice(4))}
              </h4>
            );
          } else if (line.startsWith("## ") || line.startsWith("# ")) {
            const clean = line.replace(/^#{1,3}\s+/, "");
            elements.push(
              <h3 key={`h3-${lineIdx}`} className="pt-1 text-lg font-semibold text-slate-900">
                {renderInlineFormatting(clean)}
              </h3>
            );
          } else {
            elements.push(
              <p key={`p-${lineIdx}`} className="whitespace-pre-wrap">
                {renderInlineFormatting(rawLine)}
              </p>
            );
          }
        });

        flushList(lines.length);

        return <React.Fragment key={blockIdx}>{elements}</React.Fragment>;
      })}
    </div>
  );
}
