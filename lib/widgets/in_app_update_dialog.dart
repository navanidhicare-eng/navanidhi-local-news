import 'dart:io';

import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:http/http.dart' as http;
import 'package:material_ui/material_ui.dart';
import 'package:path_provider/path_provider.dart';
import 'package:url_launcher/url_launcher.dart';

import '../core/theme/editorial_theme.dart';

class InAppUpdateDialog extends StatefulWidget {
  final String version;
  final int buildNumber;
  final String apkUrl;
  final bool forceUpdate;

  const InAppUpdateDialog({
    super.key,
    required this.version,
    required this.buildNumber,
    required this.apkUrl,
    required this.forceUpdate,
  });

  @override
  State<InAppUpdateDialog> createState() => _InAppUpdateDialogState();
}

class _InAppUpdateDialogState extends State<InAppUpdateDialog> {
  static const MethodChannel _channel =
      MethodChannel('com.example.telugu_news_poster/security');

  bool _downloading = false;
  double? _progress;
  int _receivedBytes = 0;
  int _totalBytes = 0;
  String? _downloadedPath;
  bool _needsPermission = false;
  String? _error;

  Future<void> _startUpdate() async {
    if (kIsWeb || !Platform.isAndroid) {
      await launchUrl(
        Uri.parse(widget.apkUrl),
        mode: LaunchMode.externalApplication,
      );
      if (mounted && !widget.forceUpdate) {
        Navigator.of(context).pop();
      }
      return;
    }

    if (_downloadedPath != null && File(_downloadedPath!).existsSync()) {
      await _triggerInstall(_downloadedPath!);
      return;
    }

    setState(() {
      _downloading = true;
      _progress = null;
      _receivedBytes = 0;
      _totalBytes = 0;
      _error = null;
      _needsPermission = false;
    });

    final client = http.Client();
    IOSink? sink;
    try {
      final request = http.Request('GET', Uri.parse(widget.apkUrl));
      final response = await client.send(request);
      if (response.statusCode < 200 || response.statusCode >= 300) {
        throw Exception('డౌన్‌లోడ్ విఫలమైంది (HTTP ${response.statusCode})');
      }

      final tempDir = await getTemporaryDirectory();
      final file = File('${tempDir.path}/navanidhi-update.apk');
      if (file.existsSync()) {
        file.deleteSync();
      }
      sink = file.openWrite();

      final total = response.contentLength ?? 0;
      int received = 0;

      await for (final chunk in response.stream) {
        if (!mounted) {
          await sink.close();
          return;
        }
        sink.add(chunk);
        received += chunk.length;
        setState(() {
          _receivedBytes = received;
          _totalBytes = total;
          _progress = total > 0 ? (received / total).clamp(0.0, 1.0) : null;
        });
      }

      await sink.flush();
      await sink.close();
      sink = null;

      if (!mounted) return;
      setState(() {
        _downloading = false;
        _downloadedPath = file.path;
      });
      await _triggerInstall(file.path);
    } catch (e) {
      await sink?.close();
      if (!mounted) return;
      setState(() {
        _downloading = false;
        _error = e.toString().replaceFirst('Exception: ', '');
      });
    } finally {
      client.close();
    }
  }

  Future<void> _triggerInstall(String path) async {
    try {
      final status = await _channel.invokeMethod<String>(
        'installApk',
        <String, dynamic>{'path': path},
      );
      if (!mounted) return;
      if (status == 'needs_permission') {
        setState(() => _needsPermission = true);
      } else if (!widget.forceUpdate) {
        Navigator.of(context).pop();
      }
    } on PlatformException catch (e) {
      if (!mounted) return;
      setState(() => _error = e.message ?? 'ఇన్‌స్టాల్ ప్రారంభం కాలేదు');
    }
  }

  String _formatMb(int bytes) => (bytes / (1024 * 1024)).toStringAsFixed(1);

  @override
  Widget build(BuildContext context) {
    final p = EditorialPalette.of(context);
    final pct = _progress != null ? (_progress! * 100).round() : null;

    return AlertDialog(
      backgroundColor: p.card,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(18),
        side: BorderSide(color: p.outlineVariant),
      ),
      title: Text(
        'కొత్త అప్‌డేట్ అందుబాటులో ఉంది!',
        style: GoogleFonts.notoSansTelugu(
          fontSize: 17,
          fontWeight: FontWeight.w700,
          color: p.onSurface,
        ),
      ),
      content: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(
            'నవనిధి లోకల్ న్యూస్ వెర్షన్ ${widget.version} (Build ${widget.buildNumber}) సిద్ధంగా ఉంది. యాప్‌లోనే నేరుగా అప్‌డేట్ చేసుకోండి.',
            style: GoogleFonts.notoSansTelugu(
              fontSize: 13.5,
              color: p.onSurfaceVariant,
              height: 1.45,
            ),
          ),
          if (_downloading) ...[
            const SizedBox(height: 16),
            LinearProgressIndicator(
              value: _progress,
              minHeight: 7,
              borderRadius: BorderRadius.circular(999),
              backgroundColor: p.outlineVariant,
              color: EditorialColors.breakingCrimson,
            ),
            const SizedBox(height: 8),
            Text(
              _totalBytes > 0
                  ? 'డౌన్‌లోడ్ అవుతోంది: $pct% (${_formatMb(_receivedBytes)} / ${_formatMb(_totalBytes)} MB)'
                  : 'డౌన్‌లోడ్ అవుతోంది: ${_formatMb(_receivedBytes)} MB...',
              style: GoogleFonts.notoSansTelugu(
                fontSize: 12,
                fontWeight: FontWeight.w600,
                color: p.onSurface,
              ),
            ),
          ],
          if (_needsPermission) ...[
            const SizedBox(height: 12),
            Text(
              'సెట్టింగ్స్‌లో "Allow from this source" ఆన్ చేసి, తిరిగి వచ్చి "Install Now" నొక్కండి.',
              style: GoogleFonts.notoSansTelugu(
                fontSize: 12.5,
                fontWeight: FontWeight.w600,
                color: p.accentGoldText,
              ),
            ),
          ],
          if (_error != null) ...[
            const SizedBox(height: 12),
            Text(
              _error!,
              style: GoogleFonts.notoSansTelugu(
                fontSize: 12.5,
                color: EditorialColors.breakingCrimson,
              ),
            ),
          ],
        ],
      ),
      actions: [
        if (!widget.forceUpdate && !_downloading)
          TextButton(
            onPressed: () => Navigator.of(context).pop(),
            child: const Text('తర్వాత'),
          ),
        ElevatedButton(
          onPressed: _downloading ? null : _startUpdate,
          style: ElevatedButton.styleFrom(
            backgroundColor: EditorialColors.breakingCrimson,
            foregroundColor: Colors.white,
          ),
          child: Text(
            _downloading
                ? 'Downloading...'
                : _downloadedPath != null
                    ? 'Install Now'
                    : _error != null
                        ? 'Retry'
                        : 'Update Now',
          ),
        ),
      ],
    );
  }
}
