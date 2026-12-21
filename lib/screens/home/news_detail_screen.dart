import 'package:flutter/services.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../core/theme/editorial_theme.dart';
import '../../core/utils/news_share_helper.dart';
import '../../core/utils/screen_security.dart';
import '../../models/ad_model.dart';
import '../../models/news_post.dart';
import '../../providers/ads_provider.dart';
import '../../providers/news_provider.dart';
import '../../widgets/ad_banner_card.dart';
import '../../widgets/ad_slider_card.dart';
import '../../widgets/smart_network_image.dart';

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
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) {
        context.read<NewsProvider>().incrementView(widget.post.postId);
      }
    });
  }

  Future<void> _copyLink() async {
    final url = NewsShareHelper.buildNewsUrl(widget.post.postId);
    await Clipboard.setData(ClipboardData(text: url));
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text('లింక్ కాపీ అయింది: $url')),
    );
  }

  @override
  Widget build(BuildContext context) {
    final post = widget.post;
    final allAds = context.watch<AdsProvider>().feedAds;
    final mandalDetailAds = allAds
        .where((a) => a.adType == 'detail' && a.targetMandal == post.mandal)
        .toList();
    final matchingDetailAds = mandalDetailAds.isNotEmpty
        ? mandalDetailAds
        : allAds
            .where((a) => a.adType == 'detail' && a.targetMandal == 'All')
            .toList();
    final AdModel? selectedDetailAd = matchingDetailAds.isEmpty
        ? null
        : matchingDetailAds[
            post.postId.hashCode.abs() % matchingDetailAds.length];
    final dateline = EditorialTheme.teluguDateline(post.createdAt);

    return SelectionContainer.disabled(
      child: Scaffold(
        backgroundColor: EditorialColors.lightSurface,
        appBar: AppBar(
          backgroundColor: EditorialColors.lightSurface,
          foregroundColor: EditorialColors.lightOnSurface,
          elevation: 0,
          scrolledUnderElevation: 0,
          automaticallyImplyLeading: false,
          bottom: const PreferredSize(
            preferredSize: Size.fromHeight(1),
            child: Divider(
              height: 1,
              color: EditorialColors.lightOutlineVariant,
            ),
          ),
          titleSpacing: 8,
          title: Row(
            children: [
              InkWell(
                onTap: () => Navigator.of(context).pop(),
                borderRadius: BorderRadius.circular(24),
                child: Padding(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 8,
                    vertical: 8,
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const Icon(Icons.arrow_back, size: 22),
                      const SizedBox(width: 6),
                      Text(
                        'వెనుకకు',
                        style: GoogleFonts.notoSansTelugu(
                          fontSize: 14,
                          fontWeight: FontWeight.w600,
                          color: EditorialColors.lightOnSurface,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
              const Spacer(),
              _headerIconButton(
                tooltip: 'Copy News Link',
                icon: Icons.link,
                onTap: _copyLink,
              ),
              const SizedBox(width: 8),
              _headerIconButton(
                tooltip: 'Share News',
                icon: Icons.share_outlined,
                onTap: () => NewsShareHelper.shareNewsLink(context, post),
              ),
              const SizedBox(width: 8),
            ],
          ),
        ),
        body: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 680),
            child: SingleChildScrollView(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  if (post.imageUrl.isNotEmpty)
                    AspectRatio(
                      aspectRatio: 16 / 9,
                      child: SmartNetworkImage(
                        imageUrl: post.imageUrl,
                        fit: BoxFit.cover,
                      ),
                    ),
                  Padding(
                    padding: const EdgeInsets.fromLTRB(16, 14, 16, 28),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        // Newspaper Double-Hairline Dateline Bar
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
                              Icon(
                                Icons.visibility_outlined,
                                size: 15,
                                color: EditorialColors.lightOnSurfaceVariant,
                              ),
                              const SizedBox(width: 4),
                              Text(
                                '${post.viewsCount}',
                                style: GoogleFonts.jetBrainsMono(
                                  fontSize: 12,
                                  fontWeight: FontWeight.w600,
                                  color: EditorialColors.lightOnSurfaceVariant,
                                ),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(height: 14),
                        Text(
                          post.headline,
                          style: GoogleFonts.notoSansTelugu(
                            fontSize: 22,
                            fontWeight: FontWeight.w800,
                            color: EditorialColors.lightOnSurface,
                            height: 1.38,
                          ),
                        ),
                        if (post.subHeading.isNotEmpty) ...[
                          const SizedBox(height: 8),
                          Text(
                            post.subHeading,
                            style: GoogleFonts.notoSansTelugu(
                              fontSize: 16,
                              fontWeight: FontWeight.w700,
                              color: EditorialColors.breakingCrimson,
                              height: 1.4,
                            ),
                          ),
                        ],
                        if (post.bodyText.isNotEmpty) ...[
                          const SizedBox(height: 14),
                          Text(
                            post.bodyText,
                            style: GoogleFonts.notoSansTelugu(
                              fontSize: 16,
                              color: EditorialColors.lightOnSurface,
                              height: 1.65,
                            ),
                          ),
                        ],
                        const SizedBox(height: 20),

                        // Reporter Bio Card
                        Container(
                          padding: const EdgeInsets.all(14),
                          decoration: BoxDecoration(
                            color: EditorialColors.lightCard,
                            borderRadius: BorderRadius.circular(10),
                            border: Border.all(
                              color: EditorialColors.lightOutlineVariant,
                            ),
                          ),
                          child: Row(
                            children: [
                              Container(
                                width: 46,
                                height: 46,
                                decoration: BoxDecoration(
                                  shape: BoxShape.circle,
                                  color: EditorialColors.lightSurfaceContainer,
                                  border: Border.all(
                                    color: EditorialColors.pressGold,
                                    width: 2,
                                  ),
                                ),
                                child: post.reporterPhotoUrl.isNotEmpty
                                    ? ClipOval(
                                        child: SmartNetworkImage(
                                          imageUrl: post.reporterPhotoUrl,
                                          fit: BoxFit.cover,
                                        ),
                                      )
                                    : const Icon(
                                        Icons.person,
                                        color: EditorialColors.lightOnSurfaceVariant,
                                      ),
                              ),
                              const SizedBox(width: 12),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Row(
                                      children: [
                                        Flexible(
                                          child: Text(
                                            post.reporterName,
                                            overflow: TextOverflow.ellipsis,
                                            style: GoogleFonts.notoSansTelugu(
                                              fontSize: 15,
                                              fontWeight: FontWeight.w700,
                                              color: EditorialColors
                                                  .lightOnSurface,
                                            ),
                                          ),
                                        ),
                                        const SizedBox(width: 4),
                                        const Icon(
                                          Icons.verified,
                                          size: 16,
                                          color: EditorialColors.verifiedBlue,
                                        ),
                                      ],
                                    ),
                                    Text(
                                      '${post.mandal} • ${post.district}',
                                      style: GoogleFonts.notoSansTelugu(
                                        fontSize: 12,
                                        color: EditorialColors
                                            .lightOnSurfaceVariant,
                                      ),
                                    ),
                                    if (post.reporterPhone.isNotEmpty)
                                      Text(
                                        post.reporterPhone,
                                        style: GoogleFonts.jetBrainsMono(
                                          fontSize: 12,
                                          color: EditorialColors
                                              .lightOnSurfaceVariant,
                                        ),
                                      ),
                                  ],
                                ),
                              ),
                              Container(
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 10,
                                  vertical: 4,
                                ),
                                decoration: BoxDecoration(
                                  color: EditorialColors.pressGoldTint,
                                  borderRadius: BorderRadius.circular(20),
                                ),
                                child: Text(
                                  'Verified',
                                  style: GoogleFonts.plusJakartaSans(
                                    fontSize: 11.5,
                                    fontWeight: FontWeight.w700,
                                    color: EditorialColors.onPressGoldTint,
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),

                        if (selectedDetailAd != null) ...[
                          const SizedBox(height: 18),
                          selectedDetailAd.allImages.length > 1
                              ? AdSliderCard(ads: [selectedDetailAd])
                              : AdBannerCard(ad: selectedDetailAd),
                        ],
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
        bottomNavigationBar: SafeArea(
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
            decoration: const BoxDecoration(
              color: EditorialColors.lightSurface,
              border: Border(
                top: BorderSide(
                  color: EditorialColors.lightOutlineVariant,
                ),
              ),
            ),
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'ఈ వార్తను షేర్ చేయండి',
                        style: GoogleFonts.notoSansTelugu(
                          fontSize: 12.5,
                          fontWeight: FontWeight.w700,
                          color: EditorialColors.lightOnSurface,
                        ),
                      ),
                      Text(
                        '${post.viewsCount} reads • ${post.mandal}',
                        overflow: TextOverflow.ellipsis,
                        style: GoogleFonts.jetBrainsMono(
                          fontSize: 11.5,
                          color: EditorialColors.lightOnSurfaceVariant,
                        ),
                      ),
                    ],
                  ),
                ),
                ElevatedButton.icon(
                  onPressed: () => NewsShareHelper.shareNewsLink(context, post),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: EditorialColors.whatsappEmerald,
                    foregroundColor: Colors.white,
                    elevation: 0,
                    padding: const EdgeInsets.symmetric(
                      horizontal: 16,
                      vertical: 11,
                    ),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(24),
                    ),
                  ),
                  icon: const Icon(Icons.share, size: 18),
                  label: Text(
                    'WhatsApp షేర్',
                    style: GoogleFonts.notoSansTelugu(
                      fontSize: 13.5,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _headerIconButton({
    required String tooltip,
    required IconData icon,
    required VoidCallback onTap,
  }) {
    return Tooltip(
      message: tooltip,
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(20),
        child: Container(
          width: 40,
          height: 40,
          decoration: BoxDecoration(
            color: EditorialColors.lightCard,
            shape: BoxShape.circle,
            border: Border.all(
              color: EditorialColors.lightOutlineVariant,
            ),
          ),
          child: Icon(
            icon,
            size: 19,
            color: EditorialColors.lightOnSurface,
          ),
        ),
      ),
    );
  }
}
