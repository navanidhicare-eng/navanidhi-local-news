import 'package:flutter/foundation.dart';
import 'package:image_picker/image_picker.dart';
import 'package:intl/intl.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../providers/auth_provider.dart';
import '../../providers/location_provider.dart';
import 'login_screen.dart';
import 'subscription_screen.dart';

class ProfileScreen extends StatefulWidget {
  const ProfileScreen({super.key});

  @override
  State<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends State<ProfileScreen> {
  final _nameController = TextEditingController();
  final _designationController = TextEditingController();
  final _phoneController = TextEditingController();
  String? _selectedDistrict;
  String? _selectedMandal;
  Uint8List? _pickedPhotoBytes;
  String? _syncedUid;

  @override
  void dispose() {
    _nameController.dispose();
    _designationController.dispose();
    _phoneController.dispose();
    super.dispose();
  }

  void _syncControllers(AppAuthProvider auth) {
    final user = auth.userProfile;
    if (user == null || _syncedUid == user.uid) return;
    _nameController.text = user.name;
    _designationController.text = user.designation;
    _phoneController.text = user.phone;
    _selectedDistrict = user.district;
    _selectedMandal = user.mandal;
    _syncedUid = user.uid;
  }

  Future<void> _pickProfilePhoto() async {
    final picked = await ImagePicker().pickImage(source: ImageSource.gallery);
    if (picked != null) {
      final bytes = await picked.readAsBytes();
      setState(() => _pickedPhotoBytes = bytes);
    }
  }

  Future<void> _saveProfile(String district, String mandal) async {
    final auth = context.read<AppAuthProvider>();
    final ok = await auth.updateProfile(
      name: _nameController.text,
      designation: _designationController.text,
      phone: _phoneController.text,
      district: district,
      mandal: mandal,
      newPhotoBytes: _pickedPhotoBytes,
    );
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          ok
              ? 'ప్రొఫైల్ అప్‌డేట్ అయింది'
              : (auth.errorMessage ?? 'అప్‌డేట్ విఫలమైంది'),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AppAuthProvider>();

    if (!auth.isAuthenticated) {
      _syncedUid = null;
      return const LoginScreen();
    }

    final user = auth.userProfile;
    if (user == null) {
      return const Scaffold(
        body: Center(child: CircularProgressIndicator()),
      );
    }

    _syncControllers(auth);

    final locationProvider = context.watch<LocationProvider>();
    final districts = locationProvider.districts;
    final activeDistrict = (_selectedDistrict != null &&
            districts.contains(_selectedDistrict))
        ? _selectedDistrict!
        : districts.first;
    final mandals = locationProvider.mandalsForDistrict(activeDistrict);
    final activeMandal =
        (_selectedMandal != null && mandals.contains(_selectedMandal))
            ? _selectedMandal!
            : mandals.first;

    final subExpiry = user.subscriptionExpiry != null
        ? DateFormat('dd MMM yyyy').format(user.subscriptionExpiry!.toDate())
        : null;

    return Scaffold(
      backgroundColor: const Color(0xFF0E1726),
      appBar: AppBar(
        title: const Text('ప్రొఫైల్ (Profile)'),
        backgroundColor: const Color(0xFF0B1220),
        foregroundColor: Colors.white,
        actions: [
          IconButton(
            tooltip: 'Logout',
            icon: const Icon(Icons.logout),
            onPressed: () {
              _syncedUid = null;
              auth.signOut();
            },
          ),
        ],
      ),
      body: Theme(
        data: ThemeData.dark(),
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Center(
                child: GestureDetector(
                  onTap: _pickProfilePhoto,
                  child: CircleAvatar(
                    radius: 44,
                    backgroundColor: const Color(0xFF1E293B),
                    backgroundImage: _pickedPhotoBytes != null
                        ? MemoryImage(_pickedPhotoBytes!)
                        : (user.photoUrl.isNotEmpty
                            ? NetworkImage(user.photoUrl) as ImageProvider
                            : null),
                    child: (_pickedPhotoBytes == null && user.photoUrl.isEmpty)
                        ? const Icon(Icons.person, size: 40, color: Colors.white)
                        : null,
                  ),
                ),
              ),
              const SizedBox(height: 8),
              Center(
                child: Chip(
                  label: Text(
                    user.isAdmin ? 'ADMIN' : 'REPORTER',
                    style: const TextStyle(
                      color: Colors.white,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                  backgroundColor: user.isAdmin
                      ? Colors.red.shade700
                      : const Color(0xFF0369A1),
                ),
              ),
              const SizedBox(height: 12),

              // Subscription Card
              Card(
                color: const Color(0xFF162032),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(12),
                  side: BorderSide(
                    color: user.hasActiveSubscription
                        ? Colors.greenAccent
                        : Colors.amber,
                  ),
                ),
                child: ListTile(
                  leading: Icon(
                    user.hasActiveSubscription
                        ? Icons.verified
                        : Icons.workspace_premium,
                    color: user.hasActiveSubscription
                        ? Colors.greenAccent
                        : Colors.amber,
                  ),
                  title: Text(
                    user.hasActiveSubscription
                        ? 'Active Subscription'
                        : 'No Active Subscription',
                    style: const TextStyle(fontWeight: FontWeight.bold),
                  ),
                  subtitle: Text(
                    subExpiry != null
                        ? 'Valid until $subExpiry'
                        : 'Monthly ₹99 / Yearly ₹999 ప్లాన్ తీసుకోండి',
                  ),
                  trailing: const Icon(Icons.arrow_forward_ios, size: 16),
                  onTap: () {
                    Navigator.of(context).push(
                      MaterialPageRoute<void>(
                        builder: (_) => const SubscriptionScreen(),
                      ),
                    );
                  },
                ),
              ),

              const SizedBox(height: 16),
              TextField(
                controller: _nameController,
                decoration: const InputDecoration(
                  labelText: 'Reporter Name (పేరు)',
                  border: OutlineInputBorder(),
                ),
              ),
              const SizedBox(height: 12),
              TextField(
                controller: _designationController,
                decoration: const InputDecoration(
                  labelText: 'Designation (హోదా)',
                  border: OutlineInputBorder(),
                ),
              ),
              const SizedBox(height: 12),
              TextField(
                controller: _phoneController,
                keyboardType: TextInputType.phone,
                decoration: const InputDecoration(
                  labelText: 'Phone',
                  border: OutlineInputBorder(),
                ),
              ),
              const SizedBox(height: 12),
              DropdownButtonFormField<String>(
                initialValue: activeDistrict,
                decoration: const InputDecoration(
                  labelText: 'District (జిల్లా)',
                  border: OutlineInputBorder(),
                ),
                items: districts
                    .map((d) => DropdownMenuItem(value: d, child: Text(d)))
                    .toList(),
                onChanged: (val) {
                  if (val != null) {
                    setState(() {
                      _selectedDistrict = val;
                      _selectedMandal = null;
                    });
                  }
                },
              ),
              const SizedBox(height: 12),
              DropdownButtonFormField<String>(
                key: ValueKey('profile-mandal-$activeDistrict'),
                initialValue: activeMandal,
                decoration: const InputDecoration(
                  labelText: 'Mandal (మండలం)',
                  border: OutlineInputBorder(),
                ),
                items: mandals
                    .map((m) => DropdownMenuItem(value: m, child: Text(m)))
                    .toList(),
                onChanged: (val) {
                  if (val != null) setState(() => _selectedMandal = val);
                },
              ),
              const SizedBox(height: 16),
              ElevatedButton.icon(
                onPressed: auth.isLoading
                    ? null
                    : () => _saveProfile(activeDistrict, activeMandal),
                icon: const Icon(Icons.save),
                label: const Text('Save Profile'),
                style: ElevatedButton.styleFrom(
                  backgroundColor: Colors.red.shade700,
                  foregroundColor: Colors.white,
                  padding: const EdgeInsets.symmetric(vertical: 14),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
