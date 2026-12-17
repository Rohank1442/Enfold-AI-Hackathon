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
    stageNotice: "You can check the sound now. Voice input and message checks are being prepared.",
    privacy: "This screen does not record or send your voice. Only your language choice is saved on this device.",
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
    stageNotice: "अभी आप आवाज़ जाँच सकते हैं। बोलकर जानकारी देने और मैसेज जाँचने की सुविधा तैयार हो रही है।",
    privacy: "यह स्क्रीन आपकी आवाज़ रिकॉर्ड या कहीं भेजती नहीं है। इस फ़ोन पर सिर्फ़ आपकी भाषा की पसंद रखी जाती है।",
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
