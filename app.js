import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getFirestore, collection, addDoc, getDocs, deleteDoc, updateDoc, doc, serverTimestamp, onSnapshot, query, orderBy } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";

const CLOUDINARY_CLOUD_NAME = "r3ly0r6a";
const CLOUDINARY_UPLOAD_PRESET = "thuduc_upload";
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
const auth = getAuth(app);

let properties = [], uploadedImages = [], uploadedVideo = "", isUploading = false;
let activeModalItem = null, currentEstimatedTotal = 0;
let savedIds = JSON.parse(localStorage.getItem('tdl_saved_ids') || '[]');
let currentUser = null, currentFilter = 'all', currentSearchQuery = '', onlyAvailable = false;
let unsubscribeLeads = null;

lucide.createIcons();

const updateSavedBadge = () => { document.getElementById('saved-count-badge').textContent = savedIds.length; };
updateSavedBadge();

// Upload Cloudinary
const mediaInput = document.getElementById('media-file-input');
const uploadStatus = document.getElementById('upload-status');
const uploadStatusText = document.getElementById('upload-status-text');
const mediaPreviewBox = document.getElementById('uploaded-media-preview');

mediaInput.onchange = async (e) => {
    const files = Array.from(e.target.files);
    if (!files.length) return;
    isUploading = true;
    uploadStatus.classList.remove('hidden');
    for (let i = 0; i < files.length; i++) {
        const file = files[i], isVideo = file.type.startsWith('video/');
        uploadStatusText.textContent = `Đang tải lên (${i + 1}/${files.length}): ${file.name}...`;
        const formData = new FormData();
        formData.append('file', file);
        formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);
        try {
            const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/${isVideo ? 'video' : 'image'}/upload`, { method: 'POST', body: formData });
            const data = await res.json();
            if (data.secure_url) isVideo ? (uploadedVideo = data.secure_url) : uploadedImages.push(data.secure_url);
        } catch (err) { alert(`Lỗi tải file: ${err.message}`); }
    }
    isUploading = false;
    uploadStatus.classList.add('hidden');
    mediaInput.value = '';
    renderMediaPreviews();
};

function renderMediaPreviews() {
    mediaPreviewBox.innerHTML = '';
    if (uploadedVideo) {
        const d = document.createElement('div');
        d.className = "relative rounded-xl overflow-hidden border-2 border-brand-accent bg-black aspect-square";
        d.innerHTML = `<video src="${uploadedVideo}" class="w-full h-full object-cover opacity-80"></video><span class="absolute top-1.5 left-1.5 px-2 py-0.5 rounded bg-brand-accent text-white text-[10px] font-bold">VIDEO</span><button type="button" id="remove-video-btn" class="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-red-600 text-white text-xs cursor-pointer">✕</button>`;
        mediaPreviewBox.appendChild(d);
        document.getElementById('remove-video-btn').onclick = () => { uploadedVideo = ""; renderMediaPreviews(); };
    }
    uploadedImages.forEach((url, idx) => {
        const d = document.createElement('div');
        d.className = `relative rounded-xl overflow-hidden border-2 ${idx === 0 ? 'border-brand-dark' : 'border-brand-dark/15'} aspect-square`;
        d.innerHTML = `<img src="${url}" class="w-full h-full object-cover">${idx === 0 ? `<span class="absolute bottom-0 inset-x-0 bg-brand-dark/85 text-white text-[10px] text-center py-0.5 font-semibold">Ảnh bìa</span>` : `<button type="button" data-idx="${idx}" class="set-cover-btn absolute bottom-1 inset-x-1 bg-white/90 text-brand-dark text-[10px] py-0.5 rounded font-semibold cursor-pointer">Đặt làm bìa</button>`}<button type="button" data-idx="${idx}" class="remove-img-btn absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-red-600 text-white text-xs cursor-pointer">✕</button>`;
        mediaPreviewBox.appendChild(d);
    });
    document.querySelectorAll('.remove-img-btn').forEach(b => b.onclick = () => { uploadedImages.splice(parseInt(b.dataset.idx), 1); renderMediaPreviews(); });
    document.querySelectorAll('.set-cover-btn').forEach(b => b.onclick = () => { const [s] = uploadedImages.splice(parseInt(b.dataset.idx), 1); uploadedImages.unshift(s); renderMediaPreviews(); });
}

async function loadProperties() {
    const loadingEl = document.getElementById('loading-state');
    loadingEl.classList.remove('hidden');
    try {
        const snapshot = await getDocs(collection(db, "apartments"));
        properties = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
        properties.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
    } catch (err) { console.error("Lỗi tải dữ liệu:", err); }
    finally { loadingEl.classList.add('hidden'); renderProperties(); }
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

    if (filtered.length === 0) { emptyState.classList.remove('hidden'); return; }
    emptyState.classList.add('hidden');

    filtered.forEach(item => {
        const displayType = item.bedrooms || item.type || 'Căn hộ';
        const coverImg = (item.images && item.images.length > 0) ? item.images[0] : item.image;
        const isSaved = savedIds.includes(item.id), isRented = item.status === 'rented';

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
                ${currentUser ? `
                <button class="toggle-status-btn p-2.5 rounded-xl ${isRented ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'} transition cursor-pointer" data-id="${item.id}" title="Đổi trạng thái">
                    <i data-lucide="${isRented ? 'rotate-ccw' : 'check-circle-2'}" class="w-4 h-4"></i>
                </button>
                <button class="delete-prop-btn p-2.5 rounded-xl bg-red-50 text-red-600 hover:bg-red-600 hover:text-white transition cursor-pointer" data-id="${item.id}">
                    <i data-lucide="trash-2" class="w-4 h-4"></i>
                </button>` : ''}
            </div>
        `;
        grid.appendChild(card);
    });

    lucide.createIcons();
    document.querySelectorAll('.view-detail-trigger').forEach(b => b.onclick = () => openDetailModal(b.dataset.id, false));
    document.querySelectorAll('.open-calc-trigger').forEach(b => b.onclick = () => openDetailModal(b.dataset.id, true));
    document.querySelectorAll('.toggle-save-btn').forEach(b => b.onclick = (e) => { e.stopPropagation(); toggleSaved(b.dataset.id); });
    document.querySelectorAll('.toggle-status-btn').forEach(b => b.onclick = () => togglePropertyStatus(b.dataset.id));
    document.querySelectorAll('.delete-prop-btn').forEach(b => b.onclick = () => deleteProperty(b.dataset.id));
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

// TÍNH THỬ GIÁ PHÒNG HÀNG THÁNG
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
    if (item.video && item.video.trim() !== '') { videoEl.src = item.video; videoWrapper.classList.remove('hidden'); }
    else { videoEl.pause(); videoEl.src = ''; videoWrapper.classList.add('hidden'); }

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
    } else thumbsContainer.classList.add('hidden');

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
document.getElementById('login-modal').onclick = (e) => {
    if (e.target === e.currentTarget) e.currentTarget.classList.add('hidden');
};
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        closeDetailModal();
        document.getElementById('saved-modal').classList.add('hidden');
        document.getElementById('login-modal').classList.add('hidden');
    }
});

// Hộp thư khách hàng Real-time cho Admin
function listenToLeads() {
    const q = query(collection(db, "leads"), orderBy("createdAt", "desc"));
    unsubscribeLeads = onSnapshot(q, (snapshot) => {
        const leads = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
        const unreadCount = leads.filter(l => l.status === 'new').length;
        document.getElementById('admin-unread-pill').textContent = `${unreadCount} mới`;
        const navBadge = document.getElementById('nav-leads-badge');
        if (unreadCount > 0) {
            document.getElementById('nav-new-leads-count').textContent = unreadCount;
            navBadge.classList.remove('hidden');
            navBadge.classList.add('flex');
        } else {
            navBadge.classList.add('hidden');
            navBadge.classList.remove('flex');
        }
        const listEl = document.getElementById('leads-list'), emptyEl = document.getElementById('leads-empty');
        if (leads.length === 0) { emptyEl.classList.remove('hidden'); listEl.innerHTML = ''; return; }
        emptyEl.classList.add('hidden');

        listEl.innerHTML = leads.map(lead => {
            const isNew = lead.status === 'new';
            const timeStr = lead.createdAt?.toDate ? lead.createdAt.toDate().toLocaleString('vi-VN') : 'Vừa xong';
            const cleanPhone = (lead.phone || '').replace(/\s+/g, '');
            return `
                <div class="p-4 rounded-2xl border ${isNew ? 'bg-amber-50/70 border-brand-accent/40' : 'bg-brand-cream/60 border-brand-dark/10'} flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div class="space-y-1">
                        <div class="flex items-center gap-2 flex-wrap">
                            ${isNew ? `<span class="px-2 py-0.5 rounded bg-brand-accent text-white text-[10px] font-bold uppercase">Mới</span>` : `<span class="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold">Đã gọi</span>`}
                            <strong class="text-sm text-brand-dark">${lead.name}</strong>
                            <span class="text-sm font-bold text-brand-accent">• ${lead.phone}</span>
                            <span class="text-[11px] text-brand-dark/50">(${timeStr})</span>
                        </div>
                        <p class="text-xs text-brand-dark/75">Quan tâm: <strong>${lead.propertyTitle || 'Căn hộ'}</strong></p>
                    </div>
                    <div class="flex items-center gap-2 shrink-0">
                        <a href="tel:${cleanPhone}" class="px-3 py-1.5 rounded-xl bg-brand-dark text-white text-xs font-semibold hover:bg-brand-green transition">Gọi ngay</a>
                        <a href="https://zalo.me/${cleanPhone}" target="_blank" class="px-3 py-1.5 rounded-xl bg-brand-accent text-white text-xs font-semibold hover:bg-brand-accent/90 transition">Zalo</a>
                        <button type="button" class="toggle-lead-btn px-3 py-1.5 rounded-xl border border-brand-dark/20 text-xs font-medium hover:bg-white transition cursor-pointer" data-id="${lead.id}" data-status="${lead.status}">${isNew ? 'Đánh dấu đã gọi' : 'Mở lại'}</button>
                        <button type="button" class="delete-lead-btn p-1.5 rounded-xl bg-red-50 text-red-600 hover:bg-red-600 hover:text-white transition cursor-pointer" data-id="${lead.id}"><i data-lucide="trash-2" class="w-4 h-4"></i></button>
                    </div>
                </div>
            `;
        }).join('');
        lucide.createIcons();
        listEl.querySelectorAll('.toggle-lead-btn').forEach(btn => btn.onclick = async () => updateDoc(doc(db, "leads", btn.dataset.id), { status: btn.dataset.status === 'new' ? 'contacted' : 'new' }));
        listEl.querySelectorAll('.delete-lead-btn').forEach(btn => btn.onclick = async () => { if (confirm("Xóa thông tin khách này?")) await deleteDoc(doc(db, "leads", btn.dataset.id)); });
    });
}

// Auth & CRUD
const loginModal = document.getElementById('login-modal');
document.getElementById('open-login-modal').onclick = () => loginModal.classList.remove('hidden');
document.getElementById('close-login-modal').onclick = () => loginModal.classList.add('hidden');

onAuthStateChanged(auth, (user) => {
    currentUser = user;
    document.getElementById('admin-panel').classList.toggle('hidden', !user);
    document.getElementById('open-login-modal').textContent = user ? "Đang đăng nhập (Admin)" : "Quản trị viên";
    if (user) listenToLeads();
    else if (unsubscribeLeads) { unsubscribeLeads(); unsubscribeLeads = null; document.getElementById('nav-leads-badge').classList.add('hidden'); }
    renderProperties();
});

document.getElementById('login-form').onsubmit = async (e) => {
    e.preventDefault();
    try {
        await signInWithEmailAndPassword(auth, document.getElementById('login-email').value, document.getElementById('login-password').value);
        loginModal.classList.add('hidden');
    } catch {
        const err = document.getElementById('login-error');
        err.textContent = "Sai email hoặc mật khẩu!";
        err.classList.remove('hidden');
    }
};
document.getElementById('btn-logout').onclick = () => signOut(auth);

function getFormData() {
    return {
        project: document.getElementById('prop-project').value.trim(),
        location: document.getElementById('prop-location').value.trim(),
        unitCode: document.getElementById('prop-unit-code').value.trim(),
        block: document.getElementById('prop-block').value.trim(),
        floor: document.getElementById('prop-floor').value.trim(),
        showUnit: document.getElementById('prop-show-unit').checked,
        area: parseInt(document.getElementById('prop-area').value) || '',
        bedrooms: document.getElementById('prop-bedrooms').value,
        bathrooms: document.getElementById('prop-bathrooms').value,
        furniture: document.getElementById('prop-furniture').value,
        balcony: document.getElementById('prop-balcony').value,
        door: document.getElementById('prop-door').value,
        corner: document.getElementById('prop-corner').checked,
        image: uploadedImages[0] || '',
        images: [...uploadedImages],
        video: uploadedVideo,
        title: document.getElementById('prop-title').value.trim(),
        price: parseFloat(document.getElementById('prop-price').value) || '',
        deposit: document.getElementById('prop-deposit').value.trim(),
        desc: document.getElementById('prop-desc').value.trim(),
        status: 'available'
    };
}

document.getElementById('btn-preview-prop').onclick = () => showModalWithData(getFormData(), false);

document.getElementById('add-property-form').onsubmit = async (e) => {
    e.preventDefault();
    if (isUploading) return alert("Chờ tải ảnh/video xong rồi mới đăng tin anh nhé!");
    if (uploadedImages.length === 0) return alert("Anh vui lòng chọn ít nhất 1 ảnh nhé!");
    const btn = document.getElementById('btn-submit-prop');
    btn.disabled = true; btn.textContent = "Đang đăng tin...";
    try {
        const data = getFormData();
        data.createdAt = serverTimestamp();
        await addDoc(collection(db, "apartments"), data);
        document.getElementById('add-property-form').reset();
        uploadedImages = []; uploadedVideo = ""; renderMediaPreviews();
        await loadProperties();
        alert("Đã đăng tin thành công!");
    } catch (err) { alert("Lỗi: " + err.message); }
    finally { btn.disabled = false; btn.textContent = "Đăng tin"; }
};

async function togglePropertyStatus(id) {
    const item = properties.find(p => p.id === id);
    if (!item) return;
    const nextStatus = item.status === 'rented' ? 'available' : 'rented';
    await updateDoc(doc(db, "apartments", id), { status: nextStatus });
    item.status = nextStatus;
    renderProperties();
}

async function deleteProperty(id) {
    if (!confirm("Anh chắc chắn muốn xóa căn này?")) return;
    await deleteDoc(doc(db, "apartments", id));
    await loadProperties();
}

loadProperties();
