// VoxFlow - Settings Popup Logic

document.addEventListener('DOMContentLoaded', () => {
  // DOM Elements
  const extensionToggle = document.getElementById('extension-toggle');
  const voiceSelect = document.getElementById('voice-select');
  const rateSlider = document.getElementById('rate-slider');
  const rateValue = document.getElementById('rate-value');
  const pitchSlider = document.getElementById('pitch-slider');
  const pitchValue = document.getElementById('pitch-value');
  const testText = document.getElementById('test-text');
  const testPlayBtn = document.getElementById('test-play-btn');

  let isTestingSpeaking = false;
  let testUtterance = null;

  // 1. Initialize and Load Settings
  chrome.storage.local.get([
    'enabled', 'speed', 'pitch', 'voiceName'
  ], (settings) => {
    // Enable Toggle
    extensionToggle.checked = settings.enabled !== false;

    // Hardcode theme to red permanently
    document.body.setAttribute('data-theme', 'red');
    chrome.storage.local.set({ theme: 'red' });

    // Rate Slider
    if (settings.speed) {
      rateSlider.value = settings.speed;
      rateValue.textContent = `${parseFloat(settings.speed).toFixed(1)}x`;
    }

    // Pitch Slider
    if (settings.pitch) {
      pitchSlider.value = settings.pitch;
      pitchValue.textContent = parseFloat(settings.pitch).toFixed(1);
    }

    // Load TTS Voices
    initializeVoices(settings.voiceName);
  });

  // 2. TTS Voice List Loading & Sorting (With Active Polling Fallback)
  function initializeVoices(savedVoiceName) {
    const synth = window.speechSynthesis;

    function populateVoiceList() {
      const voices = synth.getVoices();
      if (!voices || voices.length === 0) return false;

      // Clear loading option
      voiceSelect.innerHTML = '';

      // Sort voices: Italian first, then others alphabetically
      const sortedVoices = [...voices].sort((a, b) => {
        const aIsIt = a.lang.startsWith('it');
        const bIsIt = b.lang.startsWith('it');
        
        if (aIsIt && !bIsIt) return -1;
        if (!aIsIt && bIsIt) return 1;
        
        return a.name.localeCompare(b.name);
      });

      // Add to select element
      sortedVoices.forEach(voice => {
        const option = document.createElement('option');
        option.value = voice.name;
        
        // Format display name (Highlight Italian voices)
        const isIt = voice.lang.startsWith('it') ? '🇮🇹 ' : '';
        option.textContent = `${isIt}${voice.name} (${voice.lang})`;
        
        if (voice.name === savedVoiceName) {
          option.selected = true;
        }
        
        // Also select default if nothing saved and it's Italian or browser default
        if (!savedVoiceName && voice.default) {
          option.selected = true;
        }

        voiceSelect.appendChild(option);
      });

      return true;
    }

    // Try populating immediately
    if (!populateVoiceList()) {
      // Fallback 1: Listen to standard voiceschanged event
      synth.onvoiceschanged = () => {
        populateVoiceList();
      };
      
      // Fallback 2: High-frequency polling (essential for extension popups!)
      const voicePollInterval = setInterval(() => {
        if (populateVoiceList()) {
          clearInterval(voicePollInterval);
        }
      }, 50);

      // Fallback 3: Safety timeout after 4 seconds
      setTimeout(() => {
        clearInterval(voicePollInterval);
        if (voiceSelect.innerHTML.includes('Caricamento voci...')) {
          voiceSelect.innerHTML = '<option value="">Voci di sistema non rilevate</option>';
        }
      }, 4000);
    }
  }

  // 3. Register Event Listeners & Save to storage

  // Toggle Extension On/Off
  extensionToggle.addEventListener('change', () => {
    chrome.storage.local.set({ enabled: extensionToggle.checked });
  });

  // Speed Slider
  rateSlider.addEventListener('input', () => {
    const val = parseFloat(rateSlider.value).toFixed(1);
    rateValue.textContent = `${val}x`;
    chrome.storage.local.set({ speed: rateSlider.value });
  });

  // Pitch Slider
  pitchSlider.addEventListener('input', () => {
    const val = parseFloat(pitchSlider.value).toFixed(1);
    pitchValue.textContent = val;
    chrome.storage.local.set({ pitch: pitchSlider.value });
  });

  // Voice Selection Dropdown
  voiceSelect.addEventListener('change', () => {
    chrome.storage.local.set({ voiceName: voiceSelect.value });
  });

  // 4. Test Playback System
  testPlayBtn.addEventListener('click', () => {
    if (isTestingSpeaking) {
      stopTestingAll();
      return;
    }

    const textToSpeak = testText.value.trim();
    if (!textToSpeak) return;

    playBrowserSynthTest(textToSpeak);
  });

  // Standard Synthesis test
  function playBrowserSynthTest(text) {
    const synth = window.speechSynthesis;
    testUtterance = new SpeechSynthesisUtterance(text);
    
    const selectedVoiceName = voiceSelect.value;
    const voices = synth.getVoices();
    const voice = voices.find(v => v.name === selectedVoiceName);
    if (voice) {
      testUtterance.voice = voice;
    }

    testUtterance.rate = parseFloat(rateSlider.value);
    testUtterance.pitch = parseFloat(pitchSlider.value);

    testUtterance.onstart = () => {
      isTestingSpeaking = true;
      testPlayBtn.innerHTML = `
        <svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16">
          <rect x="6" y="6" width="12" height="12"/>
        </svg>
        Ferma Test
      `;
      testPlayBtn.classList.add('speaking');
    };

    testUtterance.onend = () => {
      stopTestingAll();
    };

    testUtterance.onerror = (e) => {
      console.error('Speech test error:', e);
      stopTestingAll();
    };

    synth.speak(testUtterance);
  }

  function stopTestingAll() {
    isTestingSpeaking = false;
    
    // Stop system synthesis
    window.speechSynthesis.cancel();

    testPlayBtn.innerHTML = `
      <svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16">
        <polygon points="5 3 19 12 5 21 5 3"/>
      </svg>
      Riproduci Test
    `;
    testPlayBtn.classList.remove('speaking');
  }

  // Auto-stop speech if popup is closed
  window.addEventListener('unload', () => {
    stopTestingAll();
  });
});
