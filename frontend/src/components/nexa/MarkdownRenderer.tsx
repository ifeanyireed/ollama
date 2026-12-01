"use client";

import React, { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Check, Copy } from "lucide-react";

interface MarkdownRendererProps {
  content: string;
  isUser?: boolean;
}

const CodeBlock = ({
  inline,
  className,
  children,
  isUser,
  ...props
}: {
  inline?: boolean;
  className?: string;
  children?: React.ReactNode;
  isUser?: boolean;
  [key: string]: any;
}) => {
  const [copied, setCopied] = useState(false);
  const match = /language-(\w+)/.exec(className || "");
  const codeText = String(children).replace(/\n$/, "");

  if (inline || !match && !String(children).includes("\n")) {
    return (
      <code
        className={`px-2 py-0.5 rounded-full text-xs font-mono font-medium ${
          isUser
            ? "bg-white/20 text-white"
            : "bg-black/5 dark:bg-white/10 text-[#0069FF] dark:text-[#3B82F6]"
        }`}
        {...props}
      >
        {children}
      </code>
    );
  }

  const handleCopy = () => {
    navigator.clipboard.writeText(codeText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="relative my-2.5 rounded-2xl border border-[var(--nexa-border)] bg-black/5 dark:bg-black/40 overflow-hidden group">
      <div className="flex items-center justify-between px-3 py-1.5 bg-black/5 dark:bg-white/5 border-b border-[var(--nexa-border)] text-[11px] text-[var(--nexa-text-muted)]">
        <span className="font-mono uppercase">{match ? match[1] : "code"}</span>
        <button
          onClick={handleCopy}
          type="button"
          className="flex items-center gap-1 px-2 py-0.5 rounded-full hover:bg-black/5 dark:hover:bg-white/10 hover:text-[var(--nexa-text-primary)] transition-colors"
          title="Copy code"
        >
          {copied ? (
            <>
              <Check className="w-3 h-3 text-[#0E9F6E]" />
              <span className="text-[10px] text-[#0E9F6E]">Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3 h-3" />
              <span className="text-[10px]">Copy</span>
            </>
          )}
        </button>
      </div>
      <pre className="p-3 overflow-x-auto text-xs font-mono leading-relaxed">
        <code className={className} {...props}>
          {children}
        </code>
      </pre>
    </div>
  );
};

export const MarkdownRenderer = ({ content, isUser = false }: MarkdownRendererProps) => {
  return (
    <div
      className={`markdown-content text-sm leading-relaxed ${
        isUser ? "text-white" : "text-[var(--nexa-text-primary)]"
      }`}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          p: ({ children }) => <p className="mb-2 last:mb-0 leading-relaxed">{children}</p>,
          h1: ({ children }) => (
            <h1 className="text-base font-bold mt-3 mb-1.5 pb-1 border-b border-[var(--nexa-border)]/50">
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2 className="text-sm font-bold mt-2.5 mb-1 text-[var(--nexa-text-primary)]">
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="text-xs font-bold mt-2 mb-1 text-[var(--nexa-text-secondary)]">
              {children}
            </h3>
          ),
          ul: ({ children }) => (
            <ul className="list-disc pl-5 my-1.5 space-y-0.5">{children}</ul>
          ),
          ol: ({ children }) => (
            <ol className="list-decimal pl-5 my-1.5 space-y-0.5">{children}</ol>
          ),
          li: ({ children }) => <li className="leading-relaxed">{children}</li>,
          blockquote: ({ children }) => (
            <blockquote
              className={`border-l-3 pl-3 py-1 my-2 italic rounded-r-lg ${
                isUser
                  ? "border-white/50 bg-white/10 text-white/90"
                  : "border-[#0069FF] bg-[#0069FF]/5 text-[var(--nexa-text-secondary)]"
              }`}
            >
              {children}
            </blockquote>
          ),
          hr: () => (
            <hr
              className={`my-2.5 border-t ${
                isUser ? "border-white/20" : "border-[var(--nexa-border)]"
              }`}
            />
          ),
          strong: ({ children }) => (
            <strong className="font-semibold">{children}</strong>
          ),
          em: ({ children }) => <em className="italic">{children}</em>,
          a: ({ href, children }) => (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className={`underline underline-offset-2 ${
                isUser ? "text-white hover:text-white/80" : "text-[#0069FF] hover:text-[#257CFF]"
              }`}
            >
              {children}
            </a>
          ),
          table: ({ children }) => (
            <div className="overflow-x-auto my-2.5 rounded-lg border border-[var(--nexa-border)]">
              <table className="min-w-full divide-y divide-[var(--nexa-border)] text-xs">
                {children}
              </table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="bg-black/5 dark:bg-white/5 font-semibold text-left">
              {children}
            </thead>
          ),
          tbody: ({ children }) => (
            <tbody className="divide-y divide-[var(--nexa-border)]">{children}</tbody>
          ),
          tr: ({ children }) => <tr>{children}</tr>,
          th: ({ children }) => <th className="px-3 py-2 text-left font-semibold">{children}</th>,
          td: ({ children }) => <td className="px-3 py-2">{children}</td>,
          code: ({ node, className, children, ...props }) => (
            <CodeBlock className={className} isUser={isUser} {...props}>
              {children}
            </CodeBlock>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
};
