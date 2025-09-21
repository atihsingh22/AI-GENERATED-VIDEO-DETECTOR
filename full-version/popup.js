// AI Video Detector - Popup Script
class AIVideoDetector {
    constructor() {
        this.currentVideo = null;
        this.analysisResults = null;
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.setupDragAndDrop();
    }

    setupEventListeners() {
        // File upload
        const uploadBtn = document.getElementById('uploadBtn');
        const videoInput = document.getElementById('videoInput');
        const uploadArea = document.getElementById('uploadArea');

        uploadBtn.addEventListener('click', () => videoInput.click());
        uploadArea.addEventListener('click', () => videoInput.click());
        videoInput.addEventListener('change', (e) => this.handleFileUpload(e));

        // URL analysis
        const analyzeUrlBtn = document.getElementById('analyzeUrlBtn');
        const videoUrl = document.getElementById('videoUrl');
        
        analyzeUrlBtn.addEventListener('click', () => this.handleUrlAnalysis());
        videoUrl.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.handleUrlAnalysis();
        });

        // New analysis
        const newAnalysisBtn = document.getElementById('newAnalysisBtn');
        newAnalysisBtn.addEventListener('click', () => this.resetToUpload());

        // Learn more
        const learnMoreBtn = document.getElementById('learnMoreBtn');
        learnMoreBtn.addEventListener('click', () => this.openLearnMore());
    }

    setupDragAndDrop() {
        const uploadArea = document.getElementById('uploadArea');

        uploadArea.addEventListener('dragover', (e) => {
            e.preventDefault();
            uploadArea.classList.add('dragover');
        });

        uploadArea.addEventListener('dragleave', (e) => {
            e.preventDefault();
            uploadArea.classList.remove('dragover');
        });

        uploadArea.addEventListener('drop', (e) => {
            e.preventDefault();
            uploadArea.classList.remove('dragover');
            
            const files = e.dataTransfer.files;
            if (files.length > 0 && files[0].type.startsWith('video/')) {
                this.processVideoFile(files[0]);
            } else {
                this.showError('Please drop a valid video file.');
            }
        });
    }

    handleFileUpload(event) {
        const file = event.target.files[0];
        if (file && file.type.startsWith('video/')) {
            this.processVideoFile(file);
        } else {
            this.showError('Please select a valid video file.');
        }
    }

    handleUrlAnalysis() {
        const url = document.getElementById('videoUrl').value.trim();
        if (!url) {
            this.showError('Please enter a video URL.');
            return;
        }

        if (!this.isValidVideoUrl(url)) {
            this.showError('Please enter a valid video URL.');
            return;
        }

        this.processVideoUrl(url);
    }

    isValidVideoUrl(url) {
        try {
            const urlObj = new URL(url);
            const domain = urlObj.hostname.toLowerCase();
            
            // Check for common video platforms
            const videoSites = [
                'youtube.com', 'youtu.be', 'vimeo.com', 'dailymotion.com',
                'twitch.tv', 'tiktok.com', 'instagram.com', 'facebook.com',
                'twitter.com', 'x.com'
            ];
            
            return videoSites.some(site => domain.includes(site)) || 
                   url.match(/\\.(mp4|avi|mov|wmv|flv|webm)$/i);
        } catch {
            return false;
        }
    }

    processVideoFile(file) {
        this.currentVideo = {
            type: 'file',
            name: file.name,
            size: file.size,
            data: file
        };

        this.startAnalysis();
    }

    processVideoUrl(url) {
        this.currentVideo = {
            type: 'url',
            url: url,
            name: this.extractVideoName(url)
        };

        this.startAnalysis();
    }

    extractVideoName(url) {
        try {
            const urlObj = new URL(url);
            if (urlObj.hostname.includes('youtube.com') || urlObj.hostname.includes('youtu.be')) {
                return 'YouTube Video';
            } else if (urlObj.hostname.includes('vimeo.com')) {
                return 'Vimeo Video';
            } else if (urlObj.hostname.includes('tiktok.com')) {
                return 'TikTok Video';
            } else {
                return 'Online Video';
            }
        } catch {
            return 'Video';
        }
    }

    startAnalysis() {
        this.showSection('analysisSection');
        this.simulateAnalysis();
    }

    simulateAnalysis() {
        const progressFill = document.getElementById('progressFill');
        const progressText = document.getElementById('progressText');
        
        const steps = [
            { progress: 10, text: 'Uploading video...' },
            { progress: 25, text: 'Extracting frames...' },
            { progress: 45, text: 'Analyzing facial features...' },
            { progress: 60, text: 'Checking audio consistency...' },
            { progress: 75, text: 'Detecting artifacts...' },
            { progress: 90, text: 'Running AI models...' },
            { progress: 100, text: 'Analysis complete!' }
        ];

        let currentStep = 0;
        
        const updateProgress = () => {
            if (currentStep < steps.length) {
                const step = steps[currentStep];
                progressFill.style.width = step.progress + '%';
                progressText.textContent = step.text;
                currentStep++;
                
                setTimeout(updateProgress, 800 + Math.random() * 400);
            } else {
                setTimeout(() => this.showResults(), 500);
            }
        };

        updateProgress();
    }

    showResults() {
        // Generate realistic fake analysis results
        this.analysisResults = this.generateAnalysisResults();
        this.displayResults();
        this.showSection('resultsSection');
    }

    generateAnalysisResults() {
        const scenarios = [
            {
                type: 'safe',
                confidence: 85 + Math.random() * 10,
                title: 'Likely Authentic',
                details: {
                    'Facial Analysis': 'Natural movements detected',
                    'Audio Sync': 'Consistent lip-sync',
                    'Compression': 'Standard video compression',
                    'Metadata': 'Original source verified'
                },
                warnings: []
            },
            {
                type: 'warning',
                confidence: 60 + Math.random() * 25,
                title: 'Potentially Modified',
                details: {
                    'Facial Analysis': 'Some inconsistencies detected',
                    'Audio Sync': 'Minor sync issues found',
                    'Compression': 'Multiple compression layers',
                    'Metadata': 'Limited source information'
                },
                warnings: ['Audio Quality', 'Facial Smoothing']
            },
            {
                type: 'danger',
                confidence: 75 + Math.random() * 20,
                title: 'Likely AI-Generated',
                details: {
                    'Facial Analysis': 'Unnatural facial movements',
                    'Audio Sync': 'Poor lip synchronization',
                    'Compression': 'Unusual compression artifacts',
                    'Metadata': 'Missing original metadata'
                },
                warnings: ['Deepfake Indicators', 'Synthetic Audio', 'Face Swap']
            }
        ];

        // Randomly select a scenario (weighted towards safe for demo)
        const rand = Math.random();
        let selectedScenario;
        
        if (rand < 0.6) {
            selectedScenario = scenarios[0]; // Safe
        } else if (rand < 0.85) {
            selectedScenario = scenarios[1]; // Warning
        } else {
            selectedScenario = scenarios[2]; // Danger
        }

        return selectedScenario;
    }

    displayResults() {
        const results = this.analysisResults;
        const resultCard = document.querySelector('.result-card');
        const resultIcon = document.getElementById('resultIcon');
        const resultTitle = document.getElementById('resultTitle');
        const scoreFill = document.getElementById('scoreFill');
        const scoreText = document.getElementById('scoreText');
        const resultDetails = document.getElementById('resultDetails');
        const warningIndicators = document.getElementById('warningIndicators');

        // Update card styling
        resultCard.className = `result-card ${results.type}`;

        // Update icon
        const icons = {
            safe: '✅',
            warning: '⚠️',
            danger: '🚨'
        };
        
        resultIcon.className = `result-icon ${results.type}`;
        resultIcon.textContent = icons[results.type];

        // Update title
        resultTitle.textContent = results.title;

        // Update confidence score
        const confidence = Math.round(results.confidence);
        scoreFill.className = `score-fill ${results.type}`;
        scoreFill.style.width = confidence + '%';
        scoreText.textContent = confidence + '%';

        // Update details
        resultDetails.innerHTML = '';
        Object.entries(results.details).forEach(([key, value]) => {
            const detailItem = document.createElement('div');
            detailItem.className = 'detail-item';
            detailItem.innerHTML = `
                <span class="detail-label">${key}:</span>
                <span class="detail-value">${value}</span>
            `;
            resultDetails.appendChild(detailItem);
        });

        // Update warnings
        warningIndicators.innerHTML = '';
        results.warnings.forEach(warning => {
            const warningTag = document.createElement('span');
            warningTag.className = results.type === 'danger' ? 'warning-tag high' : 'warning-tag';
            warningTag.textContent = warning;
            warningIndicators.appendChild(warningTag);
        });

        // Add fade-in animation
        resultCard.classList.add('fade-in');
    }

    showSection(sectionId) {
        // Hide all sections
        const sections = ['uploadSection', 'analysisSection', 'resultsSection'];
        sections.forEach(id => {
            const section = document.getElementById(id);
            if (section) section.style.display = 'none';
        });

        // Show target section
        const targetSection = document.getElementById(sectionId);
        if (targetSection) {
            targetSection.style.display = 'block';
            targetSection.classList.add('fade-in');
        }
    }

    resetToUpload() {
        this.currentVideo = null;
        this.analysisResults = null;
        
        // Reset form
        document.getElementById('videoInput').value = '';
        document.getElementById('videoUrl').value = '';
        
        // Reset progress
        document.getElementById('progressFill').style.width = '0%';
        document.getElementById('progressText').textContent = 'Initializing analysis...';
        
        this.showSection('uploadSection');
    }

    showError(message) {
        // Create a simple error notification
        const errorDiv = document.createElement('div');
        errorDiv.style.cssText = `
            position: fixed;
            top: 20px;
            left: 50%;
            transform: translateX(-50%);
            background: #dc3545;
            color: white;
            padding: 12px 20px;
            border-radius: 6px;
            font-size: 14px;
            z-index: 1000;
            box-shadow: 0 4px 12px rgba(220, 53, 69, 0.3);
        `;
        errorDiv.textContent = message;
        
        document.body.appendChild(errorDiv);
        
        setTimeout(() => {
            if (errorDiv.parentNode) {
                errorDiv.parentNode.removeChild(errorDiv);
            }
        }, 3000);
    }

    openLearnMore() {
        // Open educational resources
        chrome.tabs.create({
            url: 'https://www.deepfakes.org/how-to-spot-deepfakes/'
        });
    }
}

// Initialize the detector when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new AIVideoDetector();
});

// Save analysis history
function saveAnalysisHistory(videoInfo, results) {
    chrome.storage.local.get(['analysisHistory'], (data) => {
        const history = data.analysisHistory || [];
        history.unshift({
            timestamp: Date.now(),
            video: videoInfo,
            results: results
        });
        
        // Keep only last 10 analyses
        if (history.length > 10) {
            history.splice(10);
        }
        
        chrome.storage.local.set({ analysisHistory: history });
    });
}

// Get analysis statistics
function getAnalysisStats() {
    return new Promise((resolve) => {
        chrome.storage.local.get(['analysisHistory'], (data) => {
            const history = data.analysisHistory || [];
            const stats = {
                total: history.length,
                safe: history.filter(h => h.results.type === 'safe').length,
                warning: history.filter(h => h.results.type === 'warning').length,
                danger: history.filter(h => h.results.type === 'danger').length
            };
            resolve(stats);
        });
    });
}

