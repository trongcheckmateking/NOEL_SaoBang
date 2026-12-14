# NOEL_SaoBang

Mở `Noel-Sao-Bang.html` bằng Chrome hoặc Safari để xem ngoại tuyến. Chạm vào màn hình để bật nhạc. Khi ngôi sao lên đỉnh, vuốt ngang để xoay cây.

## Sửa hiệu ứng trong VS Code

Mở thư mục gốc của repo `NOEL_SaoBang`, đọc `src/main.js` rồi đến `src/config.js`. Mã chính dùng các lớp JavaScript. Mỗi cảnh nhận cùng một đối tượng vẽ WebGL và một bộ họa tiết.

| Muốn chỉnh | Nơi sửa |
| --- | --- |
| Mốc chuyển cảnh, số hạt, quỹ đạo | `src/config.js` |
| Bông tuyết và các mặt pha lê | `src/scenes/IceGeometry.js` |
| Camera bay và thiên hà | `src/scenes/SpaceScene.js` |
| Ngôi sao, đường xoắn và đuôi sáng | `src/scenes/StarPath.js` và `StarTrail.js` |
| Tán cây, đèn, chuông và quả châu | `src/scenes/ChristmasTree.js` |
| Mặt hồ, sao băng và tuyết rơi | `src/scenes/LakeScene.js` |
| Độ sáng, phản chiếu và màu hạt trên GPU | `src/shaders/` |
| Tạo hình, nạp dữ liệu và vẽ theo nhóm | `src/graphics/` |
| Vòng lặp, chất lượng hình, âm thanh và cử chỉ | `src/player/` |
| Vị trí và kiểu nút điều khiển | `index.html` và `style.css` |

Để tập sửa, mở `src/config.js` và đổi `Timing.ornamentsStart` từ `16.65` thành `17.5`. Chuông và quả châu sẽ xuất hiện muộn hơn 0,85 giây. Các cặp trong `Tracks` có dạng `[giây, giá trị]`. Giữ thứ tự thời gian tăng dần khi thêm mốc.

## Chạy và đóng gói

- **Xem khi đang sửa** — mở `index.html` qua Live Server trong VS Code. Có thể chạy `python -m http.server 8000` trong thư mục dự án rồi mở [localhost](http://localhost:8000/). Trình duyệt cần máy chủ cục bộ để nạp các module rời.
- **Tạo bản gửi bạn bè** — dùng Node.js 18 trở lên, chạy hai lệnh dưới đây trong thư mục dự án. Không cần cài thêm gói.

```sh
node --test
node build.mjs
```

Lệnh đầu kiểm tra logic chuyển cảnh, quỹ đạo, xoay cây và tự điều chỉnh độ phân giải. Lệnh sau tạo lại `Noel-Sao-Bang.html` có sẵn CSS, JavaScript, ảnh và nhạc. Mỗi lần đóng gói sẽ ghi đè tệp này. Hãy sửa các tệp nguồn để giữ thay đổi.

Khi thêm module, dùng dạng `import { TenLop } from "./TenLop.js";` trên một dòng và khai báo `export class TenLop`. Trình đóng gói nhỏ đi theo các đường dẫn tương đối từ `src/main.js` và ghép chúng theo thứ tự phụ thuộc. Giữ tên cấp cao nhất khác nhau giữa các module.

## Theo dõi một khung hình

1. `AnimationPlayer.tick()` tính thời gian và góc xoay. `draw()` chọn cảnh dựa trên `Timing.lakeStart`.
2. `SpaceScene` dựng pha lê và thiên hà. Đến giây 7,455, `LakeScene` tiếp quản.
3. `ChristmasTree` và `StarTrail` dùng chung `StarPath` để vệt sáng bám theo đường sao bay.
4. `Renderer` vẽ cây và sao vào một lớp ảnh riêng rồi dùng lớp ấy để tạo bóng trên hồ.
5. `SpriteBatch.flush()` gửi các hình nhỏ theo nhóm để giảm số lần gọi WebGL.

Phím **R** phát lại, **M** hoặc **Space** bật tắt nhạc, **F** chuyển toàn màn hình. Hai phím mũi tên trái và phải xoay cây sau giây 15,85.

Ảnh nền hồ và âm thanh lấy từ [clip tham chiếu của 一叶子秋](https://www.douyin.com/video/7718711942433864930). Đổi ảnh hoặc nhạc bằng cách thay tệp tương ứng trong `assets/`, giữ nguyên tên và định dạng rồi đóng gói lại.
