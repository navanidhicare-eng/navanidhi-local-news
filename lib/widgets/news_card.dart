import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';

import '../core/utils/custom_brand_logo_helper.dart';
import '../core/utils/news_share_helper.dart';
import '../models/news_post.dart';
import '../screens/home/news_detail_screen.dart';
import 'news_poster_card.dart';

class NewsCard extends StatelessWidget {
  final NewsPost post;
  final bool isHighlighted;
  final VoidCallback? onOpenSharedView;
  final double? headlineFontSize;
  final Color? headlineColor;
  final TextStyle? headlineStyle;
  final TextStyle? bodyStyle;

  const NewsCard({
    super.key,
    required this.post,
    this.isHighlighted = false,
    this.onOpenSharedView,
    this.headlineFontSize,
    this.headlineColor,
    this.headlineStyle,
    this.bodyStyle,
  });

  PosterTemplate _resolveTemplate() {
    for (final t in PosterTemplate.values) {
      if (t.name == post.template) return t;
    }
    return PosterTemplate.paperCut;
  }

  @override
  Widget build(BuildContext context) {
    final template = _resolveTemplate();

    return SelectionContainer.disabled(
      child: Card(
        margin: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
        clipBehavior: Clip.antiAlias,
        elevation: isHighlighted ? 4 : 2,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(12),
          side: isHighlighted
              ? BorderSide(color: Colors.red.shade700, width: 2)
              : BorderSide.none,
        ),
        child: InkWell(
          onTap: () {
            Navigator.of(context).push(
              MaterialPageRoute<void>(
                builder: (_) => NewsDetailScreen(post: post),
              ),
            );
          },
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              if (isHighlighted)
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.symmetric(
                    horizontal: 12,
                    vertical: 6,
                  ),
                  color: Colors.red.shade700,
                  child: const Text(
                    'షేర్ చేసిన వార్త • Shared News',
                    style: TextStyle(
                      color: Colors.white,
                      fontWeight: FontWeight.bold,
                      fontSize: 12,
                    ),
                  ),
                ),
              NewsPosterCard(
                headline: post.headline,
                subHeading: post.subHeading,
                bodyText: post.bodyText,
                imageUrl: post.imageUrl,
                district: post.district,
                mandal: post.mandal,
                reporterName: post.reporterName,
                reporterPhone: post.reporterPhone,
                reporterPhotoUrl: post.reporterPhotoUrl,
                template: template,
                brandName: post.displayBrand,
                showNavanidhiBranding: post.isPublicFeed,
                customLogoBytes: !post.isPublicFeed
                    ? CustomBrandLogoHelper.currentLogoBytes.value
                    : null,
                headlineFontSize: headlineFontSize,
                headlineColor: headlineColor,
                headlineStyle: headlineStyle,
                bodyStyle: bodyStyle,
                publishedAt: post.createdAt,
              ),
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                child: Row(
                  children: [
                    Text(
                      'పూర్తి వార్త చదవండి →',
                      style: TextStyle(
                        fontSize: 12,
                        color: Colors.red.shade700,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                    const SizedBox(width: 10),
                    Icon(
                      Icons.remove_red_eye_outlined,
                      size: 14,
                      color: Colors.grey.shade600,
                    ),
                    const SizedBox(width: 3),
                    Text(
                      '${post.viewsCount}',
                      style: TextStyle(
                        fontSize: 12,
                        color: Colors.grey.shade700,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                    const Spacer(),
                    if (onOpenSharedView != null)
                      IconButton(
                        tooltip: 'Open Shared Link View',
                        icon: const Icon(
                          Icons.open_in_new,
                          size: 18,
                          color: Colors.blueGrey,
                        ),
                        onPressed: onOpenSharedView,
                      ),
                    IconButton(
                      tooltip: 'Copy News Link',
                      icon: const Icon(
                        Icons.link,
                        size: 18,
                        color: Colors.blueGrey,
                      ),
                      onPressed: () async {
                        final url = NewsShareHelper.buildNewsUrl(post.postId);
                        await Clipboard.setData(ClipboardData(text: url));
                        if (context.mounted) {
                          ScaffoldMessenger.of(context).showSnackBar(
                            SnackBar(content: Text('లింక్ కాపీ అయింది: $url')),
                          );
                        }
                      },
                    ),
                    TextButton.icon(
                      onPressed: () => NewsShareHelper.shareNewsLink(
                        context,
                        post,
                        template: template,
                      ),
                      icon: const Icon(Icons.share, size: 16),
                      label: const Text('Share'),
                      style: TextButton.styleFrom(
                        foregroundColor: Colors.red.shade700,
                        padding: const EdgeInsets.symmetric(horizontal: 8),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
