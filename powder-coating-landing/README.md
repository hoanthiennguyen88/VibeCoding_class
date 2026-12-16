# HTCT – Landing page dây chuyền sơn tĩnh điện tự động

Landing page song ngữ (Việt – Anh) cho **HT Coating Tech (HTCT)**, đơn vị thương mại và triển khai dây chuyền sơn tĩnh điện của nhà sản xuất ZHYAO, nhắm tới khách hàng nhà máy tại Việt Nam và Ấn Độ.

Viết bằng **HTML, CSS và JavaScript thuần**, không dùng framework hay công cụ build.

## Cách xem

- **Nhanh nhất:** mở `index.html` (tiếng Việt) hoặc `en.html` (tiếng Anh) bằng trình duyệt.
- **Đầy đủ tính năng** (nhúng video YouTube): chạy một web server tĩnh trong thư mục này, ví dụ `python -m http.server 8000`, rồi mở http://localhost:8000.
- Cần kết nối Internet để tải font chữ (Google Fonts).

## Cấu trúc

```
index.html, en.html              Trang chủ tiếng Việt / tiếng Anh
kien-thuc/, knowledge/           Bài viết chuyên môn (Việt / Anh)
css/style.css                    Giao diện, responsive, hiệu ứng
js/main.js                       Hiệu ứng cuộn, chữ chạy, form 3 bước, slider, video, bản tin
js/crm.js                        Ghi nhận nguồn truy cập (UTM…) và gửi lead vào Zoho CRM
images/                          Ảnh thiết bị (ZHYAO), ảnh minh hoạ ngành (xem CREDITS.txt)
logo.svg, favicon.svg, og-image.jpg
robots.txt, sitemap.xml, llms.txt   SEO và tối ưu cho công cụ tìm kiếm AI (GEO)
```

## Tính năng chính

- **Giao diện:** chữ trên ảnh, ảnh nền parallax, chữ chạy ngang theo tốc độ cuộn, đoạn văn sáng dần từng từ, tiêu đề hiện từng chữ, bộ đếm số, hạt bụi bột tĩnh điện bằng canvas, sơ đồ băng tải chuyển động (SVG).
- **Nội dung:** giải pháp, quy trình 8 công đoạn, cam kết, đối tác sản xuất ZHYAO (kèm video), cấu hình đề xuất theo ngành, hỏi đáp.
- **Form yêu cầu báo giá 3 bước** theo bảng Requirement List của ZHYAO; form đăng ký bản tin có phân nhóm khách (quốc gia, ngành, vai trò, kế hoạch đầu tư) và ô đồng ý nhận email.
- **Kết nối CRM:** khi chạy trên tên miền htct.vn, lead được gửi vào Zoho CRM (Web-to-Lead) kèm ngữ cảnh truy cập; ở nơi khác, form hiện bản tóm tắt để gửi qua email.
- **SEO / GEO:** dữ liệu cấu trúc schema.org (LocalBusiness, FAQPage, Service, VideoObject, Article), hreflang Việt – Anh, sitemap, robots.txt cho phép bot AI, llms.txt.
- **Khả năng truy cập:** hỗ trợ bàn phím, nhãn ARIA, tôn trọng chế độ giảm chuyển động (`prefers-reduced-motion`).

## Ghi chú

- Ảnh thiết bị thuộc ZHYAO, được sử dụng với sự cho phép; ảnh minh hoạ khác từ Unsplash/Pexels (giấy phép miễn phí). Chi tiết trong `images/solutions/CREDITS.txt`.
- Phần "Cấu hình đề xuất theo ngành" là cấu hình tham khảo, không phải dự án đã thực hiện.
