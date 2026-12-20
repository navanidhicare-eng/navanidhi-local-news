import 'dart:typed_data';

import 'kyc_rules.dart';

class KycValidatorImpl {
  static Future<KycValidationResult> validateLiveSelfie(Uint8List bytes) async {
    if (bytes.length < 1500) {
      return const KycValidationResult(
        valid: false,
        message: 'సెల్ఫీ ఫోటో స్పష్టంగా లేదు. మళ్ళీ తీయండి.',
      );
    }
    return KycValidationResult.ok;
  }

  static Future<KycValidationResult> validateAadhaarFront(
    Uint8List bytes, {
    String enteredName = '',
  }) async {
    if (bytes.length < 1500) {
      return const KycValidationResult(
        valid: false,
        message: 'ఆధార్ ఫ్రంట్ ఫోటో స్పష్టంగా లేదు.',
      );
    }
    return KycValidationResult.ok;
  }

  static Future<KycValidationResult> validateAadhaarBack(Uint8List bytes) async {
    if (bytes.length < 1500) {
      return const KycValidationResult(
        valid: false,
        message: 'ఆధార్ బ్యాక్ ఫోటో స్పష్టంగా లేదు.',
      );
    }
    return KycValidationResult.ok;
  }
}
