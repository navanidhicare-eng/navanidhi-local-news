import 'package:flutter/foundation.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:image_picker/image_picker.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../core/theme/editorial_theme.dart';
import '../../core/utils/kyc_validator.dart';
import '../../providers/auth_provider.dart';
import '../../providers/location_provider.dart';
import 'legal_document_screen.dart';

class RegistrationScreen extends StatefulWidget {
  const RegistrationScreen({super.key});

  @override
  State<RegistrationScreen> createState() => _RegistrationScreenState();
}

class _RegistrationScreenState extends State<RegistrationScreen>
    with WidgetsBindingObserver {
  final _formKey = GlobalKey<FormState>();
  final _nameController = TextEditingController();
  final _designationController = TextEditingController(text: 'News Reporter');
  final _phoneController = TextEditingController();
  final _emailController = TextEditingController();
  final _passwordController = TextEditingController();
  final _confirmPasswordController = TextEditingController();
  final _customBrandController = TextEditingController();

  String? _selectedDistrict;
  String? _selectedMandal;
  String _accountType = 'reporter';
  String _paymentPlan = 'monthly';

  Uint8List? _livePhotoBytes;
  Uint8List? _aadharFrontBytes;
  Uint8List? _aadharBackBytes;
  String? _paymentOrderId;
  bool _paymentPaid = false;
  bool _paymentLoading = false;

  bool _acceptedTerms = false;
  bool _acceptedPrivacy = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) {
        context.read<LocationProvider>().refreshAvailableReporterLocations();
      }
    });
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed &&
        _paymentOrderId != null &&
        !_paymentPaid &&
        !_paymentLoading) {
      _autoVerifyWithRetry();
    }
  }

  Future<void> _autoVerifyWithRetry() async {
    for (var attempt = 0; attempt < 2; attempt++) {
      if (!mounted || _paymentPaid || _paymentOrderId == null) return;
      await _verifyCashfreePayment(silentIfPending: attempt == 0);
      if (_paymentPaid) return;
      await Future<void>.delayed(const Duration(milliseconds: 1500));
    }
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _nameController.dispose();
    _designationController.dispose();
    _phoneController.dispose();
    _emailController.dispose();
    _passwordController.dispose();
    _confirmPasswordController.dispose();
    _customBrandController.dispose();
    super.dispose();
  }

  Future<void> _pickImage({
    required ImageSource source,
    required ValueChanged<Uint8List> onPicked,
    bool cameraOnly = false,
    Future<KycValidationResult> Function(Uint8List)? validator,
  }) async {
    XFile? picked;
    try {
      picked = await ImagePicker().pickImage(
        source: source,
        preferredCameraDevice:
            source == ImageSource.camera ? CameraDevice.front : CameraDevice.rear,
        maxWidth: 1280,
        maxHeight: 1280,
        imageQuality: 85,
      );
    } catch (_) {
      if (cameraOnly && !kIsWeb) {
        if (!mounted) return;
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('లైవ్ సెల్ఫీ కోసం కెమెరా అనుమతి అవసరం.'),
          ),
        );
        return;
      }
      picked = await ImagePicker().pickImage(
        source: ImageSource.gallery,
        maxWidth: 1280,
        maxHeight: 1280,
        imageQuality: 85,
      );
    }

    if (picked == null) return;
    final bytes = await picked.readAsBytes();
    if (validator != null) {
      final result = await validator(bytes);
      if (!mounted) return;
      if (!result.valid) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(result.message)),
        );
        return;
      }
    }
    if (!mounted) return;
    setState(() => onPicked(bytes));
  }

  Future<void> _startCashfreePayment(String district, String mandal) async {
    if (district.isEmpty || mandal.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('దయచేసి జిల్లా మరియు మండలం ఎంచుకోండి'),
        ),
      );
      return;
    }
    if (_nameController.text.trim().isEmpty ||
        !_emailController.text.contains('@') ||
        _phoneController.text.trim().length < 10) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('పేమెంట్ చేయడానికి ముందు పేరు, ఫోన్ నంబర్ మరియు ఇమెయిల్ నమోదు చేయండి'),
        ),
      );
      return;
    }

    setState(() => _paymentLoading = true);
    try {
      final auth = context.read<AppAuthProvider>();
      final order = await auth.createCashfreeOrder(
        accountType: _accountType,
        paymentPlan: _paymentPlan,
        district: district,
        mandal: mandal,
        customerName: _nameController.text.trim(),
        customerEmail: _emailController.text.trim(),
        customerPhone: _phoneController.text.trim(),
      );
      final orderId = order['orderId'] as String?;
      final checkoutUrl = order['checkoutUrl'] as String?;
      if (orderId == null || checkoutUrl == null) {
        throw Exception('Invalid Cashfree order response');
      }
      setState(() {
        _paymentOrderId = orderId;
        _paymentPaid = false;
      });
      await launchUrl(
        Uri.parse(checkoutUrl),
        mode: LaunchMode.externalApplication,
      );
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(e.toString().replaceFirst('Exception: ', ''))),
      );
    } finally {
      if (mounted) setState(() => _paymentLoading = false);
    }
  }

  Future<void> _verifyCashfreePayment({bool silentIfPending = false}) async {
    final orderId = _paymentOrderId;
    if (orderId == null) return;
    setState(() => _paymentLoading = true);
    try {
      final auth = context.read<AppAuthProvider>();
      final status = await auth.checkCashfreeOrderStatus(orderId);
      final paid = status['paid'] == true;
      if (!mounted) return;
      setState(() => _paymentPaid = paid);
      if (paid || !silentIfPending) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(
              paid
                  ? 'Cashfree పేమెంట్ నిర్ధారించబడింది ✓'
                  : 'పేమెంట్ ఇంకా పూర్తి కాలేదు (${status['orderStatus'] ?? 'PENDING'}). దయచేసి పేమెంట్ పూర్తి చేసి మళ్ళీ ప్రయత్నించండి.',
            ),
          ),
        );
      }
    } catch (e) {
      if (!mounted || silentIfPending) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(e.toString().replaceFirst('Exception: ', ''))),
      );
    } finally {
      if (mounted) setState(() => _paymentLoading = false);
    }
  }

  Future<void> _register(String district, String mandal) async {
    if (!_formKey.currentState!.validate()) return;

    if (district.isEmpty || mandal.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('ప్రస్తుతం ఖాళీగా ఉన్న మండలం లేదు. దయచేసి వేరే మండలం లేదా Poster Maker ఎంచుకోండి.'),
        ),
      );
      return;
    }

    if (_accountType == 'reporter' &&
        (_livePhotoBytes == null ||
            _aadharFrontBytes == null ||
            _aadharBackBytes == null)) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text(
            'దయచేసి Live Photo మరియు ఆధార్ ఫ్రంట్ & బ్యాక్ అప్‌లోడ్ చేయండి',
          ),
        ),
      );
      return;
    }

    if (!_paymentPaid || _paymentOrderId == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text(
            'దయచేసి Cashfree ద్వారా ఆన్‌లైన్ పేమెంట్ పూర్తి చేసి Verify చేయండి',
          ),
        ),
      );
      return;
    }

    if (!_acceptedTerms || !_acceptedPrivacy) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text(
            'దయచేసి Terms & Conditions మరియు Privacy Policy చెక్ బాక్సులు టిక్ చేయండి',
          ),
        ),
      );
      return;
    }

    final auth = context.read<AppAuthProvider>();
    final ok = await auth.register(
      email: _emailController.text.trim(),
      password: _passwordController.text,
      name: _nameController.text.trim(),
      designation: _designationController.text.trim().isEmpty
          ? (_accountType == 'poster_maker' ? 'Poster Maker' : 'News Reporter')
          : _designationController.text.trim(),
      phone: _phoneController.text.trim(),
      district: district,
      mandal: mandal,
      livePhotoBytes: _accountType == 'reporter' ? _livePhotoBytes : null,
      aadharFrontBytes: _accountType == 'reporter' ? _aadharFrontBytes : null,
      aadharBackBytes: _accountType == 'reporter' ? _aadharBackBytes : null,
      paymentOrderId: _paymentOrderId,
      paymentPlan: _paymentPlan,
      accountType: _accountType,
      customBrandName: _accountType == 'poster_maker'
          ? _customBrandController.text.trim()
          : '',
    );

    if (!mounted) return;
    if (ok) {
      Navigator.of(context).pop();
    } else if (auth.errorMessage != null) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(auth.errorMessage!)),
      );
    }
  }

  void _openLegalPage(LegalDocType type) {
    Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => LegalDocumentScreen(type: type),
      ),
    );
  }

  Widget _fieldLabel(String text) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 4),
      child: Text(
        text,
        style: GoogleFonts.plusJakartaSans(
          fontSize: 12,
          fontWeight: FontWeight.w700,
          color: EditorialColors.lightOnSurfaceVariant,
        ),
      ),
    );
  }

  Widget _sectionCard({
    required String title,
    required List<Widget> children,
  }) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: EditorialColors.lightCard,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(
          color: EditorialColors.lightOutlineVariant,
          width: 1,
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(
            title,
            style: GoogleFonts.outfit(
              fontSize: 16,
              fontWeight: FontWeight.w700,
              color: EditorialColors.breakingCrimson,
            ),
          ),
          const SizedBox(height: 8),
          const Divider(height: 1, color: EditorialColors.lightOutlineVariant),
          const SizedBox(height: 12),
          ...children,
        ],
      ),
    );
  }

  Widget _kycCard({
    required String label,
    required IconData icon,
    required Uint8List? bytes,
    required VoidCallback onTap,
    bool circularPreview = false,
  }) {
    final hasFile = bytes != null;
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(10),
      child: Container(
        height: 102,
        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 10),
        decoration: BoxDecoration(
          color: hasFile
              ? EditorialColors.lightSurfaceLow
              : EditorialColors.lightSurface,
          borderRadius: BorderRadius.circular(10),
          border: Border.all(
            color: hasFile
                ? EditorialColors.whatsappEmerald
                : EditorialColors.lightOutline,
            width: hasFile ? 1.5 : 1,
          ),
        ),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            if (hasFile)
              circularPreview
                  ? Container(
                      width: 40,
                      height: 40,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        border: Border.all(
                          color: EditorialColors.whatsappEmerald,
                          width: 1.5,
                        ),
                      ),
                      child: ClipOval(
                        child: Image.memory(bytes, fit: BoxFit.cover),
                      ),
                    )
                  : ClipRRect(
                      borderRadius: BorderRadius.circular(6),
                      child: Image.memory(
                        bytes,
                        width: 48,
                        height: 36,
                        fit: BoxFit.cover,
                      ),
                    )
            else
              Icon(
                icon,
                size: 26,
                color: EditorialColors.lightOnSurfaceVariant,
              ),
            const SizedBox(height: 8),
            Text(
              label,
              textAlign: TextAlign.center,
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
              style: GoogleFonts.plusJakartaSans(
                fontSize: 11.5,
                fontWeight: FontWeight.w700,
                color: EditorialColors.lightOnSurface,
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _planOption({
    required String value,
    required String title,
    required String price,
    String? badge,
  }) {
    final selected = _paymentPlan == value;
    return InkWell(
      onTap: () => setState(() => _paymentPlan = value),
      borderRadius: BorderRadius.circular(10),
      child: Container(
        constraints: const BoxConstraints(minHeight: 62),
        padding: const EdgeInsets.all(10),
        decoration: BoxDecoration(
          color: selected
              ? EditorialColors.lightSurfaceLow
              : EditorialColors.lightSurface,
          borderRadius: BorderRadius.circular(10),
          border: Border.all(
            color: selected
                ? EditorialColors.pressGold
                : EditorialColors.lightOutlineVariant,
            width: selected ? 2 : 1,
          ),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            if (badge != null) ...[
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                decoration: BoxDecoration(
                  color: EditorialColors.pressGold,
                  borderRadius: BorderRadius.circular(4),
                ),
                child: Text(
                  badge,
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 10,
                    fontWeight: FontWeight.w700,
                    color: Colors.white,
                  ),
                ),
              ),
              const SizedBox(height: 4),
            ] else
              Text(
                title,
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 12,
                  fontWeight: FontWeight.w700,
                  color: EditorialColors.lightOnSurfaceVariant,
                ),
              ),
            Text(
              badge != null ? '$title $price' : price,
              style: GoogleFonts.jetBrainsMono(
                fontSize: 15,
                fontWeight: FontWeight.w700,
                color: EditorialColors.lightOnSurface,
              ),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AppAuthProvider>();
    final locationProvider = context.watch<LocationProvider>();

    final districts = _accountType == 'reporter'
        ? locationProvider.availableReporterDistricts
        : locationProvider.districts;
    final activeDistrict = districts.isEmpty
        ? ''
        : ((_selectedDistrict != null && districts.contains(_selectedDistrict))
            ? _selectedDistrict!
            : districts.first);

    final mandals = activeDistrict.isEmpty
        ? <String>[]
        : (_accountType == 'reporter'
            ? locationProvider.availableReporterMandalsForDistrict(activeDistrict)
            : locationProvider.mandalsForDistrict(activeDistrict));
    final activeMandal = mandals.isEmpty
        ? ''
        : ((_selectedMandal != null && mandals.contains(_selectedMandal))
            ? _selectedMandal!
            : mandals.first);

    return Scaffold(
      backgroundColor: EditorialColors.lightSurface,
      appBar: AppBar(
        backgroundColor: EditorialColors.lightSurface,
        foregroundColor: EditorialColors.lightOnSurface,
        elevation: 0,
        scrolledUnderElevation: 0,
        bottom: const PreferredSize(
          preferredSize: Size.fromHeight(1),
          child: Divider(
            height: 1,
            color: EditorialColors.lightOutlineVariant,
          ),
        ),
        leading: Padding(
          padding: const EdgeInsets.all(8),
          child: InkWell(
            onTap: () => Navigator.of(context).pop(),
            borderRadius: BorderRadius.circular(20),
            child: Container(
              decoration: BoxDecoration(
                color: EditorialColors.lightCard,
                shape: BoxShape.circle,
                border: Border.all(
                  color: EditorialColors.lightOutlineVariant,
                ),
              ),
              child: const Icon(Icons.arrow_back, size: 20),
            ),
          ),
        ),
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'కొత్త రిపోర్టర్ రిజిస్ట్రేషన్',
              style: GoogleFonts.notoSansTelugu(
                fontSize: 16,
                fontWeight: FontWeight.w700,
                color: EditorialColors.lightOnSurface,
              ),
            ),
            Text(
              '3-Step Identity, KYC & Plan',
              style: GoogleFonts.plusJakartaSans(
                fontSize: 12,
                fontWeight: FontWeight.w600,
                color: EditorialColors.lightOnSurfaceVariant,
              ),
            ),
          ],
        ),
      ),
      body: Center(
        child: SingleChildScrollView(
          padding: const EdgeInsets.fromLTRB(16, 16, 16, 32),
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 440),
            child: Form(
              key: _formKey,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  // Section 1: Reporter Identity
                  _sectionCard(
                    title: '1. Reporter Identity',
                    children: [
                      _fieldLabel('Full Name (పేరు)'),
                      TextFormField(
                        controller: _nameController,
                        style: GoogleFonts.notoSansTelugu(
                          fontSize: 14,
                          color: EditorialColors.lightOnSurface,
                        ),
                        decoration: EditorialTheme.inputDecoration(
                          hintText: 'రమేష్ కుమార్',
                        ),
                        validator: (v) => (v == null || v.trim().isEmpty)
                            ? 'Name required'
                            : null,
                      ),
                      const SizedBox(height: 12),
                      Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                _fieldLabel('Designation'),
                                TextFormField(
                                  controller: _designationController,
                                  style: GoogleFonts.notoSansTelugu(
                                    fontSize: 14,
                                    color: EditorialColors.lightOnSurface,
                                  ),
                                  decoration: EditorialTheme.inputDecoration(
                                    hintText: 'మండల రిపోర్టర్',
                                  ),
                                ),
                              ],
                            ),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                _fieldLabel('Phone'),
                                TextFormField(
                                  controller: _phoneController,
                                  keyboardType: TextInputType.phone,
                                  style: GoogleFonts.jetBrainsMono(
                                    fontSize: 13,
                                    color: EditorialColors.lightOnSurface,
                                  ),
                                  decoration: EditorialTheme.inputDecoration(
                                    hintText: '9848032145',
                                  ),
                                  validator: (v) =>
                                      (v == null || v.trim().length < 10)
                                          ? 'Valid phone'
                                          : null,
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 12),
                      Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                _fieldLabel('District (జిల్లా)'),
                                DropdownButtonFormField<String>(
                                  initialValue:
                                      activeDistrict.isEmpty ? null : activeDistrict,
                                  isExpanded: true,
                                  decoration: EditorialTheme.inputDecoration(),
                                  style: GoogleFonts.notoSansTelugu(
                                    fontSize: 13.5,
                                    color: EditorialColors.lightOnSurface,
                                  ),
                                  items: districts
                                      .map(
                                        (d) => DropdownMenuItem(
                                          value: d,
                                          child: Text(
                                            d,
                                            overflow: TextOverflow.ellipsis,
                                          ),
                                        ),
                                      )
                                      .toList(),
                                  onChanged: (val) {
                                    if (val != null) {
                                      setState(() {
                                        _selectedDistrict = val;
                                        _selectedMandal = null;
                                      });
                                    }
                                  },
                                ),
                              ],
                            ),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                _fieldLabel('Mandal (మండలం)'),
                                DropdownButtonFormField<String>(
                                  initialValue:
                                      activeMandal.isEmpty ? null : activeMandal,
                                  isExpanded: true,
                                  decoration: EditorialTheme.inputDecoration(),
                                  style: GoogleFonts.notoSansTelugu(
                                    fontSize: 13.5,
                                    color: EditorialColors.lightOnSurface,
                                  ),
                                  items: mandals
                                      .map(
                                        (m) => DropdownMenuItem(
                                          value: m,
                                          child: Text(
                                            m,
                                            overflow: TextOverflow.ellipsis,
                                          ),
                                        ),
                                      )
                                      .toList(),
                                  onChanged: (val) {
                                    if (val != null) {
                                      setState(() => _selectedMandal = val);
                                    }
                                  },
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 12),
                      _fieldLabel('Email'),
                      TextFormField(
                        controller: _emailController,
                        keyboardType: TextInputType.emailAddress,
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 14,
                          color: EditorialColors.lightOnSurface,
                        ),
                        decoration: EditorialTheme.inputDecoration(
                          hintText: 'reporter@navanidhinews.in',
                        ),
                        validator: (v) => (v == null || !v.contains('@'))
                            ? 'Valid email required'
                            : null,
                      ),
                      const SizedBox(height: 12),
                      Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                _fieldLabel('Password'),
                                TextFormField(
                                  controller: _passwordController,
                                  obscureText: true,
                                  style: GoogleFonts.plusJakartaSans(
                                    fontSize: 14,
                                    color: EditorialColors.lightOnSurface,
                                  ),
                                  decoration: EditorialTheme.inputDecoration(
                                    hintText: '••••••••',
                                  ),
                                  validator: (v) => (v == null || v.length < 6)
                                      ? 'Min 6 chars'
                                      : null,
                                ),
                              ],
                            ),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                _fieldLabel('Confirm Password'),
                                TextFormField(
                                  controller: _confirmPasswordController,
                                  obscureText: true,
                                  style: GoogleFonts.plusJakartaSans(
                                    fontSize: 14,
                                    color: EditorialColors.lightOnSurface,
                                  ),
                                  decoration: EditorialTheme.inputDecoration(
                                    hintText: '••••••••',
                                  ),
                                  validator: (v) {
                                    if (v != _passwordController.text) {
                                      return 'Mismatch';
                                    }
                                    return null;
                                  },
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),

                  if (_accountType == 'reporter') ...[
                    const SizedBox(height: 18),

                    // Section 2: KYC Verification (Public Reporter only)
                    _sectionCard(
                      title: '2. KYC Verification',
                      children: [
                        Row(
                          children: [
                            Expanded(
                              child: _kycCard(
                                label: 'Live Selfie',
                                icon: Icons.camera_alt_outlined,
                                bytes: _livePhotoBytes,
                                circularPreview: true,
                                onTap: () => _pickImage(
                                  source: ImageSource.camera,
                                  cameraOnly: true,
                                  validator: KycValidator.validateLiveSelfie,
                                  onPicked: (b) => _livePhotoBytes = b,
                                ),
                              ),
                            ),
                            const SizedBox(width: 10),
                            Expanded(
                              child: _kycCard(
                                label: 'Aadhaar Front',
                                icon: Icons.badge_outlined,
                                bytes: _aadharFrontBytes,
                                onTap: () => _pickImage(
                                  source: ImageSource.gallery,
                                  validator: (b) =>
                                      KycValidator.validateAadhaarFront(
                                    b,
                                    enteredName: _nameController.text.trim(),
                                  ),
                                  onPicked: (b) => _aadharFrontBytes = b,
                                ),
                              ),
                            ),
                            const SizedBox(width: 10),
                            Expanded(
                              child: _kycCard(
                                label: 'Aadhaar Back',
                                icon: Icons.flip_to_back_outlined,
                                bytes: _aadharBackBytes,
                                onTap: () => _pickImage(
                                  source: ImageSource.gallery,
                                  validator: KycValidator.validateAadhaarBack,
                                  onPicked: (b) => _aadharBackBytes = b,
                                ),
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ],

                  const SizedBox(height: 18),

                  // Section 3: Account Type, Plan & Payment
                  _sectionCard(
                    title: _accountType == 'poster_maker'
                        ? '2. Account Type, Plan & Cashfree Payment'
                        : '3. Account Type, Plan & Cashfree Payment',
                    children: [
                      _fieldLabel('Account Type (అకౌంట్ రకం)'),
                      Row(
                        children: [
                          Expanded(
                            child: InkWell(
                              onTap: () =>
                                  setState(() => _accountType = 'reporter'),
                              borderRadius: BorderRadius.circular(10),
                              child: Container(
                                padding: const EdgeInsets.all(10),
                                decoration: BoxDecoration(
                                  color: _accountType == 'reporter'
                                      ? EditorialColors.lightSurfaceLow
                                      : EditorialColors.lightSurface,
                                  borderRadius: BorderRadius.circular(10),
                                  border: Border.all(
                                    color: _accountType == 'reporter'
                                        ? EditorialColors.breakingCrimson
                                        : EditorialColors.lightOutlineVariant,
                                    width: _accountType == 'reporter' ? 2 : 1,
                                  ),
                                ),
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      'Public Reporter',
                                      style: GoogleFonts.plusJakartaSans(
                                        fontSize: 12.5,
                                        fontWeight: FontWeight.w700,
                                        color: EditorialColors.lightOnSurface,
                                      ),
                                    ),
                                    Text(
                                      'పబ్లిక్ ఫీడ్‌లో పోస్ట్',
                                      style: GoogleFonts.notoSansTelugu(
                                        fontSize: 11,
                                        color: EditorialColors
                                            .lightOnSurfaceVariant,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            ),
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: InkWell(
                              onTap: () =>
                                  setState(() => _accountType = 'poster_maker'),
                              borderRadius: BorderRadius.circular(10),
                              child: Container(
                                padding: const EdgeInsets.all(10),
                                decoration: BoxDecoration(
                                  color: _accountType == 'poster_maker'
                                      ? EditorialColors.lightSurfaceLow
                                      : EditorialColors.lightSurface,
                                  borderRadius: BorderRadius.circular(10),
                                  border: Border.all(
                                    color: _accountType == 'poster_maker'
                                        ? EditorialColors.pressGold
                                        : EditorialColors.lightOutlineVariant,
                                    width:
                                        _accountType == 'poster_maker' ? 2 : 1,
                                  ),
                                ),
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      'Poster Maker',
                                      style: GoogleFonts.plusJakartaSans(
                                        fontSize: 12.5,
                                        fontWeight: FontWeight.w700,
                                        color: EditorialColors.lightOnSurface,
                                      ),
                                    ),
                                    Text(
                                      'సొంత పేరు & షేర్ లింక్',
                                      style: GoogleFonts.notoSansTelugu(
                                        fontSize: 11,
                                        color: EditorialColors
                                            .lightOnSurfaceVariant,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            ),
                          ),
                        ],
                      ),
                      if (_accountType == 'poster_maker') ...[
                        const SizedBox(height: 10),
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 10,
                            vertical: 8,
                          ),
                          decoration: BoxDecoration(
                            color: EditorialColors.whatsappEmeraldTint,
                            borderRadius: BorderRadius.circular(8),
                          ),
                          child: Row(
                            children: [
                              const Icon(
                                Icons.verified_outlined,
                                size: 16,
                                color: EditorialColors.whatsappEmerald,
                              ),
                              const SizedBox(width: 8),
                              Expanded(
                                child: Text(
                                  'అడ్మిన్ అప్రూవల్ అవసరం లేదు — పేమెంట్ తర్వాత వెంటనే యాక్టివేట్ అవుతుంది',
                                  style: GoogleFonts.notoSansTelugu(
                                    fontSize: 11.5,
                                    fontWeight: FontWeight.w600,
                                    color: EditorialColors.whatsappEmerald,
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(height: 12),
                        _fieldLabel('సొంత న్యూస్ / ఛానల్ పేరు (Custom Brand Name)'),
                        TextFormField(
                          controller: _customBrandController,
                          style: GoogleFonts.notoSansTelugu(
                            fontSize: 14,
                            color: EditorialColors.lightOnSurface,
                          ),
                          decoration: EditorialTheme.inputDecoration(
                            hintText: 'ఉదా: శ్రీనిధి న్యూస్',
                          ),
                          validator: (v) {
                            if (_accountType == 'poster_maker' &&
                                (v == null || v.trim().isEmpty)) {
                              return 'మీ సొంత న్యూస్ పేరు రాయండి';
                            }
                            return null;
                          },
                        ),
                      ],
                      const SizedBox(height: 14),
                      Row(
                        children: [
                          Expanded(
                            child: _planOption(
                              value: 'monthly',
                              title: 'Monthly',
                              price:
                                  '₹${_accountType == 'poster_maker' ? locationProvider.posterMonthlyPrice : locationProvider.monthlyPrice}',
                            ),
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: _planOption(
                              value: 'yearly',
                              title: 'Yearly',
                              price:
                                  '₹${_accountType == 'poster_maker' ? locationProvider.posterYearlyPrice : locationProvider.yearlyPrice}',
                              badge: 'Best Value',
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 14),
                      if (_paymentPaid)
                        Container(
                          constraints: const BoxConstraints(minHeight: 54),
                          padding: const EdgeInsets.symmetric(
                            horizontal: 14,
                            vertical: 12,
                          ),
                          decoration: BoxDecoration(
                            color: EditorialColors.whatsappEmeraldTint,
                            borderRadius: BorderRadius.circular(10),
                            border: Border.all(
                              color: EditorialColors.whatsappEmerald,
                              width: 1.5,
                            ),
                          ),
                          child: Row(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              const Icon(
                                Icons.check_circle,
                                color: EditorialColors.whatsappEmerald,
                                size: 22,
                              ),
                              const SizedBox(width: 8),
                              Expanded(
                                child: Text(
                                  'Cashfree Payment Verified ✓ (${_paymentOrderId ?? ''})',
                                  style: GoogleFonts.plusJakartaSans(
                                    fontSize: 13,
                                    fontWeight: FontWeight.w700,
                                    color: EditorialColors.whatsappEmerald,
                                  ),
                                  overflow: TextOverflow.ellipsis,
                                ),
                              ),
                            ],
                          ),
                        )
                      else
                        Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            ElevatedButton.icon(
                              onPressed: _paymentLoading
                                  ? null
                                  : () => _startCashfreePayment(
                                        activeDistrict,
                                        activeMandal,
                                      ),
                              style: ElevatedButton.styleFrom(
                                backgroundColor: EditorialColors.pressGold,
                                foregroundColor: Colors.white,
                                minimumSize: const Size.fromHeight(50),
                                shape: RoundedRectangleBorder(
                                  borderRadius: BorderRadius.circular(10),
                                ),
                              ),
                              icon: _paymentLoading
                                  ? const SizedBox(
                                      width: 18,
                                      height: 18,
                                      child: CircularProgressIndicator(
                                        strokeWidth: 2,
                                        color: Colors.white,
                                      ),
                                    )
                                  : const Icon(Icons.payment_outlined),
                              label: Text(
                                'Pay ₹${_accountType == 'poster_maker' ? (_paymentPlan == 'yearly' ? locationProvider.posterYearlyPrice : locationProvider.posterMonthlyPrice) : (_paymentPlan == 'yearly' ? locationProvider.yearlyPrice : locationProvider.monthlyPrice)} via Cashfree',
                                style: GoogleFonts.plusJakartaSans(
                                  fontSize: 14,
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                            ),
                            if (_paymentOrderId != null) ...[
                              const SizedBox(height: 8),
                              OutlinedButton.icon(
                                onPressed: _paymentLoading
                                    ? null
                                    : _verifyCashfreePayment,
                                style: OutlinedButton.styleFrom(
                                  foregroundColor:
                                      EditorialColors.whatsappEmerald,
                                  side: const BorderSide(
                                    color: EditorialColors.whatsappEmerald,
                                  ),
                                  minimumSize: const Size.fromHeight(44),
                                  shape: RoundedRectangleBorder(
                                    borderRadius: BorderRadius.circular(10),
                                  ),
                                ),
                                icon: const Icon(Icons.verified_outlined),
                                label: Text(
                                  'Verify Payment Status',
                                  style: GoogleFonts.plusJakartaSans(
                                    fontSize: 13.5,
                                    fontWeight: FontWeight.w700,
                                  ),
                                ),
                              ),
                            ],
                          ],
                        ),
                      const SizedBox(height: 10),
                      Material(
                        color: Colors.transparent,
                        child: Column(
                          children: [
                            CheckboxListTile(
                        contentPadding: EdgeInsets.zero,
                        controlAffinity: ListTileControlAffinity.leading,
                        activeColor: EditorialColors.breakingCrimson,
                        value: _acceptedTerms,
                        onChanged: (v) =>
                            setState(() => _acceptedTerms = v ?? false),
                        title: GestureDetector(
                          onTap: () => _openLegalPage(LegalDocType.terms),
                          child: Text.rich(
                            TextSpan(
                              text: 'I accept ',
                              style: GoogleFonts.plusJakartaSans(
                                fontSize: 13.5,
                                color: EditorialColors.lightOnSurface,
                              ),
                              children: [
                                TextSpan(
                                  text: 'Terms & Conditions',
                                  style: GoogleFonts.plusJakartaSans(
                                    color: EditorialColors.breakingCrimson,
                                    decoration: TextDecoration.underline,
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                      ),
                      CheckboxListTile(
                        contentPadding: EdgeInsets.zero,
                        controlAffinity: ListTileControlAffinity.leading,
                        activeColor: EditorialColors.breakingCrimson,
                        value: _acceptedPrivacy,
                        onChanged: (v) =>
                            setState(() => _acceptedPrivacy = v ?? false),
                        title: GestureDetector(
                          onTap: () => _openLegalPage(LegalDocType.privacy),
                          child: Text.rich(
                            TextSpan(
                              text: 'I accept ',
                              style: GoogleFonts.plusJakartaSans(
                                fontSize: 13.5,
                                color: EditorialColors.lightOnSurface,
                              ),
                              children: [
                                TextSpan(
                                  text: 'Privacy Policy',
                                  style: GoogleFonts.plusJakartaSans(
                                    color: EditorialColors.breakingCrimson,
                                    decoration: TextDecoration.underline,
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                      ),
                          ],
                        ),
                      ),
                      const SizedBox(height: 12),
                      SizedBox(
                        height: 48,
                        child: ElevatedButton(
                          onPressed: auth.isLoading
                              ? null
                              : () => _register(activeDistrict, activeMandal),
                          style: ElevatedButton.styleFrom(
                            backgroundColor: EditorialColors.breakingCrimson,
                            foregroundColor: Colors.white,
                            elevation: 0,
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(8),
                            ),
                          ),
                          child: auth.isLoading
                              ? const SizedBox(
                                  height: 20,
                                  width: 20,
                                  child: CircularProgressIndicator(
                                    strokeWidth: 2,
                                    color: Colors.white,
                                  ),
                                )
                              : Text(
                                  'Submit Registration & KYC',
                                  style: GoogleFonts.plusJakartaSans(
                                    fontSize: 14,
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
