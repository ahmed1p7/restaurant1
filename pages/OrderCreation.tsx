
import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useRestaurantData } from '../hooks/useRestaurantData';
import { useAuth } from '../hooks/useAuth';
import type { OrderItem, Dish, LocalizedString, Order } from '../types';
import { MenuStyle } from '../types';
import Card from '../components/Card';
import Button from '../components/Button';
import Modal from '../components/Modal';
import {
    Plus, ShoppingCart, MessageSquare,
    ChevronLeft, Users, ChevronRight,
    Clock, Send, Utensils, AlertTriangle, Timer,
    Languages, Minus
} from 'lucide-react';
import { uiTranslations } from '../translations';

type Language = 'ar' | 'en' | 'it';
type Translation = typeof uiTranslations['ar'];

// ============================================================
// CartItemRow — يعرض سطر واحد داخل سلة الطلب
// ============================================================
const CartItemRow: React.FC<{
    item: OrderItem;
    isDrink: boolean;
    updateCartQuantity: (dish: Dish, delta: number) => void;
    updateCartNotes: (dishId: number, notes: string, isAllergy?: boolean) => void;
    t: Translation;
    lang: Language;
}> = ({ item, isDrink, updateCartQuantity, updateCartNotes, t, lang }) => {
    const isRtl = lang === 'ar';
    return (
        <div className="relative group bg-white dark:bg-dark-card p-5 rounded-2xl border border-neutral dark:border-gray-700 shadow-sm hover:shadow-md transition-all">
            <div className={`flex justify-between items-start mb-4 ${isRtl ? 'flex-row' : 'flex-row-reverse'}`}>
                <h4 className="font-black text-xl text-primary-dark dark:text-white">
                    {item.dish.name[lang as keyof LocalizedString]}
                </h4>
                <span className="font-black text-accent">
                    {(item.dish.price * item.quantity).toFixed(2)} {t.sar}
                </span>
            </div>

            <div className="flex flex-col gap-4">
                <div className={`flex items-center gap-3 ${isRtl ? 'flex-row' : 'flex-row-reverse'}`}>
                    <div className="flex items-center bg-muted dark:bg-gray-800 rounded-xl overflow-hidden border border-neutral dark:border-gray-700">
                        <button
                            onClick={() => updateCartQuantity(item.dish, -1)}
                            className="w-10 h-10 flex items-center justify-center text-danger hover:bg-danger/10 transition-colors"
                        >
                            -
                        </button>
                        <span className="w-12 text-center font-black text-lg dark:text-white">{item.quantity}</span>
                        <button
                            onClick={() => updateCartQuantity(item.dish, 1)}
                            className="w-10 h-10 flex items-center justify-center text-primary hover:bg-primary/10 transition-colors"
                        >
                            +
                        </button>
                    </div>

                    {!isDrink && (
                        <div className="flex-grow relative">
                            <MessageSquare
                                size={16}
                                className={`absolute ${isRtl ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 text-neutral-dark/30`}
                            />
                            <input
                                type="text"
                                placeholder={t.addNotes}
                                className={`w-full ${isRtl ? 'pr-12 pl-4' : 'pl-12 pr-4'} py-3 bg-muted dark:bg-gray-800 rounded-xl text-sm font-bold border border-neutral dark:border-gray-700 focus:border-accent outline-none dark:text-white`}
                                value={item.notes || ''}
                                onChange={(e) => updateCartNotes(item.dish.id, e.target.value, item.isAllergy)}
                            />
                        </div>
                    )}
                </div>

                {!isDrink && (
                    <button
                        onClick={() => updateCartNotes(item.dish.id, item.notes || '', !item.isAllergy)}
                        className={`flex items-center gap-2 px-4 py-2 rounded-xl font-black text-xs transition-all border-2 ${item.isAllergy ? 'bg-red-500 text-white border-red-500' : 'bg-white dark:bg-transparent text-danger border-danger/20 hover:bg-red-50'}`}
                    >
                        <AlertTriangle size={14} /> {item.isAllergy ? t.allergyWarning : t.markAllergy}
                    </button>
                )}
            </div>
        </div>
    );
};

// ============================================================
// CartDetails — محتوى نافذة السلة المنبثقة
// ============================================================
const CartDetails: React.FC<{
    cartItems: OrderItem[];
    sentItems: OrderItem[];
    updateCartQuantity: (dish: Dish, delta: number) => void;
    updateCartNotes: (dishId: number, notes: string, isAllergy?: boolean) => void;
    handleSendToKitchen: () => void;
    estimatedMinutes?: number;
    barCategories: string[];
    t: Translation;
    lang: Language;
}> = ({ cartItems, sentItems, updateCartQuantity, updateCartNotes, handleSendToKitchen, estimatedMinutes, barCategories, t, lang }) => {
    const cartTotal = cartItems.reduce((sum, item) => sum + item.dish.price * item.quantity, 0);
    const sentTotal = sentItems.reduce((sum, item) => sum + item.dish.price * item.quantity, 0);
    const isRtl = lang === 'ar';

    return (
        <div className="flex flex-col h-full max-h-[75vh] space-y-4">
            <div className={`flex-grow overflow-y-auto space-y-6 px-4 py-8 bg-[#fffdfa] dark:bg-dark-bg rounded-[2rem] shadow-inner ${isRtl ? 'border-l-[15px]' : 'border-r-[15px]'} border-primary-dark relative`}>
                <div className="absolute inset-0 opacity-5 pointer-events-none" style={{ backgroundImage: 'linear-gradient(#000 1px, transparent 1px)', backgroundSize: '100% 2.5rem' }} />

                {cartItems.length > 0 && (
                    <section className="relative z-10">
                        <h3 className={`text-xs font-black text-accent uppercase tracking-widest mb-6 flex items-center gap-2 ${isRtl ? 'justify-start' : 'justify-end'}`}>
                            <Send size={14} /> {t.waitingSend}
                        </h3>
                        <div className="space-y-4">
                            {cartItems.map(item => (
                                <CartItemRow
                                    key={item.dish.id}
                                    item={item}
                                    isDrink={barCategories.includes(item.dish.category)}
                                    updateCartQuantity={updateCartQuantity}
                                    updateCartNotes={updateCartNotes}
                                    t={t}
                                    lang={lang}
                                />
                            ))}
                        </div>
                    </section>
                )}

                {sentItems.length > 0 && (
                    <section className="opacity-50 relative z-10 border-t-2 border-dashed border-neutral dark:border-gray-800 pt-6">
                        <h3 className={`text-xs font-black text-primary-dark dark:text-gray-400 opacity-40 uppercase tracking-widest mb-4 flex items-center gap-2 ${isRtl ? 'justify-start' : 'justify-end'}`}>
                            <Clock size={14} /> {t.preparingItems}
                        </h3>
                        <div className="space-y-2">
                            {sentItems.map((item) => (
                                <div key={`${item.dish.id}-${item.notes || ''}`} className={`flex justify-between items-center p-3 text-sm font-bold dark:text-gray-300 ${isRtl ? 'flex-row' : 'flex-row-reverse'}`}>
                                    <div className={`flex items-center gap-2 ${isRtl ? 'flex-row' : 'flex-row-reverse'}`}>
                                        <span className="bg-primary-dark text-white px-2 py-0.5 rounded text-[10px]">{item.quantity}x</span>
                                        <span>{item.dish.name[lang as keyof LocalizedString]}</span>
                                    </div>
                                    <span className="opacity-60">{(item.dish.price * item.quantity).toFixed(2)}</span>
                                </div>
                            ))}
                        </div>
                    </section>
                )}

                {cartItems.length === 0 && sentItems.length === 0 && (
                    <div className="text-center py-20 flex flex-col items-center gap-4 opacity-20 dark:text-white">
                        <Utensils size={64} strokeWidth={1} />
                        <p className="font-black italic text-xl">{t.emptyCart}</p>
                    </div>
                )}
            </div>

            <div className="pt-4 border-t-2 border-neutral dark:border-gray-800">
                <div className={`flex justify-between items-end mb-4 ${isRtl ? 'flex-row' : 'flex-row-reverse'}`}>
                    <div className={isRtl ? 'text-right' : 'text-left'}>
                        <p className="text-[10px] font-black opacity-40 uppercase mb-1 dark:text-gray-400">{t.finalTotal}</p>
                        <h3 className="text-4xl font-black text-primary-dark dark:text-white">
                            {(cartTotal + sentTotal).toFixed(2)} <small className="text-sm font-bold opacity-30">{t.sar}</small>
                        </h3>
                    </div>
                    {cartItems.length > 0 && estimatedMinutes && (
                        <div className="flex items-center gap-2 bg-accent/10 text-accent px-4 py-2 rounded-2xl font-black text-xs">
                            <Timer size={14} /> {t.estPrepTime}: ~{estimatedMinutes} {t.minutes}
                        </div>
                    )}
                </div>
                <Button
                    className="w-full py-5 text-2xl font-black rounded-3xl shadow-2xl shadow-primary/20 flex gap-4"
                    onClick={handleSendToKitchen}
                    disabled={cartItems.length === 0}
                >
                    <Send size={24} className={isRtl ? '' : 'order-last'} /> {t.sendToKitchen} ({cartItems.length})
                </Button>
            </div>
        </div>
    );
};

// ============================================================
// المكون الرئيسي — شاشة ملء كاملة لإنشاء الطلب
// ============================================================
const OrderCreation: React.FC = () => {
    const { tableId } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();
    const {
        dishes,
        pages,
        tables,
        createOrUpdateOrder,
        getActiveOrderByTable,
        screenSettings
    } = useRestaurantData();

    // ===== الحالة =====
    const [cartItems, setCartItems] = useState<OrderItem[]>([]);
    const [sentItems, setSentItems] = useState<OrderItem[]>([]);
    const [guestCount, setGuestCount] = useState<number | null>(null);
    const [tempGuestCount, setTempGuestCount] = useState<number>(1);
    const [isLoadingExisting, setIsLoadingExisting] = useState(true);
    const [currentPageIndex, setCurrentPageIndex] = useState(0);
    const [isCartOpen, setIsCartOpen] = useState(false);
    const [isQuickNavOpen, setIsQuickNavOpen] = useState(false);

    // لغة الواجهة (عناصر مثل "السلة"، "تأكيد"، إلخ) ولغة المحتوى (أسماء الأطباق)
    const uiLang: Language = (localStorage.getItem('lang') as Language) || 'ar';
    const t: Translation = uiTranslations[uiLang as keyof typeof uiTranslations] || uiTranslations.ar;
    const [contentLang, setContentLang] = useState<Language>(uiLang);

    const numericTableId = Number(tableId);

    // ===== فحوصات الأمان (Critical fix #3, #36) =====
    // منع الوصول إذا لم يكن المستخدم مسجلاً أو إذا كان tableId غير صالح
    if (!user) {
        return <div className="p-8 text-center text-danger">⚠️ غير مصرح</div>;
    }
    if (!tableId || Number.isNaN(numericTableId)) {
        return <div className="p-8 text-center text-danger">⚠️ رقم الطاولة غير صالح</div>;
    }

    // سعة الطاولة — نستخدمها لتحديد الحد الأعلى لعدد الضيوف (Critical fix #13)
    const currentTable = tables.find(tbl => tbl.id === numericTableId);
    const tableCapacity = currentTable?.capacity ?? 50;

    // ===== تحميل الطلب الموجود عند تغيير الطاولة (Critical fix #4) =====
    useEffect(() => {
        setIsLoadingExisting(true);
        const order = getActiveOrderByTable(numericTableId);
        if (order) {
            setSentItems(order.items);
            setGuestCount(order.guestCount);
            setTempGuestCount(Math.max(1, order.guestCount));
        } else {
            setSentItems([]);
            setGuestCount(null);
            setTempGuestCount(1);
        }
        setIsLoadingExisting(false);
        // إعادة تعيين فهرس الصفحة أيضاً
        setCurrentPageIndex(0);
    }, [numericTableId, getActiveOrderByTable]);

    // ===== تحديث نشط للطلب الموجود (Critical fix #5) =====
    // نعيد قراءة activeOrder في كل مرة تتغير فيها الطلبات، حتى لا يظهر estimatedMinutes قديم
    const activeOrder: Order | undefined = useMemo(
        () => getActiveOrderByTable(numericTableId),
        [getActiveOrderByTable, numericTableId]
    );

    // ===== عمليات السلة =====
    const updateCartQuantity = useCallback((dish: Dish, delta: number) => {
        if (dish.isOutOfStock && delta > 0) return;
        setCartItems(prev => {
            const existing = prev.find(item => item.dish.id === dish.id);
            if (existing) {
                const newQty = existing.quantity + delta;
                if (newQty <= 0) return prev.filter(item => item.dish.id !== dish.id);
                return prev.map(item => item.dish.id === dish.id ? { ...item, quantity: newQty } : item);
            }
            if (delta > 0) return [...prev, { dish, quantity: 1, notes: '', isAllergy: false, isReady: false }];
            return prev;
        });
    }, []);

    const updateCartNotes = useCallback((dishId: number, notes: string, isAllergy?: boolean) => {
        setCartItems(prev => prev.map(item => item.dish.id === dishId ? { ...item, notes, isAllergy } : item));
    }, []);

    const handleSendToKitchen = useCallback(() => {
        // Critical fix #12: رفض الإرسال إذا كان عدد الضيوف 0 أو غير محدد
        if (cartItems.length > 0 && guestCount !== null && guestCount > 0) {
            createOrUpdateOrder(numericTableId, cartItems, user.id, guestCount);
            setSentItems(prev => [...prev, ...cartItems]);
            setCartItems([]);
            setIsCartOpen(false);
            navigate('/waiter');
        }
    }, [cartItems, guestCount, numericTableId, user.id, createOrUpdateOrder, navigate]);

    // ===== بيانات مشتقة =====
    const sortedPages = useMemo(() => [...pages].sort((a, b) => a.order - b.order), [pages]);
    const activePage = sortedPages[currentPageIndex];
    const pageDishes = useMemo(() => dishes.filter(d => d.pageId === activePage?.id), [dishes, activePage]);

    const totalPrice = (cartItems.reduce((s, i) => s + i.dish.price * i.quantity, 0) +
        sentItems.reduce((s, i) => s + i.dish.price * i.quantity, 0)).toFixed(2);

    if (isLoadingExisting) {
        return (
            <div className="flex items-center justify-center h-screen bg-secondary dark:bg-dark-bg">
                <div className="animate-pulse text-primary dark:text-accent font-black text-xl">{t.loading || '...'}</div>
            </div>
        );
    }

    // ===== واجهة اختيار عدد الضيوف (full-screen overlay) =====
    if (guestCount === null) {
        const canConfirm = tempGuestCount > 0 && tempGuestCount <= tableCapacity;
        return (
            <div className="fixed inset-0 z-[100] flex items-center justify-center bg-primary-dark/95 p-6 animate-fade-in backdrop-blur-xl"
                 dir={uiLang === 'ar' ? 'rtl' : 'ltr'}>
                <Card className="w-full max-w-sm p-10 text-center space-y-8 rounded-[3rem] shadow-2xl border-t-8 border-accent dark:bg-dark-card">
                    <div className="space-y-2">
                        <h2 className="text-4xl font-black text-primary-dark dark:text-white tracking-tighter">
                            {t.table} {tableId}
                        </h2>
                        <p className="text-sm font-bold text-accent uppercase tracking-widest">{t.enterGuestCount}</p>
                        {tableCapacity && (
                            <p className="text-[10px] text-neutral-dark/40 dark:text-gray-400">
                                ({t.capacity || 'سعة'} {tableCapacity})
                            </p>
                        )}
                    </div>

                    <div className="flex flex-col items-center gap-6">
                        <div className="flex items-center gap-6">
                            <button
                                onClick={() => setTempGuestCount(prev => Math.max(0, prev - 1))}
                                className="w-16 h-16 rounded-full bg-muted dark:bg-gray-800 flex items-center justify-center text-primary dark:text-accent hover:bg-accent hover:text-white transition-all shadow-lg active:scale-90"
                            >
                                <Minus size={32} />
                            </button>

                            <input
                                type="number"
                                className="w-24 text-center bg-transparent text-6xl font-black text-primary-dark dark:text-white outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                value={tempGuestCount}
                                onChange={(e) => setTempGuestCount(Math.max(0, Math.min(tableCapacity, parseInt(e.target.value) || 0)))}
                            />

                            <button
                                onClick={() => setTempGuestCount(prev => Math.min(tableCapacity, prev + 1))}
                                className="w-16 h-16 rounded-full bg-muted dark:bg-gray-800 flex items-center justify-center text-primary dark:text-accent hover:bg-accent hover:text-white transition-all shadow-lg active:scale-90"
                            >
                                <Plus size={32} />
                            </button>
                        </div>

                        <div className="w-full flex gap-3">
                            <Button
                                className="flex-grow py-5 text-xl font-black rounded-2xl shadow-xl"
                                onClick={() => setGuestCount(tempGuestCount)}
                                disabled={!canConfirm}
                            >
                                {t.confirm}
                            </Button>
                            <Button
                                variant="secondary"
                                className="py-5 px-6 rounded-2xl"
                                onClick={() => navigate('/waiter')}
                            >
                                {t.cancel}
                            </Button>
                        </div>
                    </div>
                </Card>
            </div>
        );
    }

    const isRtl = uiLang === 'ar';

    // ===== الشاشة الرئيسية — ملء كامل، المنيو يأخذ كل المساحة =====
    return (
        <div
            className="fixed inset-0 z-[60] flex flex-col bg-secondary dark:bg-dark-bg animate-fade-in"
            dir={isRtl ? 'rtl' : 'ltr'}
        >
            {/* ----- شريط علوي مدمج داخل شاشة المنيو (translation + table + guests + back) ----- */}
            <header className="flex-shrink-0 bg-primary-dark dark:bg-black text-white shadow-2xl z-30">
                <div className={`flex items-center justify-between gap-3 px-4 py-3 ${isRtl ? 'flex-row' : 'flex-row-reverse'}`}>
                    {/* يمين: زر الرجوع + معلومات الطاولة والضيوف */}
                    <div className={`flex items-center gap-3 ${isRtl ? 'flex-row' : 'flex-row-reverse'}`}>
                        <button
                            onClick={() => navigate('/waiter')}
                            className="w-10 h-10 flex items-center justify-center bg-white/10 hover:bg-white/20 rounded-xl transition-all"
                            aria-label={t.back || 'back'}
                        >
                            {isRtl ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}
                        </button>
                        <div className={isRtl ? 'text-right' : 'text-left'}>
                            <div className="flex items-center gap-2">
                                <h1 className="text-xl font-black tracking-tight leading-none">
                                    {t.table} {tableId}
                                </h1>
                                <button
                                    onClick={() => setGuestCount(null)}
                                    className="text-[10px] bg-white/15 hover:bg-white/25 px-2 py-0.5 rounded-full transition-all"
                                    title={t.changeGuestCount || 'edit guests'}
                                >
                                    <Users size={10} className="inline ml-1" /> {guestCount}
                                </button>
                            </div>
                            <p className="text-[10px] text-accent font-bold mt-0.5 flex items-center gap-1">
                                <Users size={10} /> {guestCount} {t.guestCount}
                                {currentTable && (
                                    <span className="opacity-60">• {t.capacity || 'سعة'}: {currentTable.capacity}</span>
                                )}
                            </p>
                        </div>
                    </div>

                    {/* وسط: عنوان الصفحة الحالية (يظهر في الشريط العلوي) */}
                    <div className="hidden sm:flex items-center gap-2 text-accent font-black text-sm">
                        <Utensils size={14} />
                        <span className="truncate max-w-[200px]">{activePage?.title[contentLang]}</span>
                    </div>

                    {/* يسار: مبدّل اللغة (translation) داخل الشاشة */}
                    <div className={`flex items-center gap-2 bg-white/10 px-2 py-1.5 rounded-2xl border border-white/10 ${isRtl ? 'flex-row' : 'flex-row-reverse'}`}>
                        <Languages size={18} className="text-accent" />
                        <div className={`flex gap-1 ${isRtl ? 'flex-row' : 'flex-row-reverse'}`}>
                            {(['ar', 'en', 'it'] as Language[]).map(l => (
                                <button
                                    key={l}
                                    onClick={() => setContentLang(l)}
                                    className={`w-8 h-8 rounded-lg font-black text-[10px] uppercase transition-all ${contentLang === l ? 'bg-accent text-primary-dark shadow-lg' : 'opacity-50 hover:opacity-100'}`}
                                >
                                    {l}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            </header>

            {/* ----- محتوى المنيو — يأخذ كل المساحة المتبقية ----- */}
            <main className="flex-grow relative overflow-hidden">
                <div className="h-full w-full flex flex-col">
                    {/* عنوان الصفحة + Quick Nav indicator */}
                    <div className="flex-shrink-0 pt-4 pb-2 text-center flex flex-col items-center">
                        <h2 className="text-2xl md:text-3xl font-black text-primary-dark dark:text-accent tracking-tight">
                            {activePage?.title[contentLang]}
                        </h2>
                        <button
                            onClick={() => setIsQuickNavOpen(true)}
                            className="w-24 h-2 bg-accent rounded-full mt-2 hover:scale-x-110 transition-transform cursor-pointer shadow-sm border-none outline-none"
                            aria-label={t.quickNav}
                        />
                    </div>

                    {/* شبكة الأطباق — تملأ كل المساحة */}
                    <div className="flex-grow overflow-y-auto px-4 md:px-8 lg:px-12 pb-32">
                        {/* إذا ما في أطباق لهذه الصفحة */}
                        {pageDishes.length === 0 ? (
                            <div className="h-full flex flex-col items-center justify-center opacity-30">
                                <Utensils size={48} strokeWidth={1} />
                                <p className="mt-4 font-black text-lg text-primary-dark dark:text-white">—</p>
                            </div>
                        ) : (
                            // GRID layout (سيُستخدم menuStyle لاحقاً للتبديل بين BOOKLET و GRID)
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6">
                                {pageDishes.map(dish => {
                                    const qtyInCart = cartItems.find(i => i.dish.id === dish.id)?.quantity || 0;
                                    return (
                                        <div
                                            key={dish.id}
                                            className={`relative group bg-white dark:bg-dark-card rounded-3xl p-4 shadow-md border border-neutral/30 dark:border-gray-700 transition-all duration-300 ${dish.isOutOfStock ? 'opacity-30 grayscale cursor-not-allowed' : 'hover:shadow-xl hover:-translate-y-1 cursor-pointer'}`}
                                            onClick={() => !dish.isOutOfStock && updateCartQuantity(dish, 1)}
                                        >
                                            {/* صورة الطبق */}
                                            <div className="relative mb-3">
                                                <div className="w-full h-32 rounded-2xl overflow-hidden shadow-md">
                                                    <img
                                                        src={dish.imageUrl}
                                                        className="w-full h-full object-cover transition-transform group-hover:scale-105"
                                                        alt={dish.name[contentLang]}
                                                    />
                                                </div>
                                                {qtyInCart > 0 && (
                                                    <div className={`absolute -top-2 ${isRtl ? '-right-2' : '-left-2'} w-8 h-8 bg-red-600 text-white rounded-full flex items-center justify-center font-black text-sm shadow-md border-2 border-white animate-pop`}>
                                                        {qtyInCart}
                                                    </div>
                                                )}
                                                {dish.isOutOfStock && (
                                                    <div className="absolute inset-0 bg-black/50 rounded-2xl flex items-center justify-center">
                                                        <span className="text-white font-black text-xs bg-red-600 px-3 py-1 rounded-full">{t.outOfStock || 'نفد'}</span>
                                                    </div>
                                                )}
                                            </div>

                                            {/* اسم الطبق */}
                                            <div className={isRtl ? 'text-right' : 'text-left'}>
                                                <h4 className="font-black text-base text-primary-dark dark:text-white leading-tight mb-1">
                                                    {dish.name[contentLang]}
                                                </h4>
                                                <p className="text-[10px] text-neutral-dark/50 dark:text-gray-400 font-bold line-clamp-2 leading-relaxed italic mb-2">
                                                    {dish.description[contentLang]}
                                                </p>
                                                <div className={`flex items-center justify-between ${isRtl ? 'flex-row' : 'flex-row-reverse'}`}>
                                                    <span className="font-black text-accent text-lg">
                                                        {dish.price} <small className="text-[10px]">{t.sar}</small>
                                                    </span>
                                                    {!dish.isOutOfStock && (
                                                        <button
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                updateCartQuantity(dish, 1);
                                                            }}
                                                            className="w-8 h-8 bg-primary text-white rounded-full flex items-center justify-center hover:bg-primary-light transition-colors"
                                                            aria-label={t.add || 'add'}
                                                        >
                                                            <Plus size={16} />
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    {/* أزرار التنقل بين الصفحات */}
                    <button
                        onClick={() => setCurrentPageIndex(prev => Math.max(0, prev - 1))}
                        disabled={currentPageIndex === 0}
                        className={`absolute ${isRtl ? 'right-2' : 'left-2'} top-1/2 -translate-y-1/2 w-12 h-12 bg-white dark:bg-dark-card rounded-full flex items-center justify-center shadow-2xl hover:bg-accent hover:text-white disabled:opacity-0 transition-all z-20 border border-neutral/10`}
                        aria-label="previous"
                    >
                        {isRtl ? <ChevronRight size={24} /> : <ChevronLeft size={24} />}
                    </button>
                    <button
                        onClick={() => setCurrentPageIndex(prev => Math.min(sortedPages.length - 1, prev + 1))}
                        disabled={currentPageIndex === sortedPages.length - 1}
                        className={`absolute ${isRtl ? 'left-2' : 'right-2'} top-1/2 -translate-y-1/2 w-12 h-12 bg-white dark:bg-dark-card rounded-full flex items-center justify-center shadow-2xl hover:bg-accent hover:text-white disabled:opacity-0 transition-all z-20 border border-neutral/10`}
                        aria-label="next"
                    >
                        {isRtl ? <ChevronLeft size={24} /> : <ChevronRight size={24} />}
                    </button>

                    {/* مؤشر الصفحات (dots) */}
                    <div className="absolute bottom-24 left-1/2 -translate-x-1/2 flex items-center gap-2 z-20">
                        {sortedPages.map((_, idx) => (
                            <button
                                key={idx}
                                onClick={() => setCurrentPageIndex(idx)}
                                className={`h-2 rounded-full transition-all ${currentPageIndex === idx ? 'w-8 bg-primary dark:bg-accent' : 'w-2 bg-primary/30 dark:bg-gray-600'}`}
                                aria-label={`page ${idx + 1}`}
                            />
                        ))}
                    </div>
                </div>
            </main>

            {/* ----- زر السلة العائم ----- */}
            <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50">
                <button
                    onClick={() => setIsCartOpen(true)}
                    className={`bg-primary-dark text-white px-6 py-4 rounded-[1.5rem] shadow-[0_25px_50px_rgba(0,0,0,0.35)] hover:scale-105 active:scale-95 transition-all flex items-center gap-4 border border-accent ${isRtl ? 'flex-row' : 'flex-row-reverse'}`}
                >
                    <div className={`flex items-center gap-3 ${isRtl ? 'flex-row' : 'flex-row-reverse'}`}>
                        <div className="relative">
                            <ShoppingCart size={24} className="text-accent" />
                            {cartItems.length > 0 && (
                                <span className="absolute -top-2 -right-2 bg-red-600 text-white text-[10px] font-black w-5 h-5 rounded-full flex items-center justify-center">
                                    {cartItems.length}
                                </span>
                            )}
                        </div>
                        <div className={isRtl ? 'text-right' : 'text-left'}>
                            <p className="text-[9px] font-black opacity-40 uppercase tracking-widest leading-none mb-0.5">{t.viewCart}</p>
                            <p className="text-xl font-black">
                                {totalPrice} <small className="text-xs font-bold opacity-60">{t.sar}</small>
                            </p>
                        </div>
                    </div>
                </button>
            </div>

            {/* ----- نافذة التنقل السريع ----- */}
            <Modal isOpen={isQuickNavOpen} onClose={() => setIsQuickNavOpen(false)} title={t.quickNav}>
                <div className="grid grid-cols-1 gap-3 py-4">
                    {sortedPages.map((page, idx) => (
                        <button
                            key={page.id}
                            onClick={() => { setCurrentPageIndex(idx); setIsQuickNavOpen(false); }}
                            className={`p-5 rounded-2xl border-2 font-black transition-all flex items-center justify-between gap-4 ${isRtl ? 'flex-row text-right' : 'flex-row-reverse text-left'} ${currentPageIndex === idx ? 'bg-primary text-white border-accent' : 'bg-muted dark:bg-gray-800 border-neutral dark:border-gray-700 hover:border-accent text-primary-dark dark:text-gray-300 opacity-70'}`}
                        >
                            <span className="text-lg">{page.title[contentLang]}</span>
                            <div className="w-8 h-8 rounded-full bg-black/10 flex items-center justify-center text-xs font-black">{idx + 1}</div>
                        </button>
                    ))}
                </div>
            </Modal>

            {/* ----- نافذة السلة ----- */}
            <Modal isOpen={isCartOpen} onClose={() => setIsCartOpen(false)} title={`${t.orderSummary} - ${t.table} ${tableId}`}>
                <CartDetails
                    cartItems={cartItems}
                    sentItems={sentItems}
                    updateCartQuantity={updateCartQuantity}
                    updateCartNotes={updateCartNotes}
                    handleSendToKitchen={handleSendToKitchen}
                    estimatedMinutes={activeOrder?.estimatedMinutes}
                    barCategories={screenSettings.barCategories}
                    t={t}
                    lang={contentLang}
                />
            </Modal>
        </div>
    );
};

export default OrderCreation;
