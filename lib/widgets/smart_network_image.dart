import 'package:flutter/foundation.dart';
import 'package:material_ui/material_ui.dart';

/// Returns an [ImageProvider] that supports both `data:` URIs (Android/iOS/Web)
/// and standard `http://` / `https://` URLs.
ImageProvider? smartImageProvider(String url) {
  if (url.isEmpty) return null;
  if (url.startsWith('data:')) {
    final bytes = Uri.tryParse(url)?.data?.contentAsBytes();
    if (bytes != null && bytes.isNotEmpty) {
      return MemoryImage(bytes);
    }
    return null;
  }
  return NetworkImage(url);
}

/// Renders either an in-memory decoded image for `data:` URIs (needed on
/// Android/iOS where `Image.network` does not support `data:` scheme) or a
/// standard `Image.network` for HTTP/HTTPS URLs.
class SmartNetworkImage extends StatelessWidget {
  final String imageUrl;
  final BoxFit fit;
  final double? width;
  final double? height;
  final Widget? fallback;

  const SmartNetworkImage({
    super.key,
    required this.imageUrl,
    this.fit = BoxFit.cover,
    this.width,
    this.height,
    this.fallback,
  });

  Widget _defaultFallback() {
    return fallback ??
        Container(
          color: Colors.grey.shade200,
          alignment: Alignment.center,
          child: const Icon(Icons.image_not_supported, size: 40),
        );
  }

  @override
  Widget build(BuildContext context) {
    if (imageUrl.isEmpty) return _defaultFallback();

    if (imageUrl.startsWith('data:')) {
      final Uint8List? bytes = Uri.tryParse(imageUrl)?.data?.contentAsBytes();
      if (bytes == null || bytes.isEmpty) {
        return _defaultFallback();
      }
      return Image.memory(
        bytes,
        fit: fit,
        width: width,
        height: height,
        gaplessPlayback: true,
        errorBuilder: (_, _, _) => _defaultFallback(),
      );
    }

    return Image.network(
      imageUrl,
      fit: fit,
      width: width,
      height: height,
      errorBuilder: (_, _, _) => _defaultFallback(),
    );
  }
}
