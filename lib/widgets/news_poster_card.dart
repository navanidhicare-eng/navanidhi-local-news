import 'package:flutter/foundation.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:intl/intl.dart';
import 'package:material_ui/material_ui.dart';

import 'smart_network_image.dart';

enum PosterTemplate {
  paperCut('పేపర్ కటింగ్'),
  breaking('BREAKING'),
  localSpecial('ప్రత్యేక వార్త'),
  alert('ALERT'),
  development('అభివృద్ధి');

  final String label;
  const PosterTemplate(this.label);
}

enum PosterPhotoLayout {
  single('1 Photo'),
  sideBySide('Side by Side'),
  topBottom('Top & Bottom'),
  noImage('Logo');

  final String label;
  const PosterPhotoLayout(this.label);
}

class NewsPosterCard extends StatelessWidget {
  final String headline;
  final String subHeading;
  final String bodyText;
  final Uint8List? imageBytes;
  final Uint8List? secondImageBytes;
  final String? imageUrl;
  final PosterPhotoLayout photoLayout;
  final String district;
  final String mandal;
  final String reporterName;
  final String reporterDesignation;
  final String reporterPhone;
  final String? reporterPhotoUrl;
  final PosterTemplate template;
  final String brandName;
  final TextStyle? headlineStyle;
  final TextStyle? bodyStyle;
  final VoidCallback? onTapEmptyPhoto;
  final VoidCallback? onTapSecondPhoto;
  final Alignment photo1Alignment;
  final Alignment photo2Alignment;
  final ValueChanged<Offset>? onDragPhoto1;
  final ValueChanged<Offset>? onDragPhoto2;
  final ValueChanged<bool>? onDragStateChanged;
  final bool showNavanidhiBranding;
  final Uint8List? customLogoBytes;
  final double? headlineFontSize;
  final Color? headlineColor;
  final DateTime? publishedAt;
  final int? bodyMaxLines;
  final double? maxPhotoHeight;

  const NewsPosterCard({
    super.key,
    required this.headline,
    this.subHeading = '',
    required this.bodyText,
    this.imageBytes,
    this.secondImageBytes,
    this.imageUrl,
    this.photoLayout = PosterPhotoLayout.single,
    this.district = '',
    this.mandal = '',
    required this.reporterName,
    this.reporterDesignation = 'News Reporter',
    this.reporterPhone = '',
    this.reporterPhotoUrl,
    this.template = PosterTemplate.paperCut,
    this.brandName = 'నవనిధి లోకల్ న్యూస్',
    this.headlineStyle,
    this.bodyStyle,
    this.onTapEmptyPhoto,
    this.onTapSecondPhoto,
    this.photo1Alignment = Alignment.center,
    this.photo2Alignment = Alignment.center,
    this.onDragPhoto1,
    this.onDragPhoto2,
    this.onDragStateChanged,
    this.showNavanidhiBranding = true,
    this.customLogoBytes,
    this.headlineFontSize,
    this.headlineColor,
    this.publishedAt,
    this.bodyMaxLines,
    this.maxPhotoHeight,
  });

  Widget _buildSinglePhoto({
    Uint8List? bytes,
    String? url,
    VoidCallback? onTap,
    Alignment alignment = Alignment.center,
    ValueChanged<Offset>? onDrag,
    String emptyLabel = 'ఫోటో ఎంచుకోండి (Tap Photo)',
  }) {
    if (bytes != null) {
      final img = Image.memory(
        bytes,
        fit: BoxFit.cover,
        alignment: alignment,
      );
      if (onDrag == null) return img;
      return Listener(
        onPointerDown: (_) => onDragStateChanged?.call(true),
        onPointerUp: (_) => onDragStateChanged?.call(false),
        onPointerCancel: (_) => onDragStateChanged?.call(false),
        child: GestureDetector(
          behavior: HitTestBehavior.opaque,
          onPanUpdate: (details) => onDrag(details.delta),
          child: img,
        ),
      );
    }
    if (url != null && url.isNotEmpty) {
      return SmartNetworkImage(imageUrl: url, fit: BoxFit.cover);
    }
    return InkWell(
      onTap: onTap,
      child: Container(
        color: Colors.grey.shade200,
        alignment: Alignment.center,
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Icon(Icons.add_photo_alternate, size: 30, color: Colors.black45),
            const SizedBox(height: 4),
            Text(
              emptyLabel,
              textAlign: TextAlign.center,
              style: const TextStyle(color: Colors.black54, fontSize: 12),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildPhotoSection() {
    if (photoLayout == PosterPhotoLayout.noImage) {
      return AspectRatio(
        aspectRatio: 16 / 9,
        child: Container(
          color: Colors.white,
          padding: const EdgeInsets.all(20),
          alignment: Alignment.center,
          child: showNavanidhiBranding
              ? Image.asset(
                  'assets/images/navanidhi_wordmark.png',
                  fit: BoxFit.contain,
                )
              : (customLogoBytes != null
                  ? Image.memory(
                      customLogoBytes!,
                      fit: BoxFit.contain,
                    )
                  : Text(
                      brandName.isNotEmpty ? brandName : 'నవనిధి లోకల్ న్యూస్',
                      textAlign: TextAlign.center,
                      style: const TextStyle(
                        color: Color(0xFF0F2557),
                        fontSize: 24,
                        fontWeight: FontWeight.w900,
                      ),
                    )),
        ),
      );
    }

    if (photoLayout == PosterPhotoLayout.sideBySide) {
      return AspectRatio(
        aspectRatio: 16 / 9,
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Expanded(
              child: _buildSinglePhoto(
                bytes: imageBytes,
                url: imageUrl,
                onTap: onTapEmptyPhoto,
                alignment: photo1Alignment,
                onDrag: onDragPhoto1,
                emptyLabel: 'ఫోటో 1',
              ),
            ),
            const SizedBox(width: 4),
            Expanded(
              child: _buildSinglePhoto(
                bytes: secondImageBytes,
                onTap: onTapSecondPhoto ?? onTapEmptyPhoto,
                alignment: photo2Alignment,
                onDrag: onDragPhoto2,
                emptyLabel: 'ఫోటో 2',
              ),
            ),
          ],
        ),
      );
    }

    if (photoLayout == PosterPhotoLayout.topBottom) {
      return Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          AspectRatio(
            aspectRatio: 16 / 7,
            child: _buildSinglePhoto(
              bytes: imageBytes,
              url: imageUrl,
              onTap: onTapEmptyPhoto,
              alignment: photo1Alignment,
              onDrag: onDragPhoto1,
              emptyLabel: 'ఫోటో 1 (Top)',
            ),
          ),
          const SizedBox(height: 4),
          AspectRatio(
            aspectRatio: 16 / 7,
            child: _buildSinglePhoto(
              bytes: secondImageBytes,
              onTap: onTapSecondPhoto ?? onTapEmptyPhoto,
              alignment: photo2Alignment,
              onDrag: onDragPhoto2,
              emptyLabel: 'ఫోటో 2 (Bottom)',
            ),
          ),
        ],
      );
    }

    if (photoLayout == PosterPhotoLayout.single &&
        imageBytes != null &&
        photo1Alignment == Alignment.center) {
      return ConstrainedBox(
        constraints: BoxConstraints(
          minHeight: maxPhotoHeight != null ? 120 : 160,
          maxHeight: maxPhotoHeight ?? 380,
        ),
        child: SizedBox(
          width: double.infinity,
          child: Image.memory(
            imageBytes!,
            fit: BoxFit.contain,
          ),
        ),
      );
    }

    if (photoLayout == PosterPhotoLayout.single &&
        imageBytes == null &&
        imageUrl != null &&
        imageUrl!.isNotEmpty) {
      return ConstrainedBox(
        constraints: BoxConstraints(
          minHeight: maxPhotoHeight != null ? 120 : 160,
          maxHeight: maxPhotoHeight ?? 380,
        ),
        child: SizedBox(
          width: double.infinity,
          child: SmartNetworkImage(
            imageUrl: imageUrl!,
            fit: BoxFit.contain,
          ),
        ),
      );
    }

    return AspectRatio(
      aspectRatio: 16 / 9,
      child: _buildSinglePhoto(
        bytes: imageBytes,
        url: imageUrl,
        onTap: onTapEmptyPhoto,
        alignment: photo1Alignment,
        onDrag: onDragPhoto1,
      ),
    );
  }

  Widget _buildBrandLogoWidget({double height = 44}) {
    if (showNavanidhiBranding) {
      return Image.asset(
        'assets/images/navanidhi_wordmark.png',
        height: height,
        fit: BoxFit.contain,
      );
    }
    if (customLogoBytes != null) {
      return ConstrainedBox(
        constraints: BoxConstraints(maxWidth: 190, maxHeight: height),
        child: Image.memory(
          customLogoBytes!,
          height: height,
          fit: BoxFit.contain,
        ),
      );
    }
    return Container(
      padding: const EdgeInsets.symmetric(
        horizontal: 8,
        vertical: 3,
      ),
      color: const Color(0xFFB91C1C),
      child: Text(
        brandName.isNotEmpty ? brandName : 'నవనిధి లోకల్ న్యూస్',
        style: const TextStyle(
          color: Colors.white,
          fontWeight: FontWeight.w900,
          fontSize: 12,
        ),
      ),
    );
  }

  Widget? _buildWatermarkOverlay() {
    if (!showNavanidhiBranding && customLogoBytes == null) return null;
    return Positioned.fill(
      child: IgnorePointer(
        child: Center(
          child: Opacity(
            opacity: 0.09,
            child: showNavanidhiBranding
                ? Image.asset(
                    'assets/images/navanidhi_wordmark.png',
                    width: 250,
                    fit: BoxFit.contain,
                  )
                : Image.memory(
                    customLogoBytes!,
                    width: 250,
                    fit: BoxFit.contain,
                  ),
          ),
        ),
      ),
    );
  }

  Widget _buildPaperCutPoster() {
    final today = DateFormat('dd MMM yyyy').format(publishedAt ?? DateTime.now());
    final place = [mandal, district].where((s) => s.isNotEmpty).join(', ');
    final effectiveHeadlineStyle = headlineStyle ?? GoogleFonts.mandali();
    final effectiveBodyStyle = bodyStyle ?? GoogleFonts.mandali();

    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(6),
        border: Border.all(color: const Color(0xFFCBD5E1), width: 1.2),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.18),
            blurRadius: 10,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      padding: const EdgeInsets.fromLTRB(12, 10, 12, 10),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          // Newspaper Masthead
          Row(
            children: [
              _buildBrandLogoWidget(height: 44),
              const SizedBox(width: 8),
              Expanded(
                child: Text(
                  place.isEmpty ? today : '$place • $today',
                  textAlign: TextAlign.right,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    color: Color(0xFF4B5563),
                    fontSize: 10.5,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ),
            ],
          ),
            const SizedBox(height: 5),
            Container(height: 2, color: Colors.black87),
            const SizedBox(height: 2),
            Container(height: 0.8, color: Colors.black54),
            const SizedBox(height: 8),

            // Soft ice-blue news content area (like modern e-paper clipping)
            Container(
              padding: const EdgeInsets.fromLTRB(10, 10, 10, 12),
              decoration: BoxDecoration(
                color: const Color(0xFFF8FAFE),
                borderRadius: BorderRadius.circular(8),
              ),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  // Bold Newspaper Headline
                  Text(
              headline.isEmpty ? 'వార్త హెడ్‌లైన్ ఇక్కడ కనిపిస్తుంది' : headline,
              textAlign: TextAlign.center,
              style: effectiveHeadlineStyle.copyWith(
                color: headlineColor ?? const Color(0xFF111827),
                fontSize: headlineFontSize ?? 20,
                fontWeight: FontWeight.w900,
                height: 1.25,
              ),
            ),
            if (subHeading.isNotEmpty) ...[
              const SizedBox(height: 4),
              Text(
                subHeading,
                textAlign: TextAlign.center,
                style: effectiveBodyStyle.copyWith(
                  color: const Color(0xFFB91C1C),
                  fontSize: 13.5,
                  fontWeight: FontWeight.w700,
                  height: 1.3,
                ),
              ),
            ],
            const SizedBox(height: 8),

            // Photo with classic paper border
            Container(
              decoration: BoxDecoration(
                border: Border.all(color: Colors.black54, width: 1),
              ),
              child: _buildPhotoSection(),
            ),
            const SizedBox(height: 10),

            // Newsprint Body Text with authentic dateline (Mandal, Date, Reporter)
            Stack(
              alignment: Alignment.center,
              children: [
                ?_buildWatermarkOverlay(),
                Text.rich(
                  TextSpan(
                    style: effectiveBodyStyle.copyWith(
                      color: const Color(0xFF111827),
                      fontSize: 15,
                      fontWeight: FontWeight.w500,
                      height: 1.55,
                    ),
                    children: [
                      TextSpan(
                        text:
                            '${mandal.isNotEmpty ? mandal : district}, $today (${showNavanidhiBranding ? 'నవనిధి' : (brandName.isNotEmpty ? brandName : (reporterName.isNotEmpty ? reporterName : 'రిపోర్టర్'))}): ',
                        style: const TextStyle(
                          fontWeight: FontWeight.w800,
                          color: Color(0xFF111827),
                        ),
                      ),
                      TextSpan(
                        text: bodyText.isEmpty
                            ? 'వార్త వివరాలు ఇక్కడ కనిపిస్తాయి...'
                            : bodyText,
                      ),
                    ],
                  ),
                  textAlign: TextAlign.start,
                  maxLines: bodyMaxLines,
                  overflow: bodyMaxLines != null
                      ? TextOverflow.ellipsis
                      : TextOverflow.clip,
                ),
              ],
            ),
                ],
              ),
            ),
            const SizedBox(height: 10),
            Container(height: 1, color: Colors.black38),
            const SizedBox(height: 6),

            // Classic Paper Reporter Credit Strip
            Row(
              children: [
                CircleAvatar(
                  radius: 15,
                  backgroundColor: const Color(0xFF1E293B),
                  backgroundImage: (reporterPhotoUrl != null &&
                          reporterPhotoUrl!.isNotEmpty)
                      ? smartImageProvider(reporterPhotoUrl!)
                      : null,
                  child: (reporterPhotoUrl == null || reporterPhotoUrl!.isEmpty)
                      ? const Icon(Icons.person, color: Colors.white, size: 17)
                      : null,
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    'రిపోర్టర్: ${reporterName.isNotEmpty ? reporterName : 'Reporter Name'} News',
                    style: const TextStyle(
                      color: Color(0xFF111827),
                      fontWeight: FontWeight.bold,
                      fontSize: 11.5,
                    ),
                  ),
                ),
                if (!showNavanidhiBranding && reporterPhone.isNotEmpty)
                  Text(
                    '📞 $reporterPhone',
                    style: const TextStyle(
                      color: Color(0xFFB91C1C),
                      fontWeight: FontWeight.bold,
                      fontSize: 11.5,
                    ),
                  ),
              ],
            ),
          ],
        ),
    );
  }

  @override
  Widget build(BuildContext context) {
    if (template == PosterTemplate.paperCut) {
      return _buildPaperCutPoster();
    }

    late final List<Color> frameGradient;
    late final Color headerColor;
    late final Color headerTextColor;
    late final String headerText;
    late final Color headlineStripColor;

    switch (template) {
      case PosterTemplate.breaking:
        frameGradient = const [
          Color(0xFF1E3A8A),
          Color(0xFFDC2626),
          Color(0xFFF59E0B),
        ];
        headerColor = const Color(0xFFD32F2F);
        headerTextColor = Colors.white;
        headerText = 'BREAKING NEWS';
        headlineStripColor = const Color(0xFF0B63B6);
      case PosterTemplate.localSpecial:
        frameGradient = const [
          Color(0xFF0F172A),
          Color(0xFF1D4ED8),
          Color(0xFFD97706),
        ];
        headerColor = const Color(0xFFD97706);
        headerTextColor = Colors.white;
        headerText = mandal.isNotEmpty
            ? 'ప్రత్యేక వార్త • $mandal'
            : 'ప్రత్యేక వార్త • LOCAL SPECIAL';
        headlineStripColor = const Color(0xFF1E3A8A);
      case PosterTemplate.alert:
        frameGradient = const [
          Color(0xFF111827),
          Color(0xFF7F1D1D),
          Color(0xFF111827),
        ];
        headerColor = const Color(0xFFFACC15);
        headerTextColor = Colors.black;
        headerText = 'ALERT • ప్రత్యేక హెచ్చరిక';
        headlineStripColor = const Color(0xFF991B1B);
      case PosterTemplate.development:
        frameGradient = const [
          Color(0xFF064E3B),
          Color(0xFF059669),
          Color(0xFF0EA5E9),
        ];
        headerColor = const Color(0xFF047857);
        headerTextColor = Colors.white;
        headerText = 'శుభవార్త • అభివృద్ధి';
        headlineStripColor = const Color(0xFF065F46);
      case PosterTemplate.paperCut:
        return _buildPaperCutPoster();
    }

    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(12),
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: frameGradient,
        ),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Container(
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(14),
              boxShadow: [
                BoxShadow(
                  color: Colors.black.withValues(alpha: 0.25),
                  blurRadius: 8,
                  offset: const Offset(0, 4),
                ),
              ],
            ),
            clipBehavior: Clip.antiAlias,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Padding(
                  padding: const EdgeInsets.fromLTRB(10, 8, 10, 6),
                  child: Row(
                    children: [
                      _buildBrandLogoWidget(height: 36),
                      const SizedBox(width: 8),
                      Expanded(
                        child: Text(
                          [mandal, district]
                                  .where((s) => s.isNotEmpty)
                                  .isEmpty
                              ? DateFormat('dd MMM yyyy')
                                  .format(publishedAt ?? DateTime.now())
                              : '${[mandal, district].where((s) => s.isNotEmpty).join(', ')} • ${DateFormat('dd MMM yyyy').format(publishedAt ?? DateTime.now())}',
                          textAlign: TextAlign.right,
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                            color: Color(0xFF4B5563),
                            fontSize: 10.5,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
                Container(
                  padding: const EdgeInsets.symmetric(vertical: 8),
                  color: headerColor,
                  alignment: Alignment.center,
                  child: Text(
                    headerText,
                    style: TextStyle(
                      color: headerTextColor,
                      fontWeight: FontWeight.w900,
                      fontSize: 16,
                      letterSpacing: 1.0,
                    ),
                  ),
                ),
                Padding(
                  padding: const EdgeInsets.all(6),
                  child: ClipRRect(
                    borderRadius: BorderRadius.circular(4),
                    child: _buildPhotoSection(),
                  ),
                ),
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.symmetric(
                    horizontal: 12,
                    vertical: 8,
                  ),
                  color: headlineStripColor,
                  alignment: Alignment.center,
                  child: Text(
                    headline.isEmpty ? 'హెడ్‌లైన్ ఇక్కడ కనిపిస్తుంది' : headline,
                    textAlign: TextAlign.center,
                    style: (headlineStyle ??
                            GoogleFonts.mandali(
                              fontWeight: FontWeight.bold,
                              color: Colors.white,
                              height: 1.3,
                            ))
                        .copyWith(
                      fontSize: headlineFontSize ?? 17,
                      color: headlineColor ?? Colors.white,
                    ),
                  ),
                ),
                if (subHeading.isNotEmpty)
                  Padding(
                    padding: const EdgeInsets.fromLTRB(12, 10, 12, 0),
                    child: Text(
                      subHeading,
                      textAlign: TextAlign.center,
                      style: (bodyStyle ?? GoogleFonts.mandali()).copyWith(
                        fontSize: 14,
                        fontWeight: FontWeight.bold,
                        color: headlineStripColor,
                        height: 1.3,
                      ),
                    ),
                  ),
                Padding(
                  padding: const EdgeInsets.fromLTRB(12, 10, 12, 14),
                  child: Stack(
                    alignment: Alignment.center,
                    children: [
                      ?_buildWatermarkOverlay(),
                      Text(
                        bodyText.isEmpty
                            ? 'వార్త వివరాలు ఇక్కడ కనిపిస్తాయి...'
                            : bodyText,
                        textAlign: TextAlign.center,
                        maxLines: bodyMaxLines,
                        overflow: bodyMaxLines != null
                            ? TextOverflow.ellipsis
                            : TextOverflow.clip,
                        style: bodyStyle ??
                            GoogleFonts.mandali(
                              fontSize: 15,
                              fontWeight: FontWeight.w500,
                              color: const Color(0xFF111827),
                              height: 1.55,
                            ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 10),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(36),
              gradient: const LinearGradient(
                colors: [Color(0xFF0369A1), Color(0xFF38BDF8)],
              ),
              boxShadow: [
                BoxShadow(
                  color: Colors.black.withValues(alpha: 0.25),
                  blurRadius: 6,
                  offset: const Offset(0, 3),
                ),
              ],
            ),
            child: Row(
              children: [
                CircleAvatar(
                  radius: 22,
                  backgroundColor: Colors.white.withValues(alpha: 0.25),
                  backgroundImage: (reporterPhotoUrl != null &&
                          reporterPhotoUrl!.isNotEmpty)
                      ? smartImageProvider(reporterPhotoUrl!)
                      : null,
                  child: (reporterPhotoUrl == null || reporterPhotoUrl!.isEmpty)
                      ? const Icon(Icons.person, color: Colors.white, size: 26)
                      : null,
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        '${reporterName.isNotEmpty ? reporterName : 'Reporter Name'} News',
                        style: const TextStyle(
                          color: Colors.white,
                          fontWeight: FontWeight.bold,
                          fontSize: 14,
                        ),
                      ),
                      Text(
                        reporterDesignation,
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 11.5,
                        ),
                      ),
                      if (!showNavanidhiBranding && reporterPhone.isNotEmpty)
                        Row(
                          children: [
                            const Icon(
                              Icons.phone,
                              size: 12,
                              color: Colors.white,
                            ),
                            const SizedBox(width: 4),
                            Text(
                              reporterPhone,
                              style: const TextStyle(
                                color: Colors.white,
                                fontSize: 11.5,
                                fontWeight: FontWeight.w500,
                              ),
                            ),
                          ],
                        ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
