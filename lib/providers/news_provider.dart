import 'package:flutter/foundation.dart';

import '../core/constants/app_constants.dart';
import '../models/news_post.dart';
import '../services/neon_api_service.dart';

class NewsProvider extends ChangeNotifier {
  final NeonApiService? _neonApi;
  final bool isDemoMode;

  String _selectedMandal = AppConstants.allMandals;
  String? _reporterUidFilter;
  List<NewsPost> _demoAllPosts = [];
  List<NewsPost> _posts = [];
  String? _nextCursor;
  bool _hasMore = false;
  bool _isLoading = true;
  bool _isLoadingMore = false;
  bool _isPublishing = false;
  String? _errorMessage;

  NewsProvider({
    this._neonApi,
    this.isDemoMode = false,
  }) {
    if (isDemoMode) {
      _seedDemoPosts();
      _applyDemoFilter();
      _isLoading = false;
    } else if (_neonApi != null) {
      refreshNews();
    } else {
      _isLoading = false;
    }
  }

  bool get isNeonMode => _neonApi != null;
  String get selectedMandal => _selectedMandal;
  bool get isMyPostsOnly =>
      _reporterUidFilter != null && _reporterUidFilter!.isNotEmpty;
  List<NewsPost> get posts => _posts;
  bool get hasMore => _hasMore;
  bool get isLoading => _isLoading;
  bool get isLoadingMore => _isLoadingMore;
  bool get isPublishing => _isPublishing;
  String? get errorMessage => _errorMessage;

  void _seedDemoPosts() {
    final now = DateTime.now();
    final expire = now.add(const Duration(days: AppConstants.newsExpiryDays));
    _demoAllPosts = [
      NewsPost(
        postId: 'demo-1',
        headline: 'అనకాపల్లిలో నూతన రైతు బజార్ ప్రారంభం',
        bodyText:
            'రైతులకు నేరుగా కూరగాయలు విక్రయించుకునేలా ఆధునిక సౌకర్యాలతో కొత్త మార్కెట్ అందుబాటులోకి వచ్చింది.',
        imageUrl: 'https://picsum.photos/seed/rythubazar/800/450',
        district: 'అనకాపల్లి',
        mandal: 'అనకాపల్లి',
        reporterName: 'రమేష్ బాబు',
        reporterPhone: '9876543210',
        createdAt: now.subtract(const Duration(hours: 1)),
        expireAt: expire,
      ),
      NewsPost(
        postId: 'demo-2',
        headline: 'గండేపల్లి మండలంలో రోడ్డు మరమ్మతు పనులు వేగవంతం',
        bodyText:
            'ప్రధాన రహదారిపై గుంతలు పూడ్చి తారు రోడ్డు వేసే పనులను అధికారులు పరిశీలించారు.',
        imageUrl: 'https://picsum.photos/seed/roadwork/800/450',
        district: 'తూర్పు గోదావరి',
        mandal: 'గండేపల్లి',
        reporterName: 'సురేష్ కుమార్',
        reporterPhone: '9848012345',
        createdAt: now.subtract(const Duration(hours: 3)),
        expireAt: expire,
      ),
    ];
  }

  void _applyDemoFilter() {
    final now = DateTime.now();
    _posts = _demoAllPosts.where((post) {
      final notExpired = post.expireAt.isAfter(now);
      final matchesMandal = _selectedMandal == AppConstants.allMandals ||
          post.mandal == _selectedMandal;
      final matchesReporter = !isMyPostsOnly ||
          post.reporterUid == _reporterUidFilter;
      return notExpired && matchesMandal && matchesReporter;
    }).toList();
  }

  Future<void> refreshNews() async {
    if (!isNeonMode) return;
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();
    try {
      final page = await _neonApi!.fetchNewsPage(
        mandal: _selectedMandal,
        reporterUid: _reporterUidFilter,
        limit: 10,
      );
      _posts = page.posts;
      _nextCursor = page.nextCursor;
      _hasMore = page.hasMore;
    } catch (e) {
      _errorMessage = e.toString().replaceFirst('Exception: ', '');
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  Future<void> loadMoreNews() async {
    if (!isNeonMode || _isLoadingMore || !_hasMore || _nextCursor == null) {
      return;
    }
    _isLoadingMore = true;
    notifyListeners();
    try {
      final page = await _neonApi!.fetchNewsPage(
        mandal: _selectedMandal,
        reporterUid: _reporterUidFilter,
        cursor: _nextCursor,
        limit: 10,
      );
      _posts = [..._posts, ...page.posts];
      _nextCursor = page.nextCursor;
      _hasMore = page.hasMore;
    } catch (_) {
    } finally {
      _isLoadingMore = false;
      notifyListeners();
    }
  }

  Future<NewsPost?> fetchPostById(String postId) async {
    for (final p in _posts) {
      if (p.postId == postId) return p;
    }
    if (!isNeonMode) return null;
    return _neonApi!.fetchPostById(postId).catchError((_) => null);
  }

  Future<void> recordView(String postId) async {
    if (!isNeonMode || postId.isEmpty) return;
    await _neonApi!.incrementNewsView(postId).catchError((_) => null);
  }

  void toggleMyPosts(String? reporterUid) {
    if (reporterUid == null || reporterUid.isEmpty) return;
    _reporterUidFilter = isMyPostsOnly ? null : reporterUid;
    if (isDemoMode) {
      _applyDemoFilter();
      notifyListeners();
    } else if (isNeonMode) {
      refreshNews();
    }
  }

  void selectMandal(String mandal) {
    if (_selectedMandal == mandal) return;
    _selectedMandal = mandal;
    if (isDemoMode) {
      _applyDemoFilter();
      notifyListeners();
    } else if (isNeonMode) {
      refreshNews();
    }
  }

  Future<NewsPost?> publishNews({
    required String headline,
    String subHeading = '',
    required String bodyText,
    required Uint8List imageBytes,
    required String district,
    required String mandal,
    required String reporterName,
    required String reporterPhone,
    String template = 'paperCut',
    bool isPublicFeed = true,
    String brandName = '',
  }) async {
    _isPublishing = true;
    _errorMessage = null;
    notifyListeners();

    try {
      if (isDemoMode) {
        final now = DateTime.now();
        final dataUrl =
            Uri.dataFromBytes(imageBytes, mimeType: 'image/jpeg').toString();
        final post = NewsPost(
          postId: 'demo-${now.millisecondsSinceEpoch}',
          headline: headline.trim(),
          subHeading: subHeading.trim(),
          bodyText: bodyText.trim(),
          imageUrl: dataUrl,
          district: district,
          mandal: mandal,
          reporterName: reporterName,
          reporterPhone: reporterPhone,
          template: template,
          brandName: brandName,
          isPublicFeed: isPublicFeed,
          createdAt: now,
          expireAt: now.add(const Duration(days: AppConstants.newsExpiryDays)),
        );
        if (isPublicFeed) {
          _demoAllPosts.insert(0, post);
          _applyDemoFilter();
        }
        return post;
      }

      if (isNeonMode) {
        final post = await _neonApi!.publishNews(
          headline: headline,
          subHeading: subHeading,
          bodyText: bodyText,
          imageBytes: imageBytes,
          district: district,
          mandal: mandal,
          reporterName: reporterName,
          reporterPhone: reporterPhone,
          template: template,
        );
        if (post.isPublicFeed &&
            (_selectedMandal == AppConstants.allMandals ||
                post.mandal == _selectedMandal)) {
          _posts = [post, ..._posts];
        }
        return post;
      }

      return null;
    } catch (e) {
      _errorMessage = e.toString().replaceFirst('Exception: ', '');
      return null;
    } finally {
      _isPublishing = false;
      notifyListeners();
    }
  }

  Future<void> incrementView(String postId) async {
    if (postId.isEmpty || postId == 'preview') return;
    if (isDemoMode) {
      _posts = _posts
          .map((p) => p.postId == postId
              ? p.copyWith(viewsCount: p.viewsCount + 1)
              : p)
          .toList();
      notifyListeners();
      return;
    }
    if (!isNeonMode) return;
    try {
      final newCount = await _neonApi!.incrementNewsView(postId);
      if (newCount != null) {
        _posts = _posts
            .map((p) => p.postId == postId ? p.copyWith(viewsCount: newCount) : p)
            .toList();
        notifyListeners();
      }
    } catch (_) {}
  }
}
