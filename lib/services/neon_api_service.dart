import 'dart:convert';
import 'dart:typed_data';

import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:http/http.dart' as http;

import '../core/constants/app_constants.dart';
import '../core/utils/image_compress_helper.dart';
import '../models/ad_model.dart';
import '../models/location_item.dart';
import '../models/news_post.dart';
import '../models/user_model.dart';

class NeonApiService {
  final String baseUrl;
  String? _authToken;

  NeonApiService({this.baseUrl = AppConstants.neonApiBaseUrl});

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

  Timestamp? _parseTimestamp(dynamic value) {
    if (value == null) return null;
    if (value is Timestamp) return value;
    if (value is String && value.isNotEmpty) {
      final dt = DateTime.tryParse(value);
      if (dt != null) return Timestamp.fromDate(dt);
    }
    return null;
  }

  UserModel _userFromJson(Map<String, dynamic> json) {
    return UserModel(
      uid: (json['uid'] as String?) ?? '',
      name: (json['name'] as String?) ?? '',
      designation: (json['designation'] as String?) ?? 'News Reporter',
      phone: (json['phone'] as String?) ?? '',
      photoUrl: (json['photoUrl'] as String?) ?? '',
      district: (json['district'] as String?) ?? AppConstants.districts.first,
      mandal: (json['mandal'] as String?) ?? AppConstants.mandals.first,
      role: (json['role'] as String?) ?? AppConstants.roleReporter,
      isSubscribed: (json['isSubscribed'] as bool?) ?? false,
      subscriptionExpiry: _parseTimestamp(json['subscriptionExpiry']),
    );
  }

  NewsPost _newsFromJson(Map<String, dynamic> json) {
    return NewsPost(
      postId: (json['postId'] as String?) ?? '',
      headline: (json['headline'] as String?) ?? '',
      bodyText: (json['bodyText'] as String?) ?? '',
      imageUrl: (json['imageUrl'] as String?) ?? '',
      district: (json['district'] as String?) ?? '',
      mandal: (json['mandal'] as String?) ?? '',
      reporterName: (json['reporterName'] as String?) ?? '',
      reporterPhone: (json['reporterPhone'] as String?) ?? '',
      createdAt: _parseTimestamp(json['createdAt']) ?? Timestamp.now(),
      expireAt: _parseTimestamp(json['expireAt']) ?? Timestamp.now(),
    );
  }

  AdModel _adFromJson(Map<String, dynamic> json) {
    return AdModel(
      adId: (json['adId'] as String?) ?? '',
      imageUrl: (json['imageUrl'] as String?) ?? '',
      title: (json['title'] as String?) ?? '',
      clickUrl: (json['clickUrl'] as String?) ?? '',
      targetMandal: (json['targetMandal'] as String?) ?? AppConstants.allMandals,
      isActive: (json['isActive'] as bool?) ?? true,
      createdAt: _parseTimestamp(json['createdAt']) ?? Timestamp.now(),
    );
  }

  Map<String, dynamic> _decodeOrThrow(http.Response res) {
    final data = jsonDecode(res.body) as Map<String, dynamic>;
    if (res.statusCode >= 400) {
      throw Exception(data['error'] ?? 'Request failed (${res.statusCode})');
    }
    return data;
  }

  Future<UserModel> register({
    required String email,
    required String password,
    required String name,
    required String designation,
    required String phone,
    required String district,
    required String mandal,
  }) async {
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
      }),
    );
    final data = _decodeOrThrow(res);
    _authToken = data['token'] as String?;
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

  Future<List<NewsPost>> fetchNews({String mandal = AppConstants.allMandals}) async {
    final uri = Uri.parse('$baseUrl/news').replace(
      queryParameters: {'mandal': mandal},
    );
    final res = await http.get(uri, headers: _headers());
    final data = _decodeOrThrow(res);
    final list = (data['posts'] as List<dynamic>? ?? []);
    return list
        .map((e) => _newsFromJson(e as Map<String, dynamic>))
        .toList();
  }

  Future<NewsPost> publishNews({
    required String headline,
    required String bodyText,
    required Uint8List imageBytes,
    required String district,
    required String mandal,
    required String reporterName,
    required String reporterPhone,
  }) async {
    final imageUrl = await ImageCompressHelper.compressToDataUri(imageBytes);
    final res = await http.post(
      Uri.parse('$baseUrl/news'),
      headers: _headers(withAuth: true),
      body: jsonEncode({
        'headline': headline,
        'bodyText': bodyText,
        'imageUrl': imageUrl,
        'district': district,
        'mandal': mandal,
        'reporterName': reporterName,
        'reporterPhone': reporterPhone,
      }),
    );
    final data = _decodeOrThrow(res);
    return _newsFromJson(data['post'] as Map<String, dynamic>);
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
    required bool isActive,
  }) async {
    final imageUrl =
        await ImageCompressHelper.compressToDataUri(bannerImageBytes);
    final res = await http.post(
      Uri.parse('$baseUrl/admin/ads'),
      headers: _headers(withAuth: true),
      body: jsonEncode({
        'imageUrl': imageUrl,
        'title': title,
        'clickUrl': clickUrl,
        'targetMandal': targetMandal,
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

  Future<List<LocationItem>> fetchLocations() async {
    final res = await http.get(
      Uri.parse('$baseUrl/locations'),
      headers: _headers(),
    );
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
