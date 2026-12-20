"use client";

import { useEffect, useState } from "react";
import { App, Button, Input, Modal } from "antd";
import { authService } from "utility/services";
import { PASSWORD_RULES, passwordError } from "utility/passwordRules";
import { CheckIcon, LockIcon, MailIcon } from "components/icons";
import styles from "./ResetPasswordModal.module.css";

type Step = "send" | "code" | "password" | "done";

const RESEND_SECONDS = 60;
const STEPS: { key: Exclude<Step, "done">; label: string }[] = [
  { key: "send", label: "Email" },
  { key: "code", label: "Verify" },
  { key: "password", label: "New password" },
];

export type ResetPasswordModalProps = {
  open: boolean;
  email: string;
  onClose: () => void;
};

/** Give it a new `key` each time it opens so it starts from step one.
 * Signed-in password reset: email a code, check it, then set a new password, all without leaving the page. */
export function ResetPasswordModal({ open, email, onClose }: ResetPasswordModalProps) {
  const { message } = App.useApp();
  const [step, setStep] = useState<Step>("send");
  const [code, setCode] = useState("");
  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const errorText = (err: unknown, fallback: string) => (err instanceof Error && err.message ? err.message : fallback);

  const sendCode = async () => {
    setLoading(true);
    setError("");
    try {
      await authService.forgotPassword(email);
      setStep("code");
      setCooldown(RESEND_SECONDS);
      message.success(`Code sent to ${email}`);
    } catch (err) {
      setError(errorText(err, "Could not send the code. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  const verifyCode = async () => {
    if (code.trim().length < 6) {
      setError("Please enter the 6-digit code from your email.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const result = await authService.verifyResetCode(email, code.trim());
      setToken(result.resetToken);
      setStep("password");
    } catch (err) {
      setError(errorText(err, "That code is wrong or has expired."));
    } finally {
      setLoading(false);
    }
  };

  const savePassword = async () => {
    const ruleError = passwordError(password);
    if (ruleError) return setError(ruleError);
    if (password !== confirm) return setError("Passwords do not match.");
    setLoading(true);
    setError("");
    try {
      await authService.resetPassword(email, token, password);
      setStep("done");
    } catch (err) {
      setError(errorText(err, "Could not update your password. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  const stepIndex = STEPS.findIndex((s) => s.key === step);
  const allRulesPass = PASSWORD_RULES.every((rule) => rule.test(password));

  return (
    <Modal open={open} onCancel={onClose} footer={null} centered width={440} destroyOnHidden title={null}>
      <div className={styles.wrap}>
        {step !== "done" && (
          <ol className={styles.steps} aria-label="Progress">
            {STEPS.map((s, i) => (
              <li
                key={s.key}
                className={`${styles.step} ${i < stepIndex ? styles.stepDone : ""} ${i === stepIndex ? styles.stepActive : ""}`}
                aria-current={i === stepIndex ? "step" : undefined}
              >
                <span className={styles.stepDot}>{i < stepIndex ? <CheckIcon size={12} /> : i + 1}</span>
                <span className={styles.stepLabel}>{s.label}</span>
              </li>
            ))}
          </ol>
        )}

        {step === "send" && (
          <>
            <span className={styles.icon} aria-hidden="true"><MailIcon size={22} /></span>
            <h2 className={styles.title}>Reset your password</h2>
            <p className={styles.text}>
              We&apos;ll email a 6-digit code to <strong>{email}</strong> to confirm it&apos;s you.
            </p>
            {error && <p className={styles.error} role="alert">{error}</p>}
            <Button type="primary" size="large" block loading={loading} onClick={sendCode}>
              Send code
            </Button>
          </>
        )}

        {step === "code" && (
          <>
            <span className={styles.icon} aria-hidden="true"><MailIcon size={22} /></span>
            <h2 className={styles.title}>Check your email</h2>
            <p className={styles.text}>
              Enter the 6-digit code we sent to <strong>{email}</strong>.
            </p>
            <div className={styles.otp}>
              <Input.OTP length={6} value={code} onChange={(value) => setCode(value)} size="large" autoFocus />
            </div>
            {error && <p className={styles.error} role="alert">{error}</p>}
            <Button type="primary" size="large" block loading={loading} onClick={verifyCode}>
              Verify code
            </Button>
            <p className={styles.resend}>
              Didn&apos;t get it?{" "}
              {cooldown > 0 ? (
                <span>Resend in {cooldown}s</span>
              ) : (
                <button type="button" className={styles.linkBtn} onClick={sendCode} disabled={loading}>
                  Resend code
                </button>
              )}
            </p>
          </>
        )}

        {step === "password" && (
          <form
            className={styles.form}
            onSubmit={(e) => {
              e.preventDefault();
              void savePassword();
            }}
          >
            <span className={styles.icon} aria-hidden="true"><LockIcon size={22} /></span>
            <h2 className={styles.title}>Set a new password</h2>
            <label className={styles.label}>
              New password
              <Input.Password
                size="large"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                autoFocus
              />
            </label>
            <ul className={styles.rules}>
              {PASSWORD_RULES.map((rule) => {
                const ok = rule.test(password);
                return (
                  <li key={rule.id} className={ok ? styles.ruleOk : ""}>
                    <span className={styles.ruleMark} aria-hidden="true">{ok ? <CheckIcon size={10} /> : null}</span>
                    {rule.label}
                  </li>
                );
              })}
            </ul>
            <label className={styles.label}>
              Confirm new password
              <Input.Password
                size="large"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                autoComplete="new-password"
                status={confirm && confirm !== password ? "error" : undefined}
              />
            </label>
            {confirm && confirm !== password && <p className={styles.hint}>Passwords do not match.</p>}
            {error && <p className={styles.error} role="alert">{error}</p>}
            <Button
              type="primary"
              size="large"
              block
              htmlType="submit"
              loading={loading}
              disabled={!allRulesPass || password !== confirm}
            >
              Update password
            </Button>
          </form>
        )}

        {step === "done" && (
          <>
            <span className={`${styles.icon} ${styles.iconSuccess}`} aria-hidden="true"><CheckIcon size={24} /></span>
            <h2 className={styles.title}>Password updated</h2>
            <p className={styles.text}>Your new password is ready. Use it the next time you sign in.</p>
            <Button type="primary" size="large" block onClick={onClose}>
              Done
            </Button>
          </>
        )}
      </div>
    </Modal>
  );
}
