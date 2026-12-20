import 'package:material_ui/material_ui.dart';

import '../../models/ad_model.dart';
import '../../models/news_post.dart';
import '../../widgets/ad_banner_card.dart';
import '../../widgets/ad_slider_card.dart';
import '../../widgets/full_page_ad_dialog.dart';

/// Builds a mixed feed of [NewsPost] items and [AdModel] items where each ad
/// is placed right after [AdModel.showAfterNews] news posts.
List<Object> buildNewsAndAdsFeed(List<NewsPost> posts, List<AdModel> ads) {
  final items = <Object>[];
  if (posts.isEmpty) return items;

  final adsByPosition = <int, List<AdModel>>{};
  for (final ad in ads) {
    if (ad.adType == 'detail') continue;
    final pos = ad.showAfterNews < 1 ? 1 : ad.showAfterNews;
    adsByPosition.putIfAbsent(pos, () => []).add(ad);
  }

  final placedPositions = <int>{};
  for (var i = 0; i < posts.length; i++) {
    items.add(posts[i]);
    final count = i + 1;
    final matching = adsByPosition[count];
    if (matching != null) {
      placedPositions.add(count);
      items.addAll(matching);
    }
  }

  // Append any ads whose configured position exceeds the current post count
  final remainingKeys = adsByPosition.keys
      .where((k) => !placedPositions.contains(k))
      .toList()
    ..sort();
  for (final k in remainingKeys) {
    items.addAll(adsByPosition[k]!);
  }

  return items;
}

Widget buildAdWidgetForFeed(AdModel ad) {
  if (ad.isFullPage) {
    return FullPageAdCard(ad: ad);
  }
  if (ad.isSlider) {
    return AdSliderCard(ads: [ad]);
  }
  return AdBannerCard(ad: ad);
}
