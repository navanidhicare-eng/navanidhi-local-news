import 'package:flutter_test/flutter_test.dart';
import 'package:telugu_news_poster/core/utils/kyc_rules.dart';
import 'package:telugu_news_poster/main.dart';
import 'package:telugu_news_poster/models/user_model.dart';

void main() {
  test('UserModel defaults role to reporter and checks admin flag', () {
    final reporter = UserModel.fromMap({'uid': 'u1', 'name': 'Ravi'});
    expect(reporter.role, 'reporter');
    expect(reporter.isAdmin, isFalse);

    final admin = UserModel.fromMap({
      'uid': 'u2',
      'name': 'Admin',
      'role': 'admin',
    });
    expect(admin.isAdmin, isTrue);
  });

  testWidgets('App launches in Local Demo Mode when Firebase is not configured', (
    WidgetTester tester,
  ) async {
    await tester.pumpWidget(
      const TeluguNewsApp(isDemoMode: true),
    );
    await tester.pumpAndSettle();
    expect(find.text('Manage Ads'), findsOneWidget);
    expect(find.text('ప్రకటనలు నిర్వహించండి'), findsOneWidget);
  });

  test('verhoeffValidate & matchesEnglishName validate Aadhaar rules', () {
    expect(verhoeffValidate('234123412347'), isFalse);
    expect(verhoeffValidate('499118665246'), isTrue);
    expect(verhoeffValidate('012345678901'), isFalse);
    expect(
      extractValidAadhaarNumbers('Gov of India 4991 1866 5246 DOB 1995'),
      ['499118665246'],
    );
    expect(
      matchesEnglishName('Prasad Gandepalli', 'Name: Gandepalli Prasad\nDOB: 1995'),
      isTrue,
    );
    expect(
      matchesEnglishName('Ramesh Kumar', 'Name: Suresh Babu\nDOB: 1995'),
      isFalse,
    );
    // Telugu names should not be blocked by Latin-only OCR
    expect(
      matchesEnglishName('రమేష్ కుమార్', 'Name: Ramesh Kumar\nDOB: 1995'),
      isTrue,
    );
    expect(
      hasAadhaarBackMarkers('Unique Identification Authority of India 531001'),
      isTrue,
    );
  });
}
