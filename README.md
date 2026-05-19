# 🔊 VoxFlow - Opera GX Text-to-Speech Extension

**VoxFlow** is a premium, lightweight, zero-configuration Text-to-Speech (TTS) browser extension built specifically for **Opera GX**. 

With VoxFlow, you can highlight text on any webpage and listen to it instantly using your browser's highly natural, unlimited, and free built-in speech engines (like Google Voices or local system voices).

<img width="314" height="497" alt="image" src="https://github.com/user-attachments/assets/49c1b342-27f1-43cd-a516-5802d9fb5a25" />

---

## 🌟 Key Features

* **🎮 Opera GX Gaming Aesthetics**: A gorgeous dark UI featuring vibrant red neon accent glows, glowing buttons, and smooth hover micro-animations matching the signature Opera GX look.
* **🛡️ Shadow DOM Style Isolation**: The floating audio widget and trigger buttons are securely nested inside a closed Shadow DOM. This ensures **100% style protection**—no parent webpage styles (no matter how complex) can ever break the player's appearance, and our CSS rules will never interfere with the host website.
* **🧠 Smart Sentence-Chunking Algorithm**: Chromium-based browsers (like Opera and Chrome) have a notorious, long-standing bug where native speech synthesis randomly cuts off after approximately 15 seconds. **VoxFlow resolves this completely**: it automatically splits your selected text into clean, logical sentences (under 180 characters) and plays them in an ordered queue. Enjoy continuous, infinite reading of long articles or books with zero limits!
* **🎛️ Dynamic Audio Controls**:
  * **Play / Pause / Stop**: Control your playback at any time with a dedicated floating player.
  * **Instant Speed Cycling**: Cycle reading speeds on-the-fly (`1.0x` ➡️ `1.2x` ➡️ `1.5x` ➡️ `2.0x` ➡️ `0.7x`) directly from the player.
  * **Soundwave Neon Visualizer**: A set of five neon bars pulses dynamically in sync with the spoken audio and pauses when you pause.
* **🖱️ Double-Trigger Interaction**: Launch the player by clicking the sleek floating sound icon appearing near your text selection, or simply right-click the text and select **"Read aloud (VoxFlow)"** from the browser's context menu.
* **⚡ 100% Free, Private, and Offline-ready**: No API keys, no registration, no tracking, and no character limits. Runs entirely in your browser's native runtime.

---

## 🛠️ Installation Guide

Opera GX is based on Chromium, allowing you to load local extensions in Developer Mode in less than a minute.

### Step 1: Open Extension Management
1. Open **Opera GX**.
2. Type `opera://extensions` in your address bar and press Enter.

### Step 2: Enable Developer Mode
* In the top-right corner of the Extensions page, toggle the **Developer mode** switch to **ON**.

### Step 3: Load the Unpacked Extension
1. In the top-left corner, click the **Load unpacked** (Carica estensione non pacchettizzata) button.
2. Select the repository folder containing the `manifest.json` file.
3. Click **Select Folder** (Conferma).

*VoxFlow is now active and ready to go! You will see the glowing soundwave logo in your extension list.*

---

## ⚙️ How to Customize Your Experience

Click the **VoxFlow icon** in your browser toolbar to open the GX Control Dashboard:
* **Enable/Disable Switch**: Toggle the floating select icon on or off dynamically.
* **Voice Registry dropdown**: Scans your operating system and loads available voices in real-time (automatically sorting Italian voices 🇮🇹 to the top). Choose **`Google italiano`** for a hyper-realistic, human-sounding reading experience.
* **Speed & Pitch sliders**: Fine-tune the pitch and default reading speed of the text.
* **Test Bench**: Type a quick sentence and click **"Play Test"** to preview your voice settings directly inside the panel.

> [!NOTE]
> If you have existing tabs open when installing the extension, make sure to **refresh them (F5)** to allow the content script to inject the Shadow DOM player. It will work automatically on all newly opened tabs.

---

## 🚀 Technologies Used
* **Manifest V3 Specification**
* **Pure HTML5 & Vanilla Javascript (ES6+)**
* **Custom Vanilla CSS (with modern variables & CSS custom properties)**
* **Web Speech API (`SpeechSynthesis` & `SpeechSynthesisUtterance`)**

---

## 📄 License
This project is licensed under the MIT License - see the LICENSE file for details.
