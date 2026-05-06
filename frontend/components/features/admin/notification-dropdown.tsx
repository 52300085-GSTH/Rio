"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { notificationsApi } from "@/services/notifications.api";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Bell, UserPlus, Calendar, Check, Trash2, Clock } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { vi } from "date-fns/locale";
import { cn } from "@/lib/utils";

export default function NotificationDropdown() {
    const queryClient = useQueryClient();

    const { data: notifications, isLoading } = useQuery({
        queryKey: ['admin-notifications'],
        queryFn: () => notificationsApi.getAdminNotifications(),
        refetchInterval: 30000,
    });

    const { data: unreadData } = useQuery({
        queryKey: ['admin-notifications-count'],
        queryFn: notificationsApi.getUnreadCount,
        refetchInterval: 30000,
    });

    const markReadMutation = useMutation({
        mutationFn: (id: string) => notificationsApi.markAsRead(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['admin-notifications'] });
            queryClient.invalidateQueries({ queryKey: ['admin-notifications-count'] });
        },
    });

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('vi-VN', {
            style: 'currency',
            currency: 'VND',
            maximumFractionDigits: 0
        }).format(amount);
    };

    const getIcon = (type: string) => {
        switch (type) {
            case 'NEW_REGISTRATION':
                return <UserPlus className="h-4 w-4 text-orange-500" />;
            case 'NEW_BOOKING':
                return <Calendar className="h-4 w-4 text-blue-500" />;
            default:
                return <Bell className="h-4 w-4 text-slate-500" />;
        }
    };

    return (
        <Popover>
            <PopoverTrigger asChild>
                <Button variant="ghost" size="icon" className="relative rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-all duration-300">
                    <Bell className="h-5 w-5 text-slate-600 dark:text-slate-400" />
                    {unreadData?.count > 0 && (
                        <span className="absolute -top-1 -right-1 h-5 w-5 bg-red-500 rounded-full text-[10px] text-white flex items-center justify-center font-bold border-2 border-white dark:border-slate-900 animate-bounce">
                            {unreadData.count}
                        </span>
                    )}
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-80 p-0 rounded-2xl shadow-2xl border-slate-200 dark:border-slate-800 overflow-hidden bg-white dark:bg-slate-900" align="end">
                <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50/50 dark:bg-slate-800/50">
                    <h3 className="font-black text-sm uppercase tracking-wider text-slate-900 dark:text-white">Thông báo</h3>
                    {unreadData?.count > 0 && (
                        <span className="text-[10px] font-bold px-2 py-0.5 bg-orange-100 text-orange-600 rounded-full">
                            {unreadData.count} mới
                        </span>
                    )}
                </div>

                <div className="max-h-[400px] overflow-y-auto">
                    {isLoading ? (
                        <div className="p-8 text-center text-slate-400 text-xs italic">Đang tải...</div>
                    ) : notifications?.length === 0 ? (
                        <div className="p-8 text-center">
                            <Bell className="h-8 w-8 text-slate-200 mx-auto mb-2" />
                            <p className="text-xs text-slate-400">Không có thông báo nào</p>
                        </div>
                    ) : (
                        <div className="divide-y divide-slate-50 dark:divide-slate-800">
                            {notifications?.map((notif: any) => (
                                <div
                                    key={notif.id}
                                    className={cn(
                                        "p-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer relative group",
                                        !notif.isRead && "bg-orange-50/30 dark:bg-orange-900/5"
                                    )}
                                    onClick={() => !notif.isRead && markReadMutation.mutate(notif.id)}
                                >
                                    <div className="flex gap-3">
                                        <div className={cn(
                                            "mt-1 h-8 w-8 rounded-full flex items-center justify-center shrink-0 shadow-sm",
                                            notif.type === 'NEW_REGISTRATION' ? "bg-orange-100 text-orange-600" : "bg-blue-100 text-blue-600"
                                        )}>
                                            {getIcon(notif.type)}
                                        </div>
                                        <div className="space-y-1">
                                            <p className={cn(
                                                "text-xs leading-tight",
                                                !notif.isRead ? "font-bold text-slate-900 dark:text-white" : "text-slate-600 dark:text-slate-400"
                                            )}>
                                                {notif.message}
                                            </p>
                                            <div className="flex items-center gap-1.5 text-[10px] text-slate-400 font-medium">
                                                <Clock className="h-3 w-3" />
                                                {formatDistanceToNow(new Date(notif.createdAt), { addSuffix: true, locale: vi })}
                                            </div>
                                        </div>
                                    </div>
                                    {!notif.isRead && (
                                        <div className="absolute top-4 right-4 w-2 h-2 bg-orange-500 rounded-full shadow-sm shadow-orange-500/50" />
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <div className="p-2 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50">
                    <Button variant="ghost" className="w-full text-xs font-bold text-slate-500 hover:text-orange-600 rounded-xl py-4 h-auto">
                        Xem tất cả thông báo
                    </Button>
                </div>
            </PopoverContent>
        </Popover>
    );
}
