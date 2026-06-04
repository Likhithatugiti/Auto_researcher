import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Skeleton } from "@/components/ui/skeleton";
import { FileText, AlertTriangle } from "lucide-react";

interface ReportViewerProps {
  report?: string | null;
  status?: string;
}

export function ReportViewer({ report, status }: ReportViewerProps) {
  if (status === "failed") {
    return (
      <div className="h-full flex flex-col items-center justify-center text-center space-y-4 p-8">
        <div className="p-4 rounded-full bg-destructive/10">
          <AlertTriangle className="w-8 h-8 text-destructive" />
        </div>
        <h3 className="font-semibold text-lg">Report Generation Failed</h3>
        <p className="text-muted-foreground max-w-sm">
          The agent encountered a critical error during the research process and could not synthesize a final report.
        </p>
      </div>
    );
  }

  if (status === "running" || status === "pending" || (!report && status !== "completed")) {
    return (
      <div className="h-full space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-8 w-3/4" />
          <Skeleton className="h-4 w-1/4" />
        </div>
        <div className="space-y-4 pt-4">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-4/5" />
        </div>
        <div className="space-y-4 pt-8">
          <Skeleton className="h-6 w-1/3" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-2/3" />
        </div>
        <div className="absolute inset-0 flex items-center justify-center bg-card/40 backdrop-blur-[1px]">
          <div className="bg-background/80 border border-border px-6 py-3 rounded-full flex items-center gap-3 shadow-xl animate-in fade-in slide-in-from-bottom-4">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-primary"></span>
            </span>
            <span className="font-mono text-sm font-medium tracking-wide">SYNTHESIZING REPORT...</span>
          </div>
        </div>
      </div>
    );
  }

  if (!report) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-center space-y-4 p-8 text-muted-foreground">
        <FileText className="w-12 h-12 opacity-20" />
        <p className="font-mono text-sm">No report generated.</p>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto animate-in fade-in duration-700">
      <article className="prose prose-invert prose-slate max-w-none 
        prose-headings:font-sans prose-headings:font-bold prose-headings:tracking-tight
        prose-h1:text-3xl prose-h2:text-2xl prose-h3:text-xl
        prose-a:text-primary prose-a:no-underline hover:prose-a:underline
        prose-code:font-mono prose-code:text-primary/90 prose-code:bg-primary/10 prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded-md
        prose-pre:bg-muted prose-pre:border prose-pre:border-border
        prose-strong:text-foreground
        prose-li:marker:text-primary/50
        prose-blockquote:border-l-primary/50 prose-blockquote:bg-muted/30 prose-blockquote:py-1 prose-blockquote:pr-4 prose-blockquote:not-italic
        pb-20
      ">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>
          {report}
        </ReactMarkdown>
      </article>
    </div>
  );
}