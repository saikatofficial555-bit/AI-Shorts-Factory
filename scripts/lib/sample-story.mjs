// Built-in sample story used by --mock / selftest (no API keys needed).
const S = (hi, ro, o) => ({ narration_hi: hi, narration_roman: ro, ...o });
export const SAMPLE_RAW_STORY = {
  topic: "chai wala customer retention lesson",
  category: "business secrets",
  title: "चाय वाले ने करोड़पति को हरा दिया!",
  title_roman: "Chai wale ne crorepati ko hara diya",
  hook_roman: "Ruko! Ek chai wale ne crorepati ko sirf ek sawal se hara diya.",
  description: "Ek chhota sa sawal aur ek bada business secret! Follow karo aisi hi kahaniyon ke liye.",
  hashtags: ["Shorts", "Reels", "HindiStory", "BusinessSecrets", "Motivation", "ChaiWala", "Hinglish"],
  music_mood: "funny",
  characters: [
    { id: "raju", name: "Raju", skin: "#C68642", hair_color: "#1a1a1a", shirt_color: "#f59e0b", hair_style: "short", accessory: "moustache" },
    { id: "mehta", name: "Mehta ji", skin: "#E0AC69", hair_color: "#6b7280", shirt_color: "#1e3a8a", hair_style: "side", accessory: "glasses" },
  ],
  scenes: [
    S("[excited] रुको! एक चाय वाले ने करोड़पति को सिर्फ़ एक सवाल से हरा दिया।", "Ruko! Ek chai wale ne crorepati ko sirf ek sawal se hara diya.", { speaker: "narrator", character: "raju", second_character: "mehta", emotion: "shock", second_emotion: "smug", background: "street", camera: "zoom_in", transition: "fade", popup: "exclamation", popup_label: "Shocking!", sfx: "sting" }),
    S("मुंबई के एक स्टेशन पर राजू की छोटी सी चाय की दुकान थी।", "Mumbai ke ek station par Raju ki chhoti si chai ki dukaan thi.", { speaker: "narrator", character: "raju", emotion: "happy", background: "market", camera: "pan_right", transition: "slide", popup: "none", sfx: "whoosh" }),
    S("रोज़ एक सूट वाले मेहता जी आते और बस एक कप लेते।", "Roz ek suit wale Mehta ji aate aur bas ek cup lete.", { speaker: "narrator", character: "mehta", second_character: "raju", emotion: "neutral", second_emotion: "happy", background: "street", camera: "zoom_out", transition: "wipe", popup: "clock", popup_label: "Roz", sfx: "pop" }),
    S("एक दिन राजू बोला, सर, आप रोज़ आते हैं, कभी दोस्त भी लाइए!", "Ek din Raju bola, sir, aap roz aate hain, kabhi dost bhi laiye!", { speaker: "raju", character: "raju", second_character: "mehta", emotion: "excited", second_emotion: "thinking", background: "cafe", camera: "tilt", transition: "slide", popup: "heart", popup_label: "Dost", sfx: "pop" }),
    S("[laughs] मेहता जी हँसे, मेरे पास दोस्त नहीं, सिर्फ़ मीटिंग्स हैं।", "Mehta ji hanse, mere paas dost nahin, sirf meetings hain.", { speaker: "mehta", character: "mehta", second_character: "raju", emotion: "laugh", second_emotion: "sad", background: "office", camera: "shake", transition: "zoom", popup: "phone", popup_label: "Meetings", sfx: "boing" }),
    S("राजू ने पूछा, तो आपकी कंपनी में सबसे ज़्यादा कमाई किससे होती है?", "Raju ne poochha, to aapki company mein sabse zyada kamai kisse hoti hai?", { speaker: "raju", character: "raju", second_character: "mehta", emotion: "thinking", second_emotion: "neutral", background: "office", camera: "zoom_in", transition: "wipe", popup: "question", popup_label: "Kisse?", sfx: "drumroll" }),
    S("[whispers] मेहता जी रुके। जवाब था, पुराने ग्राहकों से, जो बार बार लौटते हैं।", "Mehta ji ruke. Jawab tha, purane grahakon se, jo baar baar lautte hain.", { speaker: "mehta", character: "mehta", emotion: "thinking", background: "mystery_room", camera: "zoom_in", transition: "fade", popup: "chart", popup_label: "Repeat customers", sfx: "sting" }),
    S("राजू मुस्कुराया, तो सर, आप मेरे सबसे अच्छे ग्राहक हैं, और मैं आपका दोस्त।", "Raju muskuraya, to sir, aap mere sabse achhe grahak hain, aur main aapka dost.", { speaker: "raju", character: "raju", second_character: "mehta", emotion: "smug", second_emotion: "shock", background: "night_city", camera: "pan_left", transition: "spin", popup: "bulb", popup_label: "Aha!", sfx: "ding" }),
    S("[excited] अगले दिन मेहता जी दस लोगों की टीम लाए, और राजू को अपनी कंपनी की कैंटीन का ठेका दे दिया।", "Agle din Mehta ji das logon ki team laye, aur Raju ko apni company ki canteen ka theka de diya.", { speaker: "narrator", character: "raju", second_character: "mehta", emotion: "excited", second_emotion: "happy", background: "office", camera: "zoom_out", transition: "zoom", popup: "money", popup_label: "Canteen deal!", sfx: "cash" }),
    S("सीख, रिश्ते बनाओ, ग्राहक अपने आप लौट आएंगे। फॉलो करो, कल मिलेगा अगला सीक्रेट!", "Seekh, rishte banao, grahak apne aap laut aayenge. Follow karo, kal milega agla secret!", { speaker: "narrator", character: "raju", second_character: "mehta", emotion: "happy", second_emotion: "happy", background: "street", camera: "zoom_in", transition: "slide", popup: "rocket", popup_label: "Follow!", sfx: "tada" }),
  ],
};
