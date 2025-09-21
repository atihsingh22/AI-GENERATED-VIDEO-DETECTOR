// AI Video Detector - Background Service Worker

// Extension installation and updates
chrome.runtime.onInstalled.addListener((details) => {
    if (details.reason === 'install') {
        console.log('AI Video Detector installed');
        
        // Set default settings
        chrome.storage.local.set({
            settings: {
                autoAnalyze: false,
                showWarnings: true,
                confidenceThreshold: 70
            },
            analysisHistory: []
        });
        
        // Open welcome page
        chrome.tabs.create({
            url: chrome.runtime.getURL('welcome.html')
        });
    } else if (details.reason === 'update') {
        console.log('AI Video Detector updated to version', chrome.runtime.getManifest().version);
    }
});

// Handle extension icon click
chrome.action.onClicked.addListener((tab) => {
    // The popup will open automatically due to manifest configuration
    console.log('Extension icon clicked on tab:', tab.url);
});

// Context menu for video elements
chrome.runtime.onInstalled.addListener(() => {
    chrome.contextMenus.create({
        id: 'analyzeVideo',
        title: 'Analyze with AI Video Detector',
        contexts: ['video'],
        documentUrlPatterns: ['http://*/*', 'https://*/*']
    });
});

// Handle context menu clicks
chrome.contextMenus.onClicked.addListener((info, tab) => {
    if (info.menuItemId === 'analyzeVideo') {
        // Send message to content script to analyze the video
        chrome.tabs.sendMessage(tab.id, {
            action: 'analyzeVideo',
            videoSrc: info.srcUrl
        });
    }
});

// Handle messages from content scripts and popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    switch (request.action) {
        case 'analyzeVideo':
            handleVideoAnalysis(request.videoData, sendResponse);
            return true; // Keep message channel open for async response
            
        case 'getAnalysisHistory':
            getAnalysisHistory(sendResponse);
            return true;
            
        case 'clearHistory':
            clearAnalysisHistory(sendResponse);
            return true;
            
        case 'updateSettings':
            updateSettings(request.settings, sendResponse);
            return true;
            
        case 'getSettings':
            getSettings(sendResponse);
            return true;
            
        default:
            console.log('Unknown action:', request.action);
    }
});

// Video analysis handler (placeholder for basic version)
async function handleVideoAnalysis(videoData, sendResponse) {
    try {
        console.log('Analyzing video:', videoData);
        
        // Simulate analysis delay
        await new Promise(resolve => setTimeout(resolve, 2000));
        
        // Generate mock results
        const results = generateMockAnalysisResults(videoData);
        
        // Save to history
        await saveAnalysisToHistory(videoData, results);
        
        sendResponse({
            success: true,
            results: results
        });
        
    } catch (error) {
        console.error('Analysis error:', error);
        sendResponse({
            success: false,
            error: error.message
        });
    }
}

// Generate mock analysis results
function generateMockAnalysisResults(videoData) {
    const scenarios = [
        {
            type: 'safe',
            confidence: 85 + Math.random() * 10,
            title: 'Likely Authentic',
            indicators: {
                facial_consistency: 0.92,
                audio_sync: 0.88,
                compression_artifacts: 0.15,
                metadata_integrity: 0.95
            },
            warnings: []
        },
        {
            type: 'warning',
            confidence: 60 + Math.random() * 25,
            title: 'Potentially Modified',
            indicators: {
                facial_consistency: 0.65,
                audio_sync: 0.72,
                compression_artifacts: 0.45,
                metadata_integrity: 0.60
            },
            warnings: ['Minor facial inconsistencies', 'Audio quality variations']
        },
        {
            type: 'danger',
            confidence: 75 + Math.random() * 20,
            title: 'Likely AI-Generated',
            indicators: {
                facial_consistency: 0.35,
                audio_sync: 0.40,
                compression_artifacts: 0.80,
                metadata_integrity: 0.25
            },
            warnings: ['Deepfake indicators detected', 'Synthetic audio patterns', 'Face swap artifacts']
        }
    ];
    
    // Weight selection based on video source
    const rand = Math.random();
    let selectedScenario;
    
    if (videoData.source && videoData.source.includes('tiktok')) {
        // TikTok videos more likely to be flagged
        selectedScenario = rand < 0.3 ? scenarios[0] : (rand < 0.7 ? scenarios[1] : scenarios[2]);
    } else {
        // Other sources more likely to be authentic
        selectedScenario = rand < 0.7 ? scenarios[0] : (rand < 0.9 ? scenarios[1] : scenarios[2]);
    }
    
    return {
        ...selectedScenario,
        timestamp: Date.now(),
        videoInfo: videoData,
        processingTime: 1500 + Math.random() * 1000
    };
}

// Save analysis to history
async function saveAnalysisToHistory(videoData, results) {
    return new Promise((resolve) => {
        chrome.storage.local.get(['analysisHistory'], (data) => {
            const history = data.analysisHistory || [];
            
            history.unshift({
                id: Date.now().toString(),
                timestamp: Date.now(),
                video: videoData,
                results: results
            });
            
            // Keep only last 50 analyses
            if (history.length > 50) {
                history.splice(50);
            }
            
            chrome.storage.local.set({ analysisHistory: history }, resolve);
        });
    });
}

// Get analysis history
function getAnalysisHistory(sendResponse) {
    chrome.storage.local.get(['analysisHistory'], (data) => {
        sendResponse({
            success: true,
            history: data.analysisHistory || []
        });
    });
}

// Clear analysis history
function clearAnalysisHistory(sendResponse) {
    chrome.storage.local.set({ analysisHistory: [] }, () => {
        sendResponse({ success: true });
    });
}

// Update settings
function updateSettings(newSettings, sendResponse) {
    chrome.storage.local.get(['settings'], (data) => {
        const settings = { ...data.settings, ...newSettings };
        chrome.storage.local.set({ settings }, () => {
            sendResponse({ success: true, settings });
        });
    });
}

// Get settings
function getSettings(sendResponse) {
    chrome.storage.local.get(['settings'], (data) => {
        sendResponse({
            success: true,
            settings: data.settings || {
                autoAnalyze: false,
                showWarnings: true,
                confidenceThreshold: 70
            }
        });
    });
}

// Badge management
function updateBadge(tabId, analysisCount) {
    if (analysisCount > 0) {
        chrome.action.setBadgeText({
            text: analysisCount.toString(),
            tabId: tabId
        });
        chrome.action.setBadgeBackgroundColor({
            color: '#667eea',
            tabId: tabId
        });
    } else {
        chrome.action.setBadgeText({
            text: '',
            tabId: tabId
        });
    }
}

// Tab management
chrome.tabs.onActivated.addListener((activeInfo) => {
    // Reset badge when switching tabs
    chrome.action.setBadgeText({
        text: '',
        tabId: activeInfo.tabId
    });
});

// Alarm for periodic cleanup
chrome.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name === 'cleanup') {
        // Clean up old analysis history (older than 30 days)
        chrome.storage.local.get(['analysisHistory'], (data) => {
            const history = data.analysisHistory || [];
            const thirtyDaysAgo = Date.now() - (30 * 24 * 60 * 60 * 1000);
            
            const cleanedHistory = history.filter(item => item.timestamp > thirtyDaysAgo);
            
            if (cleanedHistory.length !== history.length) {
                chrome.storage.local.set({ analysisHistory: cleanedHistory });
                console.log(`Cleaned up ${history.length - cleanedHistory.length} old analysis records`);
            }
        });
    }
});

// Set up periodic cleanup (daily)
chrome.alarms.create('cleanup', { periodInMinutes: 24 * 60 });

console.log('AI Video Detector background script loaded');

