class KycValidationResult {
  final bool valid;
  final bool isWarning;
  final String message;

  const KycValidationResult({
    required this.valid,
    this.isWarning = false,
    this.message = '',
  });

  static const ok = KycValidationResult(valid: true);
}

const List<List<int>> _verhoeffD = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 2, 3, 4, 0, 6, 7, 8, 9, 5],
  [2, 3, 4, 0, 1, 7, 8, 9, 5, 6],
  [3, 4, 0, 1, 2, 8, 9, 5, 6, 7],
  [4, 0, 1, 2, 3, 9, 5, 6, 7, 8],
  [5, 9, 8, 7, 6, 0, 4, 3, 2, 1],
  [6, 5, 9, 8, 7, 1, 0, 4, 3, 2],
  [7, 6, 5, 9, 8, 2, 1, 0, 4, 3],
  [8, 7, 6, 5, 9, 3, 2, 1, 0, 4],
  [9, 8, 7, 6, 5, 4, 3, 2, 1, 0],
];

const List<List<int>> _verhoeffP = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 5, 7, 6, 2, 8, 3, 0, 9, 4],
  [5, 8, 0, 3, 7, 9, 6, 1, 4, 2],
  [8, 9, 1, 6, 0, 4, 3, 5, 2, 7],
  [9, 4, 5, 3, 1, 2, 6, 8, 7, 0],
  [4, 2, 8, 6, 5, 7, 3, 9, 0, 1],
  [2, 7, 9, 3, 8, 0, 6, 4, 1, 5],
  [7, 0, 4, 6, 9, 1, 3, 2, 5, 8],
];

/// Validates a 12-digit Indian Aadhaar number using the official Verhoeff checksum.
bool verhoeffValidate(String input) {
  final digits = input.replaceAll(RegExp(r'\s+'), '');
  if (!RegExp(r'^\d{12}$').hasMatch(digits)) return false;
  if (digits.startsWith('0') || digits.startsWith('1')) return false;

  var c = 0;
  for (var i = 0; i < digits.length; i++) {
    final digit = int.parse(digits[digits.length - 1 - i]);
    c = _verhoeffD[c][_verhoeffP[i % 8][digit]];
  }
  return c == 0;
}

/// Finds all 12-digit sequences in OCR text that pass the Verhoeff checksum.
List<String> extractValidAadhaarNumbers(String ocrText) {
  final matches = RegExp(r'\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b').allMatches(ocrText);
  final valid = <String>[];
  for (final m in matches) {
    final raw = (m.group(0) ?? '').replaceAll(RegExp(r'[\s-]'), '');
    if (verhoeffValidate(raw)) {
      valid.add(raw);
    }
  }
  return valid;
}

/// Checks if an English/Latin name matches tokens from Aadhaar Front OCR text.
/// If [enteredName] has no English letters (e.g. Telugu name), returns true so
/// Telugu names are not blocked by Latin-only OCR.
bool matchesEnglishName(String enteredName, String ocrText) {
  if (!RegExp(r'[a-zA-Z]').hasMatch(enteredName)) return true;

  final tokens = enteredName
      .toLowerCase()
      .split(RegExp(r'[^a-z]+'))
      .where((t) => t.length >= 3)
      .toList();
  if (tokens.isEmpty) return true;

  final normalizedOcr = ocrText.toLowerCase().replaceAll(RegExp(r'[^a-z\s]'), ' ');
  final ocrWords = normalizedOcr.split(RegExp(r'\s+')).where((w) => w.length >= 3).toSet();

  for (final token in tokens) {
    if (ocrWords.contains(token)) return true;
    for (final word in ocrWords) {
      if (word.contains(token) || token.contains(word)) return true;
    }
  }
  return false;
}

bool hasAadhaarFrontKeywords(String ocrText) {
  final upper = ocrText.toUpperCase();
  return upper.contains('GOVERNMENT OF INDIA') ||
      upper.contains('GOVT OF INDIA') ||
      upper.contains('AADHAAR') ||
      upper.contains('YEAR OF BIRTH') ||
      upper.contains('DOB') ||
      upper.contains('MALE') ||
      upper.contains('FEMALE');
}

bool hasAadhaarBackMarkers(String ocrText) {
  final upper = ocrText.toUpperCase();
  final hasKeyword = upper.contains('ADDRESS') ||
      upper.contains('UNIQUE IDENTIFICATION') ||
      upper.contains('UIDAI') ||
      upper.contains('AUTHORITY OF INDIA');
  final hasPin = RegExp(r'\b[1-9]\d{5}\b').hasMatch(upper);
  return hasKeyword || hasPin;
}
