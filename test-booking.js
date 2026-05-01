const axios = require('axios');

const BASE_URL = 'http://localhost:3001';

async function runTest() {
    try {
        console.log("🔐 Đang đăng nhập để lấy Token...");
        const loginRes = await axios.post(`${BASE_URL}/auth/login`, {
            email: 'admin@stayzy.vn',
            password: 'Admin@123'
        });
        const token = loginRes.data.data?.accessToken || loginRes.data.accessToken;
        const user = loginRes.data.data?.user || loginRes.data.user;
        const authHeader = { headers: { Authorization: `Bearer ${token}` } };

        console.log(" Đang tìm phòng trống qua API...");
        const roomsRes = await axios.get(`${BASE_URL}/rooms`, authHeader);
        // Chỉnh sửa filter để lấy đúng data từ API response
        const rooms = roomsRes.data.data || roomsRes.data;
        const availableRoom = rooms.find(r => r.status === 'AVAILABLE');

        if (!availableRoom) {
            console.log(" Không tìm thấy phòng trống!");
            return;
        }

        const payload = {
            userId: user.id,
            roomIds: [availableRoom.id],
            checkInDate: "2027-12-3",
            checkOutDate: "2027-12-4",
            guestName: "Test Race Admin",
            guestEmail: "52300085@student.tdtu.edu.vn",
            guestPhone: "0123456789",
            numberOfGuests: 2,
            bookingSource: "WEBSITE"
        };

        console.log(` Đang gửi 2 yêu cầu đặt phòng ${availableRoom.roomNumber} cùng lúc...`);
        const startTime = Date.now();
        const results = await Promise.all([
            axios.post(`${BASE_URL}/bookings`, payload, authHeader).catch(e => e.response),
            axios.post(`${BASE_URL}/bookings`, payload, authHeader).catch(e => e.response)
        ]);
        const duration = Date.now() - startTime;

        console.log(` Thời gian phản hồi: ${duration}ms`);
        console.log("-------------------------------------------");

        results.forEach((res, i) => {
            if (res.status === 201) {
                console.log(`Yêu cầu ${i + 1}: THÀNH CÔNG (Mã: ${res.data.bookingCode})`);
            } else {
                console.log(`Yêu cầu ${i + 1}: THẤT BẠI (Status: ${res.status})`);
                console.log(`Lỗi: ${JSON.stringify(res.data?.message || res.statusText)}`);
            }
        });

    } catch (error) {
        console.error("Lỗi hệ thống:", error.response?.data || error.message);
    }
}

runTest();
