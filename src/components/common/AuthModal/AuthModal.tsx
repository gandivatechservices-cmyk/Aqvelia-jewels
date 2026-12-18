"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Alert, App, Button, Form, Input, Modal } from "antd";
import type { Rule } from "antd/es/form";
import { HeartOutlined, LockOutlined, MailOutlined, UserOutlined } from "@ant-design/icons";
import { useAppDispatch, useAppSelector } from "hooks/useAppStore";
import {
  selectIsAuthModalOpen,
  selectAuthModalTab,
  selectAuthModalMessage,
  selectPendingAction,
  closeAuthModal,
  clearPendingAction,
  loginThunk,
  registerThunk,
  addItem as addItemAction,
  toggleWishlistThunk,
  optimisticToggle,
} from "store";
import { BRAND_LOGO_ALT, BRAND_LOGO_SRC } from "components/icons";
import styles from "./AuthModal.module.css";

type AuthTab = "login" | "register";

type FieldConfig = {
  name: string;
  label: string;
  placeholder: string;
  autoComplete: string;
  icon: typeof MailOutlined;
  password?: boolean;
  rules: Rule[];
};

const EMAIL_FIELD: FieldConfig = {
  name: "email",
  label: "Email Address",
  placeholder: "name@example.com",
  autoComplete: "email",
  icon: MailOutlined,
  rules: [
    { required: true, message: "Please enter your email" },
    { type: "email", message: "Please enter a valid email address" },
  ],
};

/** Everything that differs between the two modes lives here, so adding a field or a mode is a one-place change. */
const AUTH_TABS: Record<
  AuthTab,
  {
    label: string;
    heading: string;
    subtitle: string;
    submit: string;
    switchPrompt: string;
    switchAction: string;
    switchTo: AuthTab;
    fields: FieldConfig[];
  }
> = {
  login: {
    label: "Sign In",
    heading: "Welcome back",
    subtitle: "Sign in to access your cart, wishlist and orders.",
    submit: "Sign In",
    switchPrompt: "New to Aqvelia?",
    switchAction: "Create an account",
    switchTo: "register",
    fields: [
      EMAIL_FIELD,
      {
        name: "password",
        label: "Password",
        placeholder: "Enter your password",
        autoComplete: "current-password",
        icon: LockOutlined,
        password: true,
        rules: [{ required: true, message: "Please enter your password" }],
      },
    ],
  },
  register: {
    label: "Create Account",
    heading: "Join Aqvelia",
    subtitle: "Create your account for fast and easy shopping.",
    submit: "Create Account",
    switchPrompt: "Already have an account?",
    switchAction: "Sign in",
    switchTo: "login",
    fields: [
      {
        name: "name",
        label: "Full Name",
        placeholder: "John Doe",
        autoComplete: "name",
        icon: UserOutlined,
        rules: [{ required: true, message: "Please enter your name" }],
      },
      EMAIL_FIELD,
      {
        name: "password",
        label: "Password",
        placeholder: "Create a strong password",
        autoComplete: "new-password",
        icon: LockOutlined,
        password: true,
        rules: [
          { required: true, message: "Please enter your password" },
          { min: 6, message: "Password must be at least 6 characters" },
        ],
      },
    ],
  },
};

export function AuthModal() {
  const dispatch = useAppDispatch();
  const { message: antMessage } = App.useApp();

  const isOpen = useAppSelector(selectIsAuthModalOpen);
  const activeTabFromStore = useAppSelector(selectAuthModalTab);
  const modalMessage = useAppSelector(selectAuthModalMessage);
  const pendingAction = useAppSelector(selectPendingAction);

  const [activeTab, setActiveTab] = useState<AuthTab>("login");
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [loginForm] = Form.useForm();
  const [registerForm] = Form.useForm();

  useEffect(() => {
    if (isOpen) {
      setActiveTab(activeTabFromStore);
      setErrorMessage(null);
    }
  }, [isOpen, activeTabFromStore]);

  const handleClose = () => {
    dispatch(closeAuthModal());
    dispatch(clearPendingAction());
    setErrorMessage(null);
  };

  const handleActionAfterAuth = async () => {
    if (pendingAction) {
      if (pendingAction.type === "addToCart") {
        dispatch(
          addItemAction({
            item: pendingAction.payload.item,
            qty: pendingAction.payload.qty,
            isAuthenticated: true,
          })
        );
        antMessage.success("Item added to your basket!");
      } else if (pendingAction.type === "wishlist") {
        const pId = pendingAction.payload.productId;
        dispatch(optimisticToggle({ productId: pId, wasWishlisted: false }));
        await dispatch(toggleWishlistThunk({ productId: pId, wasWishlisted: false }));
        antMessage.success("Saved to your wishlist!");
      }
      dispatch(clearPendingAction());
    }
  };

  const handleLoginSubmit = async (values: { email: string; password: string }) => {
    setSubmitting(true);
    setErrorMessage(null);
    try {
      await dispatch(loginThunk(values)).unwrap();
      antMessage.success("Welcome back!");
      await handleActionAfterAuth();
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : String(err) || "Invalid email or password.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (values: { name: string; email: string; password: string }) => {
    setSubmitting(true);
    setErrorMessage(null);
    try {
      await dispatch(registerThunk(values)).unwrap();
      antMessage.success("Account created successfully!");
      await handleActionAfterAuth();
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : String(err) || "Failed to create account.");
    } finally {
      setSubmitting(false);
    }
  };

  const config = AUTH_TABS[activeTab];
  const form = activeTab === "login" ? loginForm : registerForm;
  const onFinish = activeTab === "login" ? handleLoginSubmit : handleRegisterSubmit;

  const switchTab = (key: AuthTab) => {
    setActiveTab(key);
    setErrorMessage(null);
  };

  return (
    <Modal
      open={isOpen}
      onCancel={handleClose}
      footer={null}
      destroyOnHidden
      centered
      width="min(440px, calc(100vw - 24px))"
      className={styles.modal}
    >
      <div className={styles.modalHeader}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={BRAND_LOGO_SRC} alt={BRAND_LOGO_ALT} className={styles.brandLogo} />
        <h2 className={styles.heading}>{config.heading}</h2>
        <p className={styles.modalSubtitle}>{config.subtitle}</p>
      </div>

      <div className={styles.switcher} role="tablist" aria-label="Sign in or create account">
        {(Object.keys(AUTH_TABS) as AuthTab[]).map((key) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={activeTab === key}
            className={`${styles.switchBtn} ${activeTab === key ? styles.switchActive : ""}`}
            onClick={() => switchTab(key)}
          >
            {AUTH_TABS[key].label}
          </button>
        ))}
      </div>

      {modalMessage && (
        <div className={styles.notice} role="status">
          <span className={styles.noticeIcon}>
            <HeartOutlined />
          </span>
          <p className={styles.noticeText}>{modalMessage}</p>
        </div>
      )}
      {errorMessage && (
        <Alert
          title={errorMessage}
          type="error"
          showIcon
          closable
          onClose={() => setErrorMessage(null)}
          className={styles.alertBanner}
        />
      )}

      <Form key={activeTab} form={form} layout="vertical" onFinish={onFinish} requiredMark={false} className={styles.form}>
        {config.fields.map((field) => {
          const Control = field.password ? Input.Password : Input;
          return (
            <Form.Item key={field.name} label={field.label} name={field.name} rules={field.rules}>
              <Control
                prefix={<field.icon className={styles.inputIcon} />}
                placeholder={field.placeholder}
                autoComplete={field.autoComplete}
                size="large"
                className={styles.input}
              />
            </Form.Item>
          );
        })}

        {activeTab === "login" && (
          <div className={styles.forgotRow}>
            <Link href="/forgot-password" onClick={handleClose} className={styles.link}>
              Forgot password?
            </Link>
          </div>
        )}

        <Button type="primary" htmlType="submit" loading={submitting} block size="large" className={styles.submitBtn}>
          {config.submit}
        </Button>
      </Form>

      <p className={styles.switchText}>
        {config.switchPrompt}{" "}
        <button type="button" className={styles.link} onClick={() => switchTab(config.switchTo)}>
          {config.switchAction}
        </button>
      </p>
    </Modal>
  );
}
