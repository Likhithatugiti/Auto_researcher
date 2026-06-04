import { useRoute, Link } from "wouter";
import { 
  useGetResearchSession, 
  useListResearchSteps,
} from "@workspace/api-client-react";
import { ChevronLeft, Terminal, AlertCircle, Download, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TraceViewer } from "@/components/TraceViewer";
import { ReportViewer } from "@/components/ReportViewer";
import { Skeleton } from "@/components/ui/skeleton";
import { downloadMarkdown, printReportAsPdf } from "@/lib/exportReport";

export default function Session() {
  const [, params] = useRoute("/session/:id");
  const id = Number(params?.id);

  const { data: session, isLoading: isLoadingSession, isError: isSessionError } = useGetResearchSession(id, {
    query: {
      refetchInterval: (query) => {
        const status = query.state.data?.status;
        return status === "running" || status === "pending" ? 2000 : false;
      }
    }
  });

  const { data: steps, isLoading: isLoadingSteps } = useListResearchSteps(id, {
    query: {
      refetchInterval: () => {
        return session?.status === "running" || session?.status === "pending" ? 2000 : false;
      }
    }
  });

  const canExport = session?.status === "completed" && !!session?.report;

  function handleMarkdownExport() {
    if (!session?.report || !session?.question) return;
    downloadMarkdown(session.question, session.report);
  }

  function handlePdfExport() {
    if (!session?.report || !session?.question) return;
    printReportAsPdf(session.question, session.report);
  }

  if (isSessionError) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="text-center space-y-4 max-w-md">
          <AlertCircle className="w-12 h-12 text-destructive mx-auto" />
          <h2 className="text-xl font-bold">Session not found</h2>
          <p className="text-muted-foreground">This research session may have been deleted or doesn't exist.</p>
          <Link href="/" className="inline-block mt-4">
            <Button variant="outline">Return Home</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] bg-background text-foreground flex flex-col">
      <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-md border-b border-border px-4 py-3">
        <div className="max-w-7xl mx-auto flex items-center gap-4">
          <Link href="/">
            <Button variant="ghost" size="icon" className="shrink-0" data-testid="button-back">
              <ChevronLeft className="w-5 h-5" />
            </Button>
          </Link>

          <div className="flex-1 min-w-0">
            {isLoadingSession ? (
              <Skeleton className="h-6 w-2/3" />
            ) : (
              <h1 className="text-sm font-mono truncate text-muted-foreground flex items-center gap-2">
                <Terminal className="w-4 h-4 shrink-0 text-primary" />
                <span className="text-foreground font-semibold truncate">{session?.question}</span>
              </h1>
            )}
          </div>

          <div className="shrink-0 flex items-center gap-3">
            {/* Export buttons — only visible when report is ready */}
            {canExport && (
              <div className="flex items-center gap-2" data-testid="export-actions">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleMarkdownExport}
                  className="h-8 gap-1.5 text-xs font-mono"
                  data-testid="button-export-markdown"
                >
                  <Download className="w-3.5 h-3.5" />
                  .md
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handlePdfExport}
                  className="h-8 gap-1.5 text-xs font-mono"
                  data-testid="button-export-pdf"
                >
                  <FileText className="w-3.5 h-3.5" />
                  PDF
                </Button>
              </div>
            )}

            {/* Status badge */}
            <div className="text-xs font-mono">
              {session?.status === "running" || session?.status === "pending" ? (
                <span className="flex items-center gap-2 text-primary" data-testid="status-active">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
                  </span>
                  AGENT ACTIVE
                </span>
              ) : session?.status === "failed" ? (
                <span className="text-destructive" data-testid="status-failed">FAILED</span>
              ) : (
                <span className="text-green-500" data-testid="status-completed">COMPLETED</span>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-7xl mx-auto p-4 md:p-6 grid grid-cols-1 lg:grid-cols-2 gap-6 items-start h-full">
        {/* Trace Panel - Left Column */}
        <div className="flex flex-col gap-4 h-[calc(100vh-8rem)] lg:sticky lg:top-24">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-widest text-muted-foreground">Reasoning Trace</h2>
          </div>
          <div className="flex-1 overflow-hidden rounded-xl border border-border bg-card shadow-lg flex flex-col">
            <TraceViewer 
              steps={steps || []} 
              isLoading={isLoadingSteps} 
              status={session?.status} 
            />
          </div>
        </div>

        {/* Report Panel - Right Column */}
        <div className="flex flex-col gap-4 min-h-[calc(100vh-8rem)]">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-widest text-muted-foreground">Synthesis Report</h2>
          </div>
          <div className="flex-1 rounded-xl border border-border bg-card shadow-lg p-6 md:p-8">
            <ReportViewer 
              report={session?.report} 
              status={session?.status} 
            />
          </div>
        </div>
      </main>
    </div>
  );
}
