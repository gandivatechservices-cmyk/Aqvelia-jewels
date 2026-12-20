"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AtlasLogo,
  MenuIcon,
  CartIcon,
  UserIcon,
} from "components/icons";
import { Drawer } from "components/ui/Drawer";
import { SearchAutocomplete } from "components/common/SearchAutocomplete";
import { useAuth, useCart, useHeaderSettings } from "hooks";
import { formatDisplayPrice } from "../../../lib/currency/displayCurrencyStore";
import { useDisplayCurrency } from "../../../hooks/useDisplayCurrency";
import { useStoreCurrency } from "../../../hooks/useStoreCurrency";
import { CurrencySelector } from "../CurrencySelector";
import styles from "./MobileHeader.module.css";

export type MobileHeaderProps = {
  onOpenCart?: () => void;
};

export function MobileHeader({ onOpenCart }: MobileHeaderProps) {
  const router = useRouter();
  const { user, isAuthenticated, logout } = useAuth();
  const { totalItems, totalPrice } = useCart();
  const storeCurrency = useStoreCurrency();
  const { logo, search, basketLabel } = useHeaderSettings();
  useDisplayCurrency(); // re-render when the shopper changes currency

  const [mounted, setMounted] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const isAdmin = user?.role === "admin" || user?.role === "superadmin";

  useEffect(() => {
    setMounted(true);
  }, []);

  // Home, Cart, Wishlist and Account are already in the bottom bar, so the menu only lists everything else,
  // most-used first. Account links only show to signed-in shoppers.
  const menuGroups: { title: string; links: { href: string; label: string; highlight?: boolean }[] }[] = [
    {
      title: "Shop",
      links: [
        { href: "/products", label: "Shop All Jewellery" },
        { href: "/categories", label: "Collections" },
        { href: "/custom-jewellery", label: "Custom Jewellery" },
      ],
    },
    ...(mounted && isAuthenticated
      ? [
          {
            title: "My Account",
            links: [
              { href: "/orders", label: "My Orders" },
              ...(isAdmin ? [{ href: "/admin/dashboard", label: "Admin Console", highlight: true }] : []),
            ],
          },
        ]
      : []),
    {
      title: "Discover",
      links: [
        { href: "/about", label: "Our Story" },
        { href: "/manufacturing", label: "Our Manufacturing" },
        { href: "/reviews", label: "Customer Reviews" },
        { href: "/blog", label: "Blog & Guides" },
        { href: "/contact", label: "Contact Us" },
      ],
    },
  ];


  return (
    <div className={styles.mobileHeader}>
      {/* 1. TOP ROW: MENU, LOGO, BASKET */}
      <div className={styles.topRow}>
        <button
          type="button"
          onClick={() => setIsMenuOpen(true)}
          aria-label="Open navigation menu"
          className={styles.menuIconBtn}
        >
          <MenuIcon size={24} />
        </button>

        <Link href="/" className={styles.logoLink} aria-label={`${logo.text || "Store"} Home`}>
          <AtlasLogo height={26} text={logo.text} tagline={logo.tagline} imageUrl={logo.imageUrl} />
        </Link>

        <button
          type="button"
          onClick={onOpenCart ? onOpenCart : () => router.push("/cart")}
          aria-label={`${basketLabel} with ${mounted ? totalItems : 0} items, total ${mounted && totalPrice > 0 ? formatDisplayPrice(totalPrice, storeCurrency) : formatDisplayPrice(0, storeCurrency)}`}
          className={styles.cartIconBtn}
        >
          <div className={styles.cartWrap}>
            <CartIcon size={22} className={styles.cartIcon} />
            {mounted && totalItems > 0 && (
              <span className={styles.cartBadge}>{totalItems > 99 ? "99+" : totalItems}</span>
            )}
          </div>
        </button>
      </div>

      {/* 2. FULL-WIDTH SEARCH BAR */}
      <SearchAutocomplete variant="mobile" placeholder={search.placeholder} />


      {/* SIDEBAR DRAWER MENU */}
      <Drawer
        isOpen={isMenuOpen}
        onClose={() => setIsMenuOpen(false)}
        placement="left"
        className={styles.menuDrawer}
        title={
          <div className={styles.drawerUserSection}>
            {mounted && isAuthenticated ? (
                <div className={styles.userInfo}>
                  <div className={styles.userAvatar}>
                    <UserIcon size={22} />
                  </div>
                  <div className={styles.userMeta}>
                    <div className={styles.userName}>{user?.name}</div>
                    <div className={styles.userEmail}>{user?.email}</div>
                  </div>
                </div>
              ) : (
                <div className={styles.authButtons}>
                  <Link
                    href="/login"
                    prefetch={false}
                    onClick={() => setIsMenuOpen(false)}
                    className={styles.authLink}
                  >
                    Sign In
                  </Link>
                  <Link
                    href="/register"
                    prefetch={false}
                    onClick={() => setIsMenuOpen(false)}
                    className={styles.authLinkRegister}
                  >
                    Register
                  </Link>
                </div>
              )}
          </div>
        }
        footer={
          <div className={styles.drawerFooterStack}>
            <div className={styles.currencyRow}>
              <span className={styles.navGroupTitle}>Show prices in</span>
              <CurrencySelector variant="block" openUp />
            </div>
            {mounted && isAuthenticated && (
            <button
              type="button"
              onClick={() => {
                logout();
                setIsMenuOpen(false);
                router.push("/");
              }}
              className={styles.logoutBtn}
            >
              Sign Out
            </button>
            )}
          </div>
        }
      >
        <div className={styles.drawerContent}>

          <nav className={styles.drawerNav} aria-label="Menu">
            {menuGroups.map((group) => (
              <div key={group.title} className={styles.navGroup}>
                <span className={styles.navGroupTitle}>{group.title}</span>
                {group.links.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    prefetch={false}
                    onClick={() => setIsMenuOpen(false)}
                    className={`${styles.navItem} ${link.highlight ? styles.adminNav : ""}`}
                  >
                    <span>{link.label}</span>
                  </Link>
                ))}
              </div>
            ))}
          </nav>

        </div>
      </Drawer>
    </div>
  );
}

