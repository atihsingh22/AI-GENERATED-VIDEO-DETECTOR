// AI Video Detector - Content Script

class VideoDetectorContent {
    constructor() {
        this.detectedVideos = new Set();
        this.analysisOverlays = new Map();
        this.settings = null;
        this.init();
    }

    async init() {
        // Load settings
        await this.loadSettings();
        
        // Set up video detection
        this.setupVideoDetection();
        
        // Listen for messages from background script
        this.setupMessageListener();
        
        // Set up mutation observer for dynamic content
        this.setupMutationObserver();
        
        console.log('AI Video Detector content script initialized');
    }

    async loadSettings() {
        return new Promise((resolve) => {
            chrome.runtime.sendMessage({ action: 'getSettings' }, (response) => {
                if (response && response.success) {
                    this.settings = response.settings;
                } else {
                    this.settings = {
                        autoAnalyze: false,
                        showWarnings: true,
                        confidenceThreshold: 70
                    };
                }
                resolve();
            });
        });
    }

    setupVideoDetection() {
        // Find all video elements on the page
        const videos = document.querySelectorAll('video');
        videos.forEach(video => this.processVideoElement(video));
        
        // Also check for embedded videos (YouTube, etc.)
        this.detectEmbeddedVideos();
    }

    processVideoElement(videoElement) {
        if (this.detectedVideos.has(videoElement)) return;
        
        this.detectedVideos.add(videoElement);
        
        // Add analysis button overlay
        this.addAnalysisOverlay(videoElement);
        
        // Auto-analyze if enabled
        if (this.settings.autoAnalyze) {
            this.analyzeVideoElement(videoElement);
        }
    }

    addAnalysisOverlay(videoElement) {
        // Create overlay container
        const overlay = document.createElement('div');
        overlay.className = 'ai-detector-overlay';
        overlay.innerHTML = `
            <div class="ai-detector-button" title="Analyze with AI Video Detector">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M12 2L2 7L12 12L22 7L12 2Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
                    <path d="M2 17L12 22L22 17" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
                    <path d="M2 12L12 17L22 12" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
                </svg>
            </div>
        `;
        
        // Style the overlay
        this.styleOverlay(overlay);
        
        // Position overlay relative to video
        this.positionOverlay(overlay, videoElement);
        
        // Add click handler
        overlay.querySelector('.ai-detector-button').addEventListener('click', (e) => {
            e.stopPropagation();
            this.analyzeVideoElement(videoElement);
        });
        
        // Store reference
        this.analysisOverlays.set(videoElement, overlay);
        
        // Insert into DOM
        document.body.appendChild(overlay);
        
        // Update position on scroll/resize
        this.setupPositionUpdater(overlay, videoElement);
    }

    styleOverlay(overlay) {
        overlay.style.cssText = `
            position: fixed;
            z-index: 10000;
            pointer-events: none;
        `;
        
        const button = overlay.querySelector('.ai-detector-button');
        button.style.cssText = `
            width: 40px;
            height: 40px;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            color: white;
            cursor: pointer;
            pointer-events: auto;
            box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3);
            transition: all 0.3s ease;
            opacity: 0.8;
        `;
        
        // Hover effects
        button.addEventListener('mouseenter', () => {
            button.style.transform = 'scale(1.1)';
            button.style.opacity = '1';
        });
        
        button.addEventListener('mouseleave', () => {
            button.style.transform = 'scale(1)';
            button.style.opacity = '0.8';
        });
    }

    positionOverlay(overlay, videoElement) {
        const updatePosition = () => {
            const rect = videoElement.getBoundingClientRect();
            const isVisible = rect.width > 0 && rect.height > 0 && 
                            rect.top < window.innerHeight && rect.bottom > 0;
            
            if (isVisible) {
                overlay.style.left = (rect.right - 50) + 'px';
                overlay.style.top = (rect.top + 10) + 'px';
                overlay.style.display = 'block';
            } else {
                overlay.style.display = 'none';
            }
        };
        
        updatePosition();
        return updatePosition;
    }

    setupPositionUpdater(overlay, videoElement) {
        const updatePosition = this.positionOverlay(overlay, videoElement);
        
        // Update on scroll and resize
        window.addEventListener('scroll', updatePosition);
        window.addEventListener('resize', updatePosition);
        
        // Clean up when video is removed
        const observer = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
                mutation.removedNodes.forEach((node) => {
                    if (node === videoElement || (node.contains && node.contains(videoElement))) {
                        this.removeOverlay(videoElement);
                        observer.disconnect();
                    }
                });
            });
        });
        
        observer.observe(document.body, { childList: true, subtree: true });
    }

    removeOverlay(videoElement) {
        const overlay = this.analysisOverlays.get(videoElement);
        if (overlay && overlay.parentNode) {
            overlay.parentNode.removeChild(overlay);
        }
        this.analysisOverlays.delete(videoElement);
        this.detectedVideos.delete(videoElement);
    }

    detectEmbeddedVideos() {
        // YouTube embeds
        const youtubeEmbeds = document.querySelectorAll('iframe[src*="youtube.com"], iframe[src*="youtu.be"]');
        youtubeEmbeds.forEach(iframe => this.processEmbeddedVideo(iframe, 'youtube'));
        
        // Vimeo embeds
        const vimeoEmbeds = document.querySelectorAll('iframe[src*="vimeo.com"]');
        vimeoEmbeds.forEach(iframe => this.processEmbeddedVideo(iframe, 'vimeo'));
        
        // TikTok embeds
        const tiktokEmbeds = document.querySelectorAll('iframe[src*="tiktok.com"]');
        tiktokEmbeds.forEach(iframe => this.processEmbeddedVideo(iframe, 'tiktok'));
    }

    processEmbeddedVideo(iframe, platform) {
        if (this.detectedVideos.has(iframe)) return;
        
        this.detectedVideos.add(iframe);
        this.addAnalysisOverlay(iframe);
    }

    async analyzeVideoElement(videoElement) {
        const button = this.analysisOverlays.get(videoElement)?.querySelector('.ai-detector-button');
        if (!button) return;
        
        // Show loading state
        this.showLoadingState(button);
        
        try {
            // Extract video information
            const videoData = this.extractVideoData(videoElement);
            
            // Send to background script for analysis
            const response = await this.sendAnalysisRequest(videoData);
            
            if (response.success) {
                this.showAnalysisResult(button, response.results);
            } else {
                this.showError(button, response.error || 'Analysis failed');
            }
            
        } catch (error) {
            console.error('Video analysis error:', error);
            this.showError(button, 'Analysis failed');
        }
    }

    extractVideoData(videoElement) {
        const data = {
            timestamp: Date.now(),
            url: window.location.href,
            domain: window.location.hostname
        };
        
        if (videoElement.tagName === 'VIDEO') {
            data.type = 'html5_video';
            data.src = videoElement.src || videoElement.currentSrc;
            data.duration = videoElement.duration;
            data.videoWidth = videoElement.videoWidth;
            data.videoHeight = videoElement.videoHeight;
        } else if (videoElement.tagName === 'IFRAME') {
            data.type = 'embedded_video';
            data.src = videoElement.src;
            
            // Extract platform-specific info
            if (data.src.includes('youtube.com') || data.src.includes('youtu.be')) {
                data.platform = 'youtube';
                data.videoId = this.extractYouTubeId(data.src);
            } else if (data.src.includes('vimeo.com')) {
                data.platform = 'vimeo';
                data.videoId = this.extractVimeoId(data.src);
            } else if (data.src.includes('tiktok.com')) {
                data.platform = 'tiktok';
            }
        }
        
        return data;
    }

    extractYouTubeId(url) {
        const match = url.match(/(?:youtube\.com\/embed\/|youtu\.be\/)([^?&]+)/);
        return match ? match[1] : null;
    }

    extractVimeoId(url) {
        const match = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
        return match ? match[1] : null;
    }

    sendAnalysisRequest(videoData) {
        return new Promise((resolve) => {
            chrome.runtime.sendMessage({
                action: 'analyzeVideo',
                videoData: videoData
            }, resolve);
        });
    }

    showLoadingState(button) {
        button.innerHTML = `
            <div class="loading-spinner" style="
                width: 20px;
                height: 20px;
                border: 2px solid rgba(255,255,255,0.3);
                border-top: 2px solid white;
                border-radius: 50%;
                animation: spin 1s linear infinite;
            "></div>
        `;
        
        // Add spinner animation
        if (!document.getElementById('ai-detector-spinner-style')) {
            const style = document.createElement('style');
            style.id = 'ai-detector-spinner-style';
            style.textContent = `
                @keyframes spin {
                    0% { transform: rotate(0deg); }
                    100% { transform: rotate(360deg); }
                }
            `;
            document.head.appendChild(style);
        }
    }

    showAnalysisResult(button, results) {
        const icons = {
            safe: '✅',
            warning: '⚠️',
            danger: '🚨'
        };
        
        const colors = {
            safe: '#28a745',
            warning: '#ffc107',
            danger: '#dc3545'
        };
        
        button.innerHTML = icons[results.type];
        button.style.background = colors[results.type];
        
        // Add tooltip with results
        button.title = `${results.title} (${Math.round(results.confidence)}% confidence)`;
        
        // Show detailed results on click
        button.onclick = (e) => {
            e.stopPropagation();
            this.showDetailedResults(results);
        };
        
        // Auto-hide after delay if not dangerous
        if (results.type === 'safe') {
            setTimeout(() => {
                if (button.parentNode) {
                    button.style.opacity = '0.5';
                }
            }, 5000);
        }
    }

    showDetailedResults(results) {
        // Create modal with detailed results
        const modal = document.createElement('div');
        modal.className = 'ai-detector-modal';
        modal.innerHTML = `
            <div class="ai-detector-modal-content">
                <div class="ai-detector-modal-header">
                    <h3>${results.title}</h3>
                    <button class="ai-detector-close">&times;</button>
                </div>
                <div class="ai-detector-modal-body">
                    <div class="confidence-display">
                        <span>Confidence: ${Math.round(results.confidence)}%</span>
                    </div>
                    <div class="indicators">
                        ${Object.entries(results.indicators || {}).map(([key, value]) => `
                            <div class="indicator">
                                <span>${key.replace(/_/g, ' ')}: </span>
                                <span>${Math.round(value * 100)}%</span>
                            </div>
                        `).join('')}
                    </div>
                    ${results.warnings.length > 0 ? `
                        <div class="warnings">
                            <h4>Warnings:</h4>
                            <ul>
                                ${results.warnings.map(warning => `<li>${warning}</li>`).join('')}
                            </ul>
                        </div>
                    ` : ''}
                </div>
            </div>
        `;
        
        this.styleModal(modal);
        document.body.appendChild(modal);
        
        // Close handlers
        modal.querySelector('.ai-detector-close').onclick = () => modal.remove();
        modal.onclick = (e) => {
            if (e.target === modal) modal.remove();
        };
    }

    styleModal(modal) {
        modal.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0,0,0,0.5);
            z-index: 10001;
            display: flex;
            align-items: center;
            justify-content: center;
        `;
        
        const content = modal.querySelector('.ai-detector-modal-content');
        content.style.cssText = `
            background: white;
            border-radius: 12px;
            padding: 20px;
            max-width: 400px;
            width: 90%;
            max-height: 80vh;
            overflow-y: auto;
        `;
    }

    showError(button, error) {
        button.innerHTML = '❌';
        button.style.background = '#dc3545';
        button.title = `Error: ${error}`;
        
        setTimeout(() => {
            // Reset button
            button.innerHTML = `
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M12 2L2 7L12 12L22 7L12 2Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
                    <path d="M2 17L12 22L22 17" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
                    <path d="M2 12L12 17L22 12" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
                </svg>
            `;
            button.style.background = 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';
            button.title = 'Analyze with AI Video Detector';
        }, 3000);
    }

    setupMessageListener() {
        chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
            switch (request.action) {
                case 'analyzeVideo':
                    if (request.videoSrc) {
                        // Find video element with matching src
                        const video = Array.from(document.querySelectorAll('video'))
                            .find(v => v.src === request.videoSrc || v.currentSrc === request.videoSrc);
                        
                        if (video) {
                            this.analyzeVideoElement(video);
                        }
                    }
                    break;
                    
                case 'refreshDetection':
                    this.setupVideoDetection();
                    break;
            }
        });
    }

    setupMutationObserver() {
        const observer = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
                mutation.addedNodes.forEach((node) => {
                    if (node.nodeType === Node.ELEMENT_NODE) {
                        // Check for new video elements
                        if (node.tagName === 'VIDEO') {
                            this.processVideoElement(node);
                        }
                        
                        // Check for new embedded videos
                        const videos = node.querySelectorAll ? node.querySelectorAll('video') : [];
                        videos.forEach(video => this.processVideoElement(video));
                        
                        const embeds = node.querySelectorAll ? 
                            node.querySelectorAll('iframe[src*="youtube.com"], iframe[src*="youtu.be"], iframe[src*="vimeo.com"], iframe[src*="tiktok.com"]') : [];
                        embeds.forEach(iframe => {
                            const src = iframe.src.toLowerCase();
                            if (src.includes('youtube.com') || src.includes('youtu.be')) {
                                this.processEmbeddedVideo(iframe, 'youtube');
                            } else if (src.includes('vimeo.com')) {
                                this.processEmbeddedVideo(iframe, 'vimeo');
                            } else if (src.includes('tiktok.com')) {
                                this.processEmbeddedVideo(iframe, 'tiktok');
                            }
                        });
                    }
                });
            });
        });
        
        observer.observe(document.body, {
            childList: true,
            subtree: true
        });
    }
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => new VideoDetectorContent());
} else {
    new VideoDetectorContent();
}

