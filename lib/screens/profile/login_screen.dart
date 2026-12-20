import 'package:google_fonts/google_fonts.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../core/constants/app_constants.dart';
import '../../core/theme/editorial_theme.dart';
import '../../providers/auth_provider.dart';
import '../../providers/theme_provider.dart';
import '../../widgets/app_feedback.dart';
import 'registration_screen.dart';

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final _formKey = GlobalKey<FormState>();
  final _emailController = TextEditingController();
  final _passwordController = TextEditingController();
  bool _obscurePassword = true;
  String? _registrationBanner;
  bool _isPendingApprovalBanner = false;

  @override
  void dispose() {
    _emailController.dispose();
    _passwordController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    final auth = context.read<AppAuthProvider>();
    final ok = await auth.signIn(
      _emailController.text.trim(),
      _passwordController.text,
    );
    if (!mounted) return;
    if (!ok && auth.errorMessage != null) {
      AppFeedback.showError(context, auth.errorMessage!);
    }
  }

  @override
  Widget build(BuildContext context) {
    final p = EditorialPalette.of(context);
    final auth = context.watch<AppAuthProvider>();
    final themeProvider = context.watch<ThemeProvider>();
    final dateline = EditorialTheme.teluguDateline(DateTime.now());

    return Scaffold(
      backgroundColor: p.surface,
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 24),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 400),
              child: Column(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Align(
                    alignment: Alignment.centerRight,
                    child: IconButton(
                      tooltip: 'Toggle Light / Dark Mode',
                      onPressed: () => themeProvider.toggleLightDark(context),
                      icon: Icon(
                        p.isDark ? Icons.light_mode : Icons.dark_mode,
                        color: p.onSurfaceVariant,
                      ),
                    ),
                  ),
                  // Warm Newsprint Editorial Masthead
                  Column(
                    children: [
                      Container(
                        width: 96,
                        height: 96,
                        padding: const EdgeInsets.all(4),
                        decoration: BoxDecoration(
                          shape: BoxShape.circle,
                          color: p.card,
                          border: Border.all(
                            color: EditorialColors.pressGold,
                            width: 2,
                          ),
                        ),
                        child: ClipOval(
                          child: Image.asset(
                            'assets/images/app_logo.jpg',
                            fit: BoxFit.cover,
                          ),
                        ),
                      ),
                      const SizedBox(height: 12),
                      Text(
                        'నవనిధి లోకల్ న్యూస్',
                        textAlign: TextAlign.center,
                        style: GoogleFonts.notoSansTelugu(
                          fontSize: 24,
                          fontWeight: FontWeight.w700,
                          color: p.onSurface,
                          height: 1.35,
                        ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        'మీ మండల వార్త — మీ చేతిలో',
                        textAlign: TextAlign.center,
                        style: GoogleFonts.notoSansTelugu(
                          fontSize: 14,
                          fontWeight: FontWeight.w700,
                          color: EditorialColors.breakingCrimson,
                        ),
                      ),
                      const SizedBox(height: 12),
                      Container(
                        width: double.infinity,
                        padding: const EdgeInsets.symmetric(vertical: 6),
                        decoration: BoxDecoration(
                          border: Border(
                            top: BorderSide(
                              color: p.onSurface,
                              width: 2,
                            ),
                            bottom: BorderSide(
                              color: p.onSurface,
                              width: 1,
                            ),
                          ),
                        ),
                        child: Text(
                          '$dateline • REPORTER DESK',
                          textAlign: TextAlign.center,
                          style: GoogleFonts.notoSansTelugu(
                            fontSize: 12,
                            fontWeight: FontWeight.w700,
                            letterSpacing: 0.4,
                            color: p.onSurfaceVariant,
                          ),
                        ),
                      ),
                    ],
                  ),

                  const SizedBox(height: 24),

                  if (_registrationBanner != null) ...[
                    Container(
                      padding: const EdgeInsets.all(14),
                      decoration: BoxDecoration(
                        color: _isPendingApprovalBanner
                            ? EditorialColors.pressGold.withValues(alpha: 0.14)
                            : EditorialColors.whatsappEmerald
                                .withValues(alpha: 0.14),
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(
                          color: _isPendingApprovalBanner
                              ? EditorialColors.pressGold
                              : EditorialColors.whatsappEmerald,
                          width: 1.2,
                        ),
                      ),
                      child: Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Icon(
                            _isPendingApprovalBanner
                                ? Icons.hourglass_top_rounded
                                : Icons.check_circle_rounded,
                            color: _isPendingApprovalBanner
                                ? EditorialColors.pressGold
                                : EditorialColors.whatsappEmerald,
                            size: 22,
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Text(
                              _registrationBanner!,
                              style: GoogleFonts.notoSansTelugu(
                                fontSize: 13,
                                fontWeight: FontWeight.w600,
                                color: p.onSurface,
                                height: 1.4,
                              ),
                            ),
                          ),
                          InkWell(
                            onTap: () =>
                                setState(() => _registrationBanner = null),
                            child: Icon(
                              Icons.close,
                              size: 18,
                              color: p.onSurfaceVariant,
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 16),
                  ],

                  // Crisp 1px-Bordered Sign In Card
                  Container(
                    padding: const EdgeInsets.all(20),
                    decoration: BoxDecoration(
                      color: p.card,
                      borderRadius: BorderRadius.circular(16),
                      border: Border.all(
                        color: p.outlineVariant,
                        width: 1,
                      ),
                    ),
                    child: Form(
                      key: _formKey,
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          Text(
                            'Email',
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 14,
                              fontWeight: FontWeight.w600,
                              color: p.onSurface,
                            ),
                          ),
                          const SizedBox(height: 6),
                          TextFormField(
                            controller: _emailController,
                            keyboardType: TextInputType.emailAddress,
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 14,
                              color: p.onSurface,
                            ),
                            decoration: EditorialTheme.inputDecoration(
                              context: context,
                              hintText: 'reporter@navanidhinews.in',
                            ),
                            validator: (v) => (v == null || !v.contains('@'))
                                ? 'Valid email required'
                                : null,
                          ),
                          const SizedBox(height: 16),
                          Text(
                            'Password',
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 14,
                              fontWeight: FontWeight.w600,
                              color: p.onSurface,
                            ),
                          ),
                          const SizedBox(height: 6),
                          TextFormField(
                            controller: _passwordController,
                            obscureText: _obscurePassword,
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 14,
                              color: p.onSurface,
                            ),
                            decoration: EditorialTheme.inputDecoration(
                              context: context,
                              hintText: '••••••••',
                              suffixIcon: IconButton(
                                tooltip: 'Toggle password visibility',
                                onPressed: () {
                                  setState(() {
                                    _obscurePassword = !_obscurePassword;
                                  });
                                },
                                icon: Icon(
                                  _obscurePassword
                                      ? Icons.visibility_outlined
                                      : Icons.visibility_off_outlined,
                                  size: 20,
                                  color: p.onSurfaceVariant,
                                ),
                              ),
                            ),
                            validator: (v) => (v == null || v.length < 6)
                                ? 'Min 6 characters'
                                : null,
                          ),
                          const SizedBox(height: 20),
                          SizedBox(
                            height: 48,
                            child: ElevatedButton(
                              onPressed: auth.isLoading ? null : _submit,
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
                                      'Sign In',
                                      style: GoogleFonts.plusJakartaSans(
                                        fontSize: 14,
                                        fontWeight: FontWeight.w600,
                                      ),
                                    ),
                            ),
                          ),
                          const SizedBox(height: 16),
                          Divider(
                            height: 1,
                            color: p.outlineVariant,
                          ),
                          const SizedBox(height: 8),
                          Center(
                            child: TextButton(
                              onPressed: () async {
                                final result = await Navigator.of(context)
                                    .push<Map<String, dynamic>>(
                                  MaterialPageRoute<Map<String, dynamic>>(
                                    builder: (_) => const RegistrationScreen(),
                                  ),
                                );
                                if (!mounted || result == null) return;
                                final email =
                                    (result['email'] as String?)?.trim() ?? '';
                                final isPoster =
                                    result['accountType'] == 'poster_maker';
                                setState(() {
                                  if (email.isNotEmpty) {
                                    _emailController.text = email;
                                  }
                                  _passwordController.clear();
                                  _isPendingApprovalBanner = !isPoster;
                                  _registrationBanner = isPoster
                                      ? 'మీ రిజిస్ట్రేషన్ & పేమెంట్ పూర్తయింది! మీ అకౌంట్ యాక్టివ్ అయింది — దయచేసి Email & Password ఎంటర్ చేసి లాగిన్ అవ్వండి.'
                                      : 'మీ రిజిస్ట్రేషన్ & KYC పేమెంట్ పూర్తయింది. మీ ఖాతా Admin Approval కోసం వేచి ఉంది. అడ్మిన్ అప్రూవ్ చేసిన తర్వాత Email & Password తో లాగిన్ అవ్వండి.';
                                });
                              },
                              child: Text(
                                'కొత్త రిపోర్టర్ రిజిస్ట్రేషన్ →',
                                style: GoogleFonts.notoSansTelugu(
                                  fontSize: 14,
                                  fontWeight: FontWeight.w600,
                                  color: p.accentGoldText,
                                ),
                              ),
                            ),
                          ),
                          if (auth.isDemoMode) ...[
                            const SizedBox(height: 4),
                            OutlinedButton.icon(
                              onPressed: () =>
                                  auth.loginDemoAs(AppConstants.roleReporter),
                              style: OutlinedButton.styleFrom(
                                foregroundColor: p.onSurface,
                                side: BorderSide(
                                  color: p.outlineVariant,
                                ),
                              ),
                              icon: const Icon(Icons.person_outline, size: 18),
                              label: const Text('Demo Reporter Login'),
                            ),
                          ],
                        ],
                      ),
                    ),
                  ),

                  const SizedBox(height: 24),

                  // Editorial Footer
                  Text(
                    'NAVANIDHI PRESSROOM • VERIFIED REPORTERS ONLY',
                    textAlign: TextAlign.center,
                    style: GoogleFonts.jetBrainsMono(
                      fontSize: 11,
                      fontWeight: FontWeight.w500,
                      color: p.onSurfaceVariant,
                    ),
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
