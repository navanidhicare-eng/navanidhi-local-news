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

  // Public web base URL for shared news links (used on mobile when sharing)
  static const String publicWebBaseUrl = 'https://web-gilt-seven-ao4wqrxv2v.vercel.app';

  // Live Neon Functions API Base URL
  static const String neonApiBaseUrl =
      'https://br-square-cherry-bigugedi-newsapi.compute.c-5.ap-southeast-1.aws.neon.tech';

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
