import 'package:google_fonts/google_fonts.dart';
import 'package:intl/intl.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../core/constants/app_constants.dart';
import '../../core/theme/editorial_theme.dart';
import '../../core/utils/feed_builder.dart';
import '../../core/utils/news_share_helper.dart';
import '../../core/utils/screen_security.dart';
import '../../models/ad_model.dart';
import '../../models/news_post.dart';
import '../../providers/ads_provider.dart';
import '../../providers/location_provider.dart';
import '../../providers/news_provider.dart';
import '../../widgets/smart_network_image.dart';
import 'news_detail_screen.dart';

/// Public view opened when someone clicks a shared news link (`/#/news/<postId>`).
/// Displays the highlighted news post at the top, followed by all reporters'
/// active news and ads.
class SharedNewsViewScreen extends StatefulWidget {
  final String? highlightedPostId;

  const SharedNewsViewScreen({super.key, this.highlightedPostId});

  @override
  State<SharedNewsViewScreen> createState() => _SharedNewsViewScreenState();
}

class _SharedNewsViewScreenState extends State<SharedNewsViewScreen> {
  NewsPost? _fetchedHighlightedPost;

  @override
  void initState() {
    super.initState();
    ScreenSecurity.enableSecureScreen();
    final postId = widget.highlightedPostId;
    if (postId != null && postId.isNotEmpty) {
      WidgetsBinding.instance.addPostFrameCallback((_) async {
        if (!mounted) return;
        final newsProvider = context.read<NewsProvider>();
        newsProvider.incrementView(postId);
        final fetched = await newsProvider.fetchPostById(postId);
        if (mounted && fetched != null) {
          setState(() => _fetchedHighlightedPost = fetched);
        }
      });
    }
  }

  Widget _buildHighlightedCard(NewsPost post) {
    final dateline = EditorialTheme.teluguDateline(post.createdAt);
    final shortDate =
        DateFormat('dd MMM yyyy').format(post.createdAt).toUpperCase();

    return Container(
      decoration: BoxDecoration(
        color: EditorialColors.lightCard,
        borderRadius: BorderRadius.circular(10),
        border: Border.all(
          color: EditorialColors.breakingCrimson,
          width: 2,
        ),
      ),
      clipBehavior: Clip.antiAlias,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Container(
            color: EditorialColors.breakingCrimson,
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
            child: Row(
              children: [
                const Icon(
                  Icons.forward_to_inbox,
                  size: 16,
                  color: Colors.white,
                ),
                const SizedBox(width: 6),
                Expanded(
                  child: Text(
                    'షేర్ చేసిన వార్త • Shared Story',
                    style: GoogleFonts.notoSansTelugu(
                      fontSize: 12,
                      fontWeight: FontWeight.w700,
                      color: Colors.white,
                    ),
                  ),
                ),
                Text(
                  shortDate,
                  style: GoogleFonts.jetBrainsMono(
                    fontSize: 11.5,
                    fontWeight: FontWeight.w600,
                    color: EditorialColors.pressGoldTint,
                  ),
                ),
              ],
            ),
          ),
          Padding(
            padding: const EdgeInsets.all(14),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Container(
                  padding: const EdgeInsets.symmetric(vertical: 6),
                  decoration: const BoxDecoration(
                    border: Border(
                      top: BorderSide(
                        color: EditorialColors.lightOnSurface,
                        width: 2,
                      ),
                      bottom: BorderSide(
                        color: EditorialColors.lightOnSurface,
                        width: 1,
                      ),
                    ),
                  ),
                  child: Row(
                    children: [
                      Expanded(
                        child: Text(
                          '[${post.displayBrand}] • $dateline • ${post.mandal}',
                          overflow: TextOverflow.ellipsis,
                          style: GoogleFonts.notoSansTelugu(
                            fontSize: 12,
                            fontWeight: FontWeight.w700,
                            color: EditorialColors.lightOnSurface,
                          ),
                        ),
                      ),
                      const SizedBox(width: 8),
                      Text(
                        '${post.viewsCount} views',
                        style: GoogleFonts.jetBrainsMono(
                          fontSize: 11.5,
                          fontWeight: FontWeight.w600,
                          color: EditorialColors.lightOnSurfaceVariant,
                        ),
                      ),
                    ],
                  ),
                ),
                if (post.imageUrl.isNotEmpty) ...[
                  const SizedBox(height: 12),
                  ClipRRect(
                    borderRadius: BorderRadius.circular(8),
                    child: AspectRatio(
                      aspectRatio: 16 / 9,
                      child: SmartNetworkImage(
                        imageUrl: post.imageUrl,
                        fit: BoxFit.cover,
                      ),
                    ),
                  ),
                ],
                const SizedBox(height: 12),
                Text(
                  post.headline,
                  style: GoogleFonts.notoSansTelugu(
                    fontSize: 20,
                    fontWeight: FontWeight.w800,
                    color: EditorialColors.lightOnSurface,
                    height: 1.35,
                  ),
                ),
                if (post.subHeading.isNotEmpty) ...[
                  const SizedBox(height: 6),
                  Text(
                    post.subHeading,
                    style: GoogleFonts.notoSansTelugu(
                      fontSize: 14.5,
                      fontWeight: FontWeight.w700,
                      color: EditorialColors.breakingCrimson,
                    ),
                  ),
                ],
                if (post.bodyText.isNotEmpty) ...[
                  const SizedBox(height: 8),
                  Text(
                    post.bodyText,
                    maxLines: 4,
                    overflow: TextOverflow.ellipsis,
                    style: GoogleFonts.notoSansTelugu(
                      fontSize: 14.5,
                      color: EditorialColors.lightOnSurfaceVariant,
                      height: 1.55,
                    ),
                  ),
                ],
                const SizedBox(height: 12),
                const Divider(
                  height: 1,
                  color: EditorialColors.lightOutlineVariant,
                ),
                const SizedBox(height: 10),
                Row(
                  children: [
                    Container(
                      width: 34,
                      height: 34,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        color: EditorialColors.lightSurfaceContainer,
                        border: Border.all(color: EditorialColors.pressGold),
                      ),
                      child: const Icon(
                        Icons.person,
                        size: 18,
                        color: EditorialColors.lightOnSurfaceVariant,
                      ),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            '${post.reporterName} • రిపోర్టర్',
                            overflow: TextOverflow.ellipsis,
                            style: GoogleFonts.notoSansTelugu(
                              fontSize: 12,
                              fontWeight: FontWeight.w600,
                              color: EditorialColors.lightOnSurface,
                            ),
                          ),
                          if (post.reporterPhone.isNotEmpty)
                            Text(
                              post.reporterPhone,
                              style: GoogleFonts.jetBrainsMono(
                                fontSize: 11,
                                color: EditorialColors.lightOnSurfaceVariant,
                              ),
                            ),
                        ],
                      ),
                    ),
                    TextButton(
                      onPressed: () {
                        Navigator.of(context).push(
                          MaterialPageRoute<void>(
                            builder: (_) => NewsDetailScreen(post: post),
                          ),
                        );
                      },
                      style: TextButton.styleFrom(
                        backgroundColor: EditorialColors.lightSurfaceContainer,
                        foregroundColor: EditorialColors.breakingCrimson,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(20),
                        ),
                      ),
                      child: Text(
                        'పూర్తి వార్త →',
                        style: GoogleFonts.notoSansTelugu(
                          fontSize: 12,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildRegionalNewsTile(NewsPost post) {
    final shortDate = DateFormat('dd MMM').format(post.createdAt);
    return InkWell(
      onTap: () {
        Navigator.of(context).push(
          MaterialPageRoute<void>(
            builder: (_) => NewsDetailScreen(post: post),
          ),
        );
      },
      borderRadius: BorderRadius.circular(10),
      child: Container(
        padding: const EdgeInsets.all(10),
        decoration: BoxDecoration(
          color: EditorialColors.lightCard,
          borderRadius: BorderRadius.circular(10),
          border: Border.all(color: EditorialColors.lightOutlineVariant),
        ),
        child: Row(
          children: [
            ClipRRect(
              borderRadius: BorderRadius.circular(8),
              child: SizedBox(
                width: 96,
                height: 76,
                child: SmartNetworkImage(
                  imageUrl: post.imageUrl,
                  fit: BoxFit.cover,
                ),
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    post.mandal,
                    style: GoogleFonts.notoSansTelugu(
                      fontSize: 11.5,
                      fontWeight: FontWeight.w700,
                      color: EditorialColors.breakingCrimson,
                    ),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    post.headline,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: GoogleFonts.notoSansTelugu(
                      fontSize: 14,
                      fontWeight: FontWeight.w700,
                      color: EditorialColors.lightOnSurface,
                      height: 1.3,
                    ),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    '$shortDate • ${post.viewsCount} views',
                    style: GoogleFonts.jetBrainsMono(
                      fontSize: 11,
                      color: EditorialColors.lightOnSurfaceVariant,
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final newsProvider = context.watch<NewsProvider>();
    final adsProvider = context.watch<AdsProvider>();
    final locationProvider = context.watch<LocationProvider>();

    final highlightedId = widget.highlightedPostId;
    NewsPost? highlightedPost = _fetchedHighlightedPost;
    final remaining = <NewsPost>[];
    for (final p in newsProvider.posts) {
      if (highlightedId != null &&
          highlightedId.isNotEmpty &&
          p.postId == highlightedId) {
        highlightedPost = p;
      } else {
        remaining.add(p);
      }
    }

    final filterOptions = [AppConstants.allMandals, ...locationProvider.mandals];
    final feedItems = buildNewsAndAdsFeed(remaining, adsProvider.feedAds);

    return Scaffold(
      backgroundColor: EditorialColors.lightSurface,
      appBar: AppBar(
        backgroundColor: EditorialColors.breakingCrimson,
        foregroundColor: Colors.white,
        elevation: 0,
        scrolledUnderElevation: 0,
        automaticallyImplyLeading: false,
        titleSpacing: 12,
        title: Row(
          children: [
            Container(
              width: 32,
              height: 32,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                border: Border.all(
                  color: EditorialColors.pressGoldTint,
                  width: 1.5,
                ),
              ),
              child: ClipOval(
                child: Image.asset(
                  'assets/images/app_logo.jpg',
                  fit: BoxFit.cover,
                ),
              ),
            ),
            const SizedBox(width: 8),
            Expanded(
              child: Text(
                'నవనిధి లోకల్ న్యూస్ • స్థానిక వార్తల వేదిక',
                overflow: TextOverflow.ellipsis,
                style: GoogleFonts.notoSansTelugu(
                  fontSize: 13.5,
                  fontWeight: FontWeight.w700,
                  color: Colors.white,
                ),
              ),
            ),
            const SizedBox(width: 8),
            TextButton(
              onPressed: () {
                if (Navigator.of(context).canPop()) {
                  Navigator.of(context).pop();
                } else {
                  Navigator.of(context).pushReplacementNamed('/');
                }
              },
              style: TextButton.styleFrom(
                backgroundColor: EditorialColors.pressGold,
                foregroundColor: Colors.white,
                padding: const EdgeInsets.symmetric(
                  horizontal: 12,
                  vertical: 6,
                ),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(20),
                ),
              ),
              child: Text(
                'Open App',
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 12,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ),
          ],
        ),
      ),
      body: Column(
        children: [
          Container(
            height: 52,
            color: EditorialColors.lightSurface,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
              itemCount: filterOptions.length,
              separatorBuilder: (_, _) => const SizedBox(width: 8),
              itemBuilder: (context, index) {
                final mandal = filterOptions[index];
                final selected = newsProvider.selectedMandal == mandal;
                return ChoiceChip(
                  label: Text(
                    mandal == AppConstants.allMandals ? 'అన్నీ (All)' : mandal,
                    style: GoogleFonts.notoSansTelugu(
                      fontSize: 12.5,
                      fontWeight: selected ? FontWeight.w700 : FontWeight.w500,
                      color: selected
                          ? EditorialColors.onBreakingCrimsonTint
                          : EditorialColors.lightOnSurface,
                    ),
                  ),
                  selected: selected,
                  selectedColor: EditorialColors.breakingCrimsonTint,
                  backgroundColor: EditorialColors.lightCard,
                  side: BorderSide(
                    color: selected
                        ? EditorialColors.breakingCrimson
                        : EditorialColors.lightOutlineVariant,
                  ),
                  onSelected: (_) {
                    newsProvider.selectMandal(mandal);
                    adsProvider.updateMandalFilter(mandal);
                  },
                );
              },
            ),
          ),
          const Divider(height: 1, color: EditorialColors.lightOutlineVariant),
          Expanded(
            child: newsProvider.isLoading
                ? const Center(child: CircularProgressIndicator())
                : (highlightedPost == null && feedItems.isEmpty)
                    ? Center(
                        child: Text(
                          'ప్రస్తుతం వార్తలు అందుబాటులో లేవు.',
                          style: GoogleFonts.notoSansTelugu(
                            fontSize: 15,
                            color: EditorialColors.lightOnSurfaceVariant,
                          ),
                        ),
                      )
                    : NotificationListener<ScrollNotification>(
                        onNotification: (notification) {
                          if (notification.metrics.pixels >=
                                  notification.metrics.maxScrollExtent - 350 &&
                              newsProvider.hasMore &&
                              !newsProvider.isLoadingMore) {
                            newsProvider.loadMoreNews();
                          }
                          return false;
                        },
                        child: Center(
                          child: ConstrainedBox(
                            constraints: const BoxConstraints(maxWidth: 640),
                            child: ListView(
                              padding: const EdgeInsets.fromLTRB(
                                16,
                                16,
                                16,
                                24,
                              ),
                              children: [
                                if (highlightedPost != null) ...[
                                  _buildHighlightedCard(highlightedPost),
                                  const SizedBox(height: 22),
                                ],
                                if (feedItems.isNotEmpty) ...[
                                  Row(
                                    mainAxisAlignment:
                                        MainAxisAlignment.spaceBetween,
                                    children: [
                                      Text(
                                        'తాజా ప్రాంతీయ వార్తలు',
                                        style: GoogleFonts.notoSansTelugu(
                                          fontSize: 16,
                                          fontWeight: FontWeight.w700,
                                          color: EditorialColors.lightOnSurface,
                                        ),
                                      ),
                                      Text(
                                        newsProvider.selectedMandal ==
                                                AppConstants.allMandals
                                            ? 'అన్నీ'
                                            : newsProvider.selectedMandal,
                                        style: GoogleFonts.notoSansTelugu(
                                          fontSize: 12,
                                          color: EditorialColors
                                              .lightOnSurfaceVariant,
                                        ),
                                      ),
                                    ],
                                  ),
                                  const SizedBox(height: 6),
                                  const Divider(
                                    height: 1,
                                    color: EditorialColors.lightOutlineVariant,
                                  ),
                                  const SizedBox(height: 12),
                                  ...feedItems.map((item) {
                                    if (item is NewsPost) {
                                      return Padding(
                                        padding:
                                            const EdgeInsets.only(bottom: 10),
                                        child: _buildRegionalNewsTile(item),
                                      );
                                    }
                                    return Padding(
                                      padding:
                                          const EdgeInsets.only(bottom: 12),
                                      child:
                                          buildAdWidgetForFeed(item as AdModel),
                                    );
                                  }),
                                  if (newsProvider.isLoadingMore)
                                    const Padding(
                                      padding: EdgeInsets.all(16),
                                      child: Center(
                                        child: CircularProgressIndicator(),
                                      ),
                                    ),
                                ],
                              ],
                            ),
                          ),
                        ),
                      ),
          ),
        ],
      ),
      bottomNavigationBar: highlightedPost == null
          ? null
          : SafeArea(
              child: Container(
                padding: const EdgeInsets.fromLTRB(16, 10, 16, 12),
                decoration: const BoxDecoration(
                  color: EditorialColors.lightSurface,
                  border: Border(
                    top: BorderSide(color: EditorialColors.lightOutlineVariant),
                  ),
                ),
                child: SizedBox(
                  height: 48,
                  child: ElevatedButton.icon(
                    onPressed: () => NewsShareHelper.shareNewsLink(
                      context,
                      highlightedPost!,
                    ),
                    style: ElevatedButton.styleFrom(
                      backgroundColor: EditorialColors.whatsappEmerald,
                      foregroundColor: Colors.white,
                      elevation: 0,
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(24),
                      ),
                    ),
                    icon: const Icon(Icons.share, size: 20),
                    label: Text(
                      'వాట్సాప్‌లో ఫార్వర్డ్ చేయండి',
                      style: GoogleFonts.notoSansTelugu(
                        fontSize: 14,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                ),
              ),
            ),
    );
  }
}
