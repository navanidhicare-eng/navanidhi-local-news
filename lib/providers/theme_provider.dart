import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:material_ui/material_ui.dart';

class ThemeProvider extends ChangeNotifier {
  static const _key = 'navanidhi_theme_mode';
  static const _fontKey = 'navanidhi_font_scale';
  static const _storage = FlutterSecureStorage();
  static const List<double> fontSteps = [0.9, 1.0, 1.15, 1.3];

  ThemeMode _themeMode = ThemeMode.system;
  double _readerFontScale = 1.0;

  ThemeProvider() {
    _load();
  }

  ThemeMode get themeMode => _themeMode;
  double get readerFontScale => _readerFontScale;

  Future<void> _load() async {
    try {
      final saved = await _storage.read(key: _key);
      if (saved == 'light') {
        _themeMode = ThemeMode.light;
      } else if (saved == 'dark') {
        _themeMode = ThemeMode.dark;
      } else {
        _themeMode = ThemeMode.system;
      }
      final savedFont = await _storage.read(key: _fontKey);
      final parsed = double.tryParse(savedFont ?? '');
      if (parsed != null && fontSteps.contains(parsed)) {
        _readerFontScale = parsed;
      }
      notifyListeners();
    } catch (_) {}
  }

  Future<void> cycleFontScale() async {
    final idx = fontSteps.indexOf(_readerFontScale);
    final next = fontSteps[(idx + 1) % fontSteps.length];
    _readerFontScale = next;
    notifyListeners();
    try {
      await _storage.write(key: _fontKey, value: next.toString());
    } catch (_) {}
  }

  Future<void> setThemeMode(ThemeMode mode) async {
    if (_themeMode == mode) return;
    _themeMode = mode;
    notifyListeners();
    try {
      final val = mode == ThemeMode.light
          ? 'light'
          : (mode == ThemeMode.dark ? 'dark' : 'system');
      await _storage.write(key: _key, value: val);
    } catch (_) {}
  }

  Future<void> toggleLightDark(BuildContext context) async {
    final isCurrentlyDark = Theme.of(context).brightness == Brightness.dark;
    await setThemeMode(isCurrentlyDark ? ThemeMode.light : ThemeMode.dark);
  }
}
