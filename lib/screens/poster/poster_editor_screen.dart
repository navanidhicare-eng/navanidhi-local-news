import 'dart:ui' as ui;

import 'package:flutter/foundation.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:gal/gal.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:image_picker/image_picker.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';
import 'package:share_plus/share_plus.dart';

import '../../core/constants/app_constants.dart';
import '../../core/theme/editorial_theme.dart';
import '../../core/utils/custom_brand_logo_helper.dart';
import '../../core/utils/news_share_helper.dart';
import '../../core/utils/screen_security.dart';
import '../../models/news_post.dart';
import '../../providers/auth_provider.dart';
import '../../providers/location_provider.dart';
import '../../providers/news_provider.dart';
import '../../widgets/app_feedback.dart';
import '../../widgets/frosted_app_bar.dart';
import '../../widgets/news_card.dart';
import '../../widgets/news_poster_card.dart';

class PosterEditorScreen extends StatefulWidget {
  final VoidCallback? onGoToProfile;

  const PosterEditorScreen({super.key, this.onGoToProfile});

  @override
  State<PosterEditorScreen> createState() => _PosterEditorScreenState();
}

class _PosterEditorScreenState extends State<PosterEditorScreen> {
  final GlobalKey _posterKey = GlobalKey();
  final _headlineController = TextEditingController();
  final _subHeadingController = TextEditingController();
  final _bodyController = TextEditingController();

  Uint8List? _selectedImageBytes;
  Uint8List? _secondImageBytes;
  PosterPhotoLayout _photoLayout = PosterPhotoLayout.single;
  Alignment _photo1Alignment = Alignment.center;
  Alignment _photo2Alignment = Alignment.center;
  bool _isDraggingPhoto = false;
  String _selectedFont = AppConstants.teluguFonts.first;
  PosterTemplate _selectedTemplate = PosterTemplate.paperCut;
  double _headlineFontSize = 20;
  Color? _headlineColor;
  String? _loadedLogoUid;
  String? _selectedDistrict;
  String? _selectedMandal;

  @override
  void dispose() {
    _headlineController.dispose();
    _subHeadingController.dispose();
    _bodyController.dispose();
    super.dispose();
  }

  Future<void> _pickPhoto({bool isSecond = false}) async {
    final picked = await ImagePicker().pickImage(
      source: ImageSource.gallery,
      imageQuality: 90,
    );
    if (picked == null) return;
    final bytes = await picked.readAsBytes();
    if (!mounted) return;
    setState(() {
      if (isSecond) {
        _secondImageBytes = bytes;
        _photo2Alignment = Alignment.center;
      } else {
        _selectedImageBytes = bytes;
        _photo1Alignment = Alignment.center;
      }
    });
  }

  Alignment _adjustAlignment(Alignment current, Offset delta) {
    final nx = (current.x - delta.dx / 120).clamp(-1.0, 1.0);
    final ny = (current.y - delta.dy / 120).clamp(-1.0, 1.0);
    return Alignment(nx, ny);
  }

  Future<Uint8List> _composePhotoBytes() async {
    if (_photoLayout == PosterPhotoLayout.noImage) {
      final user = context.read<AppAuthProvider>().userProfile;
      final isPosterMaker = user?.isPosterMaker == true;
      Uint8List logoBytes;
      if (isPosterMaker && CustomBrandLogoHelper.currentLogoBytes.value != null) {
        logoBytes = CustomBrandLogoHelper.currentLogoBytes.value!;
      } else {
        final data = await rootBundle.load('assets/images/navanidhi_wordmark.png');
        logoBytes = data.buffer.asUint8List();
      }
      final codec = await ui.instantiateImageCodec(logoBytes);
      final logoImg = (await codec.getNextFrame()).image;
      const double outW = 1280;
      const double outH = 720;
      final recorder = ui.PictureRecorder();
      final canvas = Canvas(recorder);
      canvas.drawRect(
        const Rect.fromLTWH(0, 0, outW, outH),
        Paint()..color = const Color(0xFFFFFFFF),
      );
      const double pad = 90;
      final scale = (outW - pad * 2) / logoImg.width < (outH - pad * 2) / logoImg.height
          ? (outW - pad * 2) / logoImg.width
          : (outH - pad * 2) / logoImg.height;
      final drawW = logoImg.width * scale;
      final drawH = logoImg.height * scale;
      canvas.drawImageRect(
        logoImg,
        Rect.fromLTWH(0, 0, logoImg.width.toDouble(), logoImg.height.toDouble()),
        Rect.fromLTWH((outW - drawW) / 2, (outH - drawH) / 2, drawW, drawH),
        Paint()..filterQuality = FilterQuality.high,
      );
      final picture = recorder.endRecording();
      final outImg = await picture.toImage(outW.toInt(), outH.toInt());
      final byteData = await outImg.toByteData(format: ui.ImageByteFormat.png);
      return byteData!.buffer.asUint8List();
    }
    if (_photoLayout == PosterPhotoLayout.single &&
        _photo1Alignment == Alignment.center) {
      return _selectedImageBytes!;
    }
    final codec1 = await ui.instantiateImageCodec(_selectedImageBytes!);
    final img1 = (await codec1.getNextFrame()).image;
    ui.Image? img2;
    if (_photoLayout != PosterPhotoLayout.single && _secondImageBytes != null) {
      final codec2 = await ui.instantiateImageCodec(_secondImageBytes!);
      img2 = (await codec2.getNextFrame()).image;
    }

    const int outW = 1280;
    const int gap = 8;
    final int outH = _photoLayout == PosterPhotoLayout.topBottom ? 1120 : 720;

    final recorder = ui.PictureRecorder();
    final canvas = Canvas(recorder);
    canvas.drawRect(
      Rect.fromLTWH(0, 0, outW.toDouble(), outH.toDouble()),
      Paint()..color = const Color(0xFFFFFFFF),
    );

    void drawCover(ui.Image img, Rect dst, Alignment align) {
      final srcRatio = img.width / img.height;
      final dstRatio = dst.width / dst.height;
      Rect src;
      if (srcRatio > dstRatio) {
        final newW = img.height * dstRatio;
        final extraW = img.width - newW;
        final srcX = extraW * (align.x + 1.0) / 2.0;
        src = Rect.fromLTWH(srcX, 0, newW, img.height.toDouble());
      } else {
        final newH = img.width / dstRatio;
        final extraH = img.height - newH;
        final srcY = extraH * (align.y + 1.0) / 2.0;
        src = Rect.fromLTWH(0, srcY, img.width.toDouble(), newH);
      }
      canvas.drawImageRect(
        img,
        src,
        dst,
        Paint()..filterQuality = FilterQuality.high,
      );
    }

    if (_photoLayout == PosterPhotoLayout.single || img2 == null) {
      drawCover(
        img1,
        Rect.fromLTWH(0, 0, outW.toDouble(), outH.toDouble()),
        _photo1Alignment,
      );
    } else if (_photoLayout == PosterPhotoLayout.sideBySide) {
      final halfW = (outW - gap) / 2;
      drawCover(
        img1,
        Rect.fromLTWH(0, 0, halfW, outH.toDouble()),
        _photo1Alignment,
      );
      drawCover(
        img2,
        Rect.fromLTWH(halfW + gap, 0, halfW, outH.toDouble()),
        _photo2Alignment,
      );
    } else {
      final halfH = (outH - gap) / 2;
      drawCover(
        img1,
        Rect.fromLTWH(0, 0, outW.toDouble(), halfH),
        _photo1Alignment,
      );
      drawCover(
        img2,
        Rect.fromLTWH(0, halfH + gap, outW.toDouble(), halfH),
        _photo2Alignment,
      );
    }

    final picture = recorder.endRecording();
    final outImg = await picture.toImage(outW, outH);
    final byteData = await outImg.toByteData(format: ui.ImageByteFormat.png);
    img1.dispose();
    img2?.dispose();
    outImg.dispose();
    return byteData!.buffer.asUint8List();
  }

  void _showFontPicker() {
    final p = EditorialPalette.of(context);
    showModalBottomSheet<void>(
      context: context,
      backgroundColor: p.card,
      builder: (ctx) => ListView(
        shrinkWrap: true,
        padding: const EdgeInsets.symmetric(vertical: 12),
        children: [
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
            child: Text(
              'Select Telugu Font',
              style: GoogleFonts.outfit(
                color: p.onSurface,
                fontWeight: FontWeight.w700,
                fontSize: 16,
              ),
            ),
          ),
          Divider(color: p.outlineVariant),
          ...AppConstants.teluguFonts.map(
            (font) => ListTile(
              title: Text(
                '$font - తెలుగు వార్త',
                style: GoogleFonts.getFont(font, color: p.onSurface),
              ),
              trailing: _selectedFont == font
                  ? const Icon(Icons.check, color: EditorialColors.pressGold)
                  : null,
              onTap: () {
                setState(() => _selectedFont = font);
                Navigator.pop(ctx);
              },
            ),
          ),
        ],
      ),
    );
  }

  Future<void> _previewAndPublish(String district, String mandal) async {
    final auth = context.read<AppAuthProvider>();
    final news = context.read<NewsProvider>();
    final user = auth.userProfile;

    if (user == null) {
      AppFeedback.showWarning(
        context,
        'వార్త పబ్లిష్ చేయడానికి ముందుగా లాగిన్ అవ్వండి',
      );
      return;
    }
    if (_headlineController.text.trim().isEmpty) {
      AppFeedback.showWarning(context, 'దయచేసి హెడ్‌లైన్ రాయండి');
      return;
    }
    if (_photoLayout != PosterPhotoLayout.noImage &&
        _selectedImageBytes == null) {
      AppFeedback.showWarning(context, 'ఫోటో మరియు హెడ్‌లైన్ తప్పనిసరి');
      return;
    }
    if (_photoLayout != PosterPhotoLayout.single &&
        _photoLayout != PosterPhotoLayout.noImage &&
        _secondImageBytes == null) {
      AppFeedback.showWarning(context, 'దయచేసి 2 ఫోటోలు ఎంచుకోండి');
      return;
    }

    final composedImageBytes = await _composePhotoBytes();
    if (!mounted) return;
    final previewDataUrl = Uri.dataFromBytes(
      composedImageBytes,
      mimeType: 'image/png',
    ).toString();
    final now = DateTime.now();
    final brandName = (user.isPosterMaker &&
            user.customBrandName.trim().isNotEmpty)
        ? user.customBrandName.trim()
        : 'నవనిధి లోకల్ న్యూస్';
    final previewPost = NewsPost(
      postId: 'preview',
      headline: _headlineController.text.trim(),
      subHeading: _subHeadingController.text.trim(),
      bodyText: _bodyController.text.trim(),
      imageUrl: previewDataUrl,
      district: district,
      mandal: mandal,
      reporterName: user.name,
      reporterPhone: user.phone,
      reporterPhotoUrl: user.photoUrl,
      template: _selectedTemplate.name,
      brandName: brandName,
      isPublicFeed: !(user.isPosterMaker),
      createdAt: now,
      expireAt: now.add(const Duration(days: AppConstants.newsExpiryDays)),
    );

    final p = EditorialPalette.of(context);
    final previewCardKey = GlobalKey();
    Uint8List? capturedPosterBytes;

    final confirmed = await Navigator.of(context).push<bool>(
      MaterialPageRoute<bool>(
        builder: (ctx) => Scaffold(
          backgroundColor: p.surface,
          appBar: AppBar(
            backgroundColor: p.surface,
            foregroundColor: p.onSurface,
            elevation: 0,
            scrolledUnderElevation: 0,
            bottom: PreferredSize(
              preferredSize: const Size.fromHeight(1),
              child: Divider(height: 1, color: p.outlineVariant),
            ),
            leading: Padding(
              padding: const EdgeInsets.all(8),
              child: InkWell(
                onTap: () => Navigator.of(ctx).pop(false),
                borderRadius: BorderRadius.circular(20),
                child: Container(
                  decoration: BoxDecoration(
                    color: p.cardHigh,
                    shape: BoxShape.circle,
                  ),
                  child: Icon(Icons.arrow_back, size: 20, color: p.onSurface),
                ),
              ),
            ),
            centerTitle: true,
            title: Text(
              'న్యూస్ ప్రివ్యూ (News Preview)',
              style: GoogleFonts.notoSansTelugu(
                fontSize: 15,
                fontWeight: FontWeight.w700,
                color: p.onSurface,
              ),
            ),
            actions: [
              Container(
                margin: const EdgeInsets.only(right: 14),
                padding: const EdgeInsets.symmetric(
                  horizontal: 10,
                  vertical: 4,
                ),
                decoration: BoxDecoration(
                  color: EditorialColors.pressGold,
                  borderRadius: BorderRadius.circular(20),
                ),
                child: Text(
                  'READY',
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 11,
                    fontWeight: FontWeight.w700,
                    color: Colors.white,
                  ),
                ),
              ),
            ],
          ),
          body: Center(
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 520),
              child: SingleChildScrollView(
                padding: const EdgeInsets.symmetric(vertical: 16),
                child: RepaintBoundary(
                  key: previewCardKey,
                  child: IgnorePointer(
                    child: NewsCard(
                      post: previewPost,
                      headlineFontSize: _headlineFontSize,
                      headlineColor: _headlineColor,
                      headlineStyle: GoogleFonts.getFont(_selectedFont),
                      bodyStyle: GoogleFonts.getFont(_selectedFont),
                    ),
                  ),
                ),
              ),
            ),
          ),
          bottomNavigationBar: SafeArea(
            child: Container(
              padding: const EdgeInsets.fromLTRB(16, 12, 16, 12),
              decoration: BoxDecoration(
                color: p.card,
                border: Border(top: BorderSide(color: p.outlineVariant)),
              ),
              child: Row(
                children: [
                  Expanded(
                    child: OutlinedButton(
                      onPressed: () => Navigator.of(ctx).pop(false),
                      style: OutlinedButton.styleFrom(
                        foregroundColor: p.onSurface,
                        side: BorderSide(color: p.outline),
                        minimumSize: const Size.fromHeight(48),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(8),
                        ),
                      ),
                      child: Text(
                        'Edit (మార్చండి)',
                        style: GoogleFonts.notoSansTelugu(
                          fontSize: 14,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: ElevatedButton(
                      onPressed: () async {
                        if (user.isPosterMaker) {
                          try {
                            final boundary = previewCardKey.currentContext
                                ?.findRenderObject() as RenderRepaintBoundary?;
                            if (boundary != null) {
                              final image = await boundary.toImage(
                                pixelRatio: 3.0,
                              );
                              final byteData = await image.toByteData(
                                format: ui.ImageByteFormat.png,
                              );
                              if (byteData != null) {
                                capturedPosterBytes =
                                    byteData.buffer.asUint8List();
                              }
                            }
                          } catch (_) {}
                        }
                        if (ctx.mounted) Navigator.of(ctx).pop(true);
                      },
                      style: ElevatedButton.styleFrom(
                        backgroundColor: EditorialColors.breakingCrimson,
                        foregroundColor: Colors.white,
                        elevation: 0,
                        minimumSize: const Size.fromHeight(48),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(8),
                        ),
                      ),
                      child: Text(
                        user.isPosterMaker
                            ? 'Confirm & Download'
                            : 'Confirm & Publish',
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 14,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );

    if (confirmed != true || !mounted) return;

    if (user.isPosterMaker) {
      final pngBytes = capturedPosterBytes;
      bool savedToGallery = false;
      if (pngBytes != null && !kIsWeb) {
        try {
          await ScreenSecurity.disableSecureScreen();
          await Gal.putImageBytes(pngBytes, album: 'Navanidhi News');
          savedToGallery = true;
        } catch (_) {
          savedToGallery = false;
        } finally {
          await ScreenSecurity.enableSecureScreen();
        }
      }

      if (!mounted) return;
      await showDialog<void>(
        context: context,
        builder: (dlgCtx) => Dialog(
          backgroundColor: p.card,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(20),
            side: BorderSide(color: p.outlineVariant),
          ),
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Container(
                  width: 64,
                  height: 64,
                  decoration: BoxDecoration(
                    color: EditorialColors.whatsappEmeraldTint,
                    shape: BoxShape.circle,
                    border: Border.all(
                      color: EditorialColors.whatsappEmerald,
                      width: 2,
                    ),
                  ),
                  child: const Icon(
                    Icons.download_done_rounded,
                    size: 36,
                    color: Color(0xFF14532D),
                  ),
                ),
                const SizedBox(height: 16),
                Text(
                  savedToGallery
                      ? 'పోస్టర్ గ్యాలరీలో సేవ్ అయింది!'
                      : 'పోస్టర్ ఇమేజ్ సిద్ధమైంది!',
                  textAlign: TextAlign.center,
                  style: GoogleFonts.notoSansTelugu(
                    fontSize: 20,
                    fontWeight: FontWeight.w700,
                    color: p.onSurface,
                  ),
                ),
                const SizedBox(height: 6),
                Text(
                  savedToGallery
                      ? 'Your news poster has been saved to your device gallery.'
                      : 'Tap Share Poster Image to save or send your poster on WhatsApp.',
                  textAlign: TextAlign.center,
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 13.5,
                    color: p.onSurfaceVariant,
                  ),
                ),
                const SizedBox(height: 20),
                if (pngBytes != null) ...[
                  SizedBox(
                    width: double.infinity,
                    height: 48,
                    child: ElevatedButton.icon(
                      onPressed: () {
                        Navigator.of(dlgCtx).pop();
                        SharePlus.instance.share(
                          ShareParams(
                            files: [
                              XFile.fromData(
                                pngBytes,
                                mimeType: 'image/png',
                                name: 'navanidhi_poster.png',
                              ),
                            ],
                            text: _headlineController.text.trim(),
                          ),
                        );
                      },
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
                        'Share Poster Image',
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 14,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(height: 10),
                ],
                SizedBox(
                  width: double.infinity,
                  height: 44,
                  child: TextButton(
                    onPressed: () => Navigator.of(dlgCtx).pop(),
                    style: TextButton.styleFrom(
                      backgroundColor: p.cardHigh,
                      foregroundColor: p.onSurface,
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(12),
                      ),
                    ),
                    child: Text(
                      'Done',
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 14,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      );
      if (mounted) _resetEditor();
      return;
    }

    final sharedTemplate = _selectedTemplate;
    final post = await news.publishNews(
      headline: _headlineController.text,
      subHeading: _subHeadingController.text,
      bodyText: _bodyController.text,
      imageBytes: composedImageBytes,
      district: district,
      mandal: mandal,
      reporterName: user.name,
      reporterPhone: user.phone,
      template: _selectedTemplate.name,
      isPublicFeed: !(user.isPosterMaker),
      brandName: brandName,
    );

    if (!mounted) return;
    if (post != null) {
      _resetEditor();
      await showDialog<void>(
        context: context,
        builder: (dlgCtx) => Dialog(
          backgroundColor: p.card,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(20),
            side: BorderSide(color: p.outlineVariant),
          ),
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Container(
                  width: 64,
                  height: 64,
                  decoration: BoxDecoration(
                    color: EditorialColors.whatsappEmeraldTint,
                    shape: BoxShape.circle,
                    border: Border.all(
                      color: EditorialColors.whatsappEmerald,
                      width: 2,
                    ),
                  ),
                  child: const Icon(
                    Icons.check_circle,
                    size: 36,
                    color: Color(0xFF14532D),
                  ),
                ),
                const SizedBox(height: 16),
                Text(
                  'వార్త పబ్లిష్ అయింది!',
                  textAlign: TextAlign.center,
                  style: GoogleFonts.notoSansTelugu(
                    fontSize: 20,
                    fontWeight: FontWeight.w700,
                    color: p.onSurface,
                  ),
                ),
                const SizedBox(height: 6),
                Text(
                  'Your Telugu news poster is now live on the public feed.',
                  textAlign: TextAlign.center,
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 13.5,
                    color: p.onSurfaceVariant,
                  ),
                ),
                const SizedBox(height: 20),
                SizedBox(
                  width: double.infinity,
                  height: 48,
                  child: ElevatedButton.icon(
                    onPressed: () {
                      Navigator.of(dlgCtx).pop();
                      NewsShareHelper.shareNewsLink(
                        context,
                        post,
                        template: sharedTemplate,
                      );
                    },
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
                      'Share WhatsApp',
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 14,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                ),
                const SizedBox(height: 10),
                SizedBox(
                  width: double.infinity,
                  height: 44,
                  child: TextButton(
                    onPressed: () => Navigator.of(dlgCtx).pop(),
                    style: TextButton.styleFrom(
                      backgroundColor: p.cardHigh,
                      foregroundColor: p.onSurface,
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(8),
                      ),
                    ),
                    child: Text(
                      'Done',
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 14,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      );
    } else {
      AppFeedback.showError(
        context,
        news.errorMessage ?? 'పబ్లిష్ విఫలమైంది',
      );
    }
  }

  void _resetEditor() {
    setState(() {
      _selectedImageBytes = null;
      _secondImageBytes = null;
      _photoLayout = PosterPhotoLayout.single;
      _photo1Alignment = Alignment.center;
      _photo2Alignment = Alignment.center;
      _headlineController.clear();
      _subHeadingController.clear();
      _bodyController.clear();
      _selectedFont = AppConstants.teluguFonts.first;
      _selectedTemplate = PosterTemplate.paperCut;
      _headlineFontSize = 20;
      _headlineColor = null;
    });
  }

  Widget _fieldLabel(EditorialPalette p, String text) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 4),
      child: Text(
        text,
        style: GoogleFonts.plusJakartaSans(
          fontSize: 12,
          fontWeight: FontWeight.w700,
          color: p.onSurfaceVariant,
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final p = EditorialPalette.of(context);
    final auth = context.watch<AppAuthProvider>();
    final user = auth.userProfile;
    final newsProvider = context.watch<NewsProvider>();
    final locationProvider = context.watch<LocationProvider>();

    if (user != null && !user.isAdmin && !user.hasActiveSubscription) {
      return Scaffold(
        backgroundColor: p.surface,
        appBar: FrostedAppBar(
          title: Row(
            children: [
              const Icon(
                Icons.lock_outline_rounded,
                size: 18,
                color: EditorialColors.breakingCrimson,
              ),
              const SizedBox(width: 8),
              Text(
                'Poster Studio',
                style: GoogleFonts.outfit(
                  fontSize: 18,
                  fontWeight: FontWeight.w700,
                  color: p.onSurface,
                ),
              ),
            ],
          ),
        ),
        body: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(20),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 400),
              child: Container(
                padding: const EdgeInsets.all(24),
                decoration: BoxDecoration(
                  color: p.card,
                  borderRadius: BorderRadius.circular(20),
                  border: Border.all(
                    color: EditorialColors.breakingCrimson.withValues(alpha: 0.45),
                    width: 1.5,
                  ),
                ),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Container(
                      width: 68,
                      height: 68,
                      decoration: BoxDecoration(
                        color: EditorialColors.breakingCrimsonTint,
                        shape: BoxShape.circle,
                        border: Border.all(
                          color: EditorialColors.breakingCrimson,
                          width: 2,
                        ),
                      ),
                      child: const Icon(
                        Icons.lock_clock_rounded,
                        size: 34,
                        color: EditorialColors.breakingCrimson,
                      ),
                    ),
                    const SizedBox(height: 16),
                    Text(
                      'మీ ప్లాన్ గడువు ముగిసింది!',
                      textAlign: TextAlign.center,
                      style: GoogleFonts.notoSansTelugu(
                        fontSize: 20,
                        fontWeight: FontWeight.w700,
                        color: p.onSurface,
                      ),
                    ),
                    const SizedBox(height: 8),
                    Text(
                      'కొత్త వార్తలు పోస్ట్ చేయడానికి లేదా పోస్టర్లు తయారు చేయడానికి దయచేసి మీ సబ్‌స్క్రిప్షన్‌ను Renew చేయండి.',
                      textAlign: TextAlign.center,
                      style: GoogleFonts.notoSansTelugu(
                        fontSize: 13.5,
                        color: p.onSurfaceVariant,
                        height: 1.5,
                      ),
                    ),
                    const SizedBox(height: 20),
                    if (widget.onGoToProfile != null)
                      SizedBox(
                        width: double.infinity,
                        height: 48,
                        child: ElevatedButton.icon(
                          onPressed: widget.onGoToProfile,
                          style: ElevatedButton.styleFrom(
                            backgroundColor: EditorialColors.breakingCrimson,
                            foregroundColor: Colors.white,
                            elevation: 0,
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(12),
                            ),
                          ),
                          icon: const Icon(Icons.payment_rounded, size: 18),
                          label: Text(
                            'Renew Subscription (Profile)',
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 14,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ),
                      ),
                    const SizedBox(height: 10),
                    SizedBox(
                      width: double.infinity,
                      height: 44,
                      child: OutlinedButton.icon(
                        onPressed: auth.isLoading ? null : auth.refreshProfile,
                        style: OutlinedButton.styleFrom(
                          foregroundColor: p.onSurface,
                          side: BorderSide(color: p.outlineVariant),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(12),
                          ),
                        ),
                        icon: auth.isLoading
                            ? const SizedBox(
                                width: 16,
                                height: 16,
                                child: CircularProgressIndicator(strokeWidth: 2),
                              )
                            : const Icon(Icons.refresh_rounded, size: 18),
                        label: Text(
                          'Refresh Status',
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 13.5,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      );
    }

    if (user != null && user.isPosterMaker && _loadedLogoUid != user.uid) {
      _loadedLogoUid = user.uid;
      CustomBrandLogoHelper.loadLogoBytes(user.uid);
    }

    final isLockedLocation = user != null &&
        !user.isAdmin &&
        !user.isPosterMaker &&
        user.district.isNotEmpty &&
        user.mandal.isNotEmpty;

    final districts = locationProvider.districts;
    final activeDistrict = isLockedLocation
        ? user.district
        : ((_selectedDistrict != null && districts.contains(_selectedDistrict))
            ? _selectedDistrict!
            : (districts.isNotEmpty ? districts.first : ''));
    final mandals = locationProvider.mandalsForDistrict(activeDistrict);
    final activeMandal = isLockedLocation
        ? user.mandal
        : ((_selectedMandal != null && mandals.contains(_selectedMandal))
            ? _selectedMandal!
            : (mandals.isNotEmpty ? mandals.first : ''));

    final headlineStyle = GoogleFonts.getFont(
      _selectedFont,
      fontSize: 17,
      fontWeight: FontWeight.bold,
      color: Colors.white,
      height: 1.3,
    );

    final bodyStyle = GoogleFonts.getFont(
      _selectedFont,
      fontSize: 15,
      fontWeight: FontWeight.w500,
      color: const Color(0xFF111827),
      height: 1.55,
    );

    return Scaffold(
      backgroundColor: p.surface,
      appBar: FrostedAppBar(
        title: Row(
          children: [
            Container(
              width: 10,
              height: 10,
              decoration: const BoxDecoration(
                color: EditorialColors.breakingCrimson,
                shape: BoxShape.circle,
              ),
            ),
            const SizedBox(width: 8),
            Text(
              'Poster Studio',
              style: GoogleFonts.outfit(
                fontSize: 16,
                fontWeight: FontWeight.w700,
                color: p.onSurface,
              ),
            ),
          ],
        ),
        actions: [
          IconButton(
            tooltip: 'Font',
            icon: Icon(Icons.font_download_outlined, color: p.onSurface),
            onPressed: _showFontPicker,
          ),
          IconButton(
            tooltip: 'Reset',
            icon: Icon(Icons.refresh, color: p.onSurface),
            onPressed: _resetEditor,
          ),
          Container(
            margin: const EdgeInsets.only(right: 12),
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
            decoration: BoxDecoration(
              color: p.card,
              borderRadius: BorderRadius.circular(20),
              border: Border.all(color: p.outlineVariant),
            ),
            child: Text(
              user?.isPosterMaker == true
                  ? (user!.customBrandName.isNotEmpty
                      ? user.customBrandName
                      : 'Poster Maker')
                  : '$activeMandal రిపోర్టర్',
              style: GoogleFonts.notoSansTelugu(
                fontSize: 11.5,
                fontWeight: FontWeight.w600,
                color: p.accentGoldText,
              ),
            ),
          ),
        ],
      ),
      body: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 520),
          child: SingleChildScrollView(
            physics: _isDraggingPhoto
                ? const NeverScrollableScrollPhysics()
                : null,
            padding: const EdgeInsets.fromLTRB(16, 14, 16, 24),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                if (user?.isPosterMaker == true)
                  Container(
                    margin: const EdgeInsets.only(bottom: 12),
                    padding: const EdgeInsets.symmetric(
                      horizontal: 12,
                      vertical: 8,
                    ),
                    decoration: BoxDecoration(
                      color: p.card,
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(
                        color: EditorialColors.pressGold.withValues(alpha: 0.6),
                      ),
                    ),
                    child: Text(
                      'Poster Maker (${user!.customBrandName.isNotEmpty ? user.customBrandName : "Custom Brand"}) • పబ్లిక్ ఫీడ్‌లో పబ్లిష్ కాదు — పోస్టర్ ఇమేజ్ డౌన్‌లోడ్ & షేర్ మాత్రమే.',
                      style: GoogleFonts.notoSansTelugu(
                        fontSize: 12,
                        fontWeight: FontWeight.w600,
                        color: p.accentGoldText,
                      ),
                    ),
                  ),
                Text(
                  'SELECT TEMPLATE',
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 11.5,
                    fontWeight: FontWeight.w700,
                    letterSpacing: 0.7,
                    color: p.onSurfaceVariant,
                  ),
                ),
                const SizedBox(height: 8),
                SingleChildScrollView(
                  scrollDirection: Axis.horizontal,
                  child: Row(
                    children: PosterTemplate.values.map((tpl) {
                      final selected = _selectedTemplate == tpl;
                      final (List<Color> swatch, Color barColor, String shortLabel) =
                          switch (tpl) {
                        PosterTemplate.paperCut => (
                            const [Color(0xFFFFFFFF), Color(0xFFF1F5F9)],
                            const Color(0xFFDC2626),
                            'పేపర్ కటింగ్',
                          ),
                        PosterTemplate.breaking => (
                            const [Color(0xFF1E3A8A), Color(0xFFDC2626)],
                            const Color(0xFFF59E0B),
                            'BREAKING',
                          ),
                        PosterTemplate.localSpecial => (
                            const [Color(0xFF0F172A), Color(0xFF1D4ED8)],
                            const Color(0xFFD97706),
                            'ప్రత్యేక వార్త',
                          ),
                        PosterTemplate.alert => (
                            const [Color(0xFF111827), Color(0xFF7F1D1D)],
                            const Color(0xFFFACC15),
                            'ALERT',
                          ),
                        PosterTemplate.development => (
                            const [Color(0xFF064E3B), Color(0xFF0EA5E9)],
                            const Color(0xFF34D399),
                            'అభివృద్ధి',
                          ),
                      };
                      return Padding(
                        padding: const EdgeInsets.only(right: 10),
                        child: InkWell(
                          borderRadius: BorderRadius.circular(12),
                          onTap: () =>
                              setState(() => _selectedTemplate = tpl),
                          child: AnimatedContainer(
                            duration: const Duration(milliseconds: 180),
                            width: 96,
                            padding: const EdgeInsets.all(5),
                            decoration: BoxDecoration(
                              color: p.card,
                              borderRadius: BorderRadius.circular(12),
                              border: Border.all(
                                color: selected
                                    ? EditorialColors.pressGold
                                    : p.outlineVariant,
                                width: selected ? 2 : 1,
                              ),
                            ),
                            child: Column(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Container(
                                  height: 36,
                                  width: double.infinity,
                                  decoration: BoxDecoration(
                                    borderRadius: BorderRadius.circular(7),
                                    gradient: LinearGradient(
                                      begin: Alignment.topLeft,
                                      end: Alignment.bottomRight,
                                      colors: swatch,
                                    ),
                                    border: tpl == PosterTemplate.paperCut
                                        ? Border.all(
                                            color: const Color(0xFFCBD5E1),
                                            width: 0.8,
                                          )
                                        : null,
                                  ),
                                  child: Stack(
                                    children: [
                                      Positioned(
                                        left: 6,
                                        right: 6,
                                        top: 6,
                                        height: 5,
                                        child: Container(
                                          decoration: BoxDecoration(
                                            color: barColor,
                                            borderRadius:
                                                BorderRadius.circular(3),
                                          ),
                                        ),
                                      ),
                                      Positioned(
                                        left: 6,
                                        right: 18,
                                        bottom: 8,
                                        height: 4,
                                        child: Container(
                                          decoration: BoxDecoration(
                                            color: tpl == PosterTemplate.paperCut
                                                ? const Color(0xFF94A3B8)
                                                : Colors.white
                                                    .withValues(alpha: 0.65),
                                            borderRadius:
                                                BorderRadius.circular(2),
                                          ),
                                        ),
                                      ),
                                      if (selected)
                                        Positioned(
                                          right: 4,
                                          bottom: 4,
                                          child: Container(
                                            width: 15,
                                            height: 15,
                                            decoration: const BoxDecoration(
                                              color: EditorialColors.pressGold,
                                              shape: BoxShape.circle,
                                            ),
                                            child: const Icon(
                                              Icons.check,
                                              size: 10,
                                              color: Colors.white,
                                            ),
                                          ),
                                        ),
                                    ],
                                  ),
                                ),
                                const SizedBox(height: 5),
                                FittedBox(
                                  fit: BoxFit.scaleDown,
                                  child: Text(
                                    shortLabel,
                                    maxLines: 1,
                                    style: GoogleFonts.notoSansTelugu(
                                      fontSize: 10.5,
                                      fontWeight: selected
                                          ? FontWeight.w800
                                          : FontWeight.w600,
                                      color: selected
                                          ? p.accentGoldText
                                          : p.onSurface,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                      );
                    }).toList(),
                  ),
                ),
                const SizedBox(height: 12),

                // Live Poster Preview at the TOP for instant visual feedback
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    _fieldLabel(
                      p,
                      'Live Preview (${_selectedTemplate.label})',
                    ),
                    if (_selectedImageBytes != null)
                      Text(
                        'ఫోటోను డ్రాగ్ చేసి అడ్జస్ట్ చేయండి',
                        style: GoogleFonts.notoSansTelugu(
                          fontSize: 11,
                          fontWeight: FontWeight.w600,
                          color: p.accentGoldText,
                        ),
                      ),
                  ],
                ),
                RepaintBoundary(
                  key: _posterKey,
                  child: ValueListenableBuilder<Uint8List?>(
                    valueListenable: CustomBrandLogoHelper.currentLogoBytes,
                    builder: (_, customLogo, _) => AnimatedBuilder(
                      animation: Listenable.merge([
                        _headlineController,
                        _subHeadingController,
                        _bodyController,
                      ]),
                      builder: (_, _) => NewsPosterCard(
                        headline: _headlineController.text,
                        subHeading: _subHeadingController.text,
                        bodyText: _bodyController.text,
                        imageBytes: _selectedImageBytes,
                        secondImageBytes: _secondImageBytes,
                        photoLayout: _photoLayout,
                        photo1Alignment: _photo1Alignment,
                        photo2Alignment: _photo2Alignment,
                        onDragPhoto1: (delta) => setState(() {
                          _photo1Alignment =
                              _adjustAlignment(_photo1Alignment, delta);
                        }),
                        onDragPhoto2: (delta) => setState(() {
                          _photo2Alignment =
                              _adjustAlignment(_photo2Alignment, delta);
                        }),
                        onDragStateChanged: (dragging) {
                          if (_isDraggingPhoto != dragging) {
                            setState(() => _isDraggingPhoto = dragging);
                          }
                        },
                        district: activeDistrict,
                        mandal: activeMandal,
                        reporterName: user?.name ?? 'Reporter Name',
                        reporterDesignation:
                            user?.designation ?? 'News Reporter',
                        reporterPhone: user?.phone ?? '',
                      reporterPhotoUrl: user?.photoUrl,
                      template: _selectedTemplate,
                      brandName: (user?.isPosterMaker == true &&
                              user!.customBrandName.trim().isNotEmpty)
                          ? user.customBrandName.trim()
                          : 'నవనిధి లోకల్ న్యూస్',
                      showNavanidhiBranding: !(user?.isPosterMaker ?? false),
                      customLogoBytes:
                          (user?.isPosterMaker == true) ? customLogo : null,
                      headlineStyle: headlineStyle,
                      bodyStyle: bodyStyle,
                      headlineFontSize: _headlineFontSize,
                      headlineColor: _headlineColor,
                      onTapEmptyPhoto: () => _pickPhoto(),
                      onTapSecondPhoto: () => _pickPhoto(isSecond: true),
                    ),
                    ),
                  ),
                ),

                const SizedBox(height: 12),

                // Visual Photo Layout Selector (Single / Side-by-Side / Top & Bottom / No Photo -> Logo)
                _fieldLabel(p, 'PHOTO LAYOUT (ఫోటో స్ట్రక్చర్)'),
                Row(
                  children: PosterPhotoLayout.values.map((layout) {
                    final selected = _photoLayout == layout;
                    final fg = selected ? Colors.white : p.onSurfaceVariant;
                    final boxColor = selected
                        ? Colors.white.withValues(alpha: 0.92)
                        : p.onSurfaceVariant.withValues(alpha: 0.72);
                    Widget diagram;
                    switch (layout) {
                      case PosterPhotoLayout.single:
                        diagram = Container(
                          width: 30,
                          height: 20,
                          decoration: BoxDecoration(
                            color: boxColor,
                            borderRadius: BorderRadius.circular(3),
                          ),
                        );
                      case PosterPhotoLayout.sideBySide:
                        diagram = SizedBox(
                          width: 30,
                          height: 20,
                          child: Row(
                            children: [
                              Expanded(
                                child: Container(
                                  decoration: BoxDecoration(
                                    color: boxColor,
                                    borderRadius: BorderRadius.circular(2.5),
                                  ),
                                ),
                              ),
                              const SizedBox(width: 2.5),
                              Expanded(
                                child: Container(
                                  decoration: BoxDecoration(
                                    color: boxColor,
                                    borderRadius: BorderRadius.circular(2.5),
                                  ),
                                ),
                              ),
                            ],
                          ),
                        );
                      case PosterPhotoLayout.topBottom:
                        diagram = SizedBox(
                          width: 30,
                          height: 20,
                          child: Column(
                            children: [
                              Expanded(
                                child: Container(
                                  decoration: BoxDecoration(
                                    color: boxColor,
                                    borderRadius: BorderRadius.circular(2.5),
                                  ),
                                ),
                              ),
                              const SizedBox(height: 2.5),
                              Expanded(
                                child: Container(
                                  decoration: BoxDecoration(
                                    color: boxColor,
                                    borderRadius: BorderRadius.circular(2.5),
                                  ),
                                ),
                              ),
                            ],
                          ),
                        );
                      case PosterPhotoLayout.noImage:
                        diagram = Icon(
                          Icons.hide_image_outlined,
                          size: 20,
                          color: fg,
                        );
                    }
                    return Expanded(
                      child: Padding(
                        padding: EdgeInsets.only(
                          right: layout == PosterPhotoLayout.noImage ? 0 : 8,
                        ),
                        child: InkWell(
                          borderRadius: BorderRadius.circular(10),
                          onTap: () => setState(() => _photoLayout = layout),
                          child: Container(
                            height: 48,
                            decoration: BoxDecoration(
                              color: selected
                                  ? EditorialColors.breakingCrimson
                                  : p.card,
                              borderRadius: BorderRadius.circular(10),
                              border: Border.all(
                                color: selected
                                    ? EditorialColors.breakingCrimson
                                    : p.outlineVariant,
                              ),
                            ),
                            child: Column(
                              mainAxisAlignment: MainAxisAlignment.center,
                              children: [
                                diagram,
                                if (layout == PosterPhotoLayout.noImage) ...[
                                  const SizedBox(height: 2),
                                  Text(
                                    'Logo',
                                    style: GoogleFonts.plusJakartaSans(
                                      fontSize: 9.5,
                                      fontWeight: FontWeight.w700,
                                      color: fg,
                                    ),
                                  ),
                                ],
                              ],
                            ),
                          ),
                        ),
                      ),
                    );
                  }).toList(),
                ),
                const SizedBox(height: 10),

                // Compact Photo Picker Bar (0, 1, or 2 Photos)
                if (_photoLayout == PosterPhotoLayout.noImage)
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 12,
                      vertical: 10,
                    ),
                    decoration: BoxDecoration(
                      color: p.card,
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(color: p.outlineVariant),
                    ),
                    child: Row(
                      children: [
                        Icon(
                          Icons.verified_outlined,
                          size: 20,
                          color: p.accentGoldText,
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: Text(
                            user?.isPosterMaker == true
                                ? 'ఫోటో అవసరం లేదు — మీ ఛానల్ లోగో ఫోటోలా వస్తుంది'
                                : 'ఫోటో అవసరం లేదు — నవనిధి లోగో ఫోటోలా వస్తుంది',
                            style: GoogleFonts.notoSansTelugu(
                              fontSize: 12,
                              color: p.onSurfaceVariant,
                            ),
                          ),
                        ),
                      ],
                    ),
                  )
                else if (_photoLayout == PosterPhotoLayout.single)
                  InkWell(
                    onTap: () => _pickPhoto(),
                    borderRadius: BorderRadius.circular(10),
                    child: Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 12,
                        vertical: 10,
                      ),
                      decoration: BoxDecoration(
                        color: p.card,
                        borderRadius: BorderRadius.circular(10),
                        border: Border.all(
                          color: _selectedImageBytes != null
                              ? EditorialColors.whatsappEmerald
                              : p.outlineVariant,
                        ),
                      ),
                      child: Row(
                        children: [
                          ClipRRect(
                            borderRadius: BorderRadius.circular(6),
                            child: SizedBox(
                              width: 52,
                              height: 36,
                              child: _selectedImageBytes != null
                                  ? Image.memory(
                                      _selectedImageBytes!,
                                      fit: BoxFit.cover,
                                    )
                                  : Container(
                                      color: p.cardHigh,
                                      child: Icon(
                                        Icons.add_photo_alternate_outlined,
                                        size: 20,
                                        color: p.accentGoldText,
                                      ),
                                    ),
                            ),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Text(
                              _selectedImageBytes != null
                                  ? 'ఫోటో ఎంచుకోబడింది ✓'
                                  : 'వార్త ఫోటో ఎంచుకోండి',
                              style: GoogleFonts.notoSansTelugu(
                                fontSize: 13,
                                fontWeight: FontWeight.w600,
                                color: p.onSurface,
                              ),
                            ),
                          ),
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 10,
                              vertical: 6,
                            ),
                            decoration: BoxDecoration(
                              color: p.cardHigh,
                              borderRadius: BorderRadius.circular(18),
                              border: Border.all(color: p.outlineVariant),
                            ),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Icon(
                                  Icons.add_a_photo_outlined,
                                  size: 14,
                                  color: p.accentGoldText,
                                ),
                                const SizedBox(width: 5),
                                Text(
                                  _selectedImageBytes != null
                                      ? 'Change'
                                      : 'Pick Photo',
                                  style: GoogleFonts.plusJakartaSans(
                                    fontSize: 11.5,
                                    fontWeight: FontWeight.w600,
                                    color: p.onSurface,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                  )
                else
                  Row(
                    children: [
                      Expanded(
                        child: InkWell(
                          onTap: () => _pickPhoto(),
                          borderRadius: BorderRadius.circular(10),
                          child: Container(
                            padding: const EdgeInsets.all(10),
                            decoration: BoxDecoration(
                              color: p.card,
                              borderRadius: BorderRadius.circular(10),
                              border: Border.all(
                                color: _selectedImageBytes != null
                                    ? EditorialColors.whatsappEmerald
                                    : p.outlineVariant,
                              ),
                            ),
                            child: Row(
                              children: [
                                ClipRRect(
                                  borderRadius: BorderRadius.circular(6),
                                  child: SizedBox(
                                    width: 40,
                                    height: 32,
                                    child: _selectedImageBytes != null
                                        ? Image.memory(
                                            _selectedImageBytes!,
                                            fit: BoxFit.cover,
                                          )
                                        : Container(
                                            color: p.cardHigh,
                                            child: Icon(
                                              Icons.add_a_photo_outlined,
                                              size: 16,
                                              color: p.accentGoldText,
                                            ),
                                          ),
                                  ),
                                ),
                                const SizedBox(width: 8),
                                Expanded(
                                  child: Text(
                                    _selectedImageBytes != null
                                        ? 'ఫోటో 1 ✓'
                                        : 'ఫోటో 1 ఎంచుకోండి',
                                    overflow: TextOverflow.ellipsis,
                                    style: GoogleFonts.notoSansTelugu(
                                      fontSize: 12,
                                      fontWeight: FontWeight.w600,
                                      color: p.onSurface,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: InkWell(
                          onTap: () => _pickPhoto(isSecond: true),
                          borderRadius: BorderRadius.circular(10),
                          child: Container(
                            padding: const EdgeInsets.all(10),
                            decoration: BoxDecoration(
                              color: p.card,
                              borderRadius: BorderRadius.circular(10),
                              border: Border.all(
                                color: _secondImageBytes != null
                                    ? EditorialColors.whatsappEmerald
                                    : p.outlineVariant,
                              ),
                            ),
                            child: Row(
                              children: [
                                ClipRRect(
                                  borderRadius: BorderRadius.circular(6),
                                  child: SizedBox(
                                    width: 40,
                                    height: 32,
                                    child: _secondImageBytes != null
                                        ? Image.memory(
                                            _secondImageBytes!,
                                            fit: BoxFit.cover,
                                          )
                                        : Container(
                                            color: p.cardHigh,
                                            child: Icon(
                                              Icons.add_a_photo_outlined,
                                              size: 16,
                                              color: p.accentGoldText,
                                            ),
                                          ),
                                  ),
                                ),
                                const SizedBox(width: 8),
                                Expanded(
                                  child: Text(
                                    _secondImageBytes != null
                                        ? 'ఫోటో 2 ✓'
                                        : 'ఫోటో 2 ఎంచుకోండి',
                                    overflow: TextOverflow.ellipsis,
                                    style: GoogleFonts.notoSansTelugu(
                                      fontSize: 12,
                                      fontWeight: FontWeight.w600,
                                      color: p.onSurface,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                      ),
                    ],
                  ),

                const SizedBox(height: 12),

                // Studio Input Form Card
                Container(
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    color: p.card,
                    borderRadius: BorderRadius.circular(14),
                    border: Border.all(color: p.outlineVariant),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      if (isLockedLocation)
                        Row(
                          children: [
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  _fieldLabel(p, 'District (జిల్లా)'),
                                  Container(
                                    padding: const EdgeInsets.symmetric(
                                      horizontal: 12,
                                      vertical: 13,
                                    ),
                                    decoration: BoxDecoration(
                                      color: p.surfaceContainer,
                                      borderRadius: BorderRadius.circular(8),
                                      border: Border.all(color: p.outlineVariant),
                                    ),
                                    child: Row(
                                      children: [
                                        Expanded(
                                          child: Text(
                                            activeDistrict,
                                            overflow: TextOverflow.ellipsis,
                                            style: GoogleFonts.notoSansTelugu(
                                              fontSize: 13.5,
                                              fontWeight: FontWeight.w600,
                                              color: p.onSurface,
                                            ),
                                          ),
                                        ),
                                        Icon(
                                          Icons.lock_outline,
                                          size: 16,
                                          color: p.onSurfaceVariant,
                                        ),
                                      ],
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            const SizedBox(width: 12),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  _fieldLabel(p, 'Mandal (మండలం)'),
                                  Container(
                                    padding: const EdgeInsets.symmetric(
                                      horizontal: 12,
                                      vertical: 13,
                                    ),
                                    decoration: BoxDecoration(
                                      color: p.surfaceContainer,
                                      borderRadius: BorderRadius.circular(8),
                                      border: Border.all(color: p.outlineVariant),
                                    ),
                                    child: Row(
                                      children: [
                                        Expanded(
                                          child: Text(
                                            activeMandal,
                                            overflow: TextOverflow.ellipsis,
                                            style: GoogleFonts.notoSansTelugu(
                                              fontSize: 13.5,
                                              fontWeight: FontWeight.w600,
                                              color: p.onSurface,
                                            ),
                                          ),
                                        ),
                                        Icon(
                                          Icons.lock_outline,
                                          size: 16,
                                          color: p.onSurfaceVariant,
                                        ),
                                      ],
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ],
                        )
                      else
                        Row(
                        children: [
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                _fieldLabel(p, 'District (జిల్లా)'),
                                DropdownButtonFormField<String>(
                                  initialValue: activeDistrict,
                                  isExpanded: true,
                                  decoration: EditorialTheme.inputDecoration(
                                    context: context,
                                  ),
                                  style: GoogleFonts.notoSansTelugu(
                                    fontSize: 13.5,
                                    color: p.onSurface,
                                  ),
                                  items: districts
                                      .map(
                                        (d) => DropdownMenuItem(
                                          value: d,
                                          child: Text(
                                            d,
                                            overflow: TextOverflow.ellipsis,
                                          ),
                                        ),
                                      )
                                      .toList(),
                                  onChanged: (val) {
                                    if (val != null) {
                                      setState(() {
                                        _selectedDistrict = val;
                                        _selectedMandal = null;
                                      });
                                    }
                                  },
                                ),
                              ],
                            ),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                _fieldLabel(p, 'Mandal (మండలం)'),
                                DropdownButtonFormField<String>(
                                  initialValue: activeMandal,
                                  isExpanded: true,
                                  decoration: EditorialTheme.inputDecoration(
                                    context: context,
                                  ),
                                  style: GoogleFonts.notoSansTelugu(
                                    fontSize: 13.5,
                                    color: p.onSurface,
                                  ),
                                  items: mandals
                                      .map(
                                        (m) => DropdownMenuItem(
                                          value: m,
                                          child: Text(
                                            m,
                                            overflow: TextOverflow.ellipsis,
                                          ),
                                        ),
                                      )
                                      .toList(),
                                  onChanged: (val) {
                                    if (val != null) {
                                      setState(() => _selectedMandal = val);
                                    }
                                  },
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 14),
                      _fieldLabel(p, 'Headline (వార్త శీర్షిక)'),
                      TextField(
                        controller: _headlineController,
                        maxLines: 2,
                        onChanged: (_) => setState(() {}),
                        style: GoogleFonts.notoSansTelugu(
                          fontSize: 14,
                          color: p.onSurface,
                        ),
                        decoration: EditorialTheme.inputDecoration(
                          context: context,
                          hintText: 'ముఖ్య వార్త హెడ్‌లైన్ రాయండి...',
                        ),
                      ),
                      const SizedBox(height: 8),
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 8,
                          vertical: 6,
                        ),
                        decoration: BoxDecoration(
                          color: p.surface,
                          borderRadius: BorderRadius.circular(12),
                          border: Border.all(color: p.outlineVariant),
                        ),
                        child: Row(
                          children: [
                            // Segmented Headline Size Picker
                            Container(
                              padding: const EdgeInsets.all(2),
                              decoration: BoxDecoration(
                                color: p.card,
                                borderRadius: BorderRadius.circular(8),
                                border: Border.all(color: p.outlineVariant),
                              ),
                              child: Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  for (final sz in [18.0, 20.0, 22.0, 25.0])
                                    InkWell(
                                      borderRadius: BorderRadius.circular(6),
                                      onTap: () => setState(
                                        () => _headlineFontSize = sz,
                                      ),
                                      child: AnimatedContainer(
                                        duration:
                                            const Duration(milliseconds: 150),
                                        padding: const EdgeInsets.symmetric(
                                          horizontal: 9,
                                          vertical: 5,
                                        ),
                                        decoration: BoxDecoration(
                                          color: _headlineFontSize == sz
                                              ? EditorialColors.breakingCrimson
                                              : Colors.transparent,
                                          borderRadius:
                                              BorderRadius.circular(6),
                                        ),
                                        child: Text(
                                          '${sz.toInt()}',
                                          style: GoogleFonts.plusJakartaSans(
                                            fontSize: 11.5,
                                            fontWeight: FontWeight.w700,
                                            color: _headlineFontSize == sz
                                                ? Colors.white
                                                : p.onSurfaceVariant,
                                          ),
                                        ),
                                      ),
                                    ),
                                ],
                              ),
                            ),
                            Container(
                              height: 22,
                              width: 1,
                              margin: const EdgeInsets.symmetric(horizontal: 8),
                              color: p.outlineVariant,
                            ),
                            // Headline Color Swatches
                            Expanded(
                              child: Row(
                                mainAxisAlignment:
                                    MainAxisAlignment.spaceEvenly,
                                children: [
                                  for (final c in <Color?>[
                                    null,
                                    const Color(0xFFB91C1C),
                                    const Color(0xFF1E3A8A),
                                    const Color(0xFF047857),
                                    const Color(0xFF6B21A8),
                                  ])
                                    GestureDetector(
                                      onTap: () =>
                                          setState(() => _headlineColor = c),
                                      child: AnimatedContainer(
                                        duration:
                                            const Duration(milliseconds: 150),
                                        width: 24,
                                        height: 24,
                                        decoration: BoxDecoration(
                                          color: c ?? const Color(0xFF111827),
                                          shape: BoxShape.circle,
                                          border: Border.all(
                                            color: _headlineColor == c
                                                ? Colors.white
                                                : Colors.white
                                                    .withValues(alpha: 0.25),
                                            width:
                                                _headlineColor == c ? 2.2 : 1,
                                          ),
                                          boxShadow: _headlineColor == c
                                              ? [
                                                  BoxShadow(
                                                    color: (c ??
                                                            EditorialColors
                                                                .pressGold)
                                                        .withValues(alpha: 0.6),
                                                    blurRadius: 6,
                                                  ),
                                                ]
                                              : null,
                                        ),
                                        child: _headlineColor == c
                                            ? const Icon(
                                                Icons.check,
                                                size: 13,
                                                color: Colors.white,
                                              )
                                            : null,
                                      ),
                                    ),
                                ],
                              ),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(height: 12),
                      _fieldLabel(p, 'Sub-Heading'),
                      TextField(
                        controller: _subHeadingController,
                        maxLines: 2,
                        onChanged: (_) => setState(() {}),
                        style: GoogleFonts.notoSansTelugu(
                          fontSize: 14,
                          color: p.onSurface,
                        ),
                        decoration: EditorialTheme.inputDecoration(
                          context: context,
                          hintText: 'సబ్ హెడ్డింగ్ (Optional)...',
                        ),
                      ),
                      const SizedBox(height: 12),
                      _fieldLabel(p, 'Body Summary (వార్త వివరాలు)'),
                      TextField(
                        controller: _bodyController,
                        minLines: 8,
                        maxLines: 16,
                        keyboardType: TextInputType.multiline,
                        onChanged: (_) => setState(() {}),
                        style: GoogleFonts.notoSansTelugu(
                          fontSize: 15,
                          height: 1.55,
                          color: p.onSurface,
                        ),
                        decoration: EditorialTheme.inputDecoration(
                          context: context,
                          hintText: 'పూర్తి వార్త వివరాలు రాయండి...',
                        ),
                      ),
                      const SizedBox(height: 16),
                      SizedBox(
                        height: 48,
                        child: ElevatedButton.icon(
                          onPressed: newsProvider.isPublishing
                              ? null
                              : () => _previewAndPublish(
                                    activeDistrict,
                                    activeMandal,
                                  ),
                          style: ElevatedButton.styleFrom(
                            backgroundColor: EditorialColors.breakingCrimson,
                            foregroundColor: Colors.white,
                            elevation: 0,
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(8),
                            ),
                          ),
                          icon: newsProvider.isPublishing
                              ? const SizedBox(
                                  width: 18,
                                  height: 18,
                                  child: CircularProgressIndicator(
                                    strokeWidth: 2,
                                    color: Colors.white,
                                  ),
                                )
                              : const Icon(Icons.visibility_outlined, size: 20),
                          label: Text(
                            newsProvider.isPublishing
                                ? 'Publishing...'
                                : 'Preview & Publish',
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 14,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
