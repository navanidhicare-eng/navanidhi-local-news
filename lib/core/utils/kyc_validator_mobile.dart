import 'dart:typed_data';

import 'kyc_rules.dart';

bool _isValidImageBytes(Uint8List bytes) {
  if (bytes.length < 4096) return false;
  // JPEG: FF D8 FF
  if (bytes[0] == 0xff && bytes[1] == 0xd8 && bytes[2] == 0xff) return true;
  // PNG: 89 50 4E 47
  if (bytes[0] == 0x89 &&
      bytes[1] == 0x50 &&
      bytes[2] == 0x4e &&
      bytes[3] == 0x47) {
    return true;
  }
  // WEBP: RIFF....WEBP
  if (bytes.length >= 12 &&
      bytes[0] == 0x52 &&
      bytes[1] == 0x49 &&
      bytes[2] == 0x46 &&
      bytes[3] == 0x46 &&
      bytes[8] == 0x57 &&
      bytes[9] == 0x45 &&
      bytes[10] == 0x42 &&
      bytes[11] == 0x50) {
    return true;
  }
  return false;
}

class KycValidatorImpl {
  static Future<KycValidationResult> validateLiveSelfie(Uint8List bytes) async {
    if (!_isValidImageBytes(bytes)) {
      return const KycValidationResult(
        valid: false,
        message: 'సరైన సెల్ఫీ ఫోటో (JPEG/PNG) తీయండి.',
      );
    }
    return KycValidationResult.ok;
  }

  static Future<KycValidationResult> validateAadhaarFront(
    Uint8List bytes, {
    String enteredName = '',
  }) async {
    if (!_isValidImageBytes(bytes)) {
      return const KycValidationResult(
        valid: false,
        message: 'సరైన ఆధార్ ఫ్రంట్ ఫోటో (JPEG/PNG) అప్‌లోడ్ చేయండి.',
      );
    }
    return KycValidationResult.ok;
  }

  static Future<KycValidationResult> validateAadhaarBack(Uint8List bytes) async {
    if (!_isValidImageBytes(bytes)) {
      return const KycValidationResult(
        valid: false,
        message: 'సరైన ఆధార్ బ్యాక్ ఫోటో (JPEG/PNG) అప్‌లోడ్ చేయండి.',
      );
    }
    return KycValidationResult.ok;
  }
}
