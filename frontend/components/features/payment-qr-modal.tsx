"use client";

import { useState, useEffect } from "react";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Check, Copy, Loader2, QrCode, ShieldCheck, Smartphone } from "lucide-react";
import { toast } from "sonner";
import Image from "next/image";

interface PaymentQRModalProps {
    isOpen: boolean;
    onClose: () => void;
    bookingId: string;
    bookingCode: string;
    amount: number;
    guestName: string;
    onConfirm: () => Promise<void>;
    onCancel?: () => Promise<void>;
}

export function PaymentQRModal({
    isOpen,
    onClose,
    bookingId,
    bookingCode,
    amount,
    guestName,
    onConfirm,
    onCancel,
}: PaymentQRModalProps) {
    const [isConfirming, setIsConfirming] = useState(false);
    const [isCancelling, setIsCancelling] = useState(false);
    const [copied, setCopied] = useState(false);
    const [countdown, setCountdown] = useState(600); // 10 minutes

    useEffect(() => {
        if (!isOpen) return;

        const timer = setInterval(() => {
            setCountdown((prev) => (prev > 0 ? prev - 1 : 0));
        }, 1000);

        return () => clearInterval(timer);
    }, [isOpen]);

    const formatTime = (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, "0")}`;
    };

    const handleCopy = (text: string) => {
        navigator.clipboard.writeText(text);
        setCopied(true);
        toast.success("Đã sao chép vào bộ nhớ tạm");
        setTimeout(() => setCopied(false), 2000);
    };

    const handleConfirm = async () => {
        setIsConfirming(true);
        try {
            await onConfirm();
            toast.success("Thanh toán thành công!", {
                description: "Hệ thống đã xác nhận giao dịch của bạn.",
            });
        } catch (error) {
            toast.error("Có lỗi xảy ra", {
                description: "Không thể xác nhận thanh toán. Vui lòng thử lại.",
            });
        } finally {
            setIsConfirming(false);
        }
    };

    const handleCancel = async () => {
        if (!onCancel) {
            onClose();
            return;
        }

        setIsCancelling(true);
        try {
            await onCancel();
            toast.info("Đã hủy thanh toán", {
                description: "Yêu cầu giữ phòng của bạn đã được giải phóng.",
            });
            onClose();
        } catch (error) {
            toast.error("Lỗi khi hủy", {
                description: "Vui lòng thử lại hoặc liên hệ lễ tân.",
            });
        } finally {
            setIsCancelling(false);
        }
    };

    // VietQR URL components
    const bankId = "MB"; // MB Bank
    const accountNo = "123456789"; // Demo account
    const accountName = "KHACH SAN RIO";
    const template = "compact2";
    const qrUrl = `https://img.vietqr.io/image/${bankId}-${accountNo}-${template}.png?amount=${amount}&addInfo=${bookingCode}&accountName=${encodeURIComponent(accountName)}`;

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-md rounded-2xl border-0 shadow-2xl overflow-hidden p-0 bg-white dark:bg-slate-900 max-h-[90vh] overflow-y-auto">
                {/* Header Decoration */}
                <div className="h-2 bg-gradient-to-r from-violet-500 to-indigo-500 w-full sticky top-0 z-10" />

                <div className="p-6">
                    <DialogHeader className="mb-4">
                        <DialogTitle className="text-2xl font-bold flex items-center gap-2 text-slate-800 dark:text-white">
                            <QrCode className="h-6 w-6 text-violet-600" />
                            Thanh toán qua QR Code
                        </DialogTitle>
                        <DialogDescription className="text-slate-500 dark:text-slate-400">
                            Vui lòng quét mã QR dưới đây để thực hiện chuyển khoản.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="flex flex-col items-center gap-6">
                        {/* QR Image Container */}
                        <div className="relative group p-4 bg-white rounded-2xl shadow-inner border-2 border-slate-100 dark:border-slate-800">
                            <div className="relative w-64 h-64 overflow-hidden rounded-xl bg-slate-50 flex items-center justify-center">
                                <img
                                    src={qrUrl}
                                    alt="VietQR Payment"
                                    className="w-full h-full object-contain"
                                />
                                {countdown === 0 && (
                                    <div className="absolute inset-0 bg-white/90 backdrop-blur-sm flex flex-col items-center justify-center text-center p-4">
                                        <p className="text-red-500 font-bold mb-2">Mã đã hết hạn</p>
                                        <Button variant="outline" size="sm" onClick={() => setCountdown(600)}>
                                            Làm mới
                                        </Button>
                                    </div>
                                )}
                            </div>
                            <div className="mt-4 flex flex-col items-center">
                                <span className="text-xs font-medium text-slate-400 uppercase tracking-wider mb-1">Thời gian hiệu lực</span>
                                <span className={`text-xl font-mono font-bold ${countdown < 60 ? 'text-red-500' : 'text-violet-600'}`}>
                                    {formatTime(countdown)}
                                </span>
                            </div>
                        </div>

                        {/* Payment Details */}
                        <div className="w-full space-y-3 bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-100 dark:border-slate-800">
                            <div className="flex justify-between items-center text-sm">
                                <span className="text-slate-500">Ngân hàng:</span>
                                <span className="font-bold flex items-center gap-1">
                                    <Image src="https://upload.wikimedia.org/wikipedia/commons/2/25/Logo_MB_new.png" alt="MB" width={20} height={20} className="rounded" />
                                    MB Bank
                                </span>
                            </div>
                            <div className="flex justify-between items-center text-sm">
                                <span className="text-slate-500">Số tài khoản:</span>
                                <div className="flex items-center gap-2">
                                    <span className="font-bold">{accountNo}</span>
                                    <button onClick={() => handleCopy(accountNo)} className="text-violet-600 hover:text-violet-700 transition-colors">
                                        {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                                    </button>
                                </div>
                            </div>
                            <div className="flex justify-between items-center text-sm">
                                <span className="text-slate-500">Số tiền:</span>
                                <span className="font-bold text-violet-600 text-lg">
                                    {new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(amount)}
                                </span>
                            </div>
                            <div className="flex justify-between items-center text-sm">
                                <span className="text-slate-500">Nội dung:</span>
                                <div className="flex items-center gap-2">
                                    <span className="font-mono font-bold bg-violet-100 dark:bg-violet-900/30 text-violet-700 dark:text-violet-400 px-2 py-0.5 rounded text-xs uppercase">
                                        {bookingCode}
                                    </span>
                                    <button onClick={() => handleCopy(bookingCode)} className="text-violet-600">
                                        <Copy className="h-3 w-3" />
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Security Badges */}
                        <div className="flex justify-center gap-4 w-full opacity-60">
                            <div className="flex items-center gap-1 text-[10px] uppercase font-bold text-slate-500">
                                <ShieldCheck className="h-3 w-3" />
                                Secured by SSL
                            </div>
                            <div className="flex items-center gap-1 text-[10px] uppercase font-bold text-slate-500">
                                <Smartphone className="h-3 w-3" />
                                Bank Verified
                            </div>
                        </div>
                    </div>

                    <DialogFooter className="mt-8 flex flex-col sm:flex-row gap-2">
                        <Button 
                            variant="ghost" 
                            onClick={handleCancel} 
                            disabled={isConfirming || isCancelling} 
                            className="flex-1 rounded-xl"
                        >
                            {isCancelling ? (
                                <>
                                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                    Đang hủy...
                                </>
                            ) : (
                                "Hủy bỏ"
                            )}
                        </Button>
                        <Button
                            onClick={handleConfirm}
                            disabled={isConfirming || isCancelling || countdown === 0}
                            className="flex-1 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 rounded-xl shadow-lg shadow-violet-500/20"
                        >
                            {isConfirming ? (
                                <>
                                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                    Đang kiểm tra...
                                </>
                            ) : (
                                <>
                                    <Check className="h-4 w-4 mr-2" />
                                    Tôi đã chuyển khoản
                                </>
                            )}
                        </Button>
                    </DialogFooter>
                </div>
            </DialogContent>
        </Dialog>
    );
}
