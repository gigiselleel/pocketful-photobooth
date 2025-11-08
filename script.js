document.addEventListener('DOMContentLoaded', () => {
    // === Elemen DOM ===
    const video = document.getElementById('videoElement');
    const liveCanvas = document.getElementById('liveCanvas');
    const canvas = document.getElementById('canvasElement');
    const liveCtx = liveCanvas.getContext('2d');
    const snapButton = document.getElementById('snapButton');
    const countdownDiv = document.getElementById('countdown');
    const shutterEffect = document.querySelector('.shutter-effect');
    const filterOptions = document.getElementById('filterOptions');
    const frameOptions = document.getElementById('frameOptions');
    const stickerOptions = document.getElementById('stickerOptions');
    
    // Elemen Sidebar
    const sidebarMenu = document.getElementById('sidebarMenu');
    const openSidebarBtn = document.getElementById('openSidebar');
    const closeSidebarBtn = document.getElementById('closeSidebar');

    // === State Aplikasi ===
    let currentFilter = 'none';
    let currentFrame = 'none';
    let selectedSticker = null;
    const activeStickers = [];
    
    // Konfigurasi Aset
    const ASSET_PATHS = {
        frame_polaroid: 'image/frame_polaroid.png',
        frame_minimal: 'image/frame_minimal.png',
        sticker_heart: 'image/sticker_heart.png',
        sticker_star: 'image/sticker_star.png',
    };
    
    // Pre-load images
    const assetImages = {};
    Object.keys(ASSET_PATHS).forEach(key => {
        assetImages[key] = new Image();
        assetImages[key].src = ASSET_PATHS[key];
    });

    // === Logika Sidebar Toggle ===
    openSidebarBtn.addEventListener('click', () => {
        sidebarMenu.classList.add('open');
    });

    closeSidebarBtn.addEventListener('click', () => {
        sidebarMenu.classList.remove('open');
    });

    // 1. Inisialisasi Kamera & Live Canvas
    const initCamera = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ 
                video: { width: 640, height: 480 }, 
                audio: false 
            });
            video.srcObject = stream;
            video.onloadedmetadata = () => {
                liveCanvas.width = video.videoWidth;
                liveCanvas.height = video.videoHeight;
                requestAnimationFrame(drawLiveFeed); 
            };
        } catch (err) {
            console.error("Error accessing camera: ", err);
            alert("Maaf, kamera tidak dapat diakses. Pastikan Anda memberikan izin.");
        }
    };

    // 2. Loop Rendering Live Feed
    const drawLiveFeed = () => {
        if (video.paused || video.ended) return;

        liveCtx.clearRect(0, 0, liveCanvas.width, liveCanvas.height);
        liveCtx.save();
        
        // Transformasi (Mirror)
        liveCtx.translate(liveCanvas.width, 0);
        liveCtx.scale(-1, 1);
        
        // Terapkan Filter
        liveCtx.filter = video.style.filter || 'none'; 
        liveCtx.drawImage(video, 0, 0, liveCanvas.width, liveCanvas.height);
        
        liveCtx.restore(); 
        
        // Gambar Stiker dan Frame
        drawStickers(liveCtx);
        drawFrame(liveCtx, currentFrame);

        requestAnimationFrame(drawLiveFeed);
    };
    
    // 3. Logika Filter
    filterOptions.addEventListener('click', (e) => {
        const targetButton = e.target.closest('.option-btn');
        if (targetButton) {
            document.querySelectorAll('#filterOptions .option-btn').forEach(btn => btn.classList.remove('active-option'));
            targetButton.classList.add('active-option');
            
            currentFilter = targetButton.dataset.filter;
            let filterStyle = 'none';
            switch (currentFilter) {
                case 'grayscale': case 'sepia': filterStyle = `${currentFilter}(100%)`; break;
                case 'invert': filterStyle = `${currentFilter}(100%)`; break;
                case 'hue-rotate': filterStyle = `${currentFilter}(90deg)`; break;
                case 'blur': filterStyle = `${currentFilter}(3px)`; break;
                default: filterStyle = 'none'; break;
            }
            video.style.filter = filterStyle;
        }
    });

    // 4. Logika Frame
    frameOptions.addEventListener('click', (e) => {
        const targetButton = e.target.closest('.option-btn');
        if (targetButton) {
            document.querySelectorAll('#frameOptions .option-btn').forEach(btn => btn.classList.remove('active-frame'));
            targetButton.classList.add('active-frame');
            currentFrame = targetButton.dataset.frame;
        }
    });

    // 5. Logika Stiker (Memilih dan Menempel)
    stickerOptions.addEventListener('click', (e) => {
        const targetButton = e.target.closest('.sticker-select-btn');
        if (targetButton) {
            const stickerKey = targetButton.dataset.sticker;
            if (stickerKey === 'clear') {
                selectedSticker = null;
                activeStickers.length = 0; 
            } else {
                selectedSticker = stickerKey;
            }
            document.querySelectorAll('.sticker-select-btn').forEach(btn => btn.classList.remove('active-option'));
            if (stickerKey !== 'clear') {
                targetButton.classList.add('active-option');
            }
        }
    });
    
    // 6. Logika Stiker (Menempel di Canvas)
    liveCanvas.addEventListener('click', (e) => {
        if (!selectedSticker || selectedSticker === 'clear') return;

        const rect = liveCanvas.getBoundingClientRect();
        
        const scaleX = liveCanvas.width / rect.width;
        const scaleY = liveCanvas.height / rect.height;
        const x = (e.clientX - rect.left) * scaleX;
        const y = (e.clientY - rect.top) * scaleY;

        activeStickers.push({
            imgKey: selectedSticker,
            x: x - 50,
            y: y - 50,
            size: 100
        });
    });

    // === Fungsi Drawing Aset ===
    const drawFrame = (ctx, frameKey) => {
        if (frameKey === 'none' || !ASSET_PATHS[`frame_${frameKey}`]) return;
        const key = `frame_${frameKey}`;
        const frameImg = assetImages[key];
        if (frameImg.complete) {
            ctx.drawImage(frameImg, 0, 0, ctx.canvas.width, ctx.canvas.height);
        }
    };
    
    const drawStickers = (ctx) => {
        activeStickers.forEach(sticker => {
            const key = `sticker_${sticker.imgKey}`;
            const stickerImg = assetImages[key];
            if (stickerImg.complete) {
                ctx.drawImage(stickerImg, sticker.x, sticker.y, sticker.size, sticker.size);
            }
        });
    };

    // 7. Ambil Foto (Snapshot - FINAL)
    const takeSnapshot = () => {
        if (video.readyState !== 4) return;
        
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext('2d');
        
        // Gambar Video (dengan Filter dan Mirror)
        ctx.translate(canvas.width, 0);
        ctx.scale(-1, 1);
        ctx.filter = video.style.filter || 'none'; 
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        ctx.setTransform(1, 0, 0, 1, 0, 0);

        drawStickers(ctx);
        drawFrame(ctx, currentFrame);

        // Tampilkan Modal
        const dataURL = canvas.toDataURL('image/png');
        const modal = document.getElementById('photoModal');
        const finalPhoto = document.getElementById('finalPhoto');
        const downloadLink = document.getElementById('downloadLink');

        finalPhoto.src = dataURL;
        downloadLink.href = dataURL;
        modal.style.display = 'flex';
        sidebarMenu.classList.remove('open'); // Tutup sidebar saat foto diambil
    };
    
    // 8. Logika Tombol SNAP (Hitungan Mundur)
    snapButton.addEventListener('click', () => {
        snapButton.disabled = true; 
        let count = 3;
        
        const showCountdown = (text) => {
            countdownDiv.textContent = text;
            countdownDiv.style.opacity = '1';
            countdownDiv.style.animation = 'countdown-pulse 1s forwards';
            setTimeout(() => countdownDiv.style.animation = 'none', 900); 
        };

        showCountdown(count);

        const timer = setInterval(() => {
            count--;
            if (count > 0) {
                showCountdown(count);
            } else {
                clearInterval(timer);
                
                shutterEffect.classList.add('flash');
                
                setTimeout(() => {
                    takeSnapshot();
                    countdownDiv.textContent = '';
                    snapButton.disabled = false; 
                    shutterEffect.classList.remove('flash');
                }, 300); 
            }
        }, 1000);
    });
    
    // 9. Logika Modal
    const modal = document.getElementById('photoModal');
    const closeModal = document.querySelector('.close-btn');
    
    closeModal.onclick = () => {
        modal.style.display = 'none';
    };

    window.onclick = (event) => {
        if (event.target === modal) {
            modal.style.display = 'none';
        }
    };
    
    // Mulai Kamera
    initCamera();
});