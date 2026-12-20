import 'dart:typed_data';

import 'kyc_rules.dart';
import 'kyc_validator_stub.dart'
    if (dart.library.io) 'kyc_validator_mobile.dart';

export 'kyc_rules.dart';

class KycValidator {
  KycValidator._();

  static Future<KycValidationResult> validateLiveSelfie(Uint8List bytes) =>
      KycValidatorImpl.validateLiveSelfie(bytes);

  static Future<KycValidationResult> validateAadhaarFront(
    Uint8List bytes, {
    String enteredName = '',
  }) =>
      KycValidatorImpl.validateAadhaarFront(bytes, enteredName: enteredName);

  static Future<KycValidationResult> validateAadhaarBack(Uint8List bytes) =>
      KycValidatorImpl.validateAadhaarBack(bytes);
}
