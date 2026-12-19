import 'package:flutter/foundation.dart';
import 'package:material_ui/material_ui.dart';

class NewsPosterCard extends StatelessWidget {
  final String headline;
  final String bodyText;
  final Uint8List? imageBytes;
  final String? imageUrl;
  final String reporterName;
  final String reporterDesignation;
  final String reporterPhone;
  final String? reporterPhotoUrl;
  final bool isBreakingTemplate;
  final TextStyle? headlineStyle;
  final TextStyle? bodyStyle;
  final VoidCallback? onTapEmptyPhoto;

  const NewsPosterCard({
    super.key,
    required this.headline,
    required this.bodyText,
    this.imageBytes,
    this.imageUrl,
    required this.reporterName,
    this.reporterDesignation = 'News Reporter',
    this.reporterPhone = '',
    this.reporterPhotoUrl,
    this.isBreakingTemplate = true,
    this.headlineStyle,
    this.bodyStyle,
    this.onTapEmptyPhoto,
  });

  @override
  Widget build(BuildContext context) {
    Widget photoWidget;
    if (imageBytes != null) {
      photoWidget = Image.memory(imageBytes!, fit: BoxFit.cover);
    } else if (imageUrl != null && imageUrl!.isNotEmpty) {
      photoWidget = Image.network(
        imageUrl!,
        fit: BoxFit.cover,
        errorBuilder: (_, _, _) => Container(
          color: Colors.grey.shade200,
          alignment: Alignment.center,
          child: const Icon(Icons.image_not_supported, size: 36),
        ),
      );
    } else {
      photoWidget = InkWell(
        onTap: onTapEmptyPhoto,
        child: Container(
          color: Colors.grey.shade200,
          alignment: Alignment.center,
          child: const Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(Icons.add_photo_alternate, size: 36, color: Colors.black45),
              SizedBox(height: 4),
              Text(
                'ఫోటో ఎంచుకోండి (Tap Photo)',
                style: TextStyle(color: Colors.black54),
              ),
            ],
          ),
        ),
      );
    }

    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(12),
        gradient: const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [
            Color(0xFF1E3A8A),
            Color(0xFFDC2626),
            Color(0xFFF59E0B),
          ],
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
                Container(
                  padding: const EdgeInsets.symmetric(vertical: 8),
                  color: const Color(0xFFD32F2F),
                  alignment: Alignment.center,
                  child: Text(
                    isBreakingTemplate ? 'BREAKING NEWS' : 'LATEST NEWS',
                    style: const TextStyle(
                      color: Colors.white,
                      fontWeight: FontWeight.w900,
                      fontSize: 16,
                      letterSpacing: 1.2,
                    ),
                  ),
                ),
                Padding(
                  padding: const EdgeInsets.all(6),
                  child: ClipRRect(
                    borderRadius: BorderRadius.circular(4),
                    child: AspectRatio(
                      aspectRatio: 16 / 9,
                      child: photoWidget,
                    ),
                  ),
                ),
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.symmetric(
                    horizontal: 12,
                    vertical: 8,
                  ),
                  color: const Color(0xFF0B63B6),
                  alignment: Alignment.center,
                  child: Text(
                    headline.isEmpty ? 'హెడ్‌లైన్ ఇక్కడ కనిపిస్తుంది' : headline,
                    textAlign: TextAlign.center,
                    style: headlineStyle ??
                        const TextStyle(
                          fontSize: 17,
                          fontWeight: FontWeight.bold,
                          color: Colors.white,
                          height: 1.3,
                        ),
                  ),
                ),
                Padding(
                  padding: const EdgeInsets.fromLTRB(12, 10, 12, 14),
                  child: Text(
                    bodyText.isEmpty
                        ? 'వార్త వివరాలు ఇక్కడ కనిపిస్తాయి...'
                        : bodyText,
                    textAlign: TextAlign.center,
                    style: bodyStyle ??
                        const TextStyle(
                          fontSize: 12.5,
                          color: Colors.black87,
                          height: 1.45,
                        ),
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
                      ? NetworkImage(reporterPhotoUrl!)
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
                        reporterName.isNotEmpty
                            ? reporterName
                            : 'Reporter Name',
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
                      if (reporterPhone.isNotEmpty)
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
