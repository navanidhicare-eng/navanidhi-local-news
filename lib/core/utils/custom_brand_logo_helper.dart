import 'dart:io';

import 'package:flutter/foundation.dart';
import 'package:path_provider/path_provider.dart';

class CustomBrandLogoHelper {
  CustomBrandLogoHelper._();

  static final ValueNotifier<int> logoVersion = ValueNotifier<int>(0);

  static Future<File> _logoFile(String uid) async {
    final dir = await getApplicationDocumentsDirectory();
    final safeUid = uid.replaceAll(RegExp(r'[^a-zA-Z0-9_-]'), '_');
    return File('${dir.path}/poster_brand_logo_$safeUid.png');
  }

  static Future<Uint8List?> loadLogoBytes(String uid) async {
    if (kIsWeb || uid.isEmpty) return null;
    try {
      final f = await _logoFile(uid);
      if (await f.exists()) {
        return await f.readAsBytes();
      }
    } catch (_) {}
    return null;
  }

  static Future<void> saveLogoBytes(String uid, Uint8List bytes) async {
    if (kIsWeb || uid.isEmpty) return;
    final f = await _logoFile(uid);
    await f.writeAsBytes(bytes, flush: true);
    logoVersion.value++;
  }

  static Future<void> deleteLogo(String uid) async {
    if (kIsWeb || uid.isEmpty) return;
    try {
      final f = await _logoFile(uid);
      if (await f.exists()) {
        await f.delete();
      }
    } catch (_) {}
    logoVersion.value++;
  }
}
