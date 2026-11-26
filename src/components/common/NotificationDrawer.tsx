import React, { useEffect, useState } from 'react';
import { useLanguage } from '../../i18n/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { DataService } from '../../services/dataService';
import { Bell, CheckCheck, X, FileText, CheckCircle2, AlertCircle, BookOpen } from 'lucide-react';

interface NotificationDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onNotificationClick?: (link?: string) => void;
}

export const NotificationDrawer: React.FC<NotificationDrawerProps> = ({
  isOpen,
  onClose,
  onNotificationClick,
}) => {
  const { t, language } = useLanguage();
  const { role } = useAuth();
  const [notifications, setNotifications] = useState(() => DataService.getNotifications());

  useEffect(() => {
    if (isOpen) setNotifications(DataService.getNotifications());
  }, [isOpen]);

  if (!isOpen) return null;

  const relevantNotifs = notifications.filter(
    (n) => n.targetRole === 'all' || n.targetRole === role
  );

  const unreadCount = relevantNotifs.filter((n) => !n.isRead).length;

  const handleMarkAllRead = async () => {
    try {
      await Promise.all(relevantNotifs.filter((item) => !item.isRead).map((item) => DataService.markNotificationRead(item.id)));
      setNotifications(DataService.getNotifications());
      onClose();
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Notification status could not be saved to Firebase.');
    }
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'test':
        return <FileText className="w-4 h-4 text-amber-500" />;
      case 'assignment':
        return <BookOpen className="w-4 h-4 text-blue-500" />;
      case 'result':
        return <CheckCircle2 className="w-4 h-4 text-emerald-500" />;
      default:
        return <AlertCircle className="w-4 h-4 text-indigo-500" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-xs animate-fade-in">
      <div className="w-full max-w-sm h-full bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <h3 className="font-semibold text-slate-800 dark:text-slate-100">{t('notifications')}</h3>
            {unreadCount > 0 && (
              <span className="px-2 py-0.5 text-[11px] font-bold bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 rounded-full">
                {unreadCount}
              </span>
            )}
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Action bar */}
        {unreadCount > 0 && (
          <div className="px-5 py-2 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center text-xs">
            <span className="text-slate-500 dark:text-slate-400">
              {unreadCount} {language === 'ta' ? 'படிக்காதவை' : 'unread'}
            </span>
            <button
              onClick={handleMarkAllRead}
              className="flex items-center gap-1 text-indigo-600 dark:text-indigo-400 font-medium hover:underline"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              {language === 'ta' ? 'அனைத்தையும் படித்ததாக குறி' : 'Mark all as read'}
            </button>
          </div>
        )}

        {/* Notification list */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
          {relevantNotifs.length > 0 ? (
            relevantNotifs.map((n) => (
              <div
                key={n.id}
                onClick={async () => {
                  try {
                    if (!n.isRead) await DataService.markNotificationRead(n.id);
                    setNotifications(DataService.getNotifications());
                    if (onNotificationClick) onNotificationClick(n.link);
                  } catch (error) {
                    alert(error instanceof Error ? error.message : 'Notification status could not be saved to Firebase.');
                  }
                }}
                className={`p-4 flex gap-3 cursor-pointer transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40 ${
                  !n.isRead ? 'bg-indigo-50/30 dark:bg-indigo-950/20' : ''
                }`}
              >
                <div className="mt-0.5 p-2 rounded-xl bg-slate-100 dark:bg-slate-800 shrink-0">
                  {getIcon(n.type)}
                </div>
                <div className="flex-1">
                  <div className="flex items-start justify-between gap-1">
                    <h5 className="font-semibold text-xs text-slate-900 dark:text-white leading-snug">
                      {language === 'ta' && n.titleTa ? n.titleTa : n.title}
                    </h5>
                    {!n.isRead && (
                      <span className="w-2 h-2 rounded-full bg-indigo-600 dark:bg-indigo-400 shrink-0 mt-1" />
                    )}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                    {language === 'ta' && n.messageTa ? n.messageTa : n.message}
                  </p>
                  <span className="block mt-2 text-[10px] text-slate-400 font-mono">
                    {n.timestamp}
                  </span>
                </div>
              </div>
            ))
          ) : (
            <div className="p-8 text-center text-slate-400 text-xs">
              {language === 'ta' ? 'புதிய அறிவிப்புகள் எதுவும் இல்லை' : 'No notifications right now'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
