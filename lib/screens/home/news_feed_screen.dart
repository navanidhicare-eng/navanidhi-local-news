import 'package:flutter/services.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../core/constants/app_constants.dart';
import '../../core/theme/editorial_theme.dart';
import '../../core/utils/feed_builder.dart';
import '../../core/utils/screen_security.dart';
import '../../models/ad_model.dart';
import '../../models/news_post.dart';
import '../../providers/ads_provider.dart';
import '../../providers/auth_provider.dart';
import '../../providers/location_provider.dart';
import '../../providers/news_provider.dart';
import '../../providers/theme_provider.dart';
import '../../widgets/frosted_app_bar.dart';
import '../../widgets/news_card.dart';
import '../../widgets/shimmer_box.dart';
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
    final p = EditorialPalette.of(context);
    final auth = context.watch<AppAuthProvider>();
    final user = auth.userProfile;
    final newsProvider = context.watch<NewsProvider>();
    final adsProvider = context.watch<AdsProvider>();
    final locationProvider = context.watch<LocationProvider>();
    final themeProvider = context.watch<ThemeProvider>();

    final filterOptions = [AppConstants.allMandals, ...locationProvider.mandals];
    final feedItems = buildNewsAndAdsFeed(
      newsProvider.posts,
      adsProvider.feedAds,
    );

    return Scaffold(
      backgroundColor: p.surface,
      appBar: FrostedAppBar(
        title: Row(
          children: [
            ClipOval(
              child: Image.asset(
                'assets/images/app_logo.jpg',
                width: 30,
                height: 30,
                fit: BoxFit.cover,
                errorBuilder: (_, _, _) => const Icon(
                  Icons.newspaper_rounded,
                  size: 24,
                  color: EditorialColors.breakingCrimson,
                ),
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(
                    'నవనిధి లోకల్ న్యూస్',
                    overflow: TextOverflow.ellipsis,
                    style: GoogleFonts.notoSansTelugu(
                      fontSize: 16,
                      fontWeight: FontWeight.w800,
                      color: p.onSurface,
                    ),
                  ),
                  Text(
                    EditorialTheme.teluguDateline(DateTime.now()),
                    overflow: TextOverflow.ellipsis,
                    style: GoogleFonts.notoSansTelugu(
                      fontSize: 10.5,
                      color: EditorialColors.breakingCrimson,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
        actions: [
          if (user != null && !user.isPosterMaker)
            IconButton(
              tooltip: newsProvider.isMyPostsOnly
                  ? 'అన్ని వార్తలు చూడండి (All News)'
                  : 'నా వార్తలు మాత్రమే (My Posts)',
              icon: Icon(
                newsProvider.isMyPostsOnly
                    ? Icons.person_pin_rounded
                    : Icons.person_pin_outlined,
                color: newsProvider.isMyPostsOnly
                    ? EditorialColors.breakingCrimson
                    : p.onSurface,
              ),
              onPressed: () {
                HapticFeedback.selectionClick();
                newsProvider.toggleMyPosts(user.uid);
              },
            ),
          IconButton(
            tooltip: 'Text Size (${(themeProvider.readerFontScale * 100).round()}%)',
            icon: Icon(Icons.text_fields_rounded, color: p.onSurface),
            onPressed: () {
              HapticFeedback.selectionClick();
              themeProvider.cycleFontScale();
            },
          ),
          IconButton(
            tooltip: 'Toggle Light / Dark Mode',
            icon: Icon(
              Theme.of(context).brightness == Brightness.dark
                  ? Icons.light_mode_rounded
                  : Icons.dark_mode_rounded,
              color: p.onSurface,
            ),
            onPressed: () {
              HapticFeedback.selectionClick();
              themeProvider.toggleLightDark(context);
            },
          ),
          IconButton(
            tooltip: _isSwipeMode ? 'List View' : 'Swipe View (Way2News)',
            icon: Icon(
              _isSwipeMode
                  ? Icons.view_list_rounded
                  : Icons.swipe_vertical_rounded,
              color: p.onSurface,
            ),
            onPressed: () {
              HapticFeedback.selectionClick();
              setState(() => _isSwipeMode = !_isSwipeMode);
            },
          ),
        ],
      ),
      body: Column(
        children: [
          Container(
            height: 52,
            color: p.surface,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              physics: const BouncingScrollPhysics(),
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
              itemCount: filterOptions.length,
              separatorBuilder: (_, _) => const SizedBox(width: 8),
              itemBuilder: (context, index) {
                final mandal = filterOptions[index];
                final selected = newsProvider.selectedMandal == mandal;
                return InkWell(
                  borderRadius: BorderRadius.circular(20),
                  onTap: () {
                    HapticFeedback.selectionClick();
                    newsProvider.selectMandal(mandal);
                    adsProvider.updateMandalFilter(mandal);
                  },
                  child: AnimatedContainer(
                    duration: const Duration(milliseconds: 160),
                    curve: Curves.easeOutCubic,
                    padding: const EdgeInsets.symmetric(
                      horizontal: 14,
                      vertical: 6,
                    ),
                    decoration: BoxDecoration(
                      color: selected
                          ? EditorialColors.breakingCrimson
                          : p.card,
                      borderRadius: BorderRadius.circular(20),
                      border: Border.all(
                        color: selected
                            ? EditorialColors.breakingCrimson
                            : p.outlineVariant,
                      ),
                    ),
                    child: Center(
                      child: Text(
                        mandal == AppConstants.allMandals
                            ? 'అన్నీ (All)'
                            : mandal,
                        style: GoogleFonts.notoSansTelugu(
                          fontSize: 12.5,
                          fontWeight:
                              selected ? FontWeight.w700 : FontWeight.w600,
                          color: selected ? Colors.white : p.onSurface,
                        ),
                      ),
                    ),
                  ),
                );
              },
            ),
          ),
          Divider(height: 1, color: p.outlineVariant),
          Expanded(
            child: MediaQuery(
              data: MediaQuery.of(context).copyWith(
                textScaler: TextScaler.linear(themeProvider.readerFontScale),
              ),
              child: newsProvider.isLoading
                  ? const SingleChildScrollView(
                      child: NewsFeedShimmerSkeleton(),
                    )
                  : newsProvider.errorMessage != null
                      ? Center(
                          child: Padding(
                            padding: const EdgeInsets.all(24),
                            child: Column(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Icon(
                                  Icons.wifi_off_rounded,
                                  size: 44,
                                  color: p.onSurfaceVariant,
                                ),
                                const SizedBox(height: 10),
                                Text(
                                  'లోపం: ${newsProvider.errorMessage}',
                                  textAlign: TextAlign.center,
                                  style: GoogleFonts.notoSansTelugu(
                                    color: p.onSurface,
                                  ),
                                ),
                                const SizedBox(height: 14),
                                ElevatedButton.icon(
                                  onPressed: () {
                                    newsProvider.refreshNews();
                                    adsProvider.refreshFeedAds();
                                  },
                                  style: ElevatedButton.styleFrom(
                                    backgroundColor:
                                        EditorialColors.breakingCrimson,
                                    foregroundColor: Colors.white,
                                  ),
                                  icon: const Icon(Icons.refresh),
                                  label: const Text('Retry'),
                                ),
                              ],
                            ),
                          ),
                        )
                      : RefreshIndicator(
                          color: EditorialColors.breakingCrimson,
                          onRefresh: () async {
                            await Future.wait([
                              newsProvider.refreshNews(),
                              adsProvider.refreshFeedAds(),
                            ]);
                          },
                          child: feedItems.isEmpty
                              ? ListView(
                                  children: [
                                    const SizedBox(height: 120),
                                    Icon(
                                      Icons.newspaper_rounded,
                                      size: 48,
                                      color: p.onSurfaceVariant,
                                    ),
                                    const SizedBox(height: 12),
                                    Center(
                                      child: Text(
                                        newsProvider.isMyPostsOnly
                                            ? 'మీరు ఇంకా వార్తలు పోస్ట్ చేయలేదు.'
                                            : 'ఈ మండలంలో ప్రస్తుతం వార్తలు లేవు.',
                                        style: GoogleFonts.notoSansTelugu(
                                          fontSize: 16,
                                          fontWeight: FontWeight.w600,
                                          color: p.onSurfaceVariant,
                                        ),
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
                        ),
                      ],
                    ),
                  );
                  }
                }
