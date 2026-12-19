import 'package:flutter/services.dart';
import 'package:intl/intl.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../core/utils/news_share_helper.dart';
import '../../core/utils/screen_security.dart';
import '../../models/news_post.dart';
import '../../providers/ads_provider.dart';
import '../../widgets/ad_banner_card.dart';

class NewsDetailScreen extends StatefulWidget {
  final NewsPost post;

  const NewsDetailScreen({super.key, required this.post});

  @override
  State<NewsDetailScreen> createState() => _NewsDetailScreenState();
}

class _NewsDetailScreenState extends State<NewsDetailScreen> {
  @override
  void initState() {
    super.initState();
    ScreenSecurity.enableSecureScreen();
  }

  @override
  Widget build(BuildContext context) {
    final post = widget.post;
    final ads = context.watch<AdsProvider>().feedAds;
    final formattedDate =
        DateFormat('dd MMM yyyy, hh:mm a').format(post.createdAt.toDate());

    return SelectionContainer.disabled(
      child: Scaffold(
        appBar: AppBar(
          title: Text(
            post.mandal,
            style: const TextStyle(fontWeight: FontWeight.bold),
          ),
          backgroundColor: Colors.red.shade700,
          foregroundColor: Colors.white,
          actions: [
            IconButton(
              tooltip: 'Copy News Link',
              icon: const Icon(Icons.link),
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
            IconButton(
              tooltip: 'Share News',
              icon: const Icon(Icons.share),
              onPressed: () => NewsShareHelper.shareNewsLink(context, post),
            ),
          ],
        ),
        body: SingleChildScrollView(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              if (post.imageUrl.isNotEmpty)
                AspectRatio(
                  aspectRatio: 16 / 9,
                  child: Image.network(
                    post.imageUrl,
                    fit: BoxFit.cover,
                    errorBuilder: (_, _, _) => Container(
                      color: Colors.grey.shade200,
                      alignment: Alignment.center,
                      child: const Icon(Icons.image_not_supported, size: 48),
                    ),
                  ),
                ),
              Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 10,
                            vertical: 4,
                          ),
                          decoration: BoxDecoration(
                            color: Colors.red.shade50,
                            borderRadius: BorderRadius.circular(6),
                            border: Border.all(color: Colors.red.shade200),
                          ),
                          child: Text(
                            '${post.mandal} • ${post.district}',
                            style: TextStyle(
                              color: Colors.red.shade800,
                              fontSize: 12,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ),
                        const Spacer(),
                        Text(
                          formattedDate,
                          style: TextStyle(
                            color: Colors.grey.shade600,
                            fontSize: 12,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 14),
                    Text(
                      post.headline,
                      style: const TextStyle(
                        fontSize: 22,
                        fontWeight: FontWeight.bold,
                        height: 1.35,
                      ),
                    ),
                    const SizedBox(height: 14),
                    if (post.bodyText.isNotEmpty)
                      Text(
                        post.bodyText,
                        style: TextStyle(
                          fontSize: 16,
                          color: Colors.grey.shade900,
                          height: 1.65,
                        ),
                      ),
                    const Divider(height: 28),
                    Row(
                      children: [
                        const CircleAvatar(
                          radius: 18,
                          child: Icon(Icons.person, size: 20),
                        ),
                        const SizedBox(width: 10),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                post.reporterName.isEmpty
                                    ? 'News Reporter'
                                    : post.reporterName,
                                style: const TextStyle(
                                  fontWeight: FontWeight.bold,
                                  fontSize: 14,
                                ),
                              ),
                              if (post.reporterPhone.isNotEmpty)
                                Text(
                                  post.reporterPhone,
                                  style: TextStyle(
                                    fontSize: 12,
                                    color: Colors.grey.shade700,
                                  ),
                                ),
                            ],
                          ),
                        ),
                        ElevatedButton.icon(
                          onPressed: () =>
                              NewsShareHelper.shareNewsLink(context, post),
                          icon: const Icon(Icons.share, size: 18),
                          label: const Text('Share'),
                          style: ElevatedButton.styleFrom(
                            backgroundColor: Colors.red.shade700,
                            foregroundColor: Colors.white,
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
              if (ads.isNotEmpty) AdBannerCard(ad: ads.first),
              const SizedBox(height: 16),
            ],
          ),
        ),
      ),
    );
  }
}
