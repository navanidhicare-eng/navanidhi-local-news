import 'dart:async';

import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:flutter/foundation.dart';

import '../core/constants/app_constants.dart';
import '../models/news_post.dart';
import '../services/neon_api_service.dart';
import '../services/news_service.dart';

class NewsProvider extends ChangeNotifier {
  final NewsService? _newsService;
  final NeonApiService? _neonApi;
  final bool isDemoMode;

  StreamSubscription<List<NewsPost>>? _newsSub;
  String _selectedMandal = AppConstants.allMandals;
  List<NewsPost> _demoAllPosts = [];
  List<NewsPost> _posts = [];
  bool _isLoading = true;
  bool _isPublishing = false;
  String? _errorMessage;

  NewsProvider({
    NewsService? newsService,
    NeonApiService? neonApi,
    this.isDemoMode = false,
  })  : _neonApi = neonApi,
        _newsService =
            (isDemoMode || neonApi != null) ? null : (newsService ?? NewsService()) {
    if (isDemoMode) {
      _seedDemoPosts();
      _applyDemoFilter();
      _isLoading = false;
    } else if (_neonApi != null) {
      refreshNews();
    } else {
      _subscribeNews();
    }
  }

  bool get isNeonMode => _neonApi != null;
  String get selectedMandal => _selectedMandal;
  List<NewsPost> get posts => _posts;
  bool get isLoading => _isLoading;
  bool get isPublishing => _isPublishing;
  String? get errorMessage => _errorMessage;

  void _seedDemoPosts() {
    final now = DateTime.now();
    final expire = Timestamp.fromDate(
      now.add(const Duration(days: AppConstants.newsExpiryDays)),
    );
    _demoAllPosts = [
      NewsPost(
        postId: 'demo-1',
        headline: 'అనకాపల్లిలో నూతన రైతు బజార్ ప్రారంభం',
        bodyText: 'రైతులకు నేరుగా కూరగాయలు విక్రయించుకునేలా ఆధునిక సౌకర్యాలతో కొత్త మార్కెట్ అందుబాటులోకి వచ్చింది.',
        imageUrl: 'https://picsum.photos/seed/rythubazar/800/450',
        district: 'అనకాపల్లి',
        mandal: 'అనకాపల్లి',
        reporterName: 'రమేష్ బాబు',
        reporterPhone: '9876543210',
        createdAt: Timestamp.fromDate(now.subtract(const Duration(hours: 1))),
        expireAt: expire,
      ),
      NewsPost(
        postId: 'demo-2',
        headline: 'గండేపల్లి మండలంలో రోడ్డు మరమ్మతు పనులు వేగవంతం',
        bodyText: 'ప్రధాన రహదారిపై గుంతలు పూడ్చి తారు రోడ్డు వేసే పనులను అధికారులు పరిశీలించారు.',
        imageUrl: 'https://picsum.photos/seed/roadwork/800/450',
        district: 'తూర్పు గోదావరి',
        mandal: 'గండేపల్లి',
        reporterName: 'సురేష్ కుమార్',
        reporterPhone: '9848012345',
        createdAt: Timestamp.fromDate(now.subtract(const Duration(hours: 3))),
        expireAt: expire,
      ),
      NewsPost(
        postId: 'demo-3',
        headline: 'పెద్దాపురంలో ఉచిత మెగా వైద్య శిబిరం',
        bodyText: 'ప్రభుత్వ ఆసుపత్రి ఆధ్వర్యంలో వందలాది మందికి ఉచిత ఆరోగ్య పరీక్షలు నిర్వహించారు.',
        imageUrl: 'https://picsum.photos/seed/medicalcamp/800/450',
        district: 'తూర్పు గోదావరి',
        mandal: 'పెద్దాపురం',
        reporterName: 'లక్ష్మి ప్రసాద్',
        reporterPhone: '9123456789',
        createdAt: Timestamp.fromDate(now.subtract(const Duration(hours: 5))),
        expireAt: expire,
      ),
      NewsPost(
        postId: 'demo-4',
        headline: 'సామర్లకోట రైల్వే స్టేషన్‌లో ప్రయాణికులకు అదనపు సౌకర్యాలు',
        bodyText: 'ప్లాట్‌ఫారమ్ విస్తరణ మరియు డిజిటల్ బోర్డుల ఏర్పాటు పూర్తయింది.',
        imageUrl: 'https://picsum.photos/seed/railwaystation/800/450',
        district: 'తూర్పు గోదావరి',
        mandal: 'సామర్లకోట',
        reporterName: 'కిరణ్ కుమార్',
        reporterPhone: '9000112233',
        createdAt: Timestamp.fromDate(now.subtract(const Duration(hours: 8))),
        expireAt: expire,
      ),
      NewsPost(
        postId: 'demo-5',
        headline: 'ఎలమంచిలిలో విద్యార్థులకు సైన్స్ ఎగ్జిబిషన్',
        bodyText: 'పలు పాఠశాలల విద్యార్థులు తమ వినూత్న ప్రాజెక్టులను ప్రదర్శించారు.',
        imageUrl: 'https://picsum.photos/seed/scienceexpo/800/450',
        district: 'అనకాపల్లి',
        mandal: 'ఎలమంచిలి',
        reporterName: 'వెంకట్ రావు',
        reporterPhone: '9988776655',
        createdAt: Timestamp.fromDate(now.subtract(const Duration(hours: 10))),
        expireAt: expire,
      ),
    ];
  }

  void _applyDemoFilter() {
    final now = DateTime.now();
    _posts = _demoAllPosts.where((post) {
      final notExpired = post.expireAt.toDate().isAfter(now);
      final matchesMandal = _selectedMandal == AppConstants.allMandals ||
          post.mandal == _selectedMandal;
      return notExpired && matchesMandal;
    }).toList();
  }

  Future<void> refreshNews() async {
    if (!isNeonMode) return;
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();
    try {
      _posts = await _neonApi!.fetchNews(mandal: _selectedMandal);
    } catch (e) {
      _errorMessage = e.toString().replaceFirst('Exception: ', '');
    } finally {
      _isLoading = false;
      notifyListeners();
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
    } else {
      _subscribeNews();
      notifyListeners();
    }
  }

  void _subscribeNews() {
    final service = _newsService;
    if (service == null) return;
    _isLoading = true;
    _errorMessage = null;
    _newsSub?.cancel();
    _newsSub = service.streamActiveNews(mandal: _selectedMandal).listen(
      (data) {
        _posts = data;
        _isLoading = false;
        notifyListeners();
      },
      onError: (Object error) {
        _errorMessage = error.toString();
        _isLoading = false;
        notifyListeners();
      },
    );
  }

  Future<NewsPost?> publishNews({
    required String headline,
    required String bodyText,
    required Uint8List imageBytes,
    required String district,
    required String mandal,
    required String reporterName,
    required String reporterPhone,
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
          bodyText: bodyText.trim(),
          imageUrl: dataUrl,
          district: district,
          mandal: mandal,
          reporterName: reporterName,
          reporterPhone: reporterPhone,
          createdAt: Timestamp.fromDate(now),
          expireAt: Timestamp.fromDate(
            now.add(const Duration(days: AppConstants.newsExpiryDays)),
          ),
        );
        _demoAllPosts.insert(0, post);
        _applyDemoFilter();
        return post;
      }

      if (isNeonMode) {
        final post = await _neonApi!.publishNews(
          headline: headline,
          bodyText: bodyText,
          imageBytes: imageBytes,
          district: district,
          mandal: mandal,
          reporterName: reporterName,
          reporterPhone: reporterPhone,
        );
        if (_selectedMandal == AppConstants.allMandals ||
            post.mandal == _selectedMandal) {
          _posts = [post, ..._posts];
        }
        return post;
      }

      return await _newsService!.publishNewsPost(
        headline: headline,
        bodyText: bodyText,
        imageBytes: imageBytes,
        district: district,
        mandal: mandal,
        reporterName: reporterName,
        reporterPhone: reporterPhone,
      );
    } catch (e) {
      _errorMessage = e.toString().replaceFirst('Exception: ', '');
      return null;
    } finally {
      _isPublishing = false;
      notifyListeners();
    }
  }

  @override
  void dispose() {
    _newsSub?.cancel();
    super.dispose();
  }
}
