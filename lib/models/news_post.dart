import 'package:cloud_firestore/cloud_firestore.dart';

class NewsPost {
  final String postId;
  final String headline;
  final String bodyText;
  final String imageUrl;
  final String district;
  final String mandal;
  final String reporterName;
  final String reporterPhone;
  final Timestamp createdAt;
  final Timestamp expireAt;

  const NewsPost({
    required this.postId,
    required this.headline,
    required this.bodyText,
    required this.imageUrl,
    required this.district,
    required this.mandal,
    required this.reporterName,
    required this.reporterPhone,
    required this.createdAt,
    required this.expireAt,
  });

  factory NewsPost.fromMap(Map<String, dynamic> map, {String? docId}) {
    final now = Timestamp.now();
    final created = (map['createdAt'] as Timestamp?) ?? now;
    final defaultExpire = Timestamp.fromDate(
      created.toDate().add(const Duration(days: 15)),
    );

    return NewsPost(
      postId: (map['postId'] as String?) ?? docId ?? '',
      headline: (map['headline'] as String?) ?? '',
      bodyText: (map['bodyText'] as String?) ?? '',
      imageUrl: (map['imageUrl'] as String?) ?? '',
      district: (map['district'] as String?) ?? '',
      mandal: (map['mandal'] as String?) ?? '',
      reporterName: (map['reporterName'] as String?) ?? '',
      reporterPhone: (map['reporterPhone'] as String?) ?? '',
      createdAt: created,
      expireAt: (map['expireAt'] as Timestamp?) ?? defaultExpire,
    );
  }

  factory NewsPost.fromFirestore(DocumentSnapshot<Map<String, dynamic>> doc) {
    final data = doc.data() ?? <String, dynamic>{};
    return NewsPost.fromMap(data, docId: doc.id);
  }

  Map<String, dynamic> toMap() {
    return {
      'postId': postId,
      'headline': headline,
      'bodyText': bodyText,
      'imageUrl': imageUrl,
      'district': district,
      'mandal': mandal,
      'reporterName': reporterName,
      'reporterPhone': reporterPhone,
      'createdAt': createdAt,
      'expireAt': expireAt,
    };
  }
}
