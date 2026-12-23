import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
        import { getFirestore, collection, addDoc, getDocs, updateDoc, deleteDoc, doc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
        import { getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";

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
    body { background-color: #F9F8F6; color: #14261C; }
        .tab-btn.active { background-color: #14261C; color: #F9F8F6; border-color: #14261C; }
        .filter-pill.active { background-color: #14261C; color: #F9F8F6; border-color: #14261C; }
`;
document.head.appendChild(styleEl);

// Dựng toàn bộ khung giao diện từ manager.app.js
document.getElementById('app').innerHTML = `
<!-- Màn hình Đăng nhập (Dùng chung Firebase Auth với Thủ Đức Living) -->
    <div id="auth-gate" class="flex-1 flex items-center justify-center p-4">
        <div class="bg-white rounded-3xl max-w-md w-full p-8 shadow-xl border border-brand-dark/10">
            <div class="flex items-center gap-3 mb-6">
                <div class="w-10 h-10 rounded-xl bg-brand-dark text-brand-cream flex items-center justify-center font-serif font-bold text-xl">M</div>
                <div>
                    <span class="font-serif font-bold text-xl block leading-none">thuduc.manager</span>
                    <span class="text-[10px] uppercase tracking-widest text-brand-dark/60 font-semibold">Quản lý vận hành căn hộ</span>
                </div>
            </div>
            <h1 class="font-serif text-2xl font-bold text-brand-dark mb-1">Đăng nhập Quản lý</h1>
            <p class="text-sm text-brand-dark/60 mb-6">Sử dụng tài khoản Admin Firebase của Thủ Đức Living để truy cập.</p>
            <form id="login-form" class="space-y-4">
                <div>
                    <label class="block text-xs font-semibold uppercase tracking-wider text-brand-dark/70 mb-1.5">Email Admin</label>
                    <input type="email" id="login-email" required class="w-full px-4 py-3 rounded-xl border border-brand-dark/20 text-sm focus:outline-none focus:border-brand-dark">
                </div>
                <div>
                    <label class="block text-xs font-semibold uppercase tracking-wider text-brand-dark/70 mb-1.5">Mật khẩu</label>
                    <input type="password" id="login-password" required class="w-full px-4 py-3 rounded-xl border border-brand-dark/20 text-sm focus:outline-none focus:border-brand-dark">
                </div>
                <p id="login-error" class="text-xs text-red-600 hidden"></p>
                <button type="submit" id="btn-login" class="w-full py-3.5 rounded-xl bg-brand-dark text-white font-semibold hover:bg-brand-green transition cursor-pointer">Đăng nhập</button>
            </form>
        </div>
    </div>

    <!-- Giao diện Chính -->
    <div id="manager-app" class="hidden flex-1 flex flex-col">
        <!-- Navbar -->
        <header class="sticky top-0 z-30 bg-brand-cream/90 backdrop-blur-md border-b border-brand-dark/10">
            <div class="max-w-6xl mx-auto px-4 sm:px-6 h-16 sm:h-20 flex items-center justify-between gap-3">
                <div class="flex items-center gap-2.5 min-w-0">
                    <div class="w-9 h-9 rounded-xl bg-brand-dark text-brand-cream flex items-center justify-center font-serif font-bold text-lg shrink-0">M</div>
                    <div class="min-w-0">
                        <span class="font-serif font-bold text-lg sm:text-xl leading-none block truncate">thuduc.manager</span>
                        <span id="user-email-label" class="text-[11px] text-brand-dark/60 block truncate"></span>
                    </div>
                </div>
                <div class="flex items-center gap-2 shrink-0">
                    <a href="./admin.html" class="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-brand-dark/20 text-xs font-semibold hover:bg-brand-light transition">
                        <i data-lucide="layout-dashboard" class="w-3.5 h-3.5"></i> Admin Đăng tin
                    </a>
                    <button id="btn-open-new-unit" class="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-xl bg-brand-accent hover:bg-brand-accent/90 text-white text-xs sm:text-sm font-semibold shadow-sm transition cursor-pointer">
                        <i data-lucide="plus" class="w-4 h-4"></i> <span>Thêm căn hộ</span>
                    </button>
                    <button id="btn-logout" class="p-2 rounded-xl bg-red-50 text-red-600 hover:bg-red-600 hover:text-white transition cursor-pointer" title="Đăng xuất">
                        <i data-lucide="log-out" class="w-4 h-4"></i>
                    </button>
                </div>
            </div>
        </header>

        <!-- Nội dung Dashboard -->
        <main class="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 w-full flex-1 space-y-6">
            <!-- Thống kê nhanh -->
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                <div class="bg-white rounded-2xl p-4 border border-brand-dark/10">
                    <span class="text-[11px] uppercase tracking-wider font-semibold text-brand-dark/50 block">Tổng căn quản lý</span>
                    <strong id="stat-total" class="font-serif text-2xl sm:text-3xl font-bold text-brand-dark mt-1 block">0</strong>
                </div>
                <div class="bg-red-50/70 rounded-2xl p-4 border border-red-200">
                    <span class="text-[11px] uppercase tracking-wider font-semibold text-red-700 block">Chưa làm (Tồn đọng)</span>
                    <strong id="stat-todo" class="font-serif text-2xl sm:text-3xl font-bold text-red-700 mt-1 block">0</strong>
                </div>
                <div class="bg-amber-50/70 rounded-2xl p-4 border border-amber-200">
                    <span class="text-[11px] uppercase tracking-wider font-semibold text-amber-800 block">Đang xử lý</span>
                    <strong id="stat-doing" class="font-serif text-2xl sm:text-3xl font-bold text-amber-800 mt-1 block">0</strong>
                </div>
                <div class="bg-emerald-50/70 rounded-2xl p-4 border border-emerald-200">
                    <span class="text-[11px] uppercase tracking-wider font-semibold text-emerald-800 block">Căn ổn định</span>
                    <strong id="stat-ok" class="font-serif text-2xl sm:text-3xl font-bold text-emerald-800 mt-1 block">0</strong>
                </div>
            </div>

            <!-- Tìm kiếm & Bộ lọc -->
            <div class="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div class="relative flex-1 max-w-md">
                    <i data-lucide="search" class="w-4 h-4 text-brand-dark/40 absolute left-4 top-1/2 -translate-y-1/2"></i>
                    <input type="text" id="search-input" placeholder="Tìm mã căn (S3.17.12, V1...), dự án, khách..." class="w-full pl-11 pr-4 py-2.5 rounded-full bg-white border border-brand-dark/15 text-sm focus:outline-none focus:border-brand-dark">
                </div>
                <div class="flex flex-wrap gap-2" id="unit-filters">
                    <button data-filter="all" class="filter-pill active px-3.5 py-2 rounded-full text-xs font-semibold border border-brand-dark/20 bg-white transition cursor-pointer">Tất cả</button>
                    <button data-filter="todo" class="filter-pill px-3.5 py-2 rounded-full text-xs font-semibold border border-red-200 bg-red-50/60 text-red-700 transition cursor-pointer">Có việc chưa làm</button>
                    <button data-filter="doing" class="filter-pill px-3.5 py-2 rounded-full text-xs font-semibold border border-amber-200 bg-amber-50/60 text-amber-800 transition cursor-pointer">Đang xử lý</button>
                    <button data-filter="ok" class="filter-pill px-3.5 py-2 rounded-full text-xs font-semibold border border-emerald-200 bg-emerald-50/60 text-emerald-800 transition cursor-pointer">Ổn định</button>
                </div>
            </div>

            <!-- Danh sách căn hộ -->
            <div id="loading-state" class="text-center py-16">
                <div class="inline-block w-8 h-8 border-4 border-brand-dark/20 border-t-brand-dark rounded-full animate-spin mb-2"></div>
                <p class="text-sm text-brand-dark/60">Đang tải danh sách căn hộ...</p>
            </div>
            <div id="empty-state" class="hidden text-center py-16 px-4 bg-white rounded-3xl border border-brand-dark/10">
                <i data-lucide="building-2" class="w-10 h-10 text-brand-dark/30 mx-auto mb-3"></i>
                <h3 class="font-serif text-lg font-bold text-brand-dark">Chưa có căn hộ nào phù hợp</h3>
                <p class="text-sm text-brand-dark/60 mt-1">Bấm nút <strong>"+ Thêm căn hộ"</strong> ở góc phải trên để bắt đầu quản lý.</p>
            </div>
            <div id="units-grid" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5"></div>
        </main>
    </div>

    <!-- Modal Thêm căn hộ mới nhanh -->
    <div id="new-unit-modal" class="fixed inset-0 z-50 hidden bg-brand-dark/60 backdrop-blur-sm flex items-center justify-center p-4">
        <div class="bg-brand-cream rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl border border-brand-dark/10 relative">
            <button id="close-new-unit-modal" class="absolute top-4 right-4 w-9 h-9 rounded-full bg-white text-brand-dark/60 hover:text-brand-dark flex items-center justify-center shadow-sm cursor-pointer">
                <i data-lucide="x" class="w-4 h-4"></i>
            </button>
            <h2 class="font-serif text-2xl font-bold text-brand-dark mb-1">Thêm căn hộ mới</h2>
            <p class="text-xs text-brand-dark/60 mb-5">Điền nhanh mã căn để tạo hồ sơ, sau đó anh có thể cập nhật chi tiết bên trong.</p>
            <form id="new-unit-form" class="space-y-4">
                <div>
                    <label class="block text-xs font-semibold text-brand-dark/70 mb-1">Mã căn hộ <span class="text-red-500">*</span></label>
                    <input type="text" id="new-unit-code" required placeholder="VD: S3.17.12, SA6-23.04, V1-11.07..." class="w-full px-4 py-3 rounded-xl bg-white border border-brand-dark/20 text-sm focus:outline-none focus:border-brand-dark">
                </div>
                <div>
                    <label class="block text-xs font-semibold text-brand-dark/70 mb-1">Dự án / Khu / Tòa nhà</label>
                    <input type="text" id="new-unit-project" placeholder="VD: Sun Avenue, VTV, Masteri..." class="w-full px-4 py-3 rounded-xl bg-white border border-brand-dark/20 text-sm focus:outline-none focus:border-brand-dark">
                </div>
                <button type="submit" id="btn-create-unit" class="w-full py-3 rounded-xl bg-brand-accent hover:bg-brand-accent/90 text-white font-bold text-sm shadow transition cursor-pointer">
                    Tạo & mở hồ sơ căn hộ
                </button>
            </form>
        </div>
    </div>

    <!-- Modal Chi Tiết Căn Hộ (4 Tab: Thông tin | Vấn đề tồn đọng | Lịch sử cho thuê | Tất cả ảnh) -->
    <div id="unit-detail-modal" class="fixed inset-0 z-50 hidden bg-brand-dark/65 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4">
        <div class="bg-brand-cream rounded-3xl max-w-4xl w-full max-h-[94vh] flex flex-col shadow-2xl border border-brand-dark/10 overflow-hidden">
            <!-- Header Modal -->
            <div class="bg-brand-dark text-brand-cream px-5 sm:px-7 py-4 flex items-center justify-between gap-3 shrink-0">
                <div class="min-w-0">
                    <div class="flex items-center gap-2 flex-wrap">
                        <h2 id="detail-header-code" class="font-serif text-xl sm:text-2xl font-bold leading-tight truncate"></h2>
                        <span id="detail-header-badge" class="text-[11px] font-bold px-2.5 py-0.5 rounded-full"></span>
                    </div>
                    <p id="detail-header-project" class="text-xs text-brand-cream/70 mt-0.5 truncate"></p>
                </div>
                <div class="flex items-center gap-2 shrink-0">
                    <button id="btn-delete-unit" class="p-2 rounded-xl bg-white/10 hover:bg-red-600 text-white transition cursor-pointer" title="Xóa căn hộ này">
                        <i data-lucide="trash-2" class="w-4 h-4"></i>
                    </button>
                    <button id="close-unit-detail" class="w-9 h-9 rounded-full bg-white/15 hover:bg-white text-white hover:text-brand-dark flex items-center justify-center transition cursor-pointer" title="Đóng (ESC)">
                        <i data-lucide="x" class="w-5 h-5"></i>
                    </button>
                </div>
            </div>

            <!-- Thanh Tab -->
            <div class="px-4 sm:px-7 py-3 bg-white border-b border-brand-dark/10 flex gap-2 overflow-x-auto shrink-0">
                <button data-tab="info" class="tab-btn active px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold border border-brand-dark/15 flex items-center gap-1.5 shrink-0 cursor-pointer transition">
                    <i data-lucide="file-text" class="w-4 h-4"></i> Thông tin
                </button>
                <button data-tab="issues" class="tab-btn px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold border border-brand-dark/15 flex items-center gap-1.5 shrink-0 cursor-pointer transition">
                    <i data-lucide="alert-circle" class="w-4 h-4"></i> Vấn đề tồn đọng
                    <span id="tab-issues-count" class="text-[11px] font-bold px-1.5 py-0.5 rounded-full bg-red-100 text-red-700">0</span>
                </button>
                <button data-tab="history" class="tab-btn px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold border border-brand-dark/15 flex items-center gap-1.5 shrink-0 cursor-pointer transition">
                    <i data-lucide="history" class="w-4 h-4"></i> Lịch sử cho thuê
                    <span id="tab-history-count" class="text-[11px] font-bold px-1.5 py-0.5 rounded-full bg-brand-light text-brand-dark">0</span>
                </button>
                <button data-tab="photos" class="tab-btn px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold border border-brand-dark/15 flex items-center gap-1.5 shrink-0 cursor-pointer transition">
                    <i data-lucide="images" class="w-4 h-4"></i> Tất cả ảnh
                    <span id="tab-photos-count" class="text-[11px] font-bold px-1.5 py-0.5 rounded-full bg-brand-light text-brand-dark">0</span>
                </button>
            </div>

            <!-- Nội dung các Tab -->
            <div class="flex-1 overflow-y-auto p-5 sm:p-7 space-y-6">
                
                <!-- TAB 1: THÔNG TIN CĂN HỘ -->
                <div id="tab-panel-info" class="tab-panel space-y-5">
                    <form id="unit-info-form" class="bg-white rounded-2xl p-5 sm:p-6 border border-brand-dark/10 space-y-4">
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label class="block text-xs font-semibold text-brand-dark/70 mb-1">Mã căn hộ <span class="text-red-500">*</span></label>
                                <input type="text" id="info-code" required class="w-full px-3.5 py-2.5 rounded-xl border border-brand-dark/20 text-sm focus:outline-none focus:border-brand-dark">
                            </div>
                            <div>
                                <label class="block text-xs font-semibold text-brand-dark/70 mb-1">Dự án / Tòa nhà / Tầng</label>
                                <input type="text" id="info-project" placeholder="VD: Sun Avenue - Tháp 3 - Tầng 17" class="w-full px-3.5 py-2.5 rounded-xl border border-brand-dark/20 text-sm focus:outline-none focus:border-brand-dark">
                            </div>
                            <div>
                                <label class="block text-xs font-semibold text-brand-dark/70 mb-1">Chủ nhà / Người liên hệ & SĐT</label>
                                <input type="text" id="info-owner" placeholder="Tên & SĐT chủ nhà..." class="w-full px-3.5 py-2.5 rounded-xl border border-brand-dark/20 text-sm focus:outline-none focus:border-brand-dark">
                            </div>
                            <div>
                                <label class="block text-xs font-semibold text-brand-dark/70 mb-1">Khách thuê hiện tại & SĐT</label>
                                <input type="text" id="info-tenant" placeholder="Tên & SĐT khách đang ở..." class="w-full px-3.5 py-2.5 rounded-xl border border-brand-dark/20 text-sm focus:outline-none focus:border-brand-dark">
                            </div>
                            <div>
                                <label class="block text-xs font-semibold text-brand-dark/70 mb-1">Thẻ từ / Thẻ thang máy / Chìa cơ</label>
                                <input type="text" id="info-keys" placeholder="VD: 2 thẻ thang, 1 chìa cơ, C. An giữ..." class="w-full px-3.5 py-2.5 rounded-xl border border-brand-dark/20 text-sm focus:outline-none focus:border-brand-dark">
                            </div>
                            <div>
                                <label class="block text-xs font-semibold text-brand-dark/70 mb-1">Mật khẩu khóa cửa / Wifi</label>
                                <input type="text" id="info-codes" placeholder="Mã cửa / Pass wifi..." class="w-full px-3.5 py-2.5 rounded-xl border border-brand-dark/20 text-sm focus:outline-none focus:border-brand-dark">
                            </div>
                        </div>
                        <div>
                            <label class="block text-xs font-semibold text-brand-dark/70 mb-1">Ghi chú chung khác</label>
                            <textarea id="info-notes" rows="4" placeholder="Lưu ý điện nước, nội thất, ban quản lý, hợp đồng..." class="w-full px-3.5 py-2.5 rounded-xl border border-brand-dark/20 text-sm focus:outline-none focus:border-brand-dark"></textarea>
                        </div>
                        <div class="flex items-center justify-end gap-3 pt-2">
                            <span id="info-save-status" class="text-xs font-semibold text-emerald-700 hidden">Đã lưu ✓</span>
                            <button type="submit" id="btn-save-info" class="px-6 py-2.5 rounded-xl bg-brand-dark hover:bg-brand-green text-white text-sm font-semibold transition cursor-pointer">Lưu thông tin</button>
                        </div>
                    </form>
                </div>

                <!-- TAB 2: VẤN ĐỀ TỒN ĐỌNG -->
                <div id="tab-panel-issues" class="tab-panel hidden space-y-5">
                    <!-- Form thêm vấn đề mới -->
                    <form id="add-issue-form" class="bg-white rounded-2xl p-5 border-2 border-brand-accent/35 space-y-3.5 shadow-sm">
                        <div class="flex items-center justify-between gap-2">
                            <h3 class="text-sm font-bold text-brand-dark flex items-center gap-2">
                                <i data-lucide="plus-circle" class="w-4 h-4 text-brand-accent"></i> Thêm vấn đề tồn đọng mới
                            </h3>
                        </div>
                        <textarea id="issue-text" rows="2" required placeholder="Nội dung cần làm (VD: Rò rỉ ống nước dưới bồn rửa chén, thay bóng đèn phòng khách...)" class="w-full px-3.5 py-2.5 rounded-xl border border-brand-dark/20 text-sm focus:outline-none focus:border-brand-dark"></textarea>
                        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <div>
                                <label class="block text-[11px] font-semibold text-brand-dark/60 mb-1">Trạng thái ban đầu</label>
                                <select id="issue-status" class="w-full px-3 py-2 rounded-xl border border-brand-dark/20 text-xs font-semibold bg-white">
                                    <option value="todo">🔴 Chưa làm</option>
                                    <option value="doing">🟡 Đang xử lý</option>
                                    <option value="done">🟢 Đã xong</option>
                                </select>
                            </div>
                            <div>
                                <label class="block text-[11px] font-semibold text-brand-dark/60 mb-1">Hạn xử lý / Ngày hẹn thợ</label>
                                <input type="date" id="issue-due" class="w-full px-3 py-2 rounded-xl border border-brand-dark/20 text-xs bg-white">
                            </div>
                            <div>
                                <label class="block text-[11px] font-semibold text-brand-dark/60 mb-1">Ảnh đính kèm (nếu có)</label>
                                <label for="issue-images-input" class="flex items-center justify-center gap-1.5 w-full px-3 py-2 rounded-xl border border-dashed border-brand-accent bg-amber-50/70 hover:bg-amber-50 text-xs font-semibold text-brand-dark cursor-pointer transition">
                                    <i data-lucide="upload" class="w-3.5 h-3.5 text-brand-accent"></i> <span id="issue-upload-label">Chọn ảnh</span>
                                </label>
                                <input type="file" id="issue-images-input" multiple accept="image/*" class="hidden">
                            </div>
                        </div>
                        <div id="issue-preview-grid" class="flex flex-wrap gap-2 hidden"></div>
                        <div class="flex justify-end">
                            <button type="submit" id="btn-add-issue" class="px-5 py-2 rounded-xl bg-brand-accent hover:bg-brand-accent/90 text-white text-xs sm:text-sm font-bold transition cursor-pointer">
                                + Lưu vấn đề này
                            </button>
                        </div>
                    </form>

                    <!-- Thanh lọc ẩn việc đã xong -->
                    <div class="flex items-center justify-between gap-2">
                        <span class="text-xs font-bold uppercase tracking-wider text-brand-dark/60">Danh sách vấn đề</span>
                        <label class="inline-flex items-center gap-2 text-xs font-semibold text-brand-dark cursor-pointer select-none">
                            <input type="checkbox" id="hide-done-issues" class="w-4 h-4 accent-brand-dark rounded cursor-pointer">
                            Ẩn việc đã xong
                        </label>
                    </div>
                    <div id="issues-list" class="space-y-3"></div>
                </div>

                <!-- TAB 3: LỊCH SỬ CHO THUÊ -->
                <div id="tab-panel-history" class="tab-panel hidden space-y-5">
                    <form id="add-history-form" class="bg-white rounded-2xl p-5 border border-brand-dark/15 space-y-3.5 shadow-sm">
                        <h3 class="text-sm font-bold text-brand-dark flex items-center gap-2">
                            <i data-lucide="user-plus" class="w-4 h-4 text-brand-accent"></i> Thêm đợt khách thuê / Lịch sử khách cũ
                        </h3>
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                                <label class="block text-[11px] font-semibold text-brand-dark/60 mb-1">Tên khách thuê <span class="text-red-500">*</span></label>
                                <input type="text" id="hist-tenant-name" required placeholder="VD: Anh Minh / Chị Lan..." class="w-full px-3.5 py-2 rounded-xl border border-brand-dark/20 text-sm">
                            </div>
                            <div>
                                <label class="block text-[11px] font-semibold text-brand-dark/60 mb-1">Số điện thoại / Zalo</label>
                                <input type="text" id="hist-phone" placeholder="VD: 0901 234 567" class="w-full px-3.5 py-2 rounded-xl border border-brand-dark/20 text-sm">
                            </div>
                            <div>
                                <label class="block text-[11px] font-semibold text-brand-dark/60 mb-1">Từ ngày</label>
                                <input type="date" id="hist-start" class="w-full px-3.5 py-2 rounded-xl border border-brand-dark/20 text-xs bg-white">
                            </div>
                            <div>
                                <label class="block text-[11px] font-semibold text-brand-dark/60 mb-1">Đến ngày (dự kiến / thực tế)</label>
                                <input type="date" id="hist-end" class="w-full px-3.5 py-2 rounded-xl border border-brand-dark/20 text-xs bg-white">
                            </div>
                            <div>
                                <label class="block text-[11px] font-semibold text-brand-dark/60 mb-1">Giá thuê & Tiền cọc</label>
                                <input type="text" id="hist-price" placeholder="VD: 12tr/tháng, cọc 2 tháng" class="w-full px-3.5 py-2 rounded-xl border border-brand-dark/20 text-sm">
                            </div>
                            <div>
                                <label class="block text-[11px] font-semibold text-brand-dark/60 mb-1">Trạng thái</label>
                                <select id="hist-status" class="w-full px-3.5 py-2 rounded-xl border border-brand-dark/20 text-xs font-semibold bg-white">
                                    <option value="current">🟢 Đang ở</option>
                                    <option value="past">⚪ Đã trả nhà</option>
                                </select>
                            </div>
                        </div>
                        <div>
                            <label class="block text-[11px] font-semibold text-brand-dark/60 mb-1">Ghi chú & Vấn đề từ khách cũ</label>
                            <textarea id="hist-notes" rows="2" placeholder="VD: Khách giữ nhà sạch, trả nhà hư nhẹ bản lề tủ bếp đã trừ cọc 500k..." class="w-full px-3.5 py-2 rounded-xl border border-brand-dark/20 text-sm"></textarea>
                        </div>
                        <div class="flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <label for="hist-images-input" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-dashed border-brand-dark/30 bg-brand-light/50 hover:bg-brand-light text-xs font-semibold cursor-pointer transition">
                                    <i data-lucide="camera" class="w-3.5 h-3.5 text-brand-accent"></i> <span id="hist-upload-label">Đính kèm ảnh biên bản / hiện trạng</span>
                                </label>
                                <input type="file" id="hist-images-input" multiple accept="image/*" class="hidden">
                            </div>
                            <button type="submit" id="btn-add-history" class="px-5 py-2 rounded-xl bg-brand-dark hover:bg-brand-green text-white text-xs sm:text-sm font-bold transition cursor-pointer">
                                + Lưu đợt thuê
                            </button>
                        </div>
                        <div id="hist-preview-grid" class="flex flex-wrap gap-2 hidden"></div>
                    </form>

                    <div id="history-list" class="space-y-3"></div>
                </div>

                <!-- TAB 4: TẤT CẢ ẢNH CỦA CĂN HỘ -->
                <div id="tab-panel-photos" class="tab-panel hidden space-y-5">
                    <div class="bg-white rounded-2xl p-5 border border-brand-dark/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                            <h3 class="text-sm font-bold text-brand-dark">Ảnh chung của căn hộ</h3>
                            <p class="text-xs text-brand-dark/60">Ảnh hiện trạng nhận/giao nhà, thẻ từ, đồng hồ điện nước... (tách riêng với ảnh của từng vấn đề).</p>
                        </div>
                        <label for="general-photos-input" class="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-brand-accent hover:bg-brand-accent/90 text-white text-xs font-bold cursor-pointer transition shrink-0">
                            <i data-lucide="upload" class="w-4 h-4"></i> <span id="general-upload-label">Thêm ảnh chung</span>
                        </label>
                        <input type="file" id="general-photos-input" multiple accept="image/*" class="hidden">
                    </div>

                    <div id="all-photos-container" class="space-y-6"></div>
                </div>

            </div>
        </div>
    </div>

    <!-- Lightbox Phóng to ảnh (hiển thị trọn vẹn không bị cắt) -->
    <div id="lightbox-modal" class="fixed inset-0 z-[70] hidden bg-black/95 flex flex-col items-center justify-center p-4">
        <button id="close-lightbox" class="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/15 hover:bg-white text-white hover:text-black flex items-center justify-center transition cursor-pointer">
            <i data-lucide="x" class="w-5 h-5"></i>
        </button>
        <img id="lightbox-img" src="" alt="" class="max-w-full max-h-[82vh] object-contain rounded-lg">
        <p id="lightbox-caption" class="text-white/80 text-xs sm:text-sm mt-3 text-center max-w-xl"></p>
    </div>
`;


        const CLOUDINARY_CLOUD_NAME = "r3ly0r6a";
        const CLOUDINARY_UPLOAD_PRESET = "thuduc_upload";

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
        const auth = getAuth(app);

        let units = [];
        let activeUnitId = null;
        let currentFilter = 'all';
        let currentSearch = '';
        let pendingIssueImages = [];
        let pendingHistoryImages = [];
        let isUploading = false;

        lucide.createIcons();

        // ===== AUTH =====
        onAuthStateChanged(auth, (user) => {
            if (user) {
                document.getElementById('auth-gate').classList.add('hidden');
                document.getElementById('manager-app').classList.remove('hidden');
                document.getElementById('user-email-label').textContent = user.email;
                loadUnits();
            } else {
                document.getElementById('auth-gate').classList.remove('hidden');
                document.getElementById('manager-app').classList.add('hidden');
            }
        });

        document.getElementById('login-form').onsubmit = async (e) => {
            e.preventDefault();
            const btn = document.getElementById('btn-login');
            const err = document.getElementById('login-error');
            btn.disabled = true; btn.textContent = "Đang kiểm tra...";
            err.classList.add('hidden');
            try {
                await signInWithEmailAndPassword(auth, document.getElementById('login-email').value, document.getElementById('login-password').value);
            } catch {
                err.textContent = "Sai email hoặc mật khẩu quản trị!";
                err.classList.remove('hidden');
            } finally {
                btn.disabled = false; btn.textContent = "Đăng nhập";
            }
        };
        document.getElementById('btn-logout').onclick = () => signOut(auth);

        // ===== CLOUDINARY UPLOAD HELPER =====
        async function uploadFilesToCloudinary(files, labelEl, defaultText) {
            if (!files.length) return [];
            isUploading = true;
            const urls = [];
            for (let i = 0; i < files.length; i++) {
                labelEl.textContent = `Đang tải (${i + 1}/${files.length})...`;
                const fd = new FormData();
                fd.append('file', files[i]);
                fd.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);
                try {
                    const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`, { method: 'POST', body: fd });
                    const data = await res.json();
                    if (data.secure_url) urls.push(data.secure_url);
                } catch (err) {
                    alert("Lỗi tải ảnh: " + err.message);
                }
            }
            labelEl.textContent = defaultText;
            isUploading = false;
            return urls;
        }

        // ===== LOAD & RENDER DASHBOARD =====
        async function loadUnits() {
            document.getElementById('loading-state').classList.remove('hidden');
            try {
                const snap = await getDocs(collection(db, "managed_units"));
                units = snap.docs.map(d => ({ id: d.id, ...d.data() }));
                units.sort((a, b) => (b.updatedAt?.seconds || b.createdAt?.seconds || 0) - (a.updatedAt?.seconds || a.createdAt?.seconds || 0));
            } catch (err) {
                console.error(err);
                alert("Không thể tải dữ liệu. Anh kiểm tra lại Firestore Rules cho collection managed_units nhé!");
            } finally {
                document.getElementById('loading-state').classList.add('hidden');
                renderDashboard();
            }
        }

        function getUnitCounts(u) {
            const issues = u.issues || [];
            const todo = issues.filter(i => i.status === 'todo').length;
            const doing = issues.filter(i => i.status === 'doing').length;
            const done = issues.filter(i => i.status === 'done').length;
            return { todo, doing, done, total: issues.length };
        }

        function renderDashboard() {
            let sumTodo = 0, sumDoing = 0, sumOk = 0;
            units.forEach(u => {
                const c = getUnitCounts(u);
                sumTodo += c.todo;
                sumDoing += c.doing;
                if (c.todo === 0 && c.doing === 0) sumOk++;
            });
            document.getElementById('stat-total').textContent = units.length;
            document.getElementById('stat-todo').textContent = sumTodo;
            document.getElementById('stat-doing').textContent = sumDoing;
            document.getElementById('stat-ok').textContent = sumOk;

            const filtered = units.filter(u => {
                const c = getUnitCounts(u);
                if (currentFilter === 'todo' && c.todo === 0) return false;
                if (currentFilter === 'doing' && c.doing === 0) return false;
                if (currentFilter === 'ok' && (c.todo > 0 || c.doing > 0)) return false;
                if (currentSearch.trim()) {
                    const q = currentSearch.toLowerCase();
                    const hay = `${u.code || ''} ${u.project || ''} ${u.owner || ''} ${u.tenant || ''} ${u.notes || ''} ${(u.issues || []).map(i => i.text).join(' ')} ${(u.rentalHistory || []).map(h => h.tenantName + ' ' + h.notes).join(' ')}`.toLowerCase();
                    if (!hay.includes(q)) return false;
                }
                return true;
            });

            const grid = document.getElementById('units-grid');
            const empty = document.getElementById('empty-state');
            if (filtered.length === 0) {
                grid.innerHTML = '';
                empty.classList.remove('hidden');
                return;
            }
            empty.classList.add('hidden');

            grid.innerHTML = filtered.map(u => {
                const c = getUnitCounts(u);
                let badgeHtml = `<span class="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold">Ổn định</span>`;
                let borderClass = 'border-brand-dark/10';
                if (c.todo > 0) {
                    badgeHtml = `<span class="px-2.5 py-1 rounded-full bg-red-100 text-red-700 text-[11px] font-bold">🔴 ${c.todo} chưa làm</span>`;
                    borderClass = 'border-red-300';
                } else if (c.doing > 0) {
                    badgeHtml = `<span class="px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 text-[11px] font-bold">🟡 ${c.doing} đang xử lý</span>`;
                    borderClass = 'border-amber-300';
                }
                const histCount = (u.rentalHistory || []).length;
                return `
                    <div class="open-unit-card bg-white rounded-3xl p-5 border-2 ${borderClass} hover:shadow-lg transition cursor-pointer flex flex-col justify-between gap-4" data-id="${u.id}">
                        <div>
                            <div class="flex items-start justify-between gap-2 mb-2">
                                <h3 class="font-serif text-xl font-bold text-brand-dark leading-tight">${escapeHtml(u.code || 'Chưa đặt mã')}</h3>
                                ${badgeHtml}
                            </div>
                            <p class="text-xs font-medium text-brand-dark/60 mb-3">${escapeHtml(u.project || 'Chưa ghi dự án / tòa nhà')}</p>
                            <div class="space-y-1.5 text-xs text-brand-dark/75">
                                ${u.tenant ? `<div class="flex items-center gap-1.5 truncate"><i data-lucide="user" class="w-3.5 h-3.5 text-brand-accent shrink-0"></i><span class="truncate">${escapeHtml(u.tenant)}</span></div>` : ''}
                                ${u.keys ? `<div class="flex items-center gap-1.5 truncate"><i data-lucide="key-round" class="w-3.5 h-3.5 text-brand-accent shrink-0"></i><span class="truncate">${escapeHtml(u.keys)}</span></div>` : ''}
                            </div>
                        </div>
                        <div class="pt-3 border-t border-brand-dark/10 flex items-center justify-between text-[11px] text-brand-dark/55 font-medium">
                            <span>${c.total} vấn đề • ${histCount} đợt thuê</span>
                            <span class="text-brand-accent font-bold flex items-center gap-1">Mở hồ sơ <i data-lucide="chevron-right" class="w-3.5 h-3.5"></i></span>
                        </div>
                    </div>
                `;
            }).join('');

            lucide.createIcons();
            grid.querySelectorAll('.open-unit-card').forEach(el => {
                el.onclick = () => openUnitDetail(el.dataset.id);
            });
        }

        document.querySelectorAll('#unit-filters .filter-pill').forEach(btn => {
            btn.onclick = () => {
                document.querySelectorAll('#unit-filters .filter-pill').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                currentFilter = btn.dataset.filter;
                renderDashboard();
            };
        });
        document.getElementById('search-input').oninput = (e) => {
            currentSearch = e.target.value;
            renderDashboard();
        };

        // ===== CREATE NEW UNIT =====
        const newUnitModal = document.getElementById('new-unit-modal');
        document.getElementById('btn-open-new-unit').onclick = () => newUnitModal.classList.remove('hidden');
        document.getElementById('close-new-unit-modal').onclick = () => newUnitModal.classList.add('hidden');
        newUnitModal.onclick = (e) => { if (e.target === newUnitModal) newUnitModal.classList.add('hidden'); };

        document.getElementById('new-unit-form').onsubmit = async (e) => {
            e.preventDefault();
            const btn = document.getElementById('btn-create-unit');
            btn.disabled = true; btn.textContent = "Đang tạo...";
            try {
                const payload = {
                    code: document.getElementById('new-unit-code').value.trim(),
                    project: document.getElementById('new-unit-project').value.trim(),
                    owner: '', tenant: '', keys: '', codes: '', notes: '',
                    issues: [], rentalHistory: [], generalPhotos: [],
                    createdAt: serverTimestamp(),
                    updatedAt: serverTimestamp()
                };
                const ref = await addDoc(collection(db, "managed_units"), payload);
                const newUnit = { id: ref.id, ...payload };
                units.unshift(newUnit);
                document.getElementById('new-unit-form').reset();
                newUnitModal.classList.add('hidden');
                renderDashboard();
                openUnitDetail(ref.id);
            } catch (err) {
                alert("Lỗi tạo căn hộ: " + err.message);
            } finally {
                btn.disabled = false; btn.textContent = "Tạo & mở hồ sơ căn hộ";
            }
        };

        // ===== DETAIL MODAL & TABS =====
        const detailModal = document.getElementById('unit-detail-modal');
        document.getElementById('close-unit-detail').onclick = () => detailModal.classList.add('hidden');
        detailModal.onclick = (e) => { if (e.target === detailModal) detailModal.classList.add('hidden'); };

        function switchTab(tabName) {
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tabName));
            document.querySelectorAll('.tab-panel').forEach(p => p.classList.add('hidden'));
            document.getElementById(`tab-panel-${tabName}`).classList.remove('hidden');
            if (tabName === 'photos') renderAllPhotos();
        }
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.onclick = () => switchTab(btn.dataset.tab);
        });

        function getActiveUnit() {
            return units.find(u => u.id === activeUnitId);
        }

        function refreshDetailHeader() {
            const u = getActiveUnit();
            if (!u) return;
            const c = getUnitCounts(u);
            document.getElementById('detail-header-code').textContent = u.code || 'Chưa đặt mã';
            document.getElementById('detail-header-project').textContent = u.project || 'Chưa cập nhật dự án / tòa nhà';
            const badge = document.getElementById('detail-header-badge');
            if (c.todo > 0) {
                badge.className = "text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-red-500 text-white";
                badge.textContent = `${c.todo} chưa làm`;
            } else if (c.doing > 0) {
                badge.className = "text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-400 text-brand-dark";
                badge.textContent = `${c.doing} đang xử lý`;
            } else {
                badge.className = "text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500 text-white";
                badge.textContent = "Ổn định";
            }

            const activeIssuesCount = c.todo + c.doing;
            document.getElementById('tab-issues-count').textContent = activeIssuesCount;
            document.getElementById('tab-history-count').textContent = (u.rentalHistory || []).length;
            const totalImgs = (u.generalPhotos || []).length
                + (u.issues || []).reduce((acc, i) => acc + (i.images || []).length, 0)
                + (u.rentalHistory || []).reduce((acc, h) => acc + (h.images || []).length, 0);
            document.getElementById('tab-photos-count').textContent = totalImgs;
        }

        function openUnitDetail(id) {
            activeUnitId = id;
            const u = getActiveUnit();
            if (!u) return;
            pendingIssueImages = [];
            pendingHistoryImages = [];
            renderPendingPreviews('issue-preview-grid', pendingIssueImages);
            renderPendingPreviews('hist-preview-grid', pendingHistoryImages);

            document.getElementById('info-code').value = u.code || '';
            document.getElementById('info-project').value = u.project || '';
            document.getElementById('info-owner').value = u.owner || '';
            document.getElementById('info-tenant').value = u.tenant || '';
            document.getElementById('info-keys').value = u.keys || '';
            document.getElementById('info-codes').value = u.codes || '';
            document.getElementById('info-notes').value = u.notes || '';
            document.getElementById('info-save-status').classList.add('hidden');

            refreshDetailHeader();
            renderIssues();
            renderHistory();
            renderAllPhotos();
            switchTab('info');
            detailModal.classList.remove('hidden');
            lucide.createIcons();
        }

        // Lưu thông tin cơ bản
        document.getElementById('unit-info-form').onsubmit = async (e) => {
            e.preventDefault();
            const u = getActiveUnit();
            if (!u) return;
            const btn = document.getElementById('btn-save-info');
            btn.disabled = true; btn.textContent = "Đang lưu...";
            const updates = {
                code: document.getElementById('info-code').value.trim(),
                project: document.getElementById('info-project').value.trim(),
                owner: document.getElementById('info-owner').value.trim(),
                tenant: document.getElementById('info-tenant').value.trim(),
                keys: document.getElementById('info-keys').value.trim(),
                codes: document.getElementById('info-codes').value.trim(),
                notes: document.getElementById('info-notes').value.trim(),
                updatedAt: serverTimestamp()
            };
            try {
                await updateDoc(doc(db, "managed_units", u.id), updates);
                Object.assign(u, updates);
                refreshDetailHeader();
                renderDashboard();
                const st = document.getElementById('info-save-status');
                st.classList.remove('hidden');
                setTimeout(() => st.classList.add('hidden'), 2500);
            } catch (err) {
                alert("Lỗi lưu thông tin: " + err.message);
            } finally {
                btn.disabled = false; btn.textContent = "Lưu thông tin";
            }
        };

        // Xóa căn hộ
        document.getElementById('btn-delete-unit').onclick = async () => {
            const u = getActiveUnit();
            if (!u) return;
            if (!confirm(`Anh chắc chắn muốn xóa toàn bộ hồ sơ căn ${u.code}?`)) return;
            try {
                await deleteDoc(doc(db, "managed_units", u.id));
                units = units.filter(x => x.id !== u.id);
                detailModal.classList.add('hidden');
                renderDashboard();
            } catch (err) {
                alert("Lỗi xóa: " + err.message);
            }
        };

        // ===== PENDING PREVIEW HELPER =====
        function renderPendingPreviews(containerId, list) {
            const box = document.getElementById(containerId);
            if (!list.length) {
                box.innerHTML = '';
                box.classList.add('hidden');
                return;
            }
            box.classList.remove('hidden');
            box.innerHTML = list.map((url, idx) => `
                <div class="relative w-16 h-16 rounded-xl overflow-hidden border border-brand-dark/15">
                    <img src="${url}" class="w-full h-full object-cover">
                    <button type="button" data-idx="${idx}" class="rm-prev absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-red-600 text-white text-[10px] font-bold cursor-pointer">✕</button>
                </div>
            `).join('');
            box.querySelectorAll('.rm-prev').forEach(b => {
                b.onclick = () => {
                    list.splice(parseInt(b.dataset.idx), 1);
                    renderPendingPreviews(containerId, list);
                };
            });
        }

        // ===== TAB 2: VẤN ĐỀ TỒN ĐỌNG =====
        document.getElementById('issue-images-input').onchange = async (e) => {
            const files = Array.from(e.target.files);
            const urls = await uploadFilesToCloudinary(files, document.getElementById('issue-upload-label'), 'Chọn ảnh');
            pendingIssueImages.push(...urls);
            renderPendingPreviews('issue-preview-grid', pendingIssueImages);
            e.target.value = '';
        };

        document.getElementById('add-issue-form').onsubmit = async (e) => {
            e.preventDefault();
            if (isUploading) return alert("Đợi tải ảnh xong rồi lưu anh nhé!");
            const u = getActiveUnit();
            if (!u) return;
            const text = document.getElementById('issue-text').value.trim();
            if (!text) return;
            const newIssue = {
                id: 'iss_' + Date.now(),
                text,
                status: document.getElementById('issue-status').value,
                dueDate: document.getElementById('issue-due').value || '',
                createdAt: new Date().toLocaleString('vi-VN'),
                images: [...pendingIssueImages]
            };
            const nextIssues = [newIssue, ...(u.issues || [])];
            try {
                await updateDoc(doc(db, "managed_units", u.id), { issues: nextIssues, updatedAt: serverTimestamp() });
                u.issues = nextIssues;
                document.getElementById('add-issue-form').reset();
                pendingIssueImages = [];
                renderPendingPreviews('issue-preview-grid', pendingIssueImages);
                renderIssues();
                refreshDetailHeader();
                renderDashboard();
            } catch (err) {
                alert("Lỗi lưu vấn đề: " + err.message);
            }
        };

        document.getElementById('hide-done-issues').onchange = renderIssues;

        function renderIssues() {
            const u = getActiveUnit();
            if (!u) return;
            const hideDone = document.getElementById('hide-done-issues').checked;
            const order = { todo: 0, doing: 1, done: 2 };
            const list = [...(u.issues || [])]
                .filter(i => !(hideDone && i.status === 'done'))
                .sort((a, b) => (order[a.status] ?? 9) - (order[b.status] ?? 9));

            const box = document.getElementById('issues-list');
            if (!list.length) {
                box.innerHTML = `<div class="bg-white rounded-2xl p-8 text-center text-sm text-brand-dark/55 border border-brand-dark/10">Chưa có vấn đề tồn đọng nào.</div>`;
                return;
            }

            box.innerHTML = list.map(item => {
                const stMap = {
                    todo: { border: 'border-red-300', bg: 'bg-red-50/40', pill: 'bg-red-100 text-red-700', label: '🔴 Chưa làm' },
                    doing: { border: 'border-amber-300', bg: 'bg-amber-50/40', pill: 'bg-amber-100 text-amber-800', label: '🟡 Đang xử lý' },
                    done: { border: 'border-emerald-200', bg: 'bg-emerald-50/30 opacity-80', pill: 'bg-emerald-100 text-emerald-800', label: '🟢 Đã xong' }
                };
                const s = stMap[item.status] || stMap.todo;
                const imgs = item.images || [];
                return `
                    <div class="rounded-2xl p-4 border-2 ${s.border} ${s.bg} space-y-3">
                        <div class="flex flex-wrap items-start justify-between gap-2">
                            <div class="space-y-1 flex-1 min-w-[200px]">
                                <p class="text-sm font-semibold text-brand-dark whitespace-pre-line">${escapeHtml(item.text)}</p>
                                <div class="flex flex-wrap items-center gap-3 text-[11px] text-brand-dark/55">
                                    <span><i data-lucide="clock" class="w-3 h-3 inline mr-0.5"></i> Tạo: ${escapeHtml(item.createdAt || '')}</span>
                                    ${item.dueDate ? `<span class="font-semibold text-brand-accent"><i data-lucide="calendar" class="w-3 h-3 inline mr-0.5"></i> Hẹn: ${escapeHtml(item.dueDate)}</span>` : ''}
                                </div>
                            </div>
                            <div class="flex items-center gap-1.5 shrink-0">
                                <select class="change-issue-status px-2.5 py-1.5 rounded-xl text-xs font-bold border border-brand-dark/15 bg-white cursor-pointer" data-id="${item.id}">
                                    <option value="todo" ${item.status === 'todo' ? 'selected' : ''}>🔴 Chưa làm</option>
                                    <option value="doing" ${item.status === 'doing' ? 'selected' : ''}>🟡 Đang xử lý</option>
                                    <option value="done" ${item.status === 'done' ? 'selected' : ''}>🟢 Đã xong</option>
                                </select>
                                <button type="button" class="del-issue-btn p-1.5 rounded-xl bg-white text-red-600 hover:bg-red-600 hover:text-white border border-brand-dark/10 transition cursor-pointer" data-id="${item.id}">
                                    <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                                </button>
                            </div>
                        </div>
                        ${imgs.length ? `
                            <div class="flex flex-wrap gap-2">
                                ${imgs.map(url => `<img src="${url}" data-caption="${escapeAttr(item.text)}" class="lightbox-trigger w-20 h-20 object-cover rounded-xl border border-brand-dark/15 cursor-pointer hover:opacity-90 transition">`).join('')}
                            </div>
                        ` : ''}
                    </div>
                `;
            }).join('');

            lucide.createIcons();
            box.querySelectorAll('.change-issue-status').forEach(sel => {
                sel.onchange = async () => {
                    const nextIssues = (u.issues || []).map(i => i.id === sel.dataset.id ? { ...i, status: sel.value } : i);
                    await updateDoc(doc(db, "managed_units", u.id), { issues: nextIssues, updatedAt: serverTimestamp() });
                    u.issues = nextIssues;
                    renderIssues();
                    refreshDetailHeader();
                    renderDashboard();
                };
            });
            box.querySelectorAll('.del-issue-btn').forEach(btn => {
                btn.onclick = async () => {
                    if (!confirm("Xóa vấn đề này?")) return;
                    const nextIssues = (u.issues || []).filter(i => i.id !== btn.dataset.id);
                    await updateDoc(doc(db, "managed_units", u.id), { issues: nextIssues, updatedAt: serverTimestamp() });
                    u.issues = nextIssues;
                    renderIssues();
                    refreshDetailHeader();
                    renderDashboard();
                };
            });
            bindLightbox(box);
        }

        // ===== TAB 3: LỊCH SỬ CHO THUÊ =====
        document.getElementById('hist-images-input').onchange = async (e) => {
            const files = Array.from(e.target.files);
            const urls = await uploadFilesToCloudinary(files, document.getElementById('hist-upload-label'), 'Đính kèm ảnh biên bản / hiện trạng');
            pendingHistoryImages.push(...urls);
            renderPendingPreviews('hist-preview-grid', pendingHistoryImages);
            e.target.value = '';
        };

        document.getElementById('add-history-form').onsubmit = async (e) => {
            e.preventDefault();
            if (isUploading) return alert("Đợi tải ảnh xong rồi lưu anh nhé!");
            const u = getActiveUnit();
            if (!u) return;
            const entry = {
                id: 'hist_' + Date.now(),
                tenantName: document.getElementById('hist-tenant-name').value.trim(),
                phone: document.getElementById('hist-phone').value.trim(),
                startDate: document.getElementById('hist-start').value || '',
                endDate: document.getElementById('hist-end').value || '',
                price: document.getElementById('hist-price').value.trim(),
                status: document.getElementById('hist-status').value,
                notes: document.getElementById('hist-notes').value.trim(),
                images: [...pendingHistoryImages]
            };
            const nextHistory = [entry, ...(u.rentalHistory || [])];
            try {
                await updateDoc(doc(db, "managed_units", u.id), { rentalHistory: nextHistory, updatedAt: serverTimestamp() });
                u.rentalHistory = nextHistory;
                document.getElementById('add-history-form').reset();
                pendingHistoryImages = [];
                renderPendingPreviews('hist-preview-grid', pendingHistoryImages);
                renderHistory();
                refreshDetailHeader();
                renderDashboard();
            } catch (err) {
                alert("Lỗi lưu lịch sử: " + err.message);
            }
        };

        function renderHistory() {
            const u = getActiveUnit();
            if (!u) return;
            const list = u.rentalHistory || [];
            const box = document.getElementById('history-list');
            if (!list.length) {
                box.innerHTML = `<div class="bg-white rounded-2xl p-8 text-center text-sm text-brand-dark/55 border border-brand-dark/10">Chưa có lịch sử cho thuê nào được ghi nhận.</div>`;
                return;
            }
            box.innerHTML = list.map(h => {
                const isCurrent = h.status === 'current';
                const cleanPhone = (h.phone || '').replace(/\s+/g, '');
                const imgs = h.images || [];
                return `
                    <div class="bg-white rounded-2xl p-4 sm:p-5 border ${isCurrent ? 'border-emerald-300' : 'border-brand-dark/10'} space-y-2.5">
                        <div class="flex flex-wrap items-start justify-between gap-2">
                            <div class="space-y-1">
                                <div class="flex items-center gap-2 flex-wrap">
                                    <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold ${isCurrent ? 'bg-emerald-100 text-emerald-800' : 'bg-stone-200 text-stone-700'}">${isCurrent ? 'Đang ở' : 'Đã trả nhà'}</span>
                                    <strong class="text-sm text-brand-dark">${escapeHtml(h.tenantName)}</strong>
                                    ${h.phone ? `<a href="https://zalo.me/${cleanPhone}" target="_blank" class="text-xs font-bold text-brand-accent hover:underline">• ${escapeHtml(h.phone)}</a>` : ''}
                                </div>
                                <p class="text-xs text-brand-dark/60">
                                    ${(h.startDate || h.endDate) ? `Thời gian: ${escapeHtml(h.startDate || '...')} → ${escapeHtml(h.endDate || 'Nay')}` : 'Chưa ghi thời gian'}
                                    ${h.price ? ` • <strong>${escapeHtml(h.price)}</strong>` : ''}
                                </p>
                            </div>
                            <div class="flex items-center gap-1.5 shrink-0">
                                <button type="button" class="toggle-hist-status px-2.5 py-1 rounded-xl border border-brand-dark/15 text-[11px] font-semibold hover:bg-brand-light cursor-pointer" data-id="${h.id}">
                                    ${isCurrent ? 'Chuyển Đã trả' : 'Đặt Đang ở'}
                                </button>
                                <button type="button" class="del-hist-btn p-1.5 rounded-xl bg-red-50 text-red-600 hover:bg-red-600 hover:text-white cursor-pointer" data-id="${h.id}">
                                    <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                                </button>
                            </div>
                        </div>
                        ${h.notes ? `<p class="text-xs sm:text-sm text-brand-dark/80 bg-brand-cream/70 p-3 rounded-xl whitespace-pre-line">${escapeHtml(h.notes)}</p>` : ''}
                        ${imgs.length ? `
                            <div class="flex flex-wrap gap-2 pt-1">
                                ${imgs.map(url => `<img src="${url}" data-caption="${escapeAttr('Khách: ' + h.tenantName + (h.notes ? ' — ' + h.notes : ''))}" class="lightbox-trigger w-20 h-20 object-cover rounded-xl border border-brand-dark/15 cursor-pointer hover:opacity-90 transition">`).join('')}
                            </div>
                        ` : ''}
                    </div>
                `;
            }).join('');

            lucide.createIcons();
            box.querySelectorAll('.toggle-hist-status').forEach(b => {
                b.onclick = async () => {
                    const nextHistory = (u.rentalHistory || []).map(h => h.id === b.dataset.id ? { ...h, status: h.status === 'current' ? 'past' : 'current' } : h);
                    await updateDoc(doc(db, "managed_units", u.id), { rentalHistory: nextHistory, updatedAt: serverTimestamp() });
                    u.rentalHistory = nextHistory;
                    renderHistory();
                };
            });
            box.querySelectorAll('.del-hist-btn').forEach(b => {
                b.onclick = async () => {
                    if (!confirm("Xóa đợt lịch sử thuê này?")) return;
                    const nextHistory = (u.rentalHistory || []).filter(h => h.id !== b.dataset.id);
                    await updateDoc(doc(db, "managed_units", u.id), { rentalHistory: nextHistory, updatedAt: serverTimestamp() });
                    u.rentalHistory = nextHistory;
                    renderHistory();
                    refreshDetailHeader();
                    renderDashboard();
                };
            });
            bindLightbox(box);
        }

        // ===== TAB 4: TẤT CẢ ẢNH =====
        document.getElementById('general-photos-input').onchange = async (e) => {
            const u = getActiveUnit();
            if (!u) return;
            const files = Array.from(e.target.files);
            const urls = await uploadFilesToCloudinary(files, document.getElementById('general-upload-label'), 'Thêm ảnh chung');
            if (!urls.length) return;
            const nextPhotos = [...urls, ...(u.generalPhotos || [])];
            await updateDoc(doc(db, "managed_units", u.id), { generalPhotos: nextPhotos, updatedAt: serverTimestamp() });
            u.generalPhotos = nextPhotos;
            e.target.value = '';
            refreshDetailHeader();
            renderAllPhotos();
        };

        function renderAllPhotos() {
            const u = getActiveUnit();
            if (!u) return;
            const container = document.getElementById('all-photos-container');
            const general = u.generalPhotos || [];
            const issuePhotos = [];
            (u.issues || []).forEach(i => (i.images || []).forEach(url => issuePhotos.push({ url, caption: `Vấn đề: ${i.text}` })));
            const histPhotos = [];
            (u.rentalHistory || []).forEach(h => (h.images || []).forEach(url => histPhotos.push({ url, caption: `Khách thuê: ${h.tenantName}` })));

            let html = '';
            if (general.length) {
                html += `
                    <div class="space-y-2.5">
                        <h4 class="text-xs font-bold uppercase tracking-wider text-brand-dark/60">Ảnh chung (${general.length})</h4>
                        <div class="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
                            ${general.map((url, idx) => `
                                <div class="relative aspect-square rounded-xl overflow-hidden border border-brand-dark/10 group">
                                    <img src="${url}" data-caption="Ảnh chung căn ${escapeAttr(u.code)}" class="lightbox-trigger w-full h-full object-cover cursor-pointer">
                                    <button type="button" data-idx="${idx}" class="del-gen-photo absolute top-1 right-1 w-6 h-6 rounded-full bg-red-600 text-white text-xs opacity-90 hover:opacity-100 cursor-pointer">✕</button>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                `;
            }
            if (issuePhotos.length) {
                html += `
                    <div class="space-y-2.5">
                        <h4 class="text-xs font-bold uppercase tracking-wider text-brand-dark/60">Ảnh từ Vấn đề tồn đọng (${issuePhotos.length})</h4>
                        <div class="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
                            ${issuePhotos.map(p => `
                                <div class="aspect-square rounded-xl overflow-hidden border border-brand-dark/10">
                                    <img src="${p.url}" data-caption="${escapeAttr(p.caption)}" class="lightbox-trigger w-full h-full object-cover cursor-pointer">
                                </div>
                            `).join('')}
                        </div>
                    </div>
                `;
            }
            if (histPhotos.length) {
                html += `
                    <div class="space-y-2.5">
                        <h4 class="text-xs font-bold uppercase tracking-wider text-brand-dark/60">Ảnh từ Lịch sử cho thuê (${histPhotos.length})</h4>
                        <div class="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
                            ${histPhotos.map(p => `
                                <div class="aspect-square rounded-xl overflow-hidden border border-brand-dark/10">
                                    <img src="${p.url}" data-caption="${escapeAttr(p.caption)}" class="lightbox-trigger w-full h-full object-cover cursor-pointer">
                                </div>
                            `).join('')}
                        </div>
                    </div>
                `;
            }

            container.innerHTML = html || `<div class="bg-white rounded-2xl p-8 text-center text-sm text-brand-dark/55 border border-brand-dark/10">Căn hộ này chưa có hình ảnh nào.</div>`;
            container.querySelectorAll('.del-gen-photo').forEach(b => {
                b.onclick = async (e) => {
                    e.stopPropagation();
                    if (!confirm("Xóa ảnh chung này?")) return;
                    const nextPhotos = [...(u.generalPhotos || [])];
                    nextPhotos.splice(parseInt(b.dataset.idx), 1);
                    await updateDoc(doc(db, "managed_units", u.id), { generalPhotos: nextPhotos, updatedAt: serverTimestamp() });
                    u.generalPhotos = nextPhotos;
                    refreshDetailHeader();
                    renderAllPhotos();
                };
            });
            bindLightbox(container);
        }

        // ===== LIGHTBOX =====
        const lightbox = document.getElementById('lightbox-modal');
        document.getElementById('close-lightbox').onclick = () => lightbox.classList.add('hidden');
        lightbox.onclick = (e) => { if (e.target === lightbox) lightbox.classList.add('hidden'); };
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                lightbox.classList.add('hidden');
                newUnitModal.classList.add('hidden');
                detailModal.classList.add('hidden');
            }
        });

        function bindLightbox(root) {
            root.querySelectorAll('.lightbox-trigger').forEach(img => {
                img.onclick = () => {
                    document.getElementById('lightbox-img').src = img.src;
                    document.getElementById('lightbox-caption').textContent = img.dataset.caption || '';
                    lightbox.classList.remove('hidden');
                };
            });
        }

        function escapeHtml(str) {
            return String(str || '').replace(/[&<>"']/g, s => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[s]));
        }
        function escapeAttr(str) {
            return escapeHtml(str).replace(/\n/g, ' ');
        }
