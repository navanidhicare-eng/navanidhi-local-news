import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter/foundation.dart';
import 'package:flutter/rendering.dart';
import 'package:http/http.dart' as http;
import 'package:material_ui/material_ui.dart';
import 'package:path_provider/path_provider.dart';
import 'package:share_plus/share_plus.dart';

import '../../models/news_post.dart';
import '../../widgets/news_poster_card.dart';
import '../constants/app_constants.dart';

class NewsShareHelper {
  NewsShareHelper._();

  static String buildNewsUrl(String postId) {
    return '${AppConstants.publicWebBaseUrl}/news/$postId';
  }

  static Future<Uint8List?> _loadImageBytes(String imageUrl) async {
    if (imageUrl.isEmpty) return null;
    try {
      final uri = Uri.parse(imageUrl);
      if (uri.scheme == 'data') {
        return uri.data?.contentAsBytes();
      }
      final response = await http.get(uri);
      if (response.statusCode == 200 && response.bodyBytes.isNotEmpty) {
        return response.bodyBytes;
      }
      return null;
    } catch (_) {
      return null;
    }
  }

  /// Renders [post] into a Breaking News poster PNG and shares it along with
  /// the "మరిన్ని వార్తల కోసం ఈ లింక్ క్లిక్ చేయండి" link.
  static Future<void> shareNewsLink(
    BuildContext context,
    NewsPost post, {
    PosterTemplate? template,
  }) async {
    final resolvedTemplate = template ??
        PosterTemplate.values.firstWhere(
          (t) => t.name == post.template,
          orElse: () => PosterTemplate.paperCut,
        );
    final url = buildNewsUrl(post.postId);
    final shareText =
        '${post.headline}\n\nపూర్తి వార్త కోసం ఈ లింక్ క్లిక్ చేయండి:\n$url';

    final imageBytes = await _loadImageBytes(post.imageUrl);
    Uint8List? posterPng;

    if (context.mounted) {
      posterPng = await _renderPosterPng(
        context,
        post,
        imageBytes,
        resolvedTemplate,
      );
    }

    if (posterPng != null && posterPng.isNotEmpty) {
      XFile shareFile;
      if (!kIsWeb) {
        final dir = await getTemporaryDirectory();
        final file = File('${dir.path}/news_poster_${post.postId}.png');
        await file.writeAsBytes(posterPng, flush: true);
        shareFile = XFile(file.path, mimeType: 'image/png');
      } else {
        shareFile = XFile.fromData(
          posterPng,
          mimeType: 'image/png',
          name: 'news_poster_${post.postId}.png',
        );
      }
      await SharePlus.instance.share(
        ShareParams(
          files: [shareFile],
          text: shareText,
        ),
      );
      return;
    }

    await SharePlus.instance.share(
      ShareParams(
        text: '${post.headline}\n\n$shareText',
        subject: post.headline,
      ),
    );
  }

  static Future<Uint8List?> _renderPosterPng(
    BuildContext context,
    NewsPost post,
    Uint8List? imageBytes,
    PosterTemplate template,
  ) async {
    final overlay = Overlay.maybeOf(context);
    if (overlay == null) return null;

    if (imageBytes != null && imageBytes.isNotEmpty) {
      try {
        await precacheImage(MemoryImage(imageBytes), context);
      } catch (_) {}
    }
    if (!context.mounted) return null;

    final int shareBodyMaxLines =
        (post.subHeading.trim().isEmpty && post.headline.trim().length <= 45)
            ? 5
            : 4;

    final boundaryKey = GlobalKey();
    final entry = OverlayEntry(
      builder: (_) => Positioned(
        left: -9999,
        top: -9999,
        child: Material(
          color: Colors.transparent,
          child: SizedBox(
            width: 420,
            child: RepaintBoundary(
              key: boundaryKey,
              child: NewsPosterCard(
                headline: post.headline,
                subHeading: post.subHeading,
                bodyText: post.bodyText,
                imageBytes: imageBytes,
                district: post.district,
                mandal: post.mandal,
                reporterName: post.reporterName,
                reporterPhone: post.reporterPhone,
                reporterPhotoUrl: post.reporterPhotoUrl,
                template: template,
                brandName: post.displayBrand,
                showNavanidhiBranding: post.isPublicFeed,
                publishedAt: post.createdAt,
                bodyMaxLines: shareBodyMaxLines,
                maxPhotoHeight: 215,
              ),
            ),
          ),
        ),
      ),
    );

    overlay.insert(entry);
    try {
      await WidgetsBinding.instance.endOfFrame;
      await WidgetsBinding.instance.endOfFrame;
      final boundary = boundaryKey.currentContext?.findRenderObject()
          as RenderRepaintBoundary?;
      if (boundary == null) return null;
      final image = await boundary.toImage(pixelRatio: 2.5);
      final byteData = await image.toByteData(format: ui.ImageByteFormat.png);
      return byteData?.buffer.asUint8List();
    } catch (_) {
      return null;
    } finally {
      entry.remove();
    }
  }
}
