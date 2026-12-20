import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../core/constants/app_constants.dart';
import '../../core/utils/feed_builder.dart';
import '../../core/utils/screen_security.dart';
import '../../models/ad_model.dart';
import '../../models/news_post.dart';
import '../../providers/ads_provider.dart';
import '../../providers/location_provider.dart';
import '../../providers/news_provider.dart';
import '../../providers/theme_provider.dart';
import '../../widgets/news_card.dart';
import '../../widgets/smart_network_image.dart';
import 'shared_news_view_screen.dart';

class NewsFeedScreen extends StatefulWidget {
  const NewsFeedScreen({super.key});

  @override
  State<NewsFeedScreen> createState() => _NewsFeedScreenState();
}

class _NewsFeedScreenState extends State<NewsFeedScreen> {
  bool _isSwipeMode = true;
  final Set<String> _viewedPostIds = {};

  @override
  void initState() {
    super.initState();
    // Prevent screenshots on Android when viewing other reporters' news.
    ScreenSecurity.enableSecureScreen();
  }

  void _trackVisibleItem(dynamic item, NewsProvider newsProvider) {
    if (item is NewsPost && _viewedPostIds.add(item.postId)) {
      newsProvider.recordView(item.postId);
    }
  }

  void _precacheUpcoming(List<dynamic> items, int currentIndex) {
    for (var i = currentIndex + 1; i <= currentIndex + 2 && i < items.length; i++) {
      final next = items[i];
      if (next is NewsPost && next.imageUrl.startsWith('http')) {
        final provider = smartImageProvider(next.imageUrl);
        if (provider != null) {
          precacheImage(provider, context);
        }
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final newsProvider = context.watch<NewsProvider>();
    final adsProvider = context.watch<AdsProvider>();
    final locationProvider = context.watch<LocationProvider>();

    final filterOptions = [AppConstants.allMandals, ...locationProvider.mandals];
    final feedItems = buildNewsAndAdsFeed(
      newsProvider.posts,
      adsProvider.feedAds,
    );

    return Scaffold(
      appBar: AppBar(
        title: const Text(
          'నవనిధి లోకల్ న్యూస్',
          style: TextStyle(fontWeight: FontWeight.bold),
        ),
        backgroundColor: Colors.red.shade700,
        foregroundColor: Colors.white,
        actions: [
          IconButton(
            tooltip: 'Toggle Light / Dark Mode',
            icon: Icon(
              Theme.of(context).brightness == Brightness.dark
                  ? Icons.light_mode
                  : Icons.dark_mode,
            ),
            onPressed: () {
              context.read<ThemeProvider>().toggleLightDark(context);
            },
          ),
          IconButton(
            tooltip: _isSwipeMode ? 'List View' : 'Swipe View (Way2News)',
            icon: Icon(
              _isSwipeMode ? Icons.view_list_rounded : Icons.swipe_vertical_rounded,
            ),
            onPressed: () {
              setState(() => _isSwipeMode = !_isSwipeMode);
            },
          ),
        ],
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
                            : _isSwipeMode
                                ? PageView.builder(
                                    scrollDirection: Axis.vertical,
                                    itemCount: feedItems.length +
                                        (newsProvider.isLoadingMore ? 1 : 0),
                                    onPageChanged: (index) {
                                      if (index < feedItems.length) {
                                        _trackVisibleItem(
                                          feedItems[index],
                                          newsProvider,
                                        );
                                        _precacheUpcoming(feedItems, index);
                                      }
                                      if (index >= feedItems.length - 2 &&
                                          newsProvider.hasMore &&
                                          !newsProvider.isLoadingMore) {
                                        newsProvider.loadMoreNews();
                                      }
                                    },
                                    itemBuilder: (context, index) {
                                      if (index >= feedItems.length) {
                                        return const Center(
                                          child: CircularProgressIndicator(),
                                        );
                                      }
                                      final item = feedItems[index];
                                      return Column(
                                        children: [
                                          Expanded(
                                            child: SingleChildScrollView(
                                              physics:
                                                  const ClampingScrollPhysics(),
                                              padding: const EdgeInsets.only(
                                                top: 4,
                                                bottom: 8,
                                              ),
                                              child: RepaintBoundary(
                                                child: item is NewsPost
                                                    ? NewsCard(
                                                        post: item,
                                                        onOpenSharedView: () {
                                                          Navigator.of(context)
                                                              .push(
                                                            MaterialPageRoute<
                                                                void>(
                                                              builder: (_) =>
                                                                  SharedNewsViewScreen(
                                                                highlightedPostId:
                                                                    item.postId,
                                                              ),
                                                            ),
                                                          );
                                                        },
                                                      )
                                                    : Center(
                                                        child:
                                                            buildAdWidgetForFeed(
                                                          item as AdModel,
                                                        ),
                                                      ),
                                              ),
                                            ),
                                          ),
                                          Padding(
                                            padding: const EdgeInsets.only(
                                              bottom: 6,
                                            ),
                                            child: Text(
                                              'పైకి స్వైప్ చేయండి • ${index + 1}/${feedItems.length}',
                                              style: TextStyle(
                                                fontSize: 11,
                                                color: Colors.grey.shade600,
                                                fontWeight: FontWeight.w500,
                                              ),
                                            ),
                                          ),
                                        ],
                                      );
                                    },
                                  )
                                : NotificationListener<ScrollNotification>(
                                onNotification: (notification) {
                                  if (notification.metrics.pixels >=
                                          notification.metrics.maxScrollExtent -
                                              350 &&
                                      newsProvider.hasMore &&
                                      !newsProvider.isLoadingMore) {
                                    newsProvider.loadMoreNews();
                                  }
                                  return false;
                                },
                                child: ListView.builder(
                                  physics: const BouncingScrollPhysics(
                                    parent: AlwaysScrollableScrollPhysics(),
                                  ),
                                  padding: const EdgeInsets.only(bottom: 16),
                                  itemCount: feedItems.length +
                                      (newsProvider.isLoadingMore ? 1 : 0),
                                  itemBuilder: (context, index) {
                                    if (index >= feedItems.length) {
                                      return const Padding(
                                        padding: EdgeInsets.all(16),
                                        child: Center(
                                          child: CircularProgressIndicator(),
                                        ),
                                      );
                                    }
                                    final item = feedItems[index];
                                    return RepaintBoundary(
                                      child: item is NewsPost
                                          ? NewsCard(
                                              post: item,
                                              onOpenSharedView: () {
                                                Navigator.of(context).push(
                                                  MaterialPageRoute<void>(
                                                    builder: (_) =>
                                                        SharedNewsViewScreen(
                                                      highlightedPostId:
                                                          item.postId,
                                                    ),
                                                  ),
                                                );
                                              },
                                            )
                                          : buildAdWidgetForFeed(
                                              item as AdModel,
                                            ),
                                    );
                                  },
                                ),
                              ),
                      ),
          ),
        ],
      ),
    );
  }
}
