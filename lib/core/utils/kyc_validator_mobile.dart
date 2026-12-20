import 'dart:io';
import 'dart:typed_data';

import 'package:google_mlkit_barcode_scanning/google_mlkit_barcode_scanning.dart';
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
    File? tempFile;
    final detector = FaceDetector(
      options: FaceDetectorOptions(
        performanceMode: FaceDetectorMode.fast,
        enableClassification: true,
      ),
    );
    try {
      tempFile = await _writeTempImage(bytes, 'selfie');
      final input = InputImage.fromFilePath(tempFile.path);
      final faces = await detector.processImage(input);

      if (faces.isEmpty) {
        return const KycValidationResult(
          valid: false,
          message: 'లైవ్ సెల్ఫీలో ముఖం కనిపించడం లేదు. దయచేసి స్పష్టమైన సెల్ఫీ తీయండి.',
        );
      }
      if (faces.length > 1) {
        return const KycValidationResult(
          valid: false,
          message: 'సెల్ఫీలో ఒక్కరు మాత్రమే ఉండేలా ఫోటో తీయండి.',
        );
      }

      final face = faces.first;
      final leftEye = face.leftEyeOpenProbability;
      final rightEye = face.rightEyeOpenProbability;
      if ((leftEye != null && leftEye < 0.25) ||
          (rightEye != null && rightEye < 0.25)) {
        return const KycValidationResult(
          valid: false,
          message: 'కళ్ళు తెరిచి స్పష్టంగా చూస్తూ లైవ్ సెల్ఫీ తీయండి.',
        );
      }

      return KycValidationResult.ok;
    } catch (_) {
      return const KycValidationResult(
        valid: false,
        message: 'సెల్ఫీ పరిశీలనలో లోపం వచ్చింది. మళ్ళీ ప్రయత్నించండి.',
      );
    } finally {
      await detector.close();
      if (tempFile != null && await tempFile.exists()) {
        await tempFile.delete().catchError((_) => tempFile!);
      }
    }
  }

  static Future<KycValidationResult> validateAadhaarFront(
    Uint8List bytes, {
    String enteredName = '',
  }) async {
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
      if (validNumbers.isEmpty) {
        return const KycValidationResult(
          valid: false,
          message:
              'ఆధార్ ఫ్రంట్ కార్డుపై 12 అంకెల నంబర్ స్పష్టంగా కనిపించడం లేదు. దయచేసి సరైన ఆధార్ ఫోటో అప్‌లోడ్ చేయండి.',
        );
      }

      if (faces.isEmpty) {
        return const KycValidationResult(
          valid: false,
          message: 'ఆధార్ ఫ్రంట్ కార్డుపై ఫోటో కనిపించడం లేదు. మళ్ళీ క్లియర్ ఫోటో అప్‌లోడ్ చేయండి.',
        );
      }

      if (enteredName.trim().isNotEmpty &&
          !matchesEnglishName(enteredName, recognized.text)) {
        return const KycValidationResult(
          valid: false,
          message:
              'మీరు నమోదు చేసిన పేరు ఆధార్ కార్డులోని పేరుతో సరిపోలడం లేదు.',
        );
      }

      return KycValidationResult.ok;
    } catch (_) {
      return const KycValidationResult(
        valid: false,
        message: 'ఆధార్ ఫ్రంట్ పరిశీలనలో లోపం వచ్చింది. మళ్ళీ ప్రయత్నించండి.',
      );
    } finally {
      await textRecognizer.close();
      await faceDetector.close();
      if (tempFile != null && await tempFile.exists()) {
        await tempFile.delete().catchError((_) => tempFile!);
      }
    }
  }

  static Future<KycValidationResult> validateAadhaarBack(Uint8List bytes) async {
    File? tempFile;
    final textRecognizer = TextRecognizer(script: TextRecognitionScript.latin);
    final barcodeScanner = BarcodeScanner(formats: [BarcodeFormat.qrCode]);
    try {
      tempFile = await _writeTempImage(bytes, 'aadhaar_back');
      final input = InputImage.fromFilePath(tempFile.path);

      final results = await Future.wait<dynamic>([
        barcodeScanner.processImage(input),
        textRecognizer.processImage(input),
      ]);
      final barcodes = results[0] as List<Barcode>;
      final recognized = results[1] as RecognizedText;

      if (barcodes.isEmpty && !hasAadhaarBackMarkers(recognized.text)) {
        return const KycValidationResult(
          valid: false,
          message:
              'ఇది సరైన ఆధార్ బ్యాక్ ఫోటోలా లేదు (QR కోడ్ / అడ్రస్ కనిపించడం లేదు). మళ్ళీ క్లియర్ ఫోటో అప్‌లోడ్ చేయండి.',
        );
      }

      return KycValidationResult.ok;
    } catch (_) {
      return const KycValidationResult(
        valid: false,
        message: 'ఆధార్ బ్యాక్ పరిశీలనలో లోపం వచ్చింది. మళ్ళీ ప్రయత్నించండి.',
      );
    } finally {
      await barcodeScanner.close();
      await textRecognizer.close();
      if (tempFile != null && await tempFile.exists()) {
        await tempFile.delete().catchError((_) => tempFile!);
      }
    }
  }
}
