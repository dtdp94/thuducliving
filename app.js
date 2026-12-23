import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getFirestore, collection, addDoc, getDocs, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

// Cấu hình Tailwind & CSS giao diện dịu nhẹ
if (window.tailwind) {
    window.tailwind.config = {
        theme: {
            extend: {
                fontFamily: { sans: ['"Be Vietnam Pro"', 'sans-serif'], serif: ['"Playfair Display"', 'serif'] },
                colors: { brand: { cream: '#F9F8F6', dark: '#14261C', green: '#1E3A2F', accent: '#D97736', light: '#EAE6DF' } }
            }
        }
    };
}

const styleEl = document.createElement('style');
styleEl.textContent = `
    body { background-color: #F9F8F6; color: #14261C; scroll-behavior: smooth; }
    .glass-nav { background: rgba(249, 248, 246, 0.88); backdrop-filter: blur(12px); }
    .card-hover { transition: all 0.4s cubic-bezier(0.16, 1, 0.3, 1); }
    .card-hover:hover { transform: translateY(-6px); box-shadow: 0 20px 40px -15px rgba(20, 38, 28, 0.12); }
    .filter-btn.active { background-color: #14261C; color: #F9F8F6; border-color: #14261C; }
`;
document.head.appendChild(styleEl);

// Dựng toàn bộ khung giao diện từ app.js
document.getElementById('app').innerHTML = `
    <!-- Navbar -->
    <nav class="fixed w-full top-0 z-40 glass-nav border-b border-brand-dark/10">
        <div class="max-w-6xl mx-auto px-4 sm:px-6 h-20 flex items-center justify-between gap-2">
            <a href="#" class="flex items-center gap-2.5 shrink-0">
                <div class="w-9 h-9 rounded-xl bg-brand-dark text-brand-cream flex items-center justify-center font-serif font-bold text-xl">T</div>
                <div>
                    <span class="font-serif font-bold text-lg sm:text-xl tracking-tight block leading-none">Thủ Đức Living</span>
                    <span class="text-[10px] sm:text-[11px] uppercase tracking-widest text-brand-dark/60 font-medium">Curated Apartments</span>
                </div>
            </a>
            <div class="flex items-center gap-2 sm:gap-3">
                <button id="open-saved-modal" class="flex items-center gap-1.5 text-sm font-medium px-3 py-2 rounded-full border border-brand-dark/20 hover:bg-brand-light transition cursor-pointer">
                    <i data-lucide="heart" class="w-4 h-4 text-brand-accent"></i>
                    <span class="hidden md:inline">Đã lưu</span>
                    <span id="saved-count-badge" class="text-xs font-bold bg-brand-dark text-brand-cream px-1.5 rounded-full">0</span>
                </button>
                <button type="button" class="open-call-popup hidden lg:flex items-center gap-2 text-sm font-medium px-4 py-2 rounded-full border border-brand-dark/20 hover:bg-brand-dark hover:text-white transition cursor-pointer">
                    <i data-lucide="phone" class="w-4 h-4"></i><span>0867 065 994</span>
                </button>
                <button type="button" class="open-zalo-popup flex items-center gap-2 text-xs sm:text-sm font-medium px-4 py-2.5 rounded-full bg-brand-accent text-white hover:bg-brand-accent/90 transition shadow-sm cursor-pointer">
                    <i data-lucide="message-circle" class="w-4 h-4"></i><span>Tư vấn Zalo</span>
                </button>
            </div>
        </div>
    </nav>

    <!-- Hero -->
    <header class="pt-32 pb-12 px-4 sm:px-6 max-w-6xl mx-auto w-full">
        <div class="max-w-3xl">
            <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-light text-brand-dark text-xs font-semibold uppercase tracking-wider mb-6">
                <span class="w-2 h-2 rounded-full bg-brand-accent animate-pulse"></span>
                Giỏ hàng căn hộ cập nhật trực tiếp • TP. Thủ Đức
            </div>
            <h1 class="font-serif text-4xl sm:text-6xl font-bold leading-[1.15] text-brand-dark mb-6">
                Tìm căn hộ sống <br class="hidden sm:block"><span class="italic font-normal text-brand-accent">đúng gu</span> tại Thủ Đức.
            </h1>
            <p class="text-brand-dark/70 text-base sm:text-lg max-w-2xl leading-relaxed">
                Tuyển chọn các căn hộ dịch vụ, studio và chung cư tại Thảo Điền, An Phú, Masteri, Lakeview... Video & hình ảnh thực tế, có sẵn công cụ tính thử tổng chi phí hàng tháng minh bạch.
            </p>
        </div>

        <div class="mt-10 pt-8 border-t border-brand-dark/10 space-y-5">
            <div class="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
                <div class="relative flex-1 max-w-md">
                    <i data-lucide="search" class="w-4 h-4 text-brand-dark/40 absolute left-4 top-1/2 -translate-y-1/2"></i>
                    <input type="text" id="search-input" placeholder="Tìm tên tòa nhà, dự án, khu vực..." class="w-full pl-11 pr-4 py-2.5 rounded-full bg-white border border-brand-dark/15 text-sm focus:outline-none focus:border-brand-dark">
                </div>
                <label class="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white border border-brand-dark/15 text-sm font-medium text-brand-dark cursor-pointer select-none self-start sm:self-auto">
                    <input type="checkbox" id="available-only-checkbox" class="rounded accent-brand-dark w-4 h-4 cursor-pointer">
                    <span>Chỉ hiện căn còn trống</span>
                </label>
            </div>

            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <span class="text-sm font-semibold uppercase tracking-wider text-brand-dark/60 flex items-center gap-2">
                    <i data-lucide="sliders-horizontal" class="w-4 h-4"></i> Lọc theo mức giá:
                </span>
                <div class="flex flex-wrap gap-2.5" id="filter-container">
                    <button data-filter="all" class="filter-btn active px-5 py-2.5 rounded-full text-sm font-medium border border-brand-dark/20 transition cursor-pointer">Tất cả căn hộ</button>
                    <button data-filter="under5" class="filter-btn px-5 py-2.5 rounded-full text-sm font-medium border border-brand-dark/20 hover:border-brand-dark transition cursor-pointer">Dưới 5 triệu</button>
                    <button data-filter="5to10" class="filter-btn px-5 py-2.5 rounded-full text-sm font-medium border border-brand-dark/20 hover:border-brand-dark transition cursor-pointer">Từ 5 - 10 triệu</button>
                    <button data-filter="over10" class="filter-btn px-5 py-2.5 rounded-full text-sm font-medium border border-brand-dark/20 hover:border-brand-dark transition cursor-pointer">Trên 10 triệu</button>
                </div>
            </div>
        </div>
    </header>

    <!-- Danh sách Căn hộ -->
    <main class="max-w-6xl mx-auto px-4 sm:px-6 pb-24 flex-1 w-full">
        <div id="loading-state" class="text-center py-20">
            <div class="inline-block w-8 h-8 border-4 border-brand-dark/20 border-t-brand-dark rounded-full animate-spin mb-3"></div>
            <p class="text-sm text-brand-dark/60">Đang tải danh sách căn hộ...</p>
        </div>
        <div id="empty-state" class="hidden text-center py-16 px-4 bg-white rounded-3xl border border-brand-dark/10">
            <h3 class="font-serif text-xl font-bold text-brand-dark">Chưa có căn hộ trống ở mức giá này</h3>
            <p class="text-sm text-brand-dark/60 mt-1">Anh/chị vui lòng chọn mức giá khác hoặc nhắn Zalo để em gửi thêm căn mới về nhé.</p>
        </div>
        <div id="property-grid" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"></div>
    </main>

    <!-- Footer -->
    <footer class="border-t border-brand-dark/10 bg-brand-light/50 py-10 px-4 sm:px-6 mt-auto">
        <div class="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-brand-dark/60">
            <div><span class="font-serif font-bold text-brand-dark text-base">Thủ Đức Living</span> — Cho thuê căn hộ cao cấp TP. Thủ Đức.</div>
            <div>© 2026 All rights reserved.</div>
        </div>
    </footer>

    <!-- Modal Chi Tiết -->
    <div id="detail-modal" class="fixed inset-0 z-50 hidden bg-brand-dark/60 backdrop-blur-sm flex items-center justify-center p-4">
        <div id="detail-modal-scroll" class="bg-brand-cream rounded-3xl max-w-4xl w-full max-h-[92vh] overflow-y-auto shadow-2xl border border-brand-dark/10 relative">
            <div class="sticky top-0 z-30 flex justify-end p-4 pointer-events-none h-0 overflow-visible">
                <button id="close-detail-modal" class="pointer-events-auto w-10 h-10 rounded-full bg-white/95 text-brand-dark flex items-center justify-center shadow-lg border border-brand-dark/10 hover:bg-brand-dark hover:text-white transition cursor-pointer" title="Đóng (ESC)">
                    <i data-lucide="x" class="w-5 h-5"></i>
                </button>
            </div>

            <div class="bg-black">
                <div id="modal-video-wrapper" class="hidden w-full bg-black"><video id="modal-video" controls playsinline class="w-full max-h-96 mx-auto"></video></div>
                
                <!-- Khung ảnh chính có nút mũi tên trái/phải, vuốt cảm ứng & bộ đếm -->
                <div id="modal-img-wrapper" class="relative select-none overflow-hidden group bg-black/95 flex items-center justify-center min-h-[260px] sm:min-h-[380px]">
                    <img id="modal-img" src="" alt="" class="w-full max-h-[65vh] object-contain transition-opacity duration-200">
                    
                    <button type="button" id="modal-prev-img" class="hidden absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-brand-dark shadow-md flex items-center justify-center transition cursor-pointer" title="Ảnh trước (←)">
                        <i data-lucide="chevron-left" class="w-5 h-5"></i>
                    </button>
                    <button type="button" id="modal-next-img" class="hidden absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-brand-dark shadow-md flex items-center justify-center transition cursor-pointer" title="Ảnh tiếp (→)">
                        <i data-lucide="chevron-right" class="w-5 h-5"></i>
                    </button>
                    <div id="modal-img-counter" class="hidden absolute bottom-3 right-3 px-2.5 py-1 rounded-full bg-black/65 backdrop-blur-sm text-white text-xs font-semibold">1 / 1</div>
                </div>

                <div id="modal-thumbs" class="hidden flex gap-2 p-3 bg-white border-b border-brand-dark/10 overflow-x-auto"></div>
            </div>

            <div class="p-6 sm:p-8">
                <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div class="flex flex-wrap items-center gap-2">
                        <span id="modal-location" class="text-xs font-semibold uppercase tracking-wider px-3 py-1 rounded-full bg-brand-light text-brand-dark"></span>
                        <span id="modal-project-badge" class="hidden text-xs font-semibold px-3 py-1 rounded-full bg-brand-dark text-brand-cream"></span>
                    </div>
                    <span id="modal-price" class="font-serif text-2xl font-bold text-brand-accent"></span>
                </div>
                <h2 id="modal-title" class="font-serif text-2xl sm:text-3xl font-bold text-brand-dark mb-4"></h2>
                <div id="modal-specs-grid" class="grid grid-cols-2 sm:grid-cols-3 gap-3 py-4 border-y border-brand-dark/10 mb-6 text-xs sm:text-sm"></div>
                <div class="mb-6">
                    <h4 class="text-xs uppercase tracking-wider font-bold text-brand-dark/60 mb-2">Mô tả chi tiết</h4>
                    <p id="modal-desc" class="text-brand-dark/80 text-sm sm:text-base leading-relaxed whitespace-pre-line"></p>
                </div>

                <!-- TÍNH THỬ GIÁ PHÒNG HÀNG THÁNG -->
                <div id="cost-calculator-box" class="mb-6 p-5 sm:p-6 rounded-2xl bg-white border-2 border-brand-accent/40 shadow-sm">
                    <div class="flex flex-wrap items-center justify-between gap-2 mb-4">
                        <h4 class="text-sm uppercase tracking-wider font-bold text-brand-dark flex items-center gap-2">
                            <span class="w-7 h-7 rounded-lg bg-brand-accent/15 text-brand-accent flex items-center justify-center"><i data-lucide="calculator" class="w-4 h-4"></i></span>
                            Tính thử tổng chi phí phòng / tháng
                        </h4>
                        <span class="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-brand-light text-brand-dark/70">Miễn phí quản lý</span>
                    </div>

                    <div class="grid grid-cols-3 gap-3 text-xs mb-4">
                        <div>
                            <label class="block text-brand-dark/70 font-medium mb-1">Số kWh điện/tháng</label>
                            <input type="number" id="calc-elec" value="100" min="0" class="w-full px-3 py-2 rounded-xl border border-brand-dark/20 font-medium focus:outline-none focus:border-brand-dark">
                        </div>
                        <div>
                            <label class="block text-brand-dark/70 font-medium mb-1">Số người ở</label>
                            <input type="number" id="calc-people" value="2" min="1" class="w-full px-3 py-2 rounded-xl border border-brand-dark/20 font-medium focus:outline-none focus:border-brand-dark">
                        </div>
                        <div>
                            <label class="block text-brand-dark/70 font-medium mb-1">Số xe máy gửi</label>
                            <input type="number" id="calc-bikes" value="1" min="0" class="w-full px-3 py-2 rounded-xl border border-brand-dark/20 font-medium focus:outline-none focus:border-brand-dark">
                        </div>
                    </div>

                    <div class="bg-brand-cream/80 rounded-xl p-3.5 space-y-1.5 text-xs border border-brand-dark/10">
                        <div class="flex justify-between text-brand-dark/80">
                            <span>• Tiền thuê căn hộ cố định:</span>
                            <span id="breakdown-rent" class="font-semibold">0 đ</span>
                        </div>
                        <div class="flex justify-between text-brand-dark/80">
                            <span>• Tiền điện (3.800đ / kWh):</span>
                            <span id="breakdown-elec" class="font-semibold">0 đ</span>
                        </div>
                        <div class="flex justify-between text-brand-dark/80">
                            <span>• Tiền nước (150k / người):</span>
                            <span id="breakdown-water" class="font-semibold">0 đ</span>
                        </div>
                        <div class="flex justify-between text-brand-dark/80">
                            <span>• Phí Wifi & Rác (150k / người):</span>
                            <span id="breakdown-wifi" class="font-semibold">0 đ</span>
                        </div>
                        <div class="flex justify-between text-brand-dark/80">
                            <span>• Phí giữ xe máy (100k / xe):</span>
                            <span id="breakdown-bike" class="font-semibold">0 đ</span>
                        </div>
                        <div class="flex items-center justify-between pt-2.5 mt-2 border-t border-brand-dark/15 text-sm">
                            <span class="font-bold text-brand-dark">Tổng chi phí dự kiến / tháng:</span>
                            <strong id="calc-total-display" class="font-serif text-xl text-brand-accent">0 đ</strong>
                        </div>
                    </div>
                </div>

                <!-- KHÁCH ĐỂ LẠI SĐT ĐỂ NHÂN VIÊN TƯ VẤN -->
                <div class="mb-6 p-5 rounded-2xl bg-brand-light/70 border border-brand-dark/15">
                    <h4 class="text-xs uppercase tracking-wider font-bold text-brand-dark mb-1 flex items-center gap-1.5">
                        <i data-lucide="phone-forwarded" class="w-4 h-4 text-brand-accent"></i> Quan tâm căn này? Để lại SĐT để chuyên viên tư vấn ngay
                    </h4>
                    <p class="text-xs text-brand-dark/65 mb-3">Nhân viên Thủ Đức Living sẽ liên hệ tư vấn chi tiết & gửi thêm căn tương tự trong ít phút.</p>
                    
                    <form id="lead-capture-form" class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <input type="text" id="lead-name" required placeholder="Tên anh/chị *" class="px-3.5 py-2.5 rounded-xl bg-white border border-brand-dark/15 text-xs focus:outline-none focus:border-brand-dark">
                        <input type="tel" id="lead-phone" required placeholder="Số điện thoại (Zalo) *" class="px-3.5 py-2.5 rounded-xl bg-white border border-brand-dark/15 text-xs focus:outline-none focus:border-brand-dark">
                        <button type="submit" id="btn-submit-lead" class="px-4 py-2.5 rounded-xl bg-brand-dark hover:bg-brand-green text-white text-xs font-bold transition cursor-pointer shadow-sm">
                            Nhận tư vấn ngay
                        </button>
                    </form>
                    <div id="lead-success-msg" class="hidden mt-3 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center gap-2">
                        <i data-lucide="check-circle" class="w-4 h-4 text-emerald-600 shrink-0"></i>
                        <span>Đã gửi thông tin thành công! Chuyên viên sẽ gọi hoặc nhắn Zalo cho anh/chị ngay ạ.</span>
                    </div>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <a id="modal-map-btn" href="#" target="_blank" class="flex items-center justify-center gap-2 py-3.5 px-4 rounded-2xl border border-brand-dark/25 text-brand-dark text-sm font-semibold hover:bg-brand-light transition">
                        <i data-lucide="map-pin" class="w-4 h-4 text-brand-accent"></i> Xem bản đồ
                    </a>
                    <button type="button" class="open-call-popup flex items-center justify-center gap-2 py-3.5 px-4 rounded-2xl border-2 border-brand-dark text-brand-dark text-sm font-semibold hover:bg-brand-dark hover:text-white transition cursor-pointer">
                        <i data-lucide="phone-call" class="w-4 h-4"></i> Gọi ngay
                    </button>
                    <button type="button" class="open-zalo-popup flex items-center justify-center gap-2 py-3.5 px-4 rounded-2xl bg-brand-accent text-white text-sm font-semibold hover:bg-brand-accent/90 transition shadow-md cursor-pointer">
                        <i data-lucide="message-circle" class="w-4 h-4"></i> Nhắn Zalo
                    </button>
                </div>
            </div>
        </div>
    </div>

    <!-- Modal Thông Báo Số Điện Thoại Gọi Ngay -->
    <div id="call-modal" class="fixed inset-0 z-[60] hidden bg-brand-dark/60 backdrop-blur-sm flex items-center justify-center p-4">
        <div class="bg-brand-cream rounded-3xl max-w-sm w-full p-7 shadow-2xl border border-brand-dark/10 text-center relative">
            <button id="close-call-modal" class="absolute top-4 right-4 w-9 h-9 rounded-full bg-white text-brand-dark/60 hover:text-brand-dark flex items-center justify-center shadow-sm cursor-pointer">
                <i data-lucide="x" class="w-4 h-4"></i>
            </button>
            <div class="w-14 h-14 rounded-2xl bg-brand-dark text-brand-cream flex items-center justify-center mx-auto mb-4 shadow">
                <i data-lucide="phone-call" class="w-7 h-7 text-brand-accent"></i>
            </div>
            <span class="text-[11px] uppercase tracking-widest text-brand-dark/60 font-bold">Hotline tư vấn & xem phòng</span>
            <h3 class="font-serif text-3xl font-bold text-brand-dark mt-1 mb-2 tracking-tight">0867 065 994</h3>
            <p class="text-xs text-brand-dark/70 mb-5">Anh/chị có thể bấm sao chép số bên dưới hoặc gọi trực tiếp để được hỗ trợ xem phòng nhanh nhất ạ.</p>
            
            <div class="space-y-2.5">
                <button type="button" id="copy-phone-btn" class="w-full py-3 px-4 rounded-2xl bg-brand-dark hover:bg-brand-green text-white text-sm font-semibold flex items-center justify-center gap-2 transition cursor-pointer">
                    <i data-lucide="copy" class="w-4 h-4"></i>
                    <span id="copy-phone-text">Sao chép số điện thoại</span>
                </button>
                <a href="tel:0867065994" class="w-full py-3 px-4 rounded-2xl border border-brand-dark/25 hover:bg-brand-light text-brand-dark text-sm font-semibold flex items-center justify-center gap-2 transition">
                    <i data-lucide="phone" class="w-4 h-4 text-brand-accent"></i>
                    <span>Gọi ngay trên điện thoại</span>
                </a>
            </div>
        </div>
    </div>

    <!-- Modal Mã QR Zalo -->
    <div id="zalo-modal" class="fixed inset-0 z-[60] hidden bg-brand-dark/60 backdrop-blur-sm flex items-center justify-center p-4">
        <div class="bg-brand-cream rounded-3xl max-w-sm w-full p-7 shadow-2xl border border-brand-dark/10 text-center relative">
            <button id="close-zalo-modal" class="absolute top-4 right-4 w-9 h-9 rounded-full bg-white text-brand-dark/60 hover:text-brand-dark flex items-center justify-center shadow-sm cursor-pointer">
                <i data-lucide="x" class="w-4 h-4"></i>
            </button>
            <div class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-accent/15 text-brand-accent text-xs font-bold uppercase tracking-wider mb-3">
                <i data-lucide="qr-code" class="w-3.5 h-3.5"></i> Kết nối Zalo 24/7
            </div>
            <h3 class="font-serif text-2xl font-bold text-brand-dark mb-1">Quét mã QR Zalo</h3>
            <p class="text-xs text-brand-dark/70 mb-4">Mở ứng dụng Zalo trên điện thoại và quét mã bên dưới để nhắn tin trực tiếp.</p>
            
            <div class="bg-white p-4 rounded-2xl border border-brand-dark/10 inline-block shadow-sm mb-3">
                <img src="https://api.qrserver.com/v1/create-qr-code/?size=220x220&color=14261C&data=https%3A%2F%2Fzalo.me%2F0867065994" alt="Mã QR Zalo 0867065994" class="w-48 h-48 mx-auto rounded-lg">
            </div>
            <div class="text-xs font-semibold text-brand-dark mb-5">Zalo SĐT: <span class="text-brand-accent font-bold">0867 065 994</span></div>

            <a href="https://zalo.me/0867065994" target="_blank" class="w-full py-3 px-4 rounded-2xl bg-brand-accent hover:bg-brand-accent/90 text-white text-sm font-semibold flex items-center justify-center gap-2 transition shadow-md">
                <i data-lucide="external-link" class="w-4 h-4"></i>
                <span>Mở ứng dụng Zalo ngay</span>
            </a>
        </div>
    </div>

    <!-- Modal Đã Lưu -->
    <div id="saved-modal" class="fixed inset-0 z-50 hidden bg-brand-dark/60 backdrop-blur-sm flex items-center justify-center p-4">
        <div class="bg-brand-cream rounded-3xl max-w-xl w-full max-h-[85vh] overflow-y-auto p-6 sm:p-8 shadow-2xl relative">
            <button id="close-saved-modal" class="absolute top-5 right-5 text-brand-dark/50 hover:text-brand-dark cursor-pointer"><i data-lucide="x" class="w-5 h-5"></i></button>
            <h3 class="font-serif text-2xl font-bold text-brand-dark mb-1">Căn hộ đã lưu</h3>
            <p class="text-sm text-brand-dark/60 mb-5">Danh sách các căn hộ anh/chị đã đánh dấu yêu thích.</p>
            <div id="saved-list-container" class="space-y-3"></div>
        </div>
    </div>
`;

const ELECTRICITY_RATE = 3800;
const HOTLINE_RAW = "0867065994";

const firebaseConfig = {
    apiKey: "AIzaSyDinDMEBkD2JmRI8Jzyo3PAAXOnUqZVkaw",
    authDomain: "thuduc-living.firebaseapp.com",
    projectId: "thuduc-living",
    storageBucket: "thuduc-living.firebasestorage.app",
    messagingSenderId: "112799633729",
    appId: "1:112799633729:web:0573b73ee86e5eead1d1c0"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

let properties = [];
let activeModalItem = null;
let currentEstimatedTotal = 0;
let currentModalImages = [];
let currentImgIndex = 0;
let savedIds = JSON.parse(localStorage.getItem('tdl_saved_ids') || '[]');
let currentFilter = 'all';
let currentSearchQuery = '';
let onlyAvailable = false;

lucide.createIcons();

const updateSavedBadge = () => {
    document.getElementById('saved-count-badge').textContent = savedIds.length;
};
updateSavedBadge();

// Điều khiển chuyển ảnh trong modal chi tiết
function updateModalImage(index) {
    if (!currentModalImages.length) return;
    currentImgIndex = (index + currentModalImages.length) % currentModalImages.length;

    const mainImg = document.getElementById('modal-img');
    mainImg.src = currentModalImages[currentImgIndex];

    const counterEl = document.getElementById('modal-img-counter');
    if (currentModalImages.length > 1) {
        counterEl.textContent = `${currentImgIndex + 1} / ${currentModalImages.length}`;
    }

    const thumbs = document.querySelectorAll('#modal-thumbs .thumb-selector');
    thumbs.forEach((img, idx) => {
        if (idx === currentImgIndex) {
            img.classList.replace('border-transparent', 'border-brand-accent');
            img.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
        } else {
            img.classList.replace('border-brand-accent', 'border-transparent');
        }
    });
}

document.getElementById('modal-prev-img').onclick = (e) => {
    e.stopPropagation();
    updateModalImage(currentImgIndex - 1);
};
document.getElementById('modal-next-img').onclick = (e) => {
    e.stopPropagation();
    updateModalImage(currentImgIndex + 1);
};

// Hỗ trợ vuốt trái/phải trên điện thoại
let touchStartX = 0;
let touchEndX = 0;
const imgWrapper = document.getElementById('modal-img-wrapper');
imgWrapper.addEventListener('touchstart', (e) => {
    touchStartX = e.changedTouches[0].screenX;
}, { passive: true });
imgWrapper.addEventListener('touchend', (e) => {
    if (currentModalImages.length <= 1) return;
    touchEndX = e.changedTouches[0].screenX;
    const diff = touchStartX - touchEndX;
    if (Math.abs(diff) > 40) {
        if (diff > 0) updateModalImage(currentImgIndex + 1); // Vuốt trái -> ảnh sau
        else updateModalImage(currentImgIndex - 1);          // Vuốt phải -> ảnh trước
    }
}, { passive: true });

// Popup Gọi Ngay & QR Zalo
const callModal = document.getElementById('call-modal');
const zaloModal = document.getElementById('zalo-modal');

document.querySelectorAll('.open-call-popup').forEach(btn => {
    btn.onclick = () => {
        document.getElementById('copy-phone-text').textContent = "Sao chép số điện thoại";
        callModal.classList.remove('hidden');
    };
});
document.getElementById('close-call-modal').onclick = () => callModal.classList.add('hidden');
callModal.onclick = (e) => { if (e.target === e.currentTarget) callModal.classList.add('hidden'); };

document.getElementById('copy-phone-btn').onclick = async () => {
    try {
        await navigator.clipboard.writeText(HOTLINE_RAW);
        document.getElementById('copy-phone-text').textContent = "Đã sao chép: 0867 065 994 ✓";
    } catch {
        alert("Số điện thoại liên hệ: 0867 065 994");
    }
};

document.querySelectorAll('.open-zalo-popup').forEach(btn => {
    btn.onclick = () => zaloModal.classList.remove('hidden');
});
document.getElementById('close-zalo-modal').onclick = () => zaloModal.classList.add('hidden');
zaloModal.onclick = (e) => { if (e.target === e.currentTarget) zaloModal.classList.add('hidden'); };

async function loadProperties() {
    const loadingEl = document.getElementById('loading-state');
    loadingEl.classList.remove('hidden');
    try {
        const snapshot = await getDocs(collection(db, "apartments"));
        properties = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
        properties.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
    } catch (err) {
        console.error("Lỗi tải dữ liệu:", err);
    } finally {
        loadingEl.classList.add('hidden');
        renderProperties();
    }
}

function renderProperties() {
    const grid = document.getElementById('property-grid');
    const emptyState = document.getElementById('empty-state');
    grid.innerHTML = '';

    const filtered = properties.filter(item => {
        const p = parseFloat(item.price);
        if (currentFilter === 'under5' && !(p < 5)) return false;
        if (currentFilter === '5to10' && !(p >= 5 && p <= 10)) return false;
        if (currentFilter === 'over10' && !(p > 10)) return false;
        if (onlyAvailable && item.status === 'rented') return false;
        if (currentSearchQuery.trim() !== '') {
            const q = currentSearchQuery.toLowerCase();
            if (!`${item.title || ''} ${item.project || ''} ${item.location || ''} ${item.desc || ''}`.toLowerCase().includes(q)) return false;
        }
        return true;
    });

    if (filtered.length === 0) {
        emptyState.classList.remove('hidden');
        return;
    }
    emptyState.classList.add('hidden');

    filtered.forEach(item => {
        const displayType = item.bedrooms || item.type || 'Căn hộ';
        const coverImg = (item.images && item.images.length > 0) ? item.images[0] : item.image;
        const isSaved = savedIds.includes(item.id);
        const isRented = item.status === 'rented';

        const card = document.createElement('div');
        card.className = `bg-white rounded-3xl overflow-hidden border border-brand-dark/10 card-hover flex flex-col justify-between group ${isRented ? 'opacity-80' : ''}`;
        card.innerHTML = `
            <div>
                <div class="relative h-64 overflow-hidden cursor-pointer view-detail-trigger" data-id="${item.id}">
                    <img src="${coverImg}" alt="${item.title}" class="w-full h-full object-cover group-hover:scale-105 transition duration-500 ${isRented ? 'grayscale-[40%]' : ''}">
                    <div class="absolute top-4 left-4 flex flex-col gap-1.5 items-start">
                        <div class="px-3.5 py-1.5 rounded-full bg-brand-dark/85 backdrop-blur-md text-brand-cream text-sm font-bold">${item.price} triệu/tháng</div>
                        ${isRented ? `<span class="px-3 py-1 rounded-full bg-stone-700/90 text-white text-[11px] font-bold">Đã cho thuê</span>` : ''}
                    </div>
                    <div class="absolute top-4 right-4 flex flex-col gap-1.5 items-end">
                        <button type="button" class="toggle-save-btn w-9 h-9 rounded-full bg-white/90 hover:bg-white flex items-center justify-center shadow transition cursor-pointer" data-id="${item.id}">
                            <i data-lucide="heart" class="w-4 h-4 ${isSaved ? 'fill-brand-accent text-brand-accent' : 'text-brand-dark'}"></i>
                        </button>
                        ${item.video ? `<span class="px-2.5 py-1 rounded-full bg-brand-accent text-white text-[11px] font-bold flex items-center gap-1 shadow"><i data-lucide="play-circle" class="w-3.5 h-3.5"></i> Có Video</span>` : ''}
                        ${item.corner ? `<span class="px-2.5 py-1 rounded-full bg-brand-dark text-white text-[11px] font-bold">Căn góc</span>` : ''}
                    </div>
                    <div class="absolute bottom-4 left-4 px-3 py-1 rounded-full bg-white/90 backdrop-blur-md text-brand-dark text-xs font-medium flex items-center gap-1 max-w-[88%] truncate">
                        <i data-lucide="map-pin" class="w-3.5 h-3.5 text-brand-accent shrink-0"></i>
                        <span class="truncate">${item.project ? `${item.project} • ` : ''}${item.location}</span>
                    </div>
                </div>
                <div class="p-6">
                    <h3 class="font-serif text-xl font-bold text-brand-dark mb-3 line-clamp-2 cursor-pointer hover:text-brand-accent transition view-detail-trigger" data-id="${item.id}">${item.title}</h3>
                    <div class="flex flex-wrap items-center gap-4 text-xs font-medium text-brand-dark/70 pt-3 border-t border-brand-dark/10">
                        <span class="flex items-center gap-1.5"><i data-lucide="maximize-2" class="w-3.5 h-3.5 text-brand-accent"></i> ${item.area} m²</span>
                        <span class="flex items-center gap-1.5"><i data-lucide="bed-double" class="w-3.5 h-3.5 text-brand-accent"></i> ${displayType}</span>
                        ${item.furniture ? `<span class="flex items-center gap-1.5"><i data-lucide="sofa" class="w-3.5 h-3.5 text-brand-accent"></i> ${item.furniture}</span>` : ''}
                    </div>
                </div>
            </div>
            <div class="px-6 pb-6 flex items-center gap-2">
                <button class="view-detail-trigger flex-1 py-2.5 rounded-xl bg-brand-light hover:bg-brand-dark hover:text-white text-brand-dark text-sm font-semibold transition cursor-pointer" data-id="${item.id}">Xem chi tiết</button>
                <button class="open-calc-trigger px-3 py-2.5 rounded-xl bg-brand-accent/15 hover:bg-brand-accent text-brand-accent hover:text-white text-xs font-bold flex items-center gap-1.5 transition cursor-pointer" data-id="${item.id}">
                    <i data-lucide="calculator" class="w-4 h-4"></i><span>Tính giá</span>
                </button>
            </div>
        `;
        grid.appendChild(card);
    });

    lucide.createIcons();
    document.querySelectorAll('.view-detail-trigger').forEach(b => b.onclick = () => openDetailModal(b.dataset.id, false));
    document.querySelectorAll('.open-calc-trigger').forEach(b => b.onclick = () => openDetailModal(b.dataset.id, true));
    document.querySelectorAll('.toggle-save-btn').forEach(b => b.onclick = (e) => { e.stopPropagation(); toggleSaved(b.dataset.id); });
}

document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.onclick = () => {
        document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentFilter = btn.dataset.filter;
        renderProperties();
    };
});
document.getElementById('search-input').oninput = (e) => { currentSearchQuery = e.target.value; renderProperties(); };
document.getElementById('available-only-checkbox').onchange = (e) => { onlyAvailable = e.target.checked; renderProperties(); };

function toggleSaved(id) {
    savedIds = savedIds.includes(id) ? savedIds.filter(x => x !== id) : [...savedIds, id];
    localStorage.setItem('tdl_saved_ids', JSON.stringify(savedIds));
    updateSavedBadge();
    renderProperties();
}

document.getElementById('open-saved-modal').onclick = () => {
    const container = document.getElementById('saved-list-container');
    const savedItems = properties.filter(p => savedIds.includes(p.id));
    container.innerHTML = savedItems.length === 0
        ? `<p class="text-sm text-brand-dark/60 py-6 text-center">Chưa có căn hộ nào được lưu.</p>`
        : savedItems.map(item => `
            <div class="flex items-center gap-3 bg-white p-3 rounded-2xl border border-brand-dark/10">
                <img src="${(item.images && item.images[0]) || item.image || ''}" class="w-16 h-16 rounded-xl object-cover shrink-0">
                <div class="flex-1 min-w-0">
                    <h4 class="font-bold text-sm truncate">${item.title}</h4>
                    <p class="text-xs text-brand-dark/60">${item.location} • ${item.area}m²</p>
                    <span class="text-xs font-bold text-brand-accent">${item.price} triệu/tháng</span>
                </div>
                <button type="button" class="open-saved-detail px-3 py-1.5 rounded-xl bg-brand-light text-xs font-semibold cursor-pointer" data-id="${item.id}">Xem</button>
                <button type="button" class="remove-saved-item p-1.5 text-red-500 cursor-pointer" data-id="${item.id}">✕</button>
            </div>
        `).join('');
    container.querySelectorAll('.open-saved-detail').forEach(b => b.onclick = () => { document.getElementById('saved-modal').classList.add('hidden'); openDetailModal(b.dataset.id, false); });
    container.querySelectorAll('.remove-saved-item').forEach(b => b.onclick = () => { toggleSaved(b.dataset.id); document.getElementById('open-saved-modal').click(); });
    document.getElementById('saved-modal').classList.remove('hidden');
};
document.getElementById('close-saved-modal').onclick = () => document.getElementById('saved-modal').classList.add('hidden');

// Tính thử giá phòng hàng tháng
function recalculateMonthlyCost() {
    if (!activeModalItem) return;
    const rentVnd = (parseFloat(activeModalItem.price) || 0) * 1000000;
    const elecKwh = parseFloat(document.getElementById('calc-elec').value) || 0;
    const elecTotal = elecKwh * ELECTRICITY_RATE;
    const people = parseFloat(document.getElementById('calc-people').value) || 0;
    const waterTotal = people * 150000;
    const wifiTotal = people * 150000;
    const bikes = parseFloat(document.getElementById('calc-bikes').value) || 0;
    const bikeTotal = bikes * 100000;

    currentEstimatedTotal = rentVnd + elecTotal + waterTotal + wifiTotal + bikeTotal;

    document.getElementById('breakdown-rent').textContent = rentVnd.toLocaleString('vi-VN') + ' đ';
    document.getElementById('breakdown-elec').textContent = elecTotal.toLocaleString('vi-VN') + ' đ';
    document.getElementById('breakdown-water').textContent = waterTotal.toLocaleString('vi-VN') + ' đ';
    document.getElementById('breakdown-wifi').textContent = wifiTotal.toLocaleString('vi-VN') + ' đ';
    document.getElementById('breakdown-bike').textContent = bikeTotal.toLocaleString('vi-VN') + ' đ';
    document.getElementById('calc-total-display').textContent = currentEstimatedTotal.toLocaleString('vi-VN') + ' đ';
}

['calc-elec', 'calc-people', 'calc-bikes'].forEach(id => {
    document.getElementById(id).oninput = recalculateMonthlyCost;
});

// Khách để lại SĐT tư vấn
document.getElementById('lead-capture-form').onsubmit = async (e) => {
    e.preventDefault();
    const name = document.getElementById('lead-name').value.trim();
    const phone = document.getElementById('lead-phone').value.trim();
    const btn = document.getElementById('btn-submit-lead');
    if (!name || !phone) return;
    btn.disabled = true;
    btn.textContent = "Đang gửi...";
    try {
        const propTitle = activeModalItem?.title || "Khách hỏi chung";
        const propPrice = activeModalItem?.price ? `${activeModalItem.price} tr/tháng` : "";
        const estText = currentEstimatedTotal > 0 ? ` (Dự toán: ${currentEstimatedTotal.toLocaleString('vi-VN')}đ)` : "";
        await addDoc(collection(db, "leads"), {
            name, phone,
            propertyId: activeModalItem?.id || "",
            propertyTitle: `${propTitle} ${propPrice}${estText}`.trim(),
            status: "new",
            createdAt: serverTimestamp()
        });
        document.getElementById('lead-capture-form').reset();
        document.getElementById('lead-success-msg').classList.remove('hidden');
    } catch {
        alert("Có lỗi khi gửi thông tin, anh/chị vui lòng bấm Nhắn Zalo hoặc Gọi trực tiếp giúp em nhé!");
    } finally {
        btn.disabled = false;
        btn.textContent = "Nhận tư vấn ngay";
    }
};

function closeDetailModal() {
    document.getElementById('modal-video').pause();
    document.getElementById('detail-modal').classList.add('hidden');
}

function showModalWithData(item, scrollToCalc = false) {
    activeModalItem = item;
    document.getElementById('lead-success-msg').classList.add('hidden');
    const videoWrapper = document.getElementById('modal-video-wrapper');
    const videoEl = document.getElementById('modal-video');
    if (item.video && item.video.trim() !== '') {
        videoEl.src = item.video;
        videoWrapper.classList.remove('hidden');
    } else {
        videoEl.pause();
        videoEl.src = '';
        videoWrapper.classList.add('hidden');
    }

    const images = (item.images && item.images.length > 0) ? item.images : [item.image, item.image2, item.image3].filter(u => u && u.trim() !== '');
    currentModalImages = images.length > 0 ? images : ['https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=800&q=80'];
    currentImgIndex = 0;

    const prevBtn = document.getElementById('modal-prev-img');
    const nextBtn = document.getElementById('modal-next-img');
    const counterEl = document.getElementById('modal-img-counter');
    const thumbsContainer = document.getElementById('modal-thumbs');

    if (currentModalImages.length > 1) {
        prevBtn.classList.remove('hidden');
        nextBtn.classList.remove('hidden');
        counterEl.classList.remove('hidden');
        thumbsContainer.classList.remove('hidden');
        thumbsContainer.innerHTML = currentModalImages.map((url, idx) => `<img src="${url}" data-idx="${idx}" class="w-16 h-12 object-cover rounded-lg cursor-pointer border-2 ${idx === 0 ? 'border-brand-accent' : 'border-transparent'} thumb-selector shrink-0">`).join('');
        thumbsContainer.querySelectorAll('.thumb-selector').forEach(img => {
            img.onclick = () => updateModalImage(parseInt(img.dataset.idx));
        });
    } else {
        prevBtn.classList.add('hidden');
        nextBtn.classList.add('hidden');
        counterEl.classList.add('hidden');
        thumbsContainer.classList.add('hidden');
    }
    updateModalImage(0);

    document.getElementById('modal-location').textContent = item.location || 'TP. Thủ Đức';
    const projBadge = document.getElementById('modal-project-badge');
    if (item.project) { projBadge.textContent = item.project; projBadge.classList.remove('hidden'); }
    else projBadge.classList.add('hidden');

    document.getElementById('modal-price').textContent = `${item.price || '0'} triệu/tháng`;
    document.getElementById('modal-title').textContent = item.title || 'Tiêu đề căn hộ';
    document.getElementById('modal-desc').textContent = item.desc || 'Liên hệ trực tiếp để xem phòng thực tế.';

    const specs = [
        { icon: 'maximize-2', label: 'Diện tích', val: item.area ? `${item.area} m²` : '' },
        { icon: 'bed-double', label: 'Phòng ngủ', val: item.bedrooms || item.type },
        { icon: 'bath', label: 'Vệ sinh', val: item.bathrooms },
        { icon: 'sofa', label: 'Nội thất', val: item.furniture },
        { icon: 'compass', label: 'Ban công', val: item.balcony },
        { icon: 'door-open', label: 'Cửa chính', val: item.door },
        { icon: 'layers', label: 'Block / Tầng', val: [item.block, item.floor].filter(Boolean).join(' - ') },
        { icon: 'hash', label: 'Mã căn', val: item.showUnit ? item.unitCode : '' },
        { icon: 'wallet', label: 'Tiền cọc', val: item.deposit },
        { icon: 'sparkles', label: 'Đặc điểm', val: item.corner ? 'Căn góc 2 mặt thoáng' : '' }
    ].filter(s => s.val && s.val.toString().trim() !== '');

    document.getElementById('modal-specs-grid').innerHTML = specs.map(s => `
        <div class="flex items-start gap-2 bg-white p-2.5 rounded-xl border border-brand-dark/5">
            <i data-lucide="${s.icon}" class="w-4 h-4 text-brand-accent shrink-0 mt-0.5"></i>
            <div><span class="block text-[11px] text-brand-dark/50">${s.label}</span><strong class="text-brand-dark font-semibold">${s.val}</strong></div>
        </div>
    `).join('');

    const mapQuery = encodeURIComponent(`${item.project || ''} ${item.location || 'Thủ Đức'}, TP. Hồ Chí Minh`.trim());
    document.getElementById('modal-map-btn').href = `https://www.google.com/maps/search/?api=1&query=${mapQuery}`;

    recalculateMonthlyCost();
    lucide.createIcons();
    const modalEl = document.getElementById('detail-modal');
    const scrollEl = document.getElementById('detail-modal-scroll');
    modalEl.classList.remove('hidden');
    scrollEl.scrollTop = 0;

    if (scrollToCalc) setTimeout(() => document.getElementById('cost-calculator-box').scrollIntoView({ behavior: 'smooth', block: 'center' }), 100);
}

const openDetailModal = (id, scrollToCalc = false) => {
    const item = properties.find(p => p.id === id);
    if (item) showModalWithData(item, scrollToCalc);
};

document.getElementById('close-detail-modal').onclick = closeDetailModal;
document.getElementById('detail-modal').onclick = (e) => {
    if (e.target === e.currentTarget) closeDetailModal();
};
document.getElementById('saved-modal').onclick = (e) => {
    if (e.target === e.currentTarget) e.currentTarget.classList.add('hidden');
};
document.addEventListener('keydown', (e) => {
    const isDetailOpen = !document.getElementById('detail-modal').classList.contains('hidden');
    if (e.key === 'Escape') {
        closeDetailModal();
        callModal.classList.add('hidden');
        zaloModal.classList.add('hidden');
        document.getElementById('saved-modal').classList.add('hidden');
    } else if (isDetailOpen && currentModalImages.length > 1) {
        if (e.key === 'ArrowRight') updateModalImage(currentImgIndex + 1);
        else if (e.key === 'ArrowLeft') updateModalImage(currentImgIndex - 1);
    }
});

loadProperties();