import 'package:google_fonts/google_fonts.dart';
import 'package:material_ui/material_ui.dart';

/// Design tokens exported from the Navanidhi Stitch Editorial system.
class EditorialColors {
  EditorialColors._();

  static const Color breakingCrimson = Color(0xFFC62828);
  static const Color breakingCrimsonHover = Color(0xFFA61D1D);
  static const Color breakingCrimsonTint = Color(0xFFFEE2E2);
  static const Color onBreakingCrimsonTint = Color(0xFF991B1B);

  static const Color pressGold = Color(0xFFB45309);
  static const Color pressGoldTint = Color(0xFFFEF3C7);
  static const Color onPressGoldTint = Color(0xFF78350F);

  static const Color whatsappEmerald = Color(0xFF16A34A);
  static const Color whatsappEmeraldTint = Color(0xFFDCFCE7);
  static const Color verifiedBlue = Color(0xFF0284C7);
  static const Color civicEmerald = Color(0xFF059669);
  static const Color editorialNavy = Color(0xFF1E3A8A);

  static const Color lightSurface = Color(0xFFFAF8F4);
  static const Color lightCard = Color(0xFFFFFFFF);
  static const Color lightSurfaceLow = Color(0xFFFDF8EC);
  static const Color lightSurfaceContainer = Color(0xFFF4EFE6);
  static const Color lightOnSurface = Color(0xFF141413);
  static const Color lightOnSurfaceVariant = Color(0xFF57534E);
  static const Color lightOutline = Color(0xFFC7BEB0);
  static const Color lightOutlineVariant = Color(0xFFE7E2D8);

  static const Color darkSurface = Color(0xFF0F1419);
  static const Color darkCard = Color(0xFF19212C);
  static const Color darkCardHigh = Color(0xFF222C3A);
  static const Color darkOnSurface = Color(0xFFF8FAFC);
  static const Color darkOnSurfaceVariant = Color(0xFF94A3B8);
  static const Color darkOutline = Color(0xFF3B495C);
  static const Color darkOutlineVariant = Color(0xFF2A3544);
}

/// Adaptive color palette resolved from the current [ThemeData.brightness].
class EditorialPalette {
  final bool isDark;
  final Color surface;
  final Color card;
  final Color cardHigh;
  final Color surfaceContainer;
  final Color onSurface;
  final Color onSurfaceVariant;
  final Color outline;
  final Color outlineVariant;
  final Color inputFill;
  final Color accentGoldText;

  const EditorialPalette._({
    required this.isDark,
    required this.surface,
    required this.card,
    required this.cardHigh,
    required this.surfaceContainer,
    required this.onSurface,
    required this.onSurfaceVariant,
    required this.outline,
    required this.outlineVariant,
    required this.inputFill,
    required this.accentGoldText,
  });

  static EditorialPalette of(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    if (isDark) {
      return const EditorialPalette._(
        isDark: true,
        surface: EditorialColors.darkSurface,
        card: EditorialColors.darkCard,
        cardHigh: EditorialColors.darkCardHigh,
        surfaceContainer: EditorialColors.darkCardHigh,
        onSurface: EditorialColors.darkOnSurface,
        onSurfaceVariant: EditorialColors.darkOnSurfaceVariant,
        outline: EditorialColors.darkOutline,
        outlineVariant: EditorialColors.darkOutlineVariant,
        inputFill: EditorialColors.darkCardHigh,
        accentGoldText: EditorialColors.pressGoldTint,
      );
    }
    return const EditorialPalette._(
      isDark: false,
      surface: EditorialColors.lightSurface,
      card: EditorialColors.lightCard,
      cardHigh: EditorialColors.lightSurfaceLow,
      surfaceContainer: EditorialColors.lightSurfaceContainer,
      onSurface: EditorialColors.lightOnSurface,
      onSurfaceVariant: EditorialColors.lightOnSurfaceVariant,
      outline: EditorialColors.lightOutline,
      outlineVariant: EditorialColors.lightOutlineVariant,
      inputFill: EditorialColors.lightSurface,
      accentGoldText: EditorialColors.pressGold,
    );
  }
}

class EditorialTheme {
  EditorialTheme._();

  static ThemeData get lightTheme => ThemeData(
        brightness: Brightness.light,
        useMaterial3: true,
        scaffoldBackgroundColor: EditorialColors.lightSurface,
        colorScheme: ColorScheme.fromSeed(
          seedColor: EditorialColors.breakingCrimson,
          brightness: Brightness.light,
          surface: EditorialColors.lightSurface,
        ),
      );

  static ThemeData get darkTheme => ThemeData(
        brightness: Brightness.dark,
        useMaterial3: true,
        scaffoldBackgroundColor: EditorialColors.darkSurface,
        colorScheme: ColorScheme.fromSeed(
          seedColor: EditorialColors.breakingCrimson,
          brightness: Brightness.dark,
          surface: EditorialColors.darkSurface,
        ),
      );

  static InputDecoration inputDecoration({
    BuildContext? context,
    String? hintText,
    Widget? suffixIcon,
  }) {
    final isDark =
        context != null && Theme.of(context).brightness == Brightness.dark;
    final fill = isDark
        ? EditorialColors.darkCardHigh
        : EditorialColors.lightSurface;
    final border = isDark
        ? EditorialColors.darkOutlineVariant
        : EditorialColors.lightOutlineVariant;
    final hintColor = (isDark
            ? EditorialColors.darkOnSurfaceVariant
            : EditorialColors.lightOnSurfaceVariant)
        .withValues(alpha: 0.7);
    final focusColor = isDark
        ? EditorialColors.pressGoldTint
        : EditorialColors.breakingCrimson;

    return InputDecoration(
      hintText: hintText,
      hintStyle: GoogleFonts.plusJakartaSans(
        fontSize: 14,
        color: hintColor,
      ),
      filled: true,
      fillColor: fill,
      contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
      suffixIcon: suffixIcon,
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(8),
        borderSide: BorderSide(color: border, width: 1),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(8),
        borderSide: BorderSide(color: focusColor, width: 1.5),
      ),
      errorBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(8),
        borderSide: const BorderSide(
          color: EditorialColors.breakingCrimson,
          width: 1,
        ),
      ),
      focusedErrorBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(8),
        borderSide: const BorderSide(
          color: EditorialColors.breakingCrimson,
          width: 1.5,
        ),
      ),
    );
  }

  static String teluguDateline(DateTime date) {
    const weekdays = [
      'సోమవారం',
      'మంగళవారం',
      'బుధవారం',
      'గురువారం',
      'శుక్రవారం',
      'శనివారం',
      'ఆదివారం',
    ];
    const months = [
      'జనవరి',
      'ఫిబ్రవరి',
      'మార్చి',
      'ఏప్రిల్',
      'మే',
      'జూన్',
      'జూలై',
      'ఆగస్టు',
      'సెప్టెంబర్',
      'అక్టోబర్',
      'నవంబర్',
      'డిసెంబర్',
    ];
    final wd = weekdays[(date.weekday - 1).clamp(0, 6)];
    final mo = months[(date.month - 1).clamp(0, 11)];
    return '$wd, ${date.day} $mo';
  }
}
