// VnNews PWA - Complete Offline Version
let deferredPrompt;
let isOnline = navigator.onLine;

// Hide loading screen
setTimeout(() => {
    const loading = document.getElementById('loading');
    if (loading) loading.style.display = 'none';
}, 1000);

// Online/Offline status detection
function updateOnlineStatus() {
    isOnline = navigator.onLine;
    const statusIndicator = document.getElementById('online-status');
    const refreshBtn = document.getElementById('refresh-btn');
    
    if (statusIndicator) {
        if (isOnline) {
            statusIndicator.innerHTML = '🟢 Online';
            statusIndicator.className = 'online-status online';
            showToast('🌐 Đã kết nối internet');
        } else {
            statusIndicator.innerHTML = '🔴 Offline';
            statusIndicator.className = 'online-status offline';
            showToast('📱 Chế độ offline - Đọc tin đã lưu');
        }
    }
    
    // Update refresh button
    if (refreshBtn) {
        if (isOnline) {
            refreshBtn.innerHTML = '🔄 Làm mới';
            refreshBtn.disabled = false;
        } else {
            refreshBtn.innerHTML = '📱 Offline';
            refreshBtn.disabled = true;
        }
    }
}

// Listen for online/offline events
window.addEventListener('online', updateOnlineStatus);
window.addEventListener('offline', updateOnlineStatus);

// Install PWA
window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    
    const installBtn = document.getElementById('install-btn');
    if (installBtn) {
        installBtn.innerHTML = '📥 Cài đặt ngay';
        installBtn.style.background = '#4CAF50';
    }
});

// Install button click
document.addEventListener('DOMContentLoaded', () => {
    // Initialize online status
    updateOnlineStatus();
    
    // Cache news data for offline reading
    cacheNewsData();
    
    const installBtn = document.getElementById('install-btn');
    if (installBtn) {
        installBtn.onclick = async () => {
            if (deferredPrompt) {
                try {
                    deferredPrompt.prompt();
                    const { outcome } = await deferredPrompt.userChoice;
                    if (outcome === 'accepted') {
                        showToast('🎉 Cài đặt thành công!');
                        installBtn.innerHTML = '✅ Đã cài đặt';
                    }
                } catch (error) {
                    showToast('Chrome: Menu ⋮ → "Cài đặt VnNews"');
                }
            } else {
                showToast('Chrome: Menu ⋮ → "Cài đặt VnNews"');
            }
        };
    }

    // Refresh button
    const refreshBtn = document.getElementById('refresh-btn');
    if (refreshBtn) {
        refreshBtn.onclick = () => {
            if (isOnline) {
                showToast('✅ Đã làm mới tin tức');
                // In real app, this would fetch new data
                cacheNewsData();
            } else {
                showToast('📱 Không có kết nối - Hiển thị tin đã lưu');
                loadOfflineNews();
            }
        };
    }

    // Notification button
    const notificationBtn = document.getElementById('notification-btn');
    if (notificationBtn) {
        notificationBtn.onclick = async () => {
            if ('Notification' in window) {
                const permission = await Notification.requestPermission();
                if (permission === 'granted') {
                    new Notification('🎉 VnNews', {
                        body: 'Đã bật thông báo tin tức!'
                    });
                    showToast('✅ Đã bật thông báo');
                } else {
                    showToast('❌ Cần cấp quyền thông báo');
                }
            } else {
                showToast('❌ Trình duyệt không hỗ trợ thông báo');
            }
        };
    }

    // Saved articles button
    const savedBtn = document.getElementById('saved-btn');
    if (savedBtn) {
        savedBtn.onclick = () => {
            showSavedArticles();
        };
    }

    // Navigation and filtering
    document.querySelectorAll('.nav-link').forEach(link => {
        link.onclick = (e) => {
            e.preventDefault();
            
            // Remove active class from all links
            document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
            
            // Add active class to clicked link
            link.classList.add('active');
            
            // Filter news by category
            const category = link.getAttribute('data-category');
            filterNewsByCategory(category);
            
            showToast(`Đã chuyển sang: ${link.textContent}`);
        };
    });
});

// Toast notification
function showToast(message) {
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `${message} <button onclick="this.parentElement.remove()" style="background:none;border:none;color:#666;cursor:pointer;margin-left:1rem;">✕</button>`;
    
    const container = document.getElementById('toast-container');
    if (container) {
        container.appendChild(toast);
        setTimeout(() => {
            if (toast.parentElement) {
                toast.remove();
            }
        }, 5000);
    }
}

// Register Service Worker
if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js')
        .then(() => {
            console.log('✅ Service Worker registered');
            showToast('📱 App sẵn sàng hoạt động offline');
        })
        .catch(error => console.error('❌ SW registration failed:', error));
}

// Cache news data for offline reading
function cacheNewsData() {
    const newsDataToCache = {
        articles: newsData,
        categories: ['all', 'thoi-su', 'kinh-te', 'the-thao', 'giai-tri', 'cong-nghe'],
        lastUpdated: new Date().toISOString()
    };
    
    localStorage.setItem('cachedNewsData', JSON.stringify(newsDataToCache));
    console.log('📱 News data cached for offline reading');
}

// Load offline news when no internet
function loadOfflineNews() {
    const cachedData = localStorage.getItem('cachedNewsData');
    if (cachedData) {
        const data = JSON.parse(cachedData);
        showToast(`📱 Hiển thị tin offline (cập nhật: ${new Date(data.lastUpdated).toLocaleString('vi-VN')})`);
        // News is already displayed, just show confirmation
    } else {
        showToast('❌ Chưa có tin tức offline - Cần kết nối internet lần đầu');
    }
}

// Filter news by category
function filterNewsByCategory(category) {
    const newsItems = document.querySelectorAll('.news-item');
    let visibleCount = 0;
    
    newsItems.forEach(item => {
        item.classList.remove('hidden');
        item.style.display = '';
        
        if (category === 'all') {
            item.style.display = 'block';
            visibleCount++;
        } else {
            const itemCategory = item.querySelector('.news-category').textContent.toLowerCase().trim();
            const categoryMap = {
                'thoi-su': 'thời sự',
                'kinh-te': 'kinh tế', 
                'the-thao': 'thể thao',
                'giai-tri': 'giải trí',
                'cong-nghe': 'công nghệ'
            };
            
            if (itemCategory === categoryMap[category]) {
                item.style.display = 'block';
                visibleCount++;
            } else {
                item.style.display = 'none';
                item.classList.add('hidden');
            }
        }
    });
    
    // Show count of filtered items
    const categoryName = category === 'all' ? 'Tất cả tin tức' : document.querySelector(`[data-category="${category}"]`).textContent.trim();
    showToast(`📂 ${categoryName}: ${visibleCount} bài báo`);
    
    // Smooth scroll to news section
    document.getElementById('news-list').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// Save article to localStorage
function saveArticle(newsId) {
    const news = newsData[newsId];
    if (!news) return;
    
    let savedArticles = JSON.parse(localStorage.getItem('savedArticles') || '[]');
    
    // Check if already saved
    if (savedArticles.find(article => article.id === newsId)) {
        showToast('📚 Bài báo đã được lưu trước đó');
        return;
    }
    
    savedArticles.push({
        id: newsId,
        title: news.title,
        category: news.category,
        date: news.date,
        savedAt: new Date().toLocaleString('vi-VN')
    });
    
    localStorage.setItem('savedArticles', JSON.stringify(savedArticles));
    showToast('💾 Đã lưu bài báo thành công!');
}

// Share article
function shareArticle(newsId) {
    const news = newsData[newsId];
    if (!news) return;
    
    const shareText = `📰 ${news.title}\n\n${news.category} - ${news.date}\nĐọc trên VnNews: ${window.location.href}`;
    
    const shareData = {
        title: `VnNews: ${news.title}`,
        text: shareText,
        url: window.location.href
    };
    
    // Try native sharing first (mobile)
    if (navigator.share && navigator.canShare && navigator.canShare(shareData)) {
        navigator.share(shareData).then(() => {
            showToast('📤 Đã chia sẻ thành công!');
        }).catch((error) => {
            console.log('Share failed:', error);
            copyToClipboard(shareText);
        });
    } else {
        // Fallback to clipboard
        copyToClipboard(shareText);
    }
}

// Copy to clipboard
function copyToClipboard(text) {
    if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(() => {
            showToast('📋 Đã sao chép nội dung chia sẻ!');
        }).catch(() => {
            fallbackCopyTextToClipboard(text);
        });
    } else {
        fallbackCopyTextToClipboard(text);
    }
}

// Fallback copy function
function fallbackCopyTextToClipboard(text) {
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.position = 'fixed';
    textArea.style.left = '-999999px';
    textArea.style.top = '-999999px';
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    
    try {
        const successful = document.execCommand('copy');
        if (successful) {
            showToast('📋 Đã sao chép nội dung chia sẻ!');
        } else {
            showToast('❌ Không thể sao chép. Hãy sao chép thủ công.');
        }
    } catch (err) {
        showToast('❌ Không thể sao chép. Hãy sao chép thủ công.');
    }
    
    document.body.removeChild(textArea);
}

// News data for modal display
const newsData = {
    1: {
        title: "Chính phủ công bố chính sách mới hỗ trợ doanh nghiệp",
        image: "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?w=800&h=400&fit=crop&crop=center",
        category: "Thời sự",
        author: "Nguyễn Văn A",
        date: "10/12/2024",
        content: `
            <h3>Chính sách hỗ trợ toàn diện</h3>
            <p>Chính phủ vừa công bố gói chính sách hỗ trợ doanh nghiệp nhỏ và vừa với tổng giá trị lên đến 50.000 tỷ đồng. Đây được đánh giá là một trong những gói hỗ trợ lớn nhất từ trước đến nay.</p>
            
            <h3>Các ưu đãi chính</h3>
            <ul>
                <li>Giảm 50% thuế thu nhập doanh nghiệp trong 2 năm</li>
                <li>Hỗ trợ vay vốn với lãi suất ưu đãi 0%</li>
                <li>Miễn phí các thủ tục hành chính</li>
                <li>Đào tạo miễn phí nhân lực</li>
            </ul>
            
            <p>Theo Thủ tướng Chính phủ, chính sách này nhằm thúc đẩy sự phát triển của khu vực doanh nghiệp tư nhân, tạo động lực cho nền kinh tế trong giai đoạn phục hồi sau đại dịch.</p>
            
            <h3>Thời gian áp dụng</h3>
            <p>Chính sách sẽ có hiệu lực từ ngày 1/1/2025 và kéo dài trong 3 năm. Các doanh nghiệp có thể nộp hồ sơ đăng ký từ ngày 15/12/2024.</p>
        `
    },
    2: {
        title: "Thị trường chứng khoán Việt Nam tăng trưởng mạnh",
        image: "https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?w=800&h=400&fit=crop&crop=center",
        category: "Kinh tế",
        author: "Trần Thị B",
        date: "10/12/2024",
        content: `
            <h3>Tăng trưởng ấn tượng</h3>
            <p>Chỉ số VN-Index đã tăng 15% trong tháng qua, đạt mức cao nhất trong năm 2024. Khối lượng giao dịch trung bình đạt 800 triệu cổ phiếu mỗi phiên.</p>
            
            <h3>Các yếu tố thúc đẩy</h3>
            <ul>
                <li>Dòng vốn ngoại liên tục đổ vào thị trường</li>
                <li>Kết quả kinh doanh quý 4 khả quan</li>
                <li>Chính sách hỗ trợ từ Chính phủ</li>
                <li>Triển vọng kinh tế tích cực năm 2025</li>
            </ul>
            
            <p>Các chuyên gia dự báo thị trường sẽ tiếp tục duy trì đà tăng trưởng trong những tháng tới, với mục tiêu VN-Index có thể đạt 1.400 điểm vào cuối năm 2025.</p>
            
            <h3>Khuyến nghị đầu tư</h3>
            <p>Các nhà đầu tư nên tập trung vào các cổ phiếu ngân hàng, bất động sản và công nghệ - những ngành được dự báo sẽ dẫn dắt thị trường trong thời gian tới.</p>
        `
    },
    3: {
        title: "Đội tuyển Việt Nam chuẩn bị cho trận đấu quan trọng",
        image: "https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=800&h=400&fit=crop&crop=center",
        category: "Thể thao",
        author: "Lê Văn C",
        date: "10/12/2024",
        content: `
            <h3>Chuẩn bị kỹ lưỡng</h3>
            <p>Đội tuyển Việt Nam đang tích cực chuẩn bị cho trận đấu quan trọng tại vòng loại World Cup 2026. HLV Philippe Troussier đã triệu tập 28 cầu thủ xuất sắc nhất.</p>
            
            <h3>Danh sách cầu thủ</h3>
            <ul>
                <li>Thủ môn: Đặng Văn Lâm, Nguyễn Filip</li>
                <li>Hậu vệ: Đoàn Văn Hậu, Bùi Hoàng Việt Anh</li>
                <li>Tiền vệ: Nguyễn Hoàng Đức, Phan Tuấn Tài</li>
                <li>Tiền đạo: Nguyễn Tiến Linh, Nguyễn Văn Toàn</li>
            </ul>
            
            <p>Đội tuyển sẽ có 2 tuần tập luyện tại Trung tâm đào tạo PVF trước khi lên đường sang Thái Lan thi đấu.</p>
            
            <h3>Mục tiêu</h3>
            <p>Với sự chuẩn bị kỹ lưỡng và tinh thần quyết tâm cao, đội tuyển Việt Nam đặt mục tiêu giành chiến thắng để duy trì hy vọng góp mặt tại World Cup 2026.</p>
        `
    },
    4: {
        title: "Phim Việt Nam giành giải thưởng quốc tế",
        image: "https://images.unsplash.com/photo-1440404653325-ab127d49abc1?w=800&h=400&fit=crop&crop=center",
        category: "Giải trí",
        author: "Phạm Thị D",
        date: "10/12/2024",
        content: `
            <h3>Thành công rực rỡ</h3>
            <p>Bộ phim "Đất rừng phương Nam" của đạo diễn Nguyễn Quang Dũng vừa giành giải "Phim hay nhất" tại Liên hoan phim châu Á - Thái Bình Dương 2024.</p>
            
            <h3>Nội dung phim</h3>
            <p>Phim kể về cuộc sống của những người dân miền Nam trong thời kỳ kháng chiến, với những thông điệp sâu sắc về tình yêu quê hương, đất nước.</p>
            
            <h3>Dàn diễn viên</h3>
            <ul>
                <li>Trấn Thành - vai An</li>
                <li>Hồng Ánh - vai Mẹ An</li>
                <li>Lê Khanh - vai Cô Ba</li>
                <li>Trường Giang - vai Tư Mười</li>
            </ul>
            
            <p>Đây là lần thứ 3 điện ảnh Việt Nam giành giải thưởng tại liên hoan phim quốc tế trong năm 2024, khẳng định vị thế ngày càng cao của nền điện ảnh nước nhà.</p>
            
            <h3>Kế hoạch phát hành</h3>
            <p>Phim dự kiến được công chiếu rộng rãi tại Việt Nam từ ngày 25/12/2024 và sẽ được phát hành tại các nước trong khu vực vào năm 2025.</p>
        `
    },
    5: {
        title: "Công nghệ AI được ứng dụng rộng rãi trong giáo dục",
        image: "https://images.unsplash.com/photo-1677442136019-21780ecad995?w=800&h=400&fit=crop&crop=center",
        category: "Công nghệ",
        author: "Nguyễn Văn A",
        date: "10/12/2024",
        content: `
            <h3>Cuộc cách mạng giáo dục</h3>
            <p>Bộ Giáo dục và Đào tạo vừa công bố kế hoạch ứng dụng trí tuệ nhân tạo (AI) vào hệ thống giáo dục quốc gia, với mục tiêu cá nhân hóa việc học tập cho từng học sinh.</p>
            
            <h3>Các ứng dụng chính</h3>
            <ul>
                <li>Hệ thống học tập thích ứng cá nhân</li>
                <li>Chatbot hỗ trợ giải đáp thắc mắc</li>
                <li>Phân tích dữ liệu học tập</li>
                <li>Tự động chấm bài và đánh giá</li>
            </ul>
            
            <p>Theo kế hoạch, 1000 trường học sẽ được triển khai thí điểm trong năm học 2024-2025, trước khi mở rộng ra toàn quốc.</p>
            
            <h3>Lợi ích mang lại</h3>
            <p>AI sẽ giúp giáo viên tiết kiệm thời gian, tập trung vào việc hướng dẫn và phát triển kỹ năng mềm cho học sinh. Đồng thời, học sinh sẽ có trải nghiệm học tập phù hợp với năng lực và sở thích cá nhân.</p>
            
            <h3>Thách thức</h3>
            <p>Việc đào tạo giáo viên sử dụng công nghệ AI và đảm bảo an toàn dữ liệu học sinh là những thách thức lớn cần được giải quyết trong quá trình triển khai.</p>
        `
    },
    6: {
        title: "Kinh tế số Việt Nam phát triển vượt bậc",
        image: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=800&h=400&fit=crop&crop=center",
        category: "Kinh tế",
        author: "Trần Thị B",
        date: "10/12/2024",
        content: `
            <h3>Tăng trưởng mạnh mẽ</h3>
            <p>Theo báo cáo mới nhất của Bộ Thông tin và Truyền thông, kinh tế số Việt Nam đạt quy mô 31,3 tỷ USD trong năm 2024, tăng 25% so với năm trước.</p>
            
            <h3>Các lĩnh vực dẫn đầu</h3>
            <ul>
                <li>Thương mại điện tử: 18,2 tỷ USD</li>
                <li>Fintech: 8,1 tỷ USD</li>
                <li>Giáo dục trực tuyến: 2,8 tỷ USD</li>
                <li>Y tế số: 2,2 tỷ USD</li>
            </ul>
            
            <p>Việt Nam hiện đứng thứ 3 Đông Nam Á về quy mô kinh tế số, chỉ sau Singapore và Thái Lan.</p>
            
            <h3>Động lực phát triển</h3>
            <p>Sự phát triển mạnh mẽ của hạ tầng 5G, việc số hóa các dịch vụ công và sự thay đổi hành vi tiêu dùng sau đại dịch là những yếu tố chính thúc đẩy tăng trưởng.</p>
            
            <h3>Triển vọng 2025</h3>
            <p>Chính phủ đặt mục tiêu kinh tế số đạt 40 tỷ USD vào năm 2025, chiếm 10% GDP. Để đạt được mục tiêu này, cần đầu tư mạnh vào nhân lực công nghệ và hoàn thiện khung pháp lý.</p>
        `
    }
};

// Open news modal
function openNews(newsId) {
    const news = newsData[newsId];
    if (!news) return;
    
    const modal = document.getElementById('news-modal');
    const modalBody = document.getElementById('modal-body');
    
    modalBody.innerHTML = `
        <img src="${news.image}" alt="${news.title}" class="news-detail-image">
        <h1 class="news-detail-title">${news.title}</h1>
        <div class="news-detail-meta">
            <span><strong>Danh mục:</strong> ${news.category}</span>
            <span><strong>Tác giả:</strong> ${news.author}</span>
            <span><strong>Ngày:</strong> ${news.date}</span>
        </div>
        
        <div class="action-buttons">
            <button onclick="shareArticle(${newsId})" class="action-btn share" title="Chia sẻ bài báo">
                📤 Chia sẻ
            </button>
            <button onclick="saveArticle(${newsId})" class="action-btn save" title="Lưu bài báo để đọc sau">
                💾 Lưu bài
            </button>
            <button onclick="window.print()" class="action-btn print" title="In bài báo">
                🖨️ In bài
            </button>
            <button onclick="copyArticleLink(${newsId})" class="action-btn" style="background: #9C27B0; color: white;" title="Sao chép link bài báo">
                🔗 Copy Link
            </button>
        </div>
        
        <div class="news-detail-content">
            ${news.content}
        </div>
    `;
    
    modal.style.display = 'flex';
    document.body.style.overflow = 'hidden';
}

// Close news modal
function closeNewsModal() {
    const modal = document.getElementById('news-modal');
    modal.style.display = 'none';
    document.body.style.overflow = 'auto';
}

// Show saved articles
function showSavedArticles() {
    const savedArticles = JSON.parse(localStorage.getItem('savedArticles') || '[]');
    const modal = document.getElementById('saved-modal');
    const listContainer = document.getElementById('saved-articles-list');
    
    if (savedArticles.length === 0) {
        listContainer.innerHTML = `
            <div class="empty-state">
                <p>📝 Chưa có bài báo nào được lưu</p>
                <p>Nhấn nút "💾 Lưu bài" khi đọc bài báo để lưu lại</p>
            </div>
        `;
    } else {
        listContainer.innerHTML = savedArticles.map(article => `
            <div class="saved-article-item">
                <h4 class="saved-article-title" onclick="openNews(${article.id}); closeSavedModal();">
                    ${article.title}
                </h4>
                <div class="saved-article-meta">
                    <span>📂 ${article.category} • 📅 ${article.date}</span>
                    <button onclick="removeSavedArticle(${article.id})" class="action-btn delete" style="padding: 0.25rem 0.75rem; font-size: 0.8rem;">
                        🗑️ Xóa
                    </button>
                </div>
                <div class="saved-article-date">
                    Lưu lúc: ${article.savedAt}
                </div>
            </div>
        `).join('');
    }
    
    modal.style.display = 'flex';
    document.body.style.overflow = 'hidden';
}

// Remove saved article
function removeSavedArticle(newsId) {
    let savedArticles = JSON.parse(localStorage.getItem('savedArticles') || '[]');
    savedArticles = savedArticles.filter(article => article.id !== newsId);
    localStorage.setItem('savedArticles', JSON.stringify(savedArticles));
    
    showToast('🗑️ Đã xóa bài báo khỏi danh sách lưu');
    showSavedArticles(); // Refresh the list
}

// Close saved modal
function closeSavedModal() {
    const modal = document.getElementById('saved-modal');
    modal.style.display = 'none';
    document.body.style.overflow = 'auto';
}

// Close modal when clicking outside
document.addEventListener('DOMContentLoaded', () => {
    const newsModal = document.getElementById('news-modal');
    const savedModal = document.getElementById('saved-modal');
    
    if (newsModal) {
        newsModal.addEventListener('click', (e) => {
            if (e.target === newsModal) {
                closeNewsModal();
            }
        });
    }
    
    if (savedModal) {
        savedModal.addEventListener('click', (e) => {
            if (e.target === savedModal) {
                closeSavedModal();
            }
        });
    }
});

// Footer interactions
document.addEventListener('DOMContentLoaded', () => {
    // Add click handlers for social links
    document.querySelectorAll('.social-link').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const platform = link.textContent.trim();
            showToast(`🔗 Đang mở ${platform}...`);
            
            // In a real app, these would be actual social media links
            setTimeout(() => {
                showToast(`📱 Theo dõi VnNews trên ${platform}!`);
            }, 1000);
        });
    });
    
    // Add click handlers for footer links
    document.querySelectorAll('.footer-links a').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const linkText = link.textContent.trim();
            showToast(`📄 Đang tải: ${linkText}`);
        });
    });
});

// Contact functions
function callHotline() {
    const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    
    if (isMobile) {
        window.location.href = 'tel:0343086499';
        showToast('📞 Đang gọi hotline...');
    } else {
        showToast('📞 Hotline: 0343 086 499 (Đã sao chép)');
        copyToClipboard('0343086499');
    }
}

function sendEmail() {
    const subject = encodeURIComponent('Liên hệ từ VnNews PWA');
    const body = encodeURIComponent('Xin chào VnNews,\n\nTôi muốn liên hệ về:\n\n');
    window.location.href = `mailto:contact@vnnews.vn?subject=${subject}&body=${body}`;
    showToast('📧 Đang mở ứng dụng email...');
}

// Copy article link
function copyArticleLink(newsId) {
    const news = newsData[newsId];
    if (!news) return;
    
    const articleLink = `${window.location.origin}${window.location.pathname}#article-${newsId}`;
    const shareText = `📰 ${news.title}\n\nĐọc tại: ${articleLink}`;
    
    copyToClipboard(shareText);
}

// Back to top functionality
function scrollToTop() {
    window.scrollTo({
        top: 0,
        behavior: 'smooth'
    });
}

// Show/hide back to top button based on scroll position
window.addEventListener('scroll', () => {
    const backToTopBtn = document.getElementById('back-to-top');
    if (backToTopBtn) {
        if (window.pageYOffset > 300) {
            backToTopBtn.style.display = 'block';
        } else {
            backToTopBtn.style.display = 'none';
        }
    }
});

console.log('✅ VnNews PWA loaded with complete news functionality and footer');