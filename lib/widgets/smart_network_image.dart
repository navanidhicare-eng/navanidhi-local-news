import 'dart:collection';
import 'dart:convert';

import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/foundation.dart';
import 'package:material_ui/material_ui.dart';

final LinkedHashMap<String, Uint8List> _decodedDataUriCache =
    LinkedHashMap<String, Uint8List>();

Uint8List? _decodeDataUriCached(String url) {
  final cached = _decodedDataUriCache[url];
  if (cached != null) return cached;

  Uint8List? bytes;
  final commaIndex = url.indexOf(',');
  if (commaIndex != -1 && url.substring(0, commaIndex).contains(';base64')) {
    try {
      bytes = base64Decode(url.substring(commaIndex + 1).trim());
    } catch (_) {
      bytes = null;
    }
  }
  bytes ??= Uri.tryParse(url)?.data?.contentAsBytes();

  if (bytes != null && bytes.isNotEmpty) {
    if (_decodedDataUriCache.length >= 60) {
      _decodedDataUriCache.remove(_decodedDataUriCache.keys.first);
    }
    _decodedDataUriCache[url] = bytes;
  }
  return bytes;
}

/// Returns an [ImageProvider] that supports both `data:` URIs (Android/iOS/Web)
/// and standard `http://` / `https://` URLs.
ImageProvider? smartImageProvider(String url) {
  if (url.isEmpty) return null;
  if (url.startsWith('data:')) {
    final bytes = _decodeDataUriCached(url);
    if (bytes != null && bytes.isNotEmpty) {
      return MemoryImage(bytes);
    }
    return null;
  }
  return CachedNetworkImageProvider(url);
}

/// Renders either a cached in-memory image for `data:` URIs (needed on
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
      final bytes = _decodeDataUriCached(imageUrl);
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

    return CachedNetworkImage(
      imageUrl: imageUrl,
      fit: fit,
      width: width,
      height: height,
      memCacheWidth: 900,
      fadeInDuration: const Duration(milliseconds: 120),
      fadeOutDuration: const Duration(milliseconds: 100),
      placeholder: (_, _) => Container(
        width: width,
        height: height,
        color: Colors.grey.shade200,
      ),
      errorWidget: (_, _, _) => _defaultFallback(),
    );
  }
}
