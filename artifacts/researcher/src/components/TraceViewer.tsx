import { useEffect, useRef } from "react";
import { ResearchStep, ResearchStepType } from "@workspace/api-client-react";
import { Brain, Search, Eye, Sparkles, CheckCircle2, XCircle, Loader2 } from "lucide-react";

interface TraceViewerProps {
  steps: ResearchStep[];
  isLoading: boolean;
  status?: string;
}

const StepIcon = ({ type }: { type: ResearchStepType }) => {
  switch (type) {
    case "thinking":
      return <Brain className="w-4 h-4 text-purple-400" />;
    case "searching":
      return <Search className="w-4 h-4 text-blue-400" />;
    case "reading":
      return <Eye className="w-4 h-4 text-cyan-400" />;
    case "synthesizing":
      return <Sparkles className="w-4 h-4 text-amber-400" />;
    case "done":
      return <CheckCircle2 className="w-4 h-4 text-green-500" />;
    case "error":
      return <XCircle className="w-4 h-4 text-destructive" />;
    default:
      return <div className="w-4 h-4 rounded-full bg-muted-foreground" />;
  }
};

const StepColor = (type: ResearchStepType) => {
  switch (type) {
    case "thinking": return "border-purple-500/30 bg-purple-500/5";
    case "searching": return "border-blue-500/30 bg-blue-500/5";
    case "reading": return "border-cyan-500/30 bg-cyan-500/5";
    case "synthesizing": return "border-amber-500/30 bg-amber-500/5";
    case "done": return "border-green-500/30 bg-green-500/5";
    case "error": return "border-destructive/30 bg-destructive/5";
    default: return "border-border bg-card";
  }
};

export function TraceViewer({ steps, isLoading, status }: TraceViewerProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [steps]);

  if (isLoading && steps.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center text-muted-foreground p-8">
        <Loader2 className="w-6 h-6 animate-spin mr-2" />
        <span className="font-mono text-sm">Initializing cognitive sequence...</span>
      </div>
    );
  }

  if (steps.length === 0 && status !== "running") {
    return (
      <div className="flex-1 flex items-center justify-center p-8 text-center text-muted-foreground font-mono text-sm">
        No trace recorded.
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-4 font-mono text-sm" ref={scrollRef}>
      {steps.map((step, index) => {
        const isLast = index === steps.length - 1;
        const isRunning = isLast && status === "running" && step.type !== "done" && step.type !== "error";
        
        return (
          <div 
            key={step.id} 
            className={`
              animate-in fade-in slide-in-from-bottom-2 duration-300
              flex gap-3 p-3 rounded-lg border
              ${StepColor(step.type)}
              ${isRunning ? 'ring-1 ring-primary/50 shadow-[0_0_15px_rgba(var(--primary),0.1)]' : ''}
            `}
          >
            <div className="shrink-0 mt-0.5">
              <StepIcon type={step.type} />
            </div>
            <div className="flex-1 space-y-1 overflow-hidden">
              <div className="flex items-center gap-2">
                <span className="uppercase text-xs font-bold tracking-wider opacity-70">
                  {step.type}
                </span>
                {isRunning && (
                  <span className="flex items-center gap-1">
                    <span className="w-1 h-1 rounded-full bg-current animate-bounce" style={{ animationDelay: '0ms' }}></span>
                    <span className="w-1 h-1 rounded-full bg-current animate-bounce" style={{ animationDelay: '150ms' }}></span>
                    <span className="w-1 h-1 rounded-full bg-current animate-bounce" style={{ animationDelay: '300ms' }}></span>
                  </span>
                )}
              </div>
              <div className="text-foreground/90 break-words whitespace-pre-wrap">
                {step.content}
              </div>
              {step.metadata && (
                <div className="mt-2 p-2 rounded bg-background/50 text-xs border border-border/50 break-all text-muted-foreground">
                  {step.metadata}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}