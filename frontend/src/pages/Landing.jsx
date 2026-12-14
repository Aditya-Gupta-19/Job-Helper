import { useState, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { Search, Mail, Bell, Zap, ArrowRight, CheckCircle2, Sparkles, Shield, Clock, Send, TrendingUp, Users, Briefcase } from 'lucide-react'

// Animated counter hook
function useCounter(target, duration = 2000) {
  const [count, setCount] = useState(0)
  const ref = useRef(null)
  const started = useRef(false)

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !started.current) {
        started.current = true
        const start = performance.now()
        const step = (now) => {
          const progress = Math.min((now - start) / duration, 1)
          const eased = 1 - Math.pow(1 - progress, 3)
          setCount(Math.floor(eased * target))
          if (progress < 1) requestAnimationFrame(step)
        }
        requestAnimationFrame(step)
      }
    }, { threshold: 0.3 })
    if (ref.current) observer.observe(ref.current)
    return () => observer.disconnect()
  }, [target, duration])

  return { count, ref }
}

function StatusPill({ status }) {
  const styles = {
    Delivered: 'bg-blue-50 text-blue-600',
    Opened: 'bg-amber-50 text-amber-600',
    Replied: 'bg-emerald-50 text-emerald-600',
  }
  return (
    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wide ${styles[status] || 'bg-surface text-text-tertiary'}`}>
      {status}
    </span>
  )
}

function LiveBadge() {
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-emerald-500 text-white text-[10px] font-bold rounded-full uppercase tracking-wider">
      <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
      Live
    </span>
  )
}

const mockActivity = [
  { initials: 'SK', name: 'Sarah Kim', company: 'Google', status: 'Replied', time: '2m ago' },
  { initials: 'MJ', name: 'Michael Johnson', company: 'Meta', status: 'Opened', time: '8m ago' },
  { initials: 'AP', name: 'Anita Patel', company: 'Amazon', status: 'Delivered', time: '15m ago' },
  { initials: 'JW', name: 'James Wu', company: 'Netflix', status: 'Replied', time: '22m ago' },
]

const features = [
  {
    icon: Search,
    title: 'Smart Job Search',
    desc: 'AI finds matching jobs from thousands of listings across top platforms, ranked by your profile fit.',
  },
  {
    icon: Mail,
    title: 'Recruiter Outreach',
    desc: 'Access 4,700+ recruiters ranked by responsiveness. AI sends personalized emails from your Gmail.',
  },
  {
    icon: Bell,
    title: 'Reply Tracking',
    desc: 'Track every email — delivered, opened, replied. Never miss a recruiter response window.',
  },
]

const steps = [
  { num: '01', title: 'Set Your Target Role', desc: 'Tell us what position you want. We configure everything around your goal.', icon: Sparkles },
  { num: '02', title: 'Connect Gmail', desc: 'Link your Gmail so the AI agent can send personalized outreach on your behalf.', icon: Send },
  { num: '03', title: 'Let AI Work', desc: 'Search jobs, email recruiters, fill applications — all running on autopilot.', icon: Zap },
]

export default function Landing() {
  const recruiterCounter = useCounter(4709)
  const emailCounter = useCounter(1250)
  const responseCounter = useCounter(85)

  return (
    <div className="min-h-screen bg-white">
      {/* Nav */}
      <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-lg border-b border-border-subtle">
        <div className="max-w-6xl mx-auto px-6 flex items-center justify-between h-16">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-brand flex items-center justify-center">
              <Zap className="w-4 h-4 text-white" />
            </div>
            <span className="text-lg font-bold text-brand-dark">Job Helper</span>
          </Link>
          <div className="hidden sm:flex items-center gap-8">
            <a href="#features" className="text-sm font-medium text-text-secondary hover:text-brand-dark transition">Features</a>
            <a href="#how-it-works" className="text-sm font-medium text-text-secondary hover:text-brand-dark transition">How it Works</a>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/login" className="text-sm font-semibold text-text-secondary hover:text-brand-dark transition">Log in</Link>
            <Link
              to="/login"
              className="px-5 py-2.5 bg-brand text-white text-sm font-semibold rounded-xl hover:bg-brand-hover transition shadow-sm shadow-brand/25"
            >
              Get Started
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-brand-light/50 to-white pointer-events-none" />
        <div className="relative max-w-6xl mx-auto px-6 pt-20 pb-16">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            {/* Left: Copy */}
            <div>
              <div className="animate-fade-in-up inline-flex items-center gap-2 px-4 py-1.5 bg-brand-light rounded-full text-sm font-medium text-brand mb-6">
                <Sparkles className="w-4 h-4" />
                AI-Powered Job Search Automation
              </div>
              <h1 className="animate-fade-in-up-delay-1 text-4xl sm:text-5xl lg:text-6xl font-extrabold text-brand-dark tracking-tight leading-[1.1]">
                Land your next role,<br />
                <span className="text-brand">on autopilot</span>
              </h1>
              <p className="animate-fade-in-up-delay-2 mt-6 text-lg text-text-secondary max-w-lg leading-relaxed">
                Find jobs, email recruiters, and fill applications — all from one place. Your AI agent works while you sleep.
              </p>
              <div className="animate-fade-in-up-delay-3 mt-8 flex flex-col sm:flex-row items-start gap-4">
                <Link
                  to="/login"
                  className="px-8 py-3.5 bg-brand text-white font-semibold rounded-xl hover:bg-brand-hover transition shadow-lg shadow-brand/25 flex items-center gap-2"
                >
                  Start Free <ArrowRight className="w-4 h-4" />
                </Link>
                <a
                  href="#how-it-works"
                  className="px-8 py-3.5 border border-border-subtle text-brand-dark font-semibold rounded-xl hover:bg-surface transition"
                >
                  See How It Works
                </a>
              </div>
              <div className="mt-8 flex items-center gap-6 text-sm text-text-tertiary">
                <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-success" /> No credit card</span>
                <span className="flex items-center gap-1.5"><Shield className="w-4 h-4 text-success" /> Your data stays private</span>
              </div>
            </div>

            {/* Right: Mock Dashboard Card */}
            <div className="animate-fade-in-up-delay-2 relative">
              <div className="bg-white rounded-2xl border border-border-subtle shadow-xl shadow-brand/5 overflow-hidden">
                {/* Card header */}
                <div className="flex items-center justify-between px-5 py-3.5 border-b border-border-subtle bg-surface/50">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-brand flex items-center justify-center">
                      <Zap className="w-3.5 h-3.5 text-white" />
                    </div>
                    <span className="text-sm font-bold text-brand-dark">Agent Dashboard</span>
                  </div>
                  <LiveBadge />
                </div>

                {/* Mini stats row */}
                <div className="grid grid-cols-3 gap-px bg-border-subtle">
                  <div className="bg-white px-4 py-3 text-center">
                    <p className="text-lg font-extrabold text-brand-dark">24</p>
                    <p className="text-[10px] text-text-tertiary font-medium">Emails Today</p>
                  </div>
                  <div className="bg-white px-4 py-3 text-center">
                    <p className="text-lg font-extrabold text-emerald-600">12</p>
                    <p className="text-[10px] text-text-tertiary font-medium">Opened</p>
                  </div>
                  <div className="bg-white px-4 py-3 text-center">
                    <p className="text-lg font-extrabold text-brand">6</p>
                    <p className="text-[10px] text-text-tertiary font-medium">Replied</p>
                  </div>
                </div>

                {/* Activity feed */}
                <div className="px-5 py-3">
                  <p className="text-[10px] font-bold text-text-tertiary uppercase tracking-wider mb-2">Recent Activity</p>
                  <div className="space-y-2.5">
                    {mockActivity.map((a, i) => (
                      <div key={i} className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-brand-light flex items-center justify-center shrink-0">
                          <span className="text-[10px] font-bold text-brand">{a.initials}</span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-xs font-semibold text-brand-dark truncate">{a.name}</p>
                            <StatusPill status={a.status} />
                          </div>
                          <p className="text-[10px] text-text-tertiary">{a.company} &middot; {a.time}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              {/* Floating glow */}
              <div className="absolute -z-10 inset-0 bg-brand/10 rounded-2xl blur-2xl scale-105" />
            </div>
          </div>
        </div>
      </section>

      {/* Stats Strip with animated counters */}
      <section ref={recruiterCounter.ref} className="border-y border-border-subtle bg-surface">
        <div className="max-w-4xl mx-auto px-6 py-10 grid grid-cols-3 gap-8 text-center">
          <div>
            <p className="text-3xl sm:text-4xl font-extrabold text-brand-dark">{recruiterCounter.count.toLocaleString()}+</p>
            <p className="mt-1 text-sm text-text-secondary">Recruiters indexed</p>
          </div>
          <div ref={emailCounter.ref}>
            <p className="text-3xl sm:text-4xl font-extrabold text-brand-dark">{emailCounter.count.toLocaleString()}+</p>
            <p className="mt-1 text-sm text-text-secondary">Emails sent this month</p>
          </div>
          <div ref={responseCounter.ref}>
            <p className="text-3xl sm:text-4xl font-extrabold text-brand-dark">{responseCounter.count}%</p>
            <p className="mt-1 text-sm text-text-secondary">Avg response boost</p>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="max-w-6xl mx-auto px-6 py-24">
        <div className="text-center mb-16">
          <p className="text-sm font-semibold text-brand uppercase tracking-wider">Features</p>
          <h2 className="mt-3 text-3xl sm:text-4xl font-extrabold text-brand-dark">Everything you need to land interviews</h2>
          <p className="mt-4 text-text-secondary max-w-xl mx-auto">Stop spending hours on job boards. Let AI handle the heavy lifting while you focus on interview prep.</p>
        </div>
        <div className="grid gap-8 sm:grid-cols-3">
          {features.map(f => (
            <div key={f.title} className="group bg-white rounded-2xl p-8 border border-border-subtle hover:border-brand/30 hover:shadow-lg hover:shadow-brand/5 transition-all duration-300">
              <div className="w-12 h-12 rounded-xl bg-brand-light flex items-center justify-center group-hover:bg-brand group-hover:text-white transition-colors duration-300">
                <f.icon className="w-6 h-6 text-brand group-hover:text-white transition-colors duration-300" />
              </div>
              <h3 className="mt-5 text-lg font-bold text-brand-dark">{f.title}</h3>
              <p className="mt-2 text-sm text-text-secondary leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="bg-brand-dark">
        <div className="max-w-6xl mx-auto px-6 py-24">
          <div className="text-center mb-16">
            <p className="text-sm font-semibold text-brand uppercase tracking-wider">How it Works</p>
            <h2 className="mt-3 text-3xl sm:text-4xl font-extrabold text-white">Three steps to autopilot</h2>
          </div>
          <div className="grid gap-8 sm:grid-cols-3">
            {steps.map(s => (
              <div key={s.num} className="relative bg-white/5 backdrop-blur-sm rounded-2xl p-8 border border-white/10">
                <div className="flex items-center gap-3 mb-4">
                  <span className="text-5xl font-extrabold text-brand/30">{s.num}</span>
                  <s.icon className="w-5 h-5 text-brand" />
                </div>
                <h3 className="text-lg font-bold text-white">{s.title}</h3>
                <p className="mt-2 text-sm text-white/60 leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-4xl mx-auto px-6 py-24 text-center">
        <h2 className="text-3xl sm:text-4xl font-extrabold text-brand-dark">Ready to automate your job search?</h2>
        <p className="mt-4 text-text-secondary max-w-xl mx-auto">Join thousands of job seekers who landed interviews faster with AI-powered automation.</p>
        <Link
          to="/login"
          className="mt-8 inline-flex items-center gap-2 px-8 py-3.5 bg-brand text-white font-semibold rounded-xl hover:bg-brand-hover transition shadow-lg shadow-brand/25"
        >
          Get Started — It's Free <ArrowRight className="w-4 h-4" />
        </Link>
      </section>

      {/* Footer */}
      <footer className="border-t border-border-subtle bg-surface">
        <div className="max-w-6xl mx-auto px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-md bg-brand flex items-center justify-center">
              <Zap className="w-3 h-3 text-white" />
            </div>
            <span className="text-sm font-bold text-brand-dark">Job Helper</span>
          </div>
          <p className="text-sm text-text-tertiary">Built with AI. Your career on autopilot.</p>
        </div>
      </footer>
    </div>
  )
}
