import 'package:material_ui/material_ui.dart';

import '../core/theme/editorial_theme.dart';

class ShimmerBox extends StatefulWidget {
  final double width;
  final double height;
  final BorderRadius borderRadius;

  const ShimmerBox({
    super.key,
    this.width = double.infinity,
    required this.height,
    this.borderRadius = const BorderRadius.all(Radius.circular(10)),
  });

  @override
  State<ShimmerBox> createState() => _ShimmerBoxState();
}

class _ShimmerBoxState extends State<ShimmerBox>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 1300),
  )..repeat();

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final p = EditorialPalette.of(context);
    final base = p.cardHigh;
    final highlight = p.isDark
        ? Colors.white.withValues(alpha: 0.08)
        : Colors.white.withValues(alpha: 0.75);

    return AnimatedBuilder(
      animation: _controller,
      builder: (context, _) {
        final v = _controller.value * 2 - 1;
        return Container(
          width: widget.width,
          height: widget.height,
          decoration: BoxDecoration(
            borderRadius: widget.borderRadius,
            gradient: LinearGradient(
              begin: Alignment(v - 1, -0.2),
              end: Alignment(v + 1, 0.2),
              colors: [base, highlight, base],
            ),
          ),
        );
      },
    );
  }
}

class NewsFeedShimmerSkeleton extends StatelessWidget {
  const NewsFeedShimmerSkeleton({super.key});

  @override
  Widget build(BuildContext context) {
    final p = EditorialPalette.of(context);
    return Padding(
      padding: const EdgeInsets.all(16),
      child: Container(
        decoration: BoxDecoration(
          color: p.card,
          borderRadius: BorderRadius.circular(18),
          border: Border.all(color: p.outlineVariant),
        ),
        clipBehavior: Clip.antiAlias,
        child: const Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisSize: MainAxisSize.min,
          children: [
            ShimmerBox(height: 220, borderRadius: BorderRadius.zero),
            Padding(
              padding: EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  ShimmerBox(width: 120, height: 22),
                  SizedBox(height: 14),
                  ShimmerBox(height: 24),
                  SizedBox(height: 8),
                  ShimmerBox(width: 220, height: 24),
                  SizedBox(height: 16),
                  ShimmerBox(height: 14),
                  SizedBox(height: 8),
                  ShimmerBox(height: 14),
                  SizedBox(height: 8),
                  ShimmerBox(width: 180, height: 14),
                  SizedBox(height: 18),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      ShimmerBox(width: 120, height: 34),
                      ShimmerBox(width: 110, height: 36),
                    ],
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
