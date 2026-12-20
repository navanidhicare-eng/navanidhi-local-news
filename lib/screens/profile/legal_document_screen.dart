import 'package:google_fonts/google_fonts.dart';
import 'package:material_ui/material_ui.dart';

import '../../core/theme/editorial_theme.dart';

enum LegalDocType { terms, privacy }

class LegalDocumentScreen extends StatelessWidget {
  final LegalDocType type;

  const LegalDocumentScreen({super.key, required this.type});

  static const List<({String title, String body})> _termsSections = [
    (
      title: '1. ప్లాట్‌ఫారమ్ పాత్ర (Intermediary Safe Harbor — IT Act Sec. 79)',
      body:
          'నవనిధి లోకల్ న్యూస్ (Navanidhi Local News) కేవలం రిపోర్టర్లు మరియు పాఠకులను కలిపే డిజిటల్ వార్తా వేదిక (Intermediary Platform) మాత్రమే. రిపోర్టర్లు పోస్ట్ చేసే వార్తలు, ఫోటోలు మరియు వ్యాఖ్యలపై ప్లాట్‌ఫారమ్ లేదా అడ్మిన్/యాజమాన్యానికి ఎటువంటి సంపాదకీయ బాధ్యత ఉండదు.',
    ),
    (
      title: '2. రిపోర్టర్ పూర్తి వ్యక్తిగత & చట్టపరమైన బాధ్యత (Sole Liability)',
      body:
          'మీరు పోస్ట్ చేసే ప్రతి వార్త, శీర్షిక, ఫోటో మరియు సమాచారం యొక్క సత్యసత్వం, ఖచ్చితత్వం మరియు చట్టబద్ధతకు మీరే (సంబంధిత రిపోర్టర్) 100% వ్యక్తిగతంగా బాధ్యులు. నకిలీ వార్తలు (Fake News), పరువు నష్టం (Defamation), విద్వేష ప్రసంగం (Hate Speech), లేదా చట్టవిరుద్ధమైన కంటెంట్ పోస్ట్ చేయడం వల్ల వచ్చే ఏవైనా సివిల్/క్రిమినల్ కేసులు, పోలీసు నోటీసులు లేదా నష్టపరిహారాలకు రిపోర్టర్ మాత్రమే పూర్తి బాధ్యత వహించాలి. ప్లాట్‌ఫారమ్ లేదా అడ్మిన్‌పై ఎటువంటి బాధ్యత ఉండదు.',
    ),
    (
      title: '3. కాపీరైట్ & ఫోటోల హక్కులు (Copyright Indemnity)',
      body:
          'మీరు అప్‌లోడ్ చేసే ఫోటోలు మరియు సమాచారం స్వయంగా సేకరించినవి లేదా చట్టబద్ధమైన అనుమతి ఉన్నవి మాత్రమే అయి ఉండాలి. ఇతరుల కాపీరైట్ ఫోటోలు లేదా కంటెంట్ వాడటం వల్ల తలెత్తే కాపీరైట్ క్లెయిమ్‌లకు రిపోర్టర్ మాత్రమే బాధ్యులు.',
    ),
    (
      title: '4. వార్తా ఆధారాల భద్రత (Source Proof Retention)',
      body:
          'మీరు ప్రచురించే ప్రతి వార్తకు సంబంధించిన ఆధారాలు (ప్రెస్ నోట్, ఫోటోలు, వీడియో లేదా సాక్ష్యాలు) కనీసం 90 రోజుల పాటు మీ వద్ద భద్రపరుచుకోవాలి. అడ్మిన్ లేదా చట్టపరమైన అధికారులు కోరినప్పుడు వాటిని తప్పనిసరిగా సమర్పించాలి.',
    ),
    (
      title: '5. కంటెంట్ తొలగింపు & అకౌంట్ సస్పెన్షన్ హక్కు',
      body:
          'నిబంధనలకు విరుద్ధంగా వార్తలు పోస్ట్ చేసినా, తప్పుడు KYC వివరాలు ఇచ్చినా, లేదా పాఠకులు/అధికారుల నుండి ఫిర్యాదులు వచ్చినా ఎటువంటి ముందస్తు నోటీసు లేకుండానే ఆ వార్తను తొలగించే మరియు రిపోర్టర్ అకౌంట్‌ను తాత్కాలికంగా లేదా శాశ్వతంగా రద్దు చేసే పూర్తి హక్కు అడ్మిన్‌కు ఉంటుంది.',
    ),
    (
      title: '6. సబ్‌స్క్రిప్షన్, ఫీజు మార్పు & రీఫండ్ లేని విధానం',
      body:
          'Monthly లేదా Yearly ప్లాన్ కోసం చెల్లించే సబ్‌స్క్రిప్షన్ / ప్లాట్‌ఫారమ్ ఫీజు కేవలం యాప్ & సర్వర్ యాక్సెస్ కోసం మాత్రమే. ప్లాట్‌ఫారమ్ ఫీజులు మరియు సబ్‌స్క్రిప్షన్ ధరలను యాజమాన్యం ఎప్పుడైనా మార్చే హక్కు కలిగి ఉంటుంది (Subject to change anytime). నిబంధనల ఉల్లంఘన వల్ల అకౌంట్ సస్పెండ్ అయినా లేదా రిపోర్టర్ స్వచ్ఛందంగా వైదొలిగినా చెల్లించిన రుసుము తిరిగి ఇవ్వబడదు (Non-refundable).',
    ),
    (
      title: '7. స్వతంత్ర రిపోర్టర్ హోదా (No Employment Relationship)',
      body:
          'నవనిధి లోకల్ న్యూస్‌లో రిజిస్టర్ అయిన రిపోర్టర్లు ప్లాట్‌ఫారమ్ ఉద్యోగులు (Employees) కారు; వారు స్వతంత్ర కంట్రిబ్యూటర్లు మాత్రమే. ప్లాట్‌ఫారమ్ పేరుతో ఎవరినీ బెదిరించడం లేదా అక్రమ వసూళ్లకు పాల్పడటం చట్టరీత్యా నేరం — అటువంటి చర్యలకు రిపోర్టరే బాధ్యులు.',
    ),
    (
      title: '8. న్యాయ పరిధి (Jurisdiction)',
      body:
          'ఈ నిబంధనలకు సంబంధించి ఏవైనా చట్టపరమైన వివాదాలు తలెత్తితే అవి ఆంధ్రప్రదేశ్ రాష్ట్రంలోని అనకాపల్లి / విశాఖపట్నం కోర్టుల న్యాయ పరిధికి లోబడి ఉంటాయి.',
    ),
  ];

  static const List<({String title, String body})> _privacySections = [
    (
      title: '1. మేము సేకరించే వివరాలు (Information We Collect)',
      body:
          'రిపోర్టర్ రిజిస్ట్రేషన్ సమయంలో మీ పూర్తి పేరు, హోదా, ఫోన్ నంబర్, జిల్లా, మండలం, ఇమెయిల్, Live Selfie Photo, ఆధార్ కార్డు ముందు/వెనుక ఫోటోలు మరియు సబ్‌స్క్రిప్షన్ పేమెంట్ స్క్రీన్‌షాట్ సేకరించబడతాయి.',
    ),
    (
      title: '2. KYC & ఆధార్ గోప్యత (Private Encrypted Storage)',
      body:
          'మీ ఆధార్ కార్డు ఫోటోలు, Live Photo మరియు పేమెంట్ స్క్రీన్‌షాట్‌లు కేవలం అడ్మిన్ KYC వెరిఫికేషన్ కోసం మాత్రమే ఉపయోగించబడతాయి. ఇవి ప్రైవేట్ స్టోరేజ్ బకెట్‌లో భద్రపరచబడతాయి మరియు పబ్లిక్ యూజర్లకు ఎప్పటికీ కనిపించవు.',
    ),
    (
      title: '3. పబ్లిక్‌గా కనిపించే వివరాలు (Public Attribution)',
      body:
          'మీరు వార్తలు పబ్లిష్ చేసినప్పుడు, వార్తకు సంబంధించిన జవాబుదారీతనం కోసం కేవలం మీ పేరు, హోదా, జిల్లా/మండలం మరియు రిపోర్టర్ ఫోన్ నంబర్ మాత్రమే పాఠకులకు కనిపిస్తాయి.',
    ),
    (
      title: '4. వార్తల 15-రోజుల ఆటో డిలీషన్ (Data Retention)',
      body:
          'మీరు పోస్ట్ చేసిన వార్తలు మరియు వాటి ఫోటోలు 15 రోజుల తర్వాత ఆటోమేటిక్‌గా పబ్లిక్ ఫీడ్ మరియు క్లౌడ్ స్టోరేజ్ నుండి తొలగించబడతాయి.',
    ),
    (
      title: '5. డేటా షేరింగ్ & చట్టపరమైన సహకారం (Legal Disclosure)',
      body:
          'మీ వ్యక్తిగత లేదా ఆధార్ వివరాలను మేము ఎవరికీ విక్రయించము లేదా మార్కెటింగ్ కోసం ఉపయోగించము. అయితే నకిలీ వార్తలు లేదా చట్టవిరుద్ధమైన కంటెంట్‌పై కోర్టు, పోలీసు లేదా ప్రభుత్వ దర్యాప్తు సంస్థలు (Law Enforcement) అధికారికంగా కోరినప్పుడు సంబంధిత రిపోర్టర్ KYC వివరాలను చట్టప్రకారం అందజేయడం జరుగుతుంది.',
    ),
    (
      title: '6. సెక్యూరిటీ & అకౌంట్ తొలగింపు హక్కు',
      body:
          'మీ లాగిన్ సెషన్ ఎన్‌క్రిప్టెడ్ టోకెన్ల ద్వారా రక్షించబడుతుంది. మీరు మీ అకౌంట్ మరియు వ్యక్తిగత వివరాలను తొలగించాలనుకుంటే అడ్మిన్ డెస్క్ ద్వారా అభ్యర్థన చేయవచ్చు.',
    ),
  ];

  @override
  Widget build(BuildContext context) {
    final p = EditorialPalette.of(context);
    final isTerms = type == LegalDocType.terms;
    final pageTitle = isTerms
        ? 'నిబంధనలు & షరతులు (Terms & Conditions)'
        : 'గోప్యతా విధానం (Privacy Policy)';
    final subtitle = isTerms
        ? 'NAVANIDHI LOCAL NEWS • REPORTER AGREEMENT'
        : 'NAVANIDHI LOCAL NEWS • KYC & DATA PRIVACY';
    final sections = isTerms ? _termsSections : _privacySections;

    return Scaffold(
      backgroundColor: p.surface,
      appBar: AppBar(
        backgroundColor: p.surface,
        foregroundColor: p.onSurface,
        elevation: 0,
        scrolledUnderElevation: 0,
        bottom: PreferredSize(
          preferredSize: const Size.fromHeight(1),
          child: Divider(height: 1, color: p.outlineVariant),
        ),
        title: Text(
          isTerms ? 'Terms & Conditions' : 'Privacy Policy',
          style: GoogleFonts.outfit(
            fontSize: 16,
            fontWeight: FontWeight.w700,
            color: p.onSurface,
          ),
        ),
      ),
      body: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 680),
          child: ListView(
            padding: const EdgeInsets.fromLTRB(16, 16, 16, 32),
            children: [
              Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: p.card,
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(
                    color: EditorialColors.breakingCrimson.withValues(alpha: 0.45),
                  ),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      subtitle,
                      style: GoogleFonts.jetBrainsMono(
                        fontSize: 11,
                        fontWeight: FontWeight.w600,
                        color: EditorialColors.breakingCrimson,
                      ),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      pageTitle,
                      style: GoogleFonts.notoSansTelugu(
                        fontSize: 19,
                        fontWeight: FontWeight.w700,
                        color: p.onSurface,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      'దయచేసి రిజిస్ట్రేషన్ ముందు ప్రతి పాయింట్‌ను పూర్తిగా చదవండి.',
                      style: GoogleFonts.notoSansTelugu(
                        fontSize: 12.5,
                        color: p.onSurfaceVariant,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 14),
              ...sections.map(
                (sec) => Container(
                  margin: const EdgeInsets.only(bottom: 12),
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    color: p.card,
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(color: p.outlineVariant),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        sec.title,
                        style: GoogleFonts.notoSansTelugu(
                          fontSize: 14.5,
                          fontWeight: FontWeight.w700,
                          color: p.accentGoldText,
                        ),
                      ),
                      const SizedBox(height: 8),
                      Text(
                        sec.body,
                        style: GoogleFonts.notoSansTelugu(
                          fontSize: 14,
                          height: 1.6,
                          color: p.onSurface,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 8),
              SizedBox(
                height: 48,
                child: ElevatedButton(
                  onPressed: () => Navigator.of(context).pop(),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: EditorialColors.breakingCrimson,
                    foregroundColor: Colors.white,
                    elevation: 0,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(8),
                    ),
                  ),
                  child: Text(
                    'పూర్తిగా చదివాను • వెనుకకు వెళ్ళండి',
                    style: GoogleFonts.notoSansTelugu(
                      fontSize: 14,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
