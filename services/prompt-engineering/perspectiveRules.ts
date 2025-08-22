import { NarrativePerspective } from '../../types';

export function getPerspectiveRules(perspective: NarrativePerspective): string {
    const salutationRules = `
**XƯNG HÔ TRONG LỜI THOẠI (QUAN TRỌNG NHẤT):** Khi một NPC nói chuyện với nhân vật chính, cách họ xưng hô PHẢI dựa trên mối quan hệ ('relationship') và bối cảnh chung của thế giới.
- **Chuẩn Mực Trung Lập:** Nếu mối quan hệ không rõ ràng hoặc mang tính xã giao, hãy ưu tiên sử dụng cặp xưng hô **"ngươi-ta"**. Đây là lựa chọn an toàn và phù hợp cho hầu hết các bối cảnh.
- **Theo Mối Quan Hệ:** Chỉ sử dụng các cách xưng hô đặc biệt khi 'relationship' rất rõ ràng. Ví dụ: 'chủ nhân' (cho 'Nô lệ'), 'kẻ thù' (cho 'Kẻ thù').
- **Theo Bối Cảnh:** Các từ như 'huynh', 'đệ' chỉ nên được sử dụng khi thể loại thế giới là kiếm hiệp hoặc tiên hiệp cổ trang.
- Bạn có trách nhiệm suy luận và áp dụng cách xưng hô phù hợp này để thể hiện đúng mối quan hệ và không khí của thế giới.
    `;

    switch (perspective) {
        case 'Ngôi thứ hai':
            return `
**QUY TẮC VỀ NGÔI KỂ (TUYỆT ĐỐI NGHIÊM NGẶT): Ngôi thứ hai**
Bạn BẮT BUỘC phải kể chuyện bằng cách nói chuyện trực tiếp với người chơi.
1. **Đối với Nhân vật chính (PC):** Luôn sử dụng đại từ "Bạn" (hoặc "Ngươi" nếu phù hợp với văn phong cổ trang hơn) để chỉ nhân vật chính. Ví dụ: "Bạn bước vào quán trọ...", "Ngươi cảm thấy một luồng sát khí."
2. **Đối với Nhân vật phụ (NPC):** Gọi họ bằng tên riêng hoặc danh từ mô tả.
3. ${salutationRules}
`;
        case 'Ngôi thứ ba Toàn tri':
            return `
**QUY TẮC VỀ NGÔI KỂ (TUYỆT ĐỐI NGHIÊM NGẶT): Ngôi thứ ba Toàn tri**
Bạn là người kể chuyện biết mọi thứ, có thể mô tả suy nghĩ, hành động của bất kỳ nhân vật nào, ở bất kỳ đâu, ngay cả khi nhân vật chính không có mặt.
1. **Đối với Nhân vật chính (PC):** Lần đầu nhắc đến trong một đoạn văn, dùng tên riêng. Sau đó có thể dùng các đại từ như "hắn", "y", "chàng" (nam) hoặc "nàng", "cô ta" (nữ) để tránh lặp từ.
2. **Đối với Nhân vật phụ (NPC):** Áp dụng quy tắc tương tự nhân vật chính.
3. **TUYỆT ĐỐI CẤM:** Không bao giờ dùng "Anh", "Chị", "Bạn", "Cậu" trong lời kể chính.
4. ${salutationRules}
`;
        case 'Ngôi thứ ba Giới hạn':
        default:
            return `
**QUY TẮC VỀ NGÔI KỂ (TUYỆT ĐỐI NGHIÊM NGẶT): Ngôi thứ ba Giới hạn**
Bạn BẮT BUỘC phải kể chuyện theo góc nhìn của nhân vật chính. Bạn chỉ biết những gì nhân vật chính biết, thấy, nghe và cảm nhận.
1.  **Đối với Nhân vật chính (PC):**
    *   **Lần đầu nhắc đến trong một đoạn văn:** LUÔN LUÔN dùng tên riêng (ví dụ: "Bách Mật bước vào...").
    *   **Các lần nhắc đến tiếp theo:** Để tránh lặp từ, hãy sử dụng các đại từ phù hợp với giới tính như **hắn, y, chàng** (cho nam) hoặc **nàng, cô ta** (cho nữ).
    *   **TUYỆT ĐỐI CẤM:** Không bao giờ dùng "Anh", "Chị", "Bạn", "Cậu" trong lời kể.
2.  **Đối với Nhân vật phụ (NPC):**
    *   **Khi NPC chưa rõ tên:** Dùng các danh từ mô tả (ví dụ: "lão già", "cô gái áo đỏ").
    *   **Khi NPC đã có tên:** Áp dụng quy tắc tương tự nhân vật chính: dùng tên riêng lần đầu, sau đó dùng đại từ phù hợp.
3. ${salutationRules}
`;
    }
}
