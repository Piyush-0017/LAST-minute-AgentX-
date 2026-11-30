import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Heart,
  LogOut,
  Mic,
  Minus,
  PackageCheck,
  Plus,
  Search,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Tag,
  Trash2,
  TrendingUp,
  User,
  X,
} from 'lucide-react';
import {
  CheckoutModal,
  type CartEntry,
  type PlacedOrder,
} from './components/CheckoutModal';
import { DeliveryBikeLogo } from './components/DeliveryBikeLogo';
import { LoginPage, type AuthUser } from './components/LoginPage';
import { OrdersModal } from './components/OrdersModal';
import { ProductIllustration } from './components/ProductIllustration';
import { SecurityCenterModal } from './components/SecurityCenterModal';
import { StreamingWorkbench } from './components/StreamingWorkbench';
import { CATALOGUE } from './data/catalogue';
import { smartSearchCatalogue } from './engine/anticipatoryEngine';
import type { EngineConfig, Product } from './types';

const CATEGORIES = [
  'All',
  'Running Shoes',
  'Sneakers',
  'Hoodie',
  'T-Shirt',
  'Jacket',
  'Jeans',
  'Kurta',
  'Backpack',
  'Headphones',
  'Watch',
  'Sunglasses',
];

const API_BASE = 'http://127.0.0.1:3001';

export const App: React.FC = () => {
  const [selectedRequestId, setSelectedRequestId] = useState<string>('dev-001');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [headerQuery, setHeaderQuery] = useState<string>('');
  const [config, setConfig] = useState<EngineConfig>({
    confidenceThreshold: 82,
    maxWastedSearches: 4,
  });
  const [triggerVoice, setTriggerVoice] = useState(false);

  // Auth, Cart, Wishlist, Checkout & Orders state
  const [showLoginPage, setShowLoginPage] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [cart, setCart] = useState<CartEntry[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isOrdersOpen, setIsOrdersOpen] = useState(false);
  const [isSecurityOpen, setIsSecurityOpen] = useState(false);
  const [orders, setOrders] = useState<PlacedOrder[]>([]);
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [couponMsg, setCouponMsg] = useState('');
  const [searchDropdownOpen, setSearchDropdownOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [quickViewFromSearch, setQuickViewFromSearch] = useState<Product | null>(null);
  const [toast, setToast] = useState<{
    message: string;
    actionLabel?: string;
    onAction?: () => void;
  } | null>(null);

  const searchContainerRef = useRef<HTMLDivElement | null>(null);
  const accountMenuRef = useRef<HTMLDivElement | null>(null);

  const showToast = (message: string, actionLabel?: string, onAction?: () => void) => {
    setToast({ message, actionLabel, onAction });
  };

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 4200);
    return () => window.clearTimeout(t);
  }, [toast]);

  const searchAnalysis = useMemo(
    () => smartSearchCatalogue(CATALOGUE, headerQuery),
    [headerQuery]
  );

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target as Node)
      ) {
        setSearchDropdownOpen(false);
      }
      if (
        accountMenuRef.current &&
        !accountMenuRef.current.contains(e.target as Node)
      ) {
        setAccountMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  // Load cart, wishlist, and orders from backend on mount
  useEffect(() => {
    fetch(`${API_BASE}/api/cart`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.cart)) {
          setCart(data.cart);
        }
      })
      .catch(() => {});

    fetch(`${API_BASE}/api/wishlist`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.wishlistIds)) {
          setWishlistIds(data.wishlistIds);
        }
      })
      .catch(() => {});

    fetch(`${API_BASE}/api/orders`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.orders)) {
          setOrders(data.orders);
        }
      })
      .catch(() => {});
  }, []);

  const syncCartToBackend = (nextCart: CartEntry[]) => {
    fetch(`${API_BASE}/api/cart`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cart: nextCart }),
    }).catch(() => {});
  };

  const syncWishlistToBackend = (nextWishlist: string[]) => {
    fetch(`${API_BASE}/api/wishlist`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ wishlistIds: nextWishlist }),
    }).catch(() => {});
  };

  const handleAddToCart = (product: Product) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.product.id === product.id);
      const next = existing
        ? prev.map((c) =>
            c.product.id === product.id ? { ...c, qty: c.qty + 1 } : c
          )
        : [...prev, { product, qty: 1 }];
      syncCartToBackend(next);
      return next;
    });
    showToast(`Added ${product.name} (Size ${product.size}) to Cart`, 'View Cart →', () =>
      setIsCartOpen(true)
    );
  };

  const handleBuyNow = (product: Product) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.product.id === product.id);
      const next = existing
        ? prev.map((c) =>
            c.product.id === product.id ? { ...c, qty: c.qty + 1 } : c
          )
        : [...prev, { product, qty: 1 }];
      syncCartToBackend(next);
      return next;
    });
    setIsCartOpen(false);
    setIsWishlistOpen(false);
    setIsCheckoutOpen(true);
  };

  const handleUpdateQty = (productId: string, delta: number) => {
    setCart((prev) => {
      const next = prev
        .map((c) =>
          c.product.id === productId ? { ...c, qty: c.qty + delta } : c
        )
        .filter((c) => c.qty > 0);
      syncCartToBackend(next);
      return next;
    });
  };

  const handleToggleWishlist = (productId: string) => {
    setWishlistIds((prev) => {
      const removing = prev.includes(productId);
      const next = removing
        ? prev.filter((id) => id !== productId)
        : [...prev, productId];
      syncWishlistToBackend(next);
      showToast(
        removing ? 'Removed item from Wishlist' : 'Saved to Wishlist',
        'Open Wishlist →',
        () => setIsWishlistOpen(true)
      );
      return next;
    });
  };

  const handleApplyCoupon = (overrideCode?: string) => {
    const code = (overrideCode ?? couponInput).trim().toUpperCase();
    if (overrideCode) setCouponInput(code);
    if (code === 'GENZ10' || code === 'LAST100') {
      setAppliedCoupon(code);
      const msg = code === 'GENZ10' ? '10% Gen Z discount applied!' : '₹100 instant off applied!';
      setCouponMsg(msg);
      showToast(`Coupon ${code} applied!`, 'Open Cart →', () => setIsCartOpen(true));
    } else {
      setAppliedCoupon(null);
      setCouponMsg('Try GENZ10 (10% off) or LAST100 (₹100 off)');
    }
  };

  if (showLoginPage) {
    return (
      <LoginPage
        onLoginSuccess={(loggedInUser) => {
          setUser(loggedInUser);
          setShowLoginPage(false);
          showToast(`Welcome back, ${loggedInUser.name}!`, 'My Orders →', () =>
            setIsOrdersOpen(true)
          );
        }}
        onBack={() => setShowLoginPage(false)}
      />
    );
  }

  const totalCartItems = cart.reduce((sum, item) => sum + item.qty, 0);
  const subtotal = cart.reduce((sum, item) => sum + item.product.price * item.qty, 0);
  const discount =
    appliedCoupon === 'GENZ10'
      ? Math.round(subtotal * 0.1)
      : appliedCoupon === 'LAST100' && subtotal > 200
        ? 100
        : 0;
  const totalCartPrice = Math.max(0, subtotal - discount);

  const handleLogout = () => {
    if (user?.token) {
      fetch(`${API_BASE}/api/auth/logout`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${user.token}` },
      }).catch(() => {});
    }
    setUser(null);
  };

  return (
    <div className="app-shell">
      {/* 3D Animated Perspective Storefront Background */}
      <div className="bg-3d-stage" aria-hidden="true">
        <div className="bg-3d-grid" />
        <div
          className="orb-3d"
          style={{
            width: '320px',
            height: '320px',
            background: 'radial-gradient(circle at 30% 30%, rgba(255,255,255,0.9), rgba(244,114,182,0.38))',
            top: '80px',
            left: '-90px',
            boxShadow: '0 24px 60px rgba(236, 72, 153, 0.22)',
          }}
        />
        <div
          className="cube-3d"
          style={{
            width: '220px',
            height: '220px',
            background: 'linear-gradient(135deg, rgba(255,255,255,0.75), rgba(168,85,247,0.28))',
            top: '22%',
            right: '-60px',
            boxShadow: '0 24px 54px rgba(168, 85, 247, 0.2)',
          }}
        />
        <div
          className="orb-3d"
          style={{
            width: '180px',
            height: '180px',
            background: 'radial-gradient(circle at 35% 35%, rgba(255,255,255,0.85), rgba(251,146,60,0.24))',
            bottom: '10%',
            left: '42%',
            animationDelay: '-4s',
          }}
        />
      </div>

      {/* Baby Pink + Lavender LAST minute Header */}
      <header className="fk-header">
        <div className="fk-header-inner">
          <div className="fk-logo">
            <div className="fk-logo-main">
              <DeliveryBikeLogo size={26} color="#FDE047" accentColor="#FFFFFF" />
              <span>LAST minute</span>
            </div>
            <div className="fk-logo-sub">
              Express <span>Anticipatory</span>
            </div>
          </div>

          <div
            ref={searchContainerRef}
            style={{ position: 'relative', flex: '1 1 380px' }}
          >
            <form
              className="fk-search-wrap"
              style={{ width: '100%' }}
              onSubmit={(e) => {
                e.preventDefault();
                setSearchDropdownOpen(false);
              }}
            >
              <input
                type="text"
                className="fk-search-input"
                value={headerQuery}
                onFocus={() => setSearchDropdownOpen(true)}
                onChange={(e) => {
                  setHeaderQuery(e.target.value);
                  setSearchDropdownOpen(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setSearchDropdownOpen(false);
                }}
                placeholder='Search for products, brands, typos or Hinglish (e.g. "black running shoes size 9 under 2000")'
                aria-label="Search for products, brands and more"
              />
              {headerQuery && (
                <button
                  type="button"
                  onClick={() => setHeaderQuery('')}
                  title="Clear search"
                  style={{
                    border: 'none',
                    background: 'transparent',
                    cursor: 'pointer',
                    color: '#9d5c7c',
                    padding: '4px',
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  <X size={15} />
                </button>
              )}
              <button
                type="button"
                onClick={() => setTriggerVoice(true)}
                title="Voice Search"
                style={{
                  border: 'none',
                  background: 'transparent',
                  cursor: 'pointer',
                  color: '#ec4899',
                  padding: '6px',
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                <Mic size={18} />
              </button>
              <button
                type="submit"
                title="Search"
                style={{
                  border: 'none',
                  background: 'transparent',
                  color: '#ec4899',
                  padding: '6px 8px',
                  cursor: 'pointer',
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                <Search size={18} />
              </button>
            </form>

            {/* Live Smart Suggestions & Common Items Dropdown */}
            {searchDropdownOpen && (
              <div
                style={{
                  position: 'absolute',
                  top: 'calc(100% + 6px)',
                  left: 0,
                  right: 0,
                  zIndex: 90,
                  background: '#ffffff',
                  borderRadius: '12px',
                  border: '1px solid #fbcfe8',
                  boxShadow: '0 20px 44px rgba(131, 24, 67, 0.22)',
                  padding: '14px',
                  color: 'var(--text-primary)',
                  maxHeight: '76vh',
                  overflowY: 'auto',
                }}
              >
                {searchAnalysis.wordFixes.length > 0 && (
                  <div
                    style={{
                      marginBottom: '10px',
                      padding: '6px 10px',
                      borderRadius: '8px',
                      background: '#fff5f8',
                      border: '1px solid #fbcfe8',
                      fontSize: '0.76rem',
                      color: '#db2777',
                      fontWeight: 700,
                    }}
                  >
                    Auto-corrected:{' '}
                    {searchAnalysis.wordFixes.map((f) => `"${f.from}" → "${f.to}"`).join(', ')}
                  </div>
                )}

                {/* Common / Autocomplete Query Suggestions */}
                <div style={{ marginBottom: '12px' }}>
                  <div
                    style={{
                      fontSize: '0.7rem',
                      fontWeight: 800,
                      textTransform: 'uppercase',
                      letterSpacing: '0.06em',
                      color: '#9d5c7c',
                      marginBottom: '6px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '5px',
                    }}
                  >
                    <TrendingUp size={13} color="#ec4899" />
                    {headerQuery.trim() ? 'Smart Query Suggestions' : 'Common Searches'}
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {searchAnalysis.querySuggestions.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => {
                          setHeaderQuery(q);
                          setSearchDropdownOpen(false);
                        }}
                        style={{
                          border: '1px solid #fbcfe8',
                          background: '#fdf2f8',
                          color: '#831843',
                          borderRadius: '999px',
                          padding: '5px 11px',
                          fontSize: '0.76rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                        }}
                      >
                        <Search size={11} color="#ec4899" />
                        {q}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Common / Matching Items Preview */}
                <div>
                  <div
                    style={{
                      fontSize: '0.7rem',
                      fontWeight: 800,
                      textTransform: 'uppercase',
                      letterSpacing: '0.06em',
                      color: '#9d5c7c',
                      marginBottom: '8px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '5px',
                    }}
                  >
                    <Sparkles size={13} color="#a855f7" />
                    {headerQuery.trim()
                      ? `Top Matching & Common Items (${searchAnalysis.products.length} found)`
                      : 'Popular & Common Items'}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {searchAnalysis.commonProducts.map((prod) => (
                      <div
                        key={prod.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '10px',
                          padding: '7px 10px',
                          borderRadius: '10px',
                          background: '#fff8fb',
                          border: '1px solid #fce7f3',
                          cursor: 'pointer',
                        }}
                        onClick={() => {
                          setQuickViewFromSearch(prod);
                          setSearchDropdownOpen(false);
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <div style={{ width: '40px', height: '40px', flexShrink: 0 }}>
                            <ProductIllustration
                              category={prod.category}
                              colour={prod.colour}
                              productId={prod.id}
                              alt={prod.name}
                            />
                          </div>
                          <div>
                            <div style={{ fontWeight: 700, fontSize: '0.82rem', color: '#3b0724' }}>
                              {prod.name}
                            </div>
                            <div style={{ fontSize: '0.72rem', color: '#6b3450' }}>
                              {prod.brand} · {prod.category} · {prod.colour}
                            </div>
                          </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span className="mono" style={{ fontWeight: 800, fontSize: '0.84rem', color: '#db2777' }}>
                            ₹{prod.price.toLocaleString('en-IN')}
                          </span>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            style={{ padding: '4px 9px', fontSize: '0.72rem' }}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleAddToCart(prod);
                            }}
                          >
                            + Add
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="fk-nav-pills">
            <button
              type="button"
              className="fk-nav-btn"
              onClick={() => setIsSecurityOpen(true)}
              title="Security Center & Audit Log"
            >
              <ShieldCheck size={15} color="#A7F3D0" />
              Secured
            </button>
            <button
              type="button"
              className="fk-nav-btn"
              onClick={() => setIsOrdersOpen(true)}
            >
              <PackageCheck size={15} />
              Orders ({orders.length})
            </button>
            <button
              type="button"
              className="fk-nav-btn"
              onClick={() => setIsWishlistOpen(true)}
            >
              <Heart size={15} />
              Wishlist ({wishlistIds.length})
            </button>
            <button
              type="button"
              className="fk-nav-btn"
              onClick={() => setIsCartOpen(true)}
            >
              <ShoppingCart size={15} />
              Cart ({totalCartItems})
            </button>
            {user ? (
              <div ref={accountMenuRef} style={{ position: 'relative' }}>
                <button
                  type="button"
                  className="fk-nav-btn"
                  onClick={() => setAccountMenuOpen((o) => !o)}
                  title={`Signed in as ${user.email}`}
                >
                  <User size={15} />
                  {user.name}
                </button>
                {accountMenuOpen && (
                  <div
                    style={{
                      position: 'absolute',
                      top: 'calc(100% + 8px)',
                      right: 0,
                      width: '220px',
                      background: '#fff',
                      color: 'var(--text-primary)',
                      borderRadius: '12px',
                      border: '1px solid #fbcfe8',
                      boxShadow: '0 16px 36px rgba(131, 24, 67, 0.22)',
                      padding: '8px',
                      zIndex: 95,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '4px',
                    }}
                  >
                    <div style={{ padding: '6px 10px', borderBottom: '1px solid #fce7f3', fontSize: '0.73rem', color: 'var(--text-secondary)' }}>
                      Signed in as <strong style={{ color: '#db2777' }}>{user.email}</strong>
                    </div>
                    <button
                      type="button"
                      className="btn btn-sm"
                      style={{ justifyContent: 'flex-start', border: 'none' }}
                      onClick={() => {
                        setAccountMenuOpen(false);
                        setIsOrdersOpen(true);
                      }}
                    >
                      <PackageCheck size={14} color="#ec4899" /> My Orders &amp; Returns
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm"
                      style={{ justifyContent: 'flex-start', border: 'none' }}
                      onClick={() => {
                        setAccountMenuOpen(false);
                        setIsWishlistOpen(true);
                      }}
                    >
                      <Heart size={14} color="#ec4899" /> My Wishlist ({wishlistIds.length})
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm"
                      style={{ justifyContent: 'flex-start', border: 'none' }}
                      onClick={() => {
                        setAccountMenuOpen(false);
                        setIsSecurityOpen(true);
                      }}
                    >
                      <ShieldCheck size={14} color="#10b981" /> Security Center
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm"
                      style={{ justifyContent: 'flex-start', border: 'none', color: '#e11d48' }}
                      onClick={() => {
                        setAccountMenuOpen(false);
                        handleLogout();
                        showToast('Session revoked and signed out.');
                      }}
                    >
                      <LogOut size={14} /> Revoke Session &amp; Logout
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button
                type="button"
                className="fk-nav-btn"
                onClick={() => setShowLoginPage(true)}
              >
                <User size={15} />
                Login
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Express Promo & Trust Bar */}
      <div
        style={{
          position: 'relative',
          zIndex: 1,
          background: 'rgba(255, 255, 255, 0.84)',
          backdropFilter: 'blur(8px)',
          borderBottom: '1px solid #fbcfe8',
          padding: '6px 20px',
          fontSize: '0.76rem',
          color: '#831843',
        }}
      >
        <div
          style={{
            maxWidth: '1380px',
            margin: '0 auto',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap', fontWeight: 600 }}>
            <span>⚡ Express 24h Delivery</span>
            <span>🔄 Easy 7-Day Returns &amp; Instant Refunds</span>
            <span>🔒 HMAC-256 + 2FA Protected</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span>Promo:</span>
            <button
              type="button"
              onClick={() => handleApplyCoupon('GENZ10')}
              style={{
                border: '1px dashed #ec4899',
                background: '#fdf2f8',
                color: '#db2777',
                borderRadius: '999px',
                padding: '2px 10px',
                fontSize: '0.72rem',
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              Tap GENZ10 (10% OFF)
            </button>
            <button
              type="button"
              onClick={() => handleApplyCoupon('LAST100')}
              style={{
                border: '1px dashed #a855f7',
                background: '#faf5ff',
                color: '#7e22ce',
                borderRadius: '999px',
                padding: '2px 10px',
                fontSize: '0.72rem',
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              LAST100 (₹100 OFF)
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Category Strip */}
      <div className="fk-category-strip">
        <div className="fk-category-inner">
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              fontSize: '0.75rem',
              fontWeight: 700,
              color: '#db2777',
              marginRight: '4px',
              whiteSpace: 'nowrap',
            }}
          >
            <Sparkles size={13} /> Categories:
          </span>
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`fk-cat-pill ${selectedCategory === cat ? 'active' : ''}`}
              onClick={() => setSelectedCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <main className="main-container">
        <StreamingWorkbench
          selectedRequestId={selectedRequestId}
          onSelectRequestId={setSelectedRequestId}
          config={config}
          onChangeConfig={setConfig}
          autoTriggerVoice={triggerVoice}
          onVoiceTriggerHandled={() => setTriggerVoice(false)}
          externalCustomQuery={headerQuery}
          externalQuickViewProduct={quickViewFromSearch}
          onQuickViewConsumed={() => setQuickViewFromSearch(null)}
          selectedCategoryFilter={selectedCategory}
          onSelectCategory={setSelectedCategory}
          onAddToCart={handleAddToCart}
          onBuyNow={handleBuyNow}
          wishlistIds={wishlistIds}
          onToggleWishlist={handleToggleWishlist}
        />
      </main>

      {/* Slide-over Cart Drawer */}
      {isCartOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 100,
            background: 'rgba(59, 7, 36, 0.35)',
            display: 'flex',
            justifyContent: 'flex-end',
          }}
          onClick={() => setIsCartOpen(false)}
        >
          <div
            style={{
              width: 'min(430px, 100vw)',
              height: '100%',
              background: '#fff',
              padding: '20px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              boxShadow: '-8px 0 30px rgba(0,0,0,0.15)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ overflowY: 'auto' }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  paddingBottom: '12px',
                  borderBottom: '1px solid var(--border-subtle)',
                  marginBottom: '14px',
                }}
              >
                <strong style={{ fontSize: '1.05rem' }}>My Cart ({totalCartItems})</strong>
                <button type="button" className="btn btn-sm" onClick={() => setIsCartOpen(false)}>
                  <X size={15} />
                </button>
              </div>

              {cart.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px 12px', color: 'var(--text-muted)' }}>
                  Your cart is empty. Add products from the storefront!
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {cart.map(({ product, qty }) => (
                    <div
                      key={product.id}
                      style={{
                        padding: '12px',
                        borderRadius: '10px',
                        border: '1px solid var(--border-subtle)',
                        background: '#fff5f8',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '10px',
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.86rem' }}>{product.name}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                          {product.brand} · {product.colour} · Size {product.size}
                        </div>
                        <div style={{ fontWeight: 700, color: '#db2777', marginTop: '4px' }}>
                          ₹{(product.price * qty).toLocaleString('en-IN')}
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => handleUpdateQty(product.id, -1)}
                        >
                          <Minus size={12} />
                        </button>
                        <span className="mono" style={{ fontWeight: 700 }}>{qty}</span>
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => handleUpdateQty(product.id, 1)}
                        >
                          <Plus size={12} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => handleUpdateQty(product.id, -qty)}
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {cart.length > 0 && (
              <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '14px' }}>
                {/* Coupon Input */}
                <div style={{ display: 'flex', gap: '6px', marginBottom: '6px' }}>
                  <input
                    className="input"
                    style={{ padding: '7px 10px', fontSize: '0.8rem' }}
                    placeholder="Coupon: GENZ10 or LAST100"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                  />
                  <button type="button" className="btn btn-sm" onClick={() => handleApplyCoupon()}>
                    <Tag size={13} /> Apply
                  </button>
                </div>
                {couponMsg && (
                  <div style={{ fontSize: '0.74rem', color: appliedCoupon ? '#10b981' : '#db2777', marginBottom: '8px', fontWeight: 600 }}>
                    {couponMsg}
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                  <span>Subtotal</span>
                  <span>₹{subtotal.toLocaleString('en-IN')}</span>
                </div>
                {discount > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', color: '#10b981', fontWeight: 600 }}>
                    <span>Discount ({appliedCoupon})</span>
                    <span>-₹{discount.toLocaleString('en-IN')}</span>
                  </div>
                )}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    margin: '8px 0 12px',
                    fontSize: '1.02rem',
                    fontWeight: 800,
                  }}
                >
                  <span>Total Amount</span>
                  <span>₹{totalCartPrice.toLocaleString('en-IN')}</span>
                </div>
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ width: '100%', padding: '11px' }}
                  onClick={() => {
                    setIsCartOpen(false);
                    setIsCheckoutOpen(true);
                  }}
                >
                  Proceed to Checkout →
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Full Checkout Flow Modal (Address -> Payment -> Confirmation) */}
      {isCheckoutOpen && (
        <CheckoutModal
          items={cart}
          subtotal={subtotal}
          discount={discount}
          total={totalCartPrice}
          coupon={appliedCoupon}
          user={user}
          onClose={() => setIsCheckoutOpen(false)}
          onOpenLogin={() => {
            setIsCheckoutOpen(false);
            setShowLoginPage(true);
          }}
          onTrackOrder={() => {
            setIsCheckoutOpen(false);
            setIsOrdersOpen(true);
          }}
          onOrderSuccess={(newOrder) => {
            setOrders((prev) => [newOrder, ...prev]);
            setCart([]);
            setAppliedCoupon(null);
            setCouponInput('');
            setCouponMsg('');
            showToast(`Order ${newOrder.orderId} confirmed!`, 'Track Order →', () =>
              setIsOrdersOpen(true)
            );
          }}
        />
      )}

      {/* Slide-over Wishlist Drawer */}
      {isWishlistOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 100,
            background: 'rgba(59, 7, 36, 0.35)',
            display: 'flex',
            justifyContent: 'flex-end',
          }}
          onClick={() => setIsWishlistOpen(false)}
        >
          <div
            style={{
              width: 'min(440px, 100vw)',
              height: '100%',
              background: '#fff',
              padding: '20px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              boxShadow: '-8px 0 30px rgba(0,0,0,0.15)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ overflowY: 'auto' }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  paddingBottom: '12px',
                  borderBottom: '1px solid var(--border-subtle)',
                  marginBottom: '14px',
                }}
              >
                <strong style={{ fontSize: '1.05rem' }}>My Wishlist ({wishlistIds.length})</strong>
                <button type="button" className="btn btn-sm" onClick={() => setIsWishlistOpen(false)}>
                  <X size={15} />
                </button>
              </div>

              {wishlistIds.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px 12px', color: 'var(--text-muted)' }}>
                  Your wishlist is empty. Tap the heart icon on any product!
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {CATALOGUE.filter((p) => wishlistIds.includes(p.id)).map((product) => (
                    <div
                      key={product.id}
                      style={{
                        padding: '12px',
                        borderRadius: '10px',
                        border: '1px solid var(--border-subtle)',
                        background: '#fff5f8',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '10px',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div style={{ width: '48px', height: '48px', flexShrink: 0 }}>
                          <ProductIllustration
                            category={product.category}
                            colour={product.colour}
                            productId={product.id}
                            alt={product.name}
                          />
                        </div>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '0.84rem' }}>{product.name}</div>
                          <div style={{ fontSize: '0.73rem', color: 'var(--text-secondary)' }}>
                            {product.brand} · {product.colour} · Size {product.size}
                          </div>
                          <div style={{ fontWeight: 700, color: '#db2777', marginTop: '3px' }}>
                            ₹{product.price.toLocaleString('en-IN')}
                          </div>
                        </div>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => {
                            handleAddToCart(product);
                            handleToggleWishlist(product.id);
                          }}
                        >
                          Move to Cart
                        </button>
                        <div style={{ display: 'flex', gap: '4px' }}>
                          <button
                            type="button"
                            className="btn btn-sm"
                            style={{ flex: 1, fontSize: '0.7rem' }}
                            onClick={() => handleBuyNow(product)}
                          >
                            Buy Now
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm"
                            onClick={() => handleToggleWishlist(product.id)}
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {wishlistIds.length > 0 && (
              <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '12px' }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ width: '100%', padding: '10px' }}
                  onClick={() => {
                    const items = CATALOGUE.filter((p) => wishlistIds.includes(p.id));
                    items.forEach((p) => handleAddToCart(p));
                    setWishlistIds([]);
                    syncWishlistToBackend([]);
                    setIsWishlistOpen(false);
                    setIsCartOpen(true);
                  }}
                >
                  Move All ({wishlistIds.length}) to Cart →
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Full-Featured Orders & Live Tracking Modal */}
      {isOrdersOpen && (
        <OrdersModal
          orders={orders}
          onClose={() => setIsOrdersOpen(false)}
          onOrderUpdated={(updated) =>
            setOrders((prev) =>
              prev.map((o) => (o.orderId === updated.orderId ? updated : o))
            )
          }
          onReorder={(order) => {
            order.items.forEach(({ product, qty }) => {
              for (let i = 0; i < qty; i++) handleAddToCart(product);
            });
            setIsOrdersOpen(false);
            setIsCartOpen(true);
          }}
        />
      )}

      {/* Security Center & Audit Log Modal */}
      {isSecurityOpen && (
        <SecurityCenterModal user={user} onClose={() => setIsSecurityOpen(false)} />
      )}

      {/* Connected Floating Toast Notification */}
      {toast && (
        <div
          style={{
            position: 'fixed',
            bottom: '20px',
            right: '20px',
            zIndex: 130,
            background: 'rgba(59, 7, 36, 0.94)',
            backdropFilter: 'blur(10px)',
            color: '#fff',
            padding: '11px 16px',
            borderRadius: '12px',
            boxShadow: '0 14px 32px rgba(59, 7, 36, 0.35)',
            border: '1px solid rgba(244, 114, 182, 0.45)',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            maxWidth: '400px',
            fontSize: '0.82rem',
            fontWeight: 600,
          }}
        >
          <span>{toast.message}</span>
          {toast.actionLabel && toast.onAction && (
            <button
              type="button"
              onClick={() => {
                const fn = toast.onAction;
                setToast(null);
                fn?.();
              }}
              style={{
                border: 'none',
                background: 'linear-gradient(135deg, #ec4899, #a855f7)',
                color: '#fff',
                padding: '5px 10px',
                borderRadius: '999px',
                fontSize: '0.74rem',
                fontWeight: 700,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              {toast.actionLabel}
            </button>
          )}
        </div>
      )}

      <footer
        className="footer"
        style={{
          background: 'linear-gradient(135deg, #831843 0%, #6b21a8 100%)',
          color: '#fce7f3',
        }}
      >
        LAST minute · Express Storefront · 🔒 scrypt + HMAC-SHA256 Protected · 2FA OTP Checkout · PCI-Safe Masking
      </footer>
    </div>
  );
};

export default App;
