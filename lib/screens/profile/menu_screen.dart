import 'package:google_fonts/google_fonts.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../core/constants/app_constants.dart';
import '../../core/theme/editorial_theme.dart';
import '../../providers/auth_provider.dart';
import '../../providers/location_provider.dart';
import '../../providers/theme_provider.dart';
import '../../widgets/smart_network_image.dart';
import '../admin/admin_ads_screen.dart';
import '../admin/admin_locations_screen.dart';
import 'login_screen.dart';
import 'subscription_screen.dart';

class MenuScreen extends StatelessWidget {
  const MenuScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final p = EditorialPalette.of(context);
    final auth = context.watch<AppAuthProvider>();
    final loc = context.watch<LocationProvider>();
    final themeProvider = context.watch<ThemeProvider>();
    final user = auth.userProfile;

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
          'Pressroom Menu',
          style: GoogleFonts.outfit(
            fontSize: 16,
            fontWeight: FontWeight.w700,
            color: p.onSurface,
          ),
        ),
        actions: [
          Padding(
            padding: const EdgeInsets.only(right: 16),
            child: Center(
              child: Text(
                'v2.4.0',
                style: GoogleFonts.jetBrainsMono(
                  fontSize: 12,
                  fontWeight: FontWeight.w600,
                  color: p.accentGoldText,
                ),
              ),
            ),
          ),
        ],
      ),
      body: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 460),
          child: ListView(
            padding: const EdgeInsets.all(16),
            children: [
              // User Identity Summary Card
              if (!auth.isAuthenticated)
                _actionTile(
                  p: p,
                  icon: Icons.login,
                  iconBg: p.cardHigh,
                  iconColor: p.accentGoldText,
                  title: 'Login / Register',
                  subtitle: 'Reporter లేదా Admin అకౌంట్‌తో లాగిన్ అవ్వండి',
                  onTap: () {
                    Navigator.of(context).push(
                      MaterialPageRoute<void>(
                        builder: (_) => const LoginScreen(),
                      ),
                    );
                  },
                )
              else if (user != null)
                Container(
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    color: p.card,
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(color: p.outlineVariant),
                  ),
                  child: Row(
                    children: [
                      Container(
                        width: 48,
                        height: 48,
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
                                  color: p.onSurfaceVariant,
                                )
                              : null,
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              user.name,
                              overflow: TextOverflow.ellipsis,
                              style: GoogleFonts.notoSansTelugu(
                                fontSize: 16,
                                fontWeight: FontWeight.w700,
                                color: p.onSurface,
                              ),
                            ),
                            Text(
                              '${user.designation} • ${user.mandal}',
                              overflow: TextOverflow.ellipsis,
                              style: GoogleFonts.notoSansTelugu(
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
                          color: user.isAdmin
                              ? EditorialColors.verifiedBlue
                              : EditorialColors.pressGoldTint,
                          borderRadius: BorderRadius.circular(20),
                        ),
                        child: Text(
                          user.isAdmin
                              ? 'ADMIN'
                              : (user.isPosterMaker ? 'POSTER MAKER' : 'REPORTER'),
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 11.5,
                            fontWeight: FontWeight.w700,
                            color: user.isAdmin
                                ? Colors.white
                                : EditorialColors.onPressGoldTint,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),

              const SizedBox(height: 14),

              // Gold-Accented Subscription Plans Card
              InkWell(
                onTap: () {
                  Navigator.of(context).push(
                    MaterialPageRoute<void>(
                      builder: (_) => const SubscriptionScreen(),
                    ),
                  );
                },
                borderRadius: BorderRadius.circular(16),
                child: Container(
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    color: p.card,
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(
                      color: EditorialColors.pressGold,
                      width: 2,
                    ),
                  ),
                  child: Row(
                    children: [
                      Container(
                        width: 44,
                        height: 44,
                        decoration: BoxDecoration(
                          color: EditorialColors.pressGold,
                          borderRadius: BorderRadius.circular(10),
                        ),
                        child: const Icon(
                          Icons.workspace_premium,
                          color: Colors.white,
                          size: 24,
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              'Subscription Plans',
                              style: GoogleFonts.outfit(
                                fontSize: 16,
                                fontWeight: FontWeight.w700,
                                color: p.accentGoldText,
                              ),
                            ),
                            Text(
                              'Monthly ₹${user?.isPosterMaker == true ? loc.posterMonthlyPrice : loc.monthlyPrice} / Yearly ₹${user?.isPosterMaker == true ? loc.posterYearlyPrice : loc.yearlyPrice}',
                              style: GoogleFonts.plusJakartaSans(
                                fontSize: 13.5,
                                color: p.onSurfaceVariant,
                              ),
                            ),
                          ],
                        ),
                      ),
                      Icon(
                        Icons.chevron_right,
                        color: p.accentGoldText,
                      ),
                    ],
                  ),
                ),
              ),

              const SizedBox(height: 14),

              // Appearance Switcher (System / Light / Dark)
              Container(
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: p.card,
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: p.outlineVariant),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Appearance (Light / Dark Mode)',
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 13.5,
                        fontWeight: FontWeight.w700,
                        color: p.onSurface,
                      ),
                    ),
                    const SizedBox(height: 10),
                    SegmentedButton<ThemeMode>(
                      segments: const [
                        ButtonSegment(
                          value: ThemeMode.system,
                          icon: Icon(Icons.brightness_auto, size: 16),
                          label: Text('System'),
                        ),
                        ButtonSegment(
                          value: ThemeMode.light,
                          icon: Icon(Icons.light_mode, size: 16),
                          label: Text('Light'),
                        ),
                        ButtonSegment(
                          value: ThemeMode.dark,
                          icon: Icon(Icons.dark_mode, size: 16),
                          label: Text('Dark'),
                        ),
                      ],
                      selected: {themeProvider.themeMode},
                      onSelectionChanged: (s) {
                        themeProvider.setThemeMode(s.first);
                      },
                    ),
                  ],
                ),
              ),

              // Admin-Only Section
              if (auth.isAdmin) ...[
                const SizedBox(height: 16),
                Text(
                  'ADMIN CONSOLE',
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 11.5,
                    fontWeight: FontWeight.w700,
                    letterSpacing: 0.7,
                    color: p.onSurfaceVariant,
                  ),
                ),
                const SizedBox(height: 8),
                _actionTile(
                  p: p,
                  icon: Icons.campaign,
                  iconBg: p.cardHigh,
                  iconColor: p.accentGoldText,
                  borderColor: EditorialColors.pressGold.withValues(alpha: 0.6),
                  title: 'Manage Ads',
                  subtitle: 'ప్రకటనలు నిర్వహించండి',
                  onTap: () {
                    Navigator.of(context).push(
                      MaterialPageRoute<void>(
                        builder: (_) => const AdminAdsScreen(),
                      ),
                    );
                  },
                ),
                const SizedBox(height: 10),
                _actionTile(
                  p: p,
                  icon: Icons.location_city,
                  iconBg: p.cardHigh,
                  iconColor: EditorialColors.verifiedBlue,
                  borderColor:
                      EditorialColors.verifiedBlue.withValues(alpha: 0.6),
                  title: 'Manage Districts & Mandals',
                  subtitle: 'జిల్లాలు & మండలాల జాబితా',
                  onTap: () {
                    Navigator.of(context).push(
                      MaterialPageRoute<void>(
                        builder: (_) => const AdminLocationsScreen(),
                      ),
                    );
                  },
                ),
              ],

              // Demo Role Switcher Card
              if (auth.isDemoMode && user != null) ...[
                const SizedBox(height: 14),
                Container(
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    color: p.card,
                    borderRadius: BorderRadius.circular(14),
                    border: Border.all(color: p.outlineVariant),
                  ),
                  child: Row(
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              'Demo Role Switcher',
                              style: GoogleFonts.plusJakartaSans(
                                fontSize: 14,
                                fontWeight: FontWeight.w600,
                                color: p.onSurface,
                              ),
                            ),
                            Text(
                              'Preview Reporter vs Admin permissions',
                              style: GoogleFonts.plusJakartaSans(
                                fontSize: 11.5,
                                color: p.onSurfaceVariant,
                              ),
                            ),
                          ],
                        ),
                      ),
                      Container(
                        padding: const EdgeInsets.all(3),
                        decoration: BoxDecoration(
                          color: p.surface,
                          borderRadius: BorderRadius.circular(22),
                          border: Border.all(color: p.outlineVariant),
                        ),
                        child: Row(
                          children: [
                            _roleChip(
                              p: p,
                              label: 'Reporter',
                              selected: !user.isAdmin,
                              activeColor: EditorialColors.verifiedBlue,
                              onTap: () => auth
                                  .loginDemoAs(AppConstants.roleReporter),
                            ),
                            _roleChip(
                              p: p,
                              label: 'Admin',
                              selected: user.isAdmin,
                              activeColor: EditorialColors.breakingCrimson,
                              onTap: () =>
                                  auth.loginDemoAs(AppConstants.roleAdmin),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
              ],

              // Clean Logout Card
              if (auth.isAuthenticated) ...[
                const SizedBox(height: 14),
                InkWell(
                  onTap: auth.signOut,
                  borderRadius: BorderRadius.circular(14),
                  child: Container(
                    padding: const EdgeInsets.all(15),
                    decoration: BoxDecoration(
                      color: p.card,
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(
                        color: EditorialColors.breakingCrimson
                            .withValues(alpha: 0.5),
                      ),
                    ),
                    child: Row(
                      children: [
                        const Icon(
                          Icons.logout,
                          size: 20,
                          color: EditorialColors.breakingCrimson,
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Text(
                            'Sign Out of Pressroom',
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 14,
                              fontWeight: FontWeight.w600,
                              color: EditorialColors.breakingCrimson,
                            ),
                          ),
                        ),
                        const Icon(
                          Icons.chevron_right,
                          size: 20,
                          color: EditorialColors.breakingCrimson,
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }

  Widget _roleChip({
    required EditorialPalette p,
    required String label,
    required bool selected,
    required Color activeColor,
    required VoidCallback onTap,
  }) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(18),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
        decoration: BoxDecoration(
          color: selected ? activeColor : Colors.transparent,
          borderRadius: BorderRadius.circular(18),
        ),
        child: Text(
          label,
          style: GoogleFonts.plusJakartaSans(
            fontSize: 11.5,
            fontWeight: FontWeight.w700,
            color: selected ? Colors.white : p.onSurfaceVariant,
          ),
        ),
      ),
    );
  }

  Widget _actionTile({
    required EditorialPalette p,
    required IconData icon,
    required Color iconBg,
    required Color iconColor,
    Color? borderColor,
    required String title,
    required String subtitle,
    required VoidCallback onTap,
  }) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(14),
      child: Container(
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: p.card,
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: borderColor ?? p.outlineVariant),
        ),
        child: Row(
          children: [
            Container(
              width: 40,
              height: 40,
              decoration: BoxDecoration(
                color: iconBg,
                borderRadius: BorderRadius.circular(10),
              ),
              child: Icon(icon, color: iconColor, size: 22),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    title,
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 14,
                      fontWeight: FontWeight.w600,
                      color: p.onSurface,
                    ),
                  ),
                  Text(
                    subtitle,
                    style: GoogleFonts.notoSansTelugu(
                      fontSize: 12,
                      color: p.onSurfaceVariant,
                    ),
                  ),
                ],
              ),
            ),
            Icon(Icons.chevron_right, color: p.onSurfaceVariant, size: 20),
          ],
        ),
      ),
    );
  }
}
