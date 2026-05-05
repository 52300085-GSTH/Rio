'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { format, addMonths, subMonths, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isToday, isWeekend } from 'date-fns';
import { vi } from 'date-fns/locale';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, Save, Trash2, ArrowLeft } from 'lucide-react';
import { priceCalendarApi, PriceCalendarEntry } from '@/services/price-calendar.api';
import { roomsApi } from '@/services/rooms.api';

export default function RoomTypePricingPage() {
  const { id: roomTypeId } = useParams();
  const router = useRouter();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [prices, setPrices] = useState<PriceCalendarEntry[]>([]);
  const [roomType, setRoomType] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // State for single date update
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [priceValue, setPriceValue] = useState<string>('');
  const [reason, setReason] = useState<string>('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  // State for bulk update
  const [isBulkDialogOpen, setIsBulkDialogOpen] = useState(false);
  const [bulkStart, setBulkStart] = useState<string>('');
  const [bulkEnd, setBulkEnd] = useState<string>('');
  const [bulkPrice, setBulkPrice] = useState<string>('');
  const [bulkReason, setBulkReason] = useState<string>('');

  // State for smart surge
  const [isSurgeDialogOpen, setIsSurgeDialogOpen] = useState(false);
  const [surgeType, setSurgeType] = useState<'WEEKEND' | 'HOLIDAY'>('WEEKEND');
  const [surgePercent, setSurgePercent] = useState<string>('20');

  // State for reset confirmation
  const [isResetDialogOpen, setIsResetDialogOpen] = useState(false);

  useEffect(() => {
    fetchData();
  }, [currentDate, roomTypeId]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const start = startOfMonth(currentDate);
      const end = endOfMonth(currentDate);

      const [pricesRes, roomTypeRes] = await Promise.all([
        priceCalendarApi.getPrices(roomTypeId as string, format(start, 'yyyy-MM-dd'), format(end, 'yyyy-MM-dd')),
        roomsApi.getRoomType(roomTypeId as string)
      ]);

      setPrices(pricesRes);
      setRoomType(roomTypeRes);
    } catch (error) {
      toast.error('Không thể tải dữ liệu giá');
    } finally {
      setLoading(false);
    }
  };

  const handlePrevMonth = () => setCurrentDate(subMonths(currentDate, 1));
  const handleNextMonth = () => setCurrentDate(addMonths(currentDate, 1));
  const handleToday = () => setCurrentDate(new Date());

  const daysInMonth = eachDayOfInterval({
    start: startOfMonth(currentDate),
    end: endOfMonth(currentDate)
  });

  const getPriceEntryForDate = (date: Date) => {
    const dateStr = format(date, 'yyyy-MM-dd');
    return prices.find(p => format(new Date(p.date), 'yyyy-MM-dd') === dateStr);
  };

  const getHolidayName = (date: Date) => {
    const dateStr = format(date, 'MM-dd');
    const vnHolidays: Record<string, string> = {
      '01-01': 'Tết Dương Lịch',
      '04-30': 'Giải Phóng',
      '05-01': 'Quốc Tế Lao Động',
      '09-02': 'Quốc Khánh',
      '12-24': 'Noel (Đêm)',
      '12-25': 'Noel (Chính)',
      '12-31': 'Giao Thừa DL',
    };
    return vnHolidays[dateStr];
  };

  const isOverride = (date: Date) => {
    return prices.some(p => isSameDay(new Date(p.date), date));
  };

  const openUpdateDialog = (date: Date) => {
    const entry = prices.find(p => isSameDay(new Date(p.date), date));
    setSelectedDate(date);
    setPriceValue(entry ? entry.price.toString() : roomType?.basePrice.toString());
    setReason(entry?.reason || '');
    setIsDialogOpen(true);
  };

  const handleUpdatePrice = async () => {
    if (!selectedDate) return;

    try {
      await priceCalendarApi.updatePrice({
        roomTypeId: roomTypeId as string,
        date: selectedDate.toISOString(),
        price: Number(priceValue),
        reason
      });
      toast.success('Cập nhật giá thành công');
      setIsDialogOpen(false);
      fetchData();
    } catch (error) {
      toast.error('Lỗi khi cập nhật giá');
    }
  };

  const handleDeletePrice = async () => {
    if (!selectedDate) return;
    try {
      await priceCalendarApi.deletePrice(roomTypeId as string, selectedDate.toISOString());
      toast.success('Đã xóa giá tùy chỉnh');
      setIsDialogOpen(false);
      fetchData();
    } catch (error) {
      toast.error('Lỗi khi xóa giá');
    }
  };

  const handleBulkUpdate = async () => {
    if (!bulkStart || !bulkEnd || !bulkPrice) {
      toast.error('Vui lòng nhập đầy đủ thông tin');
      return;
    }

    try {
      await priceCalendarApi.bulkUpdatePrice({
        roomTypeId: roomTypeId as string,
        startDate: new Date(bulkStart).toISOString(),
        endDate: new Date(bulkEnd).toISOString(),
        price: Number(bulkPrice),
        reason: bulkReason
      });
      toast.success('Cập nhật hàng loạt thành công');
      setIsBulkDialogOpen(false);
      fetchData();
    } catch (error) {
      toast.error('Lỗi khi cập nhật hàng loạt');
    }
  };

  const applySmartSurge = async () => {
    const start = startOfMonth(currentDate);
    const end = endOfMonth(currentDate);
    const days = eachDayOfInterval({ start, end });
    const percent = Number(surgePercent) / 100;

    let targetDays: Date[] = [];
    let reasonSuffix = '';

    if (surgeType === 'WEEKEND') {
      targetDays = days.filter(d => d.getDay() === 0 || d.getDay() === 6);
      reasonSuffix = 'Phụ phí cuối tuần';
    } else {
      const vnHolidays = ['01-01', '04-30', '05-01', '09-02', '12-24', '12-25', '12-31'];
      targetDays = days.filter(d => vnHolidays.includes(format(d, 'MM-dd')));
      reasonSuffix = 'Phụ phí ngày lễ';
    }

    if (targetDays.length === 0) {
      toast.info('Không tìm thấy ngày phù hợp trong tháng này');
      return;
    }

    try {
      const basePrice = Number(roomType?.basePrice);
      const newPrice = Math.round(basePrice * (1 + percent));

      await Promise.all(targetDays.map(date =>
        priceCalendarApi.updatePrice({
          roomTypeId: roomTypeId as string,
          date: date.toISOString(),
          price: newPrice,
          reason: `${reasonSuffix} (+${surgePercent}%)`
        })
      ));

      toast.success(`Đã áp dụng mức tăng ${surgePercent}% cho ${targetDays.length} ngày`);
      setIsSurgeDialogOpen(false);
      fetchData();
    } catch (error) {
      toast.error('Lỗi khi áp dụng tăng giá');
    }
  };

  const handleResetMonth = async () => {
    try {
      const start = startOfMonth(currentDate);
      const end = endOfMonth(currentDate);
      await priceCalendarApi.bulkDelete(roomTypeId as string, start.toISOString(), end.toISOString());
      toast.success('Đã khôi phục giá gốc cho toàn bộ tháng');
      setIsResetDialogOpen(false);
      fetchData();
    } catch (error) {
      toast.error('Lỗi khi khôi phục giá');
    }
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Top Header - Title & Info */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b pb-6">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" onClick={() => router.back()} className="rounded-full">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight">Quản lý giá theo ngày</h1>
            <div className="flex items-center gap-2 mt-1">
              <span className="px-2 py-0.5 bg-primary/10 text-primary text-xs font-bold rounded uppercase tracking-wider">
                Room Type
              </span>
              <p className="text-lg font-medium text-muted-foreground">{roomType?.name}</p>
            </div>
          </div>
        </div>

        <div className="flex items-center bg-muted/50 border p-1.5 rounded-xl shadow-sm">
          <Button variant="ghost" size="icon" onClick={handlePrevMonth} className="hover:bg-background">
            <ChevronLeft className="h-5 w-5" />
          </Button>
          <div className="flex items-center gap-2 px-4 min-w-[180px] justify-center">
            <CalendarIcon className="h-4 w-4 text-primary" />
            <span className="font-bold text-lg text-slate-800 dark:text-slate-200">
              {format(currentDate, 'MMMM yyyy', { locale: vi })}
            </span>
          </div>
          <Button variant="ghost" size="icon" onClick={handleNextMonth} className="hover:bg-background">
            <ChevronRight className="h-5 w-5" />
          </Button>
        </div>
      </div>

      {/* Action Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-card border rounded-2xl p-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            onClick={() => { setSurgeType('HOLIDAY'); setSurgePercent('50'); setIsSurgeDialogOpen(true); }}
            className="text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700 font-semibold gap-2"
          >
            <span className="flex h-2 w-2 rounded-full bg-red-600"></span>
            Áp dụng giá ngày Lễ
          </Button>
          <Button
            variant="outline"
            onClick={() => { setSurgeType('WEEKEND'); setSurgePercent('20'); setIsSurgeDialogOpen(true); }}
            className="text-orange-600 border-orange-200 hover:bg-orange-50 hover:text-orange-700 font-semibold gap-2"
          >
            <span className="flex h-2 w-2 rounded-full bg-orange-600"></span>
            Tự động giá cuối tuần
          </Button>
          <Button
            variant="default"
            onClick={() => setIsBulkDialogOpen(true)}
            className="shadow-md font-semibold"
          >
            Cập nhật hàng loạt
          </Button>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="ghost" onClick={handleToday} className="text-muted-foreground hover:text-primary">
            Về hôm nay
          </Button>
          <div className="h-6 w-[1px] bg-border mx-1"></div>
          <Button
            variant="ghost"
            onClick={() => setIsResetDialogOpen(true)}
            className="text-muted-foreground hover:text-destructive hover:bg-destructive/5"
          >
            Khôi phục giá gốc
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle className="text-lg flex items-center gap-2">
              <CalendarIcon className="h-5 w-5 text-primary" />
              Lịch giá tháng {format(currentDate, 'MM/yyyy')}
            </CardTitle>
            <div className="flex gap-4 text-sm">
              <div className="flex items-center gap-1">
                <div className="w-3 h-3 bg-card border border-border rounded"></div>
                <span>Giá mặc định</span>
              </div>
              <div className="flex items-center gap-1">
                <div className="w-3 h-3 bg-purple-100 border border-purple-200 rounded"></div>
                <span>Giá tùy chỉnh (Tím Pastel)</span>
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-7 gap-2">
            {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map(day => (
              <div key={day} className="text-center font-semibold py-2 text-muted-foreground">
                {day}
              </div>
            ))}

            {/* Empty cells for start of month */}
            {Array.from({ length: (startOfMonth(currentDate).getDay() + 6) % 7 }).map((_, i) => (
              <div key={`empty-${i}`} className="h-24 bg-muted/20 rounded-md"></div>
            ))}

            {daysInMonth.map(day => {
              const entry = getPriceEntryForDate(day);
              const price = entry ? entry.price : roomType?.basePrice;
              const overridden = !!entry;
              const today = isToday(day);
              const holidayName = getHolidayName(day);
              const weekend = isWeekend(day);

              return (
                <div
                  key={day.toISOString()}
                  onClick={() => openUpdateDialog(day)}
                  className={`h-28 p-2 border rounded-xl cursor-pointer transition-all hover:ring-2 hover:ring-primary relative flex flex-col justify-between ${overridden
                      ? 'bg-purple-50 border-purple-200 shadow-sm'
                      : holidayName
                        ? 'bg-red-50/30 border-red-100'
                        : 'bg-card border-border'
                    } ${today ? 'ring-2 ring-primary border-transparent z-10 shadow-md' : ''}`}
                >
                  <div className="flex justify-between items-start">
                    <span className={`text-sm font-bold ${today ? 'text-primary' : 'text-muted-foreground'}`}>
                      {format(day, 'd')}
                    </span>
                    {holidayName && (
                      <span className="text-[10px] font-extrabold text-red-500 uppercase bg-red-50 px-1 rounded">
                        {holidayName}
                      </span>
                    )}
                    {!holidayName && weekend && (
                      <span className="text-[10px] font-bold text-orange-400 uppercase">
                        Cuối tuần
                      </span>
                    )}
                  </div>

                  <div className="flex flex-col items-center gap-0.5">
                    <div className={`text-sm font-black ${overridden ? 'text-purple-700' : 'text-primary'}`}>
                      {new Intl.NumberFormat('vi-VN').format(price)}
                    </div>
                    {entry?.reason && (
                      <div className="text-[9px] text-purple-500 font-medium line-clamp-1 max-w-full text-center">
                        {entry.reason}
                      </div>
                    )}
                  </div>

                  {overridden && (
                    <div className="absolute top-0 right-0 w-3 h-3">
                      <div className="absolute top-0 right-0 w-0 h-0 border-t-[12px] border-l-[12px] border-t-purple-500 border-l-transparent rounded-tr-xl"></div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Cập nhật giá ngày {selectedDate && format(selectedDate, 'dd/MM/yyyy')}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Giá phòng (VNĐ)</Label>
              <Input
                type="number"
                value={priceValue}
                onChange={(e) => setPriceValue(e.target.value)}
                placeholder="Nhập giá phòng..."
              />
            </div>
            <div className="space-y-2">
              <Label>Lý do thay đổi (Tùy chọn)</Label>
              <Input
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Ví dụ: Ngày lễ, Cuối tuần..."
              />
            </div>
          </div>
          <DialogFooter className="flex justify-between sm:justify-between">
            {selectedDate && isOverride(selectedDate) ? (
              <Button variant="destructive" onClick={handleDeletePrice} className="gap-2">
                <Trash2 className="h-4 w-4" /> Xóa tùy chỉnh
              </Button>
            ) : <div></div>}
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setIsDialogOpen(false)}>Hủy</Button>
              <Button onClick={handleUpdatePrice} className="gap-2">
                <Save className="h-4 w-4" /> Lưu lại
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Bulk Update Dialog */}
      <Dialog open={isBulkDialogOpen} onOpenChange={setIsBulkDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Cập nhật giá hàng loạt</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Từ ngày</Label>
                <Input type="date" value={bulkStart} onChange={(e) => setBulkStart(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Đến ngày</Label>
                <Input type="date" value={bulkEnd} onChange={(e) => setBulkEnd(e.target.value)} />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Mức giá áp dụng (VNĐ)</Label>
              <Input
                type="number"
                value={bulkPrice}
                onChange={(e) => setBulkPrice(e.target.value)}
                placeholder="Nhập giá chung cho khoảng ngày..."
              />
            </div>
            <div className="space-y-2">
              <Label>Lý do (Tùy chọn)</Label>
              <Input
                value={bulkReason}
                onChange={(e) => setBulkReason(e.target.value)}
                placeholder="Ví dụ: Cao điểm hè, Noel..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsBulkDialogOpen(false)}>Hủy</Button>
            <Button onClick={handleBulkUpdate}>Áp dụng ngay</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Smart Surge Dialog */}
      <Dialog open={isSurgeDialogOpen} onOpenChange={setIsSurgeDialogOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>
              Thiết lập phụ phí {surgeType === 'WEEKEND' ? 'cuối tuần' : 'ngày lễ'}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Phần trăm tăng thêm (%)</Label>
              <div className="flex items-center gap-4">
                <Input
                  type="number"
                  value={surgePercent}
                  onChange={(e) => setSurgePercent(e.target.value)}
                  className="text-lg font-bold"
                />
                <span className="text-xl font-bold">%</span>
              </div>
              <p className="text-xs text-muted-foreground italic">
                * Giá mới = Giá gốc + {surgePercent}%
              </p>
            </div>

            {roomType && (
              <div className="p-3 bg-muted rounded-lg text-sm space-y-1">
                <div className="flex justify-between">
                  <span>Giá gốc:</span>
                  <span>{new Intl.NumberFormat('vi-VN').format(roomType.basePrice)}đ</span>
                </div>
                <div className="flex justify-between font-bold text-primary">
                  <span>Giá sau khi tăng:</span>
                  <span>{new Intl.NumberFormat('vi-VN').format(roomType.basePrice * (1 + Number(surgePercent) / 100))}đ</span>
                </div>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsSurgeDialogOpen(false)}>Hủy</Button>
            <Button onClick={applySmartSurge}>Xác nhận áp dụng</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reset Confirmation Dialog */}
      <Dialog open={isResetDialogOpen} onOpenChange={setIsResetDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Xác nhận khôi phục giá gốc</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <p className="text-sm text-muted-foreground">
              Bạn có chắc chắn muốn xóa tất cả các mức giá tùy chỉnh của
              <strong> tháng {format(currentDate, 'MM/yyyy')} </strong>
              và quay về giá cơ bản? Hành động này không thể hoàn tác.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsResetDialogOpen(false)}>Hủy</Button>
            <Button variant="destructive" onClick={handleResetMonth}>Xác nhận xóa hết</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
