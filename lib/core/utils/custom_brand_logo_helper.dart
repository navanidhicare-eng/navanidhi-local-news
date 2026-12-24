import 'dart:io';

import 'package:flutter/foundation.dart';
import 'package:path_provider/path_provider.dart';

class CustomBrandLogoHelper {
  CustomBrandLogoHelper._();

  static final ValueNotifier<Uint8List?> currentLogoBytes =
      ValueNotifier<Uint8List?>(null);
  static String? _loadedUid;

  static Future<File> _logoFile(String uid) async {
    final dir = await getApplicationDocumentsDirectory();
    final safeUid = uid.replaceAll(RegExp(r'[^a-zA-Z0-9_-]'), '_');
    return File('${dir.path}/poster_brand_logo_$safeUid.png');
  }

  static Future<Uint8List?> loadLogoBytes(String uid, {bool force = false}) async {
    if (kIsWeb || uid.isEmpty) {
      currentLogoBytes.value = null;
      return null;
    }
    if (!force && _loadedUid == uid && currentLogoBytes.value != null) {
      return currentLogoBytes.value;
    }
    _loadedUid = uid;
    try {
      final f = await _logoFile(uid);
      if (await f.exists()) {
        final bytes = await f.readAsBytes();
        currentLogoBytes.value = bytes;
        return bytes;
      }
    } catch (_) {}
    currentLogoBytes.value = null;
    return null;
  }

  static Future<void> saveLogoBytes(String uid, Uint8List bytes) async {
    _loadedUid = uid;
    currentLogoBytes.value = bytes;
    if (kIsWeb || uid.isEmpty) return;
    final f = await _logoFile(uid);
    await f.writeAsBytes(bytes, flush: true);
  }

  static Future<void> deleteLogo(String uid) async {
    _loadedUid = uid;
    currentLogoBytes.value = null;
    if (kIsWeb || uid.isEmpty) return;
    try {
      final f = await _logoFile(uid);
      if (await f.exists()) {
        await f.delete();
      }
    } catch (_) {}
  }
}
