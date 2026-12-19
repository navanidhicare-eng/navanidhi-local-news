import 'dart:typed_data';

import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:firebase_storage/firebase_storage.dart';

import '../core/constants/app_constants.dart';
import '../models/user_model.dart';

class AuthService {
  final FirebaseAuth _auth = FirebaseAuth.instance;
  final FirebaseFirestore _firestore = FirebaseFirestore.instance;
  final FirebaseStorage _storage = FirebaseStorage.instance;

  Stream<User?> get authStateChanges => _auth.authStateChanges();

  User? get currentFirebaseUser => _auth.currentUser;

  Stream<UserModel?> streamUserProfile(String uid) {
    return _firestore
        .collection(AppConstants.usersCollection)
        .doc(uid)
        .snapshots()
        .map((doc) {
      if (!doc.exists) return null;
      return UserModel.fromFirestore(doc);
    });
  }

  Future<UserModel?> signInWithEmail(String email, String password) async {
    final cred = await _auth.signInWithEmailAndPassword(
      email: email.trim(),
      password: password,
    );
    final user = cred.user;
    if (user == null) return null;

    final doc = await _firestore
        .collection(AppConstants.usersCollection)
        .doc(user.uid)
        .get();
    if (!doc.exists) {
      final newUser = UserModel(
        uid: user.uid,
        name: user.displayName ?? 'Reporter',
        designation: 'News Reporter',
        phone: user.phoneNumber ?? '',
        photoUrl: '',
        district: AppConstants.districts.first,
        mandal: AppConstants.mandals.first,
        role: AppConstants.roleReporter,
      );
      await _firestore
          .collection(AppConstants.usersCollection)
          .doc(user.uid)
          .set(newUser.toMap());
      return newUser;
    }
    return UserModel.fromFirestore(doc);
  }

  Future<UserModel> registerWithEmail({
    required String email,
    required String password,
    required String name,
    required String designation,
    required String phone,
    required String district,
    required String mandal,
  }) async {
    final cred = await _auth.createUserWithEmailAndPassword(
      email: email.trim(),
      password: password,
    );
    final user = cred.user!;
    await user.updateDisplayName(name.trim());

    final newUser = UserModel(
      uid: user.uid,
      name: name.trim(),
      designation: designation.trim().isEmpty ? 'News Reporter' : designation.trim(),
      phone: phone.trim(),
      photoUrl: '',
      district: district,
      mandal: mandal,
      role: AppConstants.roleReporter,
      isSubscribed: false,
    );

    await _firestore
        .collection(AppConstants.usersCollection)
        .doc(user.uid)
        .set(newUser.toMap());

    return newUser;
  }

  Future<void> updateProfile({
    required UserModel current,
    required String name,
    required String designation,
    required String phone,
    required String district,
    required String mandal,
    Uint8List? newPhotoBytes,
  }) async {
    var photoUrl = current.photoUrl;
    if (newPhotoBytes != null) {
      final ref = _storage
          .ref()
          .child('${AppConstants.profilesStorageFolder}/${current.uid}/avatar.jpg');
      await ref.putData(
        newPhotoBytes,
        SettableMetadata(contentType: 'image/jpeg'),
      );
      photoUrl = await ref.getDownloadURL();
    }

    await _firestore
        .collection(AppConstants.usersCollection)
        .doc(current.uid)
        .update({
      'name': name.trim(),
      'designation': designation.trim(),
      'phone': phone.trim(),
      'district': district,
      'mandal': mandal,
      'photoUrl': photoUrl,
    });
  }

  Future<void> signOut() async {
    await _auth.signOut();
  }
}
