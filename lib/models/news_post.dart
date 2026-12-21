import 'user_model.dart';

class NewsPost {
  final String postId;
  final String reporterUid;
  final String headline;
  final String subHeading;
  final String bodyText;
  final String imageUrl;
  final String district;
  final String mandal;
  final String reporterName;
  final String reporterPhone;
  final String reporterPhotoUrl;
  final String template;
  final String brandName;
  final bool isPublicFeed;
  final int viewsCount;
  final DateTime createdAt;
  final DateTime expireAt;

  const NewsPost({
    required this.postId,
    this.reporterUid = '',
    required this.headline,
    this.subHeading = '',
    required this.bodyText,
    required this.imageUrl,
    required this.district,
    required this.mandal,
    required this.reporterName,
    required this.reporterPhone,
    this.reporterPhotoUrl = '',
    this.template = 'paperCut',
    this.brandName = '',
    this.isPublicFeed = true,
    this.viewsCount = 0,
    required this.createdAt,
    required this.expireAt,
  });

  String get displayBrand =>
      brandName.isNotEmpty ? brandName : 'నవనిధి లోకల్ న్యూస్';

  factory NewsPost.fromMap(Map<String, dynamic> map, {String? docId}) {
    final now = DateTime.now();
    final created = parseDateTime(map['createdAt']) ?? now;
    final defaultExpire = created.add(const Duration(days: 15));

    return NewsPost(
      postId: (map['postId'] as String?) ?? docId ?? '',
      reporterUid: (map['reporterUid'] as String?) ?? '',
      headline: (map['headline'] as String?) ?? '',
      subHeading: (map['subHeading'] as String?) ?? '',
      bodyText: (map['bodyText'] as String?) ?? '',
      imageUrl: (map['imageUrl'] as String?) ?? '',
      district: (map['district'] as String?) ?? '',
      mandal: (map['mandal'] as String?) ?? '',
      reporterName: (map['reporterName'] as String?) ?? '',
      reporterPhone: (map['reporterPhone'] as String?) ?? '',
      reporterPhotoUrl: (map['reporterPhotoUrl'] as String?) ?? '',
      template: (map['template'] as String?) ?? 'paperCut',
      brandName: (map['brandName'] as String?) ?? '',
      isPublicFeed: (map['isPublicFeed'] as bool?) ?? true,
      viewsCount: (map['viewsCount'] as num?)?.toInt() ?? 0,
      createdAt: created,
      expireAt: parseDateTime(map['expireAt']) ?? defaultExpire,
    );
  }

  Map<String, dynamic> toMap() {
    return {
      'postId': postId,
      'headline': headline,
      'subHeading': subHeading,
      'bodyText': bodyText,
      'imageUrl': imageUrl,
      'district': district,
      'mandal': mandal,
      'reporterName': reporterName,
      'reporterPhone': reporterPhone,
      'template': template,
      'brandName': brandName,
      'isPublicFeed': isPublicFeed,
      'viewsCount': viewsCount,
      'createdAt': createdAt.toIso8601String(),
      'expireAt': expireAt.toIso8601String(),
    };
  }

  NewsPost copyWith({int? viewsCount}) {
    return NewsPost(
      postId: postId,
      headline: headline,
      subHeading: subHeading,
      bodyText: bodyText,
      imageUrl: imageUrl,
      district: district,
      mandal: mandal,
      reporterName: reporterName,
      reporterPhone: reporterPhone,
      template: template,
      brandName: brandName,
      isPublicFeed: isPublicFeed,
      viewsCount: viewsCount ?? this.viewsCount,
      createdAt: createdAt,
      expireAt: expireAt,
    );
  }
}
