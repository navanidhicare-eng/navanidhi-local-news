import 'dart:async';

import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/foundation.dart';

import '../core/constants/app_constants.dart';
import '../models/user_model.dart';
import '../services/auth_service.dart';
import '../services/neon_api_service.dart';

class AppAuthProvider extends ChangeNotifier {
  final AuthService? _authService;
  final NeonApiService? _neonApi;
  final bool isDemoMode;

  StreamSubscription<User?>? _authSub;
  StreamSubscription<UserModel?>? _profileSub;

  User? _firebaseUser;
  UserModel? _userProfile;
  bool _isLoading = false;
  String? _errorMessage;

  AppAuthProvider({
    AuthService? authService,
    NeonApiService? neonApi,
    this.isDemoMode = false,
  })  : _neonApi = neonApi,
        _authService =
            (isDemoMode || neonApi != null) ? null : (authService ?? AuthService()) {
    if (isDemoMode) {
      _userProfile = UserModel(
        uid: 'demo-user-1',
        name: 'ప్రసాద్ (Demo)',
        designation: 'News Reporter',
        phone: '9876543210',
        photoUrl: '',
        district: AppConstants.districts.first,
        mandal: AppConstants.mandals.first,
        role: AppConstants.roleAdmin,
        isSubscribed: true,
      );
    } else if (_neonApi == null) {
      _listenAuth();
    }
  }

  bool get isNeonMode => _neonApi != null;
  User? get firebaseUser => _firebaseUser;
  UserModel? get userProfile => _userProfile;
  bool get isAuthenticated =>
      (isDemoMode || isNeonMode) ? _userProfile != null : _firebaseUser != null;
  bool get isAdmin => _userProfile?.isAdmin ?? false;
  bool get isLoading => _isLoading;
  String? get errorMessage => _errorMessage;

  /// Allows toggling between 'admin' and 'reporter' in Local Demo Mode.
  void toggleDemoRole() {
    if (!isDemoMode || _userProfile == null) return;
    final nextRole = _userProfile!.isAdmin
        ? AppConstants.roleReporter
        : AppConstants.roleAdmin;
    _userProfile = _userProfile!.copyWith(role: nextRole);
    notifyListeners();
  }

  /// One-tap demo login as either 'reporter' or 'admin' when in Local Demo Mode.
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
      subscriptionExpiry: isAdm
          ? Timestamp.fromDate(DateTime.now().add(const Duration(days: 365)))
          : null,
    );
    notifyListeners();
  }

  Future<bool> activateSubscription({required bool isYearly}) async {
    final current = _userProfile;
    if (current == null) return false;

    if (isNeonMode) {
      _setLoading(true);
      _errorMessage = null;
      try {
        _userProfile = await _neonApi!.activateSubscription(isYearly: isYearly);
        return true;
      } catch (e) {
        _errorMessage = e.toString();
        return false;
      } finally {
        _setLoading(false);
      }
    }

    final expiryDate = DateTime.now().add(
      Duration(days: isYearly ? 365 : 30),
    );
    final expiryTs = Timestamp.fromDate(expiryDate);

    if (isDemoMode) {
      _userProfile = current.copyWith(
        isSubscribed: true,
        subscriptionExpiry: expiryTs,
      );
      notifyListeners();
      return true;
    }

    _setLoading(true);
    _errorMessage = null;
    try {
      await FirebaseFirestore.instance
          .collection(AppConstants.usersCollection)
          .doc(current.uid)
          .update({
        'isSubscribed': true,
        'subscriptionExpiry': expiryTs,
      });
      return true;
    } catch (e) {
      _errorMessage = e.toString();
      return false;
    } finally {
      _setLoading(false);
    }
  }

  void _listenAuth() {
    final service = _authService;
    if (service == null) return;
    _authSub = service.authStateChanges.listen((user) {
      _firebaseUser = user;
      _profileSub?.cancel();
      if (user == null) {
        _userProfile = null;
        notifyListeners();
      } else {
        _profileSub = service.streamUserProfile(user.uid).listen(
          (profile) {
            _userProfile = profile;
            notifyListeners();
          },
          onError: (Object error) {
            _errorMessage = error.toString();
            notifyListeners();
          },
        );
      }
    });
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
        return true;
      } catch (e) {
        _errorMessage = e.toString().replaceFirst('Exception: ', '');
        return false;
      } finally {
        _setLoading(false);
      }
    }

    _setLoading(true);
    _errorMessage = null;
    try {
      await _authService!.signInWithEmail(email, password);
      return true;
    } on FirebaseAuthException catch (e) {
      _errorMessage = e.message ?? 'Sign in failed';
      return false;
    } catch (e) {
      _errorMessage = e.toString();
      return false;
    } finally {
      _setLoading(false);
    }
  }

  Future<bool> register({
    required String email,
    required String password,
    required String name,
    required String designation,
    required String phone,
    required String district,
    required String mandal,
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
        );
        return true;
      } catch (e) {
        _errorMessage = e.toString().replaceFirst('Exception: ', '');
        return false;
      } finally {
        _setLoading(false);
      }
    }

    _setLoading(true);
    _errorMessage = null;
    try {
      await _authService!.registerWithEmail(
        email: email,
        password: password,
        name: name,
        designation: designation,
        phone: phone,
        district: district,
        mandal: mandal,
      );
      return true;
    } on FirebaseAuthException catch (e) {
      _errorMessage = e.message ?? 'Registration failed';
      return false;
    } catch (e) {
      _errorMessage = e.toString();
      return false;
    } finally {
      _setLoading(false);
    }
  }

  Future<bool> updateProfile({
    required String name,
    required String designation,
    required String phone,
    required String district,
    required String mandal,
    Uint8List? newPhotoBytes,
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
        );
        return true;
      } catch (e) {
        _errorMessage = e.toString().replaceFirst('Exception: ', '');
        return false;
      } finally {
        _setLoading(false);
      }
    }

    _setLoading(true);
    _errorMessage = null;
    try {
      await _authService!.updateProfile(
        current: current,
        name: name,
        designation: designation,
        phone: phone,
        district: district,
        mandal: mandal,
        newPhotoBytes: newPhotoBytes,
      );
      return true;
    } catch (e) {
      _errorMessage = e.toString();
      return false;
    } finally {
      _setLoading(false);
    }
  }

  Future<void> signOut() async {
    if (isDemoMode) {
      _userProfile = null;
      notifyListeners();
      return;
    }
    if (isNeonMode) {
      _neonApi!.setAuthToken(null);
      _userProfile = null;
      notifyListeners();
      return;
    }
    await _authService!.signOut();
  }

  void clearError() {
    _errorMessage = null;
    notifyListeners();
  }

  void _setLoading(bool value) {
    _isLoading = value;
    notifyListeners();
  }

  @override
  void dispose() {
    _authSub?.cancel();
    _profileSub?.cancel();
    super.dispose();
  }
}
