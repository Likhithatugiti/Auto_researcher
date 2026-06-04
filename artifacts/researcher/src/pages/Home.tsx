import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { 
  useCreateResearchSession, 
  useListResearchSessions, 
  useDeleteResearchSession, 
  getListResearchSessionsQueryKey 
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Search, Loader2, ArrowRight, Trash2, Clock, Terminal } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

export default function Home() {
  const [, setLocation] = useLocation();
  const [question, setQuestion] = useState("");
  const queryClient = useQueryClient();

  const createSession = useCreateResearchSession();
  const deleteSession = useDeleteResearchSession();
  
  const { data: sessions, isLoading } = useListResearchSessions();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim()) return;

    createSession.mutate(
      { data: { question } },
      {
        onSuccess: (session) => {
          setLocation(`/session/${session.id}`);
        },
      }
    );
  };

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this research session?")) {
      deleteSession.mutate(
        { id },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getListResearchSessionsQueryKey() });
          },
        }
      );
    }
  };

  const sampleQuestions = [
    "What are the latest developments in solid-state batteries?",
    "Analyze the market size of vertical farming in 2024",
    "How does the transformer architecture compare to RWKV?",
  ];

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col items-center py-20 px-4">
      <div className="w-full max-w-3xl space-y-12">
        <header className="space-y-4 text-center">
          <div className="inline-flex items-center justify-center p-3 bg-primary/10 rounded-xl mb-4">
            <Terminal className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-4xl font-bold tracking-tight font-mono">
            Auto-Researcher
          </h1>
          <p className="text-muted-foreground text-lg max-w-xl mx-auto">
            Autonomous multi-step research agent. Enter a query to begin a live reasoning and synthesis session.
          </p>
        </header>

        <form onSubmit={handleSearch} className="relative group">
          <div className="absolute -inset-1 bg-gradient-to-r from-primary/30 to-primary/10 rounded-2xl blur opacity-25 group-hover:opacity-50 transition duration-500"></div>
          <div className="relative flex items-center bg-card border border-border rounded-xl shadow-2xl overflow-hidden p-2">
            <Search className="w-6 h-6 text-muted-foreground ml-3 mr-2 flex-shrink-0" />
            <Input
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Enter your research question..."
              className="border-0 focus-visible:ring-0 shadow-none text-lg h-14 bg-transparent font-mono"
            />
            <Button 
              type="submit" 
              size="lg" 
              disabled={!question.trim() || createSession.isPending}
              className="rounded-lg px-8"
            >
              {createSession.isPending ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <>
                  <span className="mr-2">Initiate</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </Button>
          </div>
        </form>

        <div className="flex flex-wrap gap-2 justify-center">
          {sampleQuestions.map((q, i) => (
            <button
              key={i}
              onClick={() => setQuestion(q)}
              className="text-xs font-mono px-3 py-1.5 rounded-md bg-secondary/50 hover:bg-secondary text-secondary-foreground border border-border/50 transition-colors"
            >
              {q}
            </button>
          ))}
        </div>

        <div className="pt-12">
          <h2 className="text-xl font-semibold mb-6 flex items-center gap-2">
            <Clock className="w-5 h-5 text-muted-foreground" />
            Recent Sessions
          </h2>
          
          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-24 bg-card/50 rounded-xl animate-pulse border border-border"></div>
              ))}
            </div>
          ) : sessions?.length === 0 ? (
            <div className="text-center py-12 border border-dashed border-border rounded-xl bg-card/30">
              <p className="text-muted-foreground">No recent research sessions found.</p>
            </div>
          ) : (
            <div className="grid gap-4">
              {sessions?.map((session) => (
                <Card key={session.id} className="group hover:border-primary/50 transition-colors bg-card/50 backdrop-blur-sm relative overflow-hidden">
                  {session.status === "running" && (
                    <div className="absolute top-0 left-0 w-1 h-full bg-primary animate-pulse"></div>
                  )}
                  {session.status === "failed" && (
                    <div className="absolute top-0 left-0 w-1 h-full bg-destructive"></div>
                  )}
                  {session.status === "completed" && (
                    <div className="absolute top-0 left-0 w-1 h-full bg-green-500"></div>
                  )}
                  <CardHeader className="p-4 flex flex-row items-start justify-between space-y-0">
                    <div className="space-y-1">
                      <CardTitle className="text-base cursor-pointer hover:text-primary transition-colors" onClick={() => setLocation(`/session/${session.id}`)}>
                        {session.question}
                      </CardTitle>
                      <CardDescription className="flex items-center gap-2 text-xs">
                        <span className="capitalize">{session.status}</span>
                        <span>&bull;</span>
                        <span>{formatDistanceToNow(new Date(session.createdAt))} ago</span>
                      </CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={(e) => {
                          e.stopPropagation();
                          setLocation(`/session/${session.id}`);
                        }}
                        className="opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <ArrowRight className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(session.id);
                        }}
                        className="opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:text-destructive hover:bg-destructive/10"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </CardHeader>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}