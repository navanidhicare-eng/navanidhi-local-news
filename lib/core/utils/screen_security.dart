import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';

class ScreenSecurity {
  ScreenSecurity._();

  static const MethodChannel _channel =
      MethodChannel('com.example.telugu_news_poster/security');

  /// Enables Android FLAG_SECURE to block screenshots and screen recording.
  static Future<void> enableSecureScreen() async {
    if (kIsWeb || defaultTargetPlatform != TargetPlatform.android) return;
    try {
      await _channel.invokeMethod<void>('enableSecureScreen');
    } catch (_) {
      // Ignore on unsupported platforms/tests.
    }
  }

  /// Clears Android FLAG_SECURE (e.g., when user wants to download/share own poster).
  static Future<void> disableSecureScreen() async {
    if (kIsWeb || defaultTargetPlatform != TargetPlatform.android) return;
    try {
      await _channel.invokeMethod<void>('disableSecureScreen');
    } catch (_) {
      // Ignore on unsupported platforms/tests.
    }
  }
}
