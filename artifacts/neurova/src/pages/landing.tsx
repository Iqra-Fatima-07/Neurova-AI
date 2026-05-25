import { useEffect, useState } from 'react';
import { Link } from 'wouter';
import { Brain } from '@/components/Brain';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Sun, Moon, BrainCircuit, Search, BookOpen, PenLine, ShieldCheck, Check, ChevronDown, Zap, Globe, Lock, ArrowRight, Sparkles, Database, Cpu, TrendingUp } from 'lucide-react';

function applyTheme(theme: 'dark' | 'light') {
  document.documentElement.classList.remove('dark', 'neon');
  if (theme === 'dark') {
    document.documentElement.classList.add('dark');
  }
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

function NavBar({ theme, setTheme }: { theme: 'dark' | 'light'; setTheme: (theme: 'dark' | 'light') => void }) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const h = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', h);
    return () => window.removeEventListener('scroll', h);
  }, []);

  return (
    <nav className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${scrolled ? 'bg-background/90 backdrop-blur-md border-b border-border' : ''}`}>
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-primary/20 border border-primary/30 flex items-center justify-center">
            <BrainCircuit className="w-4 h-4 text-primary" />
          </div>
          <span className="font-bold tracking-[0.2em] uppercase text-sm">NEUROVA</span>
        </div>
        <div className="hidden md:flex items-center gap-8 text-sm text-muted-foreground">
          <a href="#how-it-works" className="hover:text-foreground transition-colors">How it works</a>
          <a href="#pricing" className="hover:text-foreground transition-colors">Pricing</a>
          <a href="#faq" className="hover:text-foreground transition-colors">FAQ</a>
        </div>
        <div className="flex items-center gap-3">
          <ThemeToggle theme={theme} setTheme={setTheme} />
          <Link href="/login"><Button variant="ghost" size="sm">Sign in</Button></Link>
          <Link href="/register"><Button size="sm">Get started</Button></Link>
        </div>
      </div>
    </nav>
  );
}

function HeroSection() {
  return (
    <section className="relative min-h-screen flex items-center overflow-hidden bg-background">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_60%_at_50%_50%,rgba(0,200,255,0.08),transparent)]" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] rounded-full bg-primary/5 blur-3xl pointer-events-none" />
      <div className="relative w-full max-w-7xl mx-auto px-6 pt-24 pb-16 grid lg:grid-cols-2 gap-12 items-center">
        <div className="space-y-8 order-2 lg:order-1">
          <Badge className="gap-1.5 bg-primary/10 text-primary border-primary/20 text-xs py-1 px-3"><Sparkles className="w-3 h-3" /> Multi-agent AI intelligence</Badge>
          <div>
            <h1 className="text-6xl md:text-7xl font-black tracking-tight leading-none mb-4">NEUR<span className="text-primary">OVA</span></h1>
            <p className="text-xl md:text-2xl text-muted-foreground font-light tracking-wide">Think. Search. Build. Evolve.</p>
          </div>
          <p className="text-base text-muted-foreground leading-relaxed max-w-md">A production-grade multi-agent AI platform. Submit a query — our pipeline of Search, Reader, Writer, and Critic agents delivers deep, verified answers in seconds.</p>
          <div className="flex flex-wrap gap-3">
            <Link href="/register"><Button size="lg" className="gap-2 px-8 font-semibold">Get started free <ArrowRight className="w-4 h-4" /></Button></Link>
            <Link href="/login"><Button size="lg" variant="outline" className="px-8">Sign in</Button></Link>
          </div>
          <div className="flex items-center gap-6 text-xs text-muted-foreground pt-2">
            <span className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-primary" />No credit card required</span>
            <span className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-primary" />BYO API key</span>
            <span className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-primary" />OpenRouter default</span>
          </div>
        </div>
        <div className="order-1 lg:order-2 flex justify-center items-center"><div className="w-full max-w-sm lg:max-w-none"><Brain thinking={false} theme="dark" visible={true} /></div></div>
      </div>
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 text-muted-foreground"><span className="text-xs tracking-widest uppercase">Explore</span><ChevronDown className="w-4 h-4 animate-bounce" /></div>
    </section>
  );
}

function HowItWorksSection() {
  const steps = [
    { icon: <Search className="w-6 h-6" />, agent: 'Search Agent', step: '01', title: 'Real-time web retrieval', description: 'Hits DuckDuckGo and Wikipedia simultaneously to gather raw facts before your query even touches an LLM.' },
    { icon: <BookOpen className="w-6 h-6" />, agent: 'Reader Agent', step: '02', title: 'Deep analysis', description: 'Synthesizes retrieved content into structured insight — identifies key concepts, draws connections, organizes knowledge.' },
    { icon: <PenLine className="w-6 h-6" />, agent: 'Writer Agent', step: '03', title: 'Comprehensive response', description: 'Transforms the analysis into a clear, well-structured final answer — thorough, readable, markdown-formatted.' },
    { icon: <ShieldCheck className="w-6 h-6" />, agent: 'Critic Agent', step: '04', title: 'Factual verification', description: 'Reviews the draft for accuracy, logic, and gaps. Returns a polished, fact-checked final output.' },
  ];

  return (
    <section id="how-it-works" className="py-24 bg-background border-t border-border/60">
      <div className="max-w-6xl mx-auto px-6">
        <div className="text-center mb-16"><Badge className="mb-4 bg-primary/10 text-primary border-primary/20">Pipeline</Badge><h2 className="text-4xl md:text-5xl font-bold mb-4">How NEUROVA works</h2><p className="text-muted-foreground text-lg max-w-xl mx-auto">Four specialized agents work in sequence to deliver deep, verified intelligence.</p></div>
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">{steps.map((s, i) => (<div key={s.step} className="relative group">{i < steps.length - 1 && <div className="hidden lg:block absolute top-8 left-full w-full h-px bg-gradient-to-r from-primary/30 to-transparent z-0" />}<div className="relative bg-card/70 border border-border rounded-2xl p-6 hover:border-primary/30 hover:bg-card transition-all duration-300"><div className="text-xs text-primary/70 font-mono mb-3">{s.step}</div><div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary mb-4">{s.icon}</div><Badge variant="outline" className="text-xs border-primary/20 text-primary/70 mb-3">{s.agent}</Badge><h3 className="font-semibold mb-2">{s.title}</h3><p className="text-sm text-muted-foreground leading-relaxed">{s.description}</p></div></div>))}</div>
      </div>
    </section>
  );
}

function FeaturesSection() {
  const features = [
    { icon: <Globe className="w-5 h-5" />, title: 'Real web search', desc: 'Every query hits live sources — DuckDuckGo + Wikipedia — before any LLM processes it.' },
    { icon: <Cpu className="w-5 h-5" />, title: 'Multi-provider', desc: 'OpenRouter by default. Plug in OpenAI, Groq, Anthropic, or Gemini with your own key.' },
    { icon: <Database className="w-5 h-5" />, title: 'Persistent memory', desc: 'Conversation history stored in PostgreSQL per user. Toggle it on or off anytime.' },
    { icon: <Lock className="w-5 h-5" />, title: 'Session auth', desc: 'Email/password auth with bcrypt hashing and server-side sessions. Production-grade.' },
    { icon: <Zap className="w-5 h-5" />, title: 'Real-time pipeline', desc: 'Watch each agent step run with live status, duration, and output you can expand.' },
    { icon: <TrendingUp className="w-5 h-5" />, title: 'Toggleable agents', desc: 'Enable or disable Search, Reader, Writer, and Critic independently for each query.' },
  ];
  return (<section className="py-24 bg-background border-t border-border/60"><div className="max-w-6xl mx-auto px-6"><div className="text-center mb-16"><Badge className="mb-4 bg-primary/10 text-primary border-primary/20">Features</Badge><h2 className="text-4xl md:text-5xl font-bold mb-4">Built for production</h2><p className="text-muted-foreground text-lg max-w-xl mx-auto">Everything you'd expect from a real SaaS AI platform — all wired up and working.</p></div><div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">{features.map((f) => (<div key={f.title} className="bg-card/70 border border-border rounded-2xl p-6 hover:border-primary/20 hover:bg-card transition-all duration-300"><div className="w-9 h-9 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary mb-4">{f.icon}</div><h3 className="font-semibold mb-2">{f.title}</h3><p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p></div>))}</div></div></section>);
}

function PricingSection() {
  const plans = [
    { name: 'Starter', price: '$0', period: 'Free forever', description: 'Full access while you evaluate. No card needed.', features: ['1 workspace', 'Conversation history', 'OpenRouter system key', 'DuckDuckGo + Wikipedia search', 'Community support'], cta: 'Start free', href: '/register', featured: false },
    { name: 'Pro', price: '$29', period: 'per month', description: 'For professionals who need real AI power.', features: ['Unlimited workspaces', 'BYO API key (all providers)', 'Full 4-agent pipeline', 'Priority processing', 'Email support'], cta: 'Get Pro', href: '/register', featured: true },
    { name: 'Team', price: '$99', period: 'per month', description: 'Shared intelligence for your whole organization.', features: ['Shared workspaces', 'Usage-based billing', 'SSO & audit logs', 'Custom pipeline config', 'Dedicated support'], cta: 'Contact sales', href: '/register', featured: false },
  ];
  return (<section id="pricing" className="py-24 bg-background border-t border-border/60"><div className="max-w-6xl mx-auto px-6"><div className="text-center mb-16"><Badge className="mb-4 bg-primary/10 text-primary border-primary/20">Pricing</Badge><h2 className="text-4xl md:text-5xl font-bold mb-4">Simple, transparent pricing</h2><p className="text-muted-foreground text-lg max-w-xl mx-auto">Start free. Upgrade when you're ready. No surprises.</p></div><div className="grid md:grid-cols-3 gap-6 items-start">{plans.map((plan) => (<div key={plan.name} className={`relative rounded-2xl border p-7 transition-all ${plan.featured ? 'border-primary/50 bg-primary/5 shadow-[0_0_60px_rgba(0,200,255,0.08)]' : 'border-border bg-card/70'}`}>{plan.featured && <div className="absolute -top-3 left-1/2 -translate-x-1/2"><Badge className="bg-primary text-primary-foreground text-xs px-3">Most popular</Badge></div>}<div className="mb-5"><h3 className="font-semibold mb-1">{plan.name}</h3><div className="flex items-end gap-1.5 mb-1"><span className="text-4xl font-black">{plan.price}</span><span className="text-sm text-muted-foreground mb-1.5">{plan.period}</span></div><p className="text-sm text-muted-foreground">{plan.description}</p></div><ul className="space-y-3 mb-7">{plan.features.map((f) => (<li key={f} className="flex items-start gap-2.5 text-sm text-muted-foreground"><Check className="w-4 h-4 text-primary shrink-0 mt-0.5" /><span>{f}</span></li>))}</ul><Link href={plan.href}><Button className={`w-full ${plan.featured ? '' : 'bg-background'}`}>{plan.cta}</Button></Link></div>))}</div></div></section>);
}

function FaqSection() {
  const [open, setOpen] = useState<number | null>(null);
  const faqs = [
    { q: 'What is OpenRouter and why is it the default?', a: 'OpenRouter is a unified API gateway that routes your requests to 200+ AI models from OpenAI, Anthropic, Meta, Google, and more — all under one key. We use it as the default so you get real AI responses immediately without needing separate provider accounts.' },
    { q: 'Can I use my own API key?', a: 'Yes. In the dashboard sidebar, select any provider (OpenAI, Groq, Anthropic, Gemini, or OpenRouter) and enter your key. It\'s only active for your session and never stored on disk.' },
    { q: 'What is the multi-agent pipeline?', a: 'When you submit a query, it passes through up to 4 agents in sequence: Search (real web results), Reader (analysis), Writer (final answer), and Critic (fact check). You can toggle each agent on or off independently.' },
    { q: 'Is my data private?', a: 'Conversation history is stored in a PostgreSQL database tied to your account. You can clear it anytime from the dashboard with one click. We do not share or sell your data.' },
    { q: 'Does the search actually hit the web?', a: 'Yes. Every query runs a real HTTP request to the DuckDuckGo Instant Answer API and Wikipedia REST API before any LLM processes the results. You get real, current information — not just model knowledge.' },
    { q: 'What happens without an API key?', a: 'The system uses the OpenRouter system key by default, so you get real AI-powered responses. No setup required.' },
  ];
  return (<section id="faq" className="py-24 bg-background border-t border-border/60"><div className="max-w-3xl mx-auto px-6"><div className="text-center mb-16"><Badge className="mb-4 bg-primary/10 text-primary border-primary/20">FAQ</Badge><h2 className="text-4xl md:text-5xl font-bold mb-4">Frequently asked</h2><p className="text-muted-foreground text-lg">Everything you need to know about NEUROVA.</p></div><div className="space-y-3">{faqs.map((faq, i) => (<div key={i} className="rounded-xl border border-border bg-card/70 overflow-hidden"><button className="w-full flex items-center justify-between px-5 py-4 text-left text-sm font-medium hover:bg-muted/30 transition-colors" onClick={() => setOpen(open === i ? null : i)}><span>{faq.q}</span><ChevronDown className={`w-4 h-4 text-muted-foreground shrink-0 ml-4 transition-transform ${open === i ? 'rotate-180' : ''}`} /></button>{open === i && <div className="px-5 pb-5 text-sm text-muted-foreground leading-relaxed border-t border-border pt-4">{faq.a}</div>}</div>))}</div></div></section>);
}

function CtaSection() {
  return (<section className="py-24 bg-background border-t border-border/60"><div className="max-w-4xl mx-auto px-6 text-center"><div className="relative"><div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_80%_at_50%_50%,rgba(0,200,255,0.1),transparent)] pointer-events-none" /><div className="relative space-y-6"><h2 className="text-5xl md:text-6xl font-black">Ready to think<br /><span className="text-primary">deeper?</span></h2><p className="text-muted-foreground text-lg max-w-lg mx-auto">Join NEUROVA and access the multi-agent intelligence pipeline that actually works.</p><div className="flex flex-wrap gap-4 justify-center pt-2"><Link href="/register"><Button size="lg" className="gap-2 px-10 font-semibold text-base h-12">Get started free <ArrowRight className="w-4 h-4" /></Button></Link></div></div></div></div></section>);
}

function Footer() {
  return (<footer className="border-t border-border bg-background py-10"><div className="max-w-6xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-4"><div className="flex items-center gap-2.5"><div className="w-7 h-7 rounded-lg bg-primary/20 border border-primary/30 flex items-center justify-center"><BrainCircuit className="w-3.5 h-3.5 text-primary" /></div><span className="font-bold tracking-[0.2em] uppercase text-xs">NEUROVA</span></div><p className="text-xs text-muted-foreground">© 2025 NEUROVA AI. All rights reserved.</p><div className="flex gap-5 text-xs text-muted-foreground"><a href="#" className="hover:text-foreground transition-colors">Privacy</a><a href="#" className="hover:text-foreground transition-colors">Terms</a><a href="#" className="hover:text-foreground transition-colors">Contact</a></div></div></footer>);
}

export default function Landing() {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  useEffect(() => { applyTheme(theme); }, [theme]);
  return <div className="min-h-screen text-foreground bg-background"><NavBar theme={theme} setTheme={setTheme} /><HeroSection /><HowItWorksSection /><FeaturesSection /><PricingSection /><FaqSection /><CtaSection /><Footer /></div>;
}
