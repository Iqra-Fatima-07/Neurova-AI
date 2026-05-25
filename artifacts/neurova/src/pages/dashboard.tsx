import { useState, useEffect, useRef } from 'react';
import { useLocation } from 'wouter';
import { useQueryClient } from '@tanstack/react-query';
import {
  useGetMe, getGetMeQueryKey,
  useLogout,
  useGetSettings, getGetSettingsQueryKey, useUpdateSettings,
  useRunPipeline,
  useGetHistory, getGetHistoryQueryKey, useClearHistory,
  useTestApiKey, useSaveApiKey,
} from '@workspace/api-client-react';
import { Brain } from '@/components/Brain';
import { CursorParticles } from '@/components/CursorParticles';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import {
  BrainCircuit, Search, BookOpen, PenLine, ShieldCheck, Database,
  Key, Sun, Moon, Zap, Trash2, LogOut, Menu, X, Send,
  ChevronDown, ChevronRight, Clock, CheckCircle2, XCircle,
  SkipForward, Loader2, Eye, EyeOff, Cpu,
} from 'lucide-react';

type Theme = 'dark' | 'light' | 'neon';
type Provider = 'default' | 'openrouter' | 'openai' | 'groq' | 'anthropic' | 'gemini';

interface AgentLog {
  agent: 'search' | 'reader' | 'writer' | 'critic';
  status: 'running' | 'completed' | 'skipped' | 'error';
  output?: string;
  durationMs?: number;
}

interface HistoryItem {
  id: number;
  query: string;
  finalOutput: string;
  agentLogs: AgentLog[];
  totalDurationMs: number;
  createdAt: string;
}

const PROVIDERS: { value: Provider; label: string; placeholder: string; hint: string }[] = [
  { value: 'default',    label: 'Default (OpenRouter)', placeholder: '',           hint: 'Built-in OpenRouter key — works immediately' },
  { value: 'openrouter', label: 'OpenRouter (Own Key)',  placeholder: 'sk-or-...', hint: '200+ models via unified API' },
  { value: 'openai',     label: 'OpenAI',               placeholder: 'sk-...',     hint: 'GPT-4o mini' },
  { value: 'groq',       label: 'Groq',                 placeholder: 'gsk_...',    hint: 'Llama 3 · ultra-fast inference' },
  { value: 'anthropic',  label: 'Anthropic',            placeholder: 'sk-ant-...', hint: 'Claude 3 Haiku' },
  { value: 'gemini',     label: 'Google Gemini',        placeholder: 'AIza...',    hint: 'Gemini 1.5 Flash' },
];

const AGENT_ICONS: Record<string, React.ReactNode> = {
  search: <Search className="w-3.5 h-3.5" />,
  reader: <BookOpen className="w-3.5 h-3.5" />,
  writer: <PenLine className="w-3.5 h-3.5" />,
  critic: <ShieldCheck className="w-3.5 h-3.5" />,
};

const STATUS_ICONS: Record<string, React.ReactNode> = {
  completed: <CheckCircle2 className="w-3.5 h-3.5 text-green-400" />,
  running: <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />,
  skipped: <SkipForward className="w-3.5 h-3.5 text-muted-foreground" />,
  error: <XCircle className="w-3.5 h-3.5 text-destructive" />,
};

function applyTheme(theme: Theme) {
  const r = document.documentElement;
  r.classList.remove('dark', 'neon');
  if (theme === 'dark') r.classList.add('dark');
  if (theme === 'neon') r.classList.add('neon');
}

function AgentLogCard({ log }: { log: AgentLog }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-lg border border-border bg-card/50 p-3 text-sm">
      <button onClick={() => setOpen(!open)} className="flex w-full items-center gap-2 text-left">
        <span className="text-muted-foreground">{AGENT_ICONS[log.agent]}</span>
        <span className="font-medium capitalize flex-1">{log.agent} Agent</span>
        {STATUS_ICONS[log.status]}
        <Badge variant="outline" className="text-xs ml-1 capitalize">{log.status}</Badge>
        {(log.durationMs ?? 0) > 0 && <span className="text-xs text-muted-foreground">{log.durationMs}ms</span>}
        {log.output && (open ? <ChevronDown className="w-3.5 h-3.5 ml-1" /> : <ChevronRight className="w-3.5 h-3.5 ml-1" />)}
      </button>
      {open && log.output && (
        <p className="mt-2 text-muted-foreground text-xs leading-relaxed border-t border-border pt-2 whitespace-pre-wrap">{log.output}</p>
      )}
    </div>
  );
}

function ConversationItem({ item }: { item: HistoryItem }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <p className="font-medium text-sm leading-snug">{item.query}</p>
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground shrink-0">
          <Clock className="w-3 h-3" />
          <span>{new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
        </div>
      </div>
      <div className="text-sm text-muted-foreground line-clamp-3 leading-relaxed whitespace-pre-wrap">{item.finalOutput}</div>
      {item.agentLogs.length > 0 && (
        <button onClick={() => setOpen(!open)} className="flex items-center gap-1.5 text-xs text-primary hover:underline">
          {open ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
          {open ? 'Hide' : 'Show'} pipeline ({item.agentLogs.filter(l => l.status !== 'skipped').length} agents)
        </button>
      )}
      {open && <div className="space-y-2 pt-1">{item.agentLogs.map((log, i) => <AgentLogCard key={i} log={log} />)}</div>}
      <div className="text-xs text-muted-foreground">{item.totalDurationMs}ms total</div>
    </div>
  );
}


export default function Dashboard() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [query, setQuery] = useState('');
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [apiKeyValid, setApiKeyValid] = useState<boolean | null>(null);
  const [provider, setProvider] = useState<Provider>('default');
  const [providerOpen, setProviderOpen] = useState(false);
  const [activeResult, setActiveResult] = useState<{ finalOutput: string; agentLogs: AgentLog[]; totalDurationMs: number; query: string; } | null>(null);
  const [searchEnabled, setSearchEnabled] = useState(true);
  const [readerEnabled, setReaderEnabled] = useState(true);
  const [writerEnabled, setWriterEnabled] = useState(true);
  const [criticEnabled, setCriticEnabled] = useState(false);
  const [memoryEnabled, setMemoryEnabled] = useState(true);
  const [brainEnabled, setBrainEnabled] = useState(true);
  const [theme, setTheme] = useState<Theme>('dark');

  const me = useGetMe({ query: { queryKey: getGetMeQueryKey() } });
  const settings = useGetSettings({ query: { queryKey: getGetSettingsQueryKey() } });
  const history = useGetHistory({ limit: 10 }, { query: { queryKey: getGetHistoryQueryKey({ limit: 10 }), enabled: memoryEnabled } });

  const logoutMutation = useLogout();
  const updateSettings = useUpdateSettings();
  const runPipeline = useRunPipeline();
  const clearHistory = useClearHistory();
  const testApiKey = useTestApiKey();
  const saveApiKey = useSaveApiKey();

  const scrollRef = useRef<HTMLDivElement>(null);
  const providerRef = useRef<HTMLDivElement>(null);

  useEffect(() => { if (me.isError) setLocation('/login'); }, [me.isError, setLocation]);
  useEffect(() => { document.documentElement.classList.add('dark'); }, []);
  useEffect(() => {
    if (!settings.data) return;
    const s = settings.data;
    setSearchEnabled(s.searchEnabled);
    setReaderEnabled(s.readerEnabled);
    setWriterEnabled(s.writerEnabled);
    setCriticEnabled(s.criticEnabled);
    setMemoryEnabled(s.memoryEnabled);
    setBrainEnabled(s.brainEnabled);
    setTheme(s.theme as Theme);
    applyTheme(s.theme as Theme);
  }, [settings.data]);
  useEffect(() => { if (activeResult && scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight; }, [activeResult]);
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (providerRef.current && !providerRef.current.contains(e.target as Node)) setProviderOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const persist = (update: Record<string, unknown>) => updateSettings.mutate({ data: update } as never);
  const handleTheme = (t: Theme) => { setTheme(t); applyTheme(t); persist({ theme: t }); };
  const handleToggle = (key: string, value: boolean) => {
    const map: Record<string, React.Dispatch<React.SetStateAction<boolean>>> = {
      search: setSearchEnabled, reader: setReaderEnabled, writer: setWriterEnabled, critic: setCriticEnabled, memory: setMemoryEnabled, brain: setBrainEnabled,
    };
    map[key]?.(value);
    persist({ [`${key}Enabled`]: value });
  };

  const handleSubmit = () => {
    if (!query.trim() || runPipeline.isPending) return;
    const q = query.trim();
    setQuery('');
    setActiveResult(null);
    const payload: { query: string; agents: { searchEnabled: boolean; readerEnabled: boolean; writerEnabled: boolean; criticEnabled: boolean; memoryEnabled: boolean }; apiKey?: string; apiProvider?: 'openrouter' | 'openai' | 'groq' | 'anthropic' | 'gemini'; } = {
      query: q,
      agents: { searchEnabled, readerEnabled, writerEnabled, criticEnabled, memoryEnabled },
    };
    if (provider !== 'default' && apiKeyInput) {
      payload.apiKey = apiKeyInput;
      payload.apiProvider = provider;
    }
    runPipeline.mutate({ data: payload as never }, {
      onSuccess: (result) => {
        setActiveResult({ finalOutput: result.finalOutput, agentLogs: result.agentLogs as AgentLog[], totalDurationMs: result.totalDurationMs, query: result.query });
        if (memoryEnabled) queryClient.invalidateQueries({ queryKey: getGetHistoryQueryKey({ limit: 10 }) });
      },
      onError: (error: unknown) => toast({
        title: 'Pipeline failed',
        description: error instanceof Error ? error.message : 'An error occurred running the agent pipeline.',
        variant: 'destructive',
      }),
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSubmit(); }
  };
  const handleLogout = () => logoutMutation.mutate(undefined, { onSuccess: () => { queryClient.clear(); setLocation('/login'); } });
  const handleTestKey = () => {
    if (!apiKeyInput) return;
    testApiKey.mutate({ data: { apiKey: apiKeyInput } }, { onSuccess: (r) => {
      setApiKeyValid(r.valid);
      toast({ title: r.valid ? 'Key valid' : 'Key invalid', description: r.message, variant: r.valid ? 'default' : 'destructive' });
    } });
  };
  const handleSaveKey = () => {
    if (!apiKeyInput) return;
    saveApiKey.mutate({ data: { apiKey: apiKeyInput } }, { onSuccess: () => toast({ title: 'API key saved', description: 'Active for this session.' }) });
  };
  const handleClearMemory = () => clearHistory.mutate(undefined, { onSuccess: () => { queryClient.invalidateQueries({ queryKey: getGetHistoryQueryKey({ limit: 10 }) }); setActiveResult(null); toast({ title: 'Memory cleared' }); } });

  const selectedProvider = PROVIDERS.find(p => p.value === provider)!;
  const isThinking = runPipeline.isPending;

  if (me.isLoading) return <div className="min-h-screen bg-background flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;

  return (
    <>
      <CursorParticles theme={theme} />
      <div className="min-h-screen bg-background text-foreground flex overflow-hidden">
        {sidebarOpen && <div className="fixed inset-0 bg-black/50 z-20 md:hidden" onClick={() => setSidebarOpen(false)} />}
        <aside className={`fixed md:relative inset-y-0 left-0 z-30 w-72 flex flex-col bg-card border-r border-border transition-transform duration-300 ease-in-out ${sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}>
          <div className="flex items-center gap-3 px-5 py-5 border-b border-border">
            <div className="w-8 h-8 rounded-lg bg-primary/15 border border-primary/30 flex items-center justify-center"><BrainCircuit className="w-4 h-4 text-primary" /></div>
            <div className="flex-1 min-w-0"><p className="font-bold text-sm tracking-widest uppercase">NEUROVA</p><p className="text-xs text-muted-foreground truncate">Think. Search. Build. Evolve.</p></div>
            <button onClick={() => setSidebarOpen(false)} className="md:hidden p-1 rounded text-muted-foreground hover:text-foreground"><X className="w-4 h-4" /></button>
          </div>
          <ScrollArea className="flex-1"><div className="p-4 space-y-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">Agent Pipeline</p>
              <div className="space-y-3">
                {[
                  { key: 'search', label: 'Search Agent', icon: <Search className="w-3.5 h-3.5" />, value: searchEnabled },
                  { key: 'reader', label: 'Reader Agent', icon: <BookOpen className="w-3.5 h-3.5" />, value: readerEnabled },
                  { key: 'writer', label: 'Writer Agent', icon: <PenLine className="w-3.5 h-3.5" />, value: writerEnabled },
                  { key: 'critic', label: 'Critic Agent', icon: <ShieldCheck className="w-3.5 h-3.5" />, value: criticEnabled },
                ].map(({ key, label, icon, value }) => (<div key={key} className="flex items-center justify-between"><div className="flex items-center gap-2"><span className={value ? 'text-primary' : 'text-muted-foreground'}>{icon}</span><Label htmlFor={`sw-${key}`} className="text-sm cursor-pointer">{label}</Label></div><Switch id={`sw-${key}`} checked={value} onCheckedChange={v => handleToggle(key, v)} /></div>))}
              </div>
            </div>
            <Separator />
            <div className="space-y-3">
              {[
                { key: 'memory', label: 'Memory', icon: <Database className="w-3.5 h-3.5" />, value: memoryEnabled },
                { key: 'brain', label: 'Neural Brain', icon: <BrainCircuit className="w-3.5 h-3.5" />, value: brainEnabled },
              ].map(({ key, label, icon, value }) => (<div key={key} className="flex items-center justify-between"><div className="flex items-center gap-2"><span className={value ? 'text-primary' : 'text-muted-foreground'}>{icon}</span><Label htmlFor={`sw-${key}`} className="text-sm cursor-pointer">{label}</Label></div><Switch id={`sw-${key}`} checked={value} onCheckedChange={v => handleToggle(key, v)} /></div>))}
            </div>
            <Separator />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3 flex items-center gap-1.5"><Cpu className="w-3 h-3" /> API Configuration</p>
              <div className="space-y-2">
                <div ref={providerRef} className="relative">
                  <button onClick={() => setProviderOpen(!providerOpen)} className="w-full flex items-center justify-between gap-2 rounded-lg border border-border bg-background/60 px-3 py-2 text-sm hover:bg-muted/40 transition-colors">
                    <span className="truncate">{selectedProvider.label}</span>
                    <ChevronDown className={`w-3.5 h-3.5 text-muted-foreground shrink-0 transition-transform ${providerOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {providerOpen && <div className="absolute z-50 w-full mt-1 rounded-lg border border-border bg-card shadow-lg overflow-hidden">{PROVIDERS.map(p => <button key={p.value} onClick={() => { setProvider(p.value); setProviderOpen(false); setApiKeyValid(null); }} className={`w-full flex flex-col items-start px-3 py-2.5 text-sm hover:bg-muted/50 transition-colors ${provider === p.value ? 'bg-primary/10 text-primary' : ''}`}><span className="font-medium">{p.label}</span><span className="text-xs text-muted-foreground">{p.hint}</span></button>)}</div>}
                </div>
                {provider !== 'default' && <div className="space-y-2"><div className="relative"><Input type={showKey ? 'text' : 'password'} placeholder={selectedProvider.placeholder} value={apiKeyInput} onChange={e => { setApiKeyInput(e.target.value); setApiKeyValid(null); }} className="text-xs pr-8 bg-background/60" /><button onClick={() => setShowKey(!showKey)} className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">{showKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}</button></div>{apiKeyValid !== null && <Badge variant={apiKeyValid ? 'default' : 'destructive'} className="text-xs w-full justify-center">{apiKeyValid ? 'Key validated' : 'Invalid key'}</Badge>}<div className="flex gap-2"><Button variant="outline" size="sm" className="flex-1 text-xs" onClick={handleTestKey} disabled={!apiKeyInput || testApiKey.isPending}>{testApiKey.isPending ? <Loader2 className="w-3 h-3 animate-spin" /> : <Key className="w-3 h-3 mr-1" />}Test</Button><Button size="sm" className="flex-1 text-xs" onClick={handleSaveKey} disabled={!apiKeyInput || saveApiKey.isPending}>Save</Button></div></div>}
                {provider === 'default' && <p className="text-xs text-muted-foreground leading-relaxed">System key active. Select a provider above to use your own key.</p>}
              </div>
            </div>
            <Separator />
            <div><p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">Theme</p><div className="flex gap-2">{([{ value: 'dark', label: 'Dark', icon: <Moon className="w-3 h-3" /> }, { value: 'light', label: 'Light', icon: <Sun className="w-3 h-3" /> }, { value: 'neon', label: 'Neon', icon: <Zap className="w-3 h-3" /> }] as const).map(({ value, label, icon }) => <Button key={value} variant={theme === value ? 'default' : 'outline'} size="sm" className="flex-1 text-xs gap-1" onClick={() => handleTheme(value)}>{icon}{label}</Button>)}</div></div>
            <Separator />
            <Button variant="outline" size="sm" className="w-full text-xs justify-start gap-2" onClick={handleClearMemory} disabled={clearHistory.isPending}><Trash2 className="w-3.5 h-3.5 text-muted-foreground" />Clear Memory</Button>
          </div></ScrollArea>
          <div className="p-4 border-t border-border"><div className="flex items-center gap-3"><div className="w-7 h-7 rounded-full bg-primary/20 flex items-center justify-center text-xs font-bold text-primary">{me.data?.email?.[0]?.toUpperCase() ?? '?'}</div><span className="text-xs text-muted-foreground flex-1 truncate">{me.data?.email}</span><Button variant="ghost" size="icon" className="h-7 w-7" onClick={handleLogout}><LogOut className="w-3.5 h-3.5" /></Button></div></div>
        </aside>
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          <div className="md:hidden flex items-center gap-3 px-4 py-3 border-b border-border"><button onClick={() => setSidebarOpen(true)} className="p-1.5 rounded-lg hover:bg-muted"><Menu className="w-5 h-5" /></button><span className="font-bold text-sm tracking-widest uppercase">NEUROVA</span></div>
          <div ref={scrollRef} className="flex-1 overflow-y-auto">
            {brainEnabled && <div className="relative flex items-center justify-center border-b border-border/40 overflow-hidden"><div className="absolute inset-0 bg-gradient-to-b from-primary/5 via-transparent to-transparent pointer-events-none" /><div className="w-full max-w-2xl mx-auto"><Brain thinking={isThinking} theme={theme} visible={brainEnabled} /></div>{isThinking && <div className="absolute bottom-3 left-0 right-0 flex justify-center"><Badge className="gap-1.5 text-xs animate-pulse"><Loader2 className="w-3 h-3 animate-spin" />Pipeline processing...</Badge></div>}</div>}
            <div className="max-w-3xl mx-auto px-4 py-6 space-y-6">
              {isThinking && !activeResult && <div className="space-y-3"><p className="text-xs text-muted-foreground uppercase tracking-wider">Running pipeline...</p>{[{ key: 'search', label: 'Search Agent', enabled: searchEnabled }, { key: 'reader', label: 'Reader Agent', enabled: readerEnabled }, { key: 'writer', label: 'Writer Agent', enabled: writerEnabled }, { key: 'critic', label: 'Critic Agent', enabled: criticEnabled }].map(({ key, label, enabled }) => <div key={key} className="flex items-center gap-3 rounded-lg border border-border bg-card/50 p-3"><span className="text-muted-foreground">{AGENT_ICONS[key]}</span><span className="text-sm flex-1">{label}</span>{enabled ? <div className="flex items-center gap-1.5 text-xs text-muted-foreground"><Loader2 className="w-3 h-3 animate-spin text-primary" /><span>Processing</span></div> : <Badge variant="secondary" className="text-xs">Skipped</Badge>}</div>)}</div>}
              {activeResult && <div className="space-y-4"><div className="text-xs text-muted-foreground flex items-center gap-2"><span className="uppercase tracking-wider">Query</span><span className="text-foreground/80 italic">"{activeResult.query}"</span></div><div className="space-y-2">{activeResult.agentLogs.map((log, i) => <AgentLogCard key={i} log={log} />)}</div><div className="rounded-xl border border-primary/30 bg-card p-5 space-y-2"><div className="flex items-center gap-2"><BrainCircuit className="w-4 h-4 text-primary" /><span className="text-xs font-semibold uppercase tracking-wider text-primary">Final Output</span><span className="ml-auto text-xs text-muted-foreground">{activeResult.totalDurationMs}ms</span></div><p className="text-sm leading-relaxed whitespace-pre-wrap">{activeResult.finalOutput}</p></div></div>}
              {memoryEnabled && <div>{history.isLoading ? <div className="space-y-3">{[1, 2, 3].map(i => <Skeleton key={i} className="h-28 w-full rounded-xl" />)}</div> : history.data && history.data.items.length > 0 ? <div className="space-y-3">{!activeResult && <p className="text-xs text-muted-foreground uppercase tracking-wider">Recent Activity</p>}{history.data.items.filter(item => !activeResult || item.id !== history.data!.items[0].id).map(item => <ConversationItem key={item.id} item={item as HistoryItem} />)}</div> : !activeResult && !isThinking ? <div className="text-center py-20 space-y-3"><div className="w-16 h-16 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center mx-auto"><BrainCircuit className="w-8 h-8 text-primary/60" /></div><p className="text-sm font-medium">System ready</p><p className="text-xs text-muted-foreground max-w-xs mx-auto">Enter a query below to activate the multi-agent pipeline.</p></div> : null}</div>}
            </div>
          </div>
          <div className="border-t border-border bg-card/80 backdrop-blur-sm px-4 py-4"><div className="max-w-3xl mx-auto"><div className="flex gap-3 items-end"><textarea value={query} onChange={e => setQuery(e.target.value)} onKeyDown={handleKeyDown} placeholder="Submit a query to the intelligence pipeline..." rows={2} className="flex-1 resize-none rounded-xl border border-border bg-background/60 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/40 placeholder:text-muted-foreground transition-all" /><Button onClick={handleSubmit} disabled={!query.trim() || isThinking} size="icon" className="h-[68px] w-12 rounded-xl shrink-0">{isThinking ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}</Button></div><p className="text-xs text-muted-foreground mt-2 text-center">{provider === 'default' ? 'Using system API · Search → Reader → Writer → Critic' : `Using ${selectedProvider.label} · Enter to submit`}</p></div></div>
        </div>
      </div>
    </>
  );
}
