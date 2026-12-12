export type Language = 'en' | 'hi' | 'mr';

export interface Translations {
  appName: string;
  tagline: string;
  searchPlaceholder: string;
  useMyLocation: string;
  locating: string;
  openGoogleMaps: string;
  shareCardBtn: string;
  judgeTourBtn: string;
  howItWorksBtn: string;
  cpcbKeyBtn: string;
  qOutside: string;
  qWhy: string;
  qNext: string;
  qOutsideSub: string;
  qWhySub: string;
  qNextSub: string;
  timeDialTitle: string;
  timeNow: string;
  timePast24: string;
  timeNext72: string;
  provenanceModelled: string;
  provenanceMeasured: string;
  provenancePredicted: string;
  lastUpdated: string;
  verdictLabel: string;
  detailsOnTap: string;
  closePanel: string;
  mainPollutantLabel: string;
  aqiMeaningShort: string;
  categories: Record<
    'Good' | 'Satisfactory' | 'Moderate' | 'Poor' | 'Very Poor' | 'Severe',
    {
      label: string;
      verdict5s: string;
      tip: string;
    }
  >;
}

export const TRANSLATIONS: Record<Language, Translations> = {
  en: {
    appName: 'AirAware',
    tagline: 'The Air Window',
    searchPlaceholder: 'Search any city (Delhi, Pune, Mumbai...)',
    useMyLocation: 'My location',
    locating: 'Locating…',
    openGoogleMaps: 'Google Maps',
    shareCardBtn: "Today's Air Card",
    judgeTourBtn: '30s Judge Tour',
    howItWorksBtn: 'How it works',
    cpcbKeyBtn: 'CPCB Station Key',
    qOutside: 'Can I go outside?',
    qWhy: 'Why is the air like this?',
    qNext: 'What happens next?',
    qOutsideSub: 'Activity planner, health shield & breath meter',
    qWhySub: 'Pollutants, weather clues & station check',
    qNextSub: '72h forecast, backtest & city duel',
    timeDialTitle: 'Time Dial (-24h to +72h)',
    timeNow: 'Now',
    timePast24: '-24h Past',
    timeNext72: '+72h Forecast',
    provenanceModelled: 'Modelled · Open-Meteo CAMS',
    provenanceMeasured: 'Measured · CPCB Station',
    provenancePredicted: 'Predicted · Ridge Model',
    lastUpdated: 'Updated',
    verdictLabel: '5-Second Verdict',
    detailsOnTap: 'Tap below for details',
    closePanel: 'Back to Air Window',
    mainPollutantLabel: 'Main pollutant',
    aqiMeaningShort:
      'AQI turns complex pollution numbers into one 0–500 health score. Lower is cleaner.',
    categories: {
      Good: {
        label: 'Good',
        verdict5s: 'Yes — fresh air. Great time to walk, cycle, or play outside.',
        tip: 'Open your windows for fresh airflow.',
      },
      Satisfactory: {
        label: 'Satisfactory',
        verdict5s: 'Yes — mostly clean. Safe for daily outdoor routines.',
        tip: 'Asthma patients should keep an inhaler handy during heavy runs.',
      },
      Moderate: {
        label: 'Moderate',
        verdict5s: 'Short trips okay. Kids & elders should avoid long heavy exercise.',
        tip: 'Pick the cleanest hour in the Activity Planner.',
      },
      Poor: {
        label: 'Poor',
        verdict5s: 'Limit time outside. Wear an N95 mask near traffic.',
        tip: 'Move jogging or school sports indoors if possible.',
      },
      'Very Poor': {
        label: 'Very Poor',
        verdict5s: 'Avoid outdoor exercise. Wear a snug N95 mask if stepping out.',
        tip: 'Keep windows closed and avoid indoor smoke.',
      },
      Severe: {
        label: 'Severe',
        verdict5s: 'Stay indoors. Air is hazardous even for healthy lungs.',
        tip: 'Use air purification if available and delay outdoor errands.',
      },
    },
  },
  hi: {
    appName: 'AirAware',
    tagline: 'एयर विंडो (हवा की खिड़की)',
    searchPlaceholder: 'शहर खोजें (दिल्ली, पुणे, मुंबई...)',
    useMyLocation: 'मेरा स्थान',
    locating: 'खोज रहे हैं…',
    openGoogleMaps: 'Google मैप्स',
    shareCardBtn: 'आज की हवा कार्ड',
    judgeTourBtn: '30 सेकंड गाइड टूर',
    howItWorksBtn: 'यह कैसे काम करता है',
    cpcbKeyBtn: 'CPCB स्टेशन कुंजी',
    qOutside: 'क्या मैं बाहर जा सकता हूँ?',
    qWhy: 'हवा ऐसी क्यों है?',
    qNext: 'आगे क्या होगा?',
    qOutsideSub: 'वॉक/साइकिल प्लानर, स्वास्थ्य सुरक्षा और ब्रीथ मीटर',
    qWhySub: 'प्रदूषक कण, मौसम के कारण और CPCB स्टेशन',
    qNextSub: '72 घंटे का पूर्वानुमान, बैकटेस्ट और शहर तुलना',
    timeDialTitle: 'समय डायल (-24 से +72 घंटे)',
    timeNow: 'अभी',
    timePast24: '-24 घंटे पहले',
    timeNext72: '+72 घंटे आगे',
    provenanceModelled: 'मॉडल अनुमान · Open-Meteo CAMS',
    provenanceMeasured: 'मापा गया · CPCB स्टेशन',
    provenancePredicted: 'पूर्वानुमान · रिग्रेशन मॉडल',
    lastUpdated: 'अपडेट',
    verdictLabel: '5-सेकंड सलाह',
    detailsOnTap: 'विस्तार के लिए टैप करें',
    closePanel: 'खिड़की पर लौटें',
    mainPollutantLabel: 'मुख्य प्रदूषक',
    aqiMeaningShort:
      'AQI (0–500) हवा की सेहत का आसान स्कोर है। नंबर जितना कम, हवा उतनी साफ।',
    categories: {
      Good: {
        label: 'अच्छा (Good)',
        verdict5s: 'हाँ — हवा साफ है। टहलने, साइकिल चलाने और बच्चों के खेलने के लिए बढ़िया समय।',
        tip: 'ताज़ी हवा के लिए खिड़कियाँ खोलें।',
      },
      Satisfactory: {
        label: 'संतोषजनक',
        verdict5s: 'हाँ — हवा ठीक है। सामान्य बाहरी काम सुरक्षित हैं।',
        tip: 'अस्थमा के मरीज तेज़ दौड़ते समय इनहेलर साथ रखें।',
      },
      Moderate: {
        label: 'मध्यम (Moderate)',
        verdict5s: 'कम समय के लिए बाहर ठीक है। बच्चे और बुज़ुर्ग भारी व्यायाम न करें।',
        tip: 'बाहर जाने का सबसे साफ समय प्लानर में देखें।',
      },
      Poor: {
        label: 'खराब (Poor)',
        verdict5s: 'बाहर कम समय बिताएँ। ट्रैफिक के पास N95 मास्क पहनें।',
        tip: 'व्यायाम घर के अंदर करें।',
      },
      'Very Poor': {
        label: 'बहुत खराब',
        verdict5s: 'बाहर व्यायाम से बचें। बाहर निकलना हो तो N95 मास्क जरूर लगाएँ।',
        tip: 'खिड़कियाँ बंद रखें और घर में धुआँ न होने दें।',
      },
      Severe: {
        label: 'गंभीर (Severe)',
        verdict5s: 'घर के अंदर रहें। यह हवा स्वस्थ फेफड़ों के लिए भी खतरनाक है।',
        tip: 'बाहरी काम टालें और एयर प्यूरीफायर चलाएँ।',
      },
    },
  },
  mr: {
    appName: 'AirAware',
    tagline: 'एअर विंडो (हवेची खिडकी)',
    searchPlaceholder: 'शहर शोधा (पुणे, मुंबई, दिल्ली...)',
    useMyLocation: 'माझे ठिकाण',
    locating: 'शोधत आहे…',
    openGoogleMaps: 'Google मॅप्स',
    shareCardBtn: 'आजची हवा कार्ड',
    judgeTourBtn: '30 सेकंद टूर',
    howItWorksBtn: 'हे कसे काम करते',
    cpcbKeyBtn: 'CPCB स्टेशन की',
    qOutside: 'मी बाहेर जाऊ शकतो का?',
    qWhy: 'हवा अशी का आहे?',
    qNext: 'पुढे काय होईल?',
    qOutsideSub: 'चालणे/सायकल प्लानर, आरोग्य कवच आणि ब्रीथ मीटर',
    qWhySub: 'प्रदूषक कण, हवामानाची कारणे आणि स्टेशन डेटा',
    qNextSub: '72 तासांचा अंदाज, बॅकटेस्ट आणि दोन शहरे तुलना',
    timeDialTitle: 'वेळ डायल (-24 ते +72 तास)',
    timeNow: 'आत्ता',
    timePast24: '-24 तास आधी',
    timeNext72: '+72 तास पुढे',
    provenanceModelled: 'मॉडेल अंदाज · Open-Meteo CAMS',
    provenanceMeasured: 'मोजलेले · CPCB स्टेशन',
    provenancePredicted: 'अंदाज · रिग्रेशन मॉडेल',
    lastUpdated: 'अपडेट',
    verdictLabel: '5-सेकंद सल्ला',
    detailsOnTap: 'तपशीलासाठी टॅप करा',
    closePanel: 'खिडकीकडे परत जा',
    mainPollutantLabel: 'मुख्य प्रदूषक',
    aqiMeaningShort:
      'AQI (0–500) हवेच्या गुणवत्तेचा सोपा स्कोअर आहे. आकडा कमी म्हणजे हवा स्वच्छ.',
    categories: {
      Good: {
        label: 'चांगली (Good)',
        verdict5s: 'होय — हवा स्वच्छ आहे. चालणे, सायकल आणि मुलांच्या खेळासाठी उत्तम वेळ.',
        tip: 'ताज्या हवेसाठी खिडक्या उघड्या ठेवा.',
      },
      Satisfactory: {
        label: 'समाधानकारक',
        verdict5s: 'होय — हवा ठीक आहे. रोजच्या बाहेरच्या कामांसाठी सुरक्षित.',
        tip: 'दमा असलेल्यांनी वेगवान व्यायामात इनहेलर सोबत ठेवावा.',
      },
      Moderate: {
        label: 'मध्यम (Moderate)',
        verdict5s: 'थोडा वेळ बाहेर ठीक आहे. मुले व ज्येष्ठांनी जड व्यायाम टाळावा.',
        tip: 'बाहेर जाण्यासाठी सर्वोत्तम वेळ प्लानरमध्ये पहा.',
      },
      Poor: {
        label: 'वाईट (Poor)',
        verdict5s: 'बाहेर जास्त वेळ थांबू नका. गर्दीच्या रस्त्यावर N95 मास्क वापरा.',
        tip: 'व्यायाम घरातच करा.',
      },
      'Very Poor': {
        label: 'अतिशय वाईट',
        verdict5s: 'बाहेरचा व्यायाम टाळा. बाहेर जाताना घट्ट बसणारा N95 मास्क वापरा.',
        tip: 'खिडक्या बंद ठेवा आणि घरात धूर होऊ देऊ नका.',
      },
      Severe: {
        label: 'गंभीर (Severe)',
        verdict5s: 'घरातच रहा. ही हवा निरोगी फुफ्फुसांसाठीही धोकादायक आहे.',
        tip: 'बाहेरची कामे पुढे ढकला आणि एअर प्युरिफायर वापरा.',
      },
    },
  },
};
