import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AUTH_COOKIE_NAME, verifyJwt } from "@/lib/auth/index";

// Icons
const ShieldIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
);
const EyeIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
);
const TerminalIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg>
);
const LayersIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>
);

export default async function LandingPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;
  const payload = token ? verifyJwt(token) : null;

  // Auto-redirect logged in users to the dashboard
  if (payload) {
    redirect("/dashboard");
  }

  return (
    <div className="min-h-screen bg-black text-white selection:bg-red-600 selection:text-white flex flex-col font-sans overflow-x-hidden relative">
      
      {/* Background Effects */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <div className="absolute top-[-10%] left-1/2 -translate-x-1/2 w-[80%] max-w-4xl h-[600px] bg-red-600/10 blur-[120px] rounded-full mix-blend-screen" />
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-zinc-800/30 blur-[100px] rounded-full" />
        <div className="absolute bottom-0 right-1/4 w-[500px] h-[500px] bg-red-900/10 blur-[150px] rounded-full" />
        <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-10 brightness-100 contrast-150 mix-blend-overlay"></div>
      </div>

      {/* Navbar */}
      <nav className="relative z-10 w-full max-w-7xl mx-auto px-6 py-6 flex justify-between items-center border-b border-white/5 bg-black/20 backdrop-blur-md">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded bg-gradient-to-br from-red-500 to-red-800 flex items-center justify-center shadow-[0_0_15px_rgba(220,38,38,0.5)]">
            <EyeIcon />
          </div>
          <span className="text-xl font-bold tracking-tight">Peek-a-Boo</span>
        </div>
        <div>
          <div className="flex gap-4 items-center">
            <Link href="/login" className="text-sm font-medium text-zinc-400 hover:text-white transition-colors">
              Sign In
            </Link>
            <Link href="/register" className="text-sm font-medium bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-md shadow-[0_0_15px_rgba(220,38,38,0.4)] transition-all">
              Get Started
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center text-center px-6 pt-24 pb-32">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-red-500/30 bg-red-500/10 text-red-400 text-xs font-semibold mb-8 backdrop-blur-sm">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
          </span>
          Secure Binary Framework v1.0
        </div>
        
        <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight max-w-4xl mb-8 leading-tight">
          Uncover the Secrets of <br/>
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-400 via-red-600 to-red-800">
            Any Executable
          </span>
        </h1>
        
        <p className="text-lg md:text-xl text-zinc-400 max-w-2xl mb-12 leading-relaxed">
          The ultimate PE analysis dashboard. Upload binaries, extract headers, identify capabilities with CAPA, and detect packers using Detect It Easy.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 items-center">
          <Link href="/register" className="group relative inline-flex items-center gap-2 bg-white text-black px-8 py-3.5 rounded-lg font-semibold text-lg overflow-hidden transition-transform hover:scale-105 active:scale-95 shadow-[0_0_30px_rgba(255,255,255,0.2)]">
            <span className="relative z-10">Start Analyzing Now</span>
            <div className="absolute inset-0 h-full w-[200%] bg-gradient-to-r from-transparent via-white/50 to-transparent -translate-x-full group-hover:translate-x-1/2 transition-transform duration-1000 ease-out" />
          </Link>
          <Link href="/login" className="px-8 py-3.5 rounded-lg font-semibold text-lg border border-zinc-700 hover:bg-zinc-800 transition-colors">
            Sign In
          </Link>
        </div>
      </main>

      {/* Features Grid */}
      <section className="relative z-10 w-full max-w-7xl mx-auto px-6 py-24 border-t border-white/5">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold tracking-tight mb-4">Deep Insights at Your Fingertips</h2>
          <p className="text-zinc-400">Everything you need to dissect and understand portable executables.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Feature 1 */}
          <div className="group relative p-8 rounded-2xl bg-zinc-900/50 border border-white/5 hover:border-red-500/30 hover:bg-zinc-900 transition-all duration-300">
            <div className="absolute inset-0 bg-gradient-to-b from-red-600/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity rounded-2xl" />
            <div className="relative z-10">
              <div className="w-12 h-12 rounded-lg bg-zinc-800 flex items-center justify-center mb-6 text-red-500 group-hover:scale-110 transition-transform">
                <ShieldIcon />
              </div>
              <h3 className="text-xl font-bold mb-3">CAPA Capabilities</h3>
              <p className="text-zinc-400 leading-relaxed text-sm">
                Identify suspicious program behaviors and mapped capabilities derived from the Mandiant CAPA framework in real-time.
              </p>
            </div>
          </div>

          {/* Feature 2 */}
          <div className="group relative p-8 rounded-2xl bg-zinc-900/50 border border-white/5 hover:border-red-500/30 hover:bg-zinc-900 transition-all duration-300">
            <div className="absolute inset-0 bg-gradient-to-b from-red-600/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity rounded-2xl" />
            <div className="relative z-10">
              <div className="w-12 h-12 rounded-lg bg-zinc-800 flex items-center justify-center mb-6 text-red-500 group-hover:scale-110 transition-transform">
                <LayersIcon />
              </div>
              <h3 className="text-xl font-bold mb-3">Detect It Easy</h3>
              <p className="text-zinc-400 leading-relaxed text-sm">
                Automatically determine the compiler, linker, and packers used to build the binary using DIE integration.
              </p>
            </div>
          </div>

          {/* Feature 3 */}
          <div className="group relative p-8 rounded-2xl bg-zinc-900/50 border border-white/5 hover:border-red-500/30 hover:bg-zinc-900 transition-all duration-300">
            <div className="absolute inset-0 bg-gradient-to-b from-red-600/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity rounded-2xl" />
            <div className="relative z-10">
              <div className="w-12 h-12 rounded-lg bg-zinc-800 flex items-center justify-center mb-6 text-red-500 group-hover:scale-110 transition-transform">
                <TerminalIcon />
              </div>
              <h3 className="text-xl font-bold mb-3">PE Headers & Strings</h3>
              <p className="text-zinc-400 leading-relaxed text-sm">
                Extract and analyze section headers, imported/exported functions, and embedded strings instantly.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/5 py-8 mt-auto bg-black">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row justify-between items-center gap-4 text-xs text-zinc-600">
          <p>© {new Date().getFullYear()} Peek-a-Boo Framework. All rights reserved.</p>
          <div className="flex gap-4">
            <span className="hover:text-zinc-300 transition-colors cursor-pointer">Privacy Policy</span>
            <span className="hover:text-zinc-300 transition-colors cursor-pointer">Terms of Service</span>
            <span className="hover:text-zinc-300 transition-colors cursor-pointer">Documentation</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
