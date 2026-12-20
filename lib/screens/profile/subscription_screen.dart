import 'package:google_fonts/google_fonts.dart';
import 'package:intl/intl.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../core/theme/editorial_theme.dart';
import '../../providers/auth_provider.dart';
import '../../providers/location_provider.dart';
import '../../widgets/app_feedback.dart';
import '../../widgets/frosted_app_bar.dart';

class SubscriptionScreen extends StatefulWidget {
  const SubscriptionScreen({super.key});

  @override
  State<SubscriptionScreen> createState() => _SubscriptionScreenState();
}

class _SubscriptionScreenState extends State<SubscriptionScreen>
    with WidgetsBindingObserver {
  bool _isYearlySelected = true;
  String? _pendingOrderId;
  bool _paying = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed &&
        _pendingOrderId != null &&
        !_paying) {
      _verifyAndActivate(silentIfPending: true);
    }
  }

  Future<void> _subscribe() async {
    final auth = context.read<AppAuthProvider>();
    final user = auth.userProfile;
    if (!auth.isAuthenticated || user == null) {
      AppFeedback.showWarning(context, 'ముందుగా లాగిన్ అవ్వండి');
      return;
    }

    setState(() => _paying = true);
    try {
      final order = await auth.createCashfreeOrder(
        accountType: user.accountType,
        paymentPlan: _isYearlySelected ? 'yearly' : 'monthly',
        customerName: user.name,
        customerEmail: '${user.uid}@navanidhi.local',
        customerPhone: user.phone,
      );
      final orderId = order['orderId'] as String?;
      final checkoutUrl = order['checkoutUrl'] as String?;
      if (orderId == null || checkoutUrl == null) {
        throw Exception('Invalid Cashfree order response');
      }
      setState(() => _pendingOrderId = orderId);
      await launchUrl(
        Uri.parse(checkoutUrl),
        mode: LaunchMode.externalApplication,
      );
    } catch (e) {
      if (!mounted) return;
      AppFeedback.showError(
        context,
        e.toString().replaceFirst('Exception: ', ''),
      );
    } finally {
      if (mounted) setState(() => _paying = false);
    }
  }

  Future<void> _verifyAndActivate({bool silentIfPending = false}) async {
    final orderId = _pendingOrderId;
    if (orderId == null) return;
    setState(() => _paying = true);
    try {
      final auth = context.read<AppAuthProvider>();
      final ok = await auth.verifyAndActivateSubscription(
        orderId: orderId,
        paymentPlan: _isYearlySelected ? 'yearly' : 'monthly',
      );
      if (!mounted) return;
      if (ok) {
        setState(() => _pendingOrderId = null);
        AppFeedback.showSuccess(
          context,
          '${_isYearlySelected ? "Yearly" : "Monthly"} సబ్‌స్క్రిప్షన్ యాక్టివేట్ అయింది!',
        );
      } else if (!silentIfPending) {
        AppFeedback.showError(
          context,
          auth.errorMessage ?? 'సబ్‌స్క్రిప్షన్ విఫలమైంది',
        );
      }
    } finally {
      if (mounted) setState(() => _paying = false);
    }
  }

  Widget _planCard({
    required EditorialPalette p,
    required String title,
    required String price,
    required String duration,
    required String badge,
    required bool selected,
    required VoidCallback onTap,
  }) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(16),
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 180),
        curve: Curves.easeOutCubic,
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: selected ? p.cardHigh : p.card,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(
            color: selected ? EditorialColors.pressGold : p.outlineVariant,
            width: selected ? 2 : 1,
          ),
        ),
        child: Row(
          children: [
            Icon(
              selected ? Icons.radio_button_checked : Icons.radio_button_off,
              color: selected ? EditorialColors.pressGold : p.onSurfaceVariant,
            ),
            const SizedBox(width: 14),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Text(
                        title,
                        style: GoogleFonts.outfit(
                          color: p.onSurface,
                          fontSize: 17,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      const SizedBox(width: 8),
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 8,
                          vertical: 2,
                        ),
                        decoration: BoxDecoration(
                          color: EditorialColors.pressGold,
                          borderRadius: BorderRadius.circular(6),
                        ),
                        child: Text(
                          badge,
                          style: GoogleFonts.plusJakartaSans(
                            color: Colors.white,
                            fontSize: 10,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 4),
                  Text(
                    duration,
                    style: GoogleFonts.notoSansTelugu(
                      color: p.onSurfaceVariant,
                      fontSize: 12,
                    ),
                  ),
                ],
              ),
            ),
            Text(
              price,
              style: GoogleFonts.jetBrainsMono(
                color: p.accentGoldText,
                fontSize: 20,
                fontWeight: FontWeight.w800,
              ),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final p = EditorialPalette.of(context);
    final auth = context.watch<AppAuthProvider>();
    final loc = context.watch<LocationProvider>();
    final user = auth.userProfile;
    final hasActive = user?.hasActiveSubscription ?? false;
    final expiryText = user?.subscriptionExpiry != null
        ? DateFormat('dd MMM yyyy').format(user!.subscriptionExpiry!)
        : null;

    return Scaffold(
      backgroundColor: p.surface,
      appBar: FrostedAppBar(
        title: Text(
          'సబ్‌స్క్రిప్షన్ ప్లాన్స్',
          style: GoogleFonts.notoSansTelugu(
            fontSize: 16,
            fontWeight: FontWeight.w700,
            color: p.onSurface,
          ),
        ),
      ),
      body: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 480),
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                if (hasActive && expiryText != null)
                  Container(
                    margin: const EdgeInsets.only(bottom: 16),
                    padding: const EdgeInsets.all(14),
                    decoration: BoxDecoration(
                      color: EditorialColors.whatsappEmeraldTint,
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(color: EditorialColors.whatsappEmerald),
                    ),
                    child: Row(
                      children: [
                        const Icon(
                          Icons.verified,
                          color: EditorialColors.whatsappEmerald,
                        ),
                        const SizedBox(width: 10),
                        Expanded(
                          child: Text(
                            'Active Plan — Valid until $expiryText',
                            style: GoogleFonts.plusJakartaSans(
                              color: const Color(0xFF14532D),
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                Text(
                  user?.isPosterMaker == true
                      ? 'పోస్టర్ మేకర్ ప్లాన్‌ను ఎంచుకోండి'
                      : 'రిపోర్టర్ ప్లాన్‌ను ఎంచుకోండి',
                  style: GoogleFonts.notoSansTelugu(
                    color: p.onSurface,
                    fontSize: 19,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                const SizedBox(height: 6),
                Text(
                  user?.isPosterMaker == true
                      ? '• Unlimited Custom Brand News Posters\n• Direct Gallery Download & Image Sharing\n• No Public Feed Publishing'
                      : '• Unlimited Telugu News Posters\n• Auto Reporter Profile Footer\n• Direct Public News Feed Publishing',
                  style: GoogleFonts.plusJakartaSans(
                    color: p.onSurfaceVariant,
                    height: 1.55,
                  ),
                ),
                const SizedBox(height: 18),
                _planCard(
                  p: p,
                  title: 'Monthly Plan',
                  price: '₹${user?.isPosterMaker == true ? loc.posterMonthlyPrice : loc.monthlyPrice}',
                  duration: '30 రోజుల వ్యాలిడిటీ',
                  badge: 'MONTHLY',
                  selected: !_isYearlySelected,
                  onTap: () => setState(() => _isYearlySelected = false),
                ),
                const SizedBox(height: 12),
                _planCard(
                  p: p,
                  title: 'Yearly Plan',
                  price: '₹${user?.isPosterMaker == true ? loc.posterYearlyPrice : loc.yearlyPrice}',
                  duration: '365 రోజుల వ్యాలిడిటీ (2 నెలలు ఆదా!)',
                  badge: 'BEST VALUE',
                  selected: _isYearlySelected,
                  onTap: () => setState(() => _isYearlySelected = true),
                ),
                const SizedBox(height: 24),
                ElevatedButton(
                  onPressed: (_paying || auth.isLoading) ? null : _subscribe,
                  style: ElevatedButton.styleFrom(
                    backgroundColor: EditorialColors.pressGold,
                    foregroundColor: Colors.white,
                    padding: const EdgeInsets.symmetric(vertical: 15),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(12),
                    ),
                  ),
                  child: Text(
                    _isYearlySelected
                        ? 'Pay ₹${user?.isPosterMaker == true ? loc.posterYearlyPrice : loc.yearlyPrice} & Activate Yearly'
                        : 'Pay ₹${user?.isPosterMaker == true ? loc.posterMonthlyPrice : loc.monthlyPrice} & Activate Monthly',
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 15,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ),
                if (_pendingOrderId != null) ...[
                  const SizedBox(height: 10),
                  OutlinedButton(
                    onPressed: _paying ? null : () => _verifyAndActivate(),
                    style: OutlinedButton.styleFrom(
                      foregroundColor: EditorialColors.whatsappEmerald,
                      side: const BorderSide(
                        color: EditorialColors.whatsappEmerald,
                      ),
                      padding: const EdgeInsets.symmetric(vertical: 13),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(12),
                      ),
                    ),
                    child: const Text(
                      'Verify & Activate Subscription',
                      style: TextStyle(fontWeight: FontWeight.bold),
                    ),
                  ),
                ],
              ],
            ),
          ),
        ),
      ),
    );
  }
}
