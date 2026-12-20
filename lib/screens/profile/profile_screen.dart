import 'package:google_fonts/google_fonts.dart';
import 'package:intl/intl.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../core/theme/editorial_theme.dart';
import '../../providers/auth_provider.dart';
import '../../providers/location_provider.dart';
import '../../widgets/smart_network_image.dart';
import 'login_screen.dart';
import 'subscription_screen.dart';

class ProfileScreen extends StatelessWidget {
  const ProfileScreen({super.key});

  Widget _detailRow(EditorialPalette p, String label, String value, {bool mono = false}) {
    return Container(
      margin: const EdgeInsets.only(bottom: 8),
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 13),
      decoration: BoxDecoration(
        color: p.card,
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: p.outlineVariant),
      ),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(
            label,
            style: GoogleFonts.plusJakartaSans(
              fontSize: 13.5,
              color: p.onSurfaceVariant,
            ),
          ),
          const SizedBox(width: 12),
          Flexible(
            child: Text(
              value.isEmpty ? '-' : value,
              overflow: TextOverflow.ellipsis,
              style: mono
                  ? GoogleFonts.jetBrainsMono(
                      fontSize: 13,
                      fontWeight: FontWeight.w600,
                      color: p.onSurface,
                    )
                  : GoogleFonts.notoSansTelugu(
                      fontSize: 14,
                      fontWeight: FontWeight.w600,
                      color: p.onSurface,
                    ),
            ),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final p = EditorialPalette.of(context);
    final auth = context.watch<AppAuthProvider>();
    final loc = context.watch<LocationProvider>();

    if (!auth.isAuthenticated) {
      return const LoginScreen();
    }

    final user = auth.userProfile;
    if (user == null) {
      return const Scaffold(
        body: Center(child: CircularProgressIndicator()),
      );
    }

    final subExpiry = user.subscriptionExpiry != null
        ? DateFormat('dd MMM yyyy').format(user.subscriptionExpiry!)
        : null;
    final isApproved = user.isApproved;
    final isRejected = user.approvalStatus == 'rejected';
    final planLabel = user.paymentPlan == 'yearly'
        ? 'Yearly Pro Plan (₹${user.isPosterMaker ? loc.posterYearlyPrice : loc.yearlyPrice})'
        : 'Monthly Plan (₹${user.isPosterMaker ? loc.posterMonthlyPrice : loc.monthlyPrice})';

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
          'Reporter Profile',
          style: GoogleFonts.outfit(
            fontSize: 16,
            fontWeight: FontWeight.w700,
            color: p.onSurface,
          ),
        ),
        actions: [
          Padding(
            padding: const EdgeInsets.only(right: 12),
            child: OutlinedButton.icon(
              onPressed: auth.signOut,
              style: OutlinedButton.styleFrom(
                foregroundColor: p.onSurface,
                backgroundColor: p.card,
                side: BorderSide(color: p.outlineVariant),
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(20),
                ),
              ),
              icon: const Icon(Icons.logout, size: 17),
              label: Text(
                'Sign Out',
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 12,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ),
          ),
        ],
      ),
      body: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 460),
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                // Read-Only Verified Identity Card
                Container(
                  padding: const EdgeInsets.all(18),
                  decoration: BoxDecoration(
                    color: p.card,
                    borderRadius: BorderRadius.circular(14),
                    border: Border.all(color: p.outlineVariant),
                  ),
                  child: Column(
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Text(
                            'నవనిధి లోకల్ న్యూస్',
                            style: GoogleFonts.notoSansTelugu(
                              fontSize: 12,
                              fontWeight: FontWeight.w700,
                              color: p.accentGoldText,
                            ),
                          ),
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 10,
                              vertical: 4,
                            ),
                            decoration: BoxDecoration(
                              color: isApproved
                                  ? EditorialColors.whatsappEmeraldTint
                                  : (isRejected
                                      ? EditorialColors.breakingCrimsonTint
                                      : EditorialColors.pressGoldTint),
                              borderRadius: BorderRadius.circular(20),
                            ),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Icon(
                                  isApproved
                                      ? Icons.verified
                                      : (isRejected
                                          ? Icons.cancel
                                          : Icons.hourglass_top),
                                  size: 14,
                                  color: isApproved
                                      ? EditorialColors.whatsappEmerald
                                      : (isRejected
                                          ? EditorialColors.breakingCrimson
                                          : EditorialColors.onPressGoldTint),
                                ),
                                const SizedBox(width: 4),
                                Text(
                                  isApproved
                                      ? 'Approved'
                                      : (isRejected
                                          ? 'Rejected'
                                          : 'Pending Review'),
                                  style: GoogleFonts.plusJakartaSans(
                                    fontSize: 11.5,
                                    fontWeight: FontWeight.w700,
                                    color: isApproved
                                        ? const Color(0xFF14532D)
                                        : (isRejected
                                            ? EditorialColors
                                                .onBreakingCrimsonTint
                                            : EditorialColors.onPressGoldTint),
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 10),
                      Divider(height: 1, color: p.outlineVariant),
                      const SizedBox(height: 16),
                      Container(
                        width: 92,
                        height: 92,
                        padding: const EdgeInsets.all(3),
                        decoration: BoxDecoration(
                          shape: BoxShape.circle,
                          border: Border.all(
                            color: p.accentGoldText,
                            width: 2,
                          ),
                        ),
                        child: CircleAvatar(
                          backgroundColor: p.cardHigh,
                          backgroundImage: smartImageProvider(user.photoUrl),
                          child: user.photoUrl.isEmpty
                              ? Icon(
                                  Icons.person,
                                  size: 40,
                                  color: p.onSurfaceVariant,
                                )
                              : null,
                        ),
                      ),
                      const SizedBox(height: 12),
                      Text(
                        user.name,
                        textAlign: TextAlign.center,
                        style: GoogleFonts.notoSansTelugu(
                          fontSize: 20,
                          fontWeight: FontWeight.w700,
                          color: p.onSurface,
                        ),
                      ),
                      const SizedBox(height: 6),
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 12,
                          vertical: 4,
                        ),
                        decoration: BoxDecoration(
                          color: p.cardHigh,
                          borderRadius: BorderRadius.circular(20),
                          border: Border.all(color: p.outlineVariant),
                        ),
                        child: Text(
                          '${user.designation} • ${user.isAdmin ? "ADMIN" : (user.isPosterMaker ? "POSTER MAKER" : "VERIFIED REPORTER")}',
                          style: GoogleFonts.notoSansTelugu(
                            fontSize: 12,
                            fontWeight: FontWeight.w600,
                            color: p.accentGoldText,
                          ),
                        ),
                      ),
                      const SizedBox(height: 14),
                      Divider(height: 1, color: p.outlineVariant),
                      const SizedBox(height: 10),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Icon(
                            Icons.location_on_outlined,
                            size: 16,
                            color: p.accentGoldText,
                          ),
                          const SizedBox(width: 4),
                          Text(
                            '${user.mandal} • ${user.district}',
                            style: GoogleFonts.notoSansTelugu(
                              fontSize: 12.5,
                              color: p.onSurfaceVariant,
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),

                const SizedBox(height: 16),

                // Subscription Status Card
                Container(
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    color: p.card,
                    borderRadius: BorderRadius.circular(14),
                    border: Border.all(
                      color: user.hasActiveSubscription
                          ? EditorialColors.whatsappEmerald
                          : EditorialColors.pressGold,
                    ),
                  ),
                  child: Column(
                    children: [
                      Row(
                        children: [
                          Container(
                            width: 40,
                            height: 40,
                            decoration: BoxDecoration(
                              color: user.hasActiveSubscription
                                  ? EditorialColors.whatsappEmeraldTint
                                  : EditorialColors.pressGoldTint,
                              shape: BoxShape.circle,
                            ),
                            child: Icon(
                              Icons.workspace_premium,
                              size: 22,
                              color: user.hasActiveSubscription
                                  ? const Color(0xFF14532D)
                                  : EditorialColors.onPressGoldTint,
                            ),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  user.hasActiveSubscription
                                      ? planLabel
                                      : 'No Active Subscription',
                                  style: GoogleFonts.plusJakartaSans(
                                    fontSize: 14,
                                    fontWeight: FontWeight.w700,
                                    color: p.onSurface,
                                  ),
                                ),
                                Text(
                                  subExpiry != null
                                      ? 'Expires: $subExpiry'
                                      : 'Monthly ₹${loc.monthlyPrice} / Yearly ₹${loc.yearlyPrice} ప్లాన్ తీసుకోండి',
                                  style: GoogleFonts.jetBrainsMono(
                                    fontSize: 12,
                                    color: p.onSurfaceVariant,
                                  ),
                                ),
                              ],
                            ),
                          ),
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 10,
                              vertical: 4,
                            ),
                            decoration: BoxDecoration(
                              color: user.hasActiveSubscription
                                  ? EditorialColors.whatsappEmeraldTint
                                  : EditorialColors.pressGoldTint,
                              borderRadius: BorderRadius.circular(20),
                            ),
                            child: Text(
                              user.hasActiveSubscription ? 'Active' : 'Inactive',
                              style: GoogleFonts.plusJakartaSans(
                                fontSize: 11.5,
                                fontWeight: FontWeight.w700,
                                color: user.hasActiveSubscription
                                    ? const Color(0xFF14532D)
                                    : EditorialColors.onPressGoldTint,
                              ),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 14),
                      SizedBox(
                        width: double.infinity,
                        height: 44,
                        child: ElevatedButton.icon(
                          onPressed: () {
                            Navigator.of(context).push(
                              MaterialPageRoute<void>(
                                builder: (_) => const SubscriptionScreen(),
                              ),
                            );
                          },
                          style: ElevatedButton.styleFrom(
                            backgroundColor: EditorialColors.pressGold,
                            foregroundColor: Colors.white,
                            elevation: 0,
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(8),
                            ),
                          ),
                          icon: const Icon(Icons.arrow_forward, size: 18),
                          label: Text(
                            'Renew / Manage Plan',
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 13.5,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),

                const SizedBox(height: 16),

                // Read-Only Identity Details
                _detailRow(p, 'Phone', user.phone, mono: true),
                _detailRow(p, 'District', user.district),
                _detailRow(p, 'Mandal', user.mandal),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
