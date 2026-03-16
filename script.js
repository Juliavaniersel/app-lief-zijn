document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const apiKeyInput = document.getElementById('api-key-input');
    const saveKeyBtn = document.getElementById('save-key-btn');
    const keyStatus = document.getElementById('key-status');
    const toggleSettingsBtn = document.getElementById('toggle-settings-btn');
    const apiKeyContainer = document.getElementById('api-key-container');
    
    const inputTextStr = document.getElementById('input-text');
    const convertBtn = document.getElementById('convert-btn');
    const btnText = document.querySelector('.btn-text');
    const spinner = document.getElementById('loading-spinner');
    
    const outputSection = document.getElementById('output-section');
    const outputText = document.getElementById('output-text');
    const copyBtn = document.getElementById('copy-btn');
    const feedbackMessage = document.getElementById('feedback-message');

    // Storage Key
    const STORAGE_KEY = 'gemini_api_key_be_nice';

    // Initialize
    initSettings();

    // Event Listeners
    toggleSettingsBtn.addEventListener('click', toggleSettings);
    saveKeyBtn.addEventListener('click', saveApiKey);
    convertBtn.addEventListener('click', handleConversion);
    copyBtn.addEventListener('click', copyToClipboard);

    function initSettings() {
        const savedKey = localStorage.getItem(STORAGE_KEY);
        if (savedKey) {
            apiKeyInput.value = savedKey;
            showStatus(keyStatus, 'API sleutel is opgeslagen!', 'success');
        } else {
            // Give a visual hint to open settings if no key is present
            toggleSettingsBtn.classList.add('pulse');
        }
    }

    function toggleSettings() {
        apiKeyContainer.classList.toggle('hidden');
        if(!apiKeyContainer.classList.contains('hidden')){
           toggleSettingsBtn.classList.remove('pulse');
        }
    }

    function saveApiKey() {
        const key = apiKeyInput.value.trim();
        if (key) {
            localStorage.setItem(STORAGE_KEY, key);
            showStatus(keyStatus, 'Sleutel succesvol opgeslagen! ✨', 'success');
            setTimeout(() => {
                apiKeyContainer.classList.add('hidden');
            }, 1500);
        } else {
            localStorage.removeItem(STORAGE_KEY);
            showStatus(keyStatus, 'Sleutel verwijderd.', 'error');
        }
    }

    function showStatus(element, message, type) {
        element.textContent = message;
        element.className = 'status-message'; // Reset
        element.classList.add(`status-${type}`);
        
        if(element.id === 'feedback-message') {
            setTimeout(() => {
                element.textContent = '';
            }, 3000);
        }
    }

    async function handleConversion() {
        const text = inputTextStr.value.trim();
        const apiKey = localStorage.getItem(STORAGE_KEY);

        if (!text) {
            alert('Typ eerst een zin in!');
            return;
        }

        if (!apiKey) {
            alert('Sla eerst je Gemini API sleutel op bij instellingen (⚙️).');
            apiKeyContainer.classList.remove('hidden');
            apiKeyInput.focus();
            return;
        }

        // UI Loading State
        setLoading(true);
        outputSection.classList.add('hidden');

        try {
            const nicerText = await callGeminiAPI(text, apiKey);
            
            // Show successful response
            outputText.textContent = nicerText;
            outputSection.classList.remove('hidden');
            
            // Scroll down a bit on mobile
            outputSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

        } catch (error) {
            console.error('API Error:', error);
            alert(`Er is een fout opgetreden: ${error.message}\nControleer of je API sleutel klopt.`);
        } finally {
            setLoading(false);
        }
    }

    function setLoading(isLoading) {
        if (isLoading) {
            convertBtn.disabled = true;
            btnText.classList.add('hidden');
            spinner.classList.remove('hidden');
        } else {
            convertBtn.disabled = false;
            btnText.classList.remove('hidden');
            spinner.classList.add('hidden');
        }
    }

    async function callGeminiAPI(text, apiKey) {
        const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;
        
        const systemPrompt = `Je bent een behulpzame assistent die ruwe, botte of onhandige Nederlandse zinnen herschrijft naar extreem vriendelijke, beleefde, empathische en constructieve zinnen. Behoud de originele intentie, maar maak de toon lief en begripvol. Geef ALLEEN de herschreven zin terug, zonder extra uitleg of aanhalingstekens.`;

        const requestBody = {
            contents: [
                {
                    parts: [
                        { text: systemPrompt },
                        { text: `Herschrijf dit vriedelijk: "${text}"` }
                    ]
                }
            ],
            generationConfig: {
                temperature: 0.7,
                maxOutputTokens: 2048,
            }
        };

        const response = await fetch(endpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(requestBody)
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error?.message || 'Fout bij communicatie met API');
        }

        const data = await response.json();
        
        // Extract the generated text
        if (data.candidates && data.candidates[0].content.parts[0].text) {
            return data.candidates[0].content.parts[0].text.trim();
        } else {
            throw new Error('Geen geldig antwoord van Gemini ontvangen.');
        }
    }

    function copyToClipboard() {
        const textToCopy = outputText.textContent;
        if (!textToCopy) return;

        navigator.clipboard.writeText(textToCopy).then(() => {
            showStatus(feedbackMessage, 'Gekopieerd! 📋✨', 'success');
        }).catch(err => {
            console.error('Failed to copy: ', err);
            showStatus(feedbackMessage, 'Kopiëren mislukt.', 'error');
        });
    }
});
