"use client";

import { RoomType } from "@/types/room";

interface InvoiceData {
    bookingCode: string;
    guestName: string;
    guestEmail: string;
    guestPhone: string;
    checkInDate: string;
    checkOutDate: string;
    rooms: any[];
    services: any[];
    subtotal: number;
    serviceCharge: number;
    taxAmount: number;
    totalAmount: number;
    paidAmount: number;
}

export default function InvoiceTemplate({ data }: { data: InvoiceData }) {
    const formatDate = (dateStr: string) => {
        return new Date(dateStr).toLocaleDateString('vi-VN', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
        });
    };

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('vi-VN', {
            style: 'currency',
            currency: 'VND'
        }).format(amount);
    };

    return (
        <div id="hotel-invoice" className="bg-white p-8 max-w-[800px] mx-auto text-slate-800 font-sans border border-slate-100 shadow-sm print:shadow-none print:border-0">
            {/* Header */}
            <div className="flex justify-between items-start border-b-2 border-orange-500 pb-6 mb-8">
                <div>
                    <h1 className="text-3xl font-extrabold text-orange-600 uppercase tracking-tighter">RIO HOTEL</h1>
                    <p className="text-sm text-slate-500 mt-1">123 Đường Ven Biển, TP. Đà Nẵng</p>
                    <p className="text-sm text-slate-500">Hotline: 0905 123 456 | Email: contact@riohotel.com</p>
                </div>
                <div className="text-right">
                    <h2 className="text-2xl font-bold text-slate-900">HÓA ĐƠN</h2>
                    <p className="font-mono text-orange-600 font-bold mt-1">#{data.bookingCode}</p>
                    <p className="text-xs text-slate-400 mt-1">Ngày xuất: {new Date().toLocaleDateString('vi-VN')}</p>
                </div>
            </div>

            {/* Customer Info */}
            <div className="grid grid-cols-2 gap-8 mb-8">
                <div>
                    <h3 className="text-xs font-bold uppercase text-slate-400 tracking-wider mb-2">Khách hàng</h3>
                    <p className="font-bold text-slate-900 text-lg">{data.guestName}</p>
                    <p className="text-sm text-slate-600">{data.guestEmail}</p>
                    <p className="text-sm text-slate-600">{data.guestPhone}</p>
                </div>
                <div>
                    <h3 className="text-xs font-bold uppercase text-slate-400 tracking-wider mb-2">Thông tin lưu trú</h3>
                    <div className="text-sm grid grid-cols-2 gap-x-4">
                        <span className="text-slate-500">Ngày đến:</span>
                        <span className="font-semibold text-right">{formatDate(data.checkInDate)}</span>
                        <span className="text-slate-500">Ngày đi:</span>
                        <span className="font-semibold text-right">{formatDate(data.checkOutDate)}</span>
                    </div>
                </div>
            </div>

            {/* Rooms Table */}
            <div className="mb-8">
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="bg-slate-50 border-b border-slate-200">
                            <th className="py-3 px-4 text-xs font-bold uppercase text-slate-500">Chi tiết phòng</th>
                            <th className="py-3 px-4 text-xs font-bold uppercase text-slate-500 text-center">Đêm</th>
                            <th className="py-3 px-4 text-xs font-bold uppercase text-slate-500 text-right">Đơn giá</th>
                            <th className="py-3 px-4 text-xs font-bold uppercase text-slate-500 text-right">Thành tiền</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {data.rooms.map((room, idx) => (
                            <tr key={idx}>
                                <td className="py-4 px-4">
                                    <p className="font-bold text-slate-900">Phòng {room.room?.roomNumber}</p>
                                    <p className="text-xs text-slate-500">{room.room?.roomType?.name}</p>
                                </td>
                                <td className="py-4 px-4 text-center text-slate-600">{room.numberOfNights}</td>
                                <td className="py-4 px-4 text-right text-slate-600">{formatCurrency(Number(room.pricePerNight))}</td>
                                <td className="py-4 px-4 text-right font-bold text-slate-900">{formatCurrency(Number(room.totalPrice))}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* Services Table */}
            {data.services && data.services.length > 0 && (
                <div className="mb-8">
                    <h3 className="text-xs font-bold uppercase text-slate-400 tracking-wider mb-4">Dịch vụ sử dụng</h3>
                    <table className="w-full text-left border-collapse">
                        <tbody className="divide-y divide-slate-100">
                            {data.services.map((service, idx) => (
                                <tr key={idx}>
                                    <td className="py-3 px-4 text-sm text-slate-900 font-medium">{service.service?.name} x{service.quantity}</td>
                                    <td className="py-3 px-4 text-right text-sm text-slate-600">{formatCurrency(Number(service.totalPrice))}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Calculation */}
            <div className="border-t-2 border-slate-100 pt-6">
                <div className="flex flex-col items-end space-y-2">
                    <div className="flex justify-between w-64 text-sm">
                        <span className="text-slate-500">Tiền phòng:</span>
                        <span className="font-medium">{formatCurrency(data.subtotal)}</span>
                    </div>
                    <div className="flex justify-between w-64 text-sm">
                        <span className="text-slate-500">Phí dịch vụ:</span>
                        <span className="font-medium">{formatCurrency(data.serviceCharge)}</span>
                    </div>
                    <div className="flex justify-between w-64 text-sm">
                        <span className="text-slate-500">Thuế (10%):</span>
                        <span className="font-medium">{formatCurrency(data.taxAmount)}</span>
                    </div>
                    <div className="flex justify-between w-64 pt-4 border-t border-slate-100 text-xl">
                        <span className="font-extrabold text-slate-900">TỔNG CỘNG:</span>
                        <span className="font-extrabold text-orange-600">{formatCurrency(data.totalAmount)}</span>
                    </div>
                </div>
            </div>

            {/* Footer */}
            <div className="mt-16 text-center">
                <p className="text-sm font-bold text-slate-900 italic">Cảm ơn quý khách đã tin tưởng và lựa chọn Rio Hotel!</p>
                <p className="text-xs text-slate-400 mt-2">Hẹn gặp lại quý khách vào lần lưu trú tiếp theo.</p>
                <div className="mt-8 flex justify-center gap-24">
                    <div className="text-center">
                        <p className="text-xs font-bold uppercase mb-12">Khách hàng</p>
                        <p className="text-sm text-slate-400 italic">(Ký và ghi rõ họ tên)</p>
                    </div>
                    <div className="text-center">
                        <p className="text-xs font-bold uppercase mb-12">Lễ tân</p>
                        <p className="text-sm text-slate-400 italic">(Ký và ghi rõ họ tên)</p>
                    </div>
                </div>
            </div>
        </div>
    );
}
