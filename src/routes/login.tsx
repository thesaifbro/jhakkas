import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Eye, EyeOff } from "lucide-react";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Login — Jhakkas" },
      { name: "description", content: "Sign in to your Jhakkas account." },
    ],
  }),
  component: LoginPage,
});

function normalizeLoginIdentifier(value: string) {
  const identifier = value.trim();
  if (identifier.includes("@")) return identifier.toLowerCase();

  const compactPhone = identifier.replace(/[\s()-]/g, "");
  const phone = /^01\d{9}$/.test(compactPhone)
    ? `+880${compactPhone.slice(1)}`
    : /^8801\d{9}$/.test(compactPhone)
      ? `+${compactPhone}`
      : compactPhone.startsWith("+")
        ? compactPhone
        : `+${compactPhone}`;

  if (!/^\+[1-9]\d{7,14}$/.test(phone)) {
    throw new Error("Enter a valid email or phone number with country code, e.g. +8801XXXXXXXXX.");
  }
  return phone;
}

function LoginPage() {
  const {
    user,
    signIn,
    signInWithGoogle,
    signUp,
    verifyPhoneSignUp,
    setPhonePassword,
    error: authError,
    resetPassword,
    resendEmailVerification,
  } = useAuth();
  const navigate = useNavigate();
  const [isSignUp, setIsSignUp] = useState(false);
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [verificationPhone, setVerificationPhone] = useState("");
  const [verificationCode, setVerificationCode] = useState("");
  const [needsPhoneVerification, setNeedsPhoneVerification] = useState(false);
  const [phoneVerified, setPhoneVerified] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (user && !needsPhoneVerification) {
      navigate({ to: "/account" });
    }
  }, [user, needsPhoneVerification, navigate]);

  useEffect(() => {
    if (authError) setError(authError);
  }, [authError]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setInfo("");
    setLoading(true);
    try {
      if (isForgotPassword) {
        if (!email.includes("@")) {
          throw new Error("Enter your email address to receive a password reset link.");
        }
        await resetPassword(email.trim());
        setInfo("Password reset link sent to your email.");
      } else if (isSignUp) {
        const identifier = normalizeLoginIdentifier(email);
        if (!identifier.includes("@") && [...password].length < 10) {
          throw new Error("Phone account passwords must be at least 10 characters.");
        }
        const result = await signUp(identifier, password, fullName.trim());
        if (result.needsPhoneVerification) {
          setVerificationPhone(identifier);
          setNeedsPhoneVerification(true);
          setInfo(
            "We sent a verification code by SMS. Enter it below to finish creating your account.",
          );
        } else {
          setInfo("Verification email sent. Confirm your email, then sign in.");
          setIsSignUp(false);
          setPassword("");
          return;
        }
      } else {
        await signIn(normalizeLoginIdentifier(email), password);
        navigate({ to: "/account" });
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyPhone = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setInfo("");
    setLoading(true);
    try {
      if (!phoneVerified) {
        await verifyPhoneSignUp(verificationCode.trim(), fullName);
        setPhoneVerified(true);
      }
      await setPhonePassword(password);
      navigate({ to: "/account" });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not verify the code. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError("");
    setInfo("");
    setLoading(true);
    try {
      await signInWithGoogle();
      navigate({ to: "/account" });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Google sign-in failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    setError("");
    setInfo("");
    setLoading(true);
    try {
      await resendEmailVerification();
      setInfo("A new verification email was sent.");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not resend verification email.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen">
      <Navbar />

      <section className="pt-28 md:pt-32 pb-24 bg-cream">
        <div className="max-w-md mx-auto px-6">
          <div className="text-center mb-10">
            <p className="text-[10px] tracking-[0.3em] uppercase text-gold mb-4">
              {isForgotPassword ? "Recover Access" : isSignUp ? "Join the House" : "Welcome Back"}
            </p>
            <h1 className="font-serif text-3xl md:text-4xl text-foreground">
              {isForgotPassword ? "Forgot Password" : isSignUp ? "Create Account" : "Sign In"}
            </h1>
            <div className="sep-line mt-6" />
          </div>

          <div className="bg-card p-8 md:p-10 border border-border shadow-[0_20px_60px_-30px_oklch(0_0_0/0.15)]">
            {error && (
              <div className="mb-5 p-3 bg-destructive/10 text-destructive text-sm text-center">
                {error}
              </div>
            )}
            {info && (
              <div className="mb-5 p-3 bg-gold/10 text-foreground text-sm text-center border border-gold/30">
                {info}
              </div>
            )}
            {authError?.toLowerCase().includes("verify your email") && (
              <button
                type="button"
                onClick={handleResendVerification}
                disabled={loading}
                className="mb-5 w-full text-center text-sm text-gold hover:underline disabled:opacity-50"
              >
                Resend verification email
              </button>
            )}

            {needsPhoneVerification ? (
              <form onSubmit={handleVerifyPhone} className="space-y-4">
                <p className="text-center text-sm text-muted-foreground">
                  Enter the SMS code sent to{" "}
                  <span className="font-medium">{verificationPhone}</span>
                </p>
                <div>
                  <label className="text-[10px] tracking-[0.25em] uppercase text-muted-foreground mb-2 block">
                    Account password
                  </label>
                  <input
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    autoComplete="new-password"
                    className="w-full px-4 py-3.5 bg-transparent border border-border text-sm focus:outline-none focus:border-gold transition-colors"
                    placeholder="At least 10 characters"
                    minLength={10}
                    maxLength={128}
                    required
                  />
                </div>
                <div>
                  {!phoneVerified && (
                    <>
                      <label className="text-[10px] tracking-[0.25em] uppercase text-muted-foreground mb-2 block">
                        Verification code
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        value={verificationCode}
                        onChange={(event) =>
                          setVerificationCode(event.target.value.replace(/\D/g, "").slice(0, 8))
                        }
                        className="w-full px-4 py-3.5 bg-transparent border border-border text-sm text-center tracking-[0.3em] focus:outline-none focus:border-gold transition-colors"
                        placeholder="Enter SMS code"
                        required
                      />
                    </>
                  )}
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-4 bg-primary text-primary-foreground text-[10px] tracking-[0.25em] uppercase hover:bg-gold hover:text-primary transition-colors disabled:opacity-50 btn-glow"
                >
                  {loading ? "Please wait..." : "Verify phone"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setNeedsPhoneVerification(false);
                    setPhoneVerified(false);
                    setVerificationCode("");
                    setIsSignUp(true);
                    setInfo("");
                    setError("");
                  }}
                  className="w-full text-center text-sm text-muted-foreground hover:text-foreground"
                >
                  Back to sign up
                </button>
              </form>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {isSignUp && !isForgotPassword && (
                  <div>
                    <label className="text-[10px] tracking-[0.25em] uppercase text-muted-foreground mb-2 block">
                      Full Name
                    </label>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      className="w-full px-4 py-3.5 bg-transparent border border-border text-sm focus:outline-none focus:border-gold transition-colors"
                      placeholder="Your full name"
                      required
                    />
                  </div>
                )}
                <div>
                  <label className="text-[10px] tracking-[0.25em] uppercase text-muted-foreground mb-2 block">
                    {isForgotPassword ? "Email" : "Email or phone number"}
                  </label>
                  <input
                    type={isForgotPassword ? "email" : "text"}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    autoComplete="username"
                    className="w-full px-4 py-3.5 bg-transparent border border-border text-sm focus:outline-none focus:border-gold transition-colors"
                    placeholder={isForgotPassword ? "your@email.com" : "Email or +8801XXXXXXXXX"}
                    required
                  />
                </div>
                {!isForgotPassword && (
                  <div>
                    <label className="text-[10px] tracking-[0.25em] uppercase text-muted-foreground mb-2 block">
                      Password
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        autoCapitalize="none"
                        autoCorrect="off"
                        spellCheck={false}
                        autoComplete={isSignUp ? "new-password" : "current-password"}
                        className="w-full px-4 py-3.5 pr-12 bg-transparent border border-border text-sm focus:outline-none focus:border-gold transition-colors"
                        placeholder="••••••••"
                        required
                        minLength={6}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-gold transition-colors"
                        aria-label={showPassword ? "Hide password" : "Show password"}
                      >
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>
                )}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-4 bg-primary text-primary-foreground text-[10px] tracking-[0.25em] uppercase hover:bg-gold hover:text-primary transition-colors disabled:opacity-50 btn-glow"
                >
                  {loading
                    ? "Please wait..."
                    : isForgotPassword
                      ? "Send Reset Link"
                      : isSignUp
                        ? "Create Account"
                        : "Sign In"}
                </button>
              </form>
            )}

            <div id="firebase-phone-recaptcha" aria-hidden="true" />

            {!isForgotPassword && !needsPhoneVerification && (
              <>
                <div className="my-6 flex items-center gap-4">
                  <span className="h-px flex-1 bg-border" />
                  <span className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                    or
                  </span>
                  <span className="h-px flex-1 bg-border" />
                </div>
                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-3 border border-border px-4 py-3.5 text-sm text-foreground transition-colors hover:border-gold disabled:opacity-50"
                >
                  <svg aria-hidden="true" viewBox="0 0 48 48" className="h-5 w-5">
                    <path
                      fill="#FFC107"
                      d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11c-.5 2.5-2 4.6-4.2 6v5.1h6.8c4-3.7 6-8.7 6-14.8Z"
                    />
                    <path
                      fill="#FF3D00"
                      d="M24 44c5.4 0 9.9-1.8 13.2-4.8l-6.8-5.1c-1.8 1.2-4 1.9-6.4 1.9-5.2 0-9.6-3.5-11.2-8.2H5.8v5.3A20 20 0 0 0 24 44Z"
                    />
                    <path
                      fill="#4CAF50"
                      d="M12.8 27.8a12 12 0 0 1 0-7.6v-5.3H5.8a20 20 0 0 0 0 18.2l7-5.3Z"
                    />
                    <path
                      fill="#1976D2"
                      d="M24 12c2.9 0 5.5 1 7.6 3.1l5.8-5.8A19.2 19.2 0 0 0 24 4 20 20 0 0 0 5.8 14.9l7 5.3C14.4 15.5 18.8 12 24 12Z"
                    />
                  </svg>
                  {loading ? "Please wait..." : "Continue with Google"}
                </button>
              </>
            )}

            {!isSignUp && !isForgotPassword && !needsPhoneVerification && (
              <button
                type="button"
                onClick={() => {
                  setIsForgotPassword(true);
                  setError("");
                  setInfo("");
                }}
                className="mt-5 w-full text-center text-sm text-gold hover:underline"
              >
                Forgot password?
              </button>
            )}

            {!needsPhoneVerification && (
              <p className="text-center text-sm text-muted-foreground mt-6">
                {isForgotPassword
                  ? "Remember your password?"
                  : isSignUp
                    ? "Already have an account?"
                    : "Don't have an account?"}{" "}
                <button
                  onClick={() => {
                    setIsForgotPassword(false);
                    setIsSignUp(isForgotPassword ? false : !isSignUp);
                    setError("");
                    setInfo("");
                  }}
                  className="text-gold hover:underline"
                >
                  {isForgotPassword ? "Sign In" : isSignUp ? "Sign In" : "Create one"}
                </button>
              </p>
            )}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
