import 'dart:async';

import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:flutter/foundation.dart';

import '../core/constants/app_constants.dart';
import '../models/ad_model.dart';
import '../services/ads_service.dart';
import '../services/neon_api_service.dart';

class AdsProvider extends ChangeNotifier {
  final AdsService? _adsService;
  final NeonApiService? _neonApi;
  final bool isDemoMode;

  StreamSubscription<List<AdModel>>? _feedAdsSub;
  StreamSubscription<List<AdModel>>? _adminAdsSub;

  String _currentMandal = AppConstants.allMandals;
  List<AdModel> _feedAds = [];
  List<AdModel> _allAds = [];
  bool _isSubmitting = false;
  String? _errorMessage;

  AdsProvider({
    AdsService? adsService,
    NeonApiService? neonApi,
    this.isDemoMode = false,
  })  : _neonApi = neonApi,
        _adsService =
            (isDemoMode || neonApi != null) ? null : (adsService ?? AdsService()) {
    if (isDemoMode) {
      _seedDemoAds();
      _applyDemoFeedFilter();
    } else if (_neonApi != null) {
      refreshFeedAds();
    } else {
      _subscribeFeedAds();
    }
  }

  bool get isNeonMode => _neonApi != null;
  List<AdModel> get feedAds => _feedAds;
  List<AdModel> get allAds => _allAds;
  bool get isSubmitting => _isSubmitting;
  String? get errorMessage => _errorMessage;

  void _seedDemoAds() {
    _allAds = [
      AdModel(
        adId: 'demo-ad-1',
        imageUrl: '',
        title: 'శ్రీ సాయి మొబైల్స్ & ఎలక్ట్రానిక్స్ - ప్రత్యేక ఆఫర్!',
        clickUrl: 'https://wa.me/919876543210',
        targetMandal: AppConstants.allMandals,
        isActive: true,
        createdAt: Timestamp.now(),
      ),
      AdModel(
        adId: 'demo-ad-2',
        imageUrl: '',
        title: 'అనకాపల్లి జ్యువెలర్స్ - బంగారంపై తగ్గింపు',
        clickUrl: 'tel:+919876543210',
        targetMandal: 'అనకాపల్లి',
        isActive: true,
        createdAt: Timestamp.now(),
      ),
    ];
  }

  void _applyDemoFeedFilter() {
    _feedAds = _allAds.where((ad) {
      if (!ad.isActive) return false;
      if (_currentMandal == AppConstants.allMandals) return true;
      return ad.targetMandal == AppConstants.allMandals ||
          ad.targetMandal == _currentMandal;
    }).toList();
  }

  Future<void> refreshFeedAds() async {
    if (!isNeonMode) return;
    try {
      _feedAds = await _neonApi!.fetchFeedAds(mandal: _currentMandal);
      notifyListeners();
    } catch (e) {
      _errorMessage = e.toString().replaceFirst('Exception: ', '');
      notifyListeners();
    }
  }

  void updateMandalFilter(String mandal) {
    if (_currentMandal == mandal) return;
    _currentMandal = mandal;
    if (isDemoMode) {
      _applyDemoFeedFilter();
      notifyListeners();
    } else if (isNeonMode) {
      refreshFeedAds();
    } else {
      _subscribeFeedAds();
    }
  }

  void _subscribeFeedAds() {
    final service = _adsService;
    if (service == null) return;
    _feedAdsSub?.cancel();
    _feedAdsSub = service.streamActiveAdsForMandal(_currentMandal).listen(
      (ads) {
        _feedAds = ads;
        notifyListeners();
      },
      onError: (Object error) {
        _errorMessage = error.toString();
        notifyListeners();
      },
    );
  }

  Future<void> subscribeAdminAds() async {
    if (isDemoMode) {
      notifyListeners();
      return;
    }
    if (isNeonMode) {
      try {
        _allAds = await _neonApi!.fetchAllAdminAds();
        notifyListeners();
      } catch (e) {
        _errorMessage = e.toString().replaceFirst('Exception: ', '');
        notifyListeners();
      }
      return;
    }
    if (_adminAdsSub != null) return;
    _adminAdsSub = _adsService!.streamAllAds().listen(
      (ads) {
        _allAds = ads;
        notifyListeners();
      },
      onError: (Object error) {
        _errorMessage = error.toString();
        notifyListeners();
      },
    );
  }

  void unsubscribeAdminAds() {
    _adminAdsSub?.cancel();
    _adminAdsSub = null;
    if (!isDemoMode && !isNeonMode) {
      _allAds = [];
    }
  }

  Future<bool> createAd({
    required Uint8List bannerImageBytes,
    required String title,
    required String clickUrl,
    required String targetMandal,
    required bool isActive,
  }) async {
    _isSubmitting = true;
    _errorMessage = null;
    notifyListeners();
    try {
      if (isDemoMode) {
        final dataUrl = Uri.dataFromBytes(
          bannerImageBytes,
          mimeType: 'image/jpeg',
        ).toString();
        final ad = AdModel(
          adId: 'demo-ad-${DateTime.now().millisecondsSinceEpoch}',
          imageUrl: dataUrl,
          title: title.trim(),
          clickUrl: clickUrl.trim(),
          targetMandal: targetMandal,
          isActive: isActive,
          createdAt: Timestamp.now(),
        );
        _allAds.insert(0, ad);
        _applyDemoFeedFilter();
        return true;
      }

      if (isNeonMode) {
        final ad = await _neonApi!.createAd(
          bannerImageBytes: bannerImageBytes,
          title: title,
          clickUrl: clickUrl,
          targetMandal: targetMandal,
          isActive: isActive,
        );
        _allAds = [ad, ..._allAds];
        await refreshFeedAds();
        return true;
      }

      await _adsService!.createAd(
        bannerImageBytes: bannerImageBytes,
        title: title,
        clickUrl: clickUrl,
        targetMandal: targetMandal,
        isActive: isActive,
      );
      return true;
    } catch (e) {
      _errorMessage = e.toString().replaceFirst('Exception: ', '');
      return false;
    } finally {
      _isSubmitting = false;
      notifyListeners();
    }
  }

  Future<void> toggleAdStatus(String adId, bool isActive) async {
    if (isDemoMode) {
      _allAds = _allAds
          .map((a) => a.adId == adId ? a.copyWith(isActive: isActive) : a)
          .toList();
      _applyDemoFeedFilter();
      notifyListeners();
      return;
    }
    if (isNeonMode) {
      try {
        final updated = await _neonApi!.toggleAdStatus(adId, isActive);
        _allAds = _allAds
            .map((a) => a.adId == adId ? updated : a)
            .toList();
        await refreshFeedAds();
        notifyListeners();
      } catch (e) {
        _errorMessage = e.toString().replaceFirst('Exception: ', '');
        notifyListeners();
      }
      return;
    }
    try {
      await _adsService!.toggleAdStatus(adId, isActive);
    } catch (e) {
      _errorMessage = e.toString();
      notifyListeners();
    }
  }

  Future<void> deleteAd(String adId) async {
    if (isDemoMode) {
      _allAds.removeWhere((a) => a.adId == adId);
      _applyDemoFeedFilter();
      notifyListeners();
      return;
    }
    if (isNeonMode) {
      try {
        await _neonApi!.deleteAd(adId);
        _allAds.removeWhere((a) => a.adId == adId);
        await refreshFeedAds();
        notifyListeners();
      } catch (e) {
        _errorMessage = e.toString().replaceFirst('Exception: ', '');
        notifyListeners();
      }
      return;
    }
    try {
      await _adsService!.deleteAd(adId);
    } catch (e) {
      _errorMessage = e.toString();
      notifyListeners();
    }
  }

  @override
  void dispose() {
    _feedAdsSub?.cancel();
    _adminAdsSub?.cancel();
    super.dispose();
  }
}
