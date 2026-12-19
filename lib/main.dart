import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import 'core/utils/screen_security.dart';
import 'providers/ads_provider.dart';
import 'providers/auth_provider.dart';
import 'providers/location_provider.dart';
import 'providers/news_provider.dart';
import 'screens/home/news_feed_screen.dart';
import 'screens/home/shared_news_view_screen.dart';
import 'screens/poster/poster_editor_screen.dart';
import 'screens/profile/login_screen.dart';
import 'screens/profile/menu_screen.dart';
import 'screens/profile/profile_screen.dart';
import 'services/neon_api_service.dart';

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
      ],
      child: MaterialApp(
        title: 'నవనిధి లోకల్ న్యూస్',
        debugShowCheckedModeBanner: false,
        theme: ThemeData(
          colorScheme: ColorScheme.fromSeed(seedColor: Colors.red.shade700),
          useMaterial3: true,
        ),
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
      ),
    );
  }
}

class _AuthGate extends StatelessWidget {
  final bool isDemoMode;

  const _AuthGate({required this.isDemoMode});

  @override
  Widget build(BuildContext context) {
    final isAuthenticated = context.watch<AppAuthProvider>().isAuthenticated;
    if (!isAuthenticated) {
      return const LoginScreen();
    }
    return MainShell(isDemoMode: isDemoMode);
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
  }

  static const List<Widget> _screens = [
    NewsFeedScreen(),
    PosterEditorScreen(),
    _VideoPlaceholderScreen(),
    ProfileScreen(),
    MenuScreen(),
  ];

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: IndexedStack(
        index: _currentIndex,
        children: _screens,
      ),
      bottomNavigationBar: NavigationBarTheme(
        data: NavigationBarThemeData(
          backgroundColor: const Color(0xFF0B1220),
          indicatorColor: Colors.white.withValues(alpha: 0.12),
          labelTextStyle: WidgetStateProperty.resolveWith((states) {
            final selected = states.contains(WidgetState.selected);
            return TextStyle(
              color: selected ? Colors.white : Colors.white60,
              fontSize: 11,
              fontWeight: selected ? FontWeight.w600 : FontWeight.normal,
            );
          }),
          iconTheme: WidgetStateProperty.resolveWith((states) {
            final selected = states.contains(WidgetState.selected);
            return IconThemeData(
              color: selected ? Colors.white : Colors.white60,
            );
          }),
        ),
        child: NavigationBar(
          selectedIndex: _currentIndex,
          onDestinationSelected: (index) {
            setState(() => _currentIndex = index);
            if (index == 0) {
              ScreenSecurity.enableSecureScreen();
            } else if (index == 1) {
              ScreenSecurity.disableSecureScreen();
            }
          },
          destinations: const [
            NavigationDestination(
              icon: Icon(Icons.home_outlined),
              selectedIcon: Icon(Icons.home),
              label: 'Home',
            ),
            NavigationDestination(
              icon: Icon(Icons.image_outlined),
              selectedIcon: Icon(Icons.image),
              label: 'Poster',
            ),
            NavigationDestination(
              icon: Icon(Icons.videocam_outlined),
              selectedIcon: Icon(Icons.videocam),
              label: 'Video',
            ),
            NavigationDestination(
              icon: Icon(Icons.person_outline),
              selectedIcon: Icon(Icons.person),
              label: 'Profile',
            ),
            NavigationDestination(
              icon: Icon(Icons.menu),
              selectedIcon: Icon(Icons.menu),
              label: 'Menu',
            ),
          ],
        ),
      ),
    );
  }
}

class _VideoPlaceholderScreen extends StatelessWidget {
  const _VideoPlaceholderScreen();

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFF0E1726),
      appBar: AppBar(
        title: const Text('వీడియో వార్తలు'),
        backgroundColor: const Color(0xFF0B1220),
        foregroundColor: Colors.white,
      ),
      body: const Center(
        child: Text(
          'Video News Maker — Coming Soon',
          style: TextStyle(color: Colors.white70, fontSize: 16),
        ),
      ),
    );
  }
}
