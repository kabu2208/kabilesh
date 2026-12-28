import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

export type AppLanguage = 'en' | 'ta';

const STRINGS = {
  en: {
    calm: 'Calm',
    crisis: 'Crisis',
    amISafe: 'Am I Safe',
    captureDamage: 'Capture Damage',
    captureBlocked: 'Capture Damage (Blocked)',
    callHelp: 'Call Help',
    doNotEnter: 'DO NOT ENTER',
    doNotEnterSub: 'Hazard reported in safety check. Capture Damage is blocked.',
    doNow: 'Do now',
    neverDo: 'Never do',
    after: 'After',
    source: 'Source',
    offlineReady: 'OFFLINE READY',
    emergencyGuides: 'Emergency Guidance Cards',
    languageLabel: 'Language / மொழி',
    demoModeBanner: 'DEMO MODE — Sample Flooded House Data',
    flood: 'Flood',
    cyclone: 'Cyclone',
    fire: 'Fire',
    earthquake: 'Earthquake',
    safetySubtitle:
      'Answer all 4 checks before entering or capturing damage. Any "Yes" blocks capture immediately.',
    callHelpNow: 'Call Help Now',
    safeToEnter: 'No reported hazards — proceed with caution',
    yes: 'Yes',
    no: 'No',
    resetSafetyCheck: 'Reset Safety Check',
    backToCrisisHome: 'Back to Crisis Home',
    gasSmell: 'Gas smell',
    liveWires: 'Live wires',
    wallCracks: 'Wall cracks',
    risingWater: 'Rising water',
    searchGuidesPlaceholder: 'Search guidance steps...',
    clearSearch: 'Clear',
    noGuideMatches: 'No steps match your search.',
    goBagTitle: 'Go-Bag Checklist',
    houseMapTitle: 'House Map',
    addRoomPlaceholder: 'Add custom room (e.g. Store Room)',
    addRoom: 'Add Room',
    familySmsAlert: 'Family SMS Alert',
    tapToDial: 'Tap to Dial',
    openSmsDraft: 'Open SMS Draft to Family',
    closeLabel: 'Close',
  },
  ta: {
    calm: 'அமைதி',
    crisis: 'அவசரம்',
    amISafe: 'நான் பாதுகாப்பாக உள்ளேனா?',
    captureDamage: 'சேதத்தை புகைப்படம் எடு',
    captureBlocked: 'சேதப் பதிவு தடைசெய்யப்பட்டது',
    callHelp: 'உதவிக்கு அழைக்கவும்',
    doNotEnter: 'உள்ளே செல்ல வேண்டாம்',
    doNotEnterSub: 'ஆபத்து உறுதிசெய்யப்பட்டது. புகைப்படப் பதிவு நிறுத்தப்பட்டுள்ளது.',
    doNow: 'உடனே செய்ய வேண்டியவை',
    neverDo: 'ஒருபோதும் செய்ய வேண்டாம்',
    after: 'பின்பு செய்ய வேண்டியவை',
    source: 'ஆதாரம்',
    offlineReady: 'ஆஃப்லைன் தயார்',
    emergencyGuides: 'அவசர வழிகாட்டி அட்டைகள்',
    languageLabel: 'மொழி / Language',
    demoModeBanner: 'டெமோ பயன்முறை — மாதிரி வெள்ள வீட்டுத் தரவு',
    flood: 'வெள்ளம்',
    cyclone: 'புயல்',
    fire: 'தீ விபத்து',
    earthquake: 'நிலநடுக்கம்',
    safetySubtitle:
      'உள்ளே செல்லும் முன் 4 சோதனைகளுக்கும் பதிலளிக்கவும். ஏதேனும் "ஆம்" எனில் புகைப்படப் பதிவு நிறுத்தப்படும்.',
    callHelpNow: 'இப்போதே உதவிக்கு அழைக்கவும்',
    safeToEnter: 'ஆபத்து ஏதும் இல்லை — கவனத்துடன் செல்லவும்',
    yes: 'ஆம்',
    no: 'இல்லை',
    resetSafetyCheck: 'சோதனையை மீட்டமைக்கவும்',
    backToCrisisHome: 'அவசர முகப்பிற்கு திரும்புக',
    gasSmell: 'எரிவாயு வாசனை',
    liveWires: 'மின் கம்பிகள்',
    wallCracks: 'சுவர் விரிசல்',
    risingWater: 'வெள்ள நீர் உயர்வு',
    searchGuidesPlaceholder: 'வழிகாட்டி குறிப்புகளைத் தேடு...',
    clearSearch: 'அழி',
    noGuideMatches: 'தேடலுக்குப் பொருந்தும் குறிப்புகள் இல்லை.',
    goBagTitle: 'அவசரப் பை சரிபார்ப்பு பட்டியல்',
    houseMapTitle: 'வீட்டு வரைபடம்',
    addRoomPlaceholder: 'புதிய அறையைச் சேர்',
    addRoom: 'அறை சேர்',
    familySmsAlert: 'குடும்ப SMS எச்சரிக்கை',
    tapToDial: 'அழைக்க தட்டவும்',
    openSmsDraft: 'குடும்ப SMS வரைவைத் திறக்கவும்',
    closeLabel: 'மூடு',
  },
} as const;

export type I18nStrings = (typeof STRINGS)[AppLanguage];

type I18nContextValue = {
  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => void;
  largeFont: boolean;
  setLargeFont: (enabled: boolean) => void;
  t: I18nStrings;
};

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<AppLanguage>('en');
  const [largeFont, setLargeFont] = useState(false);

  const value = useMemo<I18nContextValue>(
    () => ({
      language,
      setLanguage,
      largeFont,
      setLargeFont,
      t: STRINGS[language],
    }),
    [language, largeFont]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    return {
      language: 'en',
      setLanguage: () => {},
      largeFont: false,
      setLargeFont: () => {},
      t: STRINGS.en,
    };
  }
  return ctx;
}
