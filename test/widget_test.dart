import 'package:flutter_test/flutter_test.dart';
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
}
