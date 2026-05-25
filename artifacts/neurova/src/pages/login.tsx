import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Link, useLocation } from 'wouter';
import { useLogin, getGetMeQueryKey } from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Brain } from '@/components/Brain';
import { BrainCircuit, Loader2, ArrowRight, Sparkles, Sun, Moon } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

const loginSchema = z.object({
  email: z.string().email({ message: 'Invalid email address' }),
  password: z.string().min(6, { message: 'Password must be at least 6 characters' }),
});

function applyTheme(theme: 'dark' | 'light') {
  document.documentElement.classList.remove('dark', 'neon');
  if (theme === 'dark') document.documentElement.classList.add('dark');
}

function ThemeToggle({ theme, setTheme }: { theme: 'dark' | 'light'; setTheme: (theme: 'dark' | 'light') => void }) {
  return (
    <div className="flex items-center gap-1 rounded-full border border-border bg-background/70 p-1 shadow-sm backdrop-blur">
      <button onClick={() => setTheme('light')} className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs transition-colors ${theme === 'light' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'}`}>
        <Sun className="w-3 h-3" /> Light
      </button>
      <button onClick={() => setTheme('dark')} className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs transition-colors ${theme === 'dark' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'}`}>
        <Moon className="w-3 h-3" /> Dark
      </button>
    </div>
  );
}

export default function Login() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const loginMutation = useLogin();
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  useEffect(() => { applyTheme(theme); }, [theme]);

  const form = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema as unknown as Parameters<typeof zodResolver>[0]),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = (values: z.infer<typeof loginSchema>) => {
    loginMutation.mutate({ data: values }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
        setLocation('/app');
      },
      onError: (error: unknown) => {
        toast({
          title: 'Login failed',
          description: (error as Error).message || 'Invalid credentials',
          variant: 'destructive',
        });
      },
    });
  };

  return (
    <div className={`min-h-screen flex overflow-y-auto ${theme === 'light' ? 'bg-background text-foreground' : 'bg-black text-white'}`}>
      <div className={`hidden lg:flex flex-col flex-1 relative overflow-hidden border-r ${theme === 'light' ? 'bg-background border-border' : 'bg-black border-white/10'}`}>
        <div className={theme === 'light' ? 'absolute inset-0 bg-[radial-gradient(ellipse_70%_70%_at_50%_55%,rgba(59,130,246,0.09),transparent)]' : 'absolute inset-0 bg-[radial-gradient(ellipse_70%_70%_at_50%_55%,rgba(0,200,255,0.07),transparent)]'} />
        <div className="relative z-10 flex items-center justify-between p-10">
          <Link href="/"><div className="flex items-center gap-2.5 cursor-pointer w-fit"><div className="w-8 h-8 rounded-lg bg-primary/20 border border-primary/30 flex items-center justify-center"><BrainCircuit className="w-4 h-4 text-primary" /></div><span className={`font-bold tracking-[0.2em] uppercase text-sm ${theme === 'light' ? 'text-foreground' : 'text-white'}`}>NEUROVA</span></div></Link>
          <ThemeToggle theme={theme} setTheme={setTheme} />
        </div>
        <div className="flex-1 flex flex-col items-center justify-center px-10 relative z-10">
          <div className="w-full max-w-xs mb-6"><Brain thinking={false} theme={theme === 'light' ? 'light' : 'dark'} visible={true} /></div>
          <div className="text-center space-y-3">
            <h2 className={`text-4xl font-black tracking-tight leading-none ${theme === 'light' ? 'text-foreground' : 'text-white'}`}>NEUR<span className="text-primary">OVA</span></h2>
            <p className={`${theme === 'light' ? 'text-muted-foreground' : 'text-white/40'} text-base font-light tracking-wide`}>Think. Search. Build. Evolve.</p>
            <div className="flex flex-wrap gap-2 justify-center pt-2">{['Search', 'Reader', 'Writer', 'Critic'].map((a) => (<span key={a} className={`text-xs rounded-full px-3 py-1 ${theme === 'light' ? 'bg-card border border-border text-muted-foreground' : 'bg-white/5 border border-white/10 text-white/50'}`}>{a} Agent</span>))}</div>
          </div>
        </div>
        <div className="relative z-10 p-10 text-center"><p className={`text-xs tracking-wider ${theme === 'light' ? 'text-muted-foreground' : 'text-white/25'}`}>MULTI-AGENT AI INTELLIGENCE PLATFORM</p></div>
      </div>
      <div className={`flex flex-col flex-1 lg:max-w-md xl:max-w-lg ${theme === 'light' ? 'bg-background' : 'bg-black'}`}>
        <div className={`lg:hidden p-6 border-b flex items-center justify-between ${theme === 'light' ? 'border-border bg-background' : 'border-white/10 bg-black'}`}><Link href="/"><div className="flex items-center gap-2.5 cursor-pointer w-fit"><div className="w-8 h-8 rounded-lg bg-primary/20 border border-primary/30 flex items-center justify-center"><BrainCircuit className="w-4 h-4 text-primary" /></div><span className={`font-bold tracking-[0.2em] uppercase text-sm ${theme === 'light' ? 'text-foreground' : 'text-white'}`}>NEUROVA</span></div></Link><ThemeToggle theme={theme} setTheme={setTheme} /></div>
        <div className="flex-1 flex flex-col justify-center px-8 md:px-14 py-12">
          <div className="max-w-sm w-full mx-auto space-y-8">
            <div>
              <div className="flex items-center gap-2 mb-6"><div className="flex items-center gap-1.5 text-xs text-primary/70 bg-primary/10 border border-primary/20 rounded-full px-3 py-1"><Sparkles className="w-3 h-3" /> Secure access</div></div>
              <h1 className={`text-3xl font-bold mb-2 ${theme === 'light' ? 'text-foreground' : 'text-white'}`}>Welcome back</h1>
              <p className={`${theme === 'light' ? 'text-muted-foreground' : 'text-white/50'} text-sm`}>Sign in to your NEUROVA workspace.</p>
            </div>
            <Form {...form}><form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5"><FormField control={form.control} name="email" render={({ field }) => (<FormItem><FormLabel className={`${theme === 'light' ? 'text-foreground/70' : 'text-white/70'} text-sm`}>Email</FormLabel><FormControl><Input autoComplete="email" placeholder="you@example.com" className={`${theme === 'light' ? 'bg-background border-border text-foreground placeholder:text-muted-foreground' : 'bg-white/5 border-white/10 text-white placeholder:text-white/25'} focus:border-primary/50 focus:ring-primary/20 h-11`} {...field} /></FormControl><FormMessage className="text-red-400 text-xs" /></FormItem>)} /><FormField control={form.control} name="password" render={({ field }) => (<FormItem><FormLabel className={`${theme === 'light' ? 'text-foreground/70' : 'text-white/70'} text-sm`}>Password</FormLabel><FormControl><Input autoComplete="current-password" type="password" placeholder="••••••••" className={`${theme === 'light' ? 'bg-background border-border text-foreground placeholder:text-muted-foreground' : 'bg-white/5 border-white/10 text-white placeholder:text-white/25'} focus:border-primary/50 focus:ring-primary/20 h-11`} {...field} /></FormControl><FormMessage className="text-red-400 text-xs" /></FormItem>)} /><Button type="submit" className="w-full h-11 gap-2 bg-primary hover:bg-primary/90 font-semibold text-sm" disabled={loginMutation.isPending}>{loginMutation.isPending ? (<><Loader2 className="w-4 h-4 animate-spin" /> Authenticating...</>) : (<>Sign in <ArrowRight className="w-4 h-4" /></>)}</Button></form></Form>
            <div className="text-center space-y-3"><p className={`${theme === 'light' ? 'text-muted-foreground' : 'text-white/40'} text-sm`}>Don't have an account? <Link href="/register" className="text-primary hover:text-primary/80 font-medium transition-colors">Create one free</Link></p><Link href="/"><p className={`${theme === 'light' ? 'text-muted-foreground' : 'text-white/25'} text-xs hover:text-foreground/70 transition-colors cursor-pointer`}>← Back to homepage</p></Link></div>
          </div>
        </div>
      </div>
    </div>
  );
}
