import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter/foundation.dart';
import 'package:flutter/rendering.dart';
import 'package:gal/gal.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:intl/intl.dart';
import 'package:material_ui/material_ui.dart';
import 'package:path_provider/path_provider.dart';
import 'package:qr_flutter/qr_flutter.dart';
import 'package:share_plus/share_plus.dart';

import '../../core/constants/app_constants.dart';
import '../../core/theme/editorial_theme.dart';
import '../../models/user_model.dart';
import '../../widgets/app_feedback.dart';
import '../../widgets/smart_network_image.dart';

class PressIdCardScreen extends StatefulWidget {
  final UserModel user;

  const PressIdCardScreen({super.key, required this.user});

  static String buildIdNo(UserModel user) {
    final clean = user.uid.replaceAll('-', '');
    final suffix = clean.length >= 5
        ? clean.substring(clean.length - 5).toUpperCase()
        : clean.toUpperCase().padLeft(5, '0');
    return 'NVN-${DateTime.now().year}-$suffix';
  }

  static String buildVerifyUrl(UserModel user) {
    return '${AppConstants.publicWebBaseUrl}/verify/${user.uid}';
  }

  @override
  State<PressIdCardScreen> createState() => _PressIdCardScreenState();
}

class _PressIdCardScreenState extends State<PressIdCardScreen> {
  final GlobalKey _cardKey = GlobalKey();
  bool _busy = false;

  Future<Uint8List?> _captureCardPng() async {
    try {
      await WidgetsBinding.instance.endOfFrame;
      final boundary =
          _cardKey.currentContext?.findRenderObject() as RenderRepaintBoundary?;
      if (boundary == null) return null;
      final image = await boundary.toImage(pixelRatio: 3.0);
      final data = await image.toByteData(format: ui.ImageByteFormat.png);
      return data?.buffer.asUint8List();
    } catch (_) {
      return null;
    }
  }

  Future<void> _saveToGallery() async {
    setState(() => _busy = true);
    try {
      final bytes = await _captureCardPng();
      if (bytes == null) throw Exception('ID కార్డ్ ఇమేజ్ తయారు కాలేదు');
      await Gal.putImageBytes(bytes);
      if (!mounted) return;
      AppFeedback.showSuccess(context, 'ID కార్డ్ గ్యాలరీలో సేవ్ అయింది!');
    } catch (e) {
      if (!mounted) return;
      AppFeedback.showError(context, 'సేవ్ విఫలమైంది: $e');
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _shareIdCard() async {
    setState(() => _busy = true);
    try {
      final bytes = await _captureCardPng();
      if (bytes == null) throw Exception('ID కార్డ్ ఇమేజ్ తయారు కాలేదు');
      XFile shareFile;
      if (!kIsWeb) {
        final dir = await getTemporaryDirectory();
        final file = File('${dir.path}/navanidhi_id_${widget.user.uid}.png');
        await file.writeAsBytes(bytes, flush: true);
        shareFile = XFile(file.path, mimeType: 'image/png');
      } else {
        shareFile = XFile.fromData(
          bytes,
          mimeType: 'image/png',
          name: 'navanidhi_id_${widget.user.uid}.png',
        );
      }
      await SharePlus.instance.share(
        ShareParams(
          files: [shareFile],
          text:
              '${widget.user.name} — Navanidhi Local News Press ID\nVerify: ${PressIdCardScreen.buildVerifyUrl(widget.user)}',
        ),
      );
    } catch (e) {
      if (!mounted) return;
      AppFeedback.showError(context, 'షేర్ విఫలమైంది: $e');
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final p = EditorialPalette.of(context);
    final user = widget.user;
    final idNo = PressIdCardScreen.buildIdNo(user);
    final verifyUrl = PressIdCardScreen.buildVerifyUrl(user);
    final validTill = user.subscriptionExpiry != null
        ? DateFormat('dd MMM yyyy').format(user.subscriptionExpiry!)
        : null;

    return Scaffold(
      backgroundColor: p.surface,
      appBar: AppBar(
        backgroundColor: p.surface,
        foregroundColor: p.onSurface,
        elevation: 0,
        title: Text(
          'Press ID Card (ఐడి కార్డ్)',
          style: GoogleFonts.notoSansTelugu(
            fontSize: 16,
            fontWeight: FontWeight.w700,
          ),
        ),
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 360),
            child: Column(
              children: [
                RepaintBoundary(
                  key: _cardKey,
                  child: Container(
                    decoration: BoxDecoration(
                      borderRadius: BorderRadius.circular(14),
                      boxShadow: [
                        BoxShadow(
                          color: Colors.black.withValues(alpha: 0.28),
                          blurRadius: 16,
                          offset: const Offset(0, 6),
                        ),
                      ],
                    ),
                    clipBehavior: Clip.antiAlias,
                    child: AspectRatio(
                      aspectRatio: 886 / 1506,
                      child: LayoutBuilder(
                        builder: (context, constraints) {
                          final w = constraints.maxWidth;
                          final h = constraints.maxHeight;
                          final valueStyle = GoogleFonts.anekTelugu(
                            fontSize: w * 0.044,
                            fontWeight: FontWeight.w700,
                            color: const Color(0xFF0F2557),
                          );
                          final monoValueStyle = GoogleFonts.plusJakartaSans(
                            fontSize: w * 0.039,
                            fontWeight: FontWeight.w800,
                            color: const Color(0xFF0F2557),
                          );
                          return Stack(
                            fit: StackFit.expand,
                            children: [
                              Image.asset(
                                'assets/images/id_card_template.jpg',
                                fit: BoxFit.fill,
                              ),
                              // Reporter Photo inside exact red-bordered square frame (289..597, 598..906)
                              Positioned(
                                left: w * (289 / 886),
                                top: h * (598 / 1506),
                                width: w * (308 / 886),
                                height: h * (308 / 1506),
                                child: ClipRRect(
                                  borderRadius: BorderRadius.circular(w * 0.015),
                                  child: Container(
                                    color: Colors.white,
                                    child: user.photoUrl.isNotEmpty
                                        ? SmartNetworkImage(
                                            imageUrl: user.photoUrl,
                                            fit: BoxFit.cover,
                                          )
                                        : Icon(
                                            Icons.person,
                                            size: w * 0.18,
                                            color: const Color(0xFF94A3B8),
                                          ),
                                  ),
                                ),
                              ),
                              // Reporter Name centered between photo and REPORTER pill
                              Positioned(
                                left: w * 0.07,
                                right: w * 0.07,
                                top: h * (922 / 1506),
                                height: h * (84 / 1506),
                                child: Center(
                                  child: FittedBox(
                                    fit: BoxFit.scaleDown,
                                    child: Text(
                                      user.name.toUpperCase(),
                                      textAlign: TextAlign.center,
                                      style: GoogleFonts.plusJakartaSans(
                                        fontSize: w * 0.064,
                                        fontWeight: FontWeight.w900,
                                        color: const Color(0xFF0F2557),
                                      ),
                                    ),
                                  ),
                                ),
                              ),
                              // Live QR Code covering bottom-left placeholder
                              Positioned(
                                left: w * (26 / 886),
                                top: h * (1118 / 1506),
                                width: w * (228 / 886),
                                height: h * (228 / 1506),
                                child: Container(
                                  padding: EdgeInsets.all(w * 0.012),
                                  decoration: BoxDecoration(
                                    color: Colors.white,
                                    borderRadius:
                                        BorderRadius.circular(w * 0.016),
                                    border: Border.all(
                                      color: const Color(0xFF0F2557),
                                      width: 1.5,
                                    ),
                                  ),
                                  child: QrImageView(
                                    data: verifyUrl,
                                    version: QrVersions.auto,
                                    padding: EdgeInsets.zero,
                                    backgroundColor: Colors.white,
                                  ),
                                ),
                              ),
                              // ID NO value
                              Positioned(
                                left: w * (506 / 886),
                                right: w * 0.03,
                                top: h * (1135 / 1506),
                                height: h * (39 / 1506),
                                child: Align(
                                  alignment: Alignment.centerLeft,
                                  child: FittedBox(
                                    fit: BoxFit.scaleDown,
                                    child: Text(idNo, style: monoValueStyle),
                                  ),
                                ),
                              ),
                              // MANDAL value
                              Positioned(
                                left: w * (506 / 886),
                                right: w * 0.03,
                                top: h * (1182 / 1506),
                                height: h * (42 / 1506),
                                child: Align(
                                  alignment: Alignment.centerLeft,
                                  child: FittedBox(
                                    fit: BoxFit.scaleDown,
                                    child: Text(user.mandal, style: valueStyle),
                                  ),
                                ),
                              ),
                              // DISTRICT value
                              Positioned(
                                left: w * (506 / 886),
                                right: w * 0.03,
                                top: h * (1230 / 1506),
                                height: h * (42 / 1506),
                                child: Align(
                                  alignment: Alignment.centerLeft,
                                  child: FittedBox(
                                    fit: BoxFit.scaleDown,
                                    child:
                                        Text(user.district, style: valueStyle),
                                  ),
                                ),
                              ),
                              // MOBILE value
                              Positioned(
                                left: w * (506 / 886),
                                right: w * 0.03,
                                top: h * (1278 / 1506),
                                height: h * (39 / 1506),
                                child: Align(
                                  alignment: Alignment.centerLeft,
                                  child: FittedBox(
                                    fit: BoxFit.scaleDown,
                                    child: Text(
                                      user.phone,
                                      style: monoValueStyle,
                                    ),
                                  ),
                                ),
                              ),
                              // Authorized Signature image above "Authorized Signatory"
                              Positioned(
                                right: w * 0.075,
                                top: h * (1308 / 1506),
                                width: w * 0.21,
                                height: h * (74 / 1506),
                                child: IgnorePointer(
                                  child: Image.asset(
                                    'assets/images/authorized_signature.png',
                                    fit: BoxFit.contain,
                                    alignment: Alignment.bottomCenter,
                                  ),
                                ),
                              ),
                            ],
                          );
                        },
                      ),
                    ),
                  ),
                ),
                const SizedBox(height: 14),
                if (validTill != null)
                  Container(
                    width: double.infinity,
                    padding: const EdgeInsets.symmetric(
                      horizontal: 14,
                      vertical: 10,
                    ),
                    decoration: BoxDecoration(
                      color: p.card,
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(color: p.outlineVariant),
                    ),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          'QR Live Verification Valid Till:',
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 12,
                            color: p.onSurfaceVariant,
                          ),
                        ),
                        Text(
                          validTill,
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 12.5,
                            fontWeight: FontWeight.w800,
                            color: EditorialColors.whatsappEmerald,
                          ),
                        ),
                      ],
                    ),
                  ),
                const SizedBox(height: 16),
                Row(
                  children: [
                    Expanded(
                      child: ElevatedButton.icon(
                        onPressed: _busy ? null : _saveToGallery,
                        style: ElevatedButton.styleFrom(
                          backgroundColor: const Color(0xFF0B3EA8),
                          foregroundColor: Colors.white,
                          minimumSize: const Size.fromHeight(48),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(10),
                          ),
                        ),
                        icon: const Icon(Icons.download_rounded, size: 18),
                        label: Text(
                          _busy ? 'Please wait...' : 'Save ID Card',
                          style: GoogleFonts.plusJakartaSans(
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: OutlinedButton.icon(
                        onPressed: _busy ? null : _shareIdCard,
                        style: OutlinedButton.styleFrom(
                          foregroundColor: p.onSurface,
                          side: BorderSide(color: p.outline),
                          minimumSize: const Size.fromHeight(48),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(10),
                          ),
                        ),
                        icon: const Icon(Icons.share_rounded, size: 18),
                        label: Text(
                          'Share / Print',
                          style: GoogleFonts.plusJakartaSans(
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                Text(
                  'QR కోడ్ స్కాన్ చేస్తే ఈ రిపోర్టర్ లైవ్ స్టేటస్ (Active / Suspended) news.navanidhi.org లో వెంటనే కనిపిస్తుంది.',
                  textAlign: TextAlign.center,
                  style: GoogleFonts.notoSansTelugu(
                    fontSize: 11.5,
                    color: p.onSurfaceVariant,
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
