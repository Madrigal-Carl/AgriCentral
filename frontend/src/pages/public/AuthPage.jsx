import { Link } from "react-router-dom";
import { useState } from "react";
import { motion } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, Eye, EyeOff, Loader2 } from "lucide-react";

import logoAsset from "@/assets/logo.png";
import farmAsset from "@/assets/images/farm.jpg";
import { registerSchema, loginSchema } from "@/schemas/auth.schema";
import useAuth from "@/hooks/useAuth";
import { ForgotPasswordFlow } from "@/components/auth/ForgotPasswordFlow";
import { PhoneInput } from "@/components/ui/PhoneInput";
import { TermsModal } from "@/components/legal/TermsModal";
import { applyServerErrors } from "@/utils/getErrorMessage";
import { useT } from "@/i18n";
import {
  inputClass,
  labelClass,
  primaryButtonClass,
  noticeClass,
  successClass,
  eyebrowClass,
  titleClass,
  descriptionClass,
} from "@/components/auth/authStyles";

/* Palette: brand #00A36C · forest #0F3D2E · harvest gold #E0A526 · mint #F1F8F3 */

function FieldLines({ className = "" }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 400 200"
      fill="none"
      className={className}
    >
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <path
          key={i}
          d={`M-20 ${190 - i * 24} C 100 ${150 - i * 24}, 260 ${230 - i * 24}, 420 ${150 - i * 24}`}
          stroke="currentColor"
          strokeWidth="1.5"
        />
      ))}
    </svg>
  );
}

function WheatStalk({ className = "" }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 60 160"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      className={className}
    >
      <path d="M30 158V30" />
      {[34, 52, 70, 88].map((y) => (
        <g key={y}>
          <path
            d={`M30 ${y} C 18 ${y - 4}, 12 ${y - 14}, 14 ${y - 22} C 24 ${y - 18}, 30 ${y - 10}, 30 ${y}`}
          />
          <path
            d={`M30 ${y} C 42 ${y - 4}, 48 ${y - 14}, 46 ${y - 22} C 36 ${y - 18}, 30 ${y - 10}, 30 ${y}`}
          />
        </g>
      ))}
      <path d="M30 30 C 24 22, 24 12, 30 4 C 36 12, 36 22, 30 30Z" />
    </svg>
  );
}

export function AuthPage() {
  const [mode, setMode] = useState("signin");
  const [info, setInfo] = useState(null);
  const [success, setSuccess] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [termsTab, setTermsTab] = useState(null); // which tab TermsModal opens on, or null
  const { login, register: registerUser } = useAuth();
  const t = useT();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
    getValues,
    setValue,
    setError,
  } = useForm({
    resolver: zodResolver(mode === "signup" ? registerSchema : loginSchema),
    defaultValues: { fullname: "", email: "", contactNumber: "", password: "", confirmPassword: "", acceptTerms: false, rememberMe: false },
  });

  function switchMode(nextMode) {
    setMode(nextMode);
    setInfo(null);
    setSuccess(null);
    setShowPassword(false);
    setShowConfirmPassword(false);
    reset();
  }

  function handleResetComplete(message) {
    switchMode("signin");
    setSuccess(message || "Password updated. You can now sign in.");
  }

  async function onSubmit(values) {
    setInfo(null);
    setSuccess(null);
    try {
      if (mode === "signup") {
        await registerUser(values);
        switchMode("signin");
        setSuccess("Account created. Check your email and open the verification link before signing in.");
      } else {
        await login(values);
      }
    } catch (err) {
      if (mode === "signup" && applyServerErrors(err, setError)) return;
      setInfo(
        err?.response?.data?.message ??
          (mode === "signup"
            ? "Could not create account. Please try again."
            : "Invalid email or password."),
      );
    }
  }

  return (
    <main className="relative flex min-h-[100svh] items-center justify-center overflow-hidden bg-[#0F3D2E] px-5 py-16">
      <div
        className="absolute inset-0 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: `url(${farmAsset})` }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#0F3D2E]/80 via-[#0F3D2E]/65 to-[#0a2a20]/90" />
      <FieldLines className="pointer-events-none absolute inset-x-0 bottom-0 h-56 w-full text-white/10" />
      <WheatStalk className="pointer-events-none absolute -left-2 bottom-0 hidden h-64 text-[#E0A526]/25 lg:block" />
      <WheatStalk className="pointer-events-none absolute -right-2 bottom-0 hidden h-64 text-[#E0A526]/25 lg:block" />

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full max-w-md"
      >
        <div className="mb-6 flex flex-col items-center gap-2">
          <Link
            to="/"
            className="grid h-12 w-12 place-items-center rounded-lg bg-white/85 backdrop-blur-md sm:h-14 sm:w-14"
          >
            <img
              src={logoAsset}
              alt="AgriCentral"
              className="h-8 w-8 object-contain sm:h-10 sm:w-10"
            />
          </Link>
          <span className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-[#F3CC6B]">
            AgriCentral · PAgriO Platform
          </span>
        </div>

        <div className="rounded-xl bg-white p-7 shadow-xl">
          {mode === "forgot" ? (
            <ForgotPasswordFlow
              initialEmail={getValues("email")}
              onCancel={() => switchMode("signin")}
              onComplete={handleResetComplete}
            />
          ) : (
          <>
          <div className={eyebrowClass}>
            <span className="h-[3px] w-6 rounded-full bg-[#E0A526]" />
            {mode === "signin" ? "Account Access" : "Create Account"}
          </div>
          <h1 className={titleClass}>
            {mode === "signin"
              ? "Sign in to AgriCentral"
              : "Create your account"}
          </h1>
          <p className={descriptionClass}>
            {mode === "signin"
              ? "Manage your farms, resources, and reports in one place."
              : "Get started managing farms, livestock, and resources."}
          </p>

          <form
            onSubmit={handleSubmit(onSubmit)}
            className="mt-6 flex flex-col gap-4"
          >
            {mode === "signup" && (
              <div className="flex flex-col gap-1.5">
                <label htmlFor="fullname" className={labelClass}>
                  Full Name
                </label>
                <input
                  id="fullname"
                  type="text"
                  autoComplete="name"
                  {...register("fullname")}
                  className={inputClass}
                  placeholder="Juan Dela Cruz"
                />
                {errors.fullname && (
                  <p className="text-[12px] text-red-600">
                    {errors.fullname.message}
                  </p>
                )}
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <label htmlFor="email" className={labelClass}>
                Email
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                {...register("email")}
                className={inputClass}
                placeholder="you@organization.org"
              />
              {errors.email && (
                <p className="text-[12px] text-red-600">
                  {errors.email.message}
                </p>
              )}
            </div>

            {mode === "signup" && (
              <div className="flex flex-col gap-1.5">
                <label htmlFor="contactNumber" className={labelClass}>
                  {t("Contact Number")}
                </label>
                <PhoneInput
                  id="contactNumber"
                  invalid={Boolean(errors.contactNumber)}
                  {...register("contactNumber")}
                  className="rounded-[5px] !border-[#cfe0d5] !bg-white [&_input]:!text-[#0F3D2E] [&>span]:!bg-[#F1F8F3] [&>span]:!text-[#4c5a54]"
                />
                {errors.contactNumber && (
                  <p className="text-[12px] text-red-600">
                    {errors.contactNumber.message}
                  </p>
                )}
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <label htmlFor="password" className={labelClass}>
                {t("Password")}
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete={
                    mode === "signin" ? "current-password" : "new-password"
                  }
                  {...register("password")}
                  className={`w-full pr-10 ${inputClass}`}
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-[#6b7a73] transition-colors hover:text-[#00A36C]"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  tabIndex={-1}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="text-[12px] text-red-600">
                  {errors.password.message}
                </p>
              )}
              {mode === "signup" && (
                <div className="mt-3 flex flex-col gap-1.5">
                  <label htmlFor="confirmPassword" className={labelClass}>
                    {t("Confirm Password")}
                  </label>
                  <div className="relative">
                    <input
                      id="confirmPassword"
                      type={showConfirmPassword ? "text" : "password"}
                      autoComplete="new-password"
                      {...register("confirmPassword")}
                      className={`w-full pr-10 ${inputClass}`}
                      placeholder="••••••••"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((v) => !v)}
                      className="absolute inset-y-0 right-0 flex items-center px-3 text-[#6b7a73] transition-colors hover:text-[#00A36C]"
                      aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                      tabIndex={-1}
                    >
                      {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {errors.confirmPassword && (
                    <p className="text-[12px] text-red-600">
                      {errors.confirmPassword.message}
                    </p>
                  )}
                </div>
              )}
              {mode === "signup" && (
                <div className="mt-3 flex flex-col gap-1">
                  <div className="flex items-start gap-2 text-[13px] text-[#3F4B46]">
                    <input
                      id="acceptTerms"
                      type="checkbox"
                      {...register("acceptTerms")}
                      className="mt-0.5 h-4 w-4 shrink-0 rounded-[3px] border-[#cfe0d5] accent-[#00A36C]"
                    />
                    <span>
                      <label htmlFor="acceptTerms" className="cursor-pointer">{t("I agree to AgriCentral’s")}</label>{" "}
                      <button type="button" onClick={() => setTermsTab("terms")} className="font-medium text-[#00A36C] hover:underline">
                        {t("Terms and Conditions")}
                      </button>{" "}
                      {t("and")}{" "}
                      <button type="button" onClick={() => setTermsTab("privacy")} className="font-medium text-[#00A36C] hover:underline">
                        {t("Privacy Policy")}
                      </button>
                    </span>
                  </div>
                  {errors.acceptTerms && (
                    <p className="text-[12px] text-red-600">
                      {errors.acceptTerms.message}
                    </p>
                  )}
                </div>
              )}
              {mode === "signin" && (
                <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-[13px]">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-[#3F4B46]">
                    <input
                      type="checkbox"
                      {...register("rememberMe")}
                      className="h-4 w-4 rounded-[3px] border-[#cfe0d5] accent-[#00A36C]"
                    />
                    Remember me
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setInfo(null);
                      setSuccess(null);
                      setMode("forgot");
                    }}
                    className="font-medium text-[#00A36C] hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
              )}
            </div>

            {success && (
              <div role="status" className={successClass}>
                {success}
              </div>
            )}

            {info && (
              <div role="alert" className={noticeClass}>
                {info}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className={primaryButtonClass}
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  {mode === "signin" ? "Sign In" : "Create Account"}
                  <ArrowRight className="h-3.5 w-3.5" />
                </>
              )}
            </button>
          </form>

          <div className="mt-6 border-t border-[#d9e8de] pt-5 text-center text-[13px] text-[#4c5a54]">
            {mode === "signin" ? (
              <>
                New to AgriCentral?{" "}
                <button
                  type="button"
                  onClick={() => switchMode("signup")}
                  className="font-medium text-[#00A36C] hover:underline"
                >
                  Create an account
                </button>
              </>
            ) : (
              <>
                Already have an account?{" "}
                <button
                  type="button"
                  onClick={() => switchMode("signin")}
                  className="font-medium text-[#00A36C] hover:underline"
                >
                  Sign in
                </button>
              </>
            )}
          </div>
          </>
          )}
        </div>

        {termsTab && (
          <TermsModal
            key={termsTab}
            tab={termsTab}
            onClose={() => setTermsTab(null)}
            onAgree={() => {
              setValue("acceptTerms", true, { shouldValidate: true });
              setTermsTab(null);
            }}
          />
        )}

        <div className="mt-5 text-center">
          <Link
            to="/"
            className="font-mono text-[11px] uppercase tracking-[0.16em] text-white/70 transition-colors hover:text-[#5be0ac]"
          >
            ← Back to home
          </Link>
        </div>
      </motion.div>
    </main>
  );
}
