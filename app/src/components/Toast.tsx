import { useEffect, useState, useCallback, createContext, useContext } from "react";
import { CheckCircle2, XCircle, Info, X } from "lucide-react";

type ToastType = "success" | "error" | "info";

interface ToastItem {
    id: number;
    type: ToastType;
    title: string;
    message?: string;
}

interface ToastContextValue {
    toast: (type: ToastType, title: string, message?: string) => void;
}

const ToastContext = createContext<ToastContextValue>({
    toast: () => {},
});

export function useToast() {
    return useContext(ToastContext);
}

let nextId = 0;

export function ToastProvider({ children }: { children: React.ReactNode }) {
    const [items, setItems] = useState<ToastItem[]>([]);

    const toast = useCallback((type: ToastType, title: string, message?: string) => {
        const id = nextId++;
        setItems((prev) => [...prev, { id, type, title, message }]);
    }, []);

    const dismiss = useCallback((id: number) => {
        setItems((prev) => prev.filter((t) => t.id !== id));
    }, []);

    return (
        <ToastContext.Provider value={{ toast }}>
            {children}
            <div className="toast-container">
                {items.map((item) => (
                    <ToastItemView key={item.id} item={item} onDismiss={dismiss} />
                ))}
            </div>
        </ToastContext.Provider>
    );
}

function ToastItemView({ item, onDismiss }: { item: ToastItem; onDismiss: (id: number) => void }) {
    const [exiting, setExiting] = useState(false);

    useEffect(() => {
        const timer = setTimeout(() => {
            setExiting(true);
            setTimeout(() => onDismiss(item.id), 300);
        }, 4500);
        return () => clearTimeout(timer);
    }, [item.id, onDismiss]);

    const icon = item.type === "success"
        ? <CheckCircle2 size={16} />
        : item.type === "error"
            ? <XCircle size={16} />
            : <Info size={16} />;

    return (
        <div className={`toast-item toast-${item.type}${exiting ? " toast-exit" : ""}`}>
            <div className="toast-icon">{icon}</div>
            <div className="toast-body">
                <div className="toast-title">{item.title}</div>
                {item.message && <div className="toast-message">{item.message}</div>}
            </div>
            <button className="toast-close" onClick={() => { setExiting(true); setTimeout(() => onDismiss(item.id), 300); }}>
                <X size={14} />
            </button>
        </div>
    );
}
