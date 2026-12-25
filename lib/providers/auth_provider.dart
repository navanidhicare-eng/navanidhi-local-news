import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

import '../core/constants/app_constants.dart';
import '../models/user_model.dart';
import '../services/neon_api_service.dart';

class AppAuthProvider extends ChangeNotifier {
  static const _tokenKey = 'navanidhi_jwt_token';
  static const _profileKey = 'navanidhi_user_profile';
  static const _secureStorage = FlutterSecureStorage();

  final NeonApiService? _neonApi;
  final bool isDemoMode;

  UserModel? _userProfile;
  bool _isInitializing = false;
  bool _isLoading = false;
  String? _errorMessage;

  AppAuthProvider({
    this._neonApi,
    this.isDemoMode = false,
  }) {
    if (isDemoMode) {
      _userProfile = const UserModel(
        uid: 'demo-user-1',
        name: 'ప్రసాద్ (Demo)',
        designation: 'News Reporter',
        phone: '9876543210',
        photoUrl: '',
        district: 'అనకాపల్లి',
        mandal: 'అనకాపల్లి',
        role: AppConstants.roleAdmin,
        isSubscribed: true,
      );
    } else if (_neonApi != null) {
      _isInitializing = true;
      _restoreSession();
    }
  }

  Future<void> _cacheProfile(UserModel? user) async {
    try {
      if (user == null) {
        await _secureStorage.delete(key: _profileKey);
      } else {
        await _secureStorage.write(
          key: _profileKey,
          value: jsonEncode(user.toMap()),
        );
      }
    } catch (_) {}
  }

  Future<void> _restoreSession() async {
    try {
      final token = await _secureStorage.read(key: _tokenKey);
      if (token == null || token.isEmpty) {
        _isInitializing = false;
        notifyListeners();
        return;
      }
      _neonApi!.setAuthToken(token);

      final cachedRaw = await _secureStorage.read(key: _profileKey);
      if (cachedRaw != null && cachedRaw.isNotEmpty) {
        try {
          final map = jsonDecode(cachedRaw) as Map<String, dynamic>;
          _userProfile = UserModel.fromMap(map);
          _isInitializing = false;
          notifyListeners();
        } catch (_) {}
      }

      final fresh = await _neonApi.refreshCurrentUser();
      _userProfile = fresh;
      await _cacheProfile(fresh);
    } catch (e) {
      final msg = e.toString().toLowerCase();
      final isAuthRejected =
          msg.contains('401') ||
          msg.contains('unauthorized') ||
          msg.contains('invalid token') ||
          msg.contains('user not found');
      if (_userProfile == null || isAuthRejected) {
        _neonApi?.setAuthToken(null);
        _userProfile = null;
        await _secureStorage.delete(key: _tokenKey).catchError((_) {});
        await _secureStorage.delete(key: _profileKey).catchError((_) {});
      }
    } finally {
      _isInitializing = false;
      notifyListeners();
    }
  }

  bool get isNeonMode => _neonApi != null;
  UserModel? get userProfile => _userProfile;
  bool get isInitializing => _isInitializing;
  bool get isAuthenticated => _userProfile != null;
  bool get isAdmin => _userProfile?.isAdmin ?? false;
  bool get isLoading => _isLoading;
  String? get errorMessage => _errorMessage;

  void toggleDemoRole() {
    if (!isDemoMode || _userProfile == null) return;
    final nextRole = _userProfile!.isAdmin
        ? AppConstants.roleReporter
        : AppConstants.roleAdmin;
    _userProfile = _userProfile!.copyWith(role: nextRole);
    notifyListeners();
  }

  void loginDemoAs(String role) {
    if (!isDemoMode) return;
    final isAdm = role == AppConstants.roleAdmin;
    _userProfile = UserModel(
      uid: isAdm ? 'demo-admin-1' : 'demo-reporter-1',
      name: isAdm ? 'Admin Owner' : 'Sri nidhi',
      designation: isAdm ? 'Chief Editor (Admin)' : 'News Reporter',
      phone: '9948884677',
      photoUrl: '',
      district: AppConstants.districts.first,
      mandal: AppConstants.mandals.first,
      role: isAdm ? AppConstants.roleAdmin : AppConstants.roleReporter,
      isSubscribed: isAdm,
      subscriptionExpiry:
          isAdm ? DateTime.now().add(const Duration(days: 365)) : null,
    );
    notifyListeners();
  }

  Future<bool> verifyAndActivateSubscription({
    required String orderId,
    required String paymentPlan,
  }) async {
    final current = _userProfile;
    if (current == null) return false;

    if (isNeonMode) {
      _setLoading(true);
      _errorMessage = null;
      try {
        _userProfile = await _neonApi!.verifyAndActivateSubscription(
          orderId: orderId,
          paymentPlan: paymentPlan,
        );
        return true;
      } catch (e) {
        _errorMessage = e.toString().replaceFirst('Exception: ', '');
        return false;
      } finally {
        _setLoading(false);
      }
    }

    if (isDemoMode) {
      _userProfile = current.copyWith(
        isSubscribed: true,
        paymentPlan: paymentPlan,
        subscriptionExpiry: DateTime.now().add(
          Duration(days: paymentPlan == 'yearly' ? 365 : 30),
        ),
      );
      notifyListeners();
      return true;
    }

    return false;
  }

  Future<bool> signIn(String email, String password) async {
    if (isDemoMode) {
      _userProfile = UserModel(
        uid: 'demo-user-1',
        name: email.split('@').first,
        designation: 'News Reporter',
        phone: '9876543210',
        photoUrl: '',
        district: AppConstants.districts.first,
        mandal: AppConstants.mandals.first,
        role: AppConstants.roleAdmin,
      );
      notifyListeners();
      return true;
    }

    if (isNeonMode) {
      _setLoading(true);
      _errorMessage = null;
      try {
        _userProfile = await _neonApi!.login(email, password);
        final token = _neonApi.authToken;
        if (token != null && token.isNotEmpty) {
          await _secureStorage.write(key: _tokenKey, value: token);
        }
        await _cacheProfile(_userProfile);
        return true;
      } catch (e) {
        _errorMessage = e.toString().replaceFirst('Exception: ', '');
        return false;
      } finally {
        _setLoading(false);
      }
    }

    return false;
  }

  Future<bool> precheckRegistration({
    required String email,
    required String district,
    required String mandal,
    required String accountType,
  }) async {
    _errorMessage = null;
    if (!isNeonMode) return true;
    _setLoading(true);
    try {
      await _neonApi!.precheckRegistration(
        email: email,
        district: district,
        mandal: mandal,
        accountType: accountType,
      );
      return true;
    } catch (e) {
      _errorMessage = e.toString().replaceFirst('Exception: ', '');
      return false;
    } finally {
      _setLoading(false);
    }
  }

  Future<Map<String, dynamic>> createCashfreeOrder({
    required String accountType,
    required String paymentPlan,
    String? district,
    String? mandal,
    required String customerName,
    required String customerEmail,
    required String customerPhone,
    Map<String, dynamic>? registration,
    Uint8List? livePhotoBytes,
    Uint8List? aadharFrontBytes,
    Uint8List? aadharBackBytes,
  }) async {
    if (!isNeonMode) {
      throw Exception('Cashfree online payment requires live backend mode');
    }
    return _neonApi!.createCashfreeOrder(
      accountType: accountType,
      paymentPlan: paymentPlan,
      district: district,
      mandal: mandal,
      customerName: customerName,
      customerEmail: customerEmail,
      customerPhone: customerPhone,
      customerId: _userProfile?.uid,
      registration: registration,
      livePhotoBytes: livePhotoBytes,
      aadharFrontBytes: aadharFrontBytes,
      aadharBackBytes: aadharBackBytes,
    );
  }

  Future<Map<String, dynamic>> checkCashfreeOrderStatus(String orderId) async {
    if (!isNeonMode) {
      return {'orderId': orderId, 'paid': true, 'orderStatus': 'PAID'};
    }
    return _neonApi!.checkCashfreeOrderStatus(orderId);
  }

  Future<bool> register({
    required String email,
    required String password,
    required String name,
    required String designation,
    required String phone,
    required String district,
    required String mandal,
    Uint8List? livePhotoBytes,
    Uint8List? aadharFrontBytes,
    Uint8List? aadharBackBytes,
    String? paymentOrderId,
    String paymentPlan = 'monthly',
    String accountType = 'reporter',
    String customBrandName = '',
  }) async {
    if (isDemoMode) {
      _userProfile = UserModel(
        uid: 'demo-user-1',
        name: name.trim(),
        designation:
            designation.trim().isEmpty ? 'News Reporter' : designation.trim(),
        phone: phone.trim(),
        photoUrl: '',
        district: district,
        mandal: mandal,
        role: AppConstants.roleReporter,
        paymentPlan: paymentPlan,
        isSubscribed: true,
        approvalStatus: accountType == 'poster_maker' ? 'approved' : 'pending',
        accountType: accountType,
        customBrandName: customBrandName,
      );
      notifyListeners();
      return true;
    }

    if (isNeonMode) {
      _setLoading(true);
      _errorMessage = null;
      try {
        _userProfile = await _neonApi!.register(
          email: email,
          password: password,
          name: name,
          designation: designation,
          phone: phone,
          district: district,
          mandal: mandal,
          livePhotoBytes: livePhotoBytes,
          aadharFrontBytes: aadharFrontBytes,
          aadharBackBytes: aadharBackBytes,
          paymentOrderId: paymentOrderId,
          paymentPlan: paymentPlan,
          accountType: accountType,
          customBrandName: customBrandName,
        );
        final token = _neonApi.authToken;
        if (token != null && token.isNotEmpty) {
          await _secureStorage.write(key: _tokenKey, value: token);
        }
        await _cacheProfile(_userProfile);
        return true;
      } catch (e) {
        _errorMessage = e.toString().replaceFirst('Exception: ', '');
        return false;
      } finally {
        _setLoading(false);
      }
    }

    return false;
  }

  Future<bool> updateProfile({
    required String name,
    required String designation,
    required String phone,
    required String district,
    required String mandal,
    Uint8List? newPhotoBytes,
    String? customBrandName,
  }) async {
    final current = _userProfile;
    if (current == null) return false;

    if (isDemoMode) {
      final photoUrl = newPhotoBytes != null
          ? Uri.dataFromBytes(newPhotoBytes, mimeType: 'image/jpeg').toString()
          : current.photoUrl;
      _userProfile = current.copyWith(
        name: name.trim(),
        designation: designation.trim(),
        phone: phone.trim(),
        district: district,
        mandal: mandal,
        photoUrl: photoUrl,
        customBrandName: customBrandName?.trim() ?? current.customBrandName,
      );
      notifyListeners();
      return true;
    }

    if (isNeonMode) {
      _setLoading(true);
      _errorMessage = null;
      try {
        _userProfile = await _neonApi!.updateProfile(
          name: name,
          designation: designation,
          phone: phone,
          district: district,
          mandal: mandal,
          newPhotoBytes: newPhotoBytes,
          customBrandName: customBrandName,
        );
        await _cacheProfile(_userProfile);
        return true;
      } catch (e) {
        _errorMessage = e.toString().replaceFirst('Exception: ', '');
        return false;
      } finally {
        _setLoading(false);
      }
    }

    return false;
  }

  Future<void> refreshProfile() async {
    if (!isNeonMode || _userProfile == null) return;
    _setLoading(true);
    try {
      _userProfile = await _neonApi!.refreshCurrentUser();
      await _cacheProfile(_userProfile);
    } catch (e) {
      _errorMessage = e.toString().replaceFirst('Exception: ', '');
    } finally {
      _setLoading(false);
    }
  }

  Future<void> signOut() async {
    if (isNeonMode) {
      _neonApi!.setAuthToken(null);
      await _secureStorage.delete(key: _tokenKey).catchError((_) {});
      await _secureStorage.delete(key: _profileKey).catchError((_) {});
    }
    _userProfile = null;
    notifyListeners();
  }

  void clearError() {
    _errorMessage = null;
    notifyListeners();
  }

  void _setLoading(bool value) {
    _isLoading = value;
    notifyListeners();
  }
}
