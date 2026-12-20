import 'dart:async';

import 'package:material_ui/material_ui.dart';

import '../models/ad_model.dart';
import 'ad_banner_card.dart';

class _AdSlide {
  final AdModel ad;
  final String imageUrl;

  const _AdSlide({required this.ad, required this.imageUrl});
}

/// Horizontal auto-sliding Ad Carousel supporting up to 4 images per Slider Ad.
class AdSliderCard extends StatefulWidget {
  final List<AdModel> ads;

  const AdSliderCard({super.key, required this.ads});

  @override
  State<AdSliderCard> createState() => _AdSliderCardState();
}

class _AdSliderCardState extends State<AdSliderCard> {
  final PageController _controller = PageController();
  Timer? _timer;
  int _currentPage = 0;

  List<_AdSlide> get _slides {
    final list = <_AdSlide>[];
    for (final ad in widget.ads) {
      final imgs = ad.allImages;
      if (imgs.isEmpty) {
        list.add(_AdSlide(ad: ad, imageUrl: ''));
      } else {
        for (final img in imgs) {
          list.add(_AdSlide(ad: ad, imageUrl: img));
        }
      }
    }
    return list;
  }

  @override
  void initState() {
    super.initState();
    _startAutoSlide();
  }

  @override
  void didUpdateWidget(covariant AdSliderCard oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.ads != widget.ads) {
      _currentPage = 0;
      _startAutoSlide();
    }
  }

  void _startAutoSlide() {
    _timer?.cancel();
    final total = _slides.length;
    if (total <= 1) return;
    _timer = Timer.periodic(const Duration(seconds: 4), (_) {
      if (!mounted || !_controller.hasClients) return;
      final next = (_currentPage + 1) % total;
      _controller.animateToPage(
        next,
        duration: const Duration(milliseconds: 400),
        curve: Curves.easeInOut,
      );
    });
  }

  @override
  void dispose() {
    _timer?.cancel();
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final slides = _slides;
    if (slides.isEmpty) return const SizedBox.shrink();
    if (slides.length == 1) {
      return AdBannerCard(
        ad: slides.first.ad.copyWith(imageUrl: slides.first.imageUrl),
      );
    }

    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        SizedBox(
          height: 220,
          child: PageView.builder(
            controller: _controller,
            itemCount: slides.length,
            onPageChanged: (idx) => setState(() => _currentPage = idx),
            itemBuilder: (_, index) {
              final s = slides[index];
              return AdBannerCard(ad: s.ad.copyWith(imageUrl: s.imageUrl));
            },
          ),
        ),
        Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: List.generate(slides.length, (i) {
            final active = i == _currentPage;
            return AnimatedContainer(
              duration: const Duration(milliseconds: 250),
              margin: const EdgeInsets.symmetric(horizontal: 3, vertical: 4),
              width: active ? 16 : 6,
              height: 6,
              decoration: BoxDecoration(
                color: active ? Colors.red.shade700 : Colors.grey.shade400,
                borderRadius: BorderRadius.circular(4),
              ),
            );
          }),
        ),
      ],
    );
  }
}
