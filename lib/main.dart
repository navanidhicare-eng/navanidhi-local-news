import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import 'core/constants/app_constants.dart';
import 'core/theme/editorial_theme.dart';
import 'core/utils/screen_security.dart';
import 'providers/ads_provider.dart';
import 'providers/auth_provider.dart';
import 'providers/location_provider.dart';
import 'providers/news_provider.dart';
import 'providers/theme_provider.dart';
import 'screens/home/news_feed_screen.dart';
import 'screens/home/shared_news_view_screen.dart';
import 'screens/poster/poster_editor_screen.dart';
import 'screens/profile/login_screen.dart';
import 'screens/profile/menu_screen.dart';
import 'screens/profile/profile_screen.dart';
import 'services/neon_api_service.dart';
import 'widgets/in_app_update_dialog.dart';
   
Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const TeluguNewsApp());
}

class TeluguNewsApp extends StatelessWidget {
  final bool isDemoMode;

  const TeluguNewsApp({super.key, this.isDemoMode = false});

  @override
  Widget build(BuildContext context) {
    final neonApi = isDemoMode ? null : NeonApiService();

    return MultiProvider(
      providers: [
        ChangeNotifierProvider(
          create: (_) =>
              AppAuthProvider(isDemoMode: isDemoMode, neonApi: neonApi),
        ),
        ChangeNotifierProvider(
          create: (_) =>
              NewsProvider(isDemoMode: isDemoMode, neonApi: neonApi),
        ),
        ChangeNotifierProvider(
          create: (_) => AdsProvider(isDemoMode: isDemoMode, neonApi: neonApi),
        ),
        ChangeNotifierProvider(
          create: (_) =>
              LocationProvider(isDemoMode: isDemoMode, neonApi: neonApi),
        ),
        ChangeNotifierProvider(create: (_) => ThemeProvider()),
      ],
      child: Builder(
        builder: (context) {
          final themeMode = context.watch<ThemeProvider>().themeMode;
          return MaterialApp(
            title: 'నవనిధి లోకల్ న్యూస్',
            debugShowCheckedModeBanner: false,
            theme: EditorialTheme.lightTheme,
            darkTheme: EditorialTheme.darkTheme,
            themeMode: themeMode,
        onGenerateRoute: (settings) {
          final name = settings.name ?? '';
          if (name.startsWith('/news/')) {
            final postId = name.substring('/news/'.length);
            return MaterialPageRoute<void>(
              builder: (_) => SharedNewsViewScreen(highlightedPostId: postId),
              settings: settings,
            );
          }
          return MaterialPageRoute<void>(
            builder: (_) => _AuthGate(isDemoMode: isDemoMode),
            settings: settings,
          );
        },
        initialRoute: '/',
          );
        },
      ),
    );
  }
}

class _AuthGate extends StatelessWidget {
  final bool isDemoMode;

  const _AuthGate({required this.isDemoMode});

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AppAuthProvider>();
    if (auth.isInitializing) {
      return const _SplashLoadingScreen();
    }
    if (!auth.isAuthenticated) {
      return const LoginScreen();
    }
    final user = auth.userProfile;
    if (!isDemoMode && user != null && !user.isApproved) {
      return _ApprovalGateScreen(
        isRejected: user.approvalStatus == 'rejected',
        isLoading: auth.isLoading,
        hasLivePhoto: user.photoUrl.isNotEmpty,
        hasAadhar: user.aadharFrontUrl.isNotEmpty && user.aadharBackUrl.isNotEmpty,
        hasPayment: user.paymentProofUrl.isNotEmpty,
        onRefresh: auth.refreshProfile,
        onSignOut: auth.signOut,
      );
    }
    return MainShell(isDemoMode: isDemoMode);
  }
}

class _SplashLoadingScreen extends StatelessWidget {
  const _SplashLoadingScreen();

  @override
  Widget build(BuildContext context) {
    final p = EditorialPalette.of(context);
    return Scaffold(
      backgroundColor: p.surface,
      body: Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              width: 84,
              height: 84,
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
            const SizedBox(height: 16),
            Text(
              'నవనిధి లోకల్ న్యూస్',
              style: GoogleFonts.notoSansTelugu(
                fontSize: 20,
                fontWeight: FontWeight.w700,
                color: p.onSurface,
              ),
            ),
            const SizedBox(height: 16),
            const SizedBox(
              width: 24,
              height: 24,
              child: CircularProgressIndicator(
                strokeWidth: 2.5,
                color: EditorialColors.breakingCrimson,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _ApprovalGateScreen extends StatelessWidget {
  final bool isRejected;
  final bool isLoading;
  final bool hasLivePhoto;
  final bool hasAadhar;
  final bool hasPayment;
  final VoidCallback onRefresh;
  final VoidCallback onSignOut;

  const _ApprovalGateScreen({
    required this.isRejected,
    required this.isLoading,
    required this.hasLivePhoto,
    required this.hasAadhar,
    required this.hasPayment,
    required this.onRefresh,
    required this.onSignOut,
  });

  Widget _checkRow(
    EditorialPalette p,
    String title,
    bool done,
    String pendingText,
  ) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(
          title,
          style: GoogleFonts.plusJakartaSans(
            fontSize: 13.5,
            fontWeight: FontWeight.w600,
            color: p.onSurface,
          ),
        ),
        Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(
              done ? Icons.check_circle : Icons.pending,
              size: 16,
              color: done
                  ? EditorialColors.whatsappEmerald
                  : EditorialColors.pressGold,
            ),
            const SizedBox(width: 4),
            Text(
              done ? pendingText : 'Missing',
              style: GoogleFonts.plusJakartaSans(
                fontSize: 12,
                fontWeight: FontWeight.w700,
                color: done
                    ? EditorialColors.whatsappEmerald
                    : EditorialColors.pressGold,
              ),
            ),
          ],
        ),
      ],
    );
  }

  @override
  Widget build(BuildContext context) {
    final p = EditorialPalette.of(context);

    return Scaffold(
      backgroundColor: p.surface,
      body: SafeArea(
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 400),
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 20),
              child: Column(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 12,
                          vertical: 6,
                        ),
                        decoration: BoxDecoration(
                          color: isRejected
                              ? EditorialColors.breakingCrimson
                              : EditorialColors.pressGold,
                          borderRadius: BorderRadius.circular(20),
                        ),
                        child: Text(
                          isRejected ? 'Rejected' : 'Pending Review',
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 12,
                            fontWeight: FontWeight.w700,
                            color: Colors.white,
                          ),
                        ),
                      ),
                      InkWell(
                        onTap: onSignOut,
                        borderRadius: BorderRadius.circular(22),
                        child: Container(
                          width: 44,
                          height: 44,
                          decoration: BoxDecoration(
                            color: p.card,
                            shape: BoxShape.circle,
                            border: Border.all(color: p.outlineVariant),
                          ),
                          child: Icon(
                            Icons.logout,
                            size: 20,
                            color: p.onSurfaceVariant,
                          ),
                        ),
                      ),
                    ],
                  ),
                  Container(
                    padding: const EdgeInsets.all(24),
                    decoration: BoxDecoration(
                      color: p.card,
                      borderRadius: BorderRadius.circular(20),
                      border: Border.all(
                        color: isRejected
                            ? EditorialColors.breakingCrimson
                            : p.outlineVariant,
                      ),
                    ),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Container(
                          width: 64,
                          height: 64,
                          decoration: BoxDecoration(
                            color: isRejected
                                ? EditorialColors.breakingCrimsonTint
                                : EditorialColors.pressGoldTint,
                            shape: BoxShape.circle,
                            border: Border.all(
                              color: isRejected
                                  ? EditorialColors.breakingCrimson
                                  : EditorialColors.pressGold,
                              width: 2,
                            ),
                          ),
                          child: Icon(
                            isRejected ? Icons.gpp_bad : Icons.hourglass_top,
                            size: 32,
                            color: isRejected
                                ? EditorialColors.onBreakingCrimsonTint
                                : EditorialColors.onPressGoldTint,
                          ),
                        ),
                        const SizedBox(height: 18),
                        Text(
                          isRejected
                              ? 'మీ అకౌంట్ అప్రూవ్ కాలేదు'
                              : 'అడ్మిన్ అప్రూవల్ కోసం వేచి ఉంది',
                          textAlign: TextAlign.center,
                          style: GoogleFonts.notoSansTelugu(
                            fontSize: 20,
                            fontWeight: FontWeight.w700,
                            color: p.onSurface,
                          ),
                        ),
                        const SizedBox(height: 8),
                        Text(
                          isRejected
                              ? 'మీ KYC వివరాలు లేదా పేమెంట్ సరిపోలలేదు. దయచేసి అడ్మిన్ డెస్క్‌ను సంప్రదించండి.'
                              : 'Our editorial desk is verifying your KYC documents and payment.',
                          textAlign: TextAlign.center,
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 13.5,
                            color: p.onSurfaceVariant,
                            height: 1.45,
                          ),
                        ),
                        const SizedBox(height: 18),
                        if (!isRejected) ...[
                          Container(
                            padding: const EdgeInsets.all(14),
                            decoration: BoxDecoration(
                              color: p.cardHigh,
                              borderRadius: BorderRadius.circular(12),
                              border: Border.all(color: p.outlineVariant),
                            ),
                            child: Column(
                              children: [
                                _checkRow(
                                  p,
                                  '1. Live Photo',
                                  hasLivePhoto,
                                  'Uploaded',
                                ),
                                Divider(height: 18, color: p.outlineVariant),
                                _checkRow(
                                  p,
                                  '2. Aadhaar KYC',
                                  hasAadhar,
                                  'Uploaded',
                                ),
                                Divider(height: 18, color: p.outlineVariant),
                                _checkRow(
                                  p,
                                  '3. Payment Proof',
                                  hasPayment,
                                  'Under Review',
                                ),
                              ],
                            ),
                          ),
                          const SizedBox(height: 18),
                        ],
                        SizedBox(
                          width: double.infinity,
                          height: 48,
                          child: ElevatedButton.icon(
                            onPressed: isLoading ? null : onRefresh,
                            style: ElevatedButton.styleFrom(
                              backgroundColor: isRejected
                                  ? EditorialColors.breakingCrimson
                                  : EditorialColors.pressGold,
                              foregroundColor: Colors.white,
                              elevation: 0,
                              shape: RoundedRectangleBorder(
                                borderRadius: BorderRadius.circular(10),
                              ),
                            ),
                            icon: isLoading
                                ? const SizedBox(
                                    width: 18,
                                    height: 18,
                                    child: CircularProgressIndicator(
                                      strokeWidth: 2,
                                      color: Colors.white,
                                    ),
                                  )
                                : const Icon(Icons.refresh, size: 20),
                            label: Text(
                              'Refresh Status',
                              style: GoogleFonts.plusJakartaSans(
                                fontSize: 14,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                  Text(
                    'NAVANIDHI PRESSROOM • KYC GATE',
                    style: GoogleFonts.jetBrainsMono(
                      fontSize: 11.5,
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

class MainShell extends StatefulWidget {
  final bool isDemoMode;

  const MainShell({super.key, this.isDemoMode = false});

  @override
  State<MainShell> createState() => _MainShellState();
}

class _MainShellState extends State<MainShell> {
  late int _currentIndex;

  @override
  void initState() {
    super.initState();
    // Admin lands on Menu tab (Manage Ads & Locations); Reporter lands on Poster tab.
    final isAdmin = context.read<AppAuthProvider>().isAdmin;
    _currentIndex = isAdmin ? 4 : 1;
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      _syncScreenSecurity(_currentIndex);
      if (!kIsWeb && !widget.isDemoMode) {
        _checkForOtaUpdate();
      }
    });
  }

  void _syncScreenSecurity(int index) {
    final user = context.read<AppAuthProvider>().userProfile;
    final allowCapture =
        index == 1 && (user == null || user.isAdmin || user.hasActiveSubscription);
    if (allowCapture) {
      ScreenSecurity.disableSecureScreen();
    } else {
      ScreenSecurity.enableSecureScreen();
    }
  }

  Future<void> _checkForOtaUpdate() async {
    try {
      final api = context.read<LocationProvider>().neonApi;
      if (api == null) return;
      final latest = await api.fetchLatestAppVersion();
      if (!mounted ||
          latest.apkUrl.isEmpty ||
          latest.buildNumber <= AppConstants.currentAppBuildNumber) {
        return;
      }
      await showDialog<void>(
        context: context,
        barrierDismissible: !latest.forceUpdate,
        builder: (_) => InAppUpdateDialog(
          version: latest.version,
          buildNumber: latest.buildNumber,
          apkUrl: latest.apkUrl,
          forceUpdate: latest.forceUpdate,
        ),
      );
    } catch (_) {
      // Non-fatal: ignore if offline
    }
  }

  late final List<Widget> _screens = [
    const NewsFeedScreen(),
    PosterEditorScreen(
      onGoToProfile: () => setState(() => _currentIndex = 3),
    ),
    const _VideoPlaceholderScreen(),
    const ProfileScreen(),
    const MenuScreen(),
  ];

  @override
  Widget build(BuildContext context) {
    final hideHome =
        context.watch<AppAuthProvider>().userProfile?.isPosterMaker == true;
    final effectiveIndex = (hideHome && _currentIndex == 0) ? 1 : _currentIndex;

    return Scaffold(
      body: IndexedStack(
        index: effectiveIndex,
        children: _screens,
      ),
      bottomNavigationBar: _EditorialBottomNav(
        currentIndex: effectiveIndex,
        hideHome: hideHome,
        onTap: (index) {
          setState(() => _currentIndex = index);
          _syncScreenSecurity(index);
        },
      ),
    );
  }
}

class _EditorialBottomNav extends StatelessWidget {
  final int currentIndex;
  final bool hideHome;
  final ValueChanged<int> onTap;

  const _EditorialBottomNav({
    required this.currentIndex,
    required this.onTap,
    this.hideHome = false,
  });

  static const _items = <({
    String label,
    IconData icon,
    IconData activeIcon,
  })>[
    (
      label: 'Home',
      icon: Icons.newspaper_outlined,
      activeIcon: Icons.newspaper_rounded,
    ),
    (
      label: 'Poster',
      icon: Icons.add_photo_alternate_outlined,
      activeIcon: Icons.add_photo_alternate_rounded,
    ),
    (
      label: 'Video',
      icon: Icons.smart_display_outlined,
      activeIcon: Icons.smart_display_rounded,
    ),
    (
      label: 'Profile',
      icon: Icons.badge_outlined,
      activeIcon: Icons.badge_rounded,
    ),
    (
      label: 'Menu',
      icon: Icons.grid_view_outlined,
      activeIcon: Icons.grid_view_rounded,
    ),
  ];

  @override
  Widget build(BuildContext context) {
    final p = EditorialPalette.of(context);
    final activeColor = p.isDark
        ? EditorialColors.pressGoldTint
        : EditorialColors.breakingCrimson;
    final activeBg = p.isDark
        ? EditorialColors.darkCard
        : EditorialColors.breakingCrimsonTint.withValues(alpha: 0.55);

    return Container(
      decoration: BoxDecoration(
        color: p.surface,
        border: Border(
          top: BorderSide(color: p.outlineVariant, width: 1),
        ),
      ),
      child: SafeArea(
        top: false,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 6),
          child: Row(
            children: [
              for (int index = 0; index < _items.length; index++)
                if (!(hideHome && index == 0))
                  Expanded(
                    child: InkWell(
                      onTap: () {
                        HapticFeedback.selectionClick();
                        onTap(index);
                      },
                      borderRadius: BorderRadius.circular(14),
                      child: AnimatedContainer(
                        duration: const Duration(milliseconds: 180),
                        curve: Curves.easeOutCubic,
                        padding: const EdgeInsets.symmetric(vertical: 6),
                        decoration: BoxDecoration(
                          color: index == currentIndex
                              ? activeBg
                              : Colors.transparent,
                          borderRadius: BorderRadius.circular(12),
                          border: index == currentIndex
                              ? Border.all(
                                  color: activeColor.withValues(alpha: 0.35),
                                  width: 1,
                                )
                              : null,
                        ),
                        child: Column(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Icon(
                              index == currentIndex
                                  ? _items[index].activeIcon
                                  : _items[index].icon,
                              size: 22,
                              color: index == currentIndex
                                  ? activeColor
                                  : p.onSurfaceVariant,
                            ),
                            const SizedBox(height: 3),
                            Text(
                              _items[index].label,
                              style: GoogleFonts.plusJakartaSans(
                                fontSize: 11.5,
                                fontWeight: index == currentIndex
                                    ? FontWeight.w700
                                    : FontWeight.w500,
                                color: index == currentIndex
                                    ? activeColor
                                    : p.onSurfaceVariant,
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
      ),
    );
  }
}

class _VideoPlaceholderScreen extends StatelessWidget {
  const _VideoPlaceholderScreen();

  @override
  Widget build(BuildContext context) {
    final p = EditorialPalette.of(context);
    return Scaffold(
      backgroundColor: p.surface,
      appBar: AppBar(
        title: const Text('వీడియో వార్తలు'),
        backgroundColor: p.surface,
        foregroundColor: p.onSurface,
        elevation: 0,
        bottom: PreferredSize(
          preferredSize: const Size.fromHeight(1),
          child: Divider(height: 1, color: p.outlineVariant),
        ),
      ),
      body: Center(
        child: Text(
          'Video News Maker — Coming Soon',
          style: TextStyle(color: p.onSurfaceVariant, fontSize: 16),
        ),
      ),
    );
  }
}
