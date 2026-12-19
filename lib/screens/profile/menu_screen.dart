import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../providers/auth_provider.dart';
import '../admin/admin_ads_screen.dart';
import '../admin/admin_locations_screen.dart';
import 'login_screen.dart';
import 'subscription_screen.dart';

class MenuScreen extends StatelessWidget {
  const MenuScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AppAuthProvider>();
    final user = auth.userProfile;

    return Scaffold(
      backgroundColor: const Color(0xFF0E1726),
      appBar: AppBar(
        title: const Text('మెనూ (Menu)'),
        backgroundColor: const Color(0xFF0B1220),
        foregroundColor: Colors.white,
      ),
      body: ListView(
        padding: const EdgeInsets.all(14),
        children: [
          if (!auth.isAuthenticated)
            Card(
              color: const Color(0xFF162032),
              child: ListTile(
                leading: const Icon(Icons.login, color: Colors.amber),
                title: const Text(
                  'Login / Register',
                  style: TextStyle(
                    color: Colors.white,
                    fontWeight: FontWeight.bold,
                  ),
                ),
                subtitle: const Text(
                  'Reporter లేదా Admin అకౌంట్‌తో లాగిన్ అవ్వండి',
                  style: TextStyle(color: Colors.white70),
                ),
                trailing: const Icon(
                  Icons.arrow_forward_ios,
                  size: 16,
                  color: Colors.white54,
                ),
                onTap: () {
                  Navigator.of(context).push(
                    MaterialPageRoute<void>(
                      builder: (_) => const LoginScreen(),
                    ),
                  );
                },
              ),
            )
          else if (user != null)
            Card(
              color: const Color(0xFF162032),
              child: ListTile(
                leading: CircleAvatar(
                  backgroundColor: Colors.red.shade700,
                  child: const Icon(Icons.person, color: Colors.white),
                ),
                title: Text(
                  user.name,
                  style: const TextStyle(
                    color: Colors.white,
                    fontWeight: FontWeight.bold,
                  ),
                ),
                subtitle: Text(
                  '${user.designation} • ${user.isAdmin ? "ADMIN" : "REPORTER"}',
                  style: const TextStyle(color: Colors.white70),
                ),
              ),
            ),

          const SizedBox(height: 10),

          // Subscription Plans (Monthly / Yearly)
          Card(
            color: const Color(0xFF162032),
            child: ListTile(
              leading: const Icon(Icons.workspace_premium, color: Colors.amber),
              title: const Text(
                'Subscription Plans (Monthly / Yearly)',
                style: TextStyle(
                  color: Colors.white,
                  fontWeight: FontWeight.w600,
                ),
              ),
              subtitle: const Text(
                '₹99/Month లేదా ₹999/Year ప్లాన్లు',
                style: TextStyle(color: Colors.white70),
              ),
              trailing: const Icon(
                Icons.arrow_forward_ios,
                size: 16,
                color: Colors.white54,
              ),
              onTap: () {
                Navigator.of(context).push(
                  MaterialPageRoute<void>(
                    builder: (_) => const SubscriptionScreen(),
                  ),
                );
              },
            ),
          ),

          // Role-Based Security: Manage Ads ONLY visible when role == 'admin'
          if (auth.isAdmin) ...[
            const SizedBox(height: 10),
            Card(
              color: const Color(0xFF2B1D12),
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(12),
                side: const BorderSide(color: Color(0xFFFACC15)),
              ),
              child: ListTile(
                leading: const Icon(Icons.campaign, color: Color(0xFFFACC15)),
                title: const Text(
                  'Manage Ads (ప్రకటనలు నిర్వహించండి)',
                  style: TextStyle(
                    color: Colors.white,
                    fontWeight: FontWeight.bold,
                  ),
                ),
                subtitle: const Text(
                  'Admin Only: Add, toggle, or delete banner ads',
                  style: TextStyle(color: Colors.white70),
                ),
                trailing: const Icon(
                  Icons.arrow_forward_ios,
                  size: 16,
                  color: Color(0xFFFACC15),
                ),
                onTap: () {
                  Navigator.of(context).push(
                    MaterialPageRoute<void>(
                      builder: (_) => const AdminAdsScreen(),
                    ),
                  );
                },
              ),
            ),
            const SizedBox(height: 10),
            Card(
              color: const Color(0xFF162032),
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(12),
                side: const BorderSide(color: Colors.lightBlueAccent),
              ),
              child: ListTile(
                leading: const Icon(
                  Icons.location_city,
                  color: Colors.lightBlueAccent,
                ),
                title: const Text(
                  'Manage Districts & Mandals',
                  style: TextStyle(
                    color: Colors.white,
                    fontWeight: FontWeight.bold,
                  ),
                ),
                subtitle: const Text(
                  'Admin Only: Add or remove Districts & Mandals',
                  style: TextStyle(color: Colors.white70),
                ),
                trailing: const Icon(
                  Icons.arrow_forward_ios,
                  size: 16,
                  color: Colors.lightBlueAccent,
                ),
                onTap: () {
                  Navigator.of(context).push(
                    MaterialPageRoute<void>(
                      builder: (_) => const AdminLocationsScreen(),
                    ),
                  );
                },
              ),
            ),
          ],

          if (auth.isDemoMode && user != null) ...[
            const SizedBox(height: 10),
            Card(
              color: const Color(0xFF162032),
              child: ListTile(
                leading: const Icon(Icons.swap_horiz, color: Colors.lightBlue),
                title: Text(
                  user.isAdmin
                      ? 'Switch Demo Role to Reporter'
                      : 'Switch Demo Role to Admin',
                  style: const TextStyle(color: Colors.white),
                ),
                subtitle: const Text(
                  'లోకల్ టెస్టింగ్ కోసం Admin / Reporter మారండి',
                  style: TextStyle(color: Colors.white60, fontSize: 12),
                ),
                onTap: auth.toggleDemoRole,
              ),
            ),
          ],

          if (auth.isAuthenticated) ...[
            const SizedBox(height: 10),
            Card(
              color: const Color(0xFF162032),
              child: ListTile(
                leading: const Icon(Icons.logout, color: Colors.redAccent),
                title: const Text(
                  'Logout',
                  style: TextStyle(color: Colors.redAccent),
                ),
                onTap: auth.signOut,
              ),
            ),
          ],
        ],
      ),
    );
  }
}
