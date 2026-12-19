import 'dart:typed_data';

import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_storage/firebase_storage.dart';

import '../core/constants/app_constants.dart';
import '../models/news_post.dart';

class NewsService {
  final FirebaseFirestore _firestore = FirebaseFirestore.instance;
  final FirebaseStorage _storage = FirebaseStorage.instance;

  /// Streams active news posts where `expireAt > now` (15-day auto-expiry).
  /// Optionally filters by [mandal] when it is not 'All'.
  Stream<List<NewsPost>> streamActiveNews({String mandal = AppConstants.allMandals}) {
    final now = Timestamp.now();
    Query<Map<String, dynamic>> query = _firestore
        .collection(AppConstants.newsPostsCollection)
        .where('expireAt', isGreaterThan: now);

    if (mandal != AppConstants.allMandals) {
      query = query.where('mandal', isEqualTo: mandal);
    }

    return query
        .orderBy('expireAt', descending: true)
        .snapshots()
        .map((snapshot) => snapshot.docs.map(NewsPost.fromFirestore).toList());
  }

  /// Publishes a news post with 15-day expiry (`expireAt = createdAt + 15 days`).
  Future<NewsPost> publishNewsPost({
    required String headline,
    required String bodyText,
    required Uint8List imageBytes,
    required String district,
    required String mandal,
    required String reporterName,
    required String reporterPhone,
  }) async {
    final docRef =
        _firestore.collection(AppConstants.newsPostsCollection).doc();
    final postId = docRef.id;

    final storageRef = _storage
        .ref()
        .child('${AppConstants.newsStorageFolder}/$postId.jpg');
    await storageRef.putData(
      imageBytes,
      SettableMetadata(contentType: 'image/jpeg'),
    );
    final imageUrl = await storageRef.getDownloadURL();

    final now = DateTime.now();
    final createdAt = Timestamp.fromDate(now);
    final expireAt = Timestamp.fromDate(
      now.add(const Duration(days: AppConstants.newsExpiryDays)),
    );

    final post = NewsPost(
      postId: postId,
      headline: headline.trim(),
      bodyText: bodyText.trim(),
      imageUrl: imageUrl,
      district: district,
      mandal: mandal,
      reporterName: reporterName,
      reporterPhone: reporterPhone,
      createdAt: createdAt,
      expireAt: expireAt,
    );

    await docRef.set(post.toMap());
    return post;
  }
}
