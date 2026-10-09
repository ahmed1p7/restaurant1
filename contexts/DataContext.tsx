
import React, { createContext, useState, useCallback, useMemo, useContext } from 'react';
import { OrderStatus, TableStatus, MenuStyle, type Dish, type Order, type OrderItem, type Table, type ScreenSettings, type MenuPage, type LocalizedString } from '../types';
import { MENU_DISHES, TABLES } from '../constants';
import { AuthContext } from './AuthContext';

interface DataContextType {
  dishes: Dish[];
  pages: MenuPage[];
  orders: Order[];
  tables: Table[];
  screenSettings: ScreenSettings;
  addDish: (dish: Omit<Dish, 'id' | 'imageUrl'>) => void;
  updateDish: (dish: Dish) => void;
  deleteDish: (dishId: number) => void;
  toggleStock: (dishId: number) => void;
  addPage: (page: Omit<MenuPage, 'id'>) => void;
  updatePage: (page: MenuPage) => void;
  deletePage: (pageId: string) => void;
  createOrUpdateOrder: (tableId: number, newItems: OrderItem[], waiterId: number, guestCount: number) => void;
  updateOrderStatus: (orderId: string, status: OrderStatus) => void;
  markItemsAsReady: (orderId: string, categories: string[]) => void;
  updateScreenSettings: (settings: ScreenSettings) => void;
  updateGuestCount: (tableId: number, newCount: number) => void;
  getActiveOrderByTable: (tableId: number) => Order | undefined;
  reserveTable: (tableId: number, name: string) => void;
  releaseTable: (tableId: number) => void;
}

export const DataContext = createContext<DataContextType | undefined>(undefined);

const DEFAULT_PAGES: MenuPage[] = [
  { id: 'p1', title: { ar: 'المقبلات الشهية', en: 'Delicious Starters', it: 'Antipasti Sfiziosi' }, backgroundColor: '#FDF5E6', order: 1, category: 'المقبلات' },
  { id: 'p2', title: { ar: 'الأطباق الرئيسية', en: 'Main Courses', it: 'Piatti Principali' }, backgroundColor: '#FFF0F5', order: 2, category: 'الأطباق الرئيسية' },
  { id: 'p3', title: { ar: 'الحلويات الفاخرة', en: 'Premium Desserts', it: 'Dolci Premium' }, backgroundColor: '#F0FFF0', order: 3, category: 'الحلويات' },
  { id: 'p4', title: { ar: 'ركن المشروبات', en: 'Drinks Corner', it: 'Angolo Bevande' }, backgroundColor: '#F0F8FF', order: 4, category: 'المشروبات' },
];

const DEFAULT_SETTINGS: ScreenSettings = {
  kitchenCategories: ['الأطباق الرئيسية', 'المقبلات', 'الحلويات'],
  barCategories: ['المشروبات'],
  menuStyle: MenuStyle.BOOKLET,
  menuScale: 1.0,
  kitchenColumns: 4,
};

/**
 * Generate a unique numeric ID. Uses `crypto.randomUUID` when available,
 * then converts to a numeric hash. Falls back to a monotonic counter.
 */
function genNumericId(): number {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    // Hash the UUID into a 32-bit positive integer.
    const uuid = crypto.randomUUID();
    let hash = 0;
    for (let i = 0; i < uuid.length; i++) {
      hash = ((hash << 5) - hash + uuid.charCodeAt(i)) | 0;
    }
    return Math.abs(hash);
  }
  return Date.now() + Math.floor(Math.random() * 1000);
}

/**
 * Generate a unique string ID with a prefix.
 */
function genStringId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
}

export const DataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const auth = useContext(AuthContext);
  const [dishes, setDishes] = useState<Dish[]>(MENU_DISHES.map((d, i) => ({
    ...d,
    pageId: DEFAULT_PAGES[Math.min(i, 3)].id,
    isOutOfStock: false
  })));
  const [pages, setPages] = useState<MenuPage[]>(DEFAULT_PAGES);
  const [orders, setOrders] = useState<Order[]>([]);
  const [tables, setTables] = useState<Table[]>(TABLES.map(t => ({ ...t, status: TableStatus.AVAILABLE })));
  const [screenSettings, setScreenSettings] = useState<ScreenSettings>(DEFAULT_SETTINGS);

  const activeOrdersCount = useMemo(() => orders.filter(o => [OrderStatus.NEW, OrderStatus.IN_PROGRESS].includes(o.status)).length, [orders]);

  const toggleStock = useCallback((id: number) => {
    setDishes(prev => prev.map(d => d.id === id ? { ...d, isOutOfStock: !d.isOutOfStock } : d));
  }, []);

  // FIX: typed `addDish` (was `any`), use genNumericId instead of Date.now() for collision-safe IDs.
  const addDish = useCallback((d: Omit<Dish, 'id' | 'imageUrl'>) => {
    setDishes(prev => [...prev, { ...d, id: genNumericId(), imageUrl: 'https://picsum.photos/400/300', isOutOfStock: false }]);
  }, []);

  const updateDish = useCallback((d: Dish) => {
    setDishes(prev => prev.map(item => item.id === d.id ? d : item));
  }, []);

  const deleteDish = useCallback((id: number) => {
    setDishes(prev => prev.filter(item => item.id !== id));
  }, []);

  // FIX: typed `addPage` (was `any`), use genStringId.
  const addPage = useCallback((p: Omit<MenuPage, 'id'>) => {
    setPages(prev => [...prev, { ...p, id: genStringId('pg') }]);
  }, []);

  const updatePage = useCallback((p: MenuPage) => {
    setPages(prev => prev.map(item => item.id === p.id ? p : item));
  }, []);

  const deletePage = useCallback((id: string) => {
    setPages(prev => prev.filter(item => item.id !== id));
  }, []);

  const getActiveOrderByTable = useCallback((tableId: number) => {
    return orders.find(o => o.tableId === tableId && o.status !== OrderStatus.COMPLETED && o.status !== OrderStatus.CANCELLED);
  }, [orders]);

  const reserveTable = useCallback((tableId: number, name: string) => {
    setTables(prev => prev.map(t => t.id === tableId ? { ...t, status: TableStatus.RESERVED, reservationName: name } : t));
  }, []);

  const releaseTable = useCallback((tableId: number) => {
    setTables(prev => prev.map(t => t.id === tableId ? { ...t, status: TableStatus.AVAILABLE, reservationName: undefined } : t));
  }, []);

  const createOrUpdateOrder = useCallback((tableId: number, newItems: OrderItem[], waiterId: number, guestCount: number) => {
    const existingOrder = orders.find(o => o.tableId === tableId && o.status !== OrderStatus.COMPLETED && o.status !== OrderStatus.CANCELLED);
    const estimatedTime = 10 + (activeOrdersCount * 2);
    const waiterName = auth?.allStaff.find(s => s.id === waiterId)?.name || 'نادل';

    if (existingOrder) {
      const mergedItems = [...existingOrder.items, ...newItems.map(i => ({ ...i, isReady: false }))];
      setOrders(prev => prev.map(o => o.id === existingOrder.id ? { ...o, items: mergedItems, guestCount, estimatedMinutes: estimatedTime } : o));
    } else {
      const newOrder: Order = {
        id: genStringId('ORD'),
        tableId,
        items: newItems.map(i => ({ ...i, isReady: false })),
        status: OrderStatus.NEW,
        timestamp: new Date(),
        waiterId,
        waiterName,
        guestCount,
        estimatedMinutes: estimatedTime,
      };
      setOrders(prev => [...prev, newOrder]);
      // FIX: setTables called outside the setOrders updater — no longer a side-effect inside an updater.
      setTables(prev => prev.map(t => t.id === tableId ? { ...t, status: TableStatus.OCCUPIED, reservationName: undefined } : t));
    }
  }, [orders, activeOrdersCount, auth]);

  const updateGuestCount = useCallback((tableId: number, newCount: number) => {
    const activeOrder = orders.find(o => o.tableId === tableId && o.status !== OrderStatus.COMPLETED && o.status !== OrderStatus.CANCELLED);
    if (activeOrder) {
      setOrders(prev => prev.map(o => o.id === activeOrder.id ? { ...o, guestCount: newCount } : o));
    }
  }, [orders]);

  // FIX: setTables no longer called inside the setOrders updater function.
  const updateOrderStatus = useCallback((orderId: string, status: OrderStatus) => {
    let affectedTableId: number | undefined;
    setOrders(prev => prev.map(o => {
      if (o.id === orderId) {
        if (status === OrderStatus.COMPLETED || status === OrderStatus.CANCELLED) {
          affectedTableId = o.tableId;
        }
        return { ...o, status };
      }
      return o;
    }));
    if (affectedTableId !== undefined) {
      setTables(prev => prev.map(t => t.id === affectedTableId ? { ...t, status: TableStatus.AVAILABLE } : t));
    }
  }, []);

  const markItemsAsReady = useCallback((orderId: string, categories: string[]) => {
    setOrders(prev => prev.map(o => {
      if (o.id === orderId) {
        const updatedItems = o.items.map(item => categories.includes(item.dish.category) ? { ...item, isReady: true } : item);
        const allReady = updatedItems.every(item => item.isReady);
        return { ...o, items: updatedItems, status: allReady ? OrderStatus.READY : OrderStatus.IN_PROGRESS };
      }
      return o;
    }));
  }, []);

  const updateScreenSettings = useCallback((s: ScreenSettings) => setScreenSettings(s), []);

  return (
    <DataContext.Provider value={{
      dishes, pages, orders, tables, screenSettings, addDish, updateDish, deleteDish, toggleStock,
      addPage, updatePage, deletePage,
      createOrUpdateOrder, updateOrderStatus, markItemsAsReady, updateScreenSettings, updateGuestCount, getActiveOrderByTable,
      reserveTable, releaseTable
    }}>
      {children}
    </DataContext.Provider>
  );
};
