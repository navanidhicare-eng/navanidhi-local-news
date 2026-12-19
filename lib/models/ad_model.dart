import 'package:cloud_firestore/cloud_firestore.dart';

class AdModel {
  final String adId;
  final String imageUrl;
  final String title;
  final String clickUrl;
  final String targetMandal; // 'All' or specific mandal name
  final bool isActive;
  final Timestamp createdAt;

  const AdModel({
    required this.adId,
    required this.imageUrl,
    required this.title,
    required this.clickUrl,
    required this.targetMandal,
    required this.isActive,
    required this.createdAt,
  });

  factory AdModel.fromMap(Map<String, dynamic> map, {String? docId}) {
    return AdModel(
      adId: (map['adId'] as String?) ?? docId ?? '',
      imageUrl: (map['imageUrl'] as String?) ?? '',
      title: (map['title'] as String?) ?? '',
      clickUrl: (map['clickUrl'] as String?) ?? '',
      targetMandal: (map['targetMandal'] as String?) ?? 'All',
      isActive: (map['isActive'] as bool?) ?? true,
      createdAt: (map['createdAt'] as Timestamp?) ?? Timestamp.now(),
    );
  }

  factory AdModel.fromFirestore(DocumentSnapshot<Map<String, dynamic>> doc) {
    final data = doc.data() ?? <String, dynamic>{};
    return AdModel.fromMap(data, docId: doc.id);
  }

  Map<String, dynamic> toMap() {
    return {
      'adId': adId,
      'imageUrl': imageUrl,
      'title': title,
      'clickUrl': clickUrl,
      'targetMandal': targetMandal,
      'isActive': isActive,
      'createdAt': createdAt,
    };
  }

  AdModel copyWith({
    String? adId,
    String? imageUrl,
    String? title,
    String? clickUrl,
    String? targetMandal,
    bool? isActive,
    Timestamp? createdAt,
  }) {
    return AdModel(
      adId: adId ?? this.adId,
      imageUrl: imageUrl ?? this.imageUrl,
      title: title ?? this.title,
      clickUrl: clickUrl ?? this.clickUrl,
      targetMandal: targetMandal ?? this.targetMandal,
      isActive: isActive ?? this.isActive,
      createdAt: createdAt ?? this.createdAt,
    );
  }
}
