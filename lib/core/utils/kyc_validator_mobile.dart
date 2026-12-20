import 'dart:io';

import 'package:flutter/foundation.dart';
import 'package:google_mlkit_face_detection/google_mlkit_face_detection.dart';
import 'package:google_mlkit_text_recognition/google_mlkit_text_recognition.dart';
import 'package:path_provider/path_provider.dart';

import 'kyc_rules.dart';

class KycValidatorImpl {
  static Future<File> _writeTempImage(Uint8List bytes, String prefix) async {
    final dir = await getTemporaryDirectory();
    final file = File(
      '${dir.path}/${prefix}_${DateTime.now().microsecondsSinceEpoch}.jpg',
    );
    await file.writeAsBytes(bytes, flush: true);
    return file;
  }

  static Future<KycValidationResult> validateLiveSelfie(Uint8List bytes) async {
    if (bytes.length < 1500) {
      return const KycValidationResult(
        valid: false,
        message: 'సెల్ఫీ ఫోటో స్పష్టంగా లేదు. మళ్ళీ తీయండి.',
      );
    }

    File? tempFile;
    final detector = FaceDetector(
      options: FaceDetectorOptions(
        performanceMode: FaceDetectorMode.fast,
      ),
    );
    try {
      tempFile = await _writeTempImage(bytes, 'selfie');
      final input = InputImage.fromFilePath(tempFile.path);
      final faces = await detector.processImage(input);

      if (faces.isEmpty) {
        return const KycValidationResult(
          valid: false,
          message:
              'లైవ్ సెల్ఫీలో ముఖం కనిపించడం లేదు. వెలుతురు ఉన్న చోట కెమెరా వైపు చూస్తూ ఫోటో తీయండి.',
        );
      }
      if (faces.length > 1) {
        return const KycValidationResult(
          valid: false,
          message: 'సెల్ఫీలో ఒక్కరు మాత్రమే ఉండేలా ఫోటో తీయండి.',
        );
      }

      return KycValidationResult.ok;
    } catch (e) {
      debugPrint('[KYC Selfie MLKit fallback] $e');
      return const KycValidationResult(
        valid: true,
        isWarning: true,
        message: 'సెల్ఫీ అప్‌లోడ్ అయింది (అడ్మిన్ KYC లో తనిఖీ చేయబడుతుంది).',
      );
    } finally {
      await detector.close().catchError((_) {});
      if (tempFile != null && await tempFile.exists()) {
        await tempFile.delete().catchError((_) => tempFile!);
      }
    }
  }

  static Future<KycValidationResult> validateAadhaarFront(
    Uint8List bytes, {
    String enteredName = '',
  }) async {
    if (bytes.length < 1500) {
      return const KycValidationResult(
        valid: false,
        message: 'ఆధార్ ఫ్రంట్ ఫోటో చాలా చిన్నదిగా ఉంది. క్లియర్ ఫోటో తీయండి.',
      );
    }

    File? tempFile;
    final textRecognizer = TextRecognizer(script: TextRecognitionScript.latin);
    final faceDetector = FaceDetector(
      options: FaceDetectorOptions(performanceMode: FaceDetectorMode.fast),
    );
    try {
      tempFile = await _writeTempImage(bytes, 'aadhaar_front');
      final input = InputImage.fromFilePath(tempFile.path);

      final results = await Future.wait<dynamic>([
        textRecognizer.processImage(input),
        faceDetector.processImage(input),
      ]);
      final recognized = results[0] as RecognizedText;
      final faces = results[1] as List<Face>;

      final validNumbers = extractValidAadhaarNumbers(recognized.text);
      final hasKeywords = hasAadhaarFrontKeywords(recognized.text);

      if (validNumbers.isEmpty && !(hasKeywords && faces.isNotEmpty)) {
        return const KycValidationResult(
          valid: false,
          message:
              'ఆధార్ ఫ్రంట్ వివరాలు (12 అంకెల నంబర్ లేదా Government of India + ఫోటో) గుర్తించబడలేదు. దయచేసి స్పష్టమైన ఆధార్ ఫ్రంట్ ఫోటో అప్‌లోడ్ చేయండి.',
        );
      }

      if (faces.isEmpty && validNumbers.isEmpty) {
        return const KycValidationResult(
          valid: false,
          message:
              'ఆధార్ ఫ్రంట్ కార్డుపై ఫోటో కనిపించడం లేదు. మళ్ళీ క్లియర్ ఫోటో అప్‌లోడ్ చేయండి.',
        );
      }

      if (enteredName.trim().isNotEmpty &&
          !matchesEnglishName(enteredName, recognized.text)) {
        return const KycValidationResult(
          valid: true,
          isWarning: true,
          message:
              'ఆధార్ ఫ్రంట్ అప్‌లోడ్ అయింది. పేరు సరిపోలికను అడ్మిన్ తనిఖీ చేస్తారు.',
        );
      }

      return KycValidationResult.ok;
    } catch (e) {
      debugPrint('[KYC AadhaarFront MLKit fallback] $e');
      return const KycValidationResult(
        valid: true,
        isWarning: true,
        message: 'ఆధార్ ఫ్రంట్ అప్‌లోడ్ అయింది (అడ్మిన్ KYC లో తనిఖీ చేయబడుతుంది).',
      );
    } finally {
      await textRecognizer.close().catchError((_) {});
      await faceDetector.close().catchError((_) {});
      if (tempFile != null && await tempFile.exists()) {
        await tempFile.delete().catchError((_) => tempFile!);
      }
    }
  }

  static Future<KycValidationResult> validateAadhaarBack(Uint8List bytes) async {
    if (bytes.length < 1500) {
      return const KycValidationResult(
        valid: false,
        message: 'ఆధార్ బ్యాక్ ఫోటో చాలా చిన్నదిగా ఉంది. క్లియర్ ఫోటో తీయండి.',
      );
    }

    File? tempFile;
    final textRecognizer = TextRecognizer(script: TextRecognitionScript.latin);
    try {
      tempFile = await _writeTempImage(bytes, 'aadhaar_back');
      final input = InputImage.fromFilePath(tempFile.path);
      final recognized = await textRecognizer.processImage(input);

      if (!hasAadhaarBackMarkers(recognized.text)) {
        return const KycValidationResult(
          valid: false,
          message:
              'ఆధార్ బ్యాక్ అడ్రస్ లేదా పిన్ కోడ్ కనిపించడం లేదు. దయచేసి స్పష్టమైన ఆధార్ బ్యాక్ ఫోటో అప్‌లోడ్ చేయండి.',
        );
      }

      return KycValidationResult.ok;
    } catch (e) {
      debugPrint('[KYC AadhaarBack MLKit fallback] $e');
      return const KycValidationResult(
        valid: true,
        isWarning: true,
        message: 'ఆధార్ బ్యాక్ అప్‌లోడ్ అయింది (అడ్మిన్ KYC లో తనిఖీ చేయబడుతుంది).',
      );
    } finally {
      await textRecognizer.close().catchError((_) {});
      if (tempFile != null && await tempFile.exists()) {
        await tempFile.delete().catchError((_) => tempFile!);
      }
    }
  }
}
