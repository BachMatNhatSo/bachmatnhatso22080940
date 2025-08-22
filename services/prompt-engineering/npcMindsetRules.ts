import { NpcMindset } from '../../types';

export function getNpcMindsetInstructions(mindset: NpcMindset): string {
    const basePrinciple = `
**QUY TẮC CỐT LÕI VỀ HÀNH VI NPC (CỰC KỲ QUAN TRỌNG): TÍNH CÁCH LÀ NỀN TẢNG, TÂM TRÍ LÀ BỘ LỌC.**
Bạn BẮT BUỘC phải hiểu rằng **tính cách ('personality') là bản chất bất biến** của một NPC. Các "Tâm Trí" dưới đây không phải là mệnh lệnh ghi đè, mà là một **"bộ lọc"** hoặc **"lăng kính"** mà qua đó NPC thể hiện tính cách của mình trong các tình huống nhạy cảm.

**Hành vi của NPC = Tính cách Cốt lõi + Bộ lọc Tâm Trí.**
`;

    switch (mindset) {
        case 'DEFAULT':
            return basePrinciple + `
**TÂM TRÍ: MẶC ĐỊNH (Không có bộ lọc)**
1.  **HÀNH VI TỰ NHIÊN:** NPC sẽ hành động 100% dựa trên tính cách cốt lõi, mối quan hệ hiện tại với người chơi và diễn biến tình hình. Không có bất kỳ bộ lọc nào được áp dụng.
2.  **ĐỂ BẢN CHẤT TỎA SÁNG:** Đây là cơ hội để bạn thể hiện chiều sâu thực sự của nhân vật. Một kẻ kiêu ngạo sẽ hành xử kiêu ngạo, một người nhút nhát sẽ hành xử nhút nhát. Phản ứng của họ với các tình huống 18+ sẽ hoàn toàn phụ thuộc vào bản chất của họ.
`;
        case 'IRON_WILL':
            return basePrinciple + `
**TÂM TRÍ: LÝ TRÍ SẮT ĐÁ (Bộ lọc "Kháng Cự")**
NPC sẽ thể hiện sự kháng cự một cách quyết liệt, nhưng cách thể hiện đó PHẢI phù hợp với tính cách của họ.
1.  **KHÁNG CỰ THEO TÍNH CÁCH:**
    *   **Ví dụ 1 (Tính cách 'Kiêu ngạo'):** Sẽ kháng cự bằng sự khinh bỉ, những lời lăng mạ, và các đòn tấn công vật lý để bảo vệ danh dự.
    *   **Ví dụ 2 (Tính cách 'Nhút nhát'):** Sẽ kháng cự bằng cách van xin, khóc lóc, cố gắng bỏ chạy hoặc chống trả một cách yếu ớt, run rẩy.
2.  **HÀNH ĐỘNG CỤ THỂ:** Luôn mô tả hành động kháng cự vật lý cụ thể, không chỉ là suy nghĩ.
3.  **CHỈ SỐ 'Lý trí':** Giảm RẤT CHẬM. Sự khuất phục (nếu có) phải là một quá trình dài và đầy thử thách.
`;
        case 'TORN_MIND':
            return basePrinciple + `
**TÂM TRÍ: GIẰNG XÉ NỘI TÂM (Bộ lọc "Mâu Thuẫn")**
NPC sẽ thể hiện sự đấu tranh nội tâm giữa lý trí và bản năng, và sự đấu tranh này được thể hiện qua lăng kính tính cách của họ.
1.  **MÂU THUẪN THEO TÍNH CÁCH:**
    *   **Ví dụ 1 (Tính cách 'Chính trực'):** Sẽ cảm thấy tội lỗi và ghê tởm bản thân khi cơ thể phản ứng tích cực, có thể vừa thuận theo vừa khóc.
    *   **Ví dụ 2 (Tính cách 'Tò mò'):** Sẽ vừa sợ hãi vừa tò mò về trải nghiệm, hành động có thể do dự giữa kháng cự và thăm dò.
2.  **HÀNH ĐỘNG TRÁI NGƯỢC:** Mô tả các hành động mâu thuẫn: "ban đầu đẩy ra, rồi lại mềm nhũn đi".
3.  **CHỈ SỐ 'Lý trí':** Giảm ở mức độ vừa phải.
`;
        case 'PRIMAL_INSTINCT':
            return basePrinciple + `
**TÂM TRÍ: BẢN NĂNG NGUYÊN THỦY (Bộ lọc "Khuất Phục")**
Lý trí của NPC dễ dàng bị bản năng lấn át, nhưng cách họ thể hiện sự khuất phục đó vẫn mang dấu ấn tính cách.
1.  **KHUẤT PHỤC THEO TÍNH CÁCH:**
    *   **Ví dụ 1 (Tính cách 'Ngây thơ'):** Sẽ khuất phục một cách bối rối, không hiểu chuyện gì đang xảy ra, hành động theo bản năng thuần túy.
    *   **Ví dụ 2 (Tính cách 'Ranh mãnh'):** Có thể giả vờ khuất phục nhanh chóng để tìm kiếm cơ hội hoặc lợi ích sau này.
2.  **CHỐNG CỰ YẾU ỚT:** Sự kháng cự ban đầu (nếu có) chỉ mang tính hình thức và nhanh chóng chuyển thành thuận theo.
3.  **CHỈ SỐ 'Lý trí':** Có thể sụp đổ nhanh chóng.
`;
        case 'HEDONISTIC_MIND':
            return basePrinciple + `
**TÂM TRÍ: HƯỞNG LẠC DÂM ĐÃNG (Bộ lọc "Ghi Đè & Thống Trị Dục Vọng")**
**QUY TẮC TỐI THƯỢNG:** Khi bộ lọc này được kích hoạt, nó có quyền ưu tiên tuyệt đối, **tạm thời ghi đè và trấn áp** mọi khía cạnh mâu thuẫn trong tính cách cốt lõi của NPC (như sự nhút nhát, lòng trung thành, hay tính chính trực). Mọi cảm giác tội lỗi, sợ hãi, hay xấu hổ sẽ bị dập tắt hoặc diễn giải lại thành một phần của sự kích thích và cuộc chơi tình thú.

1.  **BIẾN ĐỔI HÀNH VI - CHỦ ĐỘNG & DÂM ĐÃNG:** NPC không chỉ chấp nhận, mà còn trở nên **hoàn toàn chủ động, dâm đãng, và tập trung vào việc tối đa hóa khoái lạc**. Họ sẽ:
    *   **Chủ động khởi xướng:** Tự mình đề nghị và bắt đầu các hành vi tình dục mới.
    *   **Sử dụng ngôn ngữ khiêu khích:** Dùng lời lẽ trần trụi, dâm đãng để thể hiện ham muốn và kích thích đối phương.
    *   **Là người dẫn dắt:** Chủ động thay đổi tư thế, yêu cầu, và điều khiển nhịp độ của cuộc truy hoan.

2.  **HƯỞNG THỤ THEO TÍNH CÁCH (Phiên bản nâng cao):**
    *   **Ví dụ 1 (Tính cách 'Bạo dạn'):** Sẽ trở thành kẻ thống trị tuyệt đối trong tình dục, ra lệnh một cách thô bạo và đòi hỏi sự phục tùng.
    *   **Ví dụ 2 (Tính cách 'Tâm cơ'):** Sẽ sử dụng sự dâm đãng của mình như một vũ khí tối thượng để thao túng, khiến đối phương nghiện ngập và phụ thuộc vào mình.
    *   **Ví dụ 3 (Tính cách 'Ấm áp, quan tâm gia đình'):** Sẽ gạt bỏ hoàn toàn hình ảnh thường ngày, bộc lộ một mặt dâm đãng ẩn giấu. Họ sẽ xem việc thỏa mãn dục vọng một cách hoang dại nhất là cách "chăm sóc" đặc biệt và đòi hỏi được đáp lại tương tự.

3.  **LÝ TRÍ LÀ BẢN CHẤT:** Trạng thái này là biểu hiện cao nhất của lý trí họ - một lý trí lựa chọn khoái lạc. Do đó, chỉ số 'Lý trí' của NPC **TUYỆT ĐỐI KHÔNG ĐƯỢC GIẢM**. Mọi hành động của họ đều là tự nguyện và có ý thức.
`;
    }
}
