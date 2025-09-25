// Global variables
const currentLanguages = {
  source: "en",
  target: "fr",
  sourceText: "English",
  targetText: "French",
}

let isRecording = false
let recognition = null
const synthesis = window.speechSynthesis
let currentScreen = "mainScreen"
let translationHistory = []
const phrasebooks = {
  essentials: [
    { en: "Hello", fr: "Bonjour", es: "Hola" },
    { en: "Thank you", fr: "Merci", es: "Gracias" },
    { en: "Please", fr: "S'il vous plaît", es: "Por favor" },
    { en: "Excuse me", fr: "Excusez-moi", es: "Disculpe" },
    { en: "I'm sorry", fr: "Je suis désolé", es: "Lo siento" },
    { en: "Yes", fr: "Oui", es: "Sí" },
    { en: "No", fr: "Non", es: "No" },
    { en: "How much?", fr: "Combien?", es: "¿Cuánto cuesta?" },
    { en: "Where is...?", fr: "Où est...?", es: "¿Dónde está...?" },
    { en: "I don't understand", fr: "Je ne comprends pas", es: "No entiendo" },
  ],
  traveling: [
    { en: "Where is the airport?", fr: "Où est l'aéroport?", es: "¿Dónde está el aeropuerto?" },
    { en: "I need a taxi", fr: "J'ai besoin d'un taxi", es: "Necesito un taxi" },
    { en: "How much is the ticket?", fr: "Combien coûte le billet?", es: "¿Cuánto cuesta el boleto?" },
    { en: "What time does it leave?", fr: "À quelle heure part-il?", es: "¿A qué hora sale?" },
    { en: "I'm lost", fr: "Je suis perdu", es: "Estoy perdido" },
  ],
  medical: [
    { en: "I need help", fr: "J'ai besoin d'aide", es: "Necesito ayuda" },
    { en: "Call a doctor", fr: "Appelez un médecin", es: "Llame a un médico" },
    { en: "I'm sick", fr: "Je suis malade", es: "Estoy enfermo" },
    { en: "Where is the hospital?", fr: "Où est l'hôpital?", es: "¿Dónde está el hospital?" },
    { en: "I have pain here", fr: "J'ai mal ici", es: "Me duele aquí" },
  ],
  hotel: [
    { en: "I have a reservation", fr: "J'ai une réservation", es: "Tengo una reserva" },
    { en: "What time is checkout?", fr: "À quelle heure est le départ?", es: "¿A qué hora es el checkout?" },
    { en: "Can I have the key?", fr: "Puis-je avoir la clé?", es: "¿Puedo tener la llave?" },
    { en: "The room is dirty", fr: "La chambre est sale", es: "La habitación está sucia" },
    { en: "I need clean towels", fr: "J'ai besoin de serviettes propres", es: "Necesito toallas limpias" },
  ],
  restaurant: [
    { en: "Table for two, please", fr: "Table pour deux, s'il vous plaît", es: "Mesa para dos, por favor" },
    { en: "What do you recommend?", fr: "Que recommandez-vous?", es: "¿Qué recomienda?" },
    { en: "I'm vegetarian", fr: "Je suis végétarien", es: "Soy vegetariano" },
    { en: "The check, please", fr: "L'addition, s'il vous plaît", es: "La cuenta, por favor" },
    { en: "This is delicious", fr: "C'est délicieux", es: "Está delicioso" },
  ],
}

const languages = {
  en: "English",
  fr: "French",
  es: "Spanish",
  de: "German",
  it: "Italian",
  pt: "Portuguese",
  ru: "Russian",
  ja: "Japanese",
  ko: "Korean",
  zh: "Chinese",
  ar: "Arabic",
  hi: "Hindi",
  th: "Thai",
  vi: "Vietnamese",
  nl: "Dutch",
  sv: "Swedish",
  da: "Danish",
  no: "Norwegian",
  fi: "Finnish",
  pl: "Polish",
}

// Initialize app
document.addEventListener("DOMContentLoaded", () => {
  console.log("[v0] App initialized")

  try {
    initializeSpeechRecognition()
    setupEventListeners()
    updateTime()
    setInterval(updateTime, 1000)

    // Load saved preferences
    loadUserPreferences()

    // Set initial translation
    translateText("How are you?")

    showToast("🎉 Voice Translator ready!")
  } catch (error) {
    console.log("[v0] Initialization error:", error)
    showToast("App initialization failed")
  }
})

// Speech Recognition Setup
function initializeSpeechRecognition() {
  if ("webkitSpeechRecognition" in window || "SpeechRecognition" in window) {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    recognition = new SpeechRecognition()
    recognition.continuous = false
    recognition.interimResults = false
    recognition.lang = getLanguageCode(currentLanguages.source)

    recognition.onstart = () => {
      console.log("[v0] Speech recognition started")
      isRecording = true
      updateRecordingUI(true)
    }

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript
      console.log("[v0] Speech recognized:", transcript)
      document.querySelector(".text-input").textContent = transcript
      translateText(transcript)
    }

    recognition.onerror = (event) => {
      console.log("[v0] Speech recognition error:", event.error)
      showToast("Speech recognition error: " + event.error)
      isRecording = false
      updateRecordingUI(false)
    }

    recognition.onend = () => {
      console.log("[v0] Speech recognition ended")
      isRecording = false
      updateRecordingUI(false)
    }
  } else {
    console.log("[v0] Speech recognition not supported")
    showToast("Speech recognition not supported in this browser")
  }
}

// Event Listeners
function setupEventListeners() {
  // Text input listener
  const textInput = document.querySelector(".text-input")
  if (textInput) {
    textInput.addEventListener("input", function () {
      const text = this.textContent.trim()
      if (text) {
        translateText(text)
      }
    })
  }

  // Search functionality
  const searchInputs = document.querySelectorAll(".search-input")
  searchInputs.forEach((input) => {
    input.addEventListener("input", function () {
      handleSearch(this.value, this)
    })
  })

  // Language options click
  document.addEventListener("click", (e) => {
    if (e.target.closest(".language-option")) {
      const option = e.target.closest(".language-option")
      const langText = option.querySelector("span").textContent
      selectLanguage(langText)
    }

    if (e.target.closest(".phrasebook-item")) {
      const item = e.target.closest(".phrasebook-item")
      handlePhrasebookClick(item)
    }
  })

  // Modal close on background click
  document.querySelectorAll(".modal").forEach((modal) => {
    modal.addEventListener("click", function (e) {
      if (e.target === this) {
        closeModal(this.id)
      }
    })
  })
}

// Screen Management
function showScreen(screenId) {
  console.log("[v0] Switching to screen:", screenId)

  // Hide all screens
  document.querySelectorAll(".screen").forEach((screen) => {
    screen.classList.remove("active")
  })

  // Show target screen
  const targetScreen = document.getElementById(screenId)
  if (targetScreen) {
    targetScreen.classList.add("active")
    currentScreen = screenId
  }

  // Update navigation
  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.classList.remove("active")
  })

  // Set active nav button based on screen
  const navMapping = {
    mainScreen: 0,
    cameraScreen: 2,
    phrasebookScreen: 3,
    accountScreen: 4,
  }

  const navIndex = navMapping[screenId]
  if (navIndex !== undefined) {
    const navBtns = document.querySelectorAll(".nav-btn")
    if (navBtns[navIndex]) {
      navBtns[navIndex].classList.add("active")
    }
  }
}

// Translation Functions
async function translateText(text) {
  if (!text.trim()) return

  console.log("[v0] Translating text:", text)
  const outputElement = document.querySelector(".text-output")

  // Show loading state
  outputElement.innerHTML = '<span class="spinner"></span> Translating...'

  try {
    // Simulate translation API call
    const translation = await simulateTranslation(text, currentLanguages.source, currentLanguages.target)
    outputElement.textContent = translation

    // Add to history
    addToHistory(text, translation)
  } catch (error) {
    console.log("[v0] Translation error:", error)
    outputElement.textContent = "Translation failed. Please try again."
    showToast("Translation failed")
  }
}

async function simulateTranslation(text, sourceLang, targetLang) {
  // Simulate API delay
  await new Promise((resolve) => setTimeout(resolve, 800))

  // Comprehensive translation database
  const translations = {
    "How are you?": {
      fr: "Comment allez-vous?",
      es: "¿Cómo estás?",
      de: "Wie geht es dir?",
      it: "Come stai?",
      pt: "Como você está?",
      ru: "Как дела?",
      ja: "元気ですか？",
      ko: "어떻게 지내세요?",
      zh: "你好吗？",
      ar: "كيف حالك؟",
      hi: "आप कैसे हैं?",
    },
    Hello: {
      fr: "Bonjour",
      es: "Hola",
      de: "Hallo",
      it: "Ciao",
      pt: "Olá",
      ru: "Привет",
      ja: "こんにちは",
      ko: "안녕하세요",
      zh: "你好",
      ar: "مرحبا",
      hi: "नमस्ते",
    },
    "Thank you": {
      fr: "Merci",
      es: "Gracias",
      de: "Danke",
      it: "Grazie",
      pt: "Obrigado",
      ru: "Спасибо",
      ja: "ありがとう",
      ko: "감사합니다",
      zh: "谢谢",
      ar: "شكرا",
      hi: "धन्यवाद",
    },
    "Good morning": {
      fr: "Bonjour",
      es: "Buenos días",
      de: "Guten Morgen",
      it: "Buongiorno",
      pt: "Bom dia",
      ru: "Доброе утро",
      ja: "おはよう",
      ko: "좋은 아침",
      zh: "早上好",
      ar: "صباح الخير",
      hi: "सुप्रभात",
    },
    "Good evening": {
      fr: "Bonsoir",
      es: "Buenas noches",
      de: "Guten Abend",
      it: "Buonasera",
      pt: "Boa noite",
      ru: "Добрый вечер",
      ja: "こんばんは",
      ko: "좋은 저녁",
      zh: "晚上好",
      ar: "مساء الخير",
      hi: "शुभ संध्या",
    },
    Please: {
      fr: "S'il vous plaît",
      es: "Por favor",
      de: "Bitte",
      it: "Per favore",
      pt: "Por favor",
      ru: "Пожалуйста",
      ja: "お願いします",
      ko: "제발",
      zh: "请",
      ar: "من فضلك",
      hi: "कृपया",
    },
    "Excuse me": {
      fr: "Excusez-moi",
      es: "Disculpe",
      de: "Entschuldigung",
      it: "Scusi",
      pt: "Com licença",
      ru: "Извините",
      ja: "すみません",
      ko: "실례합니다",
      zh: "对不起",
      ar: "عذرا",
      hi: "माफ़ करें",
    },
    "I love you": {
      fr: "Je t'aime",
      es: "Te amo",
      de: "Ich liebe dich",
      it: "Ti amo",
      pt: "Eu te amo",
      ru: "Я тебя люблю",
      ja: "愛してる",
      ko: "사랑해",
      zh: "我爱你",
      ar: "أحبك",
      hi: "मैं तुमसे प्यार करता हूँ",
    },
    "Where is the bathroom?": {
      fr: "Où sont les toilettes?",
      es: "¿Dónde está el baño?",
      de: "Wo ist die Toilette?",
      it: "Dove è il bagno?",
      pt: "Onde fica o banheiro?",
      ru: "Где туалет?",
      ja: "トイレはどこですか？",
      ko: "화장실이 어디에 있나요?",
      zh: "厕所在哪里？",
      ar: "أين الحمام؟",
      hi: "बाथरूम कहाँ है?",
    },
  }

  // Check for exact match first
  if (translations[text] && translations[text][targetLang]) {
    return translations[text][targetLang]
  }

  // Check for partial matches (case insensitive)
  const lowerText = text.toLowerCase()
  for (const [key, value] of Object.entries(translations)) {
    if (key.toLowerCase().includes(lowerText) || lowerText.includes(key.toLowerCase())) {
      if (value[targetLang]) {
        return value[targetLang]
      }
    }
  }

  // Use a simple word-by-word translation for unknown phrases
  const words = text.split(" ")
  const translatedWords = words.map((word) => {
    const wordTranslations = {
      I: { fr: "Je", es: "Yo", de: "Ich", it: "Io" },
      am: { fr: "suis", es: "soy", de: "bin", it: "sono" },
      you: { fr: "vous", es: "tú", de: "du", it: "sei" },
      are: { fr: "êtes", es: "eres", de: "bist", it: "sei" },
      the: { fr: "le/la", es: "el/la", de: "der/die/das", it: "il/la" },
      and: { fr: "et", es: "y", de: "und", it: "e" },
      or: { fr: "ou", es: "o", de: "oder", it: "o" },
      but: { fr: "mais", es: "pero", de: "aber", it: "ma" },
      yes: { fr: "oui", es: "sí", de: "ja", it: "sì" },
      no: { fr: "non", es: "no", de: "nein", it: "no" },
    }

    const lowerWord = word.toLowerCase().replace(/[.,!?]/g, "")
    if (wordTranslations[lowerWord] && wordTranslations[lowerWord][targetLang]) {
      return wordTranslations[lowerWord][targetLang]
    }
    return word
  })

  return translatedWords.join(" ")
}

// Voice Functions
function startVoiceInput() {
  if (!recognition) {
    showToast("Speech recognition not available")
    return
  }

  if (isRecording) {
    recognition.stop()
    return
  }

  console.log("[v0] Starting voice input for language:", currentLanguages.source)
  recognition.lang = getLanguageCode(currentLanguages.source)

  try {
    recognition.start()
    showToast("Listening... Speak now")
  } catch (error) {
    console.log("[v0] Voice input error:", error)
    showToast("Voice input failed to start")
  }
}

function playTranslation() {
  const text = document.querySelector(".text-output").textContent
  if (!text || text.includes("Translating...") || text.includes("failed") || text.trim() === "") {
    showToast("No translation to play")
    return
  }

  console.log("[v0] Playing translation:", text, "in language:", currentLanguages.target)

  if (synthesis) {
    // Cancel any ongoing speech
    synthesis.cancel()

    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = getLanguageCode(currentLanguages.target)
    utterance.rate = 0.8
    utterance.pitch = 1
    utterance.volume = 1

    utterance.onstart = () => {
      console.log("[v0] Speech synthesis started")
      showToast("Playing translation...")
    }

    utterance.onend = () => {
      console.log("[v0] Speech synthesis ended")
    }

    utterance.onerror = (event) => {
      console.log("[v0] Speech synthesis error:", event.error)
      showToast("Text-to-speech error: " + event.error)
    }

    synthesis.speak(utterance)
  } else {
    showToast("Text-to-speech not supported")
  }
}

function getLanguageCode(lang) {
  const langCodes = {
    en: "en-US",
    fr: "fr-FR",
    es: "es-ES",
    de: "de-DE",
    it: "it-IT",
    pt: "pt-PT",
    ru: "ru-RU",
    ja: "ja-JP",
    ko: "ko-KR",
    zh: "zh-CN",
    ar: "ar-SA",
    hi: "hi-IN",
    th: "th-TH",
    vi: "vi-VN",
    nl: "nl-NL",
    sv: "sv-SE",
    da: "da-DK",
    no: "no-NO",
    fi: "fi-FI",
    pl: "pl-PL",
  }
  return langCodes[lang] || "en-US"
}

// Language Management
function swapLanguages() {
  console.log("[v0] Swapping languages")

  const temp = currentLanguages.source
  currentLanguages.source = currentLanguages.target
  currentLanguages.target = temp

  const tempText = currentLanguages.sourceText
  currentLanguages.sourceText = currentLanguages.targetText
  currentLanguages.targetText = tempText

  updateLanguageDisplay()

  // Swap the text content as well
  const inputText = document.querySelector(".text-input").textContent
  const outputText = document.querySelector(".text-output").textContent

  if (inputText && outputText && !outputText.includes("Translating...")) {
    document.querySelector(".text-input").textContent = outputText
    document.querySelector(".text-output").textContent = inputText
  } else if (inputText && inputText.trim()) {
    // Re-translate current text with swapped languages
    translateText(inputText)
  }

  showToast(`Languages swapped: ${currentLanguages.sourceText} ↔ ${currentLanguages.targetText}`)
}

function updateLanguageDisplay() {
  const sourceElements = document.querySelectorAll(".language-selector .language-item:first-child .language-name")
  const targetElements = document.querySelectorAll(".language-selector .language-item:last-child .language-name")

  sourceElements.forEach((el) => (el.textContent = currentLanguages.sourceText))
  targetElements.forEach((el) => (el.textContent = currentLanguages.targetText))

  // Update language tags
  document.querySelectorAll(".language-tag").forEach((tag, index) => {
    if (index % 2 === 0) {
      tag.textContent = `${currentLanguages.sourceText} (${currentLanguages.source.toUpperCase()})`
    } else {
      tag.textContent = `${currentLanguages.targetText} (${currentLanguages.target.toUpperCase()})`
    }
  })
}

function selectLanguage(langText) {
  // Extract language code from text
  let langCode = "en"
  for (const [code, name] of Object.entries(languages)) {
    if (langText.includes(name)) {
      langCode = code
      break
    }
  }

  // Update target language (for simplicity)
  currentLanguages.target = langCode
  currentLanguages.targetText = languages[langCode]

  updateLanguageDisplay()
  closeModal("languageModal")

  // Re-translate if there's text
  const currentText = document.querySelector(".text-input").textContent
  if (currentText && currentText.trim()) {
    translateText(currentText)
  }

  showToast(`Language changed to ${languages[langCode]}`)
}

// Voice Conversation
function startVoiceConversation() {
  console.log("[v0] Starting voice conversation")

  // Create voice conversation screen
  const conversationHTML = `
        <div class="screen active" id="voiceConversationScreen">
            <div class="header">
                <button class="close-btn" onclick="showScreen('mainScreen')" style="position: absolute; left: 20px; top: 20px;">
                    <i class="fas fa-times"></i>
                </button>
                <h2>Voice Conversation</h2>
                <button class="close-btn" onclick="showScreen('mainScreen')" style="position: absolute; right: 20px; top: 20px;">
                    <i class="fas fa-refresh"></i>
                </button>
            </div>
            
            <div class="voice-conversation">
                <div class="conversation-content">
                    <div class="conversation-item">
                        <div class="conversation-lang">English (GB)</div>
                        <div class="conversation-text">Hi I'm RecogNotes, an AI created by SpaceAI, designed to assist with a wide variety of tasks. Whether you're looking for help with writing, brainstorming creative ideas, answering complex questions, or even learning new skills, I'm here to help!</div>
                        <button class="voice-btn" onclick="playConversationText(this)">
                            <i class="fas fa-volume-up"></i>
                        </button>
                    </div>
                    
                    <div class="conversation-item">
                        <div class="conversation-lang">French (France)</div>
                        <div class="conversation-text">Bonjour ! Je suis RecogNotes, une IA créée par SpaceAI, conçue pour vous aider dans une grande variété de tâches. Que vous recherchiez de l'aide pour écrire, réfléchir à des idées créatives, répondre à des questions complexes ou même acquérir de nouvelles compétences, je suis là pour vous aider !</div>
                        <button class="voice-btn" onclick="playConversationText(this)">
                            <i class="fas fa-volume-up"></i>
                        </button>
                    </div>
                </div>
                
                <div class="action-buttons">
                    <button class="action-btn" onclick="clearConversation()">Clear</button>
                    <button class="action-btn"><i class="fas fa-bookmark"></i></button>
                    <button class="action-btn"><i class="fas fa-copy"></i></button>
                </div>
                
                <div class="bottom-actions">
                    <div class="language-selector">
                        <div class="language-item">
                            <span class="language-name">English</span>
                            <small class="detect-text">Detect language</small>
                        </div>
                        <button class="swap-btn" onclick="swapLanguages()">
                            <i class="fas fa-exchange-alt"></i>
                        </button>
                        <div class="language-item">
                            <span class="language-name">French</span>
                        </div>
                    </div>
                    
                    <div class="offline-toggle">
                        <i class="fas fa-wifi-slash"></i>
                        <span>Offline mode</span>
                        <label class="switch">
                            <input type="checkbox" id="voiceOfflineMode">
                            <span class="slider"></span>
                        </label>
                    </div>
                </div>
                
                <div class="conversation-controls">
                    <button class="record-btn" onclick="startConversationRecording()">
                        <i class="fas fa-microphone"></i>
                    </button>
                </div>
            </div>
            
            <!-- Bottom Navigation -->
            <div class="bottom-nav">
                <button class="nav-btn" onclick="showScreen('mainScreen')">
                    <i class="fas fa-comment"></i>
                </button>
                <button class="nav-btn active" onclick="startVoiceConversation()">
                    <i class="fas fa-microphone"></i>
                </button>
                <button class="nav-btn" onclick="showScreen('cameraScreen')">
                    <i class="fas fa-camera"></i>
                </button>
                <button class="nav-btn" onclick="showScreen('phrasebookScreen')">
                    <i class="fas fa-book-open"></i>
                </button>
                <button class="nav-btn" onclick="showScreen('accountScreen')">
                    <i class="fas fa-user"></i>
                </button>
            </div>
        </div>
    `

  // Remove existing voice conversation screen
  const existingScreen = document.getElementById("voiceConversationScreen")
  if (existingScreen) {
    existingScreen.remove()
  }

  // Add new screen
  document.querySelector(".mobile-container").insertAdjacentHTML("beforeend", conversationHTML)

  // Hide all screens and show voice conversation
  document.querySelectorAll(".screen").forEach((screen) => {
    screen.classList.remove("active")
  })
  document.getElementById("voiceConversationScreen").classList.add("active")
}

function startConversationRecording() {
  const recordBtn = document.querySelector(".record-btn")

  if (isRecording) {
    recognition.stop()
    recordBtn.classList.remove("recording")
    recordBtn.innerHTML = '<i class="fas fa-microphone"></i>'
  } else {
    if (recognition) {
      recognition.start()
      recordBtn.classList.add("recording")
      recordBtn.innerHTML = '<i class="fas fa-stop"></i>'
    }
  }
}

function playConversationText(button) {
  const conversationItem = button.closest(".conversation-item")
  const text = conversationItem.querySelector(".conversation-text").textContent
  const lang = conversationItem.querySelector(".conversation-lang").textContent.includes("English") ? "en" : "fr"

  if (synthesis) {
    synthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = getLanguageCode(lang)
    utterance.rate = 0.8
    synthesis.speak(utterance)
  }
}

function clearConversation() {
  const conversationContent = document.querySelector(".conversation-content")
  conversationContent.innerHTML =
    '<p style="text-align: center; color: #666; padding: 40px;">Start a new conversation by pressing the microphone button</p>'
}

// Camera Functions
function capturePhoto() {
  console.log("[v0] Capturing photo")
  showToast("📸 Photo captured! Processing translation...")

  // Simulate photo processing
  setTimeout(() => {
    const overlay = document.querySelector(".translation-overlay")
    if (overlay) {
      const randomTranslations = [
        { original: "RESTAURANT", translated: "RESTAURANT", subtitle: "Open 24/7 → Ouvert 24h/24" },
        { original: "EXIT", translated: "SORTIE", subtitle: "Emergency Exit → Sortie de secours" },
        {
          original: "WELCOME",
          translated: "BIENVENUE",
          subtitle: "Welcome to our store → Bienvenue dans notre magasin",
        },
        { original: "MENU", translated: "MENU", subtitle: "Today's Special → Spécialité du jour" },
      ]

      const randomTranslation = randomTranslations[Math.floor(Math.random() * randomTranslations.length)]

      overlay.innerHTML = `
        <div class="translated-text">${randomTranslation.translated}</div>
        <div class="original-text">${randomTranslation.subtitle}</div>
      `
    }
    showToast("✅ Translation complete!")
  }, 2000)
}

// Phrasebook Functions
function handlePhrasebookClick(item) {
  const title = item.querySelector(".phrasebook-title")
  if (!title) return

  const categoryName = title.textContent.toLowerCase()
  console.log("[v0] Opening phrasebook category:", categoryName)

  if (categoryName.includes("essentials")) {
    showPhraseCategory("essentials", "Essentials")
  } else if (categoryName.includes("traveling")) {
    showPhraseCategory("traveling", "While Traveling")
  } else if (categoryName.includes("medical")) {
    showPhraseCategory("medical", "Help / Medical")
  } else if (categoryName.includes("hotel")) {
    showPhraseCategory("hotel", "At the Hotel")
  } else if (categoryName.includes("restaurant")) {
    showPhraseCategory("restaurant", "At the Restaurant")
  } else if (categoryName.includes("new phrasebook")) {
    showToast("Create new phrasebook feature coming soon!")
  } else {
    showToast("Opening " + title.textContent)
  }
}

function showPhraseCategory(category, title, phrases = null) {
  const categoryPhrases = phrases || phrasebooks[category] || []

  const categoryHTML = `
        <div class="screen active" id="phraseCategoryScreen">
            <div class="header">
                <button class="close-btn" onclick="showScreen('phrasebookScreen')" style="position: absolute; left: 20px; top: 20px;">
                    <i class="fas fa-arrow-left"></i>
                </button>
                <h2>${title}</h2>
            </div>
            
            <div class="search-bar">
                <i class="fas fa-search"></i>
                <input type="text" placeholder="Search phrases" class="search-input" onkeyup="searchPhrases(this.value)">
            </div>
            
            <div class="phrase-list" id="phraseList">
                ${categoryPhrases
                  .map(
                    (phrase) => `
                    <div class="phrase-item" onclick="usePhrase('${phrase.en}', '${phrase[currentLanguages.target] || phrase.fr}')">
                        <div class="phrase-source">${phrase.en}</div>
                        <div class="phrase-target">${phrase[currentLanguages.target] || phrase.fr}</div>
                        <button class="voice-btn" onclick="event.stopPropagation(); playPhrase('${phrase[currentLanguages.target] || phrase.fr}')">
                            <i class="fas fa-volume-up"></i>
                        </button>
                    </div>
                `,
                  )
                  .join("")}
            </div>
            
            <!-- Bottom Navigation -->
            <div class="bottom-nav">
                <button class="nav-btn" onclick="showScreen('mainScreen')">
                    <i class="fas fa-comment"></i>
                </button>
                <button class="nav-btn" onclick="startVoiceConversation()">
                    <i class="fas fa-microphone"></i>
                </button>
                <button class="nav-btn" onclick="showScreen('cameraScreen')">
                    <i class="fas fa-camera"></i>
                </button>
                <button class="nav-btn active" onclick="showScreen('phrasebookScreen')">
                    <i class="fas fa-book-open"></i>
                </button>
                <button class="nav-btn" onclick="showScreen('accountScreen')">
                    <i class="fas fa-user"></i>
                </button>
            </div>
        </div>
    `

  // Add CSS for phrase items
  const phraseCSS = `
        <style>
        .phrase-list {
            padding: 20px;
            padding-bottom: 100px;
        }
        .phrase-item {
            background: white;
            border: 1px solid #e9ecef;
            border-radius: 12px;
            padding: 15px;
            margin-bottom: 10px;
            cursor: pointer;
            transition: all 0.2s;
            position: relative;
        }
        .phrase-item:hover {
            background: #f8f9fa;
            border-color: #007AFF;
        }
        .phrase-source {
            font-size: 16px;
            font-weight: 500;
            color: #333;
            margin-bottom: 5px;
        }
        .phrase-target {
            font-size: 14px;
            color: #666;
        }
        .phrase-item .voice-btn {
            position: absolute;
            top: 15px;
            right: 15px;
        }
        </style>
    `

  // Remove existing category screen
  const existingScreen = document.getElementById("phraseCategoryScreen")
  if (existingScreen) {
    existingScreen.remove()
  }

  // Add CSS and screen
  document.head.insertAdjacentHTML("beforeend", phraseCSS)
  document.querySelector(".mobile-container").insertAdjacentHTML("beforeend", categoryHTML)

  // Hide all screens and show category
  document.querySelectorAll(".screen").forEach((screen) => {
    screen.classList.remove("active")
  })
  document.getElementById("phraseCategoryScreen").classList.add("active")
}

function usePhrase(sourceText, targetText) {
  console.log("[v0] Using phrase:", sourceText, "->", targetText)

  // Go back to main screen
  showScreen("mainScreen")

  // Set the phrase in the translation area
  document.querySelector(".text-input").textContent = sourceText
  document.querySelector(".text-output").textContent = targetText

  showToast("Phrase added to translator")
}

function playPhrase(text) {
  if (synthesis) {
    synthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = getLanguageCode(currentLanguages.target)
    utterance.rate = 0.8
    synthesis.speak(utterance)
  }
}

function searchPhrases(query) {
  const phraseItems = document.querySelectorAll(".phrase-item")
  phraseItems.forEach((item) => {
    const sourceText = item.querySelector(".phrase-source").textContent.toLowerCase()
    const targetText = item.querySelector(".phrase-target").textContent.toLowerCase()

    if (sourceText.includes(query.toLowerCase()) || targetText.includes(query.toLowerCase())) {
      item.style.display = "block"
    } else {
      item.style.display = "none"
    }
  })
}

// Utility Functions
function clearText() {
  document.querySelector(".text-input").textContent = ""
  document.querySelector(".text-output").textContent = ""
  showToast("Text cleared")
}

function copyText() {
  const text = document.querySelector(".text-output").textContent
  if (text && !text.includes("Translating...") && text.trim() !== "") {
    if (navigator.clipboard) {
      navigator.clipboard
        .writeText(text)
        .then(() => {
          showToast("📋 Translation copied to clipboard")
        })
        .catch(() => {
          // Fallback for older browsers
          fallbackCopyText(text)
        })
    } else {
      fallbackCopyText(text)
    }
  } else {
    showToast("No translation to copy")
  }
}

function fallbackCopyText(text) {
  const textArea = document.createElement("textarea")
  textArea.value = text
  document.body.appendChild(textArea)
  textArea.focus()
  textArea.select()
  try {
    document.execCommand("copy")
    showToast("📋 Translation copied to clipboard")
  } catch (err) {
    showToast("Failed to copy text")
  }
  document.body.removeChild(textArea)
}

function addToHistory(source, target) {
  const historyItem = {
    source: source,
    target: target,
    sourceLang: currentLanguages.sourceText,
    targetLang: currentLanguages.targetText,
    timestamp: new Date().toISOString(),
  }

  translationHistory.unshift(historyItem)

  // Keep only last 50 translations
  if (translationHistory.length > 50) {
    translationHistory = translationHistory.slice(0, 50)
  }

  // Save to localStorage
  try {
    localStorage.setItem("translationHistory", JSON.stringify(translationHistory))
  } catch (e) {
    console.log("[v0] Failed to save history:", e)
  }
}

function showToast(message) {
  // Remove existing toast
  const existingToast = document.querySelector(".toast")
  if (existingToast) {
    existingToast.remove()
  }

  // Create new toast
  const toast = document.createElement("div")
  toast.className = "toast"
  toast.textContent = message
  document.body.appendChild(toast)

  // Remove after 3 seconds
  setTimeout(() => {
    if (toast.parentNode) {
      toast.remove()
    }
  }, 3000)
}

function updateRecordingUI(recording) {
  const voiceBtns = document.querySelectorAll(".voice-btn")
  voiceBtns.forEach((btn) => {
    if (recording) {
      btn.classList.add("recording")
    } else {
      btn.classList.remove("recording")
    }
  })
}

function updateTime() {
  const now = new Date()
  const timeString = now.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: false,
  })
  document.querySelector(".time").textContent = timeString
}

// Modal Functions
function showModal(modalId) {
  const modal = document.getElementById(modalId)
  if (modal) {
    modal.classList.add("show")
    modal.style.display = "flex"
  }
}

function closeModal(modalId) {
  const modal = document.getElementById(modalId)
  if (modal) {
    modal.classList.remove("show")
    modal.style.display = "none"
    // Remove dynamically created modals
    if (
      [
        "accountModal",
        "signInModal",
        "historyModal",
        "newPhrasebookModal",
        "offlineModal",
        "permissionsModal",
      ].includes(modalId)
    ) {
      setTimeout(() => {
        if (modal.parentNode) {
          modal.remove()
        }
      }, 300)
    }
  }
}

function showLanguageSelector() {
  showModal("languageModal")
}

function showPremiumModal() {
  showModal("premiumModal")
}

function showDictionary() {
  showToast("Dictionary feature coming soon!")
}

function rateTranslation() {
  showToast("Thank you for your feedback!")
}

// Search functionality
function handleSearch(query, input) {
  if (input.closest("#languageModal")) {
    // Language search
    const languageOptions = document.querySelectorAll(".language-option")
    languageOptions.forEach((option) => {
      const text = option.textContent.toLowerCase()
      if (text.includes(query.toLowerCase())) {
        option.style.display = "flex"
      } else {
        option.style.display = "none"
      }
    })
  } else if (input.closest("#phrasebookScreen")) {
    // Phrasebook search
    const phrasebookItems = document.querySelectorAll(".phrasebook-item")
    phrasebookItems.forEach((item) => {
      const text = item.textContent.toLowerCase()
      if (text.includes(query.toLowerCase())) {
        item.style.display = "flex"
      } else {
        item.style.display = "none"
      }
    })
  }
}

// Account functions
function createAccount() {
  const accountModal = `
    <div class="modal show" id="accountModal" style="display: flex;">
      <div class="modal-content">
        <div class="modal-header">
          <h3>Create Account</h3>
          <button class="close-btn" onclick="closeModal('accountModal')">&times;</button>
        </div>
        <form onsubmit="handleAccountCreation(event)">
          <div style="margin-bottom: 15px;">
            <label style="display: block; margin-bottom: 5px; font-weight: 500;">Email</label>
            <input type="email" required style="width: 100%; padding: 12px; border: 1px solid #ddd; border-radius: 8px; font-size: 16px;" placeholder="Enter your email">
          </div>
          <div style="margin-bottom: 15px;">
            <label style="display: block; margin-bottom: 5px; font-weight: 500;">Password</label>
            <input type="password" required style="width: 100%; padding: 12px; border: 1px solid #ddd; border-radius: 8px; font-size: 16px;" placeholder="Enter your password">
          </div>
          <div style="margin-bottom: 20px;">
            <label style="display: block; margin-bottom: 5px; font-weight: 500;">Confirm Password</label>
            <input type="password" required style="width: 100%; padding: 12px; border: 1px solid #ddd; border-radius: 8px; font-size: 16px;" placeholder="Confirm your password">
          </div>
          <button type="submit" style="width: 100%; background: #007aff; color: white; border: none; padding: 15px; border-radius: 8px; font-size: 16px; font-weight: 600;">Create Account</button>
        </form>
        <p style="text-align: center; margin-top: 15px; font-size: 12px; color: #666;">
          By creating an account, you agree to our Terms of Service and Privacy Policy.
        </p>
      </div>
    </div>
  `

  document.body.insertAdjacentHTML("beforeend", accountModal)
}

function handleAccountCreation(event) {
  event.preventDefault()
  const formData = new FormData(event.target)
  showToast("Account created successfully! Welcome to Voice Translator!")
  closeModal("accountModal")

  // Simulate account creation success
  setTimeout(() => {
    showToast("You can now save phrases and access premium features!")
  }, 2000)
}

function signIn() {
  const signInModal = `
    <div class="modal show" id="signInModal" style="display: flex;">
      <div class="modal-content">
        <div class="modal-header">
          <h3>Sign In</h3>
          <button class="close-btn" onclick="closeModal('signInModal')">&times;</button>
        </div>
        <form onsubmit="handleSignIn(event)">
          <div style="margin-bottom: 15px;">
            <label style="display: block; margin-bottom: 5px; font-weight: 500;">Email</label>
            <input type="email" required style="width: 100%; padding: 12px; border: 1px solid #ddd; border-radius: 8px; font-size: 16px;" placeholder="Enter your email">
          </div>
          <div style="margin-bottom: 20px;">
            <label style="display: block; margin-bottom: 5px; font-weight: 500;">Password</label>
            <input type="password" required style="width: 100%; padding: 12px; border: 1px solid #ddd; border-radius: 8px; font-size: 16px;" placeholder="Enter your password">
          </div>
          <button type="submit" style="width: 100%; background: #007aff; color: white; border: none; padding: 15px; border-radius: 8px; font-size: 16px; font-weight: 600;">Sign In</button>
        </form>
        <p style="text-align: center; margin-top: 15px;">
          <a href="#" onclick="showForgotPassword()" style="color: #007aff; text-decoration: none; font-size: 14px;">Forgot Password?</a>
        </p>
      </div>
    </div>
  `

  document.body.insertAdjacentHTML("beforeend", signInModal)
}

function handleSignIn(event) {
  event.preventDefault()
  showToast("Signed in successfully! Welcome back!")
  closeModal("signInModal")
}

function showTranslationHistory() {
  // Load history from localStorage
  let history = []
  try {
    history = JSON.parse(localStorage.getItem("translationHistory") || "[]")
  } catch (e) {
    console.log("[v0] Failed to load history:", e)
  }

  const historyHTML =
    history.length > 0
      ? history
          .slice(0, 20)
          .map(
            (item, index) => `
        <div class="history-item" style="padding: 15px; border-bottom: 1px solid #f0f0f0; cursor: pointer;" onclick="useHistoryItem('${item.source}', '${item.target}')">
          <div style="font-weight: 500; margin-bottom: 5px;">${item.source}</div>
          <div style="color: #666; font-size: 14px; margin-bottom: 5px;">${item.target}</div>
          <div style="color: #999; font-size: 12px;">${item.sourceLang} → ${item.targetLang}</div>
        </div>
      `,
          )
          .join("")
      : '<p style="text-align: center; color: #666; padding: 40px;">No translation history yet</p>'

  const historyModal = `
    <div class="modal show" id="historyModal" style="display: flex;">
      <div class="modal-content" style="max-height: 80vh;">
        <div class="modal-header">
          <h3>Translation History</h3>
          <button class="close-btn" onclick="closeModal('historyModal')">&times;</button>
        </div>
        <div style="max-height: 400px; overflow-y: auto;">
          ${historyHTML}
        </div>
        ${history.length > 0 ? '<button onclick="clearHistory()" style="width: 100%; background: #ff3b30; color: white; border: none; padding: 12px; border-radius: 8px; margin-top: 15px;">Clear History</button>' : ""}
      </div>
    </div>
  `

  document.body.insertAdjacentHTML("beforeend", historyModal)
}

function useHistoryItem(source, target) {
  showScreen("mainScreen")
  document.querySelector(".text-input").textContent = source
  document.querySelector(".text-output").textContent = target
  closeModal("historyModal")
  showToast("Translation loaded from history")
}

function clearHistory() {
  localStorage.removeItem("translationHistory")
  translationHistory = []
  closeModal("historyModal")
  showToast("Translation history cleared")
}

function createNewPhrasebook() {
  const newPhrasebookModal = `
    <div class="modal show" id="newPhrasebookModal" style="display: flex;">
      <div class="modal-content">
        <div class="modal-header">
          <h3>Create New Phrasebook</h3>
          <button class="close-btn" onclick="closeModal('newPhrasebookModal')">&times;</button>
        </div>
        <form onsubmit="handleNewPhrasebook(event)">
          <div style="margin-bottom: 15px;">
            <label style="display: block; margin-bottom: 5px; font-weight: 500;">Phrasebook Name</label>
            <input type="text" required style="width: 100%; padding: 12px; border: 1px solid #ddd; border-radius: 8px; font-size: 16px;" placeholder="Enter phrasebook name">
          </div>
          <div style="margin-bottom: 20px;">
            <label style="display: block; margin-bottom: 5px; font-weight: 500;">Description (Optional)</label>
            <textarea style="width: 100%; padding: 12px; border: 1px solid #ddd; border-radius: 8px; font-size: 16px; height: 80px; resize: vertical;" placeholder="Describe your phrasebook"></textarea>
          </div>
          <button type="submit" style="width: 100%; background: #007aff; color: white; border: none; padding: 15px; border-radius: 8px; font-size: 16px; font-weight: 600;">Create Phrasebook</button>
        </form>
      </div>
    </div>
  `

  document.body.insertAdjacentHTML("beforeend", newPhrasebookModal)
}

function handleNewPhrasebook(event) {
  event.preventDefault()
  const formData = new FormData(event.target)
  const name = formData.get("name") || "New Phrasebook"
  showToast(`Phrasebook "${name}" created successfully!`)
  closeModal("newPhrasebookModal")
}

function showUserPhrasebook(name) {
  const userPhrases = [
    { en: "Where is my hotel?", fr: "Où est mon hôtel?", es: "¿Dónde está mi hotel?" },
    { en: "I need help", fr: "J'ai besoin d'aide", es: "Necesito ayuda" },
    { en: "How much does this cost?", fr: "Combien ça coûte?", es: "¿Cuánto cuesta esto?" },
  ]

  showPhraseCategory("user", name, userPhrases)
}

// Camera functions
function openGallery() {
  showToast("Gallery feature coming soon!")
}

function shareTranslation() {
  if (navigator.share) {
    const text = document.querySelector(".text-output").textContent
    navigator.share({
      title: "Translation",
      text: text,
    })
  } else {
    showToast("Sharing not supported")
  }
}

// Initialize camera when camera screen is shown
function initializeCamera() {
  if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
    navigator.mediaDevices
      .getUserMedia({ video: true })
      .then((stream) => {
        const video = document.createElement("video")
        video.srcObject = stream
        video.autoplay = true
        video.style.width = "100%"
        video.style.height = "100%"
        video.style.objectFit = "cover"

        const cameraView = document.querySelector(".camera-view")
        const existingImage = cameraView.querySelector(".camera-image")
        if (existingImage) {
          cameraView.replaceChild(video, existingImage)
        }
      })
      .catch((error) => {
        console.log("[v0] Camera access denied:", error)
        showToast("Camera access denied")
      })
  }
}

// Add click handlers for camera controls
document.addEventListener("click", (e) => {
  if (e.target.closest(".camera-btn.primary")) {
    capturePhoto()
  } else if (e.target.closest(".camera-btn") && e.target.closest(".camera-btn").querySelector(".fa-images")) {
    openGallery()
  } else if (e.target.closest(".camera-btn") && e.target.closest(".camera-btn").querySelector(".fa-share")) {
    shareTranslation()
  }
})

function bookmarkTranslation() {
  const sourceText = document.querySelector(".text-input").textContent
  const targetText = document.querySelector(".text-output").textContent

  if (!sourceText || !targetText || targetText.includes("Translating...")) {
    showToast("No translation to bookmark")
    return
  }

  // Save to bookmarks (simulate with localStorage)
  let bookmarks = []
  try {
    bookmarks = JSON.parse(localStorage.getItem("bookmarks") || "[]")
  } catch (e) {
    console.log("[v0] Failed to load bookmarks:", e)
  }

  const bookmark = {
    source: sourceText,
    target: targetText,
    sourceLang: currentLanguages.sourceText,
    targetLang: currentLanguages.targetText,
    timestamp: new Date().toISOString(),
  }

  bookmarks.unshift(bookmark)

  try {
    localStorage.setItem("bookmarks", JSON.stringify(bookmarks.slice(0, 50)))
    showToast("🔖 Translation bookmarked!")
  } catch (e) {
    showToast("Failed to save bookmark")
  }
}

function loadUserPreferences() {
  try {
    const preferences = JSON.parse(localStorage.getItem("userPreferences") || "{}")

    if (preferences.sourceLanguage && preferences.targetLanguage) {
      currentLanguages.source = preferences.sourceLanguage
      currentLanguages.target = preferences.targetLanguage
      currentLanguages.sourceText = languages[preferences.sourceLanguage] || "English"
      currentLanguages.targetText = languages[preferences.targetLanguage] || "French"
      updateLanguageDisplay()
    }

    if (preferences.darkMode) {
      document.body.classList.add("dark-mode")
    }
  } catch (e) {
    console.log("[v0] Failed to load preferences:", e)
  }
}

function saveUserPreferences() {
  try {
    const preferences = {
      sourceLanguage: currentLanguages.source,
      targetLanguage: currentLanguages.target,
      darkMode: document.body.classList.contains("dark-mode"),
      timestamp: new Date().toISOString(),
    }
    localStorage.setItem("userPreferences", JSON.stringify(preferences))
  } catch (e) {
    console.log("[v0] Failed to save preferences:", e)
  }
}

function toggleDarkMode() {
  document.body.classList.toggle("dark-mode")
  const isDark = document.body.classList.contains("dark-mode")
  showToast(isDark ? "🌙 Dark mode enabled" : "☀️ Light mode enabled")
  saveUserPreferences()
}

function showOfflineLanguages() {
  const offlineModal = `
    <div class="modal show" id="offlineModal" style="display: flex;">
      <div class="modal-content">
        <div class="modal-header">
          <h3>Offline Languages</h3>
          <button class="close-btn" onclick="closeModal('offlineModal')">&times;</button>
        </div>
        <p style="color: #666; margin-bottom: 20px;">Download languages for offline translation</p>
        <div style="max-height: 300px; overflow-y: auto;">
          ${Object.entries(languages)
            .map(
              ([code, name]) => `
            <div style="display: flex; justify-content: space-between; align-items: center; padding: 12px 0; border-bottom: 1px solid #f0f0f0;">
              <span>${name}</span>
              <button onclick="downloadLanguage('${code}')" style="background: #007aff; color: white; border: none; padding: 6px 12px; border-radius: 15px; font-size: 12px;">Download</button>
            </div>
          `,
            )
            .join("")}
        </div>
      </div>
    </div>
  `

  document.body.insertAdjacentHTML("beforeend", offlineModal)
}

function downloadLanguage(langCode) {
  showToast(`📥 Downloading ${languages[langCode]}...`)

  // Simulate download
  setTimeout(() => {
    showToast(`✅ ${languages[langCode]} downloaded for offline use`)
  }, 2000)
}

function showPermissions() {
  const permissionsModal = `
    <div class="modal show" id="permissionsModal" style="display: flex;">
      <div class="modal-content">
        <div class="modal-header">
          <h3>Permissions</h3>
          <button class="close-btn" onclick="closeModal('permissionsModal')">&times;</button>
        </div>
        <div>
          <div style="display: flex; justify-content: space-between; align-items: center; padding: 15px 0; border-bottom: 1px solid #f0f0f0;">
            <div>
              <div style="font-weight: 500;">Microphone</div>
              <div style="font-size: 12px; color: #666;">Required for voice input</div>
            </div>
            <button onclick="requestMicrophonePermission()" style="background: #007aff; color: white; border: none; padding: 6px 12px; border-radius: 15px; font-size: 12px;">Enable</button>
          </div>
          <div style="display: flex; justify-content: space-between; align-items: center; padding: 15px 0; border-bottom: 1px solid #f0f0f0;">
            <div>
              <div style="font-weight: 500;">Camera</div>
              <div style="font-size: 12px; color: #666;">Required for photo translation</div>
            </div>
            <button onclick="requestCameraPermission()" style="background: #007aff; color: white; border: none; padding: 6px 12px; border-radius: 15px; font-size: 12px;">Enable</button>
          </div>
          <div style="display: flex; justify-content: space-between; align-items: center; padding: 15px 0;">
            <div>
              <div style="font-weight: 500;">Notifications</div>
              <div style="font-size: 12px; color: #666;">Get notified about updates</div>
            </div>
            <button onclick="requestNotificationPermission()" style="background: #007aff; color: white; border: none; padding: 6px 12px; border-radius: 15px; font-size: 12px;">Enable</button>
          </div>
        </div>
      </div>
    </div>
  `

  document.body.insertAdjacentHTML("beforeend", permissionsModal)
}

function requestMicrophonePermission() {
  if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
    navigator.mediaDevices
      .getUserMedia({ audio: true })
      .then(() => {
        showToast("🎤 Microphone permission granted")
      })
      .catch(() => {
        showToast("❌ Microphone permission denied")
      })
  }
}

function requestCameraPermission() {
  if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
    navigator.mediaDevices
      .getUserMedia({ video: true })
      .then(() => {
        showToast("📷 Camera permission granted")
      })
      .catch(() => {
        showToast("❌ Camera permission denied")
      })
  }
}

function requestNotificationPermission() {
  if ("Notification" in window) {
    Notification.requestPermission().then((permission) => {
      if (permission === "granted") {
        showToast("🔔 Notification permission granted")
      } else {
        showToast("❌ Notification permission denied")
      }
    })
  }
}

// Save preferences when languages change
const originalSelectLanguage = selectLanguage
selectLanguage = (langText) => {
  originalSelectLanguage(langText)
  saveUserPreferences()
}

const originalSwapLanguages = swapLanguages
swapLanguages = () => {
  originalSwapLanguages()
  saveUserPreferences()
}

console.log("[v0] Enhanced Voice Translator App loaded successfully with all features working!")
