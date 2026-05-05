import React from 'react';
import { 
    TrendingUp, 
    DollarSign, 
    BedDouble, 
    Coffee, 
    Calendar,
    ArrowUpRight
} from "lucide-react";

interface ReportTemplateProps {
    data: {
        overview: {
            totalRevenue: number;
            totalServiceRevenue: number;
            totalRoomRevenue: number;
            bookingCount: number;
        };
        roomTypeChartData: {
            name: string;
            value: number;
        }[];
        revenueTrend: {
            date: string;
            revenue: number;
        }[];
    };
    reportDate: string;
}

const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('vi-VN', {
        style: 'currency',
        currency: 'VND'
    }).format(amount);
};

const ReportTemplate: React.FC<ReportTemplateProps> = ({ data, reportDate }) => {
    const total = data.overview.totalRevenue;
    
    return (
        <div className="p-8 max-w-[1000px] mx-auto bg-white text-slate-900 font-sans">
            {/* Header */}
            <div className="flex justify-between items-center border-b-2 border-orange-500 pb-6 mb-8">
                <div>
                    <h1 className="text-4xl font-black text-orange-600 tracking-tighter">STAYZY HOTEL</h1>
                    <p className="text-slate-500 font-medium">BÁO CÁO TỔNG QUAN KINH DOANH</p>
                </div>
                <div className="text-right">
                    <p className="text-sm text-slate-500 uppercase tracking-widest font-bold">Ngày lập báo cáo</p>
                    <p className="text-lg font-bold">{reportDate}</p>
                </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-4 gap-4 mb-10">
                <div className="bg-orange-50 p-4 rounded-2xl border border-orange-100">
                    <div className="flex items-center gap-2 text-orange-600 mb-2">
                        <DollarSign size={18} />
                        <span className="text-xs font-bold uppercase">Tổng doanh thu</span>
                    </div>
                    <p className="text-xl font-black">{formatCurrency(data.overview.totalRevenue)}</p>
                </div>
                <div className="bg-blue-50 p-4 rounded-2xl border border-blue-100">
                    <div className="flex items-center gap-2 text-blue-600 mb-2">
                        <BedDouble size={18} />
                        <span className="text-xs font-bold uppercase">Doanh thu phòng</span>
                    </div>
                    <p className="text-xl font-black">{formatCurrency(data.overview.totalRoomRevenue)}</p>
                </div>
                <div className="bg-amber-50 p-4 rounded-2xl border border-amber-100">
                    <div className="flex items-center gap-2 text-amber-600 mb-2">
                        <Coffee size={18} />
                        <span className="text-xs font-bold uppercase">Doanh thu dịch vụ</span>
                    </div>
                    <p className="text-xl font-black">{formatCurrency(data.overview.totalServiceRevenue)}</p>
                </div>
                <div className="bg-emerald-50 p-4 rounded-2xl border border-emerald-100">
                    <div className="flex items-center gap-2 text-emerald-600 mb-2">
                        <Calendar size={18} />
                        <span className="text-xs font-bold uppercase">Tổng đơn đặt</span>
                    </div>
                    <p className="text-xl font-black">{data.overview.bookingCount}</p>
                </div>
            </div>

            <div className="grid grid-cols-2 gap-8 mb-10">
                {/* Revenue Trend Table (Simple Visualization) */}
                <div>
                    <h3 className="text-lg font-bold mb-4 flex items-center gap-2 text-slate-800">
                        <TrendingUp size={20} className="text-orange-500" />
                        Biến động doanh thu (7 ngày)
                    </h3>
                    <div className="space-y-3">
                        {data.revenueTrend.map((item, idx) => {
                            const percentage = (item.revenue / (Math.max(...data.revenueTrend.map(i => i.revenue)) || 1)) * 100;
                            return (
                                <div key={idx} className="space-y-1">
                                    <div className="flex justify-between text-xs font-bold text-slate-500">
                                        <span>{item.date}</span>
                                        <span>{formatCurrency(item.revenue)}</span>
                                    </div>
                                    <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                                        <div 
                                            className="h-full bg-orange-500 rounded-full" 
                                            style={{ width: `${Math.max(percentage, 2)}%` }}
                                        />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Revenue by Room Type */}
                <div>
                    <h3 className="text-lg font-bold mb-4 flex items-center gap-2 text-slate-800">
                        <BedDouble size={20} className="text-blue-500" />
                        Doanh thu theo loại phòng
                    </h3>
                    <div className="space-y-4">
                        {data.roomTypeChartData.map((item, idx) => {
                            const percentage = (item.value / total) * 100;
                            return (
                                <div key={idx} className="flex items-center gap-4">
                                    <div className="w-24 text-sm font-bold text-slate-600 truncate">{item.name}</div>
                                    <div className="flex-1 h-8 bg-slate-50 rounded-lg flex items-center px-3 relative overflow-hidden border border-slate-100">
                                        <div 
                                            className="absolute left-0 top-0 bottom-0 bg-blue-100/50" 
                                            style={{ width: `${percentage}%` }}
                                        />
                                        <span className="relative text-xs font-bold text-blue-700">
                                            {percentage.toFixed(1)}%
                                        </span>
                                        <span className="relative ml-auto text-xs font-bold">
                                            {formatCurrency(item.value)}
                                        </span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* Footer / Signature */}
            <div className="mt-16 pt-8 border-t border-slate-100 grid grid-cols-2 gap-8 text-center">
                <div>
                    <p className="text-sm text-slate-400 uppercase tracking-widest font-bold mb-12">Người lập biểu</p>
                    <p className="font-bold text-slate-800">(Ký và ghi rõ họ tên)</p>
                </div>
                <div>
                    <p className="text-sm text-slate-400 uppercase tracking-widest font-bold mb-12">Giám đốc xác nhận</p>
                    <p className="font-bold text-slate-800">(Ký và ghi rõ họ tên)</p>
                </div>
            </div>

            <div className="text-center mt-12 text-[10px] text-slate-400 italic">
                Báo cáo này được tạo tự động từ hệ thống quản lý Stayzy Hotel.
            </div>
        </div>
    );
};

export default ReportTemplate;
