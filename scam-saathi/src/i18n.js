/* Own all reviewed Hindi/English interface copy and synthetic preview text. */
export const LANGUAGES = ["hi-IN", "en-IN"];
export const LANGUAGE_KEY = "scam-saathi-language";

export const copy = {
  "en-IN": {
    brand: "Scam Saathi", tagline: "A calm voice. A safer next step.",
    chooseTitle: "Let's speak your language.", chooseHint: "Choose the language you are most comfortable with.",
    hindi: "हिन्दी — हिन्दी में बात करें", english: "English — Continue in English",
    changeLanguage: "Change language", home: "Tell me about the call or message",
    intro: "Take your time. We will go one step at a time.", safety: "Do not tell me your OTP or PIN.",
    speakerTitle: "First, check the sound", speakerHint: "Tap below to hear a short message in English.",
    speakerCheck: "Check the sound", speakerPhrase: "Hello. I am Scam Saathi. We will take one step at a time. Do not tell me your OTP or PIN.",
    microphone: "Start speaking", done: "Done speaking", answer: "Answer by voice",
    listening: "Listening…", transcribing: "Turning speech into words…", assessing: "Checking the message…",
    followUp: "One small question", result: "Your next safe step", reason: "Why", nextAction: "What to do now",
    hearAgain: "Hear again", hearQuestion: "Hear the question", hearAnswer: "Hear the answer",
    stopAudio: "Stop sound", cancel: "Cancel", newCheck: "Start a new check", retry: "Try again",
    stageNotice: "Voice transcription and assessment start only after you agree.",
    privacy: "Audio goes to Sarvam only after you agree. This app does not save recordings. Only your language choice is saved on this device.",
    stream: {
      consentTitle: "Before you begin", consentText: "Your microphone audio goes to Sarvam AI for transcription. Masked descriptions go to OpenAI for a safety assessment. Masking can miss personal information; do not share secrets or identifying details. You can cancel at any time.",
      hearConsent: "Hear this before deciding", consentSpeech: "Your audio goes to Sarvam for transcription. Masked descriptions go to OpenAI for assessment. These providers may retain information under their policies. Do not share secrets or personal details. Agree only if you want to continue.",
      reasoningError: "The assessment could not finish. This does not mean the message is safe. Cancel and start a new check later.",
      retention: "We keep no recording or transcript history. Sarvam and OpenAI may retain submitted information under their policies; provider deletion is not guaranteed. This needs an internet connection. Do not speak secret values or identifying details.",
      agree: "Agree and start speaking", decline: "Not now", withdraw: "Cancel and stop sending", connecting: "Connecting the microphone…", listening: "Listening — speak at your own pace", finalizing: "Finishing the transcript…", complete: "Your speech has been transcribed", final: "Confirmed transcript", partial: "Provisional — words may change", retry: "Repeat the interrupted speech", errorTitle: "We could not finish transcription", completeNote: "This is a transcript, not a scam verdict. You can start a new check.", maskNote: "Common numbers and identifiers are hidden. Automatic masking may miss details; do not share secrets.",
      errors: {
        not_configured: "Voice transcription is not configured yet. The developer needs to set the private Sarvam API key.",
        permission: "Microphone permission was not granted. Allow it in your browser settings, then try again.",
        microphone: "The microphone is unavailable or was interrupted. Check it, then try again.",
        unsupported: "This browser cannot stream microphone audio. Open the HTTPS page in an up-to-date Chrome browser.",
        capture: "Audio capture stopped unexpectedly. Please try again.",
        network: "The connection was interrupted. Finished lines remain below; please repeat the interrupted speech. Audio will not be replayed automatically.",
        timeout: "The connection took too long. Please try again.",
        final_timeout: "The final transcript did not arrive. Please repeat the interrupted speech.",
        backpressure: "The connection could not keep up with your voice. Please try again on a steadier connection.",
        audio_format: "The audio format was not accepted. Please try again.",
        audio_sequence: "Part of the audio was missing or out of order. Please repeat the interrupted speech.",
        audio_limit: "The recording reached its limit. Please try a shorter description.",
        empty: "No clear speech was transcribed. Please try again.",
        auth: "The speech service could not authenticate. The developer needs to check the private API configuration.",
        quota: "The speech service's usage limit was reached. Please try later.",
        provider_config: "The speech service configuration was not accepted. The developer needs to check it.",
        provider_protocol: "The speech service returned an unexpected response. Please try again.",
        protocol: "The transcription connection could not continue. Please try again.",
        consent: "Please agree to audio processing before starting transcription.",
        busy: "The speech service is busy. Please try again in a moment.",
      },
    },
    storageWarning: "Your language could not be saved on this device. You can still continue.",
    speechStatus: { idle: "", loading: "Finding a voice…", starting: "Starting the sound…", speaking: "Playing the message…" },
    speechErrors: {
      unsupported: "This browser cannot read the message aloud. Try Chrome with speech output enabled.",
      missingVoice: "An English voice is unavailable. Enable an English voice in your device's speech settings, then try again.",
      playback: "The sound could not play. Tap Hear again to retry. Check your device's sound and speech settings if needed.",
    },
    preview: {
      open: "Open screen preview", close: "Exit preview", badge: "DEMONSTRATION · Not a real check",
      notice: "These are invented examples. The microphone is off and no message is being checked.",
      spokenNotice: "This is a demonstration, not a real assessment.", next: "Next preview screen",
      showError: "Preview a retry screen", errorTitle: "Please try again", errorText: "Example only: speech was unclear. A real check would offer another attempt.",
      question: "Did the caller ask you to share an OTP? Do not tell me the OTP itself.",
      reason: "The message threatens to close an account and asks for an OTP.",
    },
    verdicts: { scam: "This looks like a scam", looks_safe: "This looks safe", not_sure: "We cannot be sure yet" },
    actions: {
      STOP_CONTACT: "Stop responding. Do not follow the caller's requests.",
      AVOID_LINK_VERIFY_BANK: "Do not open the link. Contact your bank using the number on your bank card or its official website.",
      VERIFY_INDEPENDENTLY: "Check through an independently found official channel. Do not use the caller's link or callback number.",
      NO_ACTION_REQUESTED: "No response appears required. The sender's identity has not been independently verified.",
      URGENT_FINANCIAL_LOSS: "Call 1930 and contact your bank immediately through its official channel.",
    },
  },
  "hi-IN": {
    brand: "स्कैम साथी", tagline: "शांत मन से, सुरक्षित अगला कदम।",
    chooseTitle: "अपनी भाषा में बात करें।", chooseHint: "वह भाषा चुनिए जिसमें बात करना आसान लगे।",
    hindi: "हिन्दी — हिन्दी में बात करें", english: "English — Continue in English",
    changeLanguage: "भाषा बदलें", home: "कॉल या मैसेज के बारे में बताइए",
    intro: "आराम से बताइए। हम एक-एक कदम साथ चलेंगे।", safety: "अपना OTP या PIN मत बताइए।",
    speakerTitle: "पहले, आवाज़ जाँचिए", speakerHint: "हिन्दी में एक छोटा संदेश सुनने के लिए नीचे दबाइए।",
    speakerCheck: "आवाज़ जाँचें", speakerPhrase: "नमस्ते। मैं स्कैम साथी हूँ। हम एक-एक कदम साथ चलेंगे। अपना OTP या PIN मत बताइए।",
    microphone: "बोलना शुरू करें", done: "बोलना पूरा हुआ", answer: "बोलकर जवाब दें",
    listening: "सुन रहे हैं…", transcribing: "आपकी बात लिख रहे हैं…", assessing: "मैसेज की जाँच कर रहे हैं…",
    followUp: "एक छोटा सवाल", result: "आपका अगला सुरक्षित कदम", reason: "इसकी वजह", nextAction: "अब क्या करें",
    hearAgain: "फिर सुनें", hearQuestion: "सवाल सुनें", hearAnswer: "जवाब सुनें",
    stopAudio: "आवाज़ रोकें", cancel: "रद्द करें", newCheck: "नई जाँच शुरू करें", retry: "फिर कोशिश करें",
    stageNotice: "आपकी सहमति के बाद बात लिखकर मैसेज की जाँच की जा सकती है।",
    privacy: "सहमति के बाद ही आवाज़ Sarvam को भेजी जाती है। यह ऐप रिकॉर्डिंग नहीं रखता। इस फ़ोन पर सिर्फ़ आपकी भाषा की पसंद रखी जाती है।",
    stream: {
      consentTitle: "शुरू करने से पहले", consentText: "आपकी आवाज़ लिखने के लिए Sarvam AI को भेजी जाएगी। निजी जानकारी छिपाकर विवरण जाँच के लिए OpenAI को भेजा जाएगा। कुछ निजी जानकारी छूट सकती है; गुप्त बातें या पहचान की जानकारी मत बताइए। आप कभी भी रद्द कर सकते हैं।",
      hearConsent: "फैसला करने से पहले सुनें", consentSpeech: "आपकी आवाज़ Sarvam को और निजी जानकारी छिपाकर विवरण जाँच के लिए OpenAI को भेजा जाएगा। ये सेवाएँ अपनी नीति के अनुसार जानकारी रख सकती हैं। गुप्त बातें या पहचान की जानकारी मत बताइए। सहमत होने पर ही आगे बढ़ें।",
      reasoningError: "जाँच पूरी नहीं हो सकी। इसका मतलब यह नहीं कि मैसेज सुरक्षित है। रद्द करके बाद में नई जाँच शुरू करें।",
      retention: "हम रिकॉर्डिंग या बातचीत का इतिहास नहीं रखते। Sarvam और OpenAI अपनी नीति के अनुसार भेजी गई जानकारी रख सकते हैं; वहाँ मिटने की गारंटी नहीं है। इसके लिए इंटरनेट चाहिए। कोई गुप्त संख्या या पहचान की जानकारी मत बताइए।",
      agree: "सहमत हूँ, बोलना शुरू करें", decline: "अभी नहीं", withdraw: "रद्द करें और भेजना रोकें", connecting: "माइक से जुड़ रहे हैं…", listening: "सुन रहे हैं — आराम से बोलिए", finalizing: "आपकी बात पूरी लिख रहे हैं…", complete: "आपकी बात लिख ली गई है", final: "पूरी लिखी हुई बात", partial: "अभी लिख रहे हैं — शब्द बदल सकते हैं", retry: "बीच में रुकी बात फिर बोलें", errorTitle: "आपकी बात पूरी नहीं लिख सके", completeNote: "यह आपकी लिखी हुई बात है, धोखाधड़ी का फैसला नहीं। आप नई जाँच शुरू कर सकते हैं।", maskNote: "आम संख्याएँ और पहचान की जानकारी छिपाई जाती है। कुछ जानकारी छूट सकती है; गुप्त बातें मत बताइए।",
      errors: {
        not_configured: "आवाज़ लिखने की सुविधा अभी तैयार नहीं है। इसे बनाने वाले को निजी Sarvam API कुंजी जोड़नी होगी।",
        permission: "माइक की अनुमति नहीं मिली। ब्राउज़र की सेटिंग में अनुमति देकर फिर कोशिश करें।",
        microphone: "माइक उपलब्ध नहीं है या बीच में रुक गया। उसे जाँचकर फिर कोशिश करें।",
        unsupported: "यह ब्राउज़र माइक की आवाज़ भेज नहीं सकता। नए Chrome ब्राउज़र में सुरक्षित HTTPS पेज खोलिए।",
        capture: "आवाज़ लेना अचानक रुक गया। फिर कोशिश करें।",
        network: "कनेक्शन टूट गया। पूरी लिखी हुई पंक्तियाँ नीचे हैं; बीच में रुकी बात फिर बोलिए। आवाज़ अपने-आप दोबारा नहीं भेजी जाएगी।",
        timeout: "जुड़ने में बहुत समय लगा। फिर कोशिश करें।",
        final_timeout: "आपकी पूरी लिखी हुई बात नहीं मिली। बीच में रुकी बात फिर बोलिए।",
        backpressure: "कनेक्शन आपकी आवाज़ के साथ नहीं चल सका। बेहतर कनेक्शन पर फिर कोशिश करें।",
        audio_format: "आवाज़ का रूप स्वीकार नहीं हुआ। फिर कोशिश करें।",
        audio_sequence: "आवाज़ का कुछ हिस्सा छूट गया या क्रम बदल गया। बीच में रुकी बात फिर बोलिए।",
        audio_limit: "रिकॉर्डिंग की सीमा पूरी हो गई। छोटी बात कहकर फिर कोशिश करें।",
        empty: "कोई साफ़ बात लिखी नहीं जा सकी। फिर कोशिश करें।",
        auth: "आवाज़ वाली सेवा की पहचान की पुष्टि नहीं हुई। इसे बनाने वाले को निजी API सेटिंग जाँचनी होगी।",
        quota: "आवाज़ वाली सेवा के इस्तेमाल की सीमा पूरी हो गई। बाद में कोशिश करें।",
        provider_config: "आवाज़ वाली सेवा की सेटिंग स्वीकार नहीं हुई। इसे बनाने वाले को सेटिंग जाँचनी होगी।",
        provider_protocol: "आवाज़ वाली सेवा से अनपेक्षित जवाब मिला। फिर कोशिश करें।",
        protocol: "आवाज़ लिखने का कनेक्शन आगे नहीं चल सका। फिर कोशिश करें।",
        consent: "बात लिखना शुरू करने से पहले आवाज़ भेजने की सहमति दीजिए।",
        busy: "आवाज़ वाली सेवा व्यस्त है। थोड़ी देर बाद फिर कोशिश करें।",
      },
    },
    storageWarning: "इस फ़ोन पर भाषा की पसंद रखी नहीं जा सकी। आप फिर भी आगे बढ़ सकते हैं।",
    speechStatus: { idle: "", loading: "आवाज़ ढूँढ रहे हैं…", starting: "आवाज़ शुरू कर रहे हैं…", speaking: "संदेश सुनाया जा रहा है…" },
    speechErrors: {
      unsupported: "यह ब्राउज़र संदेश पढ़कर सुना नहीं सकता। Chrome में आवाज़ सुनाने की सुविधा चालू करके कोशिश करें।",
      missingVoice: "हिन्दी की आवाज़ उपलब्ध नहीं है। फ़ोन की आवाज़ पढ़कर सुनाने वाली सेटिंग में हिन्दी की आवाज़ चालू करें, फिर कोशिश करें।",
      playback: "आवाज़ सुनाई नहीं जा सकी। फिर सुनें दबाकर कोशिश करें। ज़रूरत हो तो फ़ोन की आवाज़ और पढ़कर सुनाने वाली सेटिंग जाँचें।",
    },
    preview: {
      open: "नमूना स्क्रीन देखें", close: "नमूने से बाहर जाएँ", badge: "सिर्फ़ नमूना · असली जाँच नहीं",
      notice: "ये बनाए हुए उदाहरण हैं। माइक बंद है और किसी मैसेज की जाँच नहीं हो रही है।",
      spokenNotice: "यह सिर्फ़ नमूना है, असली जाँच नहीं।", next: "अगली नमूना स्क्रीन",
      showError: "दोबारा कोशिश की स्क्रीन देखें", errorTitle: "फिर कोशिश कीजिए", errorText: "सिर्फ़ उदाहरण: बात साफ़ नहीं सुनाई दी। असली जाँच में दोबारा बोलने का मौका मिलेगा।",
      question: "क्या कॉल करने वाले ने OTP बताने को कहा था? OTP की संख्या मत बताइए।",
      reason: "मैसेज में खाता बंद करने का डर दिखाकर OTP माँगा गया है।",
    },
    verdicts: { scam: "यह धोखाधड़ी लगती है", looks_safe: "यह सुरक्षित लगता है", not_sure: "पक्का नहीं कह सकते" },
    actions: {
      STOP_CONTACT: "जवाब देना बंद करें। कॉल करने वाले की बातों पर अमल न करें।",
      AVOID_LINK_VERIFY_BANK: "लिंक मत खोलिए। बैंक कार्ड पर लिखे नंबर या बैंक की आधिकारिक वेबसाइट से बैंक से पुष्टि कीजिए।",
      VERIFY_INDEPENDENTLY: "खुद खोजे हुए आधिकारिक ज़रिए से पुष्टि कीजिए। कॉल करने वाले का लिंक या दिया हुआ नंबर इस्तेमाल मत कीजिए।",
      NO_ACTION_REQUESTED: "जवाब देना ज़रूरी नहीं लगता। भेजने वाले की पहचान की अलग से पुष्टि नहीं हुई है।",
      URGENT_FINANCIAL_LOSS: "1930 पर कॉल करें और अपने बैंक से उसके आधिकारिक ज़रिए से तुरंत संपर्क करें।",
    },
  },
};

/** Accept only the supported locale tags, including when reading localStorage. */
export function validLanguage(language) {
  return LANGUAGES.includes(language);
}

/** Read only the language preference and recover when browser storage is blocked. */
export function readLanguage(storage) {
  try {
    const language = (storage ?? window.localStorage).getItem(LANGUAGE_KEY);
    return validLanguage(language) ? language : null;
  } catch {
    return null;
  }
}

/** Persist only a validated language; report failure without blocking the flow. */
export function saveLanguage(storage, language) {
  if (!validLanguage(language)) return false;
  try {
    (storage ?? window.localStorage).setItem(LANGUAGE_KEY, language);
    return true;
  } catch {
    return false;
  }
}
