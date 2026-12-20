import 'package:flutter/services.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:material_ui/material_ui.dart';

import '../core/theme/editorial_theme.dart';

enum FeedbackType { success, error, warning, info }

class AppFeedback {
  AppFeedback._();

  static void showSuccess(
    BuildContext context,
    String message, {
    String? title,
    Duration duration = const Duration(seconds: 3),
  }) {
    _show(
      context,
      type: FeedbackType.success,
      title: title ?? 'విజయవంతమైంది (Success)',
      message: message,
      duration: duration,
    );
  }

  static void showError(
    BuildContext context,
    String message, {
    String? title,
    Duration duration = const Duration(seconds: 4),
  }) {
    _show(
      context,
      type: FeedbackType.error,
      title: title ?? 'లోపం (Error)',
      message: message,
      duration: duration,
    );
  }

  static void showWarning(
    BuildContext context,
    String message, {
    String? title,
    Duration duration = const Duration(seconds: 4),
  }) {
    _show(
      context,
      type: FeedbackType.warning,
      title: title ?? 'హెచ్చరిక (Warning)',
      message: message,
      duration: duration,
    );
  }

  static void showInfo(
    BuildContext context,
    String message, {
    String? title,
    Duration duration = const Duration(seconds: 3),
  }) {
    _show(
      context,
      type: FeedbackType.info,
      title: title ?? 'సమాచారం (Info)',
      message: message,
      duration: duration,
    );
  }

  static void _show(
    BuildContext context, {
    required FeedbackType type,
    required String title,
    required String message,
    required Duration duration,
  }) {
    if (!context.mounted) return;
    HapticFeedback.lightImpact();

    final p = EditorialPalette.of(context);
    final (Color accent, Color tint, IconData icon) = switch (type) {
      FeedbackType.success => (
          EditorialColors.whatsappEmerald,
          EditorialColors.whatsappEmeraldTint,
          Icons.check_circle_rounded,
        ),
      FeedbackType.error => (
          EditorialColors.breakingCrimson,
          EditorialColors.breakingCrimsonTint,
          Icons.error_rounded,
        ),
      FeedbackType.warning => (
          EditorialColors.pressGold,
          EditorialColors.pressGoldTint,
          Icons.warning_amber_rounded,
        ),
      FeedbackType.info => (
          EditorialColors.verifiedBlue,
          const Color(0xFFE0F2FE),
          Icons.info_rounded,
        ),
    };

    final messenger = ScaffoldMessenger.maybeOf(context);
    if (messenger == null) return;
    messenger.hideCurrentSnackBar();
    messenger.showSnackBar(
      SnackBar(
        behavior: SnackBarBehavior.floating,
        backgroundColor: Colors.transparent,
        elevation: 0,
        duration: duration,
        margin: const EdgeInsets.fromLTRB(16, 0, 16, 16),
        padding: EdgeInsets.zero,
        content: Container(
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
          decoration: BoxDecoration(
            color: p.card,
            borderRadius: BorderRadius.circular(14),
            border: Border.all(color: accent.withValues(alpha: 0.7), width: 1.5),
            boxShadow: [
              BoxShadow(
                color: Colors.black.withValues(alpha: 0.16),
                blurRadius: 16,
                offset: const Offset(0, 6),
              ),
            ],
          ),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Container(
                width: 36,
                height: 36,
                decoration: BoxDecoration(
                  color: tint,
                  shape: BoxShape.circle,
                ),
                child: Icon(icon, color: accent, size: 20),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      title,
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 12.5,
                        fontWeight: FontWeight.w800,
                        color: accent,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      message,
                      style: GoogleFonts.notoSansTelugu(
                        fontSize: 13,
                        fontWeight: FontWeight.w500,
                        color: p.onSurface,
                        height: 1.35,
                      ),
                    ),
                  ],
                ),
              ),
              InkWell(
                onTap: () => messenger.hideCurrentSnackBar(),
                borderRadius: BorderRadius.circular(12),
                child: Padding(
                  padding: const EdgeInsets.all(4),
                  child: Icon(
                    Icons.close_rounded,
                    size: 18,
                    color: p.onSurfaceVariant,
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
