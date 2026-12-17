"""Provide reviewed bilingual action text independently of model-generated advice."""

ACTIONS = {
    "en-IN": {
        "STOP_CONTACT": "Stop responding. Do not follow the caller's requests.",
        "AVOID_LINK_VERIFY_BANK": "Do not open the link. Confirm through the number on your bank card or your bank's official website.",
        "VERIFY_INDEPENDENTLY": "Check through an independently found official channel. Do not use the caller's link or callback number.",
        "NO_ACTION_REQUESTED": "No response appears necessary. The sender's identity has not been independently verified.",
        "URGENT_FINANCIAL_LOSS": "Call 1930 and contact your bank immediately through its official channel.",
    },
    "hi-IN": {
        "STOP_CONTACT": "जवाब देना बंद करें। कॉल करने वाले की बातों पर अमल न करें।",
        "AVOID_LINK_VERIFY_BANK": "लिंक मत खोलिए। बैंक कार्ड पर लिखे नंबर या बैंक की आधिकारिक वेबसाइट से पुष्टि कीजिए।",
        "VERIFY_INDEPENDENTLY": "खुद खोजे हुए आधिकारिक ज़रिए से पुष्टि कीजिए। कॉल करने वाले का लिंक या दिया हुआ नंबर इस्तेमाल मत कीजिए।",
        "NO_ACTION_REQUESTED": "जवाब देना ज़रूरी नहीं लगता। भेजने वाले की पहचान की स्वतंत्र पुष्टि नहीं हुई है।",
        "URGENT_FINANCIAL_LOSS": "1930 पर कॉल करें और अपने बैंक से उसके आधिकारिक ज़रिए से तुरंत संपर्क करें।",
    },
}
