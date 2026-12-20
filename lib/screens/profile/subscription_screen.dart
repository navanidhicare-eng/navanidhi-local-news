import 'package:intl/intl.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../providers/auth_provider.dart';
import '../../providers/location_provider.dart';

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
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('ముందుగా లాగిన్ అవ్వండి')),
      );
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
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(e.toString().replaceFirst('Exception: ', ''))),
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
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(
              '${_isYearlySelected ? "Yearly" : "Monthly"} సబ్‌స్క్రిప్షన్ యాక్టివేట్ అయింది! ✓',
            ),
          ),
        );
      } else if (!silentIfPending) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(auth.errorMessage ?? 'సబ్‌స్క్రిప్షన్ విఫలమైంది'),
          ),
        );
      }
    } finally {
      if (mounted) setState(() => _paying = false);
    }
  }

  Widget _planCard({
    required String title,
    required String price,
    required String duration,
    required String badge,
    required bool selected,
    required VoidCallback onTap,
  }) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(14),
      child: Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: selected ? const Color(0xFF1E293B) : const Color(0xFF131D2E),
          borderRadius: BorderRadius.circular(14),
          border: Border.all(
            color: selected ? const Color(0xFFFACC15) : Colors.white24,
            width: selected ? 2 : 1,
          ),
        ),
        child: Row(
          children: [
            Icon(
              selected ? Icons.radio_button_checked : Icons.radio_button_off,
              color: selected ? const Color(0xFFFACC15) : Colors.white54,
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
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 17,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                      const SizedBox(width: 8),
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 8,
                          vertical: 2,
                        ),
                        decoration: BoxDecoration(
                          color: Colors.amber.shade700,
                          borderRadius: BorderRadius.circular(6),
                        ),
                        child: Text(
                          badge,
                          style: const TextStyle(
                            color: Colors.white,
                            fontSize: 10,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 4),
                  Text(
                    duration,
                    style: const TextStyle(color: Colors.white70, fontSize: 12),
                  ),
                ],
              ),
            ),
            Text(
              price,
              style: const TextStyle(
                color: Color(0xFFFACC15),
                fontSize: 20,
                fontWeight: FontWeight.w900,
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
    final loc = context.watch<LocationProvider>();
    final user = auth.userProfile;
    final hasActive = user?.hasActiveSubscription ?? false;
    final expiryText = user?.subscriptionExpiry != null
        ? DateFormat('dd MMM yyyy').format(user!.subscriptionExpiry!)
        : null;

    return Scaffold(
      backgroundColor: const Color(0xFF0E1726),
      appBar: AppBar(
        title: const Text('సబ్‌స్క్రిప్షన్ ప్లాన్స్'),
        backgroundColor: const Color(0xFF0B1220),
        foregroundColor: Colors.white,
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            if (hasActive && expiryText != null)
              Container(
                margin: const EdgeInsets.only(bottom: 16),
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: Colors.green.shade900.withValues(alpha: 0.45),
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: Colors.green.shade400),
                ),
                child: Row(
                  children: [
                    const Icon(Icons.verified, color: Colors.greenAccent),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Text(
                        'Active Plan — Valid until $expiryText',
                        style: const TextStyle(
                          color: Colors.white,
                          fontWeight: FontWeight.bold,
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
              style: const TextStyle(
                color: Colors.white,
                fontSize: 19,
                fontWeight: FontWeight.bold,
              ),
            ),
            const SizedBox(height: 6),
            Text(
              user?.isPosterMaker == true
                  ? '• Unlimited Custom Brand News Posters\n• Direct Gallery Download & Image Sharing\n• No Public Feed Publishing'
                  : '• Unlimited Telugu News Posters\n• Auto Reporter Profile Footer\n• Direct Public News Feed Publishing',
              style: const TextStyle(color: Colors.white70, height: 1.5),
            ),
            const SizedBox(height: 18),
            _planCard(
              title: 'Monthly Plan',
              price: '₹${user?.isPosterMaker == true ? loc.posterMonthlyPrice : loc.monthlyPrice}',
              duration: '30 రోజుల వ్యాలిడిటీ',
              badge: 'MONTHLY',
              selected: !_isYearlySelected,
              onTap: () => setState(() => _isYearlySelected = false),
            ),
            const SizedBox(height: 12),
            _planCard(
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
                backgroundColor: const Color(0xFFFACC15),
                foregroundColor: Colors.black87,
                padding: const EdgeInsets.symmetric(vertical: 15),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(12),
                ),
              ),
              child: Text(
                _isYearlySelected
                    ? 'Pay ₹${user?.isPosterMaker == true ? loc.posterYearlyPrice : loc.yearlyPrice} & Activate Yearly'
                    : 'Pay ₹${user?.isPosterMaker == true ? loc.posterMonthlyPrice : loc.monthlyPrice} & Activate Monthly',
                style: const TextStyle(
                  fontSize: 16,
                  fontWeight: FontWeight.bold,
                ),
              ),
            ),
            if (_pendingOrderId != null) ...[
              const SizedBox(height: 10),
              OutlinedButton(
                onPressed: _paying ? null : () => _verifyAndActivate(),
                style: OutlinedButton.styleFrom(
                  foregroundColor: const Color(0xFF4ADE80),
                  side: const BorderSide(color: Color(0xFF4ADE80)),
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
    );
  }
}
