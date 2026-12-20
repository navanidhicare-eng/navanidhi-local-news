import 'package:flutter/foundation.dart';
import 'package:image/image.dart' as img;

class ImageCompressHelper {
  ImageCompressHelper._();

  static Uint8List _compressSync(Uint8List rawBytes) {
    final decoded = img.decodeImage(rawBytes);
    if (decoded == null) return rawBytes;

    const maxWidth = 1080;
    final resized = decoded.width > maxWidth
        ? img.copyResize(decoded, width: maxWidth)
        : decoded;

    final jpg = img.encodeJpg(resized, quality: 70);
    return Uint8List.fromList(jpg);
  }

  /// Resizes & compresses [rawBytes] (max width 1080px, JPEG quality 70).
  static Future<Uint8List> compressToJpegBytes(Uint8List rawBytes) async {
    return kIsWeb
        ? _compressSync(rawBytes)
        : await compute(_compressSync, rawBytes);
  }

  /// Resizes & compresses [rawBytes] (max width 1080px, JPEG quality 70)
  /// and returns an HTML Data URI (`data:image/jpeg;base64,...`).
  static Future<String> compressToDataUri(Uint8List rawBytes) async {
    final compressed = await compressToJpegBytes(rawBytes);
    return Uri.dataFromBytes(compressed, mimeType: 'image/jpeg').toString();
  }
}
