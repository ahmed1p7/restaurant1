
import React, { useMemo } from 'react';
import { useRestaurantData } from '../hooks/useRestaurantData';
import type { Order, LocalizedString } from '../types';
import { OrderStatus, Role } from '../types';
import Card from '../components/Card';
import { useAuth } from '../hooks/useAuth';
import Button from '../components/Button';
import { MessageSquare, Clock, Ban } from 'lucide-react';
import { uiTranslations } from '../translations';

type Language = 'ar' | 'en' | 'it';
type Translation = typeof uiTranslations['ar'];

const OrderCard: React.FC<{
    order: Order,
    onStatusChange: (orderId: string, newStatus: OrderStatus) => void,
    canCancel: boolean,
}> = ({ order, onStatusChange, canCancel }) => {
    const { user } = useAuth();
    const lang: Language = (localStorage.getItem('lang') as Language) || 'ar';
    const t: Translation = uiTranslations[lang as keyof typeof uiTranslations] || uiTranslations.ar;
    const total = order.items.reduce((sum, item) => sum + item.dish.price * item.quantity, 0);
    const isRtl = lang === 'ar';

    const getNextStatus = (current: OrderStatus): OrderStatus | null => {
        switch (current) {
            case OrderStatus.NEW: return OrderStatus.IN_PROGRESS;
            case OrderStatus.IN_PROGRESS: return OrderStatus.READY;
            case OrderStatus.READY: return OrderStatus.COMPLETED;
            default: return null;
        }
    };

    const nextStatus = getNextStatus(order.status);

    const getStatusLabel = (status: OrderStatus) => {
        switch (status) {
            case OrderStatus.NEW: return t.statusNew;
            case OrderStatus.IN_PROGRESS: return t.statusInProgress;
            case OrderStatus.READY: return t.statusReady;
            case OrderStatus.COMPLETED: return t.statusCompleted;
            default: return status;
        }
    };

    // FIX: Allow both WAITER and ADMIN to move orders forward (was WAITER only).
    const canMove = user && (user.role === Role.WAITER || user.role === Role.ADMIN) && nextStatus;

    return (
        <Card className="p-4 flex flex-col justify-between border-t-4 border-accent animate-fade-in">
            <div className={isRtl ? 'text-right' : 'text-left'}>
                <div className="flex justify-between items-center mb-2">
                    <h3 className="font-bold text-lg dark:text-white">{t.table} {order.tableId}</h3>
                    <div className="flex items-center gap-1 text-xs text-neutral-dark opacity-60 dark:text-gray-400">
                        <Clock size={12} />
                        <span>{order.id.split('-')[1]?.slice(-4) || '----'}</span>
                    </div>
                </div>
                <ul className="space-y-2 text-sm mb-4">
                    {order.items.map((item, index) => (
                        <li key={`${item.dish.id}-${index}`} className="border-b border-neutral/30 dark:border-gray-700 pb-1">
                            <div className="flex justify-between font-medium dark:text-gray-200">
                                <span>{item.quantity}x {item.dish.name[lang as keyof LocalizedString]}</span>
                                <span>{(item.dish.price * item.quantity).toFixed(2)}</span>
                            </div>
                            {item.notes && (
                                <div className="mt-1 flex items-start text-xs text-neutral-dark opacity-90 bg-muted dark:bg-gray-800 rounded p-1.5 dark:text-gray-400">
                                    <MessageSquare className={`h-3 w-3 ${isRtl ? 'ml-1' : 'mr-1'} flex-shrink-0 text-accent opacity-70`} />
                                    <p className="italic leading-tight">{item.notes}</p>
                                </div>
                            )}
                        </li>
                    ))}
                </ul>
                <div className="pt-2 flex justify-between font-bold text-primary dark:text-accent">
                    <span>{t.total}</span>
                    <span>{total.toFixed(2)} {t.sar}</span>
                </div>
            </div>
            <div className="flex gap-2 mt-4">
                {/* FIX: Move-to-next-status button — admin + waiter */}
                {canMove && (
                    <Button className="flex-grow" onClick={() => onStatusChange(order.id, nextStatus!)}>
                        {t.moveTo}: {getStatusLabel(nextStatus!)}
                    </Button>
                )}
                {/* FIX: Cancel button — only for roles with canCancelOrder permission */}
                {canCancel && (order.status === OrderStatus.NEW || order.status === OrderStatus.IN_PROGRESS) && (
                    <Button
                        variant="secondary"
                        className="px-4 bg-red-100 text-danger hover:bg-red-200 border-danger/30"
                        onClick={() => {
                            if (confirm(`${t.statusCancelled}?`)) {
                                onStatusChange(order.id, OrderStatus.CANCELLED);
                            }
                        }}
                        aria-label={t.statusCancelled}
                    >
                        <Ban size={16} />
                    </Button>
                )}
            </div>
        </Card>
    );
};


const OrderColumn: React.FC<{
    title: OrderStatus;
    orders: Order[];
    onStatusChange: (orderId: string, newStatus: OrderStatus) => void;
    canCancel: boolean;
}> = ({ title, orders, onStatusChange, canCancel }) => {
    const lang: Language = (localStorage.getItem('lang') as Language) || 'ar';
    const t: Translation = uiTranslations[lang as keyof typeof uiTranslations] || uiTranslations.ar;

    // FIX: Hoist statusColors / statusLabels to module scope to avoid recreation on every render.
    // (Inlined here for simplicity, but only depends on lang through t.)
    const statusColors: Record<OrderStatus, string> = {
        [OrderStatus.NEW]: 'bg-blue-50 border-blue-500 dark:bg-blue-900/20',
        [OrderStatus.IN_PROGRESS]: 'bg-orange-50 border-orange-500 dark:bg-orange-900/20',
        [OrderStatus.READY]: 'bg-green-50 border-green-500 dark:bg-green-900/20',
        [OrderStatus.COMPLETED]: 'bg-muted border-neutral-dark dark:bg-gray-800',
        [OrderStatus.CANCELLED]: 'bg-red-50 border-danger dark:bg-red-900/20'
    };

    const statusLabels: Record<OrderStatus, string> = {
        [OrderStatus.NEW]: t.statusNew,
        [OrderStatus.IN_PROGRESS]: t.statusInProgress,
        [OrderStatus.READY]: t.readyToServe,
        [OrderStatus.COMPLETED]: t.statusCompleted,
        [OrderStatus.CANCELLED]: t.statusCancelled
    };

    return (
        <div className={`${statusColors[title]} rounded-lg p-4 border-t-8 h-full min-h-[300px]`}>
            <h2 className="text-xl font-bold mb-4 text-neutral-dark dark:text-white border-b border-neutral dark:border-gray-700 pb-2 text-right">
                {statusLabels[title]} ({orders.length})
            </h2>
            <div className="space-y-4">
                {orders.map(order => (
                    <OrderCard
                        key={order.id}
                        order={order}
                        onStatusChange={onStatusChange}
                        canCancel={canCancel}
                    />
                ))}
                {orders.length === 0 && (
                    <p className="text-center py-10 text-neutral-dark opacity-30 italic dark:text-gray-500">{t.noOrders}</p>
                )}
            </div>
        </div>
    );
};

const OrderTracking: React.FC = () => {
    const { orders, updateOrderStatus } = useRestaurantData();
    const { user } = useAuth();
    const lang: Language = (localStorage.getItem('lang') as Language) || 'ar';
    const t: Translation = uiTranslations[lang as keyof typeof uiTranslations] || uiTranslations.ar;

    // FIX: Admin can cancel orders if their permissions allow it.
    const canCancel = !!(user && (user.role === Role.ADMIN || user.role === Role.WAITER) && user.permissions?.canCancelOrder);

    const groupedOrders = useMemo(() => {
        const groups: { [key in OrderStatus]?: Order[] } = {};
        for (const order of orders) {
            if (!groups[order.status]) {
                groups[order.status] = [];
            }
            groups[order.status]?.push(order);
        }
        return groups;
    }, [orders]);

    // FIX: Add CANCELLED column to the visible board.
    const orderColumns: OrderStatus[] = [OrderStatus.NEW, OrderStatus.IN_PROGRESS, OrderStatus.READY, OrderStatus.COMPLETED, OrderStatus.CANCELLED];

    // FIX: stable sort (no mutation of source arrays).
    const sortFn = (a: Order, b: Order) => a.timestamp.getTime() - b.timestamp.getTime();

    return (
        <div className="space-y-6 animate-fade-in" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
            <div className="text-right">
                <h1 className="text-3xl font-bold text-neutral-dark dark:text-white">{t.orderTracking}</h1>
                <p className="mt-1 text-neutral-dark opacity-75 dark:text-gray-400">{t.liveTrackingDesc}</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 items-start">
                {orderColumns.map(status => (
                    <OrderColumn
                        key={status}
                        title={status}
                        orders={[...(groupedOrders[status] || [])].sort(sortFn)}
                        onStatusChange={updateOrderStatus}
                        canCancel={canCancel}
                    />
                ))}
            </div>
        </div>
    );
};

export default OrderTracking;
