import 'user_model.dart';

class AdModel {
  final String adId;
  final String imageUrl;
  final String title;
  final String clickUrl;
  final String targetMandal; // 'All' or specific mandal name
  final String adType; // 'standard', 'slider', or 'fullpage'
  final int showAfterNews; // insert after N news posts
  final List<String> extraImages; // up to 3 extra images for slider ads (4 total)
  final bool isActive;
  final DateTime createdAt;

  const AdModel({
    required this.adId,
    required this.imageUrl,
    required this.title,
    required this.clickUrl,
    required this.targetMandal,
    this.adType = 'standard',
    this.showAfterNews = 4,
    this.extraImages = const [],
    required this.isActive,
    required this.createdAt,
  });

  bool get isFullPage => adType == 'fullpage';
  bool get isSlider => adType == 'slider';

  List<String> get allImages => [
        if (imageUrl.isNotEmpty) imageUrl,
        ...extraImages.where((e) => e.isNotEmpty),
      ];

  factory AdModel.fromMap(Map<String, dynamic> map, {String? docId}) {
    final rawExtra = map['extraImages'] as List<dynamic>? ?? const [];
    return AdModel(
      adId: (map['adId'] as String?) ?? docId ?? '',
      imageUrl: (map['imageUrl'] as String?) ?? '',
      title: (map['title'] as String?) ?? '',
      clickUrl: (map['clickUrl'] as String?) ?? '',
      targetMandal: (map['targetMandal'] as String?) ?? 'All',
      adType: (map['adType'] as String?) ?? 'standard',
      showAfterNews: (map['showAfterNews'] as num?)?.toInt() ?? 4,
      extraImages: rawExtra.map((e) => e.toString()).toList(),
      isActive: (map['isActive'] as bool?) ?? true,
      createdAt: parseDateTime(map['createdAt']) ?? DateTime.now(),
    );
  }

  Map<String, dynamic> toMap() {
    return {
      'adId': adId,
      'imageUrl': imageUrl,
      'title': title,
      'clickUrl': clickUrl,
      'targetMandal': targetMandal,
      'adType': adType,
      'showAfterNews': showAfterNews,
      'extraImages': extraImages,
      'isActive': isActive,
      'createdAt': createdAt.toIso8601String(),
    };
  }

  AdModel copyWith({
    String? adId,
    String? imageUrl,
    String? title,
    String? clickUrl,
    String? targetMandal,
    String? adType,
    int? showAfterNews,
    List<String>? extraImages,
    bool? isActive,
    DateTime? createdAt,
  }) {
    return AdModel(
      adId: adId ?? this.adId,
      imageUrl: imageUrl ?? this.imageUrl,
      title: title ?? this.title,
      clickUrl: clickUrl ?? this.clickUrl,
      targetMandal: targetMandal ?? this.targetMandal,
      adType: adType ?? this.adType,
      showAfterNews: showAfterNews ?? this.showAfterNews,
      extraImages: extraImages ?? this.extraImages,
      isActive: isActive ?? this.isActive,
      createdAt: createdAt ?? this.createdAt,
    );
  }
}
