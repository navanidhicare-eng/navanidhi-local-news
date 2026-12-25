import 'package:flutter/foundation.dart';

class AppConstants {
  AppConstants._();

  // Firestore collections
  static const String usersCollection = 'users';
  static const String newsPostsCollection = 'news_posts';
  static const String adsCollection = 'ads';

  // Storage folders
  static const String adsStorageFolder = 'ads';
  static const String newsStorageFolder = 'news_posts';
  static const String profilesStorageFolder = 'profiles';

  // Roles
  static const String roleReporter = 'reporter';
  static const String roleAdmin = 'admin';

  // Mandals & Districts (Sample list - customizable later)
  static const String allMandals = 'All';

  static const List<String> districts = [
    'అనకాపల్లి',
    'తూర్పు గోదావరి',
  ];

  static const List<String> mandals = [
    'గండేపల్లి',
    'అనకాపల్లి',
    'పెద్దాపురం',
    'సామర్లకోట',
    'ఎలమంచిలి',
    'కశింకోట',
  ];

  static const Map<String, List<String>> districtMandals = {
    'అనకాపల్లి': ['అనకాపల్లి', 'ఎలమంచిలి', 'కశింకోట'],
    'తూర్పు గోదావరి': ['గండేపల్లి', 'పెద్దాపురం', 'సామర్లకోట'],
  };

  // News expiry duration
  static const int newsExpiryDays = 15;

  // Feed ad interval
  static const int adInsertInterval = 4;

  // Must match build number (+N) in pubspec.yaml for OTA update comparison
  static const int currentAppBuildNumber = int.fromEnvironment(
    'APP_BUILD_NUMBER',
    defaultValue: 14,
  );

  // Public web base URL:
  // - Uses --dart-define=PUBLIC_WEB_URL=... if provided
  // - In debug mode (flutter run), uses local Next.js (10.0.2.2:3000 on Android, localhost:3000 elsewhere)
  // - In release mode, uses production domain
  static const String _envPublicWebUrl = String.fromEnvironment('PUBLIC_WEB_URL');
  static const String _envApiBaseUrl = String.fromEnvironment('API_BASE_URL');

  static String get _localOrigin {
    if (!kIsWeb && defaultTargetPlatform == TargetPlatform.android) {
      return 'http://10.0.2.2:3000';
    }
    return 'http://localhost:3000';
  }

  static String get publicWebBaseUrl {
    if (_envPublicWebUrl.isNotEmpty) return _envPublicWebUrl;
    if (kDebugMode) return _localOrigin;
    return 'https://news.navanidhi.org';
  }

  static String get neonApiBaseUrl {
    if (_envApiBaseUrl.isNotEmpty) return _envApiBaseUrl;
    return '$publicWebBaseUrl/api';
  }

  // Telugu Google Fonts supported in Poster Editor
  static const List<String> teluguFonts = [
    'Noto Sans Telugu',
    'Noto Serif Telugu',
    'Mandali',
    'Ramabhadra',
    'NTR',
    'Mallanna',
  ];
}
