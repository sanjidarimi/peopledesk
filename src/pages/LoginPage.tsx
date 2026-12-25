import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { useDocumentMeta } from "@/hooks/useDocumentMeta";
import { useTheme } from "@/hooks/useTheme";
import { supabase } from "@/integrations/supabase/client";
import { getSafeRedirectPath } from "@/lib/routing";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import {
  ArrowLeft,
  CalendarCheck,
  Eye,
  EyeOff,
  Layers,
  Loader2,
  Lock,
  LogIn,
  Mail,
  Moon,
  ShieldCheck,
  Sun,
} from "lucide-react";
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";

const easeOutExpo = [0.22, 1, 0.36, 1] as const;

export default function LoginPage() {
  useDocumentMeta({
    title: "Sign In — PeopleDesk",
    description:
      "Sign in to your PeopleDesk workspace or request a password reset link.",
  });

  const navigate = useNavigate();
  const location = useLocation();
  const { theme, toggleTheme } = useTheme();
  const [mode, setMode] = useState<"login" | "forgot">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      toast.error("Please enter email and password");
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    setLoading(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    navigate(getSafeRedirectPath(location.state), { replace: true });
  };

  const handleResetRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      toast.error("Please enter your email address");
      return;
    }

    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(trimmedEmail, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setLoading(false);

    if (error) {
      toast.error(error.message);
      return;
    }

    toast.success("Password reset email sent. Please check your inbox.");
    setMode("login");
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="grid min-h-screen bg-background lg:grid-cols-12">
        {/* ================= LEFT BRAND SHOWCASE ================= */}
        <aside className="relative hidden flex-col justify-between overflow-hidden border-r bg-card/60 p-10 lg:col-span-6 lg:flex xl:p-14">
          {/* Architectural grid + soft glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,hsl(var(--border)/0.45)_1px,transparent_1px),linear-gradient(to_bottom,hsl(var(--border)/0.45)_1px,transparent_1px)] bg-[size:44px_44px] [mask-image:radial-gradient(ellipse_80%_75%_at_50%_40%,#000_40%,transparent_100%)]"
          />
          <motion.div
            aria-hidden="true"
            animate={{ scale: [1, 1.08, 1], opacity: [0.28, 0.45, 0.28] }}
            transition={{ duration: 8.5, repeat: Infinity, ease: "easeInOut" }}
            className="pointer-events-none absolute left-1/2 top-1/3 h-[380px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/20 blur-[110px]"
          />

          {/* Top Brand */}
          <div className="relative z-10 flex items-center justify-between">
            <Link
              to="/"
              className="group inline-flex items-center gap-2.5 rounded-full pr-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label="PeopleDesk home"
            >
              <motion.span
                whileHover={{ rotate: -8, scale: 1.06 }}
                transition={{ type: "spring", stiffness: 420, damping: 22 }}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-md shadow-primary/25"
              >
                <Layers className="h-4 w-4" aria-hidden="true" />
              </motion.span>
              <span className="font-display text-xl font-bold tracking-tight text-foreground">
                PeopleDesk
              </span>
            </Link>
            <Badge variant="outline" className="gap-1.5 text-[11px]">
              <Lock className="h-3 w-3 text-primary" aria-hidden="true" />
              Role-Protected
            </Badge>
          </div>

          {/* Center Copy + Layered Mini Cards */}
          <div className="relative z-10 my-auto max-w-lg py-12">
            <motion.h2
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: easeOutExpo }}
              className="font-display text-3xl font-bold leading-tight tracking-tight text-foreground xl:text-4xl"
            >
              Your unified workspace for{" "}
              <span className="bg-gradient-to-r from-primary via-info to-primary bg-clip-text text-transparent">
                people &amp; projects.
              </span>
            </motion.h2>
            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1, ease: easeOutExpo }}
              className="mt-4 text-sm leading-relaxed text-muted-foreground xl:text-base"
            >
              Manage employee records, monthly attendance, leave workflows,
              Kanban tasks, payroll ledgers, and analytics with strict role
              separation.
            </motion.p>

            {/* Layered floating UI previews */}
            <div className="relative mt-10 grid max-w-md grid-cols-2 gap-4">
              <motion.div
                initial={{ opacity: 0, y: 16, rotate: -3 }}
                animate={{ opacity: 1, y: [0, -6, 0], rotate: -2 }}
                transition={{
                  opacity: { duration: 0.5, delay: 0.2 },
                  y: { duration: 5.2, repeat: Infinity, ease: "easeInOut" },
                }}
                whileHover={{ rotate: 0, scale: 1.03 }}
                className="rounded-2xl border bg-card/95 p-4 shadow-lg shadow-primary/10 backdrop-blur"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-foreground">
                    Attendance
                  </span>
                  <CalendarCheck
                    className="h-3.5 w-3.5 text-success"
                    aria-hidden="true"
                  />
                </div>
                <div className="mt-3 grid grid-cols-5 gap-1">
                  {["P", "P", "L", "LV", "W"].map((code, idx) => (
                    <span
                      key={`${code}-${idx}`}
                      className={`rounded py-1 text-center text-[10px] font-semibold ${
                        code === "P"
                          ? "attendance-present"
                          : code === "L"
                            ? "attendance-late"
                            : code === "LV"
                              ? "attendance-leave"
                              : "attendance-weekend"
                      }`}
                    >
                      {code}
                    </span>
                  ))}
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 16, rotate: 3 }}
                animate={{ opacity: 1, y: [0, 6, 0], rotate: 2 }}
                transition={{
                  opacity: { duration: 0.5, delay: 0.3 },
                  y: {
                    duration: 5.6,
                    repeat: Infinity,
                    ease: "easeInOut",
                    delay: 0.4,
                  },
                }}
                whileHover={{ rotate: 0, scale: 1.03 }}
                className="rounded-2xl border bg-card/95 p-4 shadow-lg shadow-primary/10 backdrop-blur"
              >
                <div className="flex items-center justify-between">
                  <Badge variant="secondary" className="text-[10px]">
                    In Progress
                  </Badge>
                  <span
                    className="h-2 w-2 rounded-full bg-primary"
                    aria-hidden="true"
                  />
                </div>
                <p className="mt-2.5 font-display text-xs font-semibold text-foreground">
                  Milestone Plan
                </p>
                <Progress value={68} className="mt-2 h-1.5" />
              </motion.div>
            </div>
          </div>

          {/* Bottom Footnote */}
          <div className="relative z-10 flex items-center gap-2 text-xs text-muted-foreground">
            <ShieldCheck className="h-4 w-4 text-success" aria-hidden="true" />
            <span>
              Admin &amp; Employee RBAC · Accounts managed by your administrator
            </span>
          </div>
        </aside>

        {/* ================= RIGHT AUTH PANEL ================= */}
        <main className="relative flex flex-col justify-between p-6 sm:p-10 lg:col-span-6">
          {/* Top bar */}
          <div className="flex items-center justify-between">
            <Link
              to="/"
              className="inline-flex items-center gap-2 rounded-full text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Back to Home</span>
            </Link>

            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              className="h-9 w-9 overflow-hidden rounded-full border border-transparent hover:border-border hover:bg-card"
              aria-label={
                theme === "dark"
                  ? "Switch to light mode"
                  : "Switch to dark mode"
              }
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={theme}
                  initial={{ opacity: 0, rotate: -45, scale: 0.7 }}
                  animate={{ opacity: 1, rotate: 0, scale: 1 }}
                  exit={{ opacity: 0, rotate: 45, scale: 0.7 }}
                  transition={{ duration: 0.18 }}
                  className="flex items-center justify-center"
                >
                  {theme === "dark" ? (
                    <Sun className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Moon className="h-4 w-4" aria-hidden="true" />
                  )}
                </motion.span>
              </AnimatePresence>
            </Button>
          </div>

          {/* Auth Card */}
          <div className="mx-auto my-auto w-full max-w-md py-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: easeOutExpo }}
              className="rounded-3xl border bg-card p-6 shadow-xl shadow-primary/5 sm:p-8"
            >
              {/* Mobile brand */}
              <div className="mb-6 flex items-center justify-center gap-2 lg:hidden">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-md shadow-primary/25">
                  <Layers className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="font-display text-xl font-bold tracking-tight text-foreground">
                  PeopleDesk
                </span>
              </div>

              <AnimatePresence mode="wait">
                {mode === "login" ? (
                  <motion.div
                    key="login"
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 12 }}
                    transition={{ duration: 0.24, ease: easeOutExpo }}
                  >
                    <div className="mb-6 space-y-1.5 text-center lg:text-left">
                      <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                        Sign In
                      </h1>
                      <p className="text-sm text-muted-foreground">
                        Sign in to your PeopleDesk account
                      </p>
                    </div>

                    <form onSubmit={handleLogin} className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="email">Email</Label>
                        <Input
                          id="email"
                          type="email"
                          autoComplete="email"
                          placeholder="name@company.com"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="h-11 rounded-xl bg-background/80"
                        />
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label htmlFor="password">Password</Label>
                          <button
                            type="button"
                            className="text-xs font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            onClick={() => setMode("forgot")}
                          >
                            Forgot password?
                          </button>
                        </div>
                        <div className="relative">
                          <Input
                            id="password"
                            type={showPassword ? "text" : "password"}
                            autoComplete="current-password"
                            placeholder="••••••"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="h-11 rounded-xl bg-background/80 pr-10"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((prev) => !prev)}
                            aria-label={
                              showPassword ? "Hide password" : "Show password"
                            }
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            {showPassword ? (
                              <EyeOff className="h-4 w-4" aria-hidden="true" />
                            ) : (
                              <Eye className="h-4 w-4" aria-hidden="true" />
                            )}
                          </button>
                        </div>
                      </div>

                      <Button
                        type="submit"
                        size="lg"
                        className="mt-2 h-11 w-full rounded-full shadow-lg shadow-primary/20"
                        disabled={loading}
                      >
                        {loading ? (
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        ) : (
                          <LogIn className="mr-2 h-4 w-4" />
                        )}
                        Sign In
                      </Button>
                    </form>
                  </motion.div>
                ) : (
                  <motion.div
                    key="forgot"
                    initial={{ opacity: 0, x: 12 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -12 }}
                    transition={{ duration: 0.24, ease: easeOutExpo }}
                  >
                    <div className="mb-6 space-y-1.5 text-center lg:text-left">
                      <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                        Forgot Password
                      </h1>
                      <p className="text-sm text-muted-foreground">
                        Enter your email to receive a password reset link
                      </p>
                    </div>

                    <form onSubmit={handleResetRequest} className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="reset-email">Email</Label>
                        <Input
                          id="reset-email"
                          type="email"
                          autoComplete="email"
                          placeholder="name@company.com"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="h-11 rounded-xl bg-background/80"
                        />
                      </div>

                      <Button
                        type="submit"
                        size="lg"
                        className="h-11 w-full rounded-full shadow-lg shadow-primary/20"
                        disabled={loading}
                      >
                        {loading ? (
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        ) : (
                          <Mail className="mr-2 h-4 w-4" />
                        )}
                        Send Reset Link
                      </Button>

                      <Button
                        type="button"
                        variant="ghost"
                        className="w-full rounded-full"
                        onClick={() => setMode("login")}
                      >
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Back to Sign In
                      </Button>
                    </form>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </div>

          {/* Bottom spacer / info */}
          <p className="text-center text-xs text-muted-foreground">
            Need help accessing your account?{" "}
            <Link
              to="/contact"
              className="font-medium text-primary hover:underline"
            >
              Contact us
            </Link>
          </p>
        </main>
      </div>
    </MotionConfig>
  );
}
