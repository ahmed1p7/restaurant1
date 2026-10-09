
import React, { useState, useEffect } from 'react';
import { RefreshCw, X, Download, AlertCircle } from 'lucide-react';
import { checkForUpdate, downloadUpdate, markAsCurrent, type UpdateInfo } from '../services/updateService';

interface UpdateBannerProps {
    // Optional: hide the banner when this flag is set (parent can dismiss)
    onDismiss?: () => void;
}

const UpdateBanner: React.FC<UpdateBannerProps> = ({ onDismiss }) => {
    const [updateInfo, setUpdateInfo] = useState<UpdateInfo | null>(null);
    const [loading, setLoading] = useState(true);
    const [dismissed, setDismissed] = useState(false);
    const [checking, setChecking] = useState(false);

    useEffect(() => {
        let mounted = true;
        (async () => {
            try {
                const info = await checkForUpdate();
                if (mounted) {
                    setUpdateInfo(info);
                    setLoading(false);
                }
            } catch {
                if (mounted) setLoading(false);
            }
        })();
        return () => { mounted = false; };
    }, []);

    const handleRefresh = async () => {
        setChecking(true);
        try {
            const info = await checkForUpdate();
            setUpdateInfo(info);
        } finally {
            setChecking(false);
        }
    };

    const handleDownload = () => {
        if (updateInfo?.downloadUrl) {
            downloadUpdate(updateInfo.downloadUrl);
        } else if (updateInfo?.releaseUrl) {
            downloadUpdate(updateInfo.releaseUrl);
        }
    };

    const handleDismiss = () => {
        setDismissed(true);
        // If user dismisses, mark the current SHA as "seen" so they
        // don't get nagged again until the next commit.
        if (updateInfo?.latestSha) {
            markAsCurrent(updateInfo.latestSha, updateInfo.latestVersionTag);
        }
        onDismiss?.();
    };

    if (loading || dismissed || !updateInfo?.hasUpdate) {
        return null;
    }

    const tag = updateInfo.latestVersionTag || updateInfo.latestSha?.slice(0, 7) || 'new';

    return (
        <div className="fixed bottom-4 right-4 left-4 md:left-auto md:right-6 md:bottom-6 md:max-w-md z-[200] animate-fade-in">
            <div className="bg-gradient-to-r from-primary to-primary-light text-white rounded-2xl shadow-2xl border-2 border-accent overflow-hidden">
                <div className="p-4 flex items-start gap-3">
                    <div className="w-10 h-10 bg-accent/30 rounded-full flex items-center justify-center flex-shrink-0">
                        <AlertCircle size={20} className="text-accent" />
                    </div>
                    <div className="flex-grow min-w-0">
                        <h3 className="font-black text-base mb-1">تحديث جديد متاح! 🎉</h3>
                        <p className="text-xs opacity-90 mb-1">
                            الإصدار <span className="font-mono font-bold">{tag}</span> متاح للتنزيل.
                        </p>
                        <p className="text-[10px] opacity-60 truncate">
                            اضغط "تنزيل" لفتح صفحة التنزيل في المتصفح وتثبيت النسخة الجديدة.
                        </p>
                    </div>
                    <button
                        onClick={handleDismiss}
                        className="opacity-60 hover:opacity-100 transition-opacity flex-shrink-0"
                        aria-label="dismiss"
                    >
                        <X size={18} />
                    </button>
                </div>
                <div className="flex gap-2 px-4 pb-4">
                    <button
                        onClick={handleDownload}
                        className="flex-grow bg-accent text-primary-dark font-black py-3 rounded-xl hover:bg-accent/90 transition-colors flex items-center justify-center gap-2 text-sm shadow-md"
                    >
                        <Download size={16} /> تنزيل التحديث
                    </button>
                    <button
                        onClick={handleRefresh}
                        disabled={checking}
                        className="px-4 bg-white/10 hover:bg-white/20 rounded-xl transition-colors disabled:opacity-50"
                        aria-label="recheck"
                        title="إعادة الفحص"
                    >
                        <RefreshCw size={16} className={checking ? 'animate-spin' : ''} />
                    </button>
                </div>
            </div>
        </div>
    );
};

export default UpdateBanner;
