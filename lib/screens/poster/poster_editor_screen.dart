import 'dart:ui' as ui;

import 'package:flutter/foundation.dart';
import 'package:flutter/rendering.dart';
import 'package:gal/gal.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:image_cropper/image_cropper.dart';
import 'package:image_picker/image_picker.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';
import 'package:share_plus/share_plus.dart';

import '../../core/constants/app_constants.dart';
import '../../core/utils/news_share_helper.dart';
import '../../providers/auth_provider.dart';
import '../../providers/location_provider.dart';
import '../../providers/news_provider.dart';

class PosterEditorScreen extends StatefulWidget {
  const PosterEditorScreen({super.key});

  @override
  State<PosterEditorScreen> createState() => _PosterEditorScreenState();
}

class _PosterEditorScreenState extends State<PosterEditorScreen> {
  final GlobalKey _posterKey = GlobalKey();
  final _headlineController = TextEditingController();
  final _bodyController = TextEditingController();

  Uint8List? _selectedImageBytes;
  String? _lastPickedPath;
  String _selectedFont = AppConstants.teluguFonts.first;
  bool _isBreakingTemplate = true;
  String? _selectedDistrict;
  String? _selectedMandal;
  String? _lastPublishedPostId;
  bool _isProcessing = false;

  @override
  void dispose() {
    _headlineController.dispose();
    _bodyController.dispose();
    super.dispose();
  }

  Future<void> _pickPhoto() async {
    final picked = await ImagePicker().pickImage(
      source: ImageSource.gallery,
      imageQuality: 90,
    );
    if (picked == null) return;
    _lastPickedPath = picked.path;
    final bytes = await picked.readAsBytes();
    setState(() => _selectedImageBytes = bytes);
  }

  Future<void> _cropPhoto() async {
    if (_selectedImageBytes == null || _lastPickedPath == null) {
      await _pickPhoto();
      return;
    }
    if (kIsWeb) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Web లో Crop బదులు Photo డైరెక్ట్‌గా అప్‌డేట్ అవుతుంది'),
          ),
        );
      }
      return;
    }

    final cropped = await ImageCropper().cropImage(
      sourcePath: _lastPickedPath!,
      aspectRatio: const CropAspectRatio(ratioX: 16, ratioY: 9),
      uiSettings: [
        AndroidUiSettings(
          toolbarTitle: 'ఫోటో క్రాప్ చేయండి',
          toolbarColor: Colors.red.shade700,
          toolbarWidgetColor: Colors.white,
        ),
        IOSUiSettings(title: 'Crop Photo'),
      ],
    );

    if (cropped != null) {
      final bytes = await cropped.readAsBytes();
      setState(() => _selectedImageBytes = bytes);
    }
  }

  void _showFontPicker() {
    showModalBottomSheet<void>(
      context: context,
      backgroundColor: const Color(0xFF162032),
      builder: (ctx) => ListView(
        shrinkWrap: true,
        padding: const EdgeInsets.symmetric(vertical: 12),
        children: [
          const Padding(
            padding: EdgeInsets.symmetric(horizontal: 16, vertical: 8),
            child: Text(
              'Select Telugu Font & Template',
              style: TextStyle(
                color: Colors.white,
                fontWeight: FontWeight.bold,
                fontSize: 16,
              ),
            ),
          ),
          SwitchListTile(
            title: const Text(
              'BREAKING NEWS Template',
              style: TextStyle(color: Colors.white),
            ),
            value: _isBreakingTemplate,
            onChanged: (v) {
              setState(() => _isBreakingTemplate = v);
              Navigator.pop(ctx);
            },
          ),
          const Divider(color: Colors.white24),
          ...AppConstants.teluguFonts.map(
            (font) => ListTile(
              title: Text(
                '$font - తెలుగు వార్త',
                style: GoogleFonts.getFont(font, color: Colors.white),
              ),
              trailing: _selectedFont == font
                  ? const Icon(Icons.check, color: Colors.amber)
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

  Future<Uint8List?> _capturePosterPng() async {
    final boundary =
        _posterKey.currentContext?.findRenderObject() as RenderRepaintBoundary?;
    if (boundary == null) return null;
    final image = await boundary.toImage(pixelRatio: 3.0);
    final byteData = await image.toByteData(format: ui.ImageByteFormat.png);
    return byteData?.buffer.asUint8List();
  }

  Future<void> _downloadPoster() async {
    setState(() => _isProcessing = true);
    try {
      final pngBytes = await _capturePosterPng();
      if (pngBytes == null) return;
      if (kIsWeb) {
        await SharePlus.instance.share(
          ShareParams(
            files: [
              XFile.fromData(
                pngBytes,
                mimeType: 'image/png',
                name: 'telugu_news_poster.png',
              ),
            ],
            text: _headlineController.text.trim(),
          ),
        );
        return;
      }
      await Gal.putImageBytes(
        pngBytes,
        name: 'telugu_news_${DateTime.now().millisecondsSinceEpoch}',
      );
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('పోస్టర్ గ్యాలరీలో సేవ్ అయింది!')),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('సేవ్ చేయడంలో లోపం: $e')),
        );
      }
    } finally {
      if (mounted) setState(() => _isProcessing = false);
    }
  }

  Future<void> _sharePoster() async {
    setState(() => _isProcessing = true);
    try {
      final pngBytes = await _capturePosterPng();
      if (pngBytes == null) return;

      final link = _lastPublishedPostId != null
          ? NewsShareHelper.buildNewsUrl(_lastPublishedPostId!)
          : (kIsWeb ? Uri.base.origin : AppConstants.publicWebBaseUrl);
      final shareText = 'మరిన్ని వార్తల కోసం ఈ లింక్ క్లిక్ చేయండి:\n$link';

      await SharePlus.instance.share(
        ShareParams(
          files: [
            XFile.fromData(
              pngBytes,
              mimeType: 'image/png',
              name: 'poster_${DateTime.now().millisecondsSinceEpoch}.png',
            ),
          ],
          text: shareText,
        ),
      );
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('షేర్ చేయడంలో లోపం: $e')),
        );
      }
    } finally {
      if (mounted) setState(() => _isProcessing = false);
    }
  }

  Future<void> _publishToNewsFeed(String district, String mandal) async {
    final auth = context.read<AppAuthProvider>();
    final news = context.read<NewsProvider>();
    final user = auth.userProfile;

    if (user == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('వార్త పబ్లిష్ చేయడానికి ముందుగా లాగిన్ అవ్వండి')),
      );
      return;
    }
    if (_selectedImageBytes == null || _headlineController.text.trim().isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('ఫోటో మరియు హెడ్‌లైన్ తప్పనిసరి')),
      );
      return;
    }

    final post = await news.publishNews(
      headline: _headlineController.text,
      bodyText: _bodyController.text,
      imageBytes: _selectedImageBytes!,
      district: district,
      mandal: mandal,
      reporterName: user.name,
      reporterPhone: user.phone,
    );

    if (!mounted) return;
    if (post != null) {
      setState(() => _lastPublishedPostId = post.postId);
    }
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          post != null
              ? 'వార్త పబ్లిక్ ఫీడ్‌లో పబ్లిష్ అయింది (15 రోజులు అందుబాటులో ఉంటుంది)'
              : (news.errorMessage ?? 'పబ్లిష్ విఫలమైంది'),
        ),
      ),
    );
  }

  void _resetEditor() {
    setState(() {
      _selectedImageBytes = null;
      _lastPickedPath = null;
      _lastPublishedPostId = null;
      _headlineController.clear();
      _bodyController.clear();
      _selectedFont = AppConstants.teluguFonts.first;
      _isBreakingTemplate = true;
    });
  }

  Widget _topPill(String label, VoidCallback onTap, {bool highlight = false}) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(22),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
        decoration: BoxDecoration(
          color: highlight ? const Color(0xFFFACC15) : const Color(0xFF233044),
          borderRadius: BorderRadius.circular(22),
        ),
        child: Text(
          label,
          style: TextStyle(
            color: highlight ? Colors.black87 : Colors.white,
            fontWeight: FontWeight.w600,
            fontSize: 13,
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final user = context.watch<AppAuthProvider>().userProfile;
    final newsProvider = context.watch<NewsProvider>();
    final locationProvider = context.watch<LocationProvider>();

    final districts = locationProvider.districts;
    final activeDistrict = (_selectedDistrict != null &&
            districts.contains(_selectedDistrict))
        ? _selectedDistrict!
        : districts.first;
    final mandals = locationProvider.mandalsForDistrict(activeDistrict);
    final activeMandal =
        (_selectedMandal != null && mandals.contains(_selectedMandal))
            ? _selectedMandal!
            : mandals.first;

    final headlineStyle = GoogleFonts.getFont(
      _selectedFont,
      fontSize: 17,
      fontWeight: FontWeight.bold,
      color: Colors.white,
      height: 1.3,
    );

    final bodyStyle = GoogleFonts.getFont(
      _selectedFont,
      fontSize: 12.5,
      color: Colors.black87,
      height: 1.45,
    );

    return Scaffold(
      backgroundColor: const Color(0xFF0E1726),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.fromLTRB(12, 10, 12, 16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              // Top Pill Toolbar (Photo, Crop, Font, Share / Download)
              SingleChildScrollView(
                scrollDirection: Axis.horizontal,
                child: Row(
                  children: [
                    _topPill('Photo', _pickPhoto),
                    const SizedBox(width: 8),
                    _topPill('Crop', _cropPhoto),
                    const SizedBox(width: 8),
                    _topPill('Font', _showFontPicker),
                    const SizedBox(width: 8),
                    _topPill(
                      'Share / Download',
                      _sharePoster,
                      highlight: true,
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 14),

              // Poster Canvas with Graphic Frame + White News Card + Blue Profile Pill
              RepaintBoundary(
                key: _posterKey,
                child: Container(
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
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      // Inner Rounded White News Card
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
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            // Red Header Banner
                            Container(
                              padding: const EdgeInsets.symmetric(vertical: 8),
                              color: const Color(0xFFD32F2F),
                              alignment: Alignment.center,
                              child: Text(
                                _isBreakingTemplate
                                    ? 'BREAKING NEWS'
                                    : 'LATEST NEWS',
                                style: const TextStyle(
                                  color: Colors.white,
                                  fontWeight: FontWeight.w900,
                                  fontSize: 16,
                                  letterSpacing: 1.2,
                                ),
                              ),
                            ),
                            // News Photo
                            Padding(
                              padding: const EdgeInsets.all(6),
                              child: ClipRRect(
                                borderRadius: BorderRadius.circular(4),
                                child: AspectRatio(
                                  aspectRatio: 16 / 9,
                                  child: _selectedImageBytes != null
                                      ? Image.memory(
                                          _selectedImageBytes!,
                                          fit: BoxFit.cover,
                                        )
                                      : InkWell(
                                          onTap: _pickPhoto,
                                          child: Container(
                                            color: Colors.grey.shade200,
                                            alignment: Alignment.center,
                                            child: const Column(
                                              mainAxisAlignment:
                                                  MainAxisAlignment.center,
                                              children: [
                                                Icon(
                                                  Icons.add_photo_alternate,
                                                  size: 36,
                                                  color: Colors.black45,
                                                ),
                                                SizedBox(height: 4),
                                                Text(
                                                  'ఫోటో ఎంచుకోండి (Tap Photo)',
                                                  style: TextStyle(
                                                    color: Colors.black54,
                                                  ),
                                                ),
                                              ],
                                            ),
                                          ),
                                        ),
                                ),
                              ),
                            ),
                            // Blue Headline Strip
                            Container(
                              width: double.infinity,
                              padding: const EdgeInsets.symmetric(
                                horizontal: 12,
                                vertical: 8,
                              ),
                              color: const Color(0xFF0B63B6),
                              alignment: Alignment.center,
                              child: Text(
                                _headlineController.text.isEmpty
                                    ? 'హెడ్‌లైన్ ఇక్కడ కనిపిస్తుంది'
                                    : _headlineController.text,
                                textAlign: TextAlign.center,
                                style: headlineStyle,
                              ),
                            ),
                            // White Body Text Area
                            Padding(
                              padding: const EdgeInsets.fromLTRB(12, 10, 12, 14),
                              child: Text(
                                _bodyController.text.isEmpty
                                    ? 'వార్త వివరాలు ఇక్కడ కనిపిస్తాయి...'
                                    : _bodyController.text,
                                textAlign: TextAlign.center,
                                style: bodyStyle,
                              ),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(height: 10),

                      // Blue Capsule Auto Profile Footer
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 12,
                          vertical: 10,
                        ),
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
                              backgroundImage: (user != null &&
                                      user.photoUrl.isNotEmpty)
                                  ? NetworkImage(user.photoUrl)
                                  : null,
                              child: (user == null || user.photoUrl.isEmpty)
                                  ? const Icon(
                                      Icons.person,
                                      color: Colors.white,
                                      size: 26,
                                    )
                                  : null,
                            ),
                            const SizedBox(width: 12),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    user?.name.isNotEmpty == true
                                        ? user!.name
                                        : 'Reporter Name',
                                    style: const TextStyle(
                                      color: Colors.white,
                                      fontWeight: FontWeight.bold,
                                      fontSize: 14,
                                    ),
                                  ),
                                  Text(
                                    user?.designation.isNotEmpty == true
                                        ? user!.designation
                                        : 'News Reporter',
                                    style: const TextStyle(
                                      color: Colors.white,
                                      fontSize: 11.5,
                                    ),
                                  ),
                                  if (user?.phone.isNotEmpty == true)
                                    Row(
                                      children: [
                                        const Icon(
                                          Icons.phone,
                                          size: 12,
                                          color: Colors.white,
                                        ),
                                        const SizedBox(width: 4),
                                        Text(
                                          user!.phone,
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
                ),
              ),

              const SizedBox(height: 14),

              // Reset (Red), Share (Green), Download (Blue) Action Row
              Row(
                children: [
                  Expanded(
                    child: ElevatedButton(
                      onPressed: _resetEditor,
                      style: ElevatedButton.styleFrom(
                        backgroundColor: const Color(0xFFFF4D4F),
                        foregroundColor: Colors.white,
                        padding: const EdgeInsets.symmetric(vertical: 12),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(10),
                        ),
                      ),
                      child: const Text(
                        'Reset',
                        style: TextStyle(fontWeight: FontWeight.bold),
                      ),
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: ElevatedButton(
                      onPressed: _isProcessing ? null : _sharePoster,
                      style: ElevatedButton.styleFrom(
                        backgroundColor: const Color(0xFF4ADE80),
                        foregroundColor: Colors.white,
                        padding: const EdgeInsets.symmetric(vertical: 12),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(10),
                        ),
                      ),
                      child: const Text(
                        'Share',
                        style: TextStyle(fontWeight: FontWeight.bold),
                      ),
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: ElevatedButton(
                      onPressed: _isProcessing ? null : _downloadPoster,
                      style: ElevatedButton.styleFrom(
                        backgroundColor: const Color(0xFF0EA5E9),
                        foregroundColor: Colors.white,
                        padding: const EdgeInsets.symmetric(vertical: 12),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(10),
                        ),
                      ),
                      child: const Text(
                        'Download',
                        style: TextStyle(fontWeight: FontWeight.bold),
                      ),
                    ),
                  ),
                ],
              ),

              const SizedBox(height: 16),

              // News Text & Mandal Inputs (Dark Theme)
              Theme(
                data: ThemeData.dark(),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Row(
                      children: [
                        Expanded(
                          child: DropdownButtonFormField<String>(
                            initialValue: activeDistrict,
                            decoration: const InputDecoration(
                              labelText: 'District',
                              border: OutlineInputBorder(),
                            ),
                            items: districts
                                .map(
                                  (d) => DropdownMenuItem(
                                    value: d,
                                    child: Text(d),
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
                        ),
                        const SizedBox(width: 10),
                        Expanded(
                          child: DropdownButtonFormField<String>(
                            key: ValueKey('poster-mandal-$activeDistrict'),
                            initialValue: activeMandal,
                            decoration: const InputDecoration(
                              labelText: 'Mandal',
                              border: OutlineInputBorder(),
                            ),
                            items: mandals
                                .map(
                                  (m) => DropdownMenuItem(
                                    value: m,
                                    child: Text(m),
                                  ),
                                )
                                .toList(),
                            onChanged: (val) {
                              if (val != null) {
                                setState(() => _selectedMandal = val);
                              }
                            },
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 10),
                    TextField(
                      controller: _headlineController,
                      maxLines: 2,
                      onChanged: (_) => setState(() {}),
                      decoration: const InputDecoration(
                        labelText: 'వార్త హెడ్‌లైన్ (Headline)',
                        border: OutlineInputBorder(),
                      ),
                    ),
                    const SizedBox(height: 10),
                    TextField(
                      controller: _bodyController,
                      maxLines: 3,
                      onChanged: (_) => setState(() {}),
                      decoration: const InputDecoration(
                        labelText: 'వార్త వివరాలు (Body Text)',
                        border: OutlineInputBorder(),
                      ),
                    ),
                    const SizedBox(height: 12),
                    ElevatedButton.icon(
                      onPressed: newsProvider.isPublishing
                          ? null
                          : () => _publishToNewsFeed(
                              activeDistrict,
                              activeMandal,
                            ),
                      icon: const Icon(Icons.send),
                      label: const Text('Publish to Public News Feed'),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: Colors.red.shade700,
                        foregroundColor: Colors.white,
                        padding: const EdgeInsets.symmetric(vertical: 14),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
