import 'dart:typed_data';

import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_storage/firebase_storage.dart';

import '../core/constants/app_constants.dart';
import '../models/ad_model.dart';

class AdsService {
  final FirebaseFirestore _firestore = FirebaseFirestore.instance;
  final FirebaseStorage _storage = FirebaseStorage.instance;

  /// Streams active ads (`isActive == true`) matching 'All' or [selectedMandal].
  Stream<List<AdModel>> streamActiveAdsForMandal(String selectedMandal) {
    Query<Map<String, dynamic>> query = _firestore
        .collection(AppConstants.adsCollection)
        .where('isActive', isEqualTo: true);

    if (selectedMandal != AppConstants.allMandals) {
      query = query.where(
        'targetMandal',
        whereIn: [AppConstants.allMandals, selectedMandal],
      );
    }

    return query
        .orderBy('createdAt', descending: true)
        .snapshots()
        .map((snap) => snap.docs.map(AdModel.fromFirestore).toList());
  }

  /// Streams all ads for the Admin Ads Management screen.
  Stream<List<AdModel>> streamAllAds() {
    return _firestore
        .collection(AppConstants.adsCollection)
        .orderBy('createdAt', descending: true)
        .snapshots()
        .map((snap) => snap.docs.map(AdModel.fromFirestore).toList());
  }

  /// Uploads banner image to `/ads/{adId}.jpg` and creates the Firestore ad doc.
  Future<AdModel> createAd({
    required Uint8List bannerImageBytes,
    required String title,
    required String clickUrl,
    required String targetMandal,
    required bool isActive,
  }) async {
    final docRef = _firestore.collection(AppConstants.adsCollection).doc();
    final adId = docRef.id;

    final storageRef = _storage
        .ref()
        .child('${AppConstants.adsStorageFolder}/$adId.jpg');
    await storageRef.putData(
      bannerImageBytes,
      SettableMetadata(contentType: 'image/jpeg'),
    );
    final imageUrl = await storageRef.getDownloadURL();

    final ad = AdModel(
      adId: adId,
      imageUrl: imageUrl,
      title: title.trim(),
      clickUrl: clickUrl.trim(),
      targetMandal: targetMandal,
      isActive: isActive,
      createdAt: Timestamp.now(),
    );

    await docRef.set(ad.toMap());
    return ad;
  }

  Future<void> toggleAdStatus(String adId, bool isActive) async {
    await _firestore
        .collection(AppConstants.adsCollection)
        .doc(adId)
        .update({'isActive': isActive});
  }

  Future<void> deleteAd(String adId) async {
    await _firestore.collection(AppConstants.adsCollection).doc(adId).delete();
    try {
      await _storage
          .ref()
          .child('${AppConstants.adsStorageFolder}/$adId.jpg')
          .delete();
    } on FirebaseException catch (e) {
      if (e.code != 'object-not-found') rethrow;
    }
  }
}
