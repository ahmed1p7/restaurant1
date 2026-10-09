
import React, { useMemo, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { useRestaurantData } from '../hooks/useRestaurantData';
import { OrderStatus, type LocalizedString } from '../types';
import Card from '../components/Card';
import Button from '../components/Button';
import { TrendingUp, Package, DollarSign, Calendar } from 'lucide-react';
import { uiTranslations } from '../translations';

type Language = 'ar' | 'en' | 'it';
type Translation = typeof uiTranslations['ar'];
type DateFilter = 'today' | 'week' | 'month' | 'all';

// FIX: proper date comparison (was missing — "Today's Revenue" used to show all completed orders ever).
function isSameDay(d1: Date, d2: Date): boolean {
    return d1.getFullYear() === d2.getFullYear() &&
        d1.getMonth() === d2.getMonth() &&
        d1.getDate() === d2.getDate();
}

function isWithinDays(d: Date, days: number): boolean {
    const now = new Date();
    const cutoff = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
    return d.getTime() >= cutoff.getTime();
}

const Reports: React.FC = () => {
    const { orders } = useRestaurantData();
    const lang: Language = (localStorage.getItem('lang') as Language) || 'ar';
    const t: Translation = uiTranslations[lang as keyof typeof uiTranslations] || uiTranslations.ar;
    const [dateFilter, setDateFilter] = useState<DateFilter>('all');

    const filteredOrders = useMemo(() => {
        const completed = orders.filter(o => o.status === OrderStatus.COMPLETED);
        const now = new Date();
        switch (dateFilter) {
            case 'today': return completed.filter(o => isSameDay(o.timestamp, now));
            case 'week': return completed.filter(o => isWithinDays(o.timestamp, 7));
            case 'month': return completed.filter(o => isWithinDays(o.timestamp, 30));
            default: return completed;
        }
    }, [orders, dateFilter]);

    const totalRevenue = useMemo(() =>
        filteredOrders.reduce((sum, order) =>
            sum + order.items.reduce((itemSum, item) => itemSum + item.dish.price * item.quantity, 0), 0),
        [filteredOrders]
    );

    const totalOrders = filteredOrders.length;
    const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

    const dishPerformance = useMemo(() => {
        const performance: { [key: string]: { name: string, quantity: number, revenue: number } } = {};
        filteredOrders.forEach(order => {
            order.items.forEach(item => {
                if (!performance[item.dish.id]) {
                    performance[item.dish.id] = { name: item.dish.name[lang as keyof LocalizedString], quantity: 0, revenue: 0 };
                }
                performance[item.dish.id].quantity += item.quantity;
                performance[item.dish.id].revenue += item.dish.price * item.quantity;
            });
        });
        return Object.values(performance).sort((a, b) => b.quantity - a.quantity);
    }, [filteredOrders, lang]);

    const top5Dishes = dishPerformance.slice(0, 5);

    const filterOptions: { value: DateFilter; labelKey: string }[] = [
        { value: 'today', labelKey: 'today' },
        { value: 'week', labelKey: 'week' },
        { value: 'month', labelKey: 'month' },
        { value: 'all', labelKey: 'allTime' },
    ];

    // Inline i18n for filter buttons (added here to avoid editing translations.ts).
    const filterLabels: Record<DateFilter, string> = {
        today: lang === 'ar' ? 'اليوم' : (lang === 'en' ? 'Today' : 'Oggi'),
        week: lang === 'ar' ? 'الأسبوع' : (lang === 'en' ? 'Week' : 'Settimana'),
        month: lang === 'ar' ? 'الشهر' : (lang === 'en' ? 'Month' : 'Mese'),
        all: lang === 'ar' ? 'الكل' : (lang === 'en' ? 'All' : 'Tutti'),
    };

    return (
        <div className="space-y-8 animate-fade-in" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
            <div className={lang !== 'ar' ? 'text-left' : 'text-right'}>
                <h1 className="text-3xl font-bold text-neutral-dark dark:text-white">{t.reports}</h1>
                <p className="mt-1 text-neutral-dark opacity-75 dark:text-gray-400">{t.reportsDesc}</p>
            </div>

            {/* FIX: Date filter chips */}
            <div className={`flex items-center gap-2 flex-wrap ${lang !== 'ar' ? 'flex-row-reverse' : ''}`}>
                <Calendar size={18} className="text-accent" />
                {filterOptions.map(opt => (
                    <button
                        key={opt.value}
                        onClick={() => setDateFilter(opt.value)}
                        className={`px-4 py-2 rounded-full text-sm font-bold transition-all ${dateFilter === opt.value
                            ? 'bg-primary text-white shadow-md'
                            : 'bg-muted dark:bg-gray-800 text-neutral-dark dark:text-gray-300 hover:bg-neutral'}`}
                    >
                        {filterLabels[opt.value]}
                    </button>
                ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card className={`p-6 border-green-500 ${lang === 'ar' ? 'border-r-4' : 'border-l-4'}`}>
                    <div className={`flex justify-between items-start ${lang !== 'ar' ? 'flex-row-reverse' : ''}`}>
                        <div className={lang !== 'ar' ? 'text-left' : 'text-right'}>
                            <p className="text-neutral-dark opacity-70 dark:text-gray-400 font-medium mb-1">{t.statsRevenue}</p>
                            <p className="text-3xl font-extrabold text-neutral-dark dark:text-white">{totalRevenue.toFixed(2)} {t.sar}</p>
                        </div>
                        <DollarSign className="text-green-500 h-8 w-8" />
                    </div>
                </Card>
                <Card className={`p-6 border-blue-500 ${lang === 'ar' ? 'border-r-4' : 'border-l-4'}`}>
                    <div className={`flex justify-between items-start ${lang !== 'ar' ? 'flex-row-reverse' : ''}`}>
                        <div className={lang !== 'ar' ? 'text-left' : 'text-right'}>
                            <p className="text-neutral-dark opacity-70 dark:text-gray-400 font-medium mb-1">{t.statsCompleted}</p>
                            <p className="text-3xl font-extrabold text-neutral-dark dark:text-white">{totalOrders}</p>
                        </div>
                        <Package className="text-blue-500 h-8 w-8" />
                    </div>
                </Card>
                <Card className={`p-6 border-accent ${lang === 'ar' ? 'border-r-4' : 'border-l-4'}`}>
                    <div className={`flex justify-between items-start ${lang !== 'ar' ? 'flex-row-reverse' : ''}`}>
                        <div className={lang !== 'ar' ? 'text-left' : 'text-right'}>
                            <p className="text-neutral-dark opacity-70 dark:text-gray-400 font-medium mb-1">{t.statsAvgOrder}</p>
                            <p className="text-3xl font-extrabold text-neutral-dark dark:text-white">{averageOrderValue.toFixed(2)} {t.sar}</p>
                        </div>
                        <TrendingUp className="text-accent h-8 w-8" />
                    </div>
                </Card>
            </div>

            <Card className="p-6">
                <h2 className={`text-xl font-bold mb-6 text-neutral-dark dark:text-white ${lang !== 'ar' ? 'text-left' : 'text-right'}`}>{t.top5Title || 'Top 5'}</h2>
                {top5Dishes.length === 0 ? (
                    <p className="text-center py-12 text-neutral-dark opacity-40 dark:text-gray-500">
                        {lang === 'ar' ? 'لا توجد بيانات للفترة المحددة' : (lang === 'en' ? 'No data for this period' : 'Nessun dato per questo periodo')}
                    </p>
                ) : (
                    <div className="h-80" dir="ltr">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={top5Dishes} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                <XAxis dataKey="name" tick={{ fontSize: 12 }} reversed={lang === 'ar'} />
                                <YAxis orientation={lang === 'ar' ? 'right' : 'left'} />
                                <Tooltip formatter={(value: number) => [`${value} ${t.piece}`, t.quantityLabel]} labelStyle={{ color: '#000' }} />
                                <Legend />
                                <Bar dataKey="quantity" name={t.soldQuantity} fill="#C7A27C" radius={[4, 4, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                )}
            </Card>
        </div>
    );
};

export default Reports;
