import 'dart:convert';
import 'dart:typed_data';

import 'package:http/http.dart' as http;

import '../core/constants/app_constants.dart';
import '../core/utils/image_compress_helper.dart';
import '../models/ad_model.dart';
import '../models/location_item.dart';
import '../models/news_post.dart';
import '../models/user_model.dart';

class NewsPageResult {
  final List<NewsPost> posts;
  final String? nextCursor;
  final bool hasMore;

  const NewsPageResult({
    required this.posts,
    required this.nextCursor,
    required this.hasMore,
  });
}

class NeonApiService {
  final String baseUrl;
  String? _authToken;

  NeonApiService({String? baseUrl})
      : baseUrl = baseUrl ?? AppConstants.neonApiBaseUrl;

  String? get authToken => _authToken;

  void setAuthToken(String? token) {
    _authToken = token;
  }

  Map<String, String> _headers({bool withAuth = false}) {
    final headers = <String, String>{'Content-Type': 'application/json'};
    if (withAuth && _authToken != null && _authToken!.isNotEmpty) {
      headers['Authorization'] = 'Bearer $_authToken';
    }
    return headers;
  }

  UserModel _userFromJson(Map<String, dynamic> json) {
    return UserModel(
      uid: (json['uid'] as String?) ?? '',
      name: (json['name'] as String?) ?? '',
      designation: (json['designation'] as String?) ?? 'News Reporter',
      phone: (json['phone'] as String?) ?? '',
      photoUrl: (json['photoUrl'] as String?) ?? '',
      district: (json['district'] as String?) ?? '',
      mandal: (json['mandal'] as String?) ?? '',
      role: (json['role'] as String?) ?? AppConstants.roleReporter,
      isSubscribed: (json['isSubscribed'] as bool?) ?? false,
      subscriptionExpiry: parseDateTime(json['subscriptionExpiry']),
      aadharFrontUrl: (json['aadharFrontUrl'] as String?) ?? '',
      aadharBackUrl: (json['aadharBackUrl'] as String?) ?? '',
      paymentProofUrl: (json['paymentProofUrl'] as String?) ?? '',
      paymentPlan: (json['paymentPlan'] as String?) ?? 'monthly',
      approvalStatus: (json['approvalStatus'] as String?) ?? 'approved',
      accountType: (json['accountType'] as String?) ?? 'reporter',
      customBrandName: (json['customBrandName'] as String?) ?? '',
    );
  }

  NewsPost _newsFromJson(Map<String, dynamic> json) {
    return NewsPost(
      postId: (json['postId'] as String?) ?? '',
      reporterUid: (json['reporterUid'] as String?) ?? '',
      headline: (json['headline'] as String?) ?? '',
      subHeading: (json['subHeading'] as String?) ?? '',
      bodyText: (json['bodyText'] as String?) ?? '',
      imageUrl: (json['imageUrl'] as String?) ?? '',
      district: (json['district'] as String?) ?? '',
      mandal: (json['mandal'] as String?) ?? '',
      reporterName: (json['reporterName'] as String?) ?? '',
      reporterPhone: (json['reporterPhone'] as String?) ?? '',
      reporterPhotoUrl: (json['reporterPhotoUrl'] as String?) ?? '',
      template: (json['template'] as String?) ?? 'paperCut',
      brandName: (json['brandName'] as String?) ?? '',
      isPublicFeed: (json['isPublicFeed'] as bool?) ?? true,
      viewsCount: (json['viewsCount'] as num?)?.toInt() ?? 0,
      createdAt: parseDateTime(json['createdAt']) ?? DateTime.now(),
      expireAt: parseDateTime(json['expireAt']) ?? DateTime.now(),
    );
  }

  AdModel _adFromJson(Map<String, dynamic> json) {
    final rawExtra = json['extraImages'] as List<dynamic>? ?? const [];
    return AdModel(
      adId: (json['adId'] as String?) ?? '',
      imageUrl: (json['imageUrl'] as String?) ?? '',
      title: (json['title'] as String?) ?? '',
      clickUrl: (json['clickUrl'] as String?) ?? '',
      targetMandal: (json['targetMandal'] as String?) ?? AppConstants.allMandals,
      adType: (json['adType'] as String?) ?? 'standard',
      showAfterNews: (json['showAfterNews'] as num?)?.toInt() ?? 4,
      extraImages: rawExtra.map((e) => e.toString()).toList(),
      isActive: (json['isActive'] as bool?) ?? true,
      createdAt: parseDateTime(json['createdAt']) ?? DateTime.now(),
    );
  }

  Map<String, dynamic> _decodeOrThrow(http.Response res) {
    final data = jsonDecode(res.body) as Map<String, dynamic>;
    if (res.statusCode >= 400) {
      throw Exception(data['error'] ?? 'Request failed (${res.statusCode})');
    }
    return data;
  }

  Future<String> _uploadImageToR2({
    required Uint8List rawBytes,
    required String scope,
    bool withAuth = true,
  }) async {
    final compressed = await ImageCompressHelper.compressToJpegBytes(rawBytes);
    try {
      final presignRes = await http.post(
        Uri.parse('$baseUrl/media/presign'),
        headers: _headers(withAuth: withAuth),
        body: jsonEncode({
          'scope': scope,
          'contentType': 'image/jpeg',
        }),
      );
      final presign = _decodeOrThrow(presignRes);
      final uploadUrl = presign['uploadUrl'] as String? ?? '';
      if (uploadUrl.isNotEmpty) {
        final putRes = await http.put(
          Uri.parse(uploadUrl),
          headers: {'Content-Type': 'image/jpeg'},
          body: compressed,
        );
        if (putRes.statusCode >= 200 && putRes.statusCode < 300) {
          final storedRef = presign['storedRef'] as String? ?? '';
          final publicUrl = presign['publicUrl'] as String? ?? '';
          return storedRef.isNotEmpty ? storedRef : publicUrl;
        }
      }
    } catch (_) {
      // Fall back to server-side R2 proxy when browser CORS blocks direct R2 PUT.
    }

    final headers = <String, String>{'Content-Type': 'image/jpeg'};
    if (withAuth && _authToken != null && _authToken!.isNotEmpty) {
      headers['Authorization'] = 'Bearer $_authToken';
    }
    final fallbackRes = await http.post(
      Uri.parse('$baseUrl/media/upload?scope=$scope'),
      headers: headers,
      body: compressed,
    );
    final data = _decodeOrThrow(fallbackRes);
    final storedRef = data['storedRef'] as String? ?? '';
    final publicUrl = data['publicUrl'] as String? ?? '';
    return storedRef.isNotEmpty ? storedRef : publicUrl;
  }

  Future<UserModel> register({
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
    final uploads = await Future.wait<String>([
      livePhotoBytes != null
          ? _uploadImageToR2(rawBytes: livePhotoBytes, scope: 'kyc', withAuth: false)
          : Future.value(''),
      aadharFrontBytes != null
          ? _uploadImageToR2(rawBytes: aadharFrontBytes, scope: 'kyc', withAuth: false)
          : Future.value(''),
      aadharBackBytes != null
          ? _uploadImageToR2(rawBytes: aadharBackBytes, scope: 'kyc', withAuth: false)
          : Future.value(''),
    ]);
    final photoUrl = uploads[0];
    final aadharFrontUrl = uploads[1];
    final aadharBackUrl = uploads[2];

    final res = await http.post(
      Uri.parse('$baseUrl/auth/register'),
      headers: _headers(),
      body: jsonEncode({
        'email': email,
        'password': password,
        'name': name,
        'designation': designation,
        'phone': phone,
        'district': district,
        'mandal': mandal,
        'photoUrl': photoUrl,
        'aadharFrontUrl': aadharFrontUrl,
        'aadharBackUrl': aadharBackUrl,
        'paymentOrderId': paymentOrderId ?? '',
        'paymentPlan': paymentPlan,
        'termsAccepted': true,
        'privacyAccepted': true,
        'termsVersion': 'v1.0',
        'accountType': accountType,
        'customBrandName': customBrandName,
      }),
    );
    final data = _decodeOrThrow(res);
    _authToken = data['token'] as String?;
    return _userFromJson(data['user'] as Map<String, dynamic>);
  }

  Future<void> precheckRegistration({
    required String email,
    required String district,
    required String mandal,
    required String accountType,
  }) async {
    final res = await http.post(
      Uri.parse('$baseUrl/auth/precheck-registration'),
      headers: _headers(),
      body: jsonEncode({
        'email': email.trim(),
        'district': district,
        'mandal': mandal,
        'accountType': accountType,
      }),
    );
    _decodeOrThrow(res);
  }

  Future<Map<String, dynamic>> createCashfreeOrder({
    required String accountType,
    required String paymentPlan,
    String? district,
    String? mandal,
    required String customerName,
    required String customerEmail,
    required String customerPhone,
    String? customerId,
    Map<String, dynamic>? registration,
    Uint8List? livePhotoBytes,
    Uint8List? aadharFrontBytes,
    Uint8List? aadharBackBytes,
  }) async {
    Map<String, dynamic>? regPayload = registration == null
        ? null
        : Map<String, dynamic>.from(registration);
    if (regPayload != null) {
      final uploads = await Future.wait<String>([
        livePhotoBytes != null
            ? _uploadImageToR2(rawBytes: livePhotoBytes, scope: 'kyc', withAuth: false)
            : Future.value((regPayload['photoUrl'] as String?) ?? ''),
        aadharFrontBytes != null
            ? _uploadImageToR2(rawBytes: aadharFrontBytes, scope: 'kyc', withAuth: false)
            : Future.value((regPayload['aadharFrontUrl'] as String?) ?? ''),
        aadharBackBytes != null
            ? _uploadImageToR2(rawBytes: aadharBackBytes, scope: 'kyc', withAuth: false)
            : Future.value((regPayload['aadharBackUrl'] as String?) ?? ''),
      ]);
      regPayload['photoUrl'] = uploads[0];
      regPayload['aadharFrontUrl'] = uploads[1];
      regPayload['aadharBackUrl'] = uploads[2];
    }

    final res = await http.post(
      Uri.parse('$baseUrl/payments/create-order'),
      headers: _headers(),
      body: jsonEncode({
        'accountType': accountType,
        'paymentPlan': paymentPlan,
        'district': ?district,
        'mandal': ?mandal,
        'customerName': customerName,
        'customerEmail': customerEmail,
        'customerPhone': customerPhone,
        'customerId': ?customerId,
        'registration': ?regPayload,
      }),
    );
    return _decodeOrThrow(res);
  }

  Future<Map<String, dynamic>> checkCashfreeOrderStatus(String orderId) async {
    final res = await http.get(
      Uri.parse('$baseUrl/payments/status/${Uri.encodeComponent(orderId)}'),
      headers: _headers(),
    );
    return _decodeOrThrow(res);
  }

  Future<UserModel> verifyAndActivateSubscription({
    required String orderId,
    required String paymentPlan,
  }) async {
    final res = await http.post(
      Uri.parse('$baseUrl/payments/verify-and-activate'),
      headers: _headers(withAuth: true),
      body: jsonEncode({
        'orderId': orderId,
        'paymentPlan': paymentPlan,
      }),
    );
    final data = _decodeOrThrow(res);
    return _userFromJson(data['user'] as Map<String, dynamic>);
  }

  Future<UserModel> refreshCurrentUser() async {
    final res = await http.get(
      Uri.parse('$baseUrl/auth/me'),
      headers: _headers(withAuth: true),
    );
    final data = _decodeOrThrow(res);
    return _userFromJson(data['user'] as Map<String, dynamic>);
  }

  Future<UserModel> login(String email, String password) async {
    final res = await http.post(
      Uri.parse('$baseUrl/auth/login'),
      headers: _headers(),
      body: jsonEncode({'email': email, 'password': password}),
    );
    final data = _decodeOrThrow(res);
    _authToken = data['token'] as String?;
    return _userFromJson(data['user'] as Map<String, dynamic>);
  }

  Future<UserModel> updateProfile({
    required String name,
    required String designation,
    required String phone,
    required String district,
    required String mandal,
    Uint8List? newPhotoBytes,
    String? customBrandName,
  }) async {
    final photoUrl = newPhotoBytes != null
        ? await ImageCompressHelper.compressToDataUri(newPhotoBytes)
        : null;
    final res = await http.put(
      Uri.parse('$baseUrl/auth/profile'),
      headers: _headers(withAuth: true),
      body: jsonEncode({
        'name': name,
        'designation': designation,
        'phone': phone,
        'district': district,
        'mandal': mandal,
        'photoUrl': ?photoUrl,
        'customBrandName': ?customBrandName,
      }),
    );
    final data = _decodeOrThrow(res);
    return _userFromJson(data['user'] as Map<String, dynamic>);
  }

  Future<UserModel> activateSubscription({required bool isYearly}) async {
    final res = await http.post(
      Uri.parse('$baseUrl/auth/subscription'),
      headers: _headers(withAuth: true),
      body: jsonEncode({'isYearly': isYearly}),
    );
    final data = _decodeOrThrow(res);
    return _userFromJson(data['user'] as Map<String, dynamic>);
  }

  Future<NewsPageResult> fetchNewsPage({
    String mandal = AppConstants.allMandals,
    String? reporterUid,
    String? cursor,
    int limit = 10,
  }) async {
    final qp = <String, String>{
      'mandal': mandal,
      'limit': limit.toString(),
    };
    if (reporterUid != null && reporterUid.isNotEmpty) {
      qp['reporterUid'] = reporterUid;
    }
    if (cursor != null && cursor.isNotEmpty) {
      qp['cursor'] = cursor;
    }
    final uri = Uri.parse('$baseUrl/news').replace(queryParameters: qp);
    final res = await http.get(uri, headers: _headers());
    final data = _decodeOrThrow(res);
    final list = (data['posts'] as List<dynamic>? ?? []);
    return NewsPageResult(
      posts: list.map((e) => _newsFromJson(e as Map<String, dynamic>)).toList(),
      nextCursor: data['nextCursor'] as String?,
      hasMore: (data['hasMore'] as bool?) ?? false,
    );
  }

  Future<List<NewsPost>> fetchNews({String mandal = AppConstants.allMandals}) async {
    final page = await fetchNewsPage(mandal: mandal, limit: 20);
    return page.posts;
  }

  Future<NewsPost?> fetchPostById(String postId) async {
    final res = await http.get(
      Uri.parse('$baseUrl/news/$postId'),
      headers: _headers(),
    );
    if (res.statusCode >= 400) return null;
    final data = jsonDecode(res.body) as Map<String, dynamic>;
    final raw = data['post'];
    if (raw is! Map<String, dynamic>) return null;
    return _newsFromJson(raw);
  }

  Future<NewsPost> publishNews({
    required String headline,
    String subHeading = '',
    required String bodyText,
    required Uint8List imageBytes,
    required String district,
    required String mandal,
    required String reporterName,
    required String reporterPhone,
    String template = 'paperCut',
  }) async {
    final imageUrl = await _uploadImageToR2(
      rawBytes: imageBytes,
      scope: 'news',
      withAuth: true,
    );
    final res = await http.post(
      Uri.parse('$baseUrl/news'),
      headers: _headers(withAuth: true),
      body: jsonEncode({
        'headline': headline,
        'subHeading': subHeading,
        'bodyText': bodyText,
        'imageUrl': imageUrl,
        'district': district,
        'mandal': mandal,
        'reporterName': reporterName,
        'reporterPhone': reporterPhone,
        'template': template,
      }),
    );
    final data = _decodeOrThrow(res);
    return _newsFromJson(data['post'] as Map<String, dynamic>);
  }

  Future<int?> incrementNewsView(String postId) async {
    final res = await http.post(
      Uri.parse('$baseUrl/news/$postId/view'),
      headers: _headers(),
    );
    if (res.statusCode >= 400) return null;
    final data = jsonDecode(res.body) as Map<String, dynamic>;
    return (data['viewsCount'] as num?)?.toInt();
  }

  Future<List<AdModel>> fetchFeedAds({String mandal = AppConstants.allMandals}) async {
    final uri = Uri.parse('$baseUrl/ads').replace(
      queryParameters: {'mandal': mandal},
    );
    final res = await http.get(uri, headers: _headers());
    final data = _decodeOrThrow(res);
    final list = (data['ads'] as List<dynamic>? ?? []);
    return list.map((e) => _adFromJson(e as Map<String, dynamic>)).toList();
  }

  Future<List<AdModel>> fetchAllAdminAds() async {
    final res = await http.get(
      Uri.parse('$baseUrl/admin/ads'),
      headers: _headers(withAuth: true),
    );
    final data = _decodeOrThrow(res);
    final list = (data['ads'] as List<dynamic>? ?? []);
    return list.map((e) => _adFromJson(e as Map<String, dynamic>)).toList();
  }

  Future<AdModel> createAd({
    required Uint8List bannerImageBytes,
    required String title,
    required String clickUrl,
    required String targetMandal,
    String adType = 'banner',
    required bool isActive,
  }) async {
    final imageUrl = await _uploadImageToR2(
      rawBytes: bannerImageBytes,
      scope: 'ad',
      withAuth: true,
    );
    final res = await http.post(
      Uri.parse('$baseUrl/admin/ads'),
      headers: _headers(withAuth: true),
      body: jsonEncode({
        'imageUrl': imageUrl,
        'title': title,
        'clickUrl': clickUrl,
        'targetMandal': targetMandal,
        'adType': adType,
        'isActive': isActive,
      }),
    );
    final data = _decodeOrThrow(res);
    return _adFromJson(data['ad'] as Map<String, dynamic>);
  }

  Future<AdModel> toggleAdStatus(String adId, bool isActive) async {
    final res = await http.patch(
      Uri.parse('$baseUrl/admin/ads/$adId'),
      headers: _headers(withAuth: true),
      body: jsonEncode({'isActive': isActive}),
    );
    final data = _decodeOrThrow(res);
    return _adFromJson(data['ad'] as Map<String, dynamic>);
  }

  Future<void> deleteAd(String adId) async {
    final res = await http.delete(
      Uri.parse('$baseUrl/admin/ads/$adId'),
      headers: _headers(withAuth: true),
    );
    _decodeOrThrow(res);
  }

  Future<({int monthly, int yearly, int posterMonthly, int posterYearly})>
      fetchPlanPrices() async {
    final res = await http.get(
      Uri.parse('$baseUrl/settings/plans'),
      headers: _headers(),
    );
    final data = _decodeOrThrow(res);
    return (
      monthly: (data['monthlyPrice'] as num?)?.toInt() ?? 99,
      yearly: (data['yearlyPrice'] as num?)?.toInt() ?? 999,
      posterMonthly: (data['posterMonthlyPrice'] as num?)?.toInt() ?? 99,
      posterYearly: (data['posterYearlyPrice'] as num?)?.toInt() ?? 999,
    );
  }

  Future<({String version, int buildNumber, String apkUrl, bool forceUpdate})>
      fetchLatestAppVersion() async {
    final res = await http.get(
      Uri.parse('$baseUrl/app/version'),
      headers: _headers(),
    );
    final data = _decodeOrThrow(res);
    return (
      version: (data['version'] as String?) ?? '1.0.0',
      buildNumber: (data['buildNumber'] as num?)?.toInt() ?? 1,
      apkUrl: (data['apkUrl'] as String?) ?? '',
      forceUpdate: data['forceUpdate'] == true,
    );
  }

  Future<List<LocationItem>> fetchLocations({String? availableFor}) async {
    final uri = Uri.parse('$baseUrl/locations').replace(
      queryParameters: availableFor != null && availableFor.isNotEmpty
          ? {'availableFor': availableFor}
          : null,
    );
    final res = await http.get(uri, headers: _headers());
    final data = _decodeOrThrow(res);
    final list = (data['locations'] as List<dynamic>? ?? []);
    return list
        .map((e) => LocationItem.fromJson(e as Map<String, dynamic>))
        .toList();
  }

  Future<LocationItem> addLocation({
    required String district,
    required String mandal,
  }) async {
    final res = await http.post(
      Uri.parse('$baseUrl/admin/locations'),
      headers: _headers(withAuth: true),
      body: jsonEncode({'district': district, 'mandal': mandal}),
    );
    final data = _decodeOrThrow(res);
    return LocationItem.fromJson(data['location'] as Map<String, dynamic>);
  }

  Future<void> deleteLocation(String id) async {
    final res = await http.delete(
      Uri.parse('$baseUrl/admin/locations/$id'),
      headers: _headers(withAuth: true),
    );
    _decodeOrThrow(res);
  }
}
