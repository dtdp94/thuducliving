import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getFirestore, collection, addDoc, getDocs, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

const ELECTRICITY_RATE = 3800;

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
let savedIds = JSON.parse(localStorage.getItem('tdl_saved_ids') || '[]');
let currentFilter = 'all';
let currentSearchQuery = '';
let onlyAvailable = false;

lucide.createIcons();

const updateSavedBadge = () => {
    document.getElementById('saved-count-badge').textContent = savedIds.length;
};
updateSavedBadge();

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
    const mainImg = document.getElementById('modal-img');
    mainImg.src = images[0] || 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=800&q=80';

    const thumbsContainer = document.getElementById('modal-thumbs');
    if (images.length > 1) {
        thumbsContainer.classList.remove('hidden');
        thumbsContainer.innerHTML = images.map((url, idx) => `<img src="${url}" class="w-16 h-12 object-cover rounded-lg cursor-pointer border-2 ${idx === 0 ? 'border-brand-accent' : 'border-transparent'} thumb-selector shrink-0">`).join('');
        thumbsContainer.querySelectorAll('.thumb-selector').forEach(img => {
            img.onclick = () => {
                mainImg.src = img.src;
                thumbsContainer.querySelectorAll('.thumb-selector').forEach(i => i.classList.replace('border-brand-accent', 'border-transparent'));
                img.classList.replace('border-transparent', 'border-brand-accent');
            };
        });
    } else {
        thumbsContainer.classList.add('hidden');
    }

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
    if (e.key === 'Escape') {
        closeDetailModal();
        document.getElementById('saved-modal').classList.add('hidden');
    }
});

loadProperties();
