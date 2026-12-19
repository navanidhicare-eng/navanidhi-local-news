import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../core/constants/app_constants.dart';
import '../../core/utils/screen_security.dart';
import '../../models/ad_model.dart';
import '../../models/news_post.dart';
import '../../providers/ads_provider.dart';
import '../../providers/location_provider.dart';
import '../../providers/news_provider.dart';
import '../../widgets/ad_banner_card.dart';
import '../../widgets/news_card.dart';

/// Public view opened when someone clicks a shared news link (`/#/news/<postId>`).
/// Displays the highlighted news post at the top, followed by all reporters'
/// active news from the last 15 days and active ads after every 4 posts.
class SharedNewsViewScreen extends StatefulWidget {
  final String? highlightedPostId;

  const SharedNewsViewScreen({super.key, this.highlightedPostId});

  @override
  State<SharedNewsViewScreen> createState() => _SharedNewsViewScreenState();
}

class _SharedNewsViewScreenState extends State<SharedNewsViewScreen> {
  @override
  void initState() {
    super.initState();
    ScreenSecurity.enableSecureScreen();
  }

  List<Object> _buildFeedItems(List<NewsPost> posts, List<AdModel> ads) {
    final items = <Object>[];
    if (posts.isEmpty) return items;

    final highlightedId = widget.highlightedPostId;
    final ordered = List<NewsPost>.from(posts);
    if (highlightedId != null && highlightedId.isNotEmpty) {
      final idx = ordered.indexWhere((p) => p.postId == highlightedId);
      if (idx > 0) {
        final target = ordered.removeAt(idx);
        ordered.insert(0, target);
      }
    }

    var adIndex = 0;
    for (var i = 0; i < ordered.length; i++) {
      items.add(ordered[i]);
      final isInterval = (i + 1) % AppConstants.adInsertInterval == 0;
      if (isInterval && ads.isNotEmpty) {
        items.add(ads[adIndex % ads.length]);
        adIndex++;
      }
    }
    return items;
  }

  @override
  Widget build(BuildContext context) {
    final newsProvider = context.watch<NewsProvider>();
    final adsProvider = context.watch<AdsProvider>();
    final locationProvider = context.watch<LocationProvider>();
    final filterOptions = [AppConstants.allMandals, ...locationProvider.mandals];
    final feedItems = _buildFeedItems(newsProvider.posts, adsProvider.feedAds);

    return Scaffold(
      appBar: AppBar(
        title: const Text(
          'నవనిధి లోకల్ న్యూస్',
          style: TextStyle(fontWeight: FontWeight.bold, fontSize: 18),
        ),
        backgroundColor: Colors.red.shade700,
        foregroundColor: Colors.white,
      ),
      body: Column(
        children: [
          SizedBox(
            height: 54,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
              itemCount: filterOptions.length,
              separatorBuilder: (_, _) => const SizedBox(width: 8),
              itemBuilder: (context, index) {
                final mandal = filterOptions[index];
                final selected = newsProvider.selectedMandal == mandal;
                return ChoiceChip(
                  label: Text(
                    mandal == AppConstants.allMandals ? 'అన్నీ (All)' : mandal,
                  ),
                  selected: selected,
                  selectedColor: Colors.red.shade100,
                  onSelected: (_) {
                    newsProvider.selectMandal(mandal);
                    adsProvider.updateMandalFilter(mandal);
                  },
                );
              },
            ),
          ),
          const Divider(height: 1),
          Expanded(
            child: newsProvider.isLoading
                ? const Center(child: CircularProgressIndicator())
                : feedItems.isEmpty
                    ? const Center(
                        child: Text('గత 15 రోజుల్లో వార్తలు లేవు.'),
                      )
                    : ListView.builder(
                        padding: const EdgeInsets.only(bottom: 16),
                        itemCount: feedItems.length,
                        itemBuilder: (context, index) {
                          final item = feedItems[index];
                          if (item is NewsPost) {
                            return NewsCard(
                              post: item,
                              isHighlighted:
                                  item.postId == widget.highlightedPostId,
                            );
                          }
                          return AdBannerCard(ad: item as AdModel);
                        },
                      ),
          ),
        ],
      ),
    );
  }
}
