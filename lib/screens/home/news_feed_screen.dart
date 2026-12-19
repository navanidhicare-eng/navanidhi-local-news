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
import 'shared_news_view_screen.dart';

class NewsFeedScreen extends StatefulWidget {
  const NewsFeedScreen({super.key});

  @override
  State<NewsFeedScreen> createState() => _NewsFeedScreenState();
}

class _NewsFeedScreenState extends State<NewsFeedScreen> {
  @override
  void initState() {
    super.initState();
    // Prevent screenshots on Android when viewing other reporters' news.
    ScreenSecurity.enableSecureScreen();
  }

  List<Object> _buildFeedItems(List<NewsPost> posts, List<AdModel> ads) {
    final items = <Object>[];
    if (posts.isEmpty) return items;

    var adIndex = 0;
    for (var i = 0; i < posts.length; i++) {
      items.add(posts[i]);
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
          style: TextStyle(fontWeight: FontWeight.bold),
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
                : newsProvider.errorMessage != null
                    ? Center(
                        child: Padding(
                          padding: const EdgeInsets.all(16),
                          child: Column(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Text(
                                'లోపం: ${newsProvider.errorMessage}',
                                textAlign: TextAlign.center,
                              ),
                              const SizedBox(height: 12),
                              ElevatedButton.icon(
                                onPressed: () {
                                  newsProvider.refreshNews();
                                  adsProvider.refreshFeedAds();
                                },
                                icon: const Icon(Icons.refresh),
                                label: const Text('Retry'),
                              ),
                            ],
                          ),
                        ),
                      )
                    : RefreshIndicator(
                        onRefresh: () async {
                          await Future.wait([
                            newsProvider.refreshNews(),
                            adsProvider.refreshFeedAds(),
                          ]);
                        },
                        child: feedItems.isEmpty
                            ? ListView(
                                children: const [
                                  SizedBox(height: 140),
                                  Center(
                                    child: Text(
                                      'ఈ మండలంలో ప్రస్తుతం వార్తలు లేవు.',
                                      style: TextStyle(fontSize: 16),
                                    ),
                                  ),
                                ],
                              )
                            : ListView.builder(
                                padding: const EdgeInsets.only(bottom: 16),
                                itemCount: feedItems.length,
                                itemBuilder: (context, index) {
                                  final item = feedItems[index];
                                  if (item is NewsPost) {
                                    return NewsCard(
                                      post: item,
                                      onOpenSharedView: () {
                                        Navigator.of(context).push(
                                          MaterialPageRoute<void>(
                                            builder: (_) =>
                                                SharedNewsViewScreen(
                                              highlightedPostId: item.postId,
                                            ),
                                          ),
                                        );
                                      },
                                    );
                                  }
                                  return AdBannerCard(ad: item as AdModel);
                                },
                              ),
                      ),
          ),
        ],
      ),
    );
  }
}
