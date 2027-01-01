/* One privacy choices: optional analytics is off until a visitor explicitly enables it. */
(() => {
  'use strict';
  const KEY = 'one:privacy-consent:v1';
  const LANG_KEY = 'one:privacy-ui-language';
  const VERSION = 1;
  const languages = [
    ['en','English'],['hi','हिन्दी'],['es','Español'],['fr','Français'],
    ['de','Deutsch'],['pt','Português'],['ar','العربية'],['ja','日本語']
  ];
  const regions = [
    ['EEA','European Union / EEA'],['UK','United Kingdom'],['US','United States'],
    ['US_CA','California, United States'],['CA','Canada'],['BR','Brazil'],
    ['IN','India'],['JP','Japan'],['AU','Australia'],['OTHER','Other / not listed']
  ];
  const localeRegion = (() => {
    try { return new Intl.Locale(navigator.languages?.[0] || navigator.language || 'en').maximize().region || ''; }
    catch (_) { return ''; }
  })();
  const regionMap = {
    AT:'EEA',BE:'EEA',BG:'EEA',HR:'EEA',CY:'EEA',CZ:'EEA',DK:'EEA',EE:'EEA',FI:'EEA',FR:'EEA',
    DE:'EEA',GR:'EEA',HU:'EEA',IS:'EEA',IE:'EEA',IT:'EEA',LV:'EEA',LI:'EEA',LT:'EEA',LU:'EEA',
    MT:'EEA',NL:'EEA',NO:'EEA',PL:'EEA',PT:'EEA',RO:'EEA',SK:'EEA',SI:'EEA',ES:'EEA',SE:'EEA',
    GB:'UK',UK:'UK',US:'US',CA:'CA',BR:'BR',IN:'IN',JP:'JP',AU:'AU'
  };
  const inferredRegion = regionMap[localeRegion] || 'OTHER';
  const copy = {
    en: {
      ui:['Your privacy choices','One uses browser storage for core workspace features and to remember your privacy choice. Google Analytics and its optional analytics cookies are not loaded unless you actively enable them.','Your region','Panel language','Essential storage','Stores workspace data and settings needed for core app features and remembers this privacy choice. It cannot be switched off here.','Optional analytics','Allows Google Analytics to measure public website visits and may use cookies or similar identifiers. It is not required to use One.','Read the','Privacy Policy','and','Terms','You can reopen these choices at any time.','Essential only','Save choices','Accept optional','Privacy choices','Official guidance','General information only — not legal advice or a complete jurisdiction-specific notice.','California, United States'],
      region:['European Union / EEA','United Kingdom','United States','California, United States','Canada','Brazil','India','Japan','Australia','Other / not listed'],
      notes:[
        'EU/EEA: Non-essential cookies and similar technologies generally require prior consent. Strictly necessary exceptions may apply. Consent should be withdrawable.',
        'UK: PECR and UK data-protection rules apply to storage and access technologies. Non-essential use generally needs consent, subject to exemptions.',
        'United States: Privacy requirements vary by state and activity. One keeps optional analytics off unless you enable it; this is not a state-specific rights notice.',
        'California: CCPA/CPRA may require notice at collection and rights such as access, correction, deletion and opt-out of sale/sharing where applicable. Coverage depends on statutory thresholds and actual practices.',
        'Canada: PIPEDA and substantially similar provincial laws may apply. Meaningful consent should explain the information, purposes and parties; provincial rules differ.',
        'Brazil: LGPD applies to personal-data processing. ANPD cookie guidance recommends clear choices, rejecting non-essential cookies and keeping consent-based cookies off by default.',
        'India: The DPDP Act 2023 and DPDP Rules 2025 have phased commencement. Notice, consent and rights obligations depend on the provisions in force and the processing context.',
        'Japan: Under APPI, cookie/device identifiers may be personal-related information depending on context. Certain third-party provision scenarios require checks and consent-related steps.',
        'Australia: APP entities must manage personal information transparently and maintain a clear, current privacy policy. Overseas disclosures and collection notices may need explanation.',
        'Privacy rules differ by country. One keeps optional analytics off unless you actively enable it. Review the Privacy Policy for current processing details.'
      ]
    },
    hi: {
      ui:['आपकी गोपनीयता सेटिंग्स','One मुख्य वर्कस्पेस सुविधाओं और आपकी गोपनीयता पसंद को याद रखने के लिए ब्राउज़र स्टोरेज का उपयोग करता है। Google Analytics और उसकी वैकल्पिक analytics cookies तब तक लोड नहीं होतीं जब तक आप उन्हें चालू न करें।','आपका क्षेत्र','पैनल की भाषा','ज़रूरी स्टोरेज','वर्कस्पेस डेटा और मुख्य ऐप सेटिंग्स सहेजता है और यह गोपनीयता पसंद याद रखता है। इसे यहाँ बंद नहीं किया जा सकता।','वैकल्पिक एनालिटिक्स','Google Analytics को सार्वजनिक वेबसाइट विज़िट मापने देता है और cookies या समान पहचान तकनीक इस्तेमाल कर सकता है। One के उपयोग के लिए यह ज़रूरी नहीं है।','पढ़ें','गोपनीयता नीति','और','नियम व शर्तें','आप इन विकल्पों को कभी भी फिर खोल सकते हैं।','केवल ज़रूरी','विकल्प सहेजें','वैकल्पिक स्वीकारें','गोपनीयता विकल्प','आधिकारिक मार्गदर्शन','केवल सामान्य जानकारी — कानूनी सलाह या पूर्ण स्थानीय कानूनी सूचना नहीं।','कैलिफ़ोर्निया, संयुक्त राज्य'],
      region:['यूरोपीय संघ / EEA','यूनाइटेड किंगडम','संयुक्त राज्य','कैलिफ़ोर्निया, संयुक्त राज्य','कनाडा','ब्राज़ील','भारत','जापान','ऑस्ट्रेलिया','अन्य / सूची में नहीं'],
      notes:[
        'EU/EEA: गैर-ज़रूरी cookies और समान तकनीकों के लिए सामान्यतः पहले सहमति चाहिए। सख़्त रूप से ज़रूरी तकनीकों के अपवाद हो सकते हैं। सहमति वापस लेना संभव होना चाहिए।',
        'UK: PECR और UK डेटा-सुरक्षा नियम स्टोरेज तथा एक्सेस तकनीकों पर लागू होते हैं। छूटों को छोड़कर गैर-ज़रूरी उपयोग के लिए सामान्यतः सहमति चाहिए।',
        'संयुक्त राज्य: गोपनीयता नियम राज्य और गतिविधि के अनुसार बदलते हैं। One वैकल्पिक analytics को आपकी अनुमति तक बंद रखता है; यह राज्य-विशिष्ट अधिकार सूचना नहीं है।',
        'कैलिफ़ोर्निया: लागू होने पर CCPA/CPRA संग्रह सूचना तथा पहुँच, सुधार, हटाने और बिक्री/शेयरिंग से बाहर निकलने जैसे अधिकार दे सकता है। लागू होना कानूनी सीमाओं और वास्तविक प्रथाओं पर निर्भर है।',
        'कनाडा: PIPEDA और समान प्रांतीय कानून लागू हो सकते हैं। सार्थक सहमति में जानकारी, उद्देश्य और पक्ष स्पष्ट होने चाहिए; प्रांतीय नियम अलग हैं।',
        'ब्राज़ील: LGPD व्यक्तिगत डेटा के उपयोग पर लागू होता है। ANPD की cookie guidance स्पष्ट विकल्प, गैर-ज़रूरी cookies अस्वीकार करने और सहमति वाली cookies को डिफ़ॉल्ट रूप से बंद रखने की सलाह देती है।',
        'भारत: DPDP Act 2023 और DPDP Rules 2025 चरणों में लागू हो रहे हैं। सूचना, सहमति और अधिकारों की बाध्यताएँ लागू प्रावधानों और उपयोग के संदर्भ पर निर्भर हैं।',
        'जापान: APPI के तहत cookie/device पहचानकर्ता संदर्भ के अनुसार personal-related information हो सकते हैं। कुछ तीसरे पक्ष को देने की स्थितियों में जाँच और सहमति संबंधी कदम ज़रूरी हैं।',
        'ऑस्ट्रेलिया: APP संस्थाओं को व्यक्तिगत जानकारी पारदर्शी ढंग से संभालनी और स्पष्ट, अद्यतन privacy policy रखनी होती है। विदेश में जानकारी देने और संग्रह सूचना को समझाना पड़ सकता है।',
        'गोपनीयता नियम देश के अनुसार बदलते हैं। One वैकल्पिक analytics को आपकी स्पष्ट अनुमति तक बंद रखता है। मौजूदा जानकारी के लिए Privacy Policy देखें।'
      ]
    },
    es: {
      ui:['Tus opciones de privacidad','One usa almacenamiento del navegador para las funciones esenciales del espacio de trabajo y para recordar tu elección de privacidad. Google Analytics y sus cookies opcionales no se cargan a menos que las actives.','Tu región','Idioma del panel','Almacenamiento esencial','Guarda los datos y ajustes necesarios para las funciones principales y recuerda esta elección. No se puede desactivar aquí.','Analítica opcional','Permite que Google Analytics mida las visitas al sitio público y puede usar cookies o identificadores similares. No es necesaria para usar One.','Lee la','Política de privacidad','y los','Términos','Puedes volver a abrir estas opciones cuando quieras.','Solo esenciales','Guardar opciones','Aceptar opcionales','Opciones de privacidad','Guía oficial','Información general; no es asesoramiento jurídico ni un aviso legal completo para tu jurisdicción.','California, Estados Unidos'],
      region:['Unión Europea / EEE','Reino Unido','Estados Unidos','California, Estados Unidos','Canadá','Brasil','India','Japón','Australia','Otro / no aparece'],
      notes:[
        'UE/EEE: Las cookies y tecnologías similares no esenciales generalmente requieren consentimiento previo. Puede haber excepciones para las estrictamente necesarias. El consentimiento debe poder retirarse.',
        'Reino Unido: PECR y las normas británicas de protección de datos regulan las tecnologías de almacenamiento y acceso. El uso no esencial generalmente requiere consentimiento, salvo excepciones.',
        'Estados Unidos: Las normas de privacidad varían según el estado y la actividad. One mantiene la analítica opcional desactivada hasta que la actives; esto no es un aviso de derechos específico de un estado.',
        'California: Cuando corresponda, CCPA/CPRA puede exigir un aviso en el momento de la recopilación y derechos de acceso, corrección, eliminación y exclusión de venta/compartición. La cobertura depende de los umbrales legales y las prácticas reales.',
        'Canadá: PIPEDA y leyes provinciales similares pueden aplicarse. El consentimiento significativo debe explicar la información, los fines y las partes; las reglas provinciales varían.',
        'Brasil: LGPD regula el tratamiento de datos personales. La guía de cookies de ANPD recomienda opciones claras, rechazar cookies no esenciales y mantener desactivadas por defecto las cookies basadas en consentimiento.',
        'India: La DPDP Act de 2023 y las DPDP Rules de 2025 tienen entrada en vigor por fases. Las obligaciones dependen de las disposiciones vigentes y del contexto.',
        'Japón: Según APPI, los identificadores de cookies/dispositivos pueden ser información personal relacionada según el contexto. Algunas transferencias a terceros requieren comprobaciones y medidas de consentimiento.',
        'Australia: Las entidades APP deben gestionar los datos personales con transparencia y mantener una política de privacidad clara y actualizada. Puede ser necesario explicar divulgaciones al extranjero y avisos de recopilación.',
        'Las normas de privacidad varían según el país. One mantiene desactivada la analítica opcional hasta que la actives. Consulta la Política de privacidad.'
      ]
    },
    fr: {
      ui:['Vos choix de confidentialité','One utilise le stockage du navigateur pour les fonctions essentielles de l’espace de travail et pour mémoriser votre choix. Google Analytics et ses cookies facultatifs ne sont pas chargés sans activation de votre part.','Votre région','Langue du panneau','Stockage essentiel','Enregistre les données et réglages nécessaires aux fonctions principales et mémorise ce choix. Il ne peut pas être désactivé ici.','Mesure d’audience facultative','Permet à Google Analytics de mesurer les visites du site public et peut utiliser des cookies ou identifiants similaires. Elle n’est pas nécessaire pour utiliser One.','Lire la','Politique de confidentialité','et les','Conditions','Vous pouvez rouvrir ces choix à tout moment.','Essentiels uniquement','Enregistrer les choix','Accepter les options','Choix de confidentialité','Guide officiel','Information générale uniquement — ni conseil juridique ni notice complète propre à votre juridiction.','Californie, États-Unis'],
      region:['Union européenne / EEE','Royaume-Uni','États-Unis','Californie, États-Unis','Canada','Brésil','Inde','Japon','Australie','Autre / non répertorié'],
      notes:[
        'UE/EEE : Les cookies et technologies similaires non essentiels nécessitent généralement un consentement préalable. Des exceptions peuvent exister pour ce qui est strictement nécessaire. Le retrait doit être possible.',
        'Royaume-Uni : PECR et les règles britanniques de protection des données encadrent les technologies de stockage et d’accès. L’usage non essentiel nécessite généralement un consentement, sous réserve d’exemptions.',
        'États-Unis : Les règles de confidentialité varient selon l’État et l’activité. One désactive la mesure d’audience facultative jusqu’à votre accord ; ceci n’est pas un avis de droits propre à un État.',
        'Californie : Le CCPA/CPRA peut exiger, selon le cas, un avis au moment de la collecte et des droits d’accès, de rectification, de suppression et d’opposition à la vente/au partage. L’application dépend des seuils légaux et des pratiques réelles.',
        'Canada : La LPRPDE et des lois provinciales similaires peuvent s’appliquer. Un consentement valable doit expliquer les informations, les finalités et les parties ; les règles provinciales diffèrent.',
        'Brésil : La LGPD encadre le traitement des données personnelles. Le guide cookies de l’ANPD recommande des choix clairs, le refus des cookies non essentiels et la désactivation par défaut des cookies fondés sur le consentement.',
        'Inde : La DPDP Act de 2023 et les DPDP Rules de 2025 entrent en vigueur par étapes. Les obligations dépendent des dispositions en vigueur et du contexte.',
        'Japon : Selon l’APPI, les identifiants de cookies/appareils peuvent être des informations personnelles liées selon le contexte. Certains transferts à des tiers exigent des vérifications et mesures liées au consentement.',
        'Australie : Les entités APP doivent gérer les données personnelles de façon transparente et tenir une politique claire et à jour. Les divulgations à l’étranger et avis de collecte peuvent devoir être expliqués.',
        'Les règles de confidentialité varient selon le pays. One désactive la mesure d’audience facultative jusqu’à votre accord. Consultez la Politique de confidentialité.'
      ]
    },
    de: {
      ui:['Ihre Datenschutzeinstellungen','One verwendet den Browser-Speicher für wichtige Arbeitsbereichsfunktionen und um Ihre Datenschutzauswahl zu speichern. Google Analytics und optionale Analytics-Cookies werden erst geladen, wenn Sie sie aktivieren.','Ihre Region','Sprache des Fensters','Erforderlicher Speicher','Speichert Arbeitsbereichsdaten und Einstellungen für Kernfunktionen und merkt sich diese Auswahl. Hier nicht deaktivierbar.','Optionale Analyse','Ermöglicht Google Analytics, Besuche der öffentlichen Website zu messen, und kann Cookies oder ähnliche Kennungen verwenden. Für One nicht erforderlich.','Lesen Sie die','Datenschutzerklärung','und die','Nutzungsbedingungen','Sie können diese Auswahl jederzeit erneut öffnen.','Nur erforderliche','Auswahl speichern','Optionale akzeptieren','Datenschutzeinstellungen','Offizielle Hinweise','Allgemeine Information — keine Rechtsberatung und kein vollständiger, länderspezifischer Datenschutzhinweis.','Kalifornien, Vereinigte Staaten'],
      region:['Europäische Union / EWR','Vereinigtes Königreich','Vereinigte Staaten','Kalifornien, Vereinigte Staaten','Kanada','Brasilien','Indien','Japan','Australien','Andere / nicht aufgeführt'],
      notes:[
        'EU/EWR: Nicht erforderliche Cookies und ähnliche Technologien benötigen grundsätzlich vorherige Einwilligung. Für unbedingt erforderliche Technologien können Ausnahmen gelten. Ein Widerruf muss möglich sein.',
        'Vereinigtes Königreich: PECR und britische Datenschutzregeln gelten für Speicher- und Zugriffstechnologien. Nicht erforderliche Nutzung benötigt grundsätzlich Einwilligung, vorbehaltlich Ausnahmen.',
        'Vereinigte Staaten: Datenschutzregeln unterscheiden sich je nach Bundesstaat und Tätigkeit. One lässt optionale Analyse aus, bis Sie sie aktivieren; dies ist kein bundesstaatsspezifischer Rechtehinweis.',
        'Kalifornien: CCPA/CPRA kann, sofern anwendbar, einen Hinweis bei Erhebung sowie Rechte auf Auskunft, Berichtigung, Löschung und Widerspruch gegen Verkauf/Weitergabe vorsehen. Die Anwendbarkeit hängt von gesetzlichen Schwellen und tatsächlichen Praktiken ab.',
        'Kanada: PIPEDA und vergleichbare Provinzgesetze können gelten. Aussagekräftige Einwilligung sollte Daten, Zwecke und beteiligte Stellen erklären; Provinzregeln unterscheiden sich.',
        'Brasilien: Die LGPD regelt die Verarbeitung personenbezogener Daten. Die Cookie-Leitlinie der ANPD empfiehlt klare Wahlmöglichkeiten, Ablehnung nicht notwendiger Cookies und standardmäßig deaktivierte einwilligungsbasierte Cookies.',
        'Indien: DPDP Act 2023 und DPDP Rules 2025 treten stufenweise in Kraft. Pflichten hängen von den geltenden Bestimmungen und dem Verarbeitungskontext ab.',
        'Japan: Nach APPI können Cookie-/Gerätekennungen je nach Kontext personenbezogene Bezugsinformationen sein. Bestimmte Drittland- bzw. Drittanbieterweitergaben erfordern Prüfungen und Einwilligungsschritte.',
        'Australien: APP-Einrichtungen müssen personenbezogene Daten transparent verwalten und eine klare, aktuelle Datenschutzerklärung führen. Auslandsübermittlungen und Erhebungshinweise müssen gegebenenfalls erläutert werden.',
        'Datenschutzregeln unterscheiden sich je nach Land. One lässt optionale Analyse deaktiviert, bis Sie sie aktivieren. Weitere Angaben finden Sie in der Datenschutzerklärung.'
      ]
    },
    pt: {
      ui:['Suas escolhas de privacidade','One usa o armazenamento do navegador para funções essenciais do espaço de trabalho e para lembrar sua escolha de privacidade. O Google Analytics e seus cookies opcionais só são carregados se você os ativar.','Sua região','Idioma do painel','Armazenamento essencial','Guarda dados e configurações necessários às funções principais e lembra esta escolha. Não pode ser desativado aqui.','Análise opcional','Permite que o Google Analytics meça visitas ao site público e pode usar cookies ou identificadores semelhantes. Não é necessário para usar o One.','Leia a','Política de Privacidade','e os','Termos','Você pode reabrir estas escolhas a qualquer momento.','Somente essenciais','Salvar escolhas','Aceitar opcionais','Escolhas de privacidade','Orientação oficial','Informação geral — não é aconselhamento jurídico nem aviso completo específico da sua jurisdição.','Califórnia, Estados Unidos'],
      region:['União Europeia / EEE','Reino Unido','Estados Unidos','Califórnia, Estados Unidos','Canadá','Brasil','Índia','Japão','Austrália','Outro / não listado'],
      notes:[
        'UE/EEE: Cookies e tecnologias semelhantes não essenciais geralmente exigem consentimento prévio. Podem existir exceções para o que é estritamente necessário. Deve ser possível retirar o consentimento.',
        'Reino Unido: PECR e regras britânicas de proteção de dados regulam tecnologias de armazenamento e acesso. O uso não essencial geralmente exige consentimento, sujeito a exceções.',
        'Estados Unidos: As regras de privacidade variam por estado e atividade. O One mantém a análise opcional desligada até você ativá-la; isto não é um aviso de direitos específico de um estado.',
        'Califórnia: Quando aplicável, CCPA/CPRA pode exigir aviso no momento da coleta e direitos de acesso, correção, exclusão e oposição à venda/compartilhamento. A cobertura depende dos limites legais e das práticas reais.',
        'Canadá: PIPEDA e leis provinciais substancialmente semelhantes podem aplicar-se. O consentimento significativo deve explicar informações, finalidades e partes; as regras provinciais variam.',
        'Brasil: A LGPD regula o tratamento de dados pessoais. A orientação de cookies da ANPD recomenda escolhas claras, rejeição de cookies não essenciais e cookies baseados em consentimento desativados por padrão.',
        'Índia: A DPDP Act de 2023 e as DPDP Rules de 2025 têm entrada em vigor faseada. As obrigações dependem das disposições em vigor e do contexto do tratamento.',
        'Japão: Pela APPI, identificadores de cookies/dispositivos podem ser informações relacionadas a pessoas conforme o contexto. Certas transferências a terceiros exigem verificações e medidas ligadas ao consentimento.',
        'Austrália: Entidades APP devem tratar dados pessoais com transparência e manter uma política de privacidade clara e atualizada. Divulgações internacionais e avisos de coleta podem precisar de explicação.',
        'As regras de privacidade variam por país. O One mantém a análise opcional desligada até você ativá-la. Consulte a Política de Privacidade para detalhes atuais.'
      ]
    },
    ar: {
      ui:['خيارات الخصوصية','يستخدم One مساحة تخزين المتصفح للوظائف الأساسية لمساحة العمل ولتذكّر اختيار الخصوصية. لا يتم تحميل Google Analytics وملفات تعريف الارتباط الاختيارية الخاصة به إلا إذا فعّلتها بنفسك.','منطقتك','لغة اللوحة','التخزين الأساسي','يحفظ بيانات مساحة العمل والإعدادات اللازمة للوظائف الأساسية ويتذكر هذا الاختيار. لا يمكن إيقافه من هنا.','التحليلات الاختيارية','يسمح لـ Google Analytics بقياس زيارات الموقع العام وقد يستخدم ملفات تعريف الارتباط أو معرّفات مشابهة. لا يلزم لاستخدام One.','اقرأ','سياسة الخصوصية','و','الشروط','يمكنك فتح هذه الخيارات مجدداً في أي وقت.','الأساسيات فقط','حفظ الاختيارات','قبول الاختياري','خيارات الخصوصية','الإرشادات الرسمية','معلومات عامة فقط — ليست استشارة قانونية أو إشعاراً قانونياً كاملاً خاصاً باختصاصك.','كاليفورنيا، الولايات المتحدة'],
      region:['الاتحاد الأوروبي / المنطقة الاقتصادية الأوروبية','المملكة المتحدة','الولايات المتحدة','كاليفورنيا، الولايات المتحدة','كندا','البرازيل','الهند','اليابان','أستراليا','أخرى / غير مدرجة'],
      notes:[
        'الاتحاد الأوروبي/المنطقة الاقتصادية الأوروبية: تتطلب ملفات الارتباط والتقنيات المشابهة غير الضرورية عادةً موافقة مسبقة. قد تنطبق استثناءات على ما هو ضروري تماماً. يجب أن يكون سحب الموافقة متاحاً.',
        'المملكة المتحدة: تنظم قواعد PECR وقواعد حماية البيانات البريطانية تقنيات التخزين والوصول. يتطلب الاستخدام غير الضروري عادةً موافقة، مع مراعاة الاستثناءات.',
        'الولايات المتحدة: تختلف قواعد الخصوصية حسب الولاية والنشاط. يبقي One التحليلات الاختيارية متوقفة حتى تفعّلها؛ وهذا ليس إشعاراً بالحقوق خاصاً بولاية معينة.',
        'كاليفورنيا: قد يتطلب CCPA/CPRA، عند انطباقه، إشعاراً عند جمع البيانات وحقوق الوصول والتصحيح والحذف والانسحاب من البيع/المشاركة. يعتمد الانطباق على الحدود القانونية والممارسات الفعلية.',
        'كندا: قد ينطبق قانون PIPEDA والقوانين الإقليمية المماثلة. ينبغي أن توضّح الموافقة المفهومة المعلومات والأغراض والأطراف؛ وتختلف القواعد بين المقاطعات.',
        'البرازيل: ينظم قانون LGPD معالجة البيانات الشخصية. توصي إرشادات ANPD بشأن ملفات الارتباط بخيارات واضحة ورفض غير الضروري وإيقاف ملفات الارتباط القائمة على الموافقة افتراضياً.',
        'الهند: يدخل قانون DPDP لعام 2023 وقواعد DPDP لعام 2025 حيز التنفيذ على مراحل. تعتمد الالتزامات على الأحكام النافذة وسياق المعالجة.',
        'اليابان: بموجب APPI قد تُعد معرّفات ملفات الارتباط/الأجهزة معلومات مرتبطة بالأفراد بحسب السياق. تتطلب بعض حالات التقديم لطرف ثالث تحققات وخطوات مرتبطة بالموافقة.',
        'أستراليا: يجب على الجهات الخاضعة لمبادئ APP إدارة البيانات الشخصية بشفافية والحفاظ على سياسة خصوصية واضحة ومحدثة. قد يلزم توضيح الإفصاح الخارجي وإشعارات الجمع.',
        'تختلف قواعد الخصوصية حسب البلد. يبقي One التحليلات الاختيارية متوقفة حتى تفعّلها. راجع سياسة الخصوصية للتفاصيل الحالية.'
      ]
    },
    ja: {
      ui:['プライバシー設定','One はワークスペースの基本機能とプライバシー設定の保存にブラウザー ストレージを使用します。Google Analytics とその任意の分析 Cookie は、明示的に有効にするまで読み込まれません。','お住まいの地域','パネルの言語','必須ストレージ','ワークスペースの基本機能に必要なデータと設定を保存し、この選択を記憶します。ここでは無効にできません。','任意の分析','Google Analytics に公開サイトの訪問状況を測定させます。Cookie または類似の識別子を使用する場合があります。One の利用に必須ではありません。','こちらを読む：','プライバシーポリシー','および','利用規約','これらの設定はいつでも再度開けます。','必須のみ','設定を保存','任意項目を許可','プライバシー設定','公式ガイダンス','一般的な情報です。法的助言や地域ごとの完全な法定通知ではありません。','米国カリフォルニア州'],
      region:['欧州連合 / EEA','英国','米国','米国カリフォルニア州','カナダ','ブラジル','インド','日本','オーストラリア','その他 / 該当なし'],
      notes:[
        'EU/EEA：必須ではない Cookie や類似技術には通常、事前の同意が必要です。厳密に必要なものには例外があり得ます。同意を撤回できる必要があります。',
        '英国：PECR と英国のデータ保護規則は、保存・アクセス技術を規制します。例外を除き、必須でない利用には通常同意が必要です。',
        '米国：プライバシー規則は州や活動によって異なります。One は利用者が有効にするまで任意の分析を無効にします。これは州別の権利通知ではありません。',
        'カリフォルニア州：適用される場合、CCPA/CPRA は収集時の通知や、アクセス・訂正・削除・販売/共有のオプトアウト権を求めることがあります。適用は法定基準と実際の運用によります。',
        'カナダ：PIPEDA および実質的に同等の州法が適用される場合があります。意味のある同意には情報、目的、関係者の説明が必要で、州ごとに規則が異なります。',
        'ブラジル：LGPD は個人データの処理を規制します。ANPD の Cookie ガイダンスは、明確な選択肢、不要な Cookie の拒否、同意に基づく Cookie の初期無効化を推奨しています。',
        'インド：2023 年 DPDP 法と 2025 年 DPDP 規則は段階的に施行されます。通知、同意、権利に関する義務は、施行済みの規定と処理状況によって異なります。',
        '日本：APPI では Cookie/端末識別子が状況により個人関連情報に該当することがあります。一定の第三者提供では確認や同意に関する手続きが必要です。',
        'オーストラリア：APP 対象事業者は個人情報を透明性をもって管理し、明確で最新のプライバシーポリシーを維持する必要があります。国外開示や収集通知の説明が必要な場合があります。',
        'プライバシー規則は国によって異なります。One は利用者が有効にするまで任意の分析を無効にします。最新の処理内容はプライバシーポリシーをご確認ください。'
      ]
    }
  };
  const sourceUrls = {
    EEA:'https://europa.eu/youreurope/business/growing/digitalising/online-privacy/index_en.htm',
    UK:'https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/guide-to-pecr/cookies-and-similar-technologies/',
    US:'https://www.ftc.gov/business-guidance/privacy-security',
    US_CA:'https://cppa.ca.gov/faq/',
    CA:'https://www.priv.gc.ca/en/privacy-topics/privacy-laws-in-canada/the-personal-information-protection-and-electronic-documents-act-pipeda/p_principle/principles/p_consent/',
    BR:'https://www.gov.br/anpd/pt-br/assuntos/noticias/anpd-emite-recomendacoes-para-adequacao-da-pratica-de-coleta-de-cookies-do-portal-gov.br',
    IN:'https://www.meity.gov.in/static/uploads/2025/11/53450e6e5dc0bfa85ebd78686cadad39.pdf',
    JP:'https://www.ppc.go.jp/all_faq_index/faq1-q8-1/',
    AU:'https://www.oaic.gov.au/privacy/australian-privacy-principles/australian-privacy-principles-guidelines/chapter-1-app-1-open-and-transparent-management-of-personal-information',
    OTHER:'https://onebuddy.cv/privacy.html'
  };
  const read = () => {
    try { const value = JSON.parse(localStorage.getItem(KEY) || 'null'); return value?.version === VERSION ? value : null; }
    catch (_) { return null; }
  };
  let current = read();
  let selectedLanguage = (() => {
    try {
      const saved = localStorage.getItem(LANG_KEY);
      const device = (navigator.languages?.[0] || navigator.language || 'en').split('-')[0].toLowerCase();
      return languages.some(([code])=>code===saved) ? saved : languages.some(([code])=>code===device) ? device : 'en';
    } catch (_) { return 'en'; }
  })();
  function text(key) {
    const keys=['title','intro','region','language','essential','essentialDesc','analytics','analyticsDesc','read','privacy','and','terms','change','essentialOnly','save','accept','manage','source','disclaimer','california'];
    const index=keys.indexOf(key);
    return copy[selectedLanguage]?.ui[index] ?? copy.en.ui[index] ?? '';
  }
  function regionName(code) {
    const index=regions.findIndex(([value])=>value===code);
    return copy[selectedLanguage]?.region[index] || copy.en.region[index] || code;
  }
  function hasAnalytics() { return !!current?.analytics; }
  function emit() { window.dispatchEvent(new CustomEvent('one:privacy-consent', { detail: { ...current } })); }
  function save(region, analytics) {
    current = { version: VERSION, region, essential: true, analytics: !!analytics, updatedAt: new Date().toISOString(), source: 'visitor-choice' };
    try { localStorage.setItem(KEY, JSON.stringify(current)); } catch (_) { current.analytics = false; }
    emit(); render();
  }
  const host = document.createElement('div');
  host.id = 'one-privacy-choices';
  const shadow = host.attachShadow({ mode: 'open' });
  shadow.innerHTML = `
    <style>
      :host{all:initial;position:fixed;z-index:2147483647;inset:auto 18px 18px auto;color:#17243a;font-family:inherit;pointer-events:none}
      *{box-sizing:border-box}
      .panel{pointer-events:auto;width:min(410px,calc(100vw - 28px));max-height:min(78vh,650px);overflow:auto;background:#fff;border:1px solid #e3e8ef;border-radius:16px;box-shadow:0 18px 55px #17243a24;padding:18px;text-align:start}
      h2{font-size:17px;line-height:1.25;letter-spacing:-.25px;margin:0 0 7px;color:#17243a}
      p{font-size:12px;line-height:1.5;color:#667085;margin:0 0 11px}
      a{color:#3157bd;text-decoration:none;font-weight:600}a:hover{text-decoration:underline}
      .prefs-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}
      label{display:block;font-size:11px;font-weight:700;color:#475467;margin:9px 0 5px}
      select{width:100%;min-height:39px;border:1px solid #d8dee8;border-radius:9px;padding:7px 10px;background:#f9fafb;color:#17243a;font:inherit;font-size:12px}
      .choice{display:flex;gap:10px;align-items:flex-start;margin:9px 0;padding:10px 11px;border:1px solid #e5e9f0;border-radius:11px;background:#fbfcfe}
      .choice input{margin:3px 0 0;accent-color:#315bd6;flex:0 0 auto}
      .choice strong{display:block;font-size:12px;color:#27364b}.choice small{display:block;font-size:11px;line-height:1.45;color:#667085;margin-top:3px}
      .regional-guidance{margin:8px 0 10px;padding:9px 10px;border:1px solid #e8edf4;border-radius:10px;background:#f8fafc}
      .regional-guidance summary{cursor:pointer;font-size:11px;font-weight:700;color:#344054}
      .regional-guidance p{margin:8px 0 5px}
      .legal-links{font-size:11px;margin:10px 0 4px}
      .disclaimer{font-size:10px;color:#7b8493;margin:8px 0 0}
      .actions{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:13px}
      button{font:inherit;font-size:11px;font-weight:700;border-radius:9px;border:1px solid #d8dee8;padding:10px 12px;background:#fff;color:#27364b;cursor:pointer;min-height:39px}
      button.primary{grid-column:1/-1;background:#315bd6;color:#fff;border-color:#315bd6}
      button:hover{filter:brightness(.98)}
      button:focus-visible,select:focus-visible,input:focus-visible{outline:3px solid #9bb5ff;outline-offset:2px}
      .manage{pointer-events:auto;position:fixed;right:18px;bottom:18px;border:1px solid #d8dee8;background:#fff;color:#27364b;border-radius:10px;padding:9px 13px;font-size:11px;box-shadow:0 5px 20px #17243a18}
      .panel[hidden],.manage[hidden]{display:none}
      @media(max-width:520px){:host{inset:auto 8px 8px}.panel{width:calc(100vw - 16px);padding:15px}.prefs-grid{grid-template-columns:1fr 1fr}.actions{grid-template-columns:1fr 1fr}}
    </style>
    <section class="panel" role="dialog" aria-modal="false" aria-labelledby="privacy-title" hidden>
      <h2 id="privacy-title"></h2>
      <p data-k="intro"></p>
      <div class="prefs-grid"><div><label for="privacy-region" data-k="region"></label>
      <select id="privacy-region">${regions.map(([value])=>'<option value="'+value+'"></option>').join('')}</select></div><div><label for="privacy-language" data-k="language"></label>
      <select id="privacy-language">${languages.map(([value])=>'<option value="'+value+'">'+value+'</option>').join('')}</select></div></div>
      <details class="regional-guidance"><summary data-k="source"></summary><p id="privacy-region-note" aria-live="polite"></p><a id="privacy-region-source" href="/privacy.html" target="_blank" rel="noopener noreferrer"></a></details>
      <div class="choice"><input id="privacy-essential" type="checkbox" checked disabled><div><strong data-k="essential"></strong><small data-k="essentialDesc"></small></div></div>
      <div class="choice"><input id="privacy-analytics" type="checkbox"><div><strong data-k="analytics"></strong><small data-k="analyticsDesc"></small></div></div>
      <p class="legal-links"><span data-k="read"></span> <a href="/privacy.html" data-k="privacy"></a> <span data-k="and"></span> <a href="/terms.html" data-k="terms"></a>. <span data-k="change"></span></p>
      <p class="disclaimer" data-k="disclaimer"></p>
      <div class="actions"><button type="button" data-choice="essential" data-k="essentialOnly"></button><button type="button" data-choice="save" data-k="save"></button><button type="button" class="primary" data-choice="all" data-k="accept"></button></div>
    </section>
    <button type="button" class="manage" hidden data-k="manage"></button>`;
  function applyLanguage() {
    const dict=copy[selectedLanguage]||copy.en;
    host.dir=selectedLanguage==='ar'?'rtl':'ltr';
    const keys=['title','intro','region','language','essential','essentialDesc','analytics','analyticsDesc','read','privacy','and','terms','change','essentialOnly','save','accept','manage','source','disclaimer'];
    for(const key of keys){const el=shadow.querySelector('[data-k="'+key+'"]');if(el)el.textContent=text(key);}
    const select=shadow.querySelector('#privacy-region');
    regions.forEach(([value],i)=>{const option=select.querySelector('option[value="'+value+'"]');if(option)option.textContent=dict.region[i]||copy.en.region[i];});
    const langSelect=shadow.querySelector('#privacy-language');
    languages.forEach(([value,label])=>{const option=langSelect.querySelector('option[value="'+value+'"]');if(option)option.textContent=label;});
    langSelect.value=selectedLanguage;
    const note=shadow.querySelector('#privacy-region-note');
    const region=select.value||inferredRegion;
    const index=regions.findIndex(([value])=>value===region);
    note.textContent=dict.notes[index]||copy.en.notes[index]||copy.en.notes[9];
    const source=shadow.querySelector('#privacy-region-source');
    source.href=sourceUrls[region]||sourceUrls.OTHER;
    source.textContent=text('source');
    shadow.querySelector('#privacy-title').textContent=text('title');
  }
  function setLanguage(language,persist=true) {
    const candidate=String(language||'en').toLowerCase().split('-')[0];
    selectedLanguage=languages.some(([code])=>code===candidate)?candidate:'en';
    if(persist){try{localStorage.setItem(LANG_KEY,selectedLanguage);}catch(_){}}
    if(window.OneI18n?.language?.()!==selectedLanguage)window.OneI18n?.setLanguage?.(selectedLanguage);
    applyLanguage();
  }
  function render(open) {
    if (!host.isConnected) document.documentElement.appendChild(host);
    const panel = shadow.querySelector('.panel'), manage = shadow.querySelector('.manage');
    const select = shadow.querySelector('#privacy-region'), analytics = shadow.querySelector('#privacy-analytics');
    if (select && !select.dataset.ready) { select.value = current?.region || inferredRegion; select.dataset.ready = '1'; }
    if (analytics) analytics.checked = !!current?.analytics;
    applyLanguage();
    const show = open === true || (!current && open !== false);
    panel.hidden = !show; manage.hidden = show;
  }
  shadow.querySelector('#privacy-region').addEventListener('change', applyLanguage);
  shadow.querySelector('#privacy-language').addEventListener('change', event => setLanguage(event.target.value));
  shadow.addEventListener('click', event => {
    const choice = event.target.closest('[data-choice]');
    if (choice) {
      const region = shadow.querySelector('#privacy-region').value || inferredRegion;
      const analytics = choice.dataset.choice === 'all' ? true : choice.dataset.choice === 'save' ? shadow.querySelector('#privacy-analytics').checked : false;
      save(region, analytics);
      return;
    }
    if (event.target.closest('.manage')) render(true);
  });
  window.addEventListener('one:language-changed', event => {
    const next=String(event.detail?.language||window.OneI18n?.language?.()||'en');
    if(next!==selectedLanguage)setLanguage(next,false);
  });
  window.OnePrivacy = { hasAnalytics, getConsent: () => current ? { ...current } : null, open: () => render(true), save, setLanguage };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => {
    const active=window.OneI18n?.language?.();
    if(active&&languages.some(([code])=>code===active))setLanguage(active,false);
    render();
  }, { once: true });
  else render();
})();