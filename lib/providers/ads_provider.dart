import 'package:flutter/foundation.dart';

import '../core/constants/app_constants.dart';
import '../models/ad_model.dart';
import '../services/neon_api_service.dart';

class AdsProvider extends ChangeNotifier {
  final NeonApiService? _neonApi;
  final bool isDemoMode;

  String _currentMandal = AppConstants.allMandals;
  List<AdModel> _feedAds = [];
  List<AdModel> _allAds = [];
  bool _isSubmitting = false;
  String? _errorMessage;

  AdsProvider({
    this._neonApi,
    this.isDemoMode = false,
  }) {
    if (isDemoMode) {
      _seedDemoAds();
      _applyDemoFeedFilter();
    } else if (_neonApi != null) {
      refreshFeedAds();
    }
  }

  bool get isNeonMode => _neonApi != null;
  List<AdModel> get feedAds => _feedAds;
  List<AdModel> get bannerAds =>
      _feedAds.where((a) => !a.isFullPage).toList();
  List<AdModel> get fullPageAds =>
      _feedAds.where((a) => a.isFullPage).toList();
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
        createdAt: DateTime.now(),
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
    }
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
    }
  }

  Future<bool> createAd({
    required Uint8List bannerImageBytes,
    required String title,
    required String clickUrl,
    required String targetMandal,
    String adType = 'standard',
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
          adType: adType,
          isActive: isActive,
          createdAt: DateTime.now(),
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
          adType: adType,
          isActive: isActive,
        );
        _allAds = [ad, ..._allAds];
        await refreshFeedAds();
        return true;
      }

      return false;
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
        _allAds = _allAds.map((a) => a.adId == adId ? updated : a).toList();
        await refreshFeedAds();
        notifyListeners();
      } catch (e) {
        _errorMessage = e.toString().replaceFirst('Exception: ', '');
        notifyListeners();
      }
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
    }
  }
}
